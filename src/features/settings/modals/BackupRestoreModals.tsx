import React from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  Download,
  X,
  Check,
  CheckCircle,
  AlertTriangle,
  RefreshCw,
  Trash2,
  Database,
  ShieldCheck,
  Sparkles,
  Layers,
} from "lucide-react";
import { getStoredPeriods } from "../../../components/PeriodSelect";

export interface BackupRestoreModalsProps {
  backup: any;
}

export function BackupRestoreModals({ backup }: BackupRestoreModalsProps) {
  const {
    circles,
    students,
    activeStats,
    snapshotPeriodFilter,
    showExportPeriodModal,
    setShowExportPeriodModal,
    selectedExportPeriods,
    setSelectedExportPeriods,
    executeExportActive,
    showConfirmModal,
    setShowConfirmModal,
    confirmAction,
    isApplying,
    restoreConfirmText,
    setRestoreConfirmText,
    restoreArchivesOnly,
    setRestoreArchivesOnly,
    selectedRestorePeriods,
    executeRestore,
    executeRestoreSnapshot,
    executeDeleteSnapshot,
  } = backup;

  return (
    <>
      {/* Export Period Selection Modal (Multi-Select or Full Backup) */}
      <AnimatePresence>
        {showExportPeriodModal && (() => {
          const isAllSelected = selectedExportPeriods.includes('all') || selectedExportPeriods.length === 0;
          const storedPeriods = getStoredPeriods();
          const circlePeriodMap = new Map<string, string>();
          (circles || []).forEach(c => {
            if (c?.id && c?.period) circlePeriodMap.set(c.id, c.period);
          });

          return (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setShowExportPeriodModal(false)}
                className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
              />
              
              <motion.div 
                initial={{ scale: 0.95, y: 15, opacity: 0 }}
                animate={{ scale: 1, y: 0, opacity: 1 }}
                exit={{ scale: 0.95, y: 15, opacity: 0 }}
                className="relative w-full max-w-md overflow-hidden rounded-3xl border border-slate-200 bg-white p-6 shadow-xl z-10"
                dir="rtl"
              >
                <div className="flex flex-col space-y-4">
                  <div className="flex items-center gap-2.5 mb-1">
                    <div className="p-2.5 bg-indigo-50 text-indigo-600 rounded-xl">
                      <Download size={22} />
                    </div>
                    <div>
                      <h3 className="text-lg font-black text-slate-800">تصدير وتحميل نسخة من الموقع</h3>
                      <p className="text-xs text-slate-500 font-bold">
                        اختر كافة الفترات لنسخة شاملة أو حدد فترة/أكثر لتصديرها بشكل مستقل
                      </p>
                    </div>
                  </div>
                  
                  <div className="space-y-2.5 max-h-[55vh] overflow-y-auto custom-scrollbar pr-0.5">
                    <div 
                      onClick={() => setSelectedExportPeriods(['all'])}
                      className={`p-3.5 rounded-xl border-2 cursor-pointer transition-all flex items-center justify-between ${
                        isAllSelected
                          ? 'border-indigo-600 bg-indigo-50/60 shadow-2xs'
                          : 'border-slate-200 hover:border-slate-300 bg-white'
                      }`}
                    >
                      <div>
                        <span className="font-black text-slate-800 text-sm block">كافة الفترات (نسخة كاملة شاملة)</span>
                        <span className="text-[11px] text-slate-500 font-bold">
                          جميع الطلاب ({activeStats.students})، الحلقات ({activeStats.circles})، المعلمين وحساباتهم، والأرشيف
                        </span>
                      </div>
                      <div className={`w-5 h-5 rounded-full flex items-center justify-center border ${
                        isAllSelected ? 'bg-indigo-600 border-indigo-600 text-white' : 'border-slate-300'
                      }`}>
                        {isAllSelected && <Check size={13} />}
                      </div>
                    </div>

                    <div className="text-[11px] font-black text-slate-500 pt-1 px-1 flex items-center justify-between">
                      <span>أو اختر فترة واحدة أو عدة فترات محددة:</span>
                      {!isAllSelected && (
                        <span className="text-indigo-600 font-black">
                          تم تحديد ({selectedExportPeriods.length}) فترة
                        </span>
                      )}
                    </div>
                    
                    {storedPeriods.map(p => {
                      const isPeriodSelected = !isAllSelected && selectedExportPeriods.includes(p);
                      const periodCirclesCount = (circles || []).filter(c => c.period === p).length;
                      const periodStudentsCount = (students || []).filter(s => {
                        const sp = s.period || circlePeriodMap.get(s.circleId);
                        return sp === p;
                      }).length;

                      return (
                        <div 
                          key={p}
                          onClick={() => {
                            if (isAllSelected) {
                              setSelectedExportPeriods([p]);
                            } else if (selectedExportPeriods.includes(p)) {
                              const next = selectedExportPeriods.filter(item => item !== p);
                              setSelectedExportPeriods(next.length > 0 ? next : ['all']);
                            } else {
                              setSelectedExportPeriods([...selectedExportPeriods, p]);
                            }
                          }}
                          className={`p-3 rounded-xl border-2 cursor-pointer transition-all flex items-center justify-between ${
                            isPeriodSelected
                              ? 'border-emerald-600 bg-emerald-50/50 shadow-2xs'
                              : 'border-slate-100 hover:border-slate-300 bg-white'
                          }`}
                        >
                          <div className="flex items-center gap-2.5">
                            <div className={`w-5 h-5 rounded-md flex items-center justify-center border transition-colors ${
                              isPeriodSelected ? 'bg-emerald-600 border-emerald-600 text-white' : 'border-slate-300 bg-white'
                            }`}>
                              {isPeriodSelected && <Check size={13} />}
                            </div>
                            <span className="font-bold text-slate-800 text-sm">فترة {p}</span>
                          </div>
                          <span className="text-[11px] px-2 py-0.5 rounded-lg bg-slate-100 text-slate-600 font-bold">
                            {periodStudentsCount} طالب • {periodCirclesCount} حلقة
                          </span>
                        </div>
                      );
                    })}
                  </div>
                  
                  <div className="flex gap-3 pt-2">
                    <button
                      onClick={() => {
                        setShowExportPeriodModal(false);
                        executeExportActive(selectedExportPeriods);
                      }}
                      className="flex-1 bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-3 rounded-xl transition-all cursor-pointer text-sm shadow-sm"
                    >
                      {isAllSelected
                        ? 'تحميل النسخة الكاملة'
                        : `تحميل بيانات (${selectedExportPeriods.join(' + ')})`}
                    </button>
                    <button
                      onClick={() => setShowExportPeriodModal(false)}
                      className="flex-1 bg-slate-50 hover:bg-slate-100 text-slate-600 border border-slate-200 font-bold py-3 rounded-xl transition-all cursor-pointer text-sm"
                    >
                      إلغاء
                    </button>
                  </div>
                </div>
              </motion.div>
            </div>
          );
        })()}
      </AnimatePresence>

      {/* Modern Confirmation Dialog / Modal */}
      <AnimatePresence>
        {showConfirmModal && confirmAction && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            {/* Backdrop */}
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => {
                if (!isApplying) setShowConfirmModal(false);
              }}
              className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
            />
            
            {/* Modal Body */}
            <motion.div 
              initial={{ scale: 0.95, y: 15, opacity: 0 }}
              animate={{ scale: 1, y: 0, opacity: 1 }}
              exit={{ scale: 0.95, y: 15, opacity: 0 }}
              className="relative w-full max-w-lg overflow-hidden rounded-3xl border border-slate-200 bg-white p-6 shadow-xl z-10"
              dir="rtl"
            >
              <div className="flex flex-col items-center text-center space-y-3.5">
                <div className={`p-4 rounded-full ${confirmAction.type === 'delete' ? 'bg-rose-50 text-rose-600' : 'bg-amber-50 text-[#D9952C]'} scale-110 mb-1`}>
                  {confirmAction.type === 'delete' ? (
                    <Trash2 size={26} />
                  ) : (
                    <AlertTriangle size={26} className="animate-pulse" />
                  )}
                </div>

                <h3 className="text-lg font-black text-slate-800">
                  {confirmAction.type === 'delete' ? 'تأكيد الحذف النهائي' : 'تأكيد استعادة وتنشيط البيانات'}
                </h3>

                <p className="text-sm text-slate-550 leading-relaxed font-bold">
                  {confirmAction.type === 'delete' ? (
                    <>هل أنت متأكد من حذف نسخة البيانات الاحتياطية <span className="text-[#1B365D] font-extrabold font-serif">[{confirmAction.name}]</span> نهائياً؟ لا يمكن التراجع عن هذه الخطوة.</>
                  ) : restoreArchivesOnly ? (
                    <span className="text-indigo-800 block mb-2 font-black bg-indigo-50 p-3 rounded-xl border border-indigo-200">
                      ✅ وضع استعادة الأرشيف فقط: سيتم استعادة ودمج سجلات الأرشيف الشهري فقط دون المساس بالطلاب أو الحلقات أو المعلمين أو الحضور أو أي بيانات أخرى موجودة بالنسخة الفعلية!
                    </span>
                  ) : confirmAction.type === 'restore' ? (
                    <>
                      {!selectedRestorePeriods.includes('all') && selectedRestorePeriods.length > 0 ? (
                        <span className="text-emerald-800 block mb-2 font-black bg-emerald-50 p-3 rounded-xl border border-emerald-200">
                          ✅ وضع التحديث الجزئي الآمن: سيتم تحديث بيانات فترة [{selectedRestorePeriods.join('، ')}] فقط (طلابها، حلقاتها، معلميها، وحضورها) دون المساس ببيانات أي فترة أخرى في الموقع!
                        </span>
                      ) : (
                        <span className="text-rose-700 block mb-2 font-bold bg-rose-50 p-3 rounded-xl border border-rose-200">
                          ⚠️ وضع الاستبدال الشامل: سيتم استبدال كافة البيانات الحالية لكافة الفترات بالملف المرفوع بالكامل!
                        </span>
                      )}
                      سيتم أخذ نسخة احتياطية كاملة تلقائياً على الخادم قبل التعديل لضمان عدم ضياع أي بيانات سابقة.
                    </>
                  ) : (
                    <>
                      {snapshotPeriodFilter !== 'all' ? (
                        <span className="text-emerald-800 block mb-2 font-black bg-emerald-50 p-3 rounded-xl border border-emerald-200">
                          ✅ سيتم استعادة بيانات فترة [{snapshotPeriodFilter}] فقط من النسخة [{confirmAction.name}] دون التأثير على باقي الفترات!
                        </span>
                      ) : (
                        <>تحذير: هذه العملية ستستعيد كافة الفترات من النسخة الاحتياطية <span className="text-[#1B365D] font-extrabold">[{confirmAction.name}]</span>! وسيتم حفظ البيانات الحالية تلقائياً قبل الاستبدال.</>
                      )}
                    </>
                  )}
                </p>

                {(confirmAction.type === 'restore' || confirmAction.type === 'restore_snapshot') && !isApplying && (
                  <div className="w-full space-y-3 mt-2">
                    <div
                      onClick={() => setRestoreArchivesOnly(!restoreArchivesOnly)}
                      className={`w-full p-3 rounded-xl border-2 cursor-pointer transition-all flex items-center justify-between gap-2 text-right ${
                        restoreArchivesOnly
                          ? 'border-indigo-600 bg-indigo-50/90 shadow-2xs'
                          : 'border-slate-200 bg-slate-50/70 hover:border-indigo-300'
                      }`}
                    >
                      <div>
                        <span className="text-xs font-black text-slate-800 block">
                          استعادة الأرشيف فقط دون المساس بأي بيانات أخرى
                        </span>
                        <span className="text-[10px] text-slate-500 font-bold block mt-0.5">
                          فعّل هذا الخيار إذا كنت تريد استرجاع الأشهر المؤرشفة فقط مع بقاء كافة البيانات الحالية كما هي
                        </span>
                      </div>
                      <div
                        className={`w-5 h-5 rounded-md flex items-center justify-center border shrink-0 transition-colors ${
                          restoreArchivesOnly
                            ? 'bg-indigo-600 border-indigo-600 text-white'
                            : 'border-slate-300 bg-white'
                        }`}
                      >
                        {restoreArchivesOnly && <Check size={13} />}
                      </div>
                    </div>

                    <div className="w-full text-right bg-rose-50 p-4 rounded-xl border border-rose-200">
                      <label className="block text-xs font-bold text-rose-700 mb-2">
                        لتأكيد هذه العملية، يرجى كتابة كلمة <span className="font-black">استعادة</span> أدناه:
                      </label>
                      <input 
                        type="text" 
                        value={restoreConfirmText}
                        onChange={e => setRestoreConfirmText(e.target.value)}
                        placeholder="استعادة"
                        className="w-full p-2 border border-rose-300 rounded-lg text-sm bg-white"
                        dir="rtl"
                      />
                    </div>
                  </div>
                )}

                {isApplying ? (
                  <div className="flex flex-col items-center gap-2.5 pt-4">
                    <RefreshCw className="animate-spin text-[#D9952C]" size={28} />
                    <span className="text-xs text-slate-500 font-extrabold">يجري تنصيب وحفظ النسخ وتحديث الموقع، يرجى الانتظار...</span>
                  </div>
                ) : (
                  <div className="flex items-center gap-3 w-full pt-4">
                    {confirmAction.type === 'delete' ? (
                      <button
                        onClick={() => executeDeleteSnapshot(confirmAction.id!)}
                        className="flex-1 bg-rose-600 hover:bg-rose-700 text-white font-bold py-3 rounded-2xl cursor-pointer text-sm"
                      >
                        نعم، احذف نهائياً
                      </button>
                    ) : confirmAction.type === 'restore_snapshot' ? (
                      <button
                        onClick={() => executeRestoreSnapshot(confirmAction.id!)}
                        disabled={restoreConfirmText !== 'استعادة'}
                        className={`flex-1 font-bold py-3 rounded-2xl text-sm transition-all ${
                          restoreConfirmText === 'استعادة' 
                            ? 'bg-[#D9952C] hover:bg-[#C28525] text-white cursor-pointer shadow-md' 
                            : 'bg-slate-200 text-slate-400 cursor-not-allowed'
                        }`}
                      >
                        تأكيد التنشيط والتجديد
                      </button>
                    ) : (
                      <button
                        onClick={executeRestore}
                        disabled={restoreConfirmText !== 'استعادة'}
                        className={`flex-1 font-bold py-3 rounded-2xl text-sm transition-all ${
                          restoreConfirmText === 'استعادة' 
                            ? 'bg-[#D9952C] hover:bg-[#C28525] text-white cursor-pointer shadow-md' 
                            : 'bg-slate-200 text-slate-400 cursor-not-allowed'
                        }`}
                      >
                        تأكيد الاستيراد والتفعيل
                      </button>
                    )}

                    <button
                      onClick={() => setShowConfirmModal(false)}
                      className="flex-1 bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-600 font-bold py-3 rounded-2xl cursor-pointer text-sm"
                    >
                      إلغاء التراجع
                    </button>
                  </div>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
