/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  ShieldCheck,
  Sparkles,
  Building2,
  Lock,
  CheckCircle2,
  AlertCircle,
  Copy,
  Check,
  CloudDownload,
  PlusCircle,
  Clock,
  Phone,
  User,
  ArrowRight,
  Send,
  MessageCircle,
  Zap,
  Star,
  Crown,
  RotateCcw,
  AlertTriangle,
  RefreshCw,
  Key
} from 'lucide-react';
import {
  getComplexId,
  getComplexStatus,
  getComplexSuspensionReason,
  submitComplexRegistrationRequest,
  verifyAndConnectExistingComplex,
  checkComplexExists,
  verifyAndConnectWithAccessCode,
  listenToComplexStatus,
  getDeviceFingerprint,
  unlinkComplex
} from '../utils/complexManager';
import { ComplexPlanTier } from '../types';
import { pullFromCloud } from '../services/cloudSync';

interface ComplexActivationModalProps {
  isOpen: boolean;
  siteName: string;
  onActivated: (complexId: string) => void;
}

export const ComplexActivationModal: React.FC<ComplexActivationModalProps> = ({
  isOpen,
  siteName,
  onActivated
}) => {
  const [mode, setMode] = useState<'create' | 'connect'>('create');
  const [createStep, setCreateStep] = useState<1 | 2>(1); // 1: Info, 2: Plan
  const [connectCode, setConnectCode] = useState('');
  
  // Registration Form
  const [complexName, setComplexName] = useState(siteName || '');
  const [supervisorName, setSupervisorName] = useState('');
  const [supervisorPhone, setSupervisorPhone] = useState('');
  const [selectedPlan, setSelectedPlan] = useState<ComplexPlanTier>('enterprise');
  const [requestedDuration, setRequestedDuration] = useState<'trial_30_days' | 'annual'>('trial_30_days');

  const [activeComplexId, setActiveComplexId] = useState<string | null>(getComplexId());
  const [status, setStatus] = useState<string>(getComplexStatus());
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isCopied, setIsCopied] = useState(false);
  const [approvalAnimation, setApprovalAnimation] = useState(false);

  // 2-Step Connect with Supervisor Access Code
  const [connectStep, setConnectStep] = useState<1 | 2>(1);
  const [verifiedComplexName, setVerifiedComplexName] = useState<string>('');
  const [accessCodeInput, setAccessCodeInput] = useState<string>('');

  useEffect(() => {
    const existing = getComplexId();
    const st = getComplexStatus();
    setActiveComplexId(existing);
    setStatus(st);

    if (existing && (st === 'pending_approval' || st === 'suspended')) {
      // Listen for real-time changes (approval or unsuspension)
      const unsub = listenToComplexStatus(existing, (updated) => {
        if (updated.status === 'active') {
          setApprovalAnimation(true);
          setStatus('active');
          setTimeout(() => {
            onActivated(existing);
          }, 1200);
        } else if (updated.status === 'suspended') {
          setStatus('suspended');
          if (updated.suspensionReason) {
            localStorage.setItem('sms_complex_suspension_reason', updated.suspensionReason);
          }
        } else if (updated.status === 'pending_approval') {
          setStatus('pending_approval');
        }
      });
      return () => unsub();
    }
  }, [isOpen, activeComplexId, status]);

  if (!isOpen) return null;

  const handleStep1Next = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!complexName.trim()) {
      setError('يرجى إدخال اسم المجمع.');
      return;
    }
    if (!supervisorName.trim()) {
      setError('يرجى إدخال اسم المشرف العام.');
      return;
    }
    if (!supervisorPhone.trim() || supervisorPhone.trim().length < 8) {
      setError('يرجى إدخال رقم جوال المشرف بشكل صحيح.');
      return;
    }
    setCreateStep(2);
  };

  const handleSubmitRequest = async () => {
    setError(null);
    setIsSubmitting(true);
    try {
      const fp = getDeviceFingerprint();
      const res = await submitComplexRegistrationRequest({
        complexName,
        supervisorName,
        supervisorPhone,
        plan: selectedPlan,
        requestedDuration,
        deviceFingerprint: fp,
      });

      setActiveComplexId(res.complexId);
      if (res.status === 'active') {
        setStatus('active');
        setApprovalAnimation(true);
        onActivated(res.complexId);
      } else {
        setStatus('pending_approval');
      }
    } catch (err: any) {
      setError(err.message || 'تعذر إرسال الطلب، يرجى المحاولة لاحقاً.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleVerifyComplex = async () => {
    if (!connectCode || !connectCode.trim()) {
      setError('يرجى إدخال رمز المجمع.');
      return;
    }
    setError(null);
    setIsSubmitting(true);
    try {
      const cleanCode = connectCode.trim();
      await verifyAndConnectExistingComplex(cleanCode);
      setActiveComplexId(cleanCode);
      setStatus('active');
      setApprovalAnimation(true);
      onActivated(cleanCode);
    } catch (err: any) {
      const msg = err.message || 'تعذر التحقق من رمز المجمع.';
      setError(msg);
      if (msg.includes('بانتظار تفعيل')) {
        setActiveComplexId(connectCode.trim());
        setStatus('pending_approval');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleConfirmAccessCodeAndConnect = async () => {
    const cleanAccessCode = accessCodeInput.replace(/\D/g, '').trim();
    if (!cleanAccessCode || cleanAccessCode.length < 4) {
      setError('يرجى إدخال كود الانضمام المكون من 6 أرقام والممنوح لك من مدير المجمع.');
      return;
    }
    setError(null);
    setIsSubmitting(true);
    try {
      const result = await verifyAndConnectWithAccessCode(connectCode.trim(), cleanAccessCode);
      if (result.success) {
        // Sync data from cloud
        try {
          await pullFromCloud(true);
        } catch (pullErr) {
          console.warn('Initial pull error, proceeding:', pullErr);
        }
        setApprovalAnimation(true);
        setTimeout(() => {
          onActivated(connectCode.trim());
        }, 1200);
      }
    } catch (err: any) {
      setError(err.message || 'تعذر تأكيد كود الانضمام، يرجى المحاولة لاحقاً.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCopyCode = () => {
    if (!activeComplexId) return;
    navigator.clipboard.writeText(activeComplexId);
    setIsCopied(true);
    setTimeout(() => setIsCopied(false), 2000);
  };

  const handleResetRequest = async () => {
    if (confirm('هل أنت متأكد من إلغاء هذا الطلب والبدء من جديد؟')) {
      await unlinkComplex();
      setActiveComplexId(null);
      setStatus('inactive');
      setCreateStep(1);
    }
  };

  // WhatsApp Support Link
  const waSupportUrl = `https://wa.me/966500000000?text=${encodeURIComponent(
    `السلام عليكم، قمت بتسجيل مجمع جديد في نظام تحبير:\nاسم المجمع: ${complexName || localStorage.getItem('sms_site_name') || ''}\nالمشرف: ${supervisorName || localStorage.getItem('sms_supervisor_name') || ''}\nرمز المجمع: ${activeComplexId || ''}\nوأرغب في تفعيل الحساب.`
  )}`;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/85 backdrop-blur-md">
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 15 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 15 }}
        className="relative w-full max-w-xl bg-white rounded-3xl shadow-2xl border border-slate-100 overflow-hidden font-sans text-right max-h-[92vh] flex flex-col"
        dir="rtl"
      >
        {/* Top Header */}
        <div className="bg-gradient-to-r from-[#1B365D] via-[#244777] to-[#1B365D] px-6 py-6 text-white shrink-0 relative">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-amber-400/20 border border-amber-300/30 flex items-center justify-center shrink-0 shadow-inner">
              <Building2 className="text-amber-300" size={26} />
            </div>
            <div>
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-400/20 border border-amber-300/30 text-amber-200 text-[11px] font-bold mb-1">
                <ShieldCheck size={13} />
                <span>نظام تحبير • التراخيص والاشتراكات السحابية</span>
              </div>
              <h2 className="text-lg sm:text-xl font-black tracking-tight text-white">
                {status === 'suspended' ? 'حساب المجمع معلق مؤقتاً 🔒' : status === 'pending_approval' ? 'طلبك قيد المراجعة والتفعيل' : 'تفعيل المجمع القرآني واختيار الباقة'}
              </h2>
            </div>
          </div>
        </div>

        {/* Modal Body (Scrollable) */}
        <div className="p-6 sm:p-7 space-y-5 overflow-y-auto flex-1 custom-scrollbar">

          {/* STATE 0: SUSPENDED SCREEN (شاشة المجمع المعلق مؤقتاً بالرسالة المحددة من تحبير) */}
          {status === 'suspended' && activeComplexId ? (
            <div className="space-y-5 text-center py-2">
              <div className="w-16 h-16 bg-amber-500/10 text-amber-600 rounded-3xl flex items-center justify-center mx-auto shadow-inner border border-amber-300">
                <Lock size={34} className="animate-pulse" />
              </div>

              <div className="space-y-1.5">
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-100 text-amber-800 text-xs font-black border border-amber-200">
                  <span>حساب معلق مؤقتاً 🔒</span>
                </div>
                <h3 className="text-lg font-black text-slate-900">
                  تم تعليق وقفل حساب المجمع مؤقتاً
                </h3>
                <p className="text-xs text-slate-500 font-medium leading-relaxed max-w-md mx-auto">
                  تم إيقاف صلاحيات هذا المجمع مؤقتاً من قبل إدارة نظام تحبير. تظهر أدناه رسالة وتوجيهات الإدارة:
                </p>
              </div>

              {/* Custom Tahbeer Message Box */}
              <div className="bg-amber-50/70 border border-amber-200 rounded-2xl p-4 text-right space-y-1.5 shadow-sm">
                <span className="text-[11px] font-black text-amber-800 flex items-center gap-1.5">
                  <AlertTriangle size={14} className="text-amber-600" />
                  <span>رسالة إدارة نظام تحبير:</span>
                </span>
                <p className="text-xs text-slate-800 font-bold leading-relaxed whitespace-pre-line">
                  {getComplexSuspensionReason() || error || 'تم تعليق حساب هذا المجمع مؤقتاً بقرار من الإدارة لمراجعة الاشتراك.'}
                </p>
              </div>

              {/* Registered Complex Details */}
              <div className="bg-slate-50 border border-slate-200/90 rounded-2xl p-4 text-xs font-bold text-slate-700 space-y-2 text-right">
                <div className="flex items-center justify-between pb-2 border-b border-slate-200">
                  <span className="text-slate-500">اسم المجمع:</span>
                  <span className="text-slate-900">{localStorage.getItem('sms_site_name') || complexName}</span>
                </div>
                <div className="flex items-center justify-between pb-2 border-b border-slate-200">
                  <span className="text-slate-500">المشرف العام:</span>
                  <span className="text-slate-900">{localStorage.getItem('sms_supervisor_name') || supervisorName}</span>
                </div>
                <div className="flex items-center justify-between pb-2 border-b border-slate-200">
                  <span className="text-slate-500">رمز المجمع:</span>
                  <div className="flex items-center gap-1.5 font-mono text-indigo-700 dir-ltr">
                    <span>{activeComplexId}</span>
                    <button
                      type="button"
                      onClick={handleCopyCode}
                      className="p-1 hover:bg-slate-200 rounded text-slate-500 cursor-pointer"
                      title="نسخ الرمز"
                    >
                      {isCopied ? <Check size={14} className="text-emerald-600" /> : <Copy size={14} />}
                    </button>
                  </div>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">حالة المجمع:</span>
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 bg-amber-100 text-amber-800 rounded-full text-[11px] font-black">
                    <Lock size={12} />
                    معلق مؤقتاً 🔒
                  </span>
                </div>
              </div>

              {/* Actions */}
              <div className="space-y-2 pt-1">
                <a
                  href={`https://wa.me/966500000000?text=${encodeURIComponent(
                    `السلام عليكم إدارة نظام تحبير، بخصوص مجمع (${localStorage.getItem('sms_site_name') || complexName}) رمز (${activeComplexId})، تم تعليق حساب المجمع وأرغب في المراجعة وإعادة التنشيط.\nرسالة التعليق: ${getComplexSuspensionReason() || error || ''}`
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full py-3 px-4 bg-emerald-600 hover:bg-emerald-700 text-white rounded-2xl text-xs font-black flex items-center justify-center gap-2 shadow-md shadow-emerald-600/20 transition-all active:scale-[0.98]"
                >
                  <MessageCircle size={18} />
                  <span>تواصل مع الإدارة عبر الواتساب للمراجعة والحل</span>
                </a>

                <div className="text-[11px] text-slate-400 font-medium">
                  يتم رصد حالة المجمع سحابياً بشكل لحظي، وبمجرد إلغاء التعليق ستفتح الشاشة فورياً تلقائياً.
                </div>

                <button
                  type="button"
                  onClick={handleResetRequest}
                  className="w-full py-2.5 px-4 text-slate-500 hover:text-rose-600 text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  <RotateCcw size={14} />
                  <span>إلغاء الارتباط بهذا المجمع والبدء من جديد</span>
                </button>
              </div>
            </div>
          ) : status === 'pending_approval' && activeComplexId ? (
            <div className="space-y-5 text-center py-2">
              {approvalAnimation ? (
                <motion.div
                  initial={{ scale: 0.8, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  className="p-6 bg-emerald-50 border border-emerald-200 rounded-3xl text-emerald-800 space-y-3"
                >
                  <div className="w-16 h-16 bg-emerald-500 text-white rounded-full flex items-center justify-center mx-auto shadow-lg shadow-emerald-500/30 animate-bounce">
                    <CheckCircle2 size={36} />
                  </div>
                  <h3 className="text-xl font-black">🎉 مبارك! تمت الموافقة وتفعيل المجمع</h3>
                  <p className="text-xs text-emerald-700 font-bold">
                    جاري تهيئة النظام وتوجيهك لصفحة تسجيل الدخول...
                  </p>
                </motion.div>
              ) : (
                <>
                  <div className="w-16 h-16 bg-amber-100 text-amber-600 rounded-3xl flex items-center justify-center mx-auto shadow-inner border border-amber-200 animate-pulse">
                    <Clock size={32} />
                  </div>

                  <div className="space-y-1.5">
                    <h3 className="text-lg font-black text-slate-800">
                      طلب تسجيل المجمع قيد المراجعة والموافقة ⏳
                    </h3>
                    <p className="text-xs text-slate-500 font-medium leading-relaxed max-w-md mx-auto">
                      تم استلام بيانات مجمعكم بنجاح ورفعها لإدارة النظام. سيتم تفعيل حسابكم بنقرة زر وبمجرد الاعتماد ستفتح الشاشة فورياً تلقائياً.
                    </p>
                  </div>

                  {/* Registered Info Card */}
                  <div className="bg-slate-50 border border-slate-200/90 rounded-2xl p-4 text-xs font-bold text-slate-700 space-y-2 text-right">
                    <div className="flex items-center justify-between pb-2 border-b border-slate-200">
                      <span className="text-slate-500">اسم المجمع:</span>
                      <span className="text-slate-900">{localStorage.getItem('sms_site_name') || complexName}</span>
                    </div>
                    <div className="flex items-center justify-between pb-2 border-b border-slate-200">
                      <span className="text-slate-500">المشرف العام:</span>
                      <span className="text-slate-900">{localStorage.getItem('sms_supervisor_name') || supervisorName}</span>
                    </div>
                    <div className="flex items-center justify-between pb-2 border-b border-slate-200">
                      <span className="text-slate-500">رمز المجمع الفريد (Complex ID):</span>
                      <div className="flex items-center gap-1.5 font-mono text-indigo-700 dir-ltr">
                        <span>{activeComplexId}</span>
                        <button
                          type="button"
                          onClick={handleCopyCode}
                          className="p-1 hover:bg-slate-200 rounded text-slate-500 cursor-pointer"
                          title="نسخ الرمز"
                        >
                          {isCopied ? <Check size={14} className="text-emerald-600" /> : <Copy size={14} />}
                        </button>
                      </div>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-slate-500">حالة الطلب:</span>
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 bg-amber-100 text-amber-800 rounded-full text-[11px] font-black">
                        <Clock size={12} />
                        قيد انتظار تفعيل الإدارة
                      </span>
                    </div>
                  </div>

                  {/* Contact Support Button via WhatsApp */}
                  <div className="space-y-2 pt-1">
                    <a
                      href={waSupportUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full py-3 px-4 bg-emerald-600 hover:bg-emerald-700 text-white rounded-2xl text-xs font-black flex items-center justify-center gap-2 shadow-md shadow-emerald-600/20 transition-all active:scale-[0.98]"
                    >
                      <MessageCircle size={18} />
                      <span>تواصل مع الإدارة لتأكيد التفعيل عبر الواتساب</span>
                    </a>

                    <button
                      type="button"
                      onClick={handleResetRequest}
                      className="w-full py-2.5 px-4 text-slate-500 hover:text-rose-600 text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <RotateCcw size={14} />
                      <span>إلغاء الطلب والبدء من جديد</span>
                    </button>
                  </div>
                </>
              )}
            </div>
          ) : (
            /* STATE 2: NEW REGISTRATION OR CONNECT FLOW */
            <>
              {/* Tab Selector */}
              <div className="flex bg-slate-100 p-1.5 rounded-2xl">
                <button
                  type="button"
                  onClick={() => { setMode('create'); setCreateStep(1); setError(null); }}
                  className={`flex-1 flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                    mode === 'create' ? 'bg-white text-indigo-700 shadow-sm border border-slate-200' : 'text-slate-500 hover:text-slate-700'
                  }`}
                >
                  <PlusCircle size={16} />
                  تسجيل مجمع جديد
                </button>
                <button
                  type="button"
                  onClick={() => { setMode('connect'); setError(null); }}
                  className={`flex-1 flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                    mode === 'connect' ? 'bg-white text-indigo-700 shadow-sm border border-slate-200' : 'text-slate-500 hover:text-slate-700'
                  }`}
                >
                  <CloudDownload size={16} />
                  ربط بمجمع مسجل مسبقاً
                </button>
              </div>

              {/* MODE 1: CREATE NEW COMPLEX (Step 1: Info, Step 2: Plan Selection) */}
              {mode === 'create' && (
                <div>
                  {createStep === 1 ? (
                    /* Step 1: Supervisor & Complex Info Form */
                    <form onSubmit={handleStep1Next} className="space-y-4">
                      <div className="space-y-1.5">
                        <label className="text-xs font-black text-slate-800 flex items-center gap-1.5">
                          <Building2 size={15} className="text-indigo-600" />
                          <span>اسم المجمع القرآني:</span>
                        </label>
                        <input
                          type="text"
                          required
                          value={complexName}
                          onChange={(e) => setComplexName(e.target.value)}
                          placeholder="مثال: مجمع حلقات الفرقان القرآني"
                          className="w-full px-4 py-3 rounded-2xl text-xs font-bold text-slate-900 border border-slate-300 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-50 outline-none transition-all"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-xs font-black text-slate-800 flex items-center gap-1.5">
                          <User size={15} className="text-indigo-600" />
                          <span>اسم المشرف العام:</span>
                        </label>
                        <input
                          type="text"
                          required
                          value={supervisorName}
                          onChange={(e) => setSupervisorName(e.target.value)}
                          placeholder="مثال: الشيخ فهد بن عبدالله"
                          className="w-full px-4 py-3 rounded-2xl text-xs font-bold text-slate-900 border border-slate-300 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-50 outline-none transition-all"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-xs font-black text-slate-800 flex items-center gap-1.5">
                          <Phone size={15} className="text-indigo-600" />
                          <span>رقم جوال المشرف للتواصل والتفعيل:</span>
                        </label>
                        <input
                          type="tel"
                          required
                          value={supervisorPhone}
                          onChange={(e) => setSupervisorPhone(e.target.value)}
                          placeholder="05XXXXXXXX"
                          dir="ltr"
                          className="w-full px-4 py-3 rounded-2xl text-xs font-bold text-slate-900 border border-slate-300 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-50 outline-none transition-all text-right font-mono"
                        />
                      </div>

                      {error && (
                        <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-700 text-xs font-bold flex items-center gap-2">
                          <AlertCircle size={16} className="shrink-0" />
                          <span>{error}</span>
                        </div>
                      )}

                      <button
                        type="submit"
                        className="w-full py-3.5 px-5 bg-gradient-to-r from-indigo-600 to-[#1B365D] hover:from-indigo-700 hover:to-[#142845] text-white rounded-2xl text-sm font-black flex items-center justify-center gap-2 shadow-lg shadow-indigo-600/20 transition-all active:scale-[0.98] cursor-pointer"
                      >
                        <span>التالي: اختيار الباقة المناسبة</span>
                        <ArrowRight size={17} className="rotate-180" />
                      </button>
                    </form>
                  ) : (
                    /* Step 2: Plan Selection */
                    <div className="space-y-4">
                      <div className="flex items-center justify-between pb-1">
                        <h3 className="text-xs font-black text-slate-800">اختر باقة الاشتراك المطلوبة:</h3>
                        <button
                          type="button"
                          onClick={() => setCreateStep(1)}
                          className="text-xs text-indigo-600 hover:underline font-bold cursor-pointer"
                        >
                          تعديل البيانات السابقة
                        </button>
                      </div>

                      {/* 3 Plans Cards */}
                      <div className="space-y-2.5">
                        {/* 1. Basic Plan */}
                        <div
                          onClick={() => setSelectedPlan('basic')}
                          className={`p-3.5 rounded-2xl border-2 cursor-pointer transition-all ${
                            selectedPlan === 'basic'
                              ? 'border-indigo-600 bg-indigo-50/50 shadow-sm'
                              : 'border-slate-200 hover:border-slate-300 bg-white'
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <div className={`p-1.5 rounded-xl ${selectedPlan === 'basic' ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-600'}`}>
                                <Zap size={16} />
                              </div>
                              <div>
                                <h4 className="text-xs font-black text-slate-900">الباقة الأساسية</h4>
                                <p className="text-[11px] text-slate-500 font-medium">للمساجد والحلقات الفردية البسيطة</p>
                              </div>
                            </div>
                            <span className="text-[11px] font-bold text-slate-600 bg-slate-100 px-2 py-0.5 rounded-md">
                              اقتصادي
                            </span>
                          </div>
                          <div className="mt-2 text-[10px] text-slate-600 flex flex-wrap gap-x-3 gap-y-1">
                            <span>✓ إدارة الحلقات والطلاب</span>
                            <span>✓ الرصد الكلاسيكي</span>
                            <span>✓ الحضور والغياب وكشف الدرجات</span>
                          </div>
                        </div>

                        {/* 2. Pro Plan */}
                        <div
                          onClick={() => setSelectedPlan('pro')}
                          className={`p-3.5 rounded-2xl border-2 cursor-pointer transition-all ${
                            selectedPlan === 'pro'
                              ? 'border-indigo-600 bg-indigo-50/50 shadow-sm'
                              : 'border-slate-200 hover:border-slate-300 bg-white'
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <div className={`p-1.5 rounded-xl ${selectedPlan === 'pro' ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-600'}`}>
                                <Star size={16} />
                              </div>
                              <div>
                                <h4 className="text-xs font-black text-slate-900">الباقة المتقدمة (الأكثر طلباً ⭐)</h4>
                                <p className="text-[11px] text-slate-500 font-medium">للمجمعات النشطة ذات الخطط القرآنية</p>
                              </div>
                            </div>
                            <span className="text-[11px] font-bold text-indigo-700 bg-indigo-100 px-2 py-0.5 rounded-md">
                              الأفضل
                            </span>
                          </div>
                          <div className="mt-2 text-[10px] text-slate-600 flex flex-wrap gap-x-3 gap-y-1">
                            <span>✓ محرك الرصد الذكي</span>
                            <span>✓ بوابة أولياء الأمور السحابية</span>
                            <span>✓ التحديات والمكافآت التنافسية</span>
                            <span>✓ تقارير تفصيلية متقدمة</span>
                          </div>
                        </div>

                        {/* 3. Enterprise Plan */}
                        <div
                          onClick={() => setSelectedPlan('enterprise')}
                          className={`p-3.5 rounded-2xl border-2 cursor-pointer transition-all ${
                            selectedPlan === 'enterprise'
                              ? 'border-indigo-600 bg-indigo-50/50 shadow-sm'
                              : 'border-slate-200 hover:border-slate-300 bg-white'
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <div className={`p-1.5 rounded-xl ${selectedPlan === 'enterprise' ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-600'}`}>
                                <Crown size={16} />
                              </div>
                              <div>
                                <h4 className="text-xs font-black text-slate-900">الباقة الشاملة (VIP)</h4>
                                <p className="text-[11px] text-slate-500 font-medium">للجمعيات والمجمعات الكبيرة والنموذجية</p>
                              </div>
                            </div>
                            <span className="text-[11px] font-bold text-amber-800 bg-amber-100 px-2 py-0.5 rounded-md">
                              شاملة كلياً
                            </span>
                          </div>
                          <div className="mt-2 text-[10px] text-slate-600 flex flex-wrap gap-x-3 gap-y-1">
                            <span>✓ بوابة رسائل الواتساب الآلية</span>
                            <span>✓ الصندوق المالي والمصروفات</span>
                            <span>✓ كافة ميزات الباقة المتقدمة</span>
                            <span>✓ دعم فني مخصص وأولوية</span>
                          </div>
                        </div>
                      </div>

                      {/* Duration Choice */}
                      <div className="bg-slate-50 border border-slate-200 p-3 rounded-2xl space-y-2">
                        <label className="text-[11px] font-black text-slate-800">نوع الاشتراك المطلوب:</label>
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => setRequestedDuration('trial_30_days')}
                            className={`flex-1 py-2 px-2.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                              requestedDuration === 'trial_30_days'
                                ? 'bg-white border-indigo-600 text-indigo-700 shadow-2xs'
                                : 'border-slate-200 text-slate-600 hover:bg-white'
                            }`}
                          >
                            🎁 تجربة مجانية (30 يوماً)
                          </button>
                          <button
                            type="button"
                            onClick={() => setRequestedDuration('annual')}
                            className={`flex-1 py-2 px-2.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                              requestedDuration === 'annual'
                                ? 'bg-white border-indigo-600 text-indigo-700 shadow-2xs'
                                : 'border-slate-200 text-slate-600 hover:bg-white'
                            }`}
                          >
                            ⭐ اشتراك سنوي رسمي
                          </button>
                        </div>
                      </div>

                      {error && (
                        <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-700 text-xs font-bold flex items-center gap-2">
                          <AlertCircle size={16} className="shrink-0" />
                          <span>{error}</span>
                        </div>
                      )}

                      <button
                        type="button"
                        disabled={isSubmitting}
                        onClick={handleSubmitRequest}
                        className="w-full py-3.5 px-5 bg-gradient-to-r from-indigo-600 to-[#1B365D] hover:from-indigo-700 hover:to-[#142845] text-white rounded-2xl text-sm font-black flex items-center justify-center gap-2 shadow-lg shadow-indigo-600/20 transition-all active:scale-[0.98] disabled:opacity-50 cursor-pointer"
                      >
                        <Send size={17} />
                        <span>{isSubmitting ? 'جاري إرسال الطلب...' : 'إرسال طلب التسجيل والتفعيل'}</span>
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* MODE 2: CONNECT EXISTING COMPLEX WITH SUPERVISOR ACCESS CODE */}
              {mode === 'connect' && (
                <div className="space-y-4">
                  {connectStep === 1 ? (
                    /* Step 1: Enter Complex ID */
                    <div className="space-y-4">
                      <div className="space-y-1.5">
                        <label className="text-xs font-black text-slate-800 flex items-center justify-between">
                          <span>رمز المجمع الفريد (Complex ID):</span>
                        </label>
                        <input
                          type="text"
                          value={connectCode}
                          onChange={(e) => setConnectCode(e.target.value)}
                          placeholder="أدخل الرمز هنا (مثال: MS-101 أو moga_...)"
                          dir="ltr"
                          className="w-full px-4 py-3 rounded-2xl font-mono text-xs font-bold text-slate-900 border border-slate-300 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-50 outline-none transition-all text-left"
                        />
                        <p className="text-[11px] text-slate-400 font-medium">
                          أدخل رمز المجمع المطلوب للربط والدخول المباشر.
                        </p>
                      </div>

                      {error && (
                        <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-700 text-xs font-bold flex items-center gap-2">
                          <AlertCircle size={16} className="shrink-0" />
                          <span>{error}</span>
                        </div>
                      )}

                      <button
                        type="button"
                        disabled={!connectCode || isSubmitting}
                        onClick={handleVerifyComplex}
                        className="w-full py-3.5 px-5 bg-gradient-to-r from-indigo-600 to-indigo-800 hover:from-indigo-700 hover:to-indigo-900 text-white rounded-2xl text-sm font-black flex items-center justify-center gap-2 shadow-lg shadow-indigo-600/20 transition-all active:scale-[0.98] disabled:opacity-50 cursor-pointer"
                      >
                        <Building2 size={18} />
                        <span>{isSubmitting ? 'جاري ربط المجمع...' : 'ربط والدخول للمجمع مباشرة 🚀'}</span>
                      </button>
                    </div>
                  ) : (
                    /* Step 2: Enter Supervisor One-Time Access Code */
                    <div className="space-y-4">
                      {/* Verified Complex Header Badge */}
                      <div className="bg-emerald-50 border border-emerald-200/90 rounded-2xl p-3.5 flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 bg-emerald-100 text-emerald-700 rounded-xl flex items-center justify-center font-black shrink-0">
                            <Building2 size={20} />
                          </div>
                          <div>
                            <span className="text-[10px] font-bold text-emerald-700 block">تم التحقق من المجمع بنجاح ✓</span>
                            <h4 className="text-sm font-black text-emerald-950">{verifiedComplexName}</h4>
                            <span className="text-[11px] font-mono text-slate-500 dir-ltr block">{connectCode}</span>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => { setConnectStep(1); setError(null); }}
                          className="text-[11px] font-bold text-indigo-600 hover:text-indigo-800 bg-white px-2.5 py-1 rounded-lg border border-indigo-100 shadow-2xs cursor-pointer"
                        >
                          تغيير
                        </button>
                      </div>

                      {/* Access Code Box */}
                      <div className="bg-gradient-to-br from-indigo-50/90 to-amber-50/60 border border-indigo-200/80 rounded-2xl p-4.5 space-y-3">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2 text-indigo-950 font-black text-xs">
                            <Key size={17} className="text-amber-500" />
                            <span>كود الانضمام المؤقت من المشرف:</span>
                          </div>
                          <span className="text-[10px] font-black bg-amber-100 text-amber-900 px-2 py-0.5 rounded-full border border-amber-200">
                            مطلوب للتوثيق 🔒
                          </span>
                        </div>

                        <p className="text-[11px] text-slate-600 font-medium leading-relaxed">
                          أدخل الكود السري (6 أرقام) الذي تم توليده من شاشة مدير المجمع للسماح لمتصفحك بالارتباط الدائم.
                        </p>

                        <div className="space-y-1">
                          <input
                            type="text"
                            maxLength={6}
                            value={accessCodeInput}
                            onChange={(e) => setAccessCodeInput(e.target.value.replace(/\D/g, ''))}
                            placeholder="000000"
                            dir="ltr"
                            className="w-full px-4 py-3 rounded-2xl font-mono text-2xl tracking-[0.35em] font-black text-center text-indigo-950 bg-white border-2 border-indigo-300 focus:border-indigo-600 focus:ring-4 focus:ring-indigo-100 outline-none transition-all placeholder:text-slate-300 placeholder:tracking-normal shadow-inner"
                          />
                          <p className="text-[10px] text-center text-slate-400 font-bold">
                            ينتهي الكود بعد الاستخدام أو بمرور الوقت المحدد من المشرف
                          </p>
                        </div>
                      </div>

                      {error && (
                        <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-700 text-xs font-bold flex items-center gap-2">
                          <AlertCircle size={16} className="shrink-0" />
                          <span>{error}</span>
                        </div>
                      )}

                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => { setConnectStep(1); setError(null); }}
                          className="px-4 py-3.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-2xl text-xs font-bold transition-all cursor-pointer"
                        >
                          رجوع
                        </button>
                        <button
                          type="button"
                          disabled={accessCodeInput.length < 4 || isSubmitting}
                          onClick={handleConfirmAccessCodeAndConnect}
                          className="flex-1 py-3.5 px-5 bg-gradient-to-r from-emerald-600 to-teal-700 hover:from-emerald-700 hover:to-teal-800 text-white rounded-2xl text-sm font-black flex items-center justify-center gap-2 shadow-lg shadow-emerald-600/20 transition-all active:scale-[0.98] disabled:opacity-50 cursor-pointer"
                        >
                          <ShieldCheck size={18} />
                          <span>{isSubmitting ? 'جاري التحقق وتوثيق الجهاز...' : 'تأكيد والانضمام للمجمع 🚀'}</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </>
          )}

        </div>

        {/* Footer */}
        <div className="bg-slate-50 border-t border-slate-100 px-6 py-3 flex items-center justify-center text-[11px] text-slate-400 shrink-0">
          <span>نظام تحبير • الإصدار الموحد</span>
        </div>
      </motion.div>
    </div>
  );
};
