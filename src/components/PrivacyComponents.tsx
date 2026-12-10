import React, { useState } from 'react';
import { usePrivacyMode } from '../hooks/usePrivacyMode';
import { motion, AnimatePresence } from 'framer-motion';
import { XCircle, Lock, ShieldAlert, Info } from 'lucide-react';

export const PrivacyUnlockModal = ({ onClose }: { onClose: () => void }) => {
  const { unlock } = usePrivacyMode();
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [showForgotMsg, setShowForgotMsg] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (unlock(password)) {
      onClose();
    } else {
      setError('كلمة المرور غير صحيحة');
    }
  };

  const handleForgot = () => {
    setShowForgotMsg(true);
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
            <h3 className="text-base font-extrabold">التحقق من الهوية</h3>
          </div>
          <button
            onClick={onClose}
            className="p-1 hover:bg-slate-200/60 rounded-lg text-slate-400 hover:text-slate-600 transition-all cursor-pointer"
          >
            <XCircle size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div className="space-y-2">
            <label className="block text-xs font-bold text-slate-700">كلمة المرور للإحصاءات المالية</label>
            <input
              type="password"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                setError('');
                setShowForgotMsg(false);
              }}
              className="form-input w-full px-3 py-2 border border-slate-200 rounded-xl text-sm font-bold text-slate-800 focus:border-indigo-500 text-center tracking-widest"
              placeholder="••••••••"
              autoFocus
            />
            {error && <p className="text-xs font-bold text-rose-500 text-center mt-1">{error}</p>}
          </div>

          <AnimatePresence>
            {showForgotMsg && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="overflow-hidden"
              >
                <div className="flex items-start gap-2 p-3 bg-amber-50 text-amber-700 rounded-lg border border-amber-100 text-[11px] font-bold mt-2">
                  <Info size={16} className="shrink-0 mt-0.5 text-amber-500" />
                  <p className="leading-relaxed">الرجاء التواصل مع الدعم الفني أو المشرف العام لتغيير كلمة المرور من الإعدادات السحابية (Firebase).</p>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <div className="flex justify-between items-center pt-2">
             <button
                type="button"
                onClick={handleForgot}
                className="text-xs font-bold text-slate-400 hover:text-indigo-600 transition-colors cursor-pointer"
             >
                نسيت كلمة المرور؟
             </button>
             <button
               type="submit"
               disabled={!password}
               className="px-5 py-2 rounded-xl bg-indigo-600 text-white hover:bg-indigo-700 font-bold text-xs shadow-xs transition-all disabled:opacity-50 cursor-pointer"
             >
               فتح
             </button>
          </div>
        </form>
      </motion.div>
    </div>
  );
};

export const PrivacyWrapper: React.FC<{children: React.ReactNode}> = ({ children }) => {
  const { enabled, isUnlocked } = usePrivacyMode();
  const [showModal, setShowModal] = useState(false);

  if (!enabled || isUnlocked) {
    return <>{children}</>;
  }

  return (
    <>
      <span 
        className="blur-[5px] select-none cursor-pointer hover:blur-sm transition-all duration-300 opacity-80"
        title="انقر لرؤية الإحصاءات"
        onClick={(e) => {
           e.stopPropagation();
           e.preventDefault();
           setShowModal(true);
        }}
      >
        {children}
      </span>
      <AnimatePresence>
        {showModal && <PrivacyUnlockModal onClose={() => setShowModal(false)} />}
      </AnimatePresence>
    </>
  );
};
