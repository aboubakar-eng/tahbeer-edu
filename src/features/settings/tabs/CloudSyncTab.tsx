import React from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  Upload,
  Cloud,
  CloudOff,
  CloudDownload,
  RefreshCw,
  AlertTriangle,
  CheckCircle,
  Trash2,
  ShieldCheck,
  Database,
  X,
  Wifi,
  WifiOff,
  Zap,
} from "lucide-react";
import { CLOUD_SYNC_ENABLED } from "../../../config";

export interface CloudSyncTabProps {
  cloud: any;
}

export function CloudSyncTab({ cloud }: CloudSyncTabProps) {
  const {
    isEmergencyPulling,
    showEmergencyConfirm,
    setShowEmergencyConfirm,
    isSafeSyncing,
    showSafeSyncConfirm,
    setShowSafeSyncConfirm,
    isForceUploading,
    showForceUploadConfirm,
    setShowForceUploadConfirm,
    tombstoneDays,
    setTombstoneDays,
    isCountingTombstones,
    tombstoneCountInfo,
    showCleanupTombstonesModal,
    setShowCleanupTombstonesModal,
    isCleaningTombstones,
    tombstoneCleanupResult,
    handleForceUploadAllToFirebase,
    handleSafeSync,
    handleEmergencyPull,
    handleCheckTombstones,
    handleExecuteTombstoneCleanup,
  } = cloud;

  return (
    <div className="space-y-4 sm:space-y-6">
      {CLOUD_SYNC_ENABLED ? (
        <>
          {/* 🚀 Force Upload All Data to Firebase Section */}
          <div className="bg-emerald-50/90 border border-emerald-200/90 rounded-2xl p-4 sm:p-5 shadow-2xs space-y-4 relative overflow-hidden mb-4">
            <div className="absolute top-0 right-0 w-24 h-24 border-b border-l border-emerald-200/50 rounded-bl-3xl pointer-events-none" />
            
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 z-10 relative">
              <div className="flex items-center gap-2.5">
                <div className="p-2.5 bg-white text-emerald-600 rounded-xl border border-emerald-100 shadow-sm">
                  <Upload size={20} className="text-emerald-600" />
                </div>
                <div>
                  <h3 className="text-sm sm:text-base font-black text-emerald-900">رفع جميع البيانات إلى الفايربيس بالكامل (Full Upload)</h3>
                  <p className="text-[11px] sm:text-xs text-emerald-700 font-extrabold mt-0.5">رفع كافة بيانات المجمع (الطلاب، الحلقات، المعلمين، الحضور، الإعدادات) دفعة واحدة إلى الفايربيس</p>
                </div>
              </div>
              
              <button 
                type="button"
                onClick={() => setShowForceUploadConfirm(true)}
                disabled={isForceUploading}
                className="w-full sm:w-auto px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-black rounded-xl transition-all shadow-sm text-xs flex items-center justify-center gap-2 cursor-pointer active:scale-95 shrink-0"
              >
                {isForceUploading ? (
                  <>
                    <RefreshCw size={16} className="animate-spin" />
                    <span>جاري الرفع...</span>
                  </>
                ) : (
                  <>
                    <Cloud size={16} />
                    <span>رفع جميع البيانات إلى الفايربيس الآن 🚀</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Cloud Sync Safe Section */}
          <div className="bg-indigo-50 border border-indigo-200/90 rounded-2xl p-4 sm:p-5 shadow-2xs space-y-4 relative overflow-hidden mb-4">
            <div className="absolute top-0 right-0 w-24 h-24 border-b border-l border-indigo-200/50 rounded-bl-3xl pointer-events-none" />
            
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 z-10 relative">
              <div className="flex items-center gap-2.5">
                <div className="p-2.5 bg-white text-indigo-600 rounded-xl border border-indigo-100 shadow-sm">
                  <CloudDownload size={20} className="text-indigo-600" />
                </div>
                <div>
                  <h3 className="text-sm sm:text-base font-black text-indigo-800">مزامنة شاملة (آمنة)</h3>
                  <p className="text-[11px] sm:text-xs text-indigo-600 font-extrabold mt-0.5">جلب التحديثات والنواقص دون حذف تعديلاتك المحلية</p>
                </div>
              </div>
              
              <button 
                onClick={() => setShowSafeSyncConfirm(true)}
                className="w-full sm:w-auto px-4 py-2 sm:py-2.5 bg-indigo-600 text-white hover:bg-indigo-700 font-bold rounded-xl transition-all shadow-sm text-xs flex items-center justify-center gap-2"
              >
                <CloudDownload size={16} />
                جلب البيانات الناقصة 🔄
              </button>
            </div>
          </div>

          {/* Cloud Sync Emergency Section */}
          <div className="bg-rose-50 border border-rose-200/90 rounded-2xl p-4 sm:p-5 shadow-2xs space-y-4 relative overflow-hidden">
            <div className="absolute top-0 right-0 w-24 h-24 border-b border-l border-rose-200/50 rounded-bl-3xl pointer-events-none" />
            
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 z-10 relative">
              <div className="flex items-center gap-2.5">
                <div className="p-2.5 bg-white text-rose-600 rounded-xl border border-rose-100 shadow-sm">
                  <CloudOff size={20} className="text-rose-600" />
                </div>
                <div>
                  <h3 className="text-sm sm:text-base font-black text-rose-800">طوارئ السحابة</h3>
                  <p className="text-[11px] sm:text-xs text-rose-600 font-extrabold mt-0.5">الاسترجاع والإجبار (حذف التخبيص المحلي)</p>
                </div>
              </div>
              
              <button 
                onClick={() => setShowEmergencyConfirm(true)}
                className="w-full sm:w-auto px-4 py-2 sm:py-2.5 bg-rose-600 text-white hover:bg-rose-700 font-bold rounded-xl transition-all shadow-sm text-xs flex items-center justify-center gap-2"
              >
                <AlertTriangle size={16} />
                استرجاع واستبدال البيانات من السحابة (طوارئ) ⚠️
              </button>
            </div>
          </div>

          {/* 🔒 TASK 1: Tombstone Permanent Cleanup Section */}
          <div className="bg-amber-50/90 border border-amber-200/90 rounded-2xl p-4 sm:p-5 shadow-2xs space-y-4 relative overflow-hidden mb-4">
            <div className="absolute top-0 right-0 w-24 h-24 border-b border-l border-amber-200/50 rounded-bl-3xl pointer-events-none" />
            
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 z-10 relative">
              <div className="flex items-center gap-2.5">
                <div className="p-2.5 bg-white text-amber-600 rounded-xl border border-amber-100 shadow-sm">
                  <Trash2 size={20} className="text-amber-600" />
                </div>
                <div>
                  <h3 className="text-sm sm:text-base font-black text-amber-900">تنظيف شواهد الحذف المؤقت (Tombstones) من السحابة</h3>
                  <p className="text-[11px] sm:text-xs text-amber-700 font-extrabold mt-0.5">فحص وإزالة وثائق الحذف المؤقت القديمة لتفريغ مساحة السحابة</p>
                </div>
              </div>
              
              <div className="flex items-center gap-2 w-full sm:w-auto">
                <select
                  value={tombstoneDays}
                  onChange={(e) => setTombstoneDays(Number(e.target.value))}
                  className="px-3 py-2 bg-white border border-amber-200 text-amber-900 rounded-xl text-xs font-bold focus:outline-none focus:ring-2 focus:ring-amber-500"
                >
                  <option value={30}>أقدم من 30 يوماً</option>
                  <option value={60}>أقدم من 60 يوماً</option>
                  <option value={90}>أقدم من 90 يوماً (الافتراضي)</option>
                  <option value={180}>أقدم من 180 يوماً</option>
                </select>
                <button 
                  type="button"
                  onClick={handleCheckTombstones}
                  disabled={isCountingTombstones}
                  className="w-full sm:w-auto px-4 py-2 sm:py-2.5 bg-amber-600 hover:bg-amber-700 disabled:opacity-50 text-white font-bold rounded-xl transition-all shadow-sm text-xs flex items-center justify-center gap-2 cursor-pointer shrink-0"
                >
                  {isCountingTombstones ? (
                    <>
                      <RefreshCw size={15} className="animate-spin" />
                      <span>جاري الفحص...</span>
                    </>
                  ) : (
                    <>
                      <Trash2 size={15} />
                      <span>فحص وتنظيف السحابة</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {tombstoneCleanupResult && (
              <div className="p-3 bg-emerald-100/80 border border-emerald-300 rounded-xl text-xs text-emerald-900 font-extrabold flex items-center gap-2">
                <CheckCircle size={16} className="text-emerald-700 shrink-0" />
                <span>{tombstoneCleanupResult}</span>
              </div>
            )}
          </div>
        </>
      ) : (
        <div className="bg-slate-50 border border-slate-200/90 rounded-2xl p-4 sm:p-5 shadow-2xs text-center space-y-2 mb-4">
          <div className="inline-flex p-2.5 bg-white border border-slate-200 rounded-xl text-slate-400 mb-0.5 shadow-2xs">
            <CloudOff size={22} className="text-slate-400" />
          </div>
          <h3 className="text-sm font-black text-slate-700">المزامنة السحابية متوقفة</h3>
          <p className="text-xs text-slate-500 font-bold max-w-md mx-auto leading-relaxed">
            يعمل النظام حالياً بوضع التخزين المحلي فقط (Local-First). جميع السجلات وقواعد البيانات تعمل وتُحفظ حصرياً على الخادم المحلي بدون أي اتصال بسحابة Firebase.
          </p>
        </div>
      )}

      <AnimatePresence>
        {showForceUploadConfirm && (
          <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-[9999] flex items-center justify-center p-4" dir="rtl">
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-2xl shadow-xl max-w-lg w-full p-6 text-right border-t-4 border-emerald-500"
            >
              <h3 className="text-xl font-black text-slate-800 mb-2 flex items-center gap-2">
                <Upload className="text-emerald-600" size={24} />
                تأكيد رفع كافة البيانات إلى الفايربيس
              </h3>
              <div className="space-y-3 text-slate-600 text-sm mb-6 leading-relaxed font-bold">
                <p>
                  هذا الإجراء سيقوم بقراءة <span className="text-emerald-700 font-black">جميع البيانات الحالية بالكامل بالموقع</span> (الطلاب، الحلقات، المعلمين، الحضور والغياب، الأرشيف، التحديات، وإعدادات النظام والحسابات) ورفعها مباشرة إلى قاعدة بيانات الفايربيس (Firebase).
                </p>
                <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-900 font-extrabold space-y-1">
                  <div>✔️ رفع شامل وكامل لجميع السجلات المخزنة بالنظام.</div>
                  <div>✔️ تظل بياناتك محفوظة بأمان ولن تُحذف من هذا الجهاز.</div>
                </div>
              </div>
              <div className="flex flex-col sm:flex-row gap-3 justify-end">
                <button 
                  type="button"
                  onClick={() => setShowForceUploadConfirm(false)}
                  disabled={isForceUploading}
                  className="px-4 py-2.5 text-slate-600 hover:bg-slate-100 rounded-xl font-bold transition-colors w-full sm:w-auto order-2 sm:order-1 disabled:opacity-50 cursor-pointer"
                >
                  إلغاء
                </button>
                <button 
                  type="button"
                  onClick={handleForceUploadAllToFirebase}
                  disabled={isForceUploading}
                  className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-black transition-all flex items-center justify-center gap-2 w-full sm:w-auto order-1 sm:order-2 disabled:opacity-50 cursor-pointer shadow-md"
                >
                  {isForceUploading ? (
                    <>
                      <RefreshCw size={16} className="animate-spin" />
                      <span>جاري الرفع...</span>
                    </>
                  ) : (
                    <>
                      <Cloud size={16} />
                      <span>تأكيد الرفع الكامل للفايربيس</span>
                    </>
                  )}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showSafeSyncConfirm && (
          <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-[9999] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-2xl shadow-xl max-w-lg w-full p-6 text-right border-t-4 border-indigo-500"
            >
              <h3 className="text-xl font-black text-slate-800 mb-2 flex items-center gap-2">
                <CloudDownload className="text-indigo-500" size={24} />
                تأكيد المزامنة الشاملة
              </h3>
              <p className="text-slate-600 text-sm mb-6 leading-relaxed font-bold">
                هذا الإجراء سيقوم بجلب <span className="text-indigo-600">كافة البيانات والنواقص</span> من السحابة، مع الاحتفاظ بتعديلاتك المحلية التي لم تقم برفعها بعد.
                <br/><br/>
                هل أنت متأكد من رغبتك بالاستمرار؟
              </p>
              <div className="flex flex-col sm:flex-row gap-3 justify-end">
                <button 
                  onClick={() => setShowSafeSyncConfirm(false)}
                  disabled={isSafeSyncing}
                  className="px-4 py-2.5 text-slate-600 hover:bg-slate-100 rounded-xl font-bold transition-colors w-full sm:w-auto order-2 sm:order-1 disabled:opacity-50"
                >
                  إلغاء
                </button>
                <button 
                  onClick={handleSafeSync}
                  disabled={isSafeSyncing}
                  className="px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold transition-colors flex items-center justify-center gap-2 w-full sm:w-auto order-1 sm:order-2 disabled:opacity-50"
                >
                  {isSafeSyncing ? 'جارٍ الجلب...' : 'تأكيد الجلب'}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showEmergencyConfirm && (
          <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-[9999] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-2xl shadow-xl max-w-lg w-full p-6 text-right border-t-4 border-rose-500"
            >
              <h3 className="text-xl font-black text-slate-800 mb-2 flex items-center gap-2">
                <AlertTriangle className="text-rose-500" size={24} />
                تأكيد الطوارئ
              </h3>
              <p className="text-slate-600 text-sm mb-6 leading-relaxed font-bold">
                هذا الإجراء سيقوم بحذف <span className="text-rose-600">كافة التعديلات المحلية</span> التي لم تقم برفعها بعد، وسيجلب النسخة المحفوظة مسبقاً في السحابة لحلقتك ويستبدل بها بياناتك. 
                <br/><br/>
                هل أنت متأكد من رغبتك بالاستبدال الفوري؟
              </p>
              <div className="flex flex-col sm:flex-row gap-3 justify-end">
                <button 
                  onClick={() => setShowEmergencyConfirm(false)}
                  disabled={isEmergencyPulling}
                  className="px-4 py-2.5 text-slate-600 hover:bg-slate-100 rounded-xl font-bold transition-colors w-full sm:w-auto order-2 sm:order-1 disabled:opacity-50"
                >
                  إلغاء
                </button>
                <button 
                  onClick={handleEmergencyPull}
                  disabled={isEmergencyPulling}
                  className="px-4 py-2.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl font-bold transition-colors flex items-center justify-center gap-2 w-full sm:w-auto order-1 sm:order-2 disabled:opacity-50"
                >
                  {isEmergencyPulling ? 'جارٍ الاستبدال...' : 'تأكيد الاستبدال'}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showCleanupTombstonesModal && tombstoneCountInfo && (
          <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-[9999] flex items-center justify-center p-4" dir="rtl">
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-2xl shadow-xl max-w-lg w-full p-6 text-right border-t-4 border-amber-500"
            >
              <h3 className="text-xl font-black text-slate-800 mb-2 flex items-center gap-2">
                <Trash2 className="text-amber-600" size={24} />
                تأكيد تنظيف شواهد الحذف المؤقت (Tombstones)
              </h3>
              
              <div className="space-y-3 text-slate-600 text-sm mb-6 leading-relaxed font-bold">
                <div className="p-4 bg-amber-50 border border-amber-200 rounded-xl space-y-2">
                  <div className="text-amber-950 font-black text-base">
                    نتائج فحص السجلات المحذوفة (أقدم من {tombstoneDays} يوماً):
                  </div>
                  <div className="text-2xl font-black text-amber-700">
                    {tombstoneCountInfo.count} <span className="text-sm font-bold text-slate-600">سجل مؤقت قابل للإزالة نهائياً</span>
                  </div>
                </div>

                {tombstoneCountInfo.count > 0 ? (
                  <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-800 font-bold space-y-1">
                    <div className="flex items-center gap-1.5 font-black text-rose-900">
                      <AlertTriangle size={15} className="shrink-0" />
                      تنبيه مهم بخصوص استهلاك كوتة السحابة (Firestore Quota):
                    </div>
                    <div>• سيتم استهلاك <span className="font-black">{tombstoneCountInfo.count} عملية قراءة</span> و <span className="font-black">{tombstoneCountInfo.count} عملية حذف</span> من حصة فايربيس الخاصة بك.</div>
                    <div>• يتم تنفيذ عمليات الحذف على دفعات آمنة (Batches) بحد أقصى 450 عملية في الدفعة.</div>
                    <div>• هذا الإجراء نهائي ولا يمكن التراجع عنه.</div>
                  </div>
                ) : (
                  <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-800 font-bold">
                    لا توجد أي سجلات حذف مؤقت تجاوزت {tombstoneDays} يوماً في السحابة حالياً.
                  </div>
                )}
              </div>

              <div className="flex flex-col sm:flex-row gap-3 justify-end">
                <button 
                  type="button"
                  onClick={() => setShowCleanupTombstonesModal(false)}
                  disabled={isCleaningTombstones}
                  className="px-4 py-2.5 text-slate-600 hover:bg-slate-100 rounded-xl font-bold transition-colors w-full sm:w-auto order-2 sm:order-1 disabled:opacity-50 cursor-pointer"
                >
                  إغلاق
                </button>
                {tombstoneCountInfo.count > 0 && (
                  <button 
                    type="button"
                    onClick={handleExecuteTombstoneCleanup}
                    disabled={isCleaningTombstones}
                    className="px-5 py-2.5 bg-amber-600 hover:bg-amber-700 text-white rounded-xl font-black transition-all flex items-center justify-center gap-2 w-full sm:w-auto order-1 sm:order-2 disabled:opacity-50 cursor-pointer shadow-md"
                  >
                    {isCleaningTombstones ? (
                      <>
                        <RefreshCw size={16} className="animate-spin" />
                        <span>جاري التنظيف...</span>
                      </>
                    ) : (
                      <>
                        <Trash2 size={16} />
                        <span>تأكيد الحذف النهائي ({tombstoneCountInfo.count})</span>
                      </>
                    )}
                  </button>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
