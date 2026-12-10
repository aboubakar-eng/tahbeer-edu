import React, { useState, useEffect } from 'react';
import { Wifi, WifiOff, Power, Info, CheckCircle2, AlertTriangle, RefreshCw, CloudUpload } from 'lucide-react';
import { getPendingCount, processOfflineQueue, syncPendingLocalToFirestore } from '../services/offlineSyncQueue';

export function getEffectiveOnlineStatus(): boolean {
  if (typeof window === 'undefined') return true;
  const isBrowserOnline = navigator.onLine;
  const isSimulatedOffline = localStorage.getItem('sms_simulated_offline') === 'true';
  return isBrowserOnline && !isSimulatedOffline;
}

export function NetworkStatusWidget() {
  const [isBrowserOnline, setIsBrowserOnline] = useState<boolean>(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [isSimulatedOffline, setIsSimulatedOffline] = useState<boolean>(() => {
    return localStorage.getItem('sms_simulated_offline') === 'true';
  });
  const [pendingCount, setPendingCount] = useState<number>(() => getPendingCount());
  const [isSyncing, setIsSyncing] = useState<boolean>(false);
  const [syncFeedback, setSyncFeedback] = useState<string | null>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [networkInfo, setNetworkInfo] = useState<{
    lanHttpsUrl?: string;
    lanUrl?: string;
    localHttpsUrl?: string;
  } | null>(null);

  useEffect(() => {
    fetch('/api/network-info')
      .then(r => r.json())
      .then(d => {
        if (d && d.success) {
          setNetworkInfo(d);
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    const handleOnline = () => setIsBrowserOnline(true);
    const handleOffline = () => setIsBrowserOnline(false);
    const handleQueueChange = (e: any) => {
      setPendingCount(e?.detail?.count ?? getPendingCount());
    };
    const handleSyncFlushed = () => {
      setPendingCount(getPendingCount());
      setSyncFeedback('تمت المزامنة بنجاح! ✅');
      setTimeout(() => setSyncFeedback(null), 3000);
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    window.addEventListener('sms-offline-queue-changed', handleQueueChange);
    window.addEventListener('sms-sync-flushed', handleSyncFlushed);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('sms-offline-queue-changed', handleQueueChange);
      window.removeEventListener('sms-sync-flushed', handleSyncFlushed);
    };
  }, []);

  const toggleSimulatedOffline = () => {
    const nextVal = !isSimulatedOffline;
    setIsSimulatedOffline(nextVal);
    localStorage.setItem('sms_simulated_offline', nextVal ? 'true' : 'false');
    window.dispatchEvent(new Event('network-status-changed'));
  };

  const handleManualSyncServer = async () => {
    if (isSyncing) return;
    setIsSyncing(true);
    setSyncFeedback(null);
    try {
      const res = await processOfflineQueue();
      if (res.processed > 0) {
        setSyncFeedback(`تمت مزامنة ${res.processed} عملية بنجاح مع السيرفر!`);
      } else if (res.remaining > 0) {
        setSyncFeedback('السيرفر المركزي غير متاح حالياً. تم الاحتفاظ بالبيانات محلياً.');
      } else {
        setSyncFeedback('لا توجد عمليات معلقة. كل شيء محدث!');
      }
    } catch (err: any) {
      setSyncFeedback('تعذر الاتصال بالسيرفر. البيانات محفوظة بجهازك.');
    } finally {
      setIsSyncing(false);
      setTimeout(() => setSyncFeedback(null), 4000);
    }
  };

  const handleDirectCloudSync = async () => {
    if (isSyncing) return;
    setIsSyncing(true);
    setSyncFeedback(null);
    try {
      const res = await syncPendingLocalToFirestore();
      setSyncFeedback(`تم رفع ${res.pushedCount} سجل مباشرة إلى السحابة بنجاح! ☁️`);
      setPendingCount(0);
    } catch (err: any) {
      setSyncFeedback(err.message || 'تعذر الرفع للسحابة. تحقق من اتصال الإنترنت.');
    } finally {
      setIsSyncing(false);
      setTimeout(() => setSyncFeedback(null), 4000);
    }
  };

  const isEffectiveOnline = isBrowserOnline && !isSimulatedOffline;

  return (
    <div className="relative inline-block text-right">
      {/* Trigger Button Badge */}
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className={`flex items-center justify-center gap-1.5 p-1.5 sm:px-3 sm:py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer shadow-2xs ${
          !isBrowserOnline
            ? 'bg-rose-50 border-rose-200 text-rose-700 hover:bg-rose-100'
            : isSimulatedOffline
            ? 'bg-amber-50 border-amber-200 text-amber-800 hover:bg-amber-100'
            : pendingCount > 0
            ? 'bg-amber-50 border-amber-300 text-amber-800 hover:bg-amber-100'
            : 'bg-emerald-50 border-emerald-200 text-emerald-800 hover:bg-emerald-100'
        }`}
        title={
          !isBrowserOnline
            ? 'غير متصل بالشبكة (أوفلاين)'
            : isSimulatedOffline
            ? 'الاتصال معطّل يدويًا'
            : pendingCount > 0
            ? `متصل • ${pendingCount} عملية بانتظار المزامنة`
            : 'متصل بالشبكة (أونلاين)'
        }
      >
        <span className="relative flex h-2 w-2 shrink-0">
          <span
            className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${
              !isBrowserOnline
                ? 'bg-rose-400'
                : isSimulatedOffline || pendingCount > 0
                ? 'bg-amber-400'
                : 'bg-emerald-400'
            }`}
          />
          <span
            className={`relative inline-flex rounded-full h-2 w-2 ${
              !isBrowserOnline
                ? 'bg-rose-500'
                : isSimulatedOffline || pendingCount > 0
                ? 'bg-amber-500'
                : 'bg-emerald-500'
            }`}
          />
        </span>

        {!isBrowserOnline ? (
          <>
            <WifiOff size={16} className="text-rose-600 shrink-0" />
            <span className="hidden sm:inline">أوفلاين</span>
            {pendingCount > 0 && (
              <span className="bg-rose-200 text-rose-800 px-1.5 py-0.2 rounded-full text-[10px] font-black">
                {pendingCount}
              </span>
            )}
          </>
        ) : isSimulatedOffline ? (
          <>
            <WifiOff size={16} className="text-amber-600 shrink-0" />
            <span className="hidden sm:inline">أوفلاين يدوي</span>
            {pendingCount > 0 && (
              <span className="bg-amber-200 text-amber-900 px-1.5 py-0.2 rounded-full text-[10px] font-black">
                {pendingCount}
              </span>
            )}
          </>
        ) : (
          <>
            <Wifi size={16} className="text-emerald-600 shrink-0" />
            <span className="hidden sm:inline">
              {pendingCount > 0 ? `معلّق (${pendingCount})` : 'متصل'}
            </span>
            {pendingCount > 0 && (
              <span className="bg-amber-200 text-amber-900 px-1.5 py-0.2 rounded-full text-[10px] font-black animate-pulse">
                {pendingCount}
              </span>
            )}
          </>
        )}
      </button>

      {/* Control Popover Modal */}
      {isOpen && (
        <>
          <div
            className="fixed inset-0 z-40 bg-black/10 backdrop-blur-[1px]"
            onClick={() => setIsOpen(false)}
          />
          <div className="absolute top-full left-0 mt-2 z-50 w-[280px] sm:w-80 bg-white rounded-2xl shadow-xl border border-slate-200 p-3 sm:p-4 text-right animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2.5 sm:pb-3 mb-2.5 sm:mb-3">
              <div className="flex items-center gap-2">
                <div
                  className={`p-1.5 rounded-lg ${
                    isEffectiveOnline
                      ? 'bg-emerald-100 text-emerald-700'
                      : 'bg-amber-100 text-amber-700'
                  }`}
                >
                  {isEffectiveOnline ? <Wifi size={14} className="sm:w-4 sm:h-4" /> : <WifiOff size={14} className="sm:w-4 sm:h-4" />}
                </div>
                <div>
                  <h4 className="text-xs sm:text-sm font-black text-slate-800">حالة الاتصال والمزامنة</h4>
                  <p className="text-[10px] sm:text-[11px] text-slate-500 font-medium">العمل بدون اتصال ورفع البيانات</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="text-slate-400 hover:text-slate-600 text-xs font-bold p-1 rounded-lg hover:bg-slate-100"
              >
                ✕
              </button>
            </div>

            {/* Current Real Browser Status */}
            <div className="bg-slate-50 rounded-xl p-2.5 sm:p-3 border border-slate-100 mb-2.5 sm:mb-3 space-y-2 text-[10px] sm:text-xs">
              <div className="flex items-center justify-between">
                <span className="text-slate-500 font-bold">شبكة الجهاز:</span>
                <span
                  className={`font-black flex items-center gap-1 ${
                    isBrowserOnline ? 'text-emerald-600' : 'text-rose-600'
                  }`}
                >
                  {isBrowserOnline ? (
                    <>
                      <CheckCircle2 size={12} className="sm:w-[13px] sm:h-[13px]" /> متصل بالإنترنت
                    </>
                  ) : (
                    <>
                      <AlertTriangle size={12} className="sm:w-[13px] sm:h-[13px]" /> بدون إنترنت (أوفلاين)
                    </>
                  )}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500 font-bold">طابور العمليات المعلقة:</span>
                <span className={`font-black px-2 py-0.5 rounded-lg ${
                  pendingCount > 0 ? 'bg-amber-100 text-amber-800' : 'bg-slate-200/60 text-slate-700'
                }`}>
                  {pendingCount > 0 ? `${pendingCount} عملية بانتظار المزامنة` : '0 (كل شيء محدث)'}
                </span>
              </div>
            </div>

            {/* Sync Feedback Message */}
            {syncFeedback && (
              <div className="mb-2.5 p-2 bg-indigo-50 border border-indigo-100 rounded-xl text-[11px] font-bold text-indigo-800 text-center animate-in fade-in">
                {syncFeedback}
              </div>
            )}

            {/* Offline Sync Action Buttons */}
            {pendingCount > 0 && (
              <div className="space-y-2 mb-3">
                <button
                  type="button"
                  onClick={handleManualSyncServer}
                  disabled={isSyncing}
                  className="w-full flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold transition-all shadow-sm disabled:opacity-50"
                >
                  <RefreshCw size={13} className={isSyncing ? "animate-spin" : ""} />
                  <span>{isSyncing ? "جاري المزامنة..." : "مزامنة الآن مع السيرفر"}</span>
                </button>

                <button
                  type="button"
                  onClick={handleDirectCloudSync}
                  disabled={isSyncing || !isBrowserOnline}
                  className="w-full flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-all shadow-sm disabled:opacity-50"
                >
                  <CloudUpload size={13} />
                  <span>رفع مباشر للسحابة (Firebase) ☁️</span>
                </button>
              </div>
            )}

            {/* Simulated Offline Toggle */}
            <div className="border border-slate-200 rounded-xl p-2.5 sm:p-3 bg-white space-y-1.5 sm:space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5 sm:gap-2">
                  <Power
                    size={14}
                    className={`${isSimulatedOffline ? 'text-amber-600' : 'text-slate-400'} sm:w-4 sm:h-4`}
                  />
                  <span className="text-[11px] sm:text-xs font-black text-slate-700">تعطيل الاتصال تجريبياً</span>
                </div>

                <label className="relative inline-flex items-center cursor-pointer scale-90 sm:scale-100 origin-left">
                  <input
                    type="checkbox"
                    checked={isSimulatedOffline}
                    onChange={toggleSimulatedOffline}
                    className="sr-only peer"
                  />
                  <div className="w-10 h-5 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:right-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-amber-500"></div>
                </label>
              </div>

              <p className="text-[10px] sm:text-[11px] text-slate-500 leading-relaxed pt-1">
                جميع الرصدات والتعديلات تُحفظ فوراً في ذاكرة جهازك حتى لو انقطع السيرفر، وتُرفع تلقائياً عند عودة الاتصال.
              </p>
            </div>

            {/* Local HTTPS Network link for iOS / Phone connection */}
            {networkInfo?.lanHttpsUrl && (
              <div className="mt-2.5 bg-emerald-50 border border-emerald-100 rounded-xl p-2.5 text-right space-y-1">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-black text-emerald-900">رابط الجوال والآيفون (HTTPS):</span>
                  <button
                    type="button"
                    onClick={() => {
                      if (networkInfo.lanHttpsUrl) {
                        navigator.clipboard.writeText(networkInfo.lanHttpsUrl);
                        setSyncFeedback('تم نسخ رابط الجوال المشفر بنجاح!');
                        setTimeout(() => setSyncFeedback(null), 3000);
                      }
                    }}
                    className="text-[10px] font-bold text-emerald-700 hover:text-emerald-900 bg-white px-2 py-0.5 rounded shadow-xs border border-emerald-200"
                  >
                    نسخ الرابط
                  </button>
                </div>
                <div className="font-mono text-[10px] text-emerald-800 bg-white/70 p-1.5 rounded border border-emerald-200/60 truncate" dir="ltr">
                  {networkInfo.lanHttpsUrl}
                </div>
                <p className="text-[9px] text-emerald-700">
                  ⚡ افتح هذا الرابط بالآيفون لدعم التثبيت والعمل أوفلاين بلا سيرفر وبلا انقطاع.
                </p>
              </div>
            )}

            <div className="mt-2.5 sm:mt-3 text-[9px] sm:text-[10px] text-slate-400 font-medium flex items-center gap-1 bg-slate-50 p-1.5 sm:p-2 rounded-lg">
              <Info size={10} className="shrink-0 text-slate-400 sm:w-3 sm:h-3" />
              <span>نظام التخزين المحلي والـ PWA نشط بالكامل.</span>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
