import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Send, Clock, X, ChevronDown, Activity, Minus } from 'lucide-react';
import { useSendingTracker } from '../../hooks/useSendingTracker';

export function FloatingSendingTracker() {
  const { activeBatches, totalPending, isLoading } = useSendingTracker();
  const [minimized, setMinimized] = useState(false);

  // If there are no active batches (no pending messages), hide the floating tracker
  if (isLoading || activeBatches.length === 0) return null;

  const totalMessages = activeBatches.reduce((acc, b) => acc + b.total, 0);
  const totalSent = activeBatches.reduce((acc, b) => acc + b.sent, 0);
  const totalFailed = activeBatches.reduce((acc, b) => acc + b.failed, 0);
  
  const overallProgress = totalMessages > 0 
    ? Math.round(((totalSent + totalFailed) / totalMessages) * 100) 
    : 0;

  const estimatedMinutes = Math.floor((totalPending * 15) / 60);

  if (minimized) {
    return (
      <motion.button
        initial={{ opacity: 0, y: 50, scale: 0.9 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, scale: 0.9 }}
        onClick={() => setMinimized(false)}
        className="fixed bottom-6 left-6 z-[9999] bg-white rounded-full shadow-lg border border-slate-200/80 p-3 flex items-center gap-3 cursor-pointer hover:shadow-xl transition-all hover:-translate-y-1"
        dir="rtl"
      >
        <div className="relative">
          <Activity size={20} className="text-indigo-600 animate-pulse" />
          <span className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-rose-500 rounded-full border-2 border-white"></span>
        </div>
        <div className="flex flex-col items-start">
          <span className="text-xs font-black text-slate-800">جاري الإرسال بالخلفية...</span>
          <span className="text-[10px] font-bold text-slate-500">{totalPending} رسائل متبقية</span>
        </div>
      </motion.button>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 50, scale: 0.95 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 50, scale: 0.95 }}
      className="fixed bottom-6 left-6 z-[9999] bg-white rounded-2xl shadow-2xl shadow-indigo-900/10 border border-slate-200/80 w-72 overflow-hidden"
      dir="rtl"
    >
      <div className="bg-slate-900 p-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 bg-indigo-500/20 rounded-lg flex items-center justify-center">
            <Activity size={14} className="text-indigo-400 animate-pulse" />
          </div>
          <span className="text-xs font-bold text-white">إرسال بالخلفية</span>
        </div>
        <button 
          onClick={() => setMinimized(true)}
          className="text-slate-400 hover:text-white transition-colors"
        >
          <Minus size={16} />
        </button>
      </div>
      
      <div className="p-4 space-y-4">
        <div>
          <div className="flex justify-between items-end mb-2">
            <span className="text-2xl font-black text-indigo-600">{overallProgress}%</span>
            <span className="text-[10px] font-bold text-slate-500 mb-1">
              متبقي {totalPending} رسائل
            </span>
          </div>
          <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
            <motion.div 
              initial={{ width: 0 }}
              animate={{ width: `${overallProgress}%` }}
              className="h-full bg-indigo-500"
            />
          </div>
          {estimatedMinutes > 0 && (
            <p className="text-[10px] font-bold text-slate-400 mt-2 flex items-center gap-1">
              <Clock size={10} /> 
              الوقت المقدر: ~{estimatedMinutes} دقيقة
            </p>
          )}
        </div>

        <div className="grid grid-cols-2 gap-2 pt-3 border-t border-slate-100">
          <div className="bg-slate-50 rounded-lg p-2 flex flex-col items-center">
            <span className="text-[10px] font-bold text-slate-500 mb-0.5">نجح</span>
            <span className="text-sm font-black text-emerald-600">{totalSent}</span>
          </div>
          <div className="bg-slate-50 rounded-lg p-2 flex flex-col items-center">
            <span className="text-[10px] font-bold text-slate-500 mb-0.5">فشل</span>
            <span className="text-sm font-black text-rose-600">{totalFailed}</span>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
