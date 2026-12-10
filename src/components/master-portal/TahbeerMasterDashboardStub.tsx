import React from 'react';

/**
 * Placeholder stub for TahbeerMasterDashboard in client/distribution builds.
 * This file replaces the full master portal code during production client builds
 * ensuring zero administrative logic or sensitive data is included in public distributions.
 */
export const TahbeerMasterDashboard: React.FC<{ onExit?: () => void }> = ({ onExit }) => {
  return (
    <div
      className="fixed inset-0 z-[9999] bg-slate-950 flex flex-col items-center justify-center p-6 text-white text-center font-sans"
      dir="rtl"
    >
      <div className="max-w-md w-full bg-slate-900 border border-slate-800 rounded-3xl p-8 space-y-4 shadow-2xl">
        <div className="w-16 h-16 bg-slate-800 text-slate-400 rounded-2xl flex items-center justify-center mx-auto text-2xl font-black">
          404
        </div>
        <h2 className="text-xl font-black text-white">الصفحة غير متوفرة</h2>
        <p className="text-sm text-slate-400 leading-relaxed font-medium">
          هذه الصفحة مخصصة لبيئة الإدارة المستقلة، وغير مدرجة ضمن هذه النسخة من التطبيق.
        </p>
        {onExit && (
          <button
            type="button"
            onClick={onExit}
            className="w-full py-2.5 px-4 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-sm font-bold transition-all cursor-pointer shadow-lg shadow-indigo-600/30"
          >
            العودة للتطبيق الرئيسي
          </button>
        )}
      </div>
    </div>
  );
};

export default TahbeerMasterDashboard;
