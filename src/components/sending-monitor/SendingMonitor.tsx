import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Activity, CheckCircle2, Clock, XCircle, AlertCircle, RefreshCw, ChevronDown, ChevronUp, Send, Check, Pause, Play, Trash2 } from 'lucide-react';
import { useSendingTracker, BatchStats, QueueMessage } from '../../hooks/useSendingTracker';
import { doc, updateDoc, serverTimestamp, writeBatch } from 'firebase/firestore';
import { db } from '../../firebase';

export function SendingMonitor() {
  const { batches, isLoading } = useSendingTracker();
  
  if (isLoading) {
    return (
      <div className="flex items-center justify-center p-12 bg-white rounded-2xl border border-slate-100 shadow-sm">
        <div className="flex flex-col items-center gap-4">
          <div className="w-8 h-8 rounded-full border-4 border-indigo-100 border-t-indigo-600 animate-spin" />
          <p className="text-sm font-bold text-slate-500">جاري تحميل حالة الإرسال...</p>
        </div>
      </div>
    );
  }

  if (batches.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center p-16 bg-white rounded-2xl border border-slate-100 shadow-sm text-center">
        <div className="w-16 h-16 bg-slate-50 rounded-2xl flex items-center justify-center mb-4">
          <Activity size={32} className="text-slate-400" />
        </div>
        <h3 className="text-lg font-black text-slate-800 mb-2">لا توجد عمليات إرسال نشطة</h3>
        <p className="text-sm text-slate-500 font-medium">لم تقم بإرسال أي رسائل تلقائية خلال الـ 24 ساعة الماضية.</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {batches.map(batch => (
        <BatchCard key={batch.batchId} batch={batch} />
      ))}
    </div>
  );
}

function BatchCard({ batch }: { batch: BatchStats, key?: any }) {
  const [expanded, setExpanded] = useState(batch.pending > 0);
  const [isRetrying, setIsRetrying] = useState(false);

  const progress = batch.total > 0 ? Math.round(((batch.sent + batch.failed) / batch.total) * 100) : 0;
  
  // Calculate estimated time remaining: avg 15 seconds per pending message
  const estimatedSeconds = batch.pending * 15;
  const estimatedMinutes = Math.floor(estimatedSeconds / 60);
  const remainingSeconds = estimatedSeconds % 60;
  const timeString = estimatedMinutes > 0 
    ? `حوالي ${estimatedMinutes} دقيقة و ${remainingSeconds} ثانية`
    : `حوالي ${remainingSeconds} ثانية`;

  const handleRetryFailed = async (e: React.MouseEvent) => {
    e.stopPropagation();
    const failedMessages = batch.messages.filter(m => m.status === 'failed');
    if (failedMessages.length === 0) return;
    
    setIsRetrying(true);
    try {
      const b = writeBatch(db);
      for (const msg of failedMessages) {
         b.update(doc(db, 'whatsapp_messages_queue', msg.id), {
            status: 'pending',
            error: null,
            createdAt: serverTimestamp()
         });
      }
      await b.commit();
    } catch (err) {
      console.error("Error retrying messages", err);
      alert('حدث خطأ أثناء إعادة الجدولة');
    } finally {
      setIsRetrying(false);
    }
  };

  const handlePauseBatch = async (e: React.MouseEvent) => {
    e.stopPropagation();
    const pendingMessages = batch.messages.filter(m => m.status === 'pending');
    if (pendingMessages.length === 0) return;
    
    try {
      const b = writeBatch(db);
      for (const msg of pendingMessages) {
         b.update(doc(db, 'whatsapp_messages_queue', msg.id), { status: 'paused' });
      }
      await b.commit();
    } catch (err) {
      console.error("Error pausing messages", err);
      alert('حدث خطأ أثناء الإيقاف المؤقت');
    }
  };

  const handleResumeBatch = async (e: React.MouseEvent) => {
    e.stopPropagation();
    const pausedMessages = batch.messages.filter(m => m.status === 'paused');
    if (pausedMessages.length === 0) return;
    
    try {
      const b = writeBatch(db);
      for (const msg of pausedMessages) {
         b.update(doc(db, 'whatsapp_messages_queue', msg.id), { status: 'pending' });
      }
      await b.commit();
    } catch (err) {
      console.error("Error resuming messages", err);
      alert('حدث خطأ أثناء الاستئناف');
    }
  };

  const handleCancelBatch = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!confirm('هل أنت متأكد من حذف وإلغاء الرسائل المتبقية في هذه الدفعة؟')) return;

    const cancellableMessages = batch.messages.filter(m => m.status === 'pending' || m.status === 'paused');
    if (cancellableMessages.length === 0) return;
    
    try {
      const b = writeBatch(db);
      for (const msg of cancellableMessages) {
         b.delete(doc(db, 'whatsapp_messages_queue', msg.id));
      }
      await b.commit();
    } catch (err) {
      console.error("Error cancelling messages", err);
      alert('حدث خطأ أثناء الحذف');
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden transition-all duration-300 hover:shadow-md">
      {/* Header section */}
      <div 
        className="p-4 sm:p-5 cursor-pointer flex flex-col sm:flex-row sm:items-center justify-between gap-4"
        onClick={() => setExpanded(!expanded)}
      >
        <div className="flex items-center gap-3">
          <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 shadow-sm border ${
            batch.pending > 0 
              ? 'bg-indigo-50 border-indigo-100 text-indigo-600' 
              : batch.paused > 0
                ? 'bg-amber-50 border-amber-100 text-amber-600'
                : batch.failed > 0 
                  ? 'bg-rose-50 border-rose-100 text-rose-600'
                  : 'bg-emerald-50 border-emerald-100 text-emerald-600'
          }`}>
            {batch.pending > 0 ? (
              <Activity size={20} className="animate-pulse" />
            ) : batch.paused > 0 ? (
              <Pause size={20} />
            ) : batch.failed > 0 ? (
              <AlertCircle size={20} />
            ) : (
              <CheckCircle2 size={20} />
            )}
          </div>
          <div>
            <h3 className="text-sm font-black text-slate-800">{batch.batchName}</h3>
            <div className="flex items-center gap-2 mt-1 text-xs font-bold text-slate-500">
              <span className="flex items-center gap-1.5">
                <Send size={12} className="text-indigo-400" />
                {batch.total} رسالة
              </span>
              <span>•</span>
              <span className="flex items-center gap-1.5">
                <Clock size={12} className={batch.pending > 0 ? "text-amber-500" : "text-slate-400"} />
                {batch.pending > 0 ? (
                  <span className="text-amber-600">الوقت المتبقي: {timeString}</span>
                ) : batch.paused > 0 ? (
                  <span className="text-amber-600 flex items-center gap-1"><Pause size={12}/> متوقف مؤقتاً</span>
                ) : (
                  <span>مكتمل</span>
                )}
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between sm:justify-end gap-6 sm:w-auto w-full">
          <div className="flex items-center gap-4 text-center">
            <div>
              <div className="text-sm font-black text-slate-800">{batch.sent}</div>
              <div className="text-[10px] font-bold text-emerald-600 mt-0.5">نجح ✅</div>
            </div>
            <div className="w-px h-8 bg-slate-100"></div>
            <div>
              <div className="text-sm font-black text-slate-800">{batch.failed}</div>
              <div className="text-[10px] font-bold text-rose-600 mt-0.5">فشل ❌</div>
            </div>
            {batch.paused > 0 && (
              <>
                <div className="w-px h-8 bg-slate-100"></div>
                <div>
                  <div className="text-sm font-black text-amber-600">{batch.paused}</div>
                  <div className="text-[10px] font-bold text-amber-600 mt-0.5">متوقف ⏸️</div>
                </div>
              </>
            )}
            <div className="w-px h-8 bg-slate-100"></div>
            <div>
              <div className="text-sm font-black text-indigo-600">{batch.pending}</div>
              <div className="text-[10px] font-bold text-slate-500 mt-0.5">انتظار ⏳</div>
            </div>
          </div>
          <button className="text-slate-400 hover:text-indigo-600 transition-colors p-1 bg-slate-50 rounded-lg">
            {expanded ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
          </button>
        </div>
      </div>

      {/* Progress Bar */}
      <div className="h-1.5 w-full bg-slate-100">
        <motion.div 
          initial={{ width: 0 }}
          animate={{ width: `${progress}%` }}
          className={`h-full ${progress === 100 && batch.failed === 0 ? 'bg-emerald-500' : progress === 100 && batch.failed > 0 ? 'bg-rose-500' : batch.paused > 0 && batch.pending === 0 ? 'bg-amber-400' : 'bg-indigo-500'}`}
          transition={{ duration: 0.5 }}
        />
      </div>

      {/* Expanded details */}
      <AnimatePresence>
        {expanded && (
          <motion.div 
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="border-t border-slate-100 bg-slate-50/50"
          >
            <div className="p-4 sm:p-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4">
                <h4 className="text-xs font-black text-slate-700">تفاصيل الرسائل</h4>
                
                <div className="flex flex-wrap items-center gap-2">
                  {batch.pending > 0 && (
                    <button 
                      onClick={handlePauseBatch}
                      className="flex items-center gap-1.5 px-3 py-1.5 bg-amber-50 text-amber-600 hover:bg-amber-100 hover:text-amber-700 rounded-lg text-xs font-bold transition-colors"
                    >
                      <Pause size={14} />
                      <span>إيقاف مؤقت</span>
                    </button>
                  )}
                  {batch.paused > 0 && (
                    <button 
                      onClick={handleResumeBatch}
                      className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-50 text-emerald-600 hover:bg-emerald-100 hover:text-emerald-700 rounded-lg text-xs font-bold transition-colors"
                    >
                      <Play size={14} />
                      <span>استئناف</span>
                    </button>
                  )}
                  {(batch.pending > 0 || batch.paused > 0) && (
                    <button 
                      onClick={handleCancelBatch}
                      className="flex items-center gap-1.5 px-3 py-1.5 bg-rose-50 text-rose-600 hover:bg-rose-100 hover:text-rose-700 rounded-lg text-xs font-bold transition-colors"
                    >
                      <Trash2 size={14} />
                      <span>حذف المتبقي</span>
                    </button>
                  )}
                  {batch.failed > 0 && (
                    <button 
                      onClick={handleRetryFailed}
                      disabled={isRetrying}
                      className="flex items-center gap-1.5 px-3 py-1.5 bg-rose-50 text-rose-600 hover:bg-rose-100 hover:text-rose-700 rounded-lg text-xs font-bold transition-colors disabled:opacity-50"
                    >
                      <RefreshCw size={14} className={isRetrying ? "animate-spin" : ""} />
                      <span>{isRetrying ? 'جاري الإعادة...' : 'إعادة الفاشلة'}</span>
                    </button>
                  )}
                </div>
              </div>
              
              <div className="space-y-2 max-h-[300px] overflow-y-auto pr-1 custom-scrollbar">
                {batch.messages.map(msg => (
                  <MessageItem key={msg.id} msg={msg} />
                ))}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function MessageItem({ msg }: { msg: QueueMessage; key?: any }) {
  return (
    <div className="flex items-center justify-between p-3 bg-white rounded-xl border border-slate-200/60 shadow-2xs hover:border-slate-300 transition-colors">
      <div className="flex items-center gap-3">
        <div className={`w-1.5 h-8 rounded-full ${
          msg.status === 'sent' ? 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.4)]' :
          msg.status === 'failed' ? 'bg-rose-500 shadow-[0_0_8px_rgba(244,63,94,0.4)]' :
          msg.status === 'paused' ? 'bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.4)]' :
          'bg-indigo-500 animate-pulse shadow-[0_0_8px_rgba(99,102,241,0.4)]'
        }`} />
        <div>
          <div className="text-xs font-extrabold text-slate-800">{msg.recipientName}</div>
          <div className="text-[10px] font-bold text-slate-500 font-mono mt-0.5" dir="ltr">{msg.recipientPhone}</div>
        </div>
      </div>
      <div className="text-left">
        {msg.status === 'sent' && (
          <div className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-600 bg-emerald-50 px-2 py-1 rounded-md">
            <Check size={12} /> تم الإرسال
          </div>
        )}
        {msg.status === 'failed' && (
          <div className="flex flex-col items-end gap-1">
            <div className="inline-flex items-center gap-1 text-[10px] font-bold text-rose-600 bg-rose-50 px-2 py-1 rounded-md">
              <XCircle size={12} /> فشل الإرسال
            </div>
            <span className="text-[9px] text-rose-400 font-medium max-w-[120px] truncate" title={msg.error}>
              {msg.error || 'خطأ غير معروف'}
            </span>
          </div>
        )}
        {msg.status === 'paused' && (
          <div className="inline-flex items-center gap-1 text-[10px] font-bold text-amber-600 bg-amber-50 px-2 py-1 rounded-md">
            <Pause size={12} /> متوقف مؤقتاً
          </div>
        )}
        {(msg.status === 'pending' || msg.status === 'sending') && (
          <div className="inline-flex items-center gap-1 text-[10px] font-bold text-indigo-600 bg-indigo-50 px-2 py-1 rounded-md">
            <Clock size={12} className="animate-spin" /> جاري الإرسال
          </div>
        )}
      </div>
    </div>
  );
}
