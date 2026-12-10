import React, { useState, useEffect } from 'react';
import { Shield, Lock, EyeOff, XCircle, Info, ShieldAlert } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { usePrivacyMode, updatePrivacySettingsInFirestore } from '../hooks/usePrivacyMode';

export const SettingsPrivacySection = () => {
  const { enabled, refreshSettings } = usePrivacyMode();
  const [isChangingPassword, setIsChangingPassword] = useState(false);
  const [showDisableConfirm, setShowDisableConfirm] = useState(false);
  
  const handleToggle = (e: React.ChangeEvent<HTMLInputElement>) => {
    const isChecked = e.target.checked;
    if (isChecked) {
      // Need to set a password first
      setIsChangingPassword(true);
    } else {
      // Need to confirm password before disabling
      setShowDisableConfirm(true);
    }
  };

  const handleDurationChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const newDuration = e.target.value;
    localStorage.setItem('sms_privacy_duration', newDuration);
    updatePrivacySettingsInFirestore({ duration: newDuration });
    refreshSettings();
  };

  return (
    <div className="bg-white border border-slate-200/90 rounded-2xl p-4 sm:p-5 shadow-2xs relative overflow-hidden mt-6">
      <div className="flex flex-col sm:flex-row sm:items-center gap-3 pb-4 border-b border-slate-100">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl border shadow-2xs bg-slate-50 text-slate-600 border-slate-200">
            <Shield size={22} />
          </div>
          <div>
            <h3 className="text-base sm:text-lg font-black text-slate-800 flex items-center gap-2">
              إعدادات الأمان والخصوصية
            </h3>
            <p className="text-xs sm:text-sm text-slate-500 font-bold mt-0.5">
              تأمين الإحصاءات والأرقام المالية من الظهور بشكل مباشر
            </p>
          </div>
        </div>
      </div>

      <div className="pt-5 space-y-6">
        <label className="flex items-start sm:items-center justify-between gap-4 p-4 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100/60 transition-colors cursor-pointer">
          <div className="flex items-center gap-3">
            <div className={`p-2 rounded-lg ${enabled ? 'bg-indigo-100 text-indigo-600' : 'bg-slate-200 text-slate-400'}`}>
              <EyeOff size={20} />
            </div>
            <div>
              <span className="block text-sm font-extrabold text-slate-800">إخفاء الأرقام المالية (الخصوصية)</span>
              <span className="block text-xs font-bold text-slate-500 mt-1">طمس وإخفاء الإيرادات والرسوم حتى يتم إدخال كلمة المرور.</span>
            </div>
          </div>
          <div className="relative inline-flex items-center cursor-pointer shrink-0">
            <input type="checkbox" className="sr-only peer" checked={enabled} onChange={handleToggle} />
            <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-indigo-600"></div>
          </div>
        </label>

        {enabled && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 rounded-xl border border-slate-100 bg-white">
            <div className="space-y-2">
              <label className="block text-xs font-bold text-slate-700">تغيير كلمة المرور</label>
              <button
                onClick={() => setIsChangingPassword(true)}
                className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-sm font-bold transition-colors cursor-pointer"
              >
                <Lock size={16} />
                تعديل كلمة المرور الحالية
              </button>
            </div>
            
            <div className="space-y-2">
              <label className="block text-xs font-bold text-slate-700">مدة بقاء الفتح (القفل التلقائي)</label>
              <select 
                defaultValue={localStorage.getItem('sms_privacy_duration') || '1'}
                onChange={handleDurationChange}
                className="form-select w-full px-3 py-2 border border-slate-200 rounded-lg text-sm font-bold text-slate-800 focus:border-indigo-500"
              >
                <option value="0">إقفال فوري (30 ثانية)</option>
                <option value="1">بعد دقيقة واحدة</option>
                <option value="5">بعد 5 دقائق</option>
                <option value="10">بعد 10 دقائق</option>
              </select>
            </div>
          </div>
        )}
      </div>

      <AnimatePresence>
        {isChangingPassword && (
          <PrivacyPasswordModal 
            onClose={() => {
              setIsChangingPassword(false);
              // If they cancelled setup and it's not currently enabled (meaning no password was saved yet), uncheck
              if (!localStorage.getItem('sms_privacy_password')) {
                 localStorage.setItem('sms_privacy_enabled', 'false');
                 refreshSettings();
              }
            }} 
            isSetup={!localStorage.getItem('sms_privacy_password')}
          />
        )}
        {showDisableConfirm && (
           <PrivacyDisableModal onClose={() => setShowDisableConfirm(false)} />
        )}
      </AnimatePresence>
    </div>
  );
};

const PrivacyDisableModal = ({ onClose }: { onClose: () => void }) => {
  const { refreshSettings } = usePrivacyMode();
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const handleConfirm = (e: React.FormEvent) => {
    e.preventDefault();
    const savedPassword = localStorage.getItem('sms_privacy_password');
    if (password === savedPassword) {
       localStorage.setItem('sms_privacy_enabled', 'false');
       updatePrivacySettingsInFirestore({ enabled: false });
       refreshSettings();
       onClose();
    } else {
       setError('كلمة المرور غير صحيحة');
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        className="absolute inset-0 bg-slate-900/50 backdrop-blur-sm"
      />
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 20 }}
        className="relative z-10 w-full max-w-sm bg-white rounded-2xl shadow-xl overflow-hidden border border-slate-200"
      >
        <div className="px-5 py-4 border-b border-slate-100 flex justify-between items-center bg-slate-50/60">
          <div className="flex items-center gap-2 text-slate-800">
            <ShieldAlert size={18} className="text-rose-600" />
            <h3 className="text-base font-extrabold">إيقاف الخصوصية</h3>
          </div>
          <button
            onClick={onClose}
            className="p-1 hover:bg-slate-200/60 rounded-lg text-slate-400 hover:text-slate-600 transition-all cursor-pointer"
          >
            <XCircle size={18} />
          </button>
        </div>

        <form onSubmit={handleConfirm} className="p-5 space-y-4">
          <div className="space-y-2">
            <label className="block text-xs font-bold text-slate-700">كلمة المرور الحالية</label>
            <input
              type="password"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                setError('');
              }}
              className="form-input w-full px-3 py-2 border border-slate-200 rounded-xl text-sm font-bold text-slate-800 focus:border-indigo-500 text-center tracking-widest"
              placeholder="••••••••"
              autoFocus
            />
            {error && <p className="text-xs font-bold text-rose-500 text-center mt-1">{error}</p>}
          </div>

          <div className="flex justify-end gap-2 pt-2">
             <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl text-slate-600 hover:bg-slate-100 font-bold text-xs transition-colors cursor-pointer"
             >
                إلغاء
             </button>
             <button
               type="submit"
               disabled={!password}
               className="px-5 py-2 rounded-xl bg-rose-600 text-white hover:bg-rose-700 font-bold text-xs shadow-xs transition-all disabled:opacity-50 cursor-pointer"
             >
               تأكيد الإيقاف
             </button>
          </div>
        </form>
      </motion.div>
    </div>
  );
};

const PrivacyPasswordModal = ({ onClose, isSetup }: { onClose: () => void, isSetup: boolean }) => {
  const { refreshSettings } = usePrivacyMode();
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const savedPassword = localStorage.getItem('sms_privacy_password');
    
    if (!isSetup && savedPassword && oldPassword !== savedPassword) {
      setError('كلمة المرور الحالية غير صحيحة');
      return;
    }

    if (newPassword.length < 4) {
      setError('كلمة المرور يجب أن تكون 4 خانات على الأقل');
      return;
    }

    if (newPassword !== confirmPassword) {
      setError('كلمات المرور الجديدة غير متطابقة');
      return;
    }

    localStorage.setItem('sms_privacy_password', newPassword);
    localStorage.setItem('sms_privacy_enabled', 'true');
    updatePrivacySettingsInFirestore({ password: newPassword, enabled: true });
    refreshSettings();
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        className="absolute inset-0 bg-slate-900/50 backdrop-blur-sm"
      />
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 20 }}
        className="relative z-10 w-full max-w-sm bg-white rounded-2xl shadow-xl overflow-hidden border border-slate-200"
      >
        <div className="px-5 py-4 border-b border-slate-100 flex justify-between items-center bg-slate-50/60">
          <div className="flex items-center gap-2 text-slate-800">
            <Lock size={18} className="text-indigo-600" />
            <h3 className="text-base font-extrabold">{isSetup ? 'تفعيل الخصوصية' : 'تغيير كلمة المرور'}</h3>
          </div>
          <button
            onClick={onClose}
            className="p-1 hover:bg-slate-200/60 rounded-lg text-slate-400 hover:text-slate-600 transition-all cursor-pointer"
          >
            <XCircle size={18} />
          </button>
        </div>

        <form onSubmit={handleSave} className="p-5 space-y-4">
          
          {error && (
            <div className="flex items-start gap-2 p-3 bg-rose-50 text-rose-700 rounded-lg text-xs font-bold">
              <ShieldAlert size={16} className="shrink-0 mt-0.5" />
              <p>{error}</p>
            </div>
          )}

          {!isSetup && (
            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-slate-700">كلمة المرور الحالية</label>
              <input
                type="password"
                value={oldPassword}
                onChange={(e) => setOldPassword(e.target.value)}
                className="form-input w-full px-3 py-2 border border-slate-200 rounded-xl text-sm font-bold text-slate-800 focus:border-indigo-500 tracking-widest text-left"
                autoFocus
              />
            </div>
          )}

          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-slate-700">كلمة المرور الجديدة</label>
            <input
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="form-input w-full px-3 py-2 border border-slate-200 rounded-xl text-sm font-bold text-slate-800 focus:border-indigo-500 tracking-widest text-left"
              autoFocus={isSetup}
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-slate-700">تأكيد كلمة المرور</label>
            <input
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="form-input w-full px-3 py-2 border border-slate-200 rounded-xl text-sm font-bold text-slate-800 focus:border-indigo-500 tracking-widest text-left"
            />
          </div>
          
          <div className="flex items-center gap-2 p-3 bg-amber-50 rounded-lg border border-amber-100 mt-2">
             <Info size={16} className="text-amber-500 shrink-0" />
             <p className="text-[10px] sm:text-xs font-bold text-amber-700 leading-snug">
               ستتم مزامنة كلمة المرور للسحابة ويمكن لمدير النظام تغييرها من هناك إذا نُسيت.
             </p>
          </div>

          <div className="flex justify-end gap-2 pt-2">
             <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl text-slate-600 hover:bg-slate-100 font-bold text-xs transition-colors"
             >
                إلغاء
             </button>
             <button
               type="submit"
               className="px-5 py-2 rounded-xl bg-indigo-600 text-white hover:bg-indigo-700 font-bold text-xs shadow-xs transition-all cursor-pointer"
             >
               حفظ
             </button>
          </div>
        </form>
      </motion.div>
    </div>
  );
};
