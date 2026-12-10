/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { Lock, AlertTriangle, MessageCircle, RefreshCw, LogOut, ShieldAlert, CheckCircle2 } from 'lucide-react';
import { db } from '../firebase';
import { doc, getDoc, onSnapshot } from 'firebase/firestore';
import { apiFetch } from '../utils/api';
import { getComplexId } from '../utils/complexManager';
import { ConfirmDialog } from '../features/shared/modals';

interface ComplexSuspendedScreenProps {
  siteName: string;
  complexId: string | null;
  suspensionReason?: string | null;
  subscriptionReason?: string;
  refreshStatus: () => void;
  onOpenMaster: () => void;
  onUnlink: () => Promise<void>;
}

export const ComplexSuspendedScreen: React.FC<ComplexSuspendedScreenProps> = ({
  siteName,
  complexId,
  suspensionReason,
  subscriptionReason,
  refreshStatus,
  onOpenMaster,
  onUnlink,
}) => {
  const currentComplexCode = complexId || getComplexId() || '';
  const finalReason =
    suspensionReason ||
    subscriptionReason ||
    'تم تعليق وقفل حساب هذا المجمع مؤقتاً بقرار من الإدارة لمراجعة الاشتراك.';

  const [isVerifying, setIsVerifying] = useState(false);
  const [verifyMessage, setVerifyMessage] = useState<{ text: string; isSuccess: boolean } | null>(null);
  const [showUnlinkConfirm, setShowUnlinkConfirm] = useState(false);

  // 1. Real-time authoritative listener for instant unsuspension
  useEffect(() => {
    if (!currentComplexCode) return;

    const unsub = onSnapshot(
      doc(db, 'complexes', currentComplexCode),
      async (snap) => {
        if (snap.exists()) {
          const d = snap.data();
          if (d.status === 'active') {
            localStorage.setItem('sms_complex_status', 'active');
            localStorage.removeItem('sms_complex_suspension_reason');
            if (d.subscriptionExpiresAt) {
              localStorage.setItem('sms_subscription_expires_at', d.subscriptionExpiresAt);
            }
            try {
              await apiFetch('/api/complex-info', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  complexId: currentComplexCode,
                  name: d.name || siteName,
                  status: 'active',
                  suspensionReason: '',
                  subscriptionExpiresAt: d.subscriptionExpiresAt
                })
              });
            } catch (e) {}

            window.dispatchEvent(new CustomEvent('sms-complex-status-changed', { detail: d }));
            refreshStatus();
          }
        }
      },
      (err) => {
        console.warn('Suspended screen listener error:', err);
      }
    );

    return () => unsub();
  }, [currentComplexCode, siteName, refreshStatus]);

  // 2. Manual verification button
  const handleManualCheck = async () => {
    setIsVerifying(true);
    setVerifyMessage(null);
    try {
      if (!currentComplexCode) {
        setVerifyMessage({ text: 'لا يوجد رمز مجمع مسجل على هذا الجهاز.', isSuccess: false });
        return;
      }
      const snap = await getDoc(doc(db, 'complexes', currentComplexCode));
      if (snap.exists()) {
        const d = snap.data();
        if (d.status === 'active') {
          localStorage.setItem('sms_complex_status', 'active');
          localStorage.removeItem('sms_complex_suspension_reason');
          if (d.subscriptionExpiresAt) {
            localStorage.setItem('sms_subscription_expires_at', d.subscriptionExpiresAt);
          }
          await apiFetch('/api/complex-info', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              complexId: currentComplexCode,
              name: d.name || siteName,
              status: 'active',
              suspensionReason: '',
              subscriptionExpiresAt: d.subscriptionExpiresAt
            })
          });
          window.dispatchEvent(new CustomEvent('sms-complex-status-changed', { detail: d }));
          refreshStatus();
          setVerifyMessage({ text: 'تم التحقق بنجاح! تم إلغاء التعليق وإعادة تنشيط المجمع ✅', isSuccess: true });
          setTimeout(() => {
            window.location.reload();
          }, 800);
        } else {
          setVerifyMessage({
            text: 'لا يزال حساب المجمع معلقاً في السحابة من قبل الإدارة.',
            isSuccess: false
          });
        }
      } else {
        setVerifyMessage({ text: 'تعذر العثور على سجل المجمع في قاعدة البيانات السحابية.', isSuccess: false });
      }
    } catch (err: any) {
      setVerifyMessage({
        text: 'تعذر الاتصال بالسحابة: ' + (err.message || 'خطأ غير معروف'),
        isSuccess: false
      });
    } finally {
      setIsVerifying(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[9999] bg-slate-950/95 backdrop-blur-md flex items-center justify-center p-4 select-none font-sans" dir="rtl">
      <div className="bg-slate-900 border border-amber-500/40 rounded-3xl p-6 sm:p-8 max-w-lg w-full shadow-2xl text-center space-y-5 text-white relative overflow-hidden">
        <div className="absolute -top-16 -right-16 w-40 h-40 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-16 -left-16 w-40 h-40 bg-rose-500/10 rounded-full blur-3xl pointer-events-none" />

        {/* Lock Icon */}
        <div className="w-20 h-20 bg-amber-500/20 text-amber-400 border border-amber-500/30 rounded-3xl flex items-center justify-center mx-auto shadow-inner">
          <Lock size={38} className="animate-pulse" />
        </div>

        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/10 text-amber-400 text-xs font-black border border-amber-500/20">
            <span>حساب معلق مؤقتاً 🔒</span>
          </div>
          <h3 className="text-xl font-black text-white">تم تعليق وقفل حساب المجمع</h3>
          <p className="text-xs text-slate-400 font-bold">
            مجمع: <span className="text-white">{siteName}</span> • الرمز: <span className="font-mono text-indigo-300">{currentComplexCode || 'غير محدد'}</span>
          </p>
        </div>

        {/* Custom Suspension Reason Box */}
        <div className="bg-slate-950/80 border border-amber-500/30 rounded-2xl p-4 text-right space-y-1.5 shadow-inner">
          <span className="text-[11px] font-black text-amber-400 flex items-center gap-1.5">
            <AlertTriangle size={14} />
            <span>رسالة إدارة نظام تحبير:</span>
          </span>
          <p className="text-xs text-slate-200 font-bold leading-relaxed whitespace-pre-line">
            {finalReason}
          </p>
        </div>

        {/* Verification Status Feedback */}
        {verifyMessage && (
          <div
            className={`p-3 rounded-xl text-xs font-bold border transition-all flex items-center justify-center gap-2 ${
              verifyMessage.isSuccess
                ? 'bg-emerald-950/90 border-emerald-500/40 text-emerald-300'
                : 'bg-rose-950/90 border-rose-500/40 text-rose-300'
            }`}
          >
            {verifyMessage.isSuccess ? <CheckCircle2 size={16} /> : <AlertTriangle size={16} />}
            <span>{verifyMessage.text}</span>
          </div>
        )}

        {/* Actions */}
        <div className="pt-2 space-y-2.5">
          <a
            href={`https://wa.me/966500000000?text=${encodeURIComponent(
              `السلام عليكم ورحمة الله وبركاته، أنا مشرف مجمع (${siteName}) ورمز المجمع (${currentComplexCode})، تم تعليق حساب المجمع وأرغب في مراجعة الإدارة واستئناف الخدمة.\nالرسالة المعروضة: ${finalReason}`
            )}`}
            target="_blank"
            rel="noreferrer"
            className="w-full py-3.5 px-4 bg-emerald-600 hover:bg-emerald-500 text-white rounded-2xl text-xs font-black flex items-center justify-center gap-2 shadow-lg shadow-emerald-600/30 active:scale-98 transition-all cursor-pointer"
          >
            <MessageCircle size={16} />
            <span>تواصل مع الإدارة عبر الواتساب للمراجعة والحل</span>
          </a>

          <button
            type="button"
            disabled={isVerifying}
            onClick={handleManualCheck}
            className="w-full py-2.5 px-4 bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 rounded-2xl text-xs font-bold flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-50"
          >
            <RefreshCw size={14} className={isVerifying ? 'animate-spin text-amber-400' : ''} />
            <span>{isVerifying ? 'جاري التحقق من السحابة...' : 'التحقق من حالة التفعيل وإعادة الفحص 🔄'}</span>
          </button>

          <button
            type="button"
            onClick={() => setShowUnlinkConfirm(true)}
            className="w-full py-2 text-slate-400 hover:text-slate-200 text-xs font-bold transition-colors cursor-pointer flex items-center justify-center gap-1.5"
          >
            <LogOut size={13} />
            <span>تبديل المجمع الحالي أو فك الارتباط</span>
          </button>

          {/* Explanation under unlinking */}
          <p className="text-[10px] text-slate-500 font-medium leading-relaxed px-2">
            💡 زر فك الارتباط: يفصل هذا الجهاز فقط عن المجمع ليسمح لك بربط جهازك بمجمع آخر أو إنشاء مجمع جديد، دون حذف أي بيانات من السحابة.
          </p>
        </div>
      </div>

      {/* Confirmation Dialog for Unlinking */}
      <ConfirmDialog
        isOpen={showUnlinkConfirm}
        onClose={() => setShowUnlinkConfirm(false)}
        onConfirm={async () => {
          setShowUnlinkConfirm(false);
          await onUnlink();
          window.location.reload();
        }}
        title="فك ارتباط هذا الجهاز بالمجمع"
        message={`هل ترغب في فك ارتباط هذا الجهاز بالمجمع الحالي (${siteName})؟\n\n📌 توضيح:\nفك الارتباط يفصل هذا الجهاز فقط عن المجمع لإتاحة ربطه بمجمع آخر أو إنشاء مجمع جديد.\nكافة بيانات المجمع وحلقاته وطلابه تظل محفوظة ومؤمنة في السحابة بأمان.`}
      />
    </div>
  );
};
