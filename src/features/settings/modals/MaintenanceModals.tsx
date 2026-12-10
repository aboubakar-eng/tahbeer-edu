import React from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  Trophy,
  RotateCcw,
  Trash2,
  X,
  Check,
  CheckCircle,
  AlertTriangle,
  RefreshCw,
  ShieldCheck,
  Users,
  Target,
  Layers,
} from "lucide-react";
import { getStoredPeriods } from "../../../components/PeriodSelect";

export interface MaintenanceModalsProps {
  backup: any;
}

export function MaintenanceModals({ backup }: MaintenanceModalsProps) {
  const {
    circles,
    students,
    activeStats,
    showResetPointsModal,
    setShowResetPointsModal,
    pointsResetScope,
    setPointsResetScope,
    selectedCircleIdsForReset,
    setSelectedCircleIdsForReset,
    selectedStudentIdsForReset = [],
    setSelectedStudentIdsForReset,
    studentResetCircleFilter = 'all',
    setStudentResetCircleFilter,
    studentResetSearchQuery = '',
    setStudentResetSearchQuery,
    clearBehaviorNotesToo,
    setClearBehaviorNotesToo,
    isResettingPoints,
    pointsResetConfirmText,
    setPointsResetConfirmText,
    handleExecutePointsReset,
    showWipeSiteModal,
    setShowWipeSiteModal,
    wipeScope,
    setWipeScope,
    selectedWipePeriods,
    setSelectedWipePeriods,
    saveAutoBackupBeforeWipe,
    setSaveAutoBackupBeforeWipe,
    isWipingSite,
    wipeConfirmText,
    setWipeConfirmText,
    handleExecuteSiteWipe,
  } = backup;

  const circleNameMap = React.useMemo(() => {
    const m = new Map<string, string>();
    (circles || []).forEach((c: any) => {
      if (c?.id) m.set(c.id, c.name || 'حلقة');
    });
    return m;
  }, [circles]);

  const filteredStudentsForReset = React.useMemo(() => {
    const q = (studentResetSearchQuery || '').trim().toLowerCase();
    return (students || []).filter((s: any) => {
      if (!s || s.isDeleted) return false;
      if (studentResetCircleFilter !== 'all' && s.circleId !== studentResetCircleFilter) {
        return false;
      }
      if (q && !(s.fullName || '').toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [students, studentResetCircleFilter, studentResetSearchQuery]);

  return (
    <>
      {/* 🎯 Points & Recitation Tracking Reset Modal */}
      <AnimatePresence>
        {showResetPointsModal && (
          <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => {
                if (!isResettingPoints) setShowResetPointsModal(false);
              }}
              className="absolute inset-0 bg-slate-900/50 backdrop-blur-sm"
            />

            <motion.div
              initial={{ scale: 0.95, y: 15, opacity: 0 }}
              animate={{ scale: 1, y: 0, opacity: 1 }}
              exit={{ scale: 0.95, y: 15, opacity: 0 }}
              className="relative w-full max-w-xl overflow-hidden rounded-3xl border border-slate-200 bg-white p-5 sm:p-6 shadow-2xl z-10 max-h-[90vh] flex flex-col"
              dir="rtl"
            >
              {/* Header */}
              <div className="flex items-center justify-between pb-3 border-b border-slate-100 shrink-0">
                <div className="flex items-center gap-2.5">
                  <div className="p-2 bg-amber-50 text-amber-600 rounded-xl">
                    <Trophy size={20} />
                  </div>
                  <div>
                    <h3 className="text-base sm:text-lg font-black text-slate-800">
                      تصفير سجلات الحفظ والتسميع للشهر الحالي
                    </h3>
                    <p className="text-xs text-slate-500 font-bold">
                      حدد نطاق التصفير (طالب محدد أو حلقات معينة أو كافة الحلقات)
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={isResettingPoints}
                  onClick={() => setShowResetPointsModal(false)}
                  className="p-1.5 text-slate-400 hover:text-slate-600 rounded-xl hover:bg-slate-100 transition-colors cursor-pointer"
                >
                  <X size={18} />
                </button>
              </div>

              {/* Scrollable Content */}
              <div className="overflow-y-auto space-y-4 py-4 pr-1 pl-1 flex-1 custom-scrollbar">
                {/* Scope Selection */}
                <div className="space-y-2">
                  <label className="text-xs font-black text-slate-700 block">نطاق التصفير المطلوب:</label>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    <label
                      onClick={() => setPointsResetScope('selected_students')}
                      className={`flex items-start gap-2.5 p-3 rounded-2xl border-2 transition-all cursor-pointer ${
                        pointsResetScope === 'selected_students'
                          ? 'border-[#064E3B] bg-emerald-50/60 shadow-xs'
                          : 'border-slate-200 bg-white hover:border-slate-300'
                      }`}
                    >
                      <input
                        type="radio"
                        name="pointsResetScope"
                        checked={pointsResetScope === 'selected_students'}
                        onChange={() => setPointsResetScope('selected_students')}
                        className="mt-1 accent-[#064E3B] cursor-pointer"
                      />
                      <div>
                        <span className="font-black text-xs sm:text-sm text-slate-800 block">
                          طالب أو طلاب معينين 👤
                        </span>
                        <span className="text-[11px] text-slate-500 font-bold">
                          تصفير سجلات الشهر لطالب واحد أو أكثر
                        </span>
                      </div>
                    </label>

                    <label
                      onClick={() => setPointsResetScope('selected_circles')}
                      className={`flex items-start gap-2.5 p-3 rounded-2xl border-2 transition-all cursor-pointer ${
                        pointsResetScope === 'selected_circles'
                          ? 'border-indigo-500 bg-indigo-50/60 shadow-xs'
                          : 'border-slate-200 bg-white hover:border-slate-300'
                      }`}
                    >
                      <input
                        type="radio"
                        name="pointsResetScope"
                        checked={pointsResetScope === 'selected_circles'}
                        onChange={() => setPointsResetScope('selected_circles')}
                        className="mt-1 accent-indigo-600 cursor-pointer"
                      />
                      <div>
                        <span className="font-black text-xs sm:text-sm text-slate-800 block">
                          تحديد حلقات معينة 🎯
                        </span>
                        <span className="text-[11px] text-slate-500 font-bold">
                          اختيار حلقة أو عدة حلقات وتصفير طلابها فقط
                        </span>
                      </div>
                    </label>

                    <label
                      onClick={() => setPointsResetScope('all')}
                      className={`flex items-start gap-2.5 p-3 rounded-2xl border-2 transition-all cursor-pointer ${
                        pointsResetScope === 'all'
                          ? 'border-amber-500 bg-amber-50/60 shadow-xs'
                          : 'border-slate-200 bg-white hover:border-slate-300'
                      }`}
                    >
                      <input
                        type="radio"
                        name="pointsResetScope"
                        checked={pointsResetScope === 'all'}
                        onChange={() => setPointsResetScope('all')}
                        className="mt-1 accent-amber-600 cursor-pointer"
                      />
                      <div>
                        <span className="font-black text-xs sm:text-sm text-slate-800 block">
                          تصفير الكل (كافة الحلقات)
                        </span>
                        <span className="text-[11px] text-slate-500 font-bold">
                          تصفير سجلات جميع طلاب المجمع
                        </span>
                      </div>
                    </label>
                  </div>
                </div>

                {/* Specific Students Multi-Select List */}
                {pointsResetScope === 'selected_students' && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    className="space-y-2.5 bg-slate-50 p-3.5 rounded-2xl border border-slate-200"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-black text-slate-700">
                        اختر الطالب (أو الطلاب) المراد تصفير سجلاتهم للشهر الحالي ({selectedStudentIdsForReset.length} محدد):
                      </span>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            setSelectedStudentIdsForReset &&
                            setSelectedStudentIdsForReset(
                              Array.from(
                                new Set([
                                  ...selectedStudentIdsForReset,
                                  ...filteredStudentsForReset.map((s: any) => s.id),
                                ])
                              )
                            )
                          }
                          className="text-[10px] text-[#064E3B] font-bold hover:underline cursor-pointer"
                        >
                          تحديد المعروض
                        </button>
                        <span className="text-slate-300">|</span>
                        <button
                          type="button"
                          onClick={() => setSelectedStudentIdsForReset && setSelectedStudentIdsForReset([])}
                          className="text-[10px] text-slate-500 font-bold hover:underline cursor-pointer"
                        >
                          إلغاء التحديد
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <select
                        value={studentResetCircleFilter}
                        onChange={(e) =>
                          setStudentResetCircleFilter && setStudentResetCircleFilter(e.target.value)
                        }
                        className="p-2 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700 outline-none"
                      >
                        <option value="all">كل الحلقات ({students.length})</option>
                        {circles.map((c: any) => (
                          <option key={c.id} value={c.id}>
                            {c.name}
                          </option>
                        ))}
                      </select>

                      <input
                        type="text"
                        value={studentResetSearchQuery}
                        onChange={(e) =>
                          setStudentResetSearchQuery && setStudentResetSearchQuery(e.target.value)
                        }
                        placeholder="ابحث باسم الطالب..."
                        className="p-2 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-800 outline-none"
                      />
                    </div>

                    {filteredStudentsForReset.length === 0 ? (
                      <p className="text-xs text-slate-400 font-bold py-2 text-center">
                        لا يوجد طلاب مطابقون للبحث
                      </p>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-48 overflow-y-auto custom-scrollbar p-1">
                        {filteredStudentsForReset.map((student: any) => {
                          const isSelected = selectedStudentIdsForReset.includes(student.id);
                          const cName =
                            (student.circleId && circleNameMap.get(student.circleId)) || 'بدون حلقة';
                          return (
                            <label
                              key={student.id}
                              className={`flex items-center justify-between p-2.5 rounded-xl border transition-all cursor-pointer ${
                                isSelected
                                  ? 'bg-emerald-50 border-emerald-400 text-emerald-950 font-bold shadow-2xs'
                                  : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                              }`}
                            >
                              <div className="flex items-center gap-2 min-w-0">
                                <input
                                  type="checkbox"
                                  checked={isSelected}
                                  onChange={(e) => {
                                    if (!setSelectedStudentIdsForReset) return;
                                    if (e.target.checked) {
                                      setSelectedStudentIdsForReset([
                                        ...selectedStudentIdsForReset,
                                        student.id,
                                      ]);
                                    } else {
                                      setSelectedStudentIdsForReset(
                                        selectedStudentIdsForReset.filter((id: string) => id !== student.id)
                                      );
                                    }
                                  }}
                                  className="w-4 h-4 accent-[#064E3B] rounded border-slate-300 cursor-pointer shrink-0"
                                />
                                <span className="text-xs truncate">{student.fullName}</span>
                              </div>
                              <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 font-bold truncate max-w-[90px] shrink-0">
                                {cName}
                              </span>
                            </label>
                          );
                        })}
                      </div>
                    )}
                  </motion.div>
                )}

                {/* Specific Circles Multi-Select List */}
                {pointsResetScope === 'selected_circles' && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    className="space-y-2.5 bg-slate-50 p-3.5 rounded-2xl border border-slate-200"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-black text-slate-700">
                        اختر الحلقات المراد تصفير نقاط طلابها:
                      </span>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => setSelectedCircleIdsForReset(circles.map((c: any) => c.id))}
                          className="text-[10px] text-indigo-600 font-bold hover:underline cursor-pointer"
                        >
                          تحديد الكل
                        </button>
                        <span className="text-slate-300">|</span>
                        <button
                          type="button"
                          onClick={() => setSelectedCircleIdsForReset([])}
                          className="text-[10px] text-slate-500 font-bold hover:underline cursor-pointer"
                        >
                          إلغاء التحديد
                        </button>
                      </div>
                    </div>

                    {circles.length === 0 ? (
                      <p className="text-xs text-slate-400 font-bold py-2 text-center">لا توجد حلقات مسجلة حالياً</p>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-48 overflow-y-auto custom-scrollbar p-1">
                        {circles.map((circle: any) => {
                          const isSelected = selectedCircleIdsForReset.includes(circle.id);
                          const studentCount = students.filter((s: any) => s.circleId === circle.id).length;
                          return (
                            <label
                              key={circle.id}
                              className={`flex items-center justify-between p-2.5 rounded-xl border transition-all cursor-pointer ${
                                isSelected
                                  ? 'bg-indigo-50 border-indigo-300 text-indigo-900 font-bold shadow-2xs'
                                  : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                              }`}
                            >
                              <div className="flex items-center gap-2 min-w-0">
                                <input
                                  type="checkbox"
                                  checked={isSelected}
                                  onChange={(e) => {
                                    if (e.target.checked) {
                                      setSelectedCircleIdsForReset([...selectedCircleIdsForReset, circle.id]);
                                    } else {
                                      setSelectedCircleIdsForReset(selectedCircleIdsForReset.filter((id: string) => id !== circle.id));
                                    }
                                  }}
                                  className="w-4 h-4 text-indigo-600 rounded border-slate-300 focus:ring-indigo-500 cursor-pointer"
                                />
                                <span className="text-xs truncate">{circle.name}</span>
                              </div>
                              <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 font-mono shrink-0">
                                {studentCount} طالب
                              </span>
                            </label>
                          );
                        })}
                      </div>
                    )}
                  </motion.div>
                )}

                {/* Additional Option: Behavior Notes */}
                <label className="flex items-center gap-2 p-3 bg-slate-50 border border-slate-200/80 rounded-xl cursor-pointer">
                  <input
                    type="checkbox"
                    checked={clearBehaviorNotesToo}
                    onChange={(e) => setClearBehaviorNotesToo(e.target.checked)}
                    className="w-4 h-4 text-amber-600 rounded border-slate-300 focus:ring-amber-500 cursor-pointer"
                  />
                  <span className="text-xs font-bold text-slate-700">
                    تصفير الملاحظات السلوكية أيضاً للطلاب المحددين
                  </span>
                </label>

                {/* Safety Confirmation Text */}
                <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-2xl space-y-2 text-right">
                  <div className="flex items-center gap-2 text-rose-700 font-black text-xs">
                    <AlertTriangle size={16} />
                    <span>تأكيد الأمان والحماية:</span>
                  </div>
                  <p className="text-[11px] text-rose-800 leading-relaxed font-bold">
                    سيتم أخذ نسخة احتياطية محلية تلقائياً قبل التصفير لضمان الأمان. لتأكيد هذا الإجراء، يرجى كتابة كلمة <span className="font-black underline">تصفير</span> أدناه:
                  </p>
                  <input
                    type="text"
                    value={pointsResetConfirmText}
                    onChange={(e) => setPointsResetConfirmText(e.target.value)}
                    placeholder="تصفير"
                    className="w-full p-2.5 border border-rose-300 rounded-xl text-xs font-bold bg-white text-slate-800 outline-none focus:border-rose-500 focus:ring-2 focus:ring-rose-100 text-center"
                    dir="rtl"
                  />
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center gap-3 pt-3 border-t border-slate-100 shrink-0">
                <button
                  type="button"
                  disabled={isResettingPoints}
                  onClick={() => setShowResetPointsModal(false)}
                  className="flex-1 py-2.5 px-4 bg-slate-100 hover:bg-slate-200 text-slate-600 font-bold rounded-xl text-xs transition-colors cursor-pointer"
                >
                  إلغاء
                </button>
                <button
                  type="button"
                  disabled={isResettingPoints || pointsResetConfirmText.trim() !== 'تصفير'}
                  onClick={handleExecutePointsReset}
                  className={`flex-1 py-2.5 px-4 font-black rounded-xl text-xs transition-all flex items-center justify-center gap-2 ${
                    pointsResetConfirmText.trim() === 'تصفير' && !isResettingPoints
                      ? 'bg-rose-600 hover:bg-rose-700 text-white shadow-md cursor-pointer active:scale-95'
                      : 'bg-slate-200 text-slate-400 cursor-not-allowed'
                  }`}
                >
                  {isResettingPoints ? (
                    <>
                      <RefreshCw size={14} className="animate-spin" />
                      <span>جاري التصفير...</span>
                    </>
                  ) : (
                    <>
                      <RotateCcw size={14} />
                      <span>تأكيد تصفير النقاط والتسميع</span>
                    </>
                  )}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* 🚨 Comprehensive Site Data Wipe Modal */}
      <AnimatePresence>
        {showWipeSiteModal && (() => {
          const storedPeriods = getStoredPeriods();
          const circlePeriodMap = new Map<string, string>();
          (circles || []).forEach(c => {
            if (c?.id && c?.period) circlePeriodMap.set(c.id, c.period);
          });

          return (
            <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4">
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => {
                  if (!isWipingSite) setShowWipeSiteModal(false);
                }}
                className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
              />

              <motion.div
                initial={{ scale: 0.95, y: 15, opacity: 0 }}
                animate={{ scale: 1, y: 0, opacity: 1 }}
                exit={{ scale: 0.95, y: 15, opacity: 0 }}
                className="relative w-full max-w-xl overflow-hidden rounded-3xl border-2 border-rose-200 bg-white p-5 sm:p-6 shadow-2xl z-10 max-h-[90vh] flex flex-col"
                dir="rtl"
              >
                {/* Header */}
                <div className="flex items-center justify-between pb-3 border-b border-rose-100 shrink-0">
                  <div className="flex items-center gap-2.5">
                    <div className="p-2.5 bg-rose-100 text-rose-600 rounded-xl border border-rose-200">
                      <Trash2 size={22} />
                    </div>
                    <div>
                      <h3 className="text-base sm:text-lg font-black text-rose-950">
                        مسح شامل لجميع بيانات الموقع
                      </h3>
                      <p className="text-xs text-rose-700 font-bold">
                        إعادة ضبط شاملة لقاعدة البيانات المركزية والمحلية
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={isWipingSite}
                    onClick={() => setShowWipeSiteModal(false)}
                    className="p-1.5 text-slate-400 hover:text-slate-600 rounded-xl hover:bg-slate-100 transition-colors cursor-pointer"
                  >
                    <X size={18} />
                  </button>
                </div>

                {/* Scrollable Content */}
                <div className="overflow-y-auto space-y-4 py-4 pr-1 pl-1 flex-1 custom-scrollbar">
                  {/* Scope Selection */}
                  <div className="space-y-2">
                    <label className="text-xs font-black text-slate-700 block">حدد نطاق المسح المطلوب:</label>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <label
                        onClick={() => setWipeScope('all')}
                        className={`flex items-start gap-3 p-3.5 rounded-2xl border-2 transition-all cursor-pointer ${
                          wipeScope === 'all'
                            ? 'border-rose-600 bg-rose-50/70 shadow-xs'
                            : 'border-slate-200 bg-white hover:border-slate-300'
                        }`}
                      >
                        <input
                          type="radio"
                          name="wipeScope"
                          checked={wipeScope === 'all'}
                          onChange={() => setWipeScope('all')}
                          className="mt-1 accent-rose-600 cursor-pointer"
                        />
                        <div>
                          <span className="font-black text-xs sm:text-sm text-rose-950 block">
                            مسح شامل لكافة بيانات الموقع 🚨
                          </span>
                          <span className="text-[11px] text-rose-800 font-bold">
                            مسح جميع الفترات والطلاب ({activeStats.students}) والحلقات ({activeStats.circles}) والمعلمين ({activeStats.teachers}) والأرشيف بالكامل
                          </span>
                        </div>
                      </label>

                      <label
                        onClick={() => setWipeScope('selected_periods')}
                        className={`flex items-start gap-3 p-3.5 rounded-2xl border-2 transition-all cursor-pointer ${
                          wipeScope === 'selected_periods'
                            ? 'border-amber-600 bg-amber-50/70 shadow-xs'
                            : 'border-slate-200 bg-white hover:border-slate-300'
                        }`}
                      >
                        <input
                          type="radio"
                          name="wipeScope"
                          checked={wipeScope === 'selected_periods'}
                          onChange={() => setWipeScope('selected_periods')}
                          className="mt-1 accent-amber-600 cursor-pointer"
                        />
                        <div>
                          <span className="font-black text-xs sm:text-sm text-slate-800 block">
                            مسح بيانات فترة محددة فقط 🎯
                          </span>
                          <span className="text-[11px] text-slate-500 font-bold">
                            حذف طلاب وحلقات ومعلمي فترة معينة دون المساس بباقي الفترات
                          </span>
                        </div>
                      </label>
                    </div>
                  </div>

                  {/* Period Selector when 'selected_periods' is active */}
                  {wipeScope === 'selected_periods' && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      className="space-y-2.5 bg-amber-50/60 p-3.5 rounded-2xl border border-amber-200"
                    >
                      <span className="text-xs font-black text-amber-950 block">
                        اختر الفترة (أو الفترات) المراد مسح بياناتها بالكامل:
                      </span>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {storedPeriods.map(p => {
                          const isSelected = selectedWipePeriods.includes(p);
                          const pCircles = (circles || []).filter(c => c.period === p).length;
                          const pStudents = (students || []).filter(s => {
                            const sp = s.period || circlePeriodMap.get(s.circleId);
                            return sp === p;
                          }).length;

                          return (
                            <label
                              key={p}
                              className={`flex items-center justify-between p-2.5 rounded-xl border transition-all cursor-pointer ${
                                isSelected
                                  ? 'bg-amber-100/80 border-amber-500 text-amber-950 font-black shadow-2xs'
                                  : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50 font-bold'
                              }`}
                            >
                              <div className="flex items-center gap-2">
                                <input
                                  type="checkbox"
                                  checked={isSelected}
                                  onChange={e => {
                                    if (e.target.checked) {
                                      setSelectedWipePeriods([...selectedWipePeriods, p]);
                                    } else {
                                      setSelectedWipePeriods(selectedWipePeriods.filter(item => item !== p));
                                    }
                                  }}
                                  className="w-4 h-4 accent-amber-600 rounded cursor-pointer"
                                />
                                <span className="text-xs">فترة {p}</span>
                              </div>
                              <span className="text-[10px] px-2 py-0.5 rounded-lg bg-slate-100 text-slate-600 font-bold">
                                {pStudents} طالب • {pCircles} حلقة
                              </span>
                            </label>
                          );
                        })}
                      </div>
                    </motion.div>
                  )}

                  {/* Summary of what gets deleted */}
                  <div className="bg-slate-50 border border-slate-200 rounded-2xl p-3.5 space-y-2 text-xs font-bold text-slate-700">
                    <div className="font-black text-slate-800 flex items-center gap-1.5">
                      <AlertTriangle size={15} className="text-rose-600 shrink-0" />
                      <span>ماذا يشمل هذا المسح؟</span>
                    </div>
                    <ul className="list-disc list-inside space-y-1 text-[11px] text-slate-600 leading-relaxed">
                      <li>مسح جميع سجلات الطلاب، الحلقات، المعلمين، وحسابات دخول المعلمين والمشرفين الفرعيين.</li>
                      <li>مسح كافة سجلات الحضور والغياب، الأرشيف الشهري، المصروفات، التحديات، والبرامج.</li>
                      <li className="text-emerald-700 font-black">يتم الاحتفاظ بحساب المشرف العام الأساسي وإعدادات اسم وشعار المجمع حتى لا يتم قفل النظام عليك.</li>
                    </ul>
                  </div>

                  {/* Auto-Backup Safety Option */}
                  <label className="flex items-center gap-2.5 p-3 bg-emerald-50/90 border border-emerald-200 rounded-xl cursor-pointer">
                    <input
                      type="checkbox"
                      checked={saveAutoBackupBeforeWipe}
                      onChange={e => setSaveAutoBackupBeforeWipe(e.target.checked)}
                      className="w-4 h-4 accent-emerald-600 rounded cursor-pointer"
                    />
                    <div>
                      <span className="text-xs font-black text-emerald-950 block">
                        🛡️ حفظ نسخة احتياطية كاملة تلقائياً في سجل النسخ قبل المسح (موصى به بشدة)
                      </span>
                      <span className="text-[10px] font-bold text-emerald-700 block">
                        يتيح لك التراجع واستعادة بياناتك بضغطة زر واحدة من "سجل وقائمة النسخ الاحتياطية" في أي وقت
                      </span>
                    </div>
                  </label>

                  {/* Final Confirmation Text Input */}
                  <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-2xl space-y-2 text-right">
                    <label className="block text-xs font-black text-rose-800">
                      لتأكيد عملية المسح النهائي، يرجى كتابة عبارة <span className="underline font-black text-rose-950">مسح شامل</span> في الحقل أدناه:
                    </label>
                    <input
                      type="text"
                      value={wipeConfirmText}
                      onChange={e => setWipeConfirmText(e.target.value)}
                      placeholder="مسح شامل"
                      className="w-full p-2.5 border border-rose-300 rounded-xl text-xs font-black bg-white text-slate-800 outline-none focus:border-rose-600 focus:ring-2 focus:ring-rose-100 text-center"
                      dir="rtl"
                    />
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="flex items-center gap-3 pt-3 border-t border-slate-100 shrink-0">
                  <button
                    type="button"
                    disabled={isWipingSite}
                    onClick={() => setShowWipeSiteModal(false)}
                    className="flex-1 py-2.5 px-4 bg-slate-100 hover:bg-slate-200 text-slate-600 font-bold rounded-xl text-xs transition-colors cursor-pointer"
                  >
                    إلغاء وتراجع
                  </button>
                  <button
                    type="button"
                    disabled={
                      isWipingSite ||
                      wipeConfirmText.trim() !== 'مسح شامل' ||
                      (wipeScope === 'selected_periods' && selectedWipePeriods.length === 0)
                    }
                    onClick={handleExecuteSiteWipe}
                    className={`flex-1 py-2.5 px-4 font-black rounded-xl text-xs transition-all flex items-center justify-center gap-2 ${
                      wipeConfirmText.trim() === 'مسح شامل' &&
                      !(wipeScope === 'selected_periods' && selectedWipePeriods.length === 0) &&
                      !isWipingSite
                        ? 'bg-rose-600 hover:bg-rose-700 text-white shadow-md shadow-rose-200 cursor-pointer active:scale-95'
                        : 'bg-slate-200 text-slate-400 cursor-not-allowed'
                    }`}
                  >
                    {isWipingSite ? (
                      <>
                        <RefreshCw size={15} className="animate-spin" />
                        <span>جاري المسح الشامل...</span>
                      </>
                    ) : (
                      <>
                        <Trash2 size={15} />
                        <span>
                          {wipeScope === 'all'
                            ? 'تأكيد المسح الشامل لكافة البيانات الآن'
                            : `تأكيد مسح فترة (${selectedWipePeriods.join('، ') || '...'})`}
                        </span>
                      </>
                    )}
                  </button>
                </div>
              </motion.div>
            </div>
          );
        })()}
      </AnimatePresence>
    </>
  );
}
