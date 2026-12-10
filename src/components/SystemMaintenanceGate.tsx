/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Sparkles,
  RefreshCw,
  Wifi,
  WifiOff,
  Clock,
  ShieldCheck,
  CheckCircle2,
  ExternalLink,
  ChevronLeft,
  AlertTriangle,
  Zap,
  Lock
} from 'lucide-react';
import { VersionCheckResult } from '../utils/versionManager';

interface SystemMaintenanceGateProps {
  checkResult: VersionCheckResult;
  onRecheck: () => Promise<void>;
}

export const SystemMaintenanceGate: React.FC<SystemMaintenanceGateProps> = ({
  checkResult,
  onRecheck
}) => {
  const [isRechecking, setIsRechecking] = useState(false);
  const [recheckMessage, setRecheckMessage] = useState<string | null>(null);

  const isUpdateRequired = checkResult.status === 'update_required';
  const isHeartbeatExpired = checkResult.status === 'heartbeat_expired';

  const handleManualRecheck = async () => {
    if (isRechecking) return;
    setIsRechecking(true);
    setRecheckMessage(null);
    try {
      await onRecheck();
      setRecheckMessage('تم الفحص بنجاح');
    } catch (err: any) {
      setRecheckMessage('تعذر الفحص، يرجى التأكد من اتصال الإنترنت');
    } finally {
      setIsRechecking(false);
      setTimeout(() => setRecheckMessage(null), 4000);
    }
  };

  return (
    <div className="fixed inset-0 z-9999 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-xl select-none font-sans text-right" dir="rtl">
      {/* Decorative Ambient Background */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        <div className="absolute -top-40 -left-40 w-96 h-96 bg-amber-500/10 rounded-full blur-3xl animate-pulse" />
        <div className="absolute -bottom-40 -right-40 w-96 h-96 bg-cyan-500/10 rounded-full blur-3xl" />
      </div>

      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 15 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.35, ease: 'easeOut' }}
        className="relative w-full max-w-lg overflow-hidden rounded-3xl border border-amber-500/30 bg-gradient-to-b from-slate-900/95 to-slate-950/95 p-6 sm:p-8 shadow-2xl backdrop-blur-2xl text-slate-100"
      >
        {/* Top Header Badge */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-800/80 mb-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-amber-500/15 border border-amber-500/30 text-amber-400 shadow-inner">
              <Sparkles size={20} />
            </div>
            <div>
              <h2 className="text-sm font-black tracking-wide text-amber-300">نظام تحبير القرآني</h2>
              <p className="text-[11px] text-slate-400 font-medium">حماية المنظومة وإدارة التحديثات</p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border border-slate-700/60 bg-slate-800/50">
            <span className="text-slate-400">الإصدار الحالي:</span>
            <span className="font-mono text-amber-400 font-black">v{checkResult.currentVersion}</span>
          </div>
        </div>

        {/* Dynamic Content based on Status */}
        {isUpdateRequired ? (
          <div className="space-y-4">
            <div className="flex items-start gap-3.5 p-4 rounded-2xl bg-gradient-to-r from-amber-500/10 via-amber-500/5 to-transparent border border-amber-500/30">
              <div className="p-2 rounded-xl bg-amber-500/20 text-amber-400 shrink-0">
                <Zap size={24} />
              </div>
              <div>
                <h3 className="text-base font-black text-white mb-1">
                  يتوفر تحديث جديد إلزامي للمنظومة (v{checkResult.minVersion || checkResult.latestVersion})
                </h3>
                <p className="text-xs text-slate-300 leading-relaxed">
                  تم إطلاق إصدار جديد يتضمن تحسينات أساسية للأداء وقواعد البيانات. للحفاظ على دقة وسلامة السجلات، يتوجب تحديث المنظومة للمتابعة.
                </p>
              </div>
            </div>

            {checkResult.updateNotes && (
              <div className="p-3.5 rounded-xl bg-slate-800/40 border border-slate-700/50 text-xs text-slate-300 space-y-1">
                <span className="font-bold text-amber-400 block">✨ أبرز مميزات التحديث:</span>
                <p className="text-slate-300 leading-relaxed font-sans">{checkResult.updateNotes}</p>
              </div>
            )}

            {/* How to update instructions */}
            <div className="p-4 rounded-2xl bg-slate-900/80 border border-cyan-500/20 space-y-2">
              <span className="text-xs font-black text-cyan-300 block flex items-center gap-1.5">
                <CheckCircle2 size={15} />
                خطوات التحديث التلقائي في ثوانٍ:
              </span>
              <ol className="text-xs text-slate-300 space-y-1.5 pr-4 list-decimal list-inside leading-relaxed">
                <li>قم بإغلاق صفحة المتصفح الحالية.</li>
                <li>افتح برنامج <strong className="text-amber-300">Tahbeer Launcher (مشغل تحبير)</strong> المثبت على جهازك.</li>
                <li>سيقوم اللانشر تلقائياً باكتشاف التحديث وتثبيته فوراً وإعادة تشغيل المنظومة.</li>
              </ol>
            </div>
          </div>
        ) : isHeartbeatExpired ? (
          <div className="space-y-4">
            <div className="flex items-start gap-3.5 p-4 rounded-2xl bg-gradient-to-r from-rose-500/10 via-rose-500/5 to-transparent border border-rose-500/30">
              <div className="p-2 rounded-xl bg-rose-500/20 text-rose-400 shrink-0">
                <Lock size={24} />
              </div>
              <div>
                <h3 className="text-base font-black text-white mb-1">
                  مطلوب فحص أمني دوري للمنظومة
                </h3>
                <p className="text-xs text-slate-300 leading-relaxed">
                  مرت أكثر من <strong className="text-rose-300">{checkResult.daysSinceLastCheck} يوماً</strong> دون اتصال بالإنترنت. وفقاً لسياسة حماية النظام وفحص التحديثات، يتطلب تأكيد الترخيص بالاتصال بالإنترنت لدقيقة واحدة.
                </p>
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800 text-xs text-slate-300 space-y-2">
              <span className="font-bold text-amber-400 block flex items-center gap-1.5">
                <Wifi size={15} />
                ما عليك فعله الآن:
              </span>
              <p className="leading-relaxed">
                قم بتوصيل جهاز الكمبيوتر بشبكة الإنترنت (واي فاي أو سلك شبكة)، ثم اضغط على زر <strong>"إعادة الفحص الآن"</strong> بالأسفل لتأكيد الترخيص وفتح النظام فوراً وتجديد مهلة العمل أوفلاين.
              </p>
            </div>
          </div>
        ) : null}

        {/* Action Controls */}
        <div className="mt-6 pt-4 border-t border-slate-800/80 space-y-2.5">
          <button
            type="button"
            onClick={handleManualRecheck}
            disabled={isRechecking}
            className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl font-black text-sm bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 shadow-lg shadow-amber-500/20 transition-all cursor-pointer disabled:opacity-75"
          >
            <RefreshCw size={16} className={isRechecking ? 'animate-spin' : ''} />
            <span>{isRechecking ? 'جاري التحقق والاتصال...' : 'إعادة الفحص والتحقق الآن 🔄'}</span>
          </button>

          {recheckMessage && (
            <p className="text-center text-xs font-bold text-amber-300 animate-fade-in">
              {recheckMessage}
            </p>
          )}

          {checkResult.releaseUrl && (
            <a
              href={checkResult.releaseUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full flex items-center justify-center gap-1.5 py-2.5 px-4 rounded-xl font-bold text-xs bg-slate-800/60 hover:bg-slate-800 text-slate-300 border border-slate-700/50 transition-colors"
            >
              <span>تحميل ملف التثبيت يدوياً إذا رغبت</span>
              <ExternalLink size={13} />
            </a>
          )}
        </div>
      </motion.div>
    </div>
  );
};
