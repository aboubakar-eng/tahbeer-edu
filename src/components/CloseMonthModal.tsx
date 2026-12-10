import React, { useState } from 'react';
import { motion } from 'motion/react';
import { Archive, CalendarDays, ShieldCheck, XCircle } from 'lucide-react';
import { CloseMonthModalProps } from '../types';
import {
  ACADEMIC_MONTHS,
  addDaysToIsoDate,
  getCycleWeeksCount,
  resolveCycleEndDate,
  validateCycleDateRange,
} from '../core/engines/calendar';
import {
  buildCyclePayloadFromForm,
  CycleFormFields,
  CycleFormValues,
} from '../features/cycles/CycleFormFields';

export const CloseMonthModal: React.FC<CloseMonthModalProps> = ({
  onClose,
  onConfirm,
  currentTrackingMonth,
  currentTrackingYear,
  activeCycle,
  onCloseActiveCycle,
}) => {
  const [monthName, setMonthName] = useState(() => {
    if (activeCycle?.name) return activeCycle.name;
    const mName = ACADEMIC_MONTHS[currentTrackingMonth] || `شهر ${currentTrackingMonth + 1}`;
    return `${mName} ${currentTrackingYear} هـ`;
  });
  const [newStartDate, setNewStartDate] = useState('');

  const nextMonthDefault = currentTrackingMonth === 11 ? 0 : currentTrackingMonth + 1;
  const nextYearDefault = currentTrackingMonth === 11 ? currentTrackingYear + 1 : currentTrackingYear;

  const [newTrackingMonth, setNewTrackingMonth] = useState(nextMonthDefault);
  const [newTrackingYear, setNewTrackingYear] = useState(nextYearDefault);

  const [createNextCycle, setCreateNextCycle] = useState(false);
  const defaultNextStart = activeCycle?.endDate
    ? addDaysToIsoDate(activeCycle.endDate, 1)
    : new Date().toISOString().split('T')[0];
  const defaultWeeks = activeCycle ? getCycleWeeksCount(activeCycle) || 4 : 4;
  const [nextCycleForm, setNextCycleForm] = useState<CycleFormValues>(() => ({
    name: '',
    startDate: defaultNextStart,
    durationMethod: activeCycle?.durationMethod || 'start_and_weeks',
    weeksCount: defaultWeeks,
    endDate: resolveCycleEndDate({
      startDate: defaultNextStart,
      durationMethod: activeCycle?.durationMethod || 'start_and_weeks',
      weeksCount: defaultWeeks,
    }),
  }));
  const [isSubmitting, setIsSubmitting] = useState(false);

  const isCycleCloseMode = Boolean(activeCycle && onCloseActiveCycle);
  const nextCycleValidation = validateCycleDateRange(
    nextCycleForm.startDate,
    resolveCycleEndDate({
      startDate: nextCycleForm.startDate,
      durationMethod: nextCycleForm.durationMethod,
      weeksCount: nextCycleForm.weeksCount,
      endDate: nextCycleForm.endDate,
    }),
  );

  const handleCloseCycleConfirm = async () => {
    if (!onCloseActiveCycle || !monthName.trim() || isSubmitting) return;
    setIsSubmitting(true);
    try {
      await onCloseActiveCycle({
        archiveName: monthName.trim(),
        nextCycle:
          createNextCycle && nextCycleForm.name.trim() && nextCycleValidation.valid
            ? buildCyclePayloadFromForm(nextCycleForm)
            : undefined,
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4" dir="rtl">
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        className="absolute inset-0 bg-slate-900/50 backdrop-blur-xs"
      />
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 20 }}
        className="relative z-10 w-full max-w-md bg-white rounded-2xl shadow-xl overflow-hidden p-5 max-h-[90vh] overflow-y-auto border border-slate-200/80"
      >
        <div className="flex justify-between items-center mb-4 pb-3 border-b border-slate-100">
          <h3 className="text-base font-extrabold text-slate-800 flex items-center gap-2">
            <Archive className="text-[#064E3B]" size={18} />
            {isCycleCloseMode ? 'إغلاق وأرشفة الدورة بأمان' : 'نهاية الدورة والأرشفة'}
          </h3>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-rose-500 hover:bg-rose-50 rounded-lg transition-all cursor-pointer"
          >
            <XCircle size={20} />
          </button>
        </div>

        {isCycleCloseMode && activeCycle ? (
          <>
            <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3 mb-4 text-xs text-[#064E3B] font-bold flex items-start gap-2">
              <ShieldCheck size={16} className="shrink-0 mt-0.5" />
              <div>
                <p>سيتم حفظ نسخة تاريخية كاملة من سجلات الطلاب والحضور والإعدادات ونسخة أمان قبل الأرشفة، دون مسح البيانات الأصلية.</p>
                <p className="font-mono text-[11px] mt-1 text-emerald-900 tabular-nums" dir="ltr">
                  {activeCycle.startDate} — {activeCycle.endDate}
                </p>
              </div>
            </div>

            <div className="space-y-3 mb-5">
              <div>
                <label className="text-xs font-bold text-slate-600 mb-1 block">
                  اسم الأرشيف التاريخي للدورة
                </label>
                <input
                  type="text"
                  data-testid="close-cycle-archive-name"
                  value={monthName}
                  onChange={(e) => setMonthName(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold text-slate-800 outline-none focus:border-[#064E3B] focus:bg-white transition-all"
                  placeholder="مثال: الدورة الأولى"
                />
              </div>

              <label className="flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={createNextCycle}
                  onChange={(e) => setCreateNextCycle(e.target.checked)}
                  className="w-4 h-4 accent-[#064E3B] rounded"
                />
                <CalendarDays size={14} className="text-[#064E3B]" />
                <span>إنشاء وتفعيل الدورة التالية مباشرة</span>
              </label>

              {createNextCycle && (
                <div className="p-3 rounded-xl bg-[#FAF9F6] border border-slate-200">
                  <CycleFormFields
                    values={nextCycleForm}
                    onChange={setNextCycleForm}
                    compact
                    nameTestId="next-cycle-name-input"
                    startTestId="next-cycle-start-input"
                    endTestId="next-cycle-end-input"
                    weeksTestId="next-cycle-weeks-input"
                    methodTestId="next-cycle-method-select"
                    namePlaceholder="مثال: الدورة الثانية"
                  />
                </div>
              )}
            </div>

            <div className="flex gap-2.5">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 py-2.5 text-slate-600 font-bold text-xs hover:bg-slate-100 rounded-xl transition-all cursor-pointer"
              >
                إلغاء
              </button>
              <button
                type="button"
                data-testid="confirm-close-cycle-btn"
                onClick={handleCloseCycleConfirm}
                disabled={
                  !monthName.trim() ||
                  isSubmitting ||
                  (createNextCycle && (!nextCycleForm.name.trim() || !nextCycleValidation.valid))
                }
                className="flex-[2] py-2.5 bg-[#064E3B] text-white font-bold text-xs rounded-xl hover:bg-emerald-950 shadow-2xs transition-all disabled:opacity-50 cursor-pointer whitespace-nowrap"
              >
                {isSubmitting ? 'جارٍ الأرشفة الآمنة...' : 'تأكيد إغلاق وأرشفة الدورة'}
              </button>
            </div>
          </>
        ) : (
          <>
            <p className="text-xs font-medium text-slate-600 mb-4 leading-relaxed">
              يمكنك اختيار أرشفة البيانات الحالية لإبقائها في قائمة الإحصائيات
              (تصفير مع حفظ)، أو إعادة تعيين شامل لبدء شهر جديد تماماً.
            </p>

            <div className="space-y-3 mb-5">
              <div>
                <label className="text-xs font-bold text-slate-600 mb-1 block">
                  اسم الشهر (للأرشفة)
                </label>
                <input
                  type="text"
                  value={monthName}
                  onChange={(e) => setMonthName(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold text-slate-800 outline-none focus:border-indigo-500 focus:bg-white transition-all"
                  placeholder="مثال: أكتوبر 2023"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-slate-600 mb-1 block">
                  تاريخ بداية الشهر الدراسي الجديد{" "}
                  <span className="text-rose-500">*</span>
                </label>
                <input
                  type="date"
                  value={newStartDate}
                  onChange={(e) => setNewStartDate(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold text-slate-800 outline-none focus:border-indigo-500 focus:bg-white transition-all"
                />
                <p className="text-[10px] text-slate-400 mt-0.5">
                  التاريخ الذي سيبدأ منه حساب الأسابيع الأربعة الجديدة
                </p>
              </div>
              <div>
                <label className="text-xs font-bold text-slate-600 mb-1 block">
                  الشهر الأكاديمي الجديد للإحصاءات{" "}
                  <span className="text-rose-500">*</span>
                </label>
                <div className="flex gap-2 w-full">
                  <select
                    value={newTrackingMonth}
                    onChange={(e) => setNewTrackingMonth(parseInt(e.target.value))}
                    className="flex-1 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold text-slate-800 outline-none focus:border-indigo-500 focus:bg-white transition-all"
                  >
                    {['محرم', 'صفر', 'ربيع الأول', 'ربيع الآخر', 'جمادى الأولى', 'جمادى الآخرة', 'رجب', 'شعبان', 'رمضان', 'شوال', 'ذو القعدة', 'ذو الحجة'].map((m, i) => (
                      <option key={i} value={i}>{m}</option>
                    ))}
                  </select>
                  <input
                    type="number"
                    value={newTrackingYear}
                    onChange={(e) => setNewTrackingYear(parseInt(e.target.value))}
                    className="w-24 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold text-slate-800 outline-none focus:border-indigo-500 focus:bg-white transition-all"
                    placeholder="السنة"
                  />
                </div>
                <p className="text-[10px] text-slate-400 mt-0.5">
                  سيتم ربط إحصاءات الدورة الجديدة بهذا الشهر.
                </p>
              </div>
            </div>

            <div className="flex gap-2.5">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 py-2.5 text-slate-600 font-bold text-xs hover:bg-slate-100 rounded-xl transition-all cursor-pointer"
              >
                إلغاء
              </button>
              <button
                type="button"
                onClick={() => onConfirm(monthName, false, newStartDate, newTrackingMonth, newTrackingYear)}
                disabled={!monthName.trim() || !newStartDate || newTrackingYear <= 0}
                className="flex-[2] py-2.5 bg-indigo-600 text-white font-bold text-xs rounded-xl hover:bg-indigo-700 shadow-2xs transition-all disabled:opacity-50 cursor-pointer"
              >
                تأكيد الأرشفة
              </button>
            </div>
          </>
        )}
      </motion.div>
    </div>
  );
};

