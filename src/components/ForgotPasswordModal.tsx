import { apiFetch } from "../utils/api";
import React, { useState } from 'react';
import { Mail, Key, ShieldCheck, AlertTriangle, RefreshCw, X } from 'lucide-react';

interface ForgotPasswordModalProps {
  onClose: () => void;
}

export default function ForgotPasswordModal({ onClose }: ForgotPasswordModalProps) {
  const [step, setStep] = useState<'email' | 'otp' | 'password'>('email');
  const [usernameOrEmail, setUsernameOrEmail] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const handleRequestOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await apiFetch('/api/auth/forgot-password-request', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ usernameOrEmail })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setSuccess('تم إرسال رمز التحقق إلى بريدك الإلكتروني.');
      setStep('otp');
    } catch (err: any) {
      setError(err.message || 'حدث خطأ أثناء الطلب.');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyAndChange = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword !== confirmPassword) {
      setError('كلمة المرور غير متطابقة.');
      return;
    }
    setError('');
    setLoading(true);
    try {
      const res = await apiFetch('/api/auth/forgot-password-verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ usernameOrEmail, otpCode, newPassword })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setSuccess('تم تغيير كلمة المرور بنجاح!');
      setTimeout(onClose, 2000);
    } catch (err: any) {
      setError(err.message || 'حدث خطأ أثناء التحقق.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm">
      <div className="w-full max-w-md bg-white rounded-3xl p-6 sm:p-8 shadow-2xl border border-slate-100" dir="rtl">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-xl font-black text-slate-800">استعادة كلمة المرور</h2>
          <button onClick={onClose} className="p-1 text-slate-400 hover:text-slate-600 transition-colors">
            <X size={20} />
          </button>
        </div>

        {error && <div className="mb-4 p-3 bg-red-50 text-red-600 text-xs font-bold rounded-xl border border-red-100">{error}</div>}
        {success && <div className="mb-4 p-3 bg-emerald-50 text-emerald-700 text-xs font-bold rounded-xl border border-emerald-100">{success}</div>}

        {step === 'email' && (
          <form onSubmit={handleRequestOtp} className="space-y-4">
            <p className="text-xs font-medium text-slate-500 mb-2">أدخل اسم المستخدم أو البريد الإلكتروني المرتبط بحسابك.</p>
            <input
              type="text"
              required
              className="w-full p-3 bg-slate-50 rounded-xl border border-slate-100 text-xs font-semibold focus:border-indigo-500 outline-none"
              placeholder="اسم المستخدم أو البريد الإلكتروني"
              value={usernameOrEmail}
              onChange={(e) => setUsernameOrEmail(e.target.value)}
            />
            <button type="submit" disabled={loading} className="w-full py-3.5 bg-indigo-600 text-white font-bold rounded-xl text-xs hover:bg-indigo-700 transition-all flex items-center justify-center">
              {loading ? <RefreshCw className="animate-spin" /> : 'إرسال رمز التحقق'}
            </button>
          </form>
        )}

        {step === 'otp' && (
          <form onSubmit={handleVerifyAndChange} className="space-y-4">
            <p className="text-xs font-medium text-slate-500 mb-2">أدخل رمز التحقق الجديد وكلمة المرور الجديدة.</p>
            <input
              type="text"
              maxLength={6}
              required
              className="w-full p-3 bg-slate-50 rounded-xl border border-slate-100 text-xs font-semibold text-center tracking-[1em] focus:border-indigo-500 outline-none"
              placeholder="000000"
              value={otpCode}
              onChange={(e) => setOtpCode(e.target.value)}
            />
            <input
              type="password"
              required
              className="w-full p-3 bg-slate-50 rounded-xl border border-slate-100 text-xs font-semibold focus:border-indigo-500 outline-none"
              placeholder="كلمة المرور الجديدة"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
            />
            <input
              type="password"
              required
              className="w-full p-3 bg-slate-50 rounded-xl border border-slate-100 text-xs font-semibold focus:border-indigo-500 outline-none"
              placeholder="تأكيد كلمة المرور الجديدة"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
            />
            <button type="submit" disabled={loading} className="w-full py-3.5 bg-indigo-600 text-white font-bold rounded-xl text-xs hover:bg-indigo-700 transition-all flex items-center justify-center">
              {loading ? <RefreshCw className="animate-spin" /> : 'تأكيد وحفظ كلمة المرور'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
