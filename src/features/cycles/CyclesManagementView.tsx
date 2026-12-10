import React, { useMemo, useState, useEffect } from 'react';
import {
  Archive,
  Calendar,
  CalendarDays,
  CheckCircle2,
  Eye,
  Plus,
  ShieldAlert,
  Trash2,
} from 'lucide-react';
import type {
  AcademicCycle,
  Circle,
  CycleDurationMethod,
  CycleDurationPreset,
  CycleWeek,
  HolidayEntry,
  HolidayScope,
  MonthArchive,
} from '../../types';
import {
  getActiveCycleWeekNumber,
  getCycleWeeksCount,
  resolveCycleEndDate,
  sortCyclesOldestFirst,
  validateCycleDateRange,
} from '../../core/engines/calendar';
import {
  buildCyclePayloadFromForm,
  CycleFormFields,
  CycleFormValues,
} from './CycleFormFields';

export interface CyclesManagementViewProps {
  activeCycle: AcademicCycle | null;
  closedCycles: AcademicCycle[];
  activeCycleWeeks: CycleWeek[];
  holidays: HolidayEntry[];
  circles: Circle[];
  archives: MonthArchive[];
  isReadOnlyArchive?: boolean;
  activeUserRole?: string;
  onCreateCycle: (input: {
    name: string;
    startDate: string;
    durationMethod?: CycleDurationMethod;
    weeksCount?: number;
    durationPreset?: CycleDurationPreset;
    endDate?: string;
    replaceActive?: boolean;
  }) => Promise<{ ok: boolean; error?: string; cycle?: AcademicCycle }>;
  onUpdateCycle: (
    cycleId: string,
    input: {
      name?: string;
      startDate?: string;
      durationMethod?: CycleDurationMethod;
      weeksCount?: number;
      durationPreset?: CycleDurationPreset;
      endDate?: string;
    },
  ) => Promise<{ ok: boolean; error?: string; cycle?: AcademicCycle }>;
  onAddHoliday: (input: {
    name: string;
    startDate: string;
    endDate?: string;
    scope: HolidayScope;
    circleId?: string;
    cycleId?: string;
  }) => Promise<{ ok: boolean; error?: string; holiday?: HolidayEntry }>;
  onDeleteHoliday: (holidayId: string) => Promise<{ ok: boolean; error?: string }>;
  onOpenCloseCycle?: () => void;
  onEnterArchiveMode?: (archive: MonthArchive) => void;
}

function getTodayIso(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function CyclesManagementView({
  activeCycle,
  closedCycles,
  activeCycleWeeks,
  holidays,
  circles,
  archives,
  isReadOnlyArchive = false,
  activeUserRole,
  onCreateCycle,
  onUpdateCycle,
  onAddHoliday,
  onDeleteHoliday,
  onOpenCloseCycle,
  onEnterArchiveMode,
}: CyclesManagementViewProps) {
  const isTeacher = activeUserRole === 'teacher';
  const canMutate = !isReadOnlyArchive && !isTeacher;

  const [formMode, setFormMode] = useState<'create' | 'edit'>(() =>
    activeCycle ? 'edit' : 'create',
  );
  const [cycleForm, setCycleForm] = useState<CycleFormValues>(() => {
    if (activeCycle) {
      return {
        name: activeCycle.name,
        startDate: activeCycle.startDate,
        durationMethod: activeCycle.durationMethod || 'start_and_weeks',
        weeksCount: getCycleWeeksCount(activeCycle) || 4,
        endDate: activeCycle.endDate,
      };
    }
    const today = getTodayIso();
    return {
      name: '',
      startDate: today,
      durationMethod: 'start_and_weeks',
      weeksCount: 4,
      endDate: resolveCycleEndDate({
        startDate: today,
        durationMethod: 'start_and_weeks',
        weeksCount: 4,
      }),
    };
  });
  const [cycleSubmitting, setCycleSubmitting] = useState(false);
  const [cycleNotice, setCycleNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const [holidayName, setHolidayName] = useState('');
  const [holidayStart, setHolidayStart] = useState(() => getTodayIso());
  const [holidayEnd, setHolidayEnd] = useState(() => getTodayIso());
  const [holidayScope, setHolidayScope] = useState<HolidayScope>('complex');
  const [holidayCircleId, setHolidayCircleId] = useState<string>(() => circles[0]?.id || '');
  const [holidaySubmitting, setHolidaySubmitting] = useState(false);
  const [holidayNotice, setHolidayNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  useEffect(() => {
    if (formMode === 'edit' && activeCycle) {
      setCycleForm({
        name: activeCycle.name,
        startDate: activeCycle.startDate,
        durationMethod: activeCycle.durationMethod || 'start_and_weeks',
        weeksCount: getCycleWeeksCount(activeCycle) || 4,
        endDate: activeCycle.endDate,
      });
    } else if (formMode === 'create') {
      const today = getTodayIso();
      setCycleForm({
        name: '',
        startDate: today,
        durationMethod: 'start_and_weeks',
        weeksCount: 4,
        endDate: resolveCycleEndDate({
          startDate: today,
          durationMethod: 'start_and_weeks',
          weeksCount: 4,
        }),
      });
    }
  }, [formMode, activeCycle]);

  const computedEndDate = useMemo(
    () =>
      resolveCycleEndDate({
        startDate: cycleForm.startDate,
        durationMethod: cycleForm.durationMethod,
        weeksCount: cycleForm.weeksCount,
        endDate: cycleForm.endDate,
      }),
    [cycleForm.startDate, cycleForm.durationMethod, cycleForm.weeksCount, cycleForm.endDate],
  );

  const previewValidation = useMemo(
    () => validateCycleDateRange(cycleForm.startDate, computedEndDate),
    [cycleForm.startDate, computedEndDate],
  );

  const currentWeekNum = useMemo(() => {
    if (!activeCycle) return 1;
    return getActiveCycleWeekNumber(getTodayIso(), activeCycle, holidays);
  }, [activeCycle, holidays]);

  const orderedClosedCycles = useMemo(
    () => sortCyclesOldestFirst(closedCycles),
    [closedCycles],
  );

  const handleSaveCycle = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canMutate || cycleSubmitting) return;
    setCycleNotice(null);

    if (!cycleForm.name.trim()) {
      setCycleNotice({ type: 'err', text: 'يرجى إدخال اسم الدورة الأكاديمية.' });
      return;
    }
    if (!previewValidation.valid) {
      setCycleNotice({ type: 'err', text: previewValidation.error || 'تواريخ الدورة غير صالحة.' });
      return;
    }

    const payload = buildCyclePayloadFromForm(cycleForm);
    setCycleSubmitting(true);
    try {
      if (formMode === 'edit' && activeCycle) {
        const res = await onUpdateCycle(activeCycle.id, payload);
        if (!res.ok) {
          setCycleNotice({ type: 'err', text: res.error || 'تعذر تحديث الدورة.' });
        } else {
          setCycleNotice({ type: 'ok', text: 'تم تحديث الدورة وتوليد الأسابيع بنجاح.' });
        }
      } else {
        const res = await onCreateCycle({
          ...payload,
          replaceActive: Boolean(activeCycle),
        });
        if (!res.ok) {
          setCycleNotice({ type: 'err', text: res.error || 'تعذر إنشاء الدورة.' });
        } else {
          setFormMode('edit');
          setCycleNotice({ type: 'ok', text: 'تم الإنشاء بنجاح وتفعيل الدورة الأكاديمية.' });
        }
      }
    } finally {
      setCycleSubmitting(false);
    }
  };

  const handleAddHolidaySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canMutate || holidaySubmitting) return;
    setHolidayNotice(null);

    if (!holidayName.trim()) {
      setHolidayNotice({ type: 'err', text: 'يرجى إدخال اسم الإجازة.' });
      return;
    }
    const effectiveEnd = holidayEnd || holidayStart;
    if (!holidayStart || effectiveEnd < holidayStart) {
      setHolidayNotice({ type: 'err', text: 'تاريخ نهاية الإجازة يجب أن لا يسبق تاريخ البداية.' });
      return;
    }
    if (holidayScope === 'circle' && !holidayCircleId) {
      setHolidayNotice({ type: 'err', text: 'يرجى تحديد الحلقة المعنية بالإجازة.' });
      return;
    }

    setHolidaySubmitting(true);
    try {
      const res = await onAddHoliday({
        name: holidayName.trim(),
        startDate: holidayStart,
        endDate: effectiveEnd,
        scope: holidayScope,
        circleId: holidayScope === 'circle' ? holidayCircleId : undefined,
        cycleId: activeCycle?.id,
      });
      if (!res.ok) {
        setHolidayNotice({ type: 'err', text: res.error || 'تعذر إضافة الإجازة.' });
      } else {
        setHolidayName('');
        setHolidayNotice({ type: 'ok', text: 'تمت إضافة الإجازة واستبعاد أيامها من الدوام.' });
      }
    } finally {
      setHolidaySubmitting(false);
    }
  };

  return (
    <div
      dir="rtl"
      data-testid="cycles-management-view"
      className="max-w-7xl mx-auto space-y-6 pb-20 text-start"
    >
      {/* Active Cycle Summary Card */}
      <section className="bg-[#FAF9F6] border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-2xs space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200/80 pb-4">
          <div className="flex items-start gap-3">
            <div className="p-2.5 rounded-xl bg-[#064E3B] text-white shrink-0">
              <CalendarDays size={20} />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-lg font-black text-[#0F172A]">
                  {activeCycle ? activeCycle.name : 'لا توجد دورة أكاديمية نشطة'}
                </h2>
                <span
                  className={`text-[11px] font-bold px-2.5 py-0.5 rounded-md border ${
                    activeCycle
                      ? 'bg-emerald-50 text-[#064E3B] border-emerald-200'
                      : 'bg-amber-50 text-amber-800 border-amber-200'
                  }`}
                >
                  {activeCycle ? 'دورة نشطة' : 'بحاجة لإنشاء دورة'}
                </span>
              </div>
              {activeCycle ? (
                <p className="text-xs text-[#64748B] font-bold mt-1 flex flex-wrap items-center gap-2">
                  <span className="font-mono tabular-nums" dir="ltr">
                    {activeCycle.startDate} — {activeCycle.endDate}
                  </span>
                  <span>•</span>
                  <span className="font-mono tabular-nums text-[#064E3B]">
                    {activeCycleWeeks.length || getCycleWeeksCount(activeCycle)} أسابيع
                  </span>
                </p>
              ) : (
                <p className="text-xs text-[#64748B] font-bold mt-1">
                  أنشئ دورة مستقلة لتوليد الأسابيع وربط الرصد والحضور بها.
                </p>
              )}
            </div>
          </div>

          {activeCycle && onOpenCloseCycle && canMutate && (
            <button
              type="button"
              data-testid="open-close-cycle-btn"
              onClick={onOpenCloseCycle}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#0F172A] hover:bg-slate-800 text-white text-xs font-black transition-colors cursor-pointer shrink-0 motion-reduce:transition-none"
            >
              <Archive size={15} />
              <span>إغلاق وأرشفة الدورة بأمان</span>
            </button>
          )}
        </div>

        {activeCycle && activeCycleWeeks.length > 0 && (
          <div className="space-y-3">
            <div className="flex items-center justify-between text-xs font-bold text-[#0F172A]">
              <span>أسابيع الدورة ({activeCycleWeeks.length})</span>
              <span className="text-[#064E3B] font-mono tabular-nums">
                الأسبوع الحالي: {currentWeekNum} / {activeCycleWeeks.length}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {activeCycleWeeks.map((week) => {
                const isCurrent = week.weekNumber === currentWeekNum;
                return (
                  <div
                    key={week.weekNumber}
                    className={`p-3.5 rounded-xl border transition-colors motion-reduce:transition-none ${
                      isCurrent
                        ? 'bg-emerald-50/70 border-[#064E3B] ring-1 ring-[#064E3B]/20'
                        : 'bg-white border-slate-200'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="font-black text-xs text-[#0F172A]">
                        الأسبوع {week.weekNumber}
                      </span>
                      <span
                        className={`text-[10px] font-mono tabular-nums px-2 py-0.5 rounded-md ${
                          isCurrent
                            ? 'bg-[#064E3B] text-white'
                            : 'bg-slate-100 text-[#64748B]'
                        }`}
                      >
                        {week.workingDaysCount} أيام دوام
                      </span>
                    </div>
                    <p className="text-[11px] font-mono tabular-nums text-[#64748B]" dir="ltr">
                      {week.startDate} — {week.endDate}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Create / Edit Cycle Form */}
        <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-2xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2">
              <Calendar size={18} className="text-[#064E3B]" />
              <h3 className="text-base font-black text-[#0F172A]">
                {formMode === 'edit' && activeCycle ? 'تعديل الدورة الحالية' : 'إنشاء دورة جديدة'}
              </h3>
            </div>

            {activeCycle && canMutate && (
              <div className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-0.5 text-xs font-bold">
                <button
                  type="button"
                  onClick={() => setFormMode('edit')}
                  className={`px-3 py-1 rounded-lg transition-colors cursor-pointer ${
                    formMode === 'edit' ? 'bg-[#064E3B] text-white' : 'text-[#64748B]'
                  }`}
                >
                  تعديل الحالية
                </button>
                <button
                  type="button"
                  onClick={() => setFormMode('create')}
                  className={`px-3 py-1 rounded-lg transition-colors cursor-pointer ${
                    formMode === 'create' ? 'bg-[#064E3B] text-white' : 'text-[#64748B]'
                  }`}
                >
                  دورة جديدة
                </button>
              </div>
            )}
          </div>

          <form onSubmit={handleSaveCycle} className="space-y-4">
            <CycleFormFields
              values={cycleForm}
              onChange={setCycleForm}
              holidays={holidays}
              disabled={!canMutate || cycleSubmitting}
              compact
            />

            {cycleNotice && (
              <div
                className={`p-3 rounded-xl border text-xs font-bold flex items-center gap-2 ${
                  cycleNotice.type === 'ok'
                    ? 'bg-emerald-50 border-emerald-200 text-[#064E3B]'
                    : 'bg-rose-50 border-rose-200 text-rose-700'
                }`}
              >
                {cycleNotice.type === 'ok' ? <CheckCircle2 size={15} /> : <ShieldAlert size={15} />}
                <span>{cycleNotice.text}</span>
              </div>
            )}

            <button
              type="submit"
              data-testid="save-cycle-btn"
              disabled={!canMutate || cycleSubmitting || !previewValidation.valid}
              className="w-full py-2.5 px-4 rounded-xl bg-[#064E3B] hover:bg-emerald-950 text-white text-xs font-black transition-colors disabled:opacity-50 cursor-pointer flex items-center justify-center gap-2 motion-reduce:transition-none"
            >
              <Plus size={15} />
              <span>
                {cycleSubmitting
                  ? 'جاري الحفظ...'
                  : formMode === 'edit' && activeCycle
                    ? 'حفظ تعديلات الدورة'
                    : 'إنشاء وتفعيل الدورة'}
              </span>
            </button>
          </form>
        </section>

        {/* Holidays Management Card */}
        <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-2xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
            <h3 className="text-base font-black text-[#0F172A]">الإجازات وأيام العطل</h3>
            <span className="text-[11px] font-bold px-2.5 py-1 rounded-lg bg-[#FAF9F6] border border-[#C5A46D]/40 text-[#0F172A]">
              الجمعة والسبت إجازة افتراضية
            </span>
          </div>

          <form onSubmit={handleAddHolidaySubmit} className="space-y-3">
            <div>
              <label className="block text-xs font-bold text-[#0F172A] mb-1">اسم الإجازة</label>
              <input
                type="text"
                data-testid="holiday-name-input"
                disabled={!canMutate}
                value={holidayName}
                onChange={(e) => setHolidayName(e.target.value)}
                placeholder="مثال: إجازة منتصف الفصل"
                className="w-full rounded-xl border border-slate-200 bg-[#FAF9F6] px-3 py-2 text-xs font-bold text-[#0F172A] outline-none focus:border-[#064E3B] disabled:opacity-60"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-[#0F172A] mb-1">من تاريخ</label>
                <input
                  type="date"
                  data-testid="holiday-start-input"
                  disabled={!canMutate}
                  value={holidayStart}
                  onChange={(e) => {
                    setHolidayStart(e.target.value);
                    if (!holidayEnd || holidayEnd < e.target.value) {
                      setHolidayEnd(e.target.value);
                    }
                  }}
                  className="w-full rounded-xl border border-slate-200 bg-[#FAF9F6] px-3 py-2 text-xs font-mono tabular-nums text-[#0F172A] outline-none focus:border-[#064E3B] disabled:opacity-60"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#0F172A] mb-1">إلى تاريخ</label>
                <input
                  type="date"
                  data-testid="holiday-end-input"
                  disabled={!canMutate}
                  value={holidayEnd}
                  onChange={(e) => setHolidayEnd(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-[#FAF9F6] px-3 py-2 text-xs font-mono tabular-nums text-[#0F172A] outline-none focus:border-[#064E3B] disabled:opacity-60"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-[#0F172A] mb-1">النطاق</label>
                <select
                  data-testid="holiday-scope-select"
                  disabled={!canMutate}
                  value={holidayScope}
                  onChange={(e) => setHolidayScope(e.target.value as HolidayScope)}
                  className="w-full rounded-xl border border-slate-200 bg-[#FAF9F6] px-3 py-2 text-xs font-bold text-[#0F172A] outline-none focus:border-[#064E3B] disabled:opacity-60"
                >
                  <option value="complex">المجمع بالكامل</option>
                  <option value="circle">حلقة محددة</option>
                </select>
              </div>

              {holidayScope === 'circle' && (
                <div>
                  <label className="block text-xs font-bold text-[#0F172A] mb-1">الحلقة</label>
                  <select
                    data-testid="holiday-circle-select"
                    disabled={!canMutate}
                    value={holidayCircleId}
                    onChange={(e) => setHolidayCircleId(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-[#FAF9F6] px-3 py-2 text-xs font-bold text-[#0F172A] outline-none focus:border-[#064E3B] disabled:opacity-60"
                  >
                    {circles.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            {holidayNotice && (
              <div
                className={`p-2.5 rounded-xl border text-xs font-bold ${
                  holidayNotice.type === 'ok'
                    ? 'bg-emerald-50 border-emerald-200 text-[#064E3B]'
                    : 'bg-rose-50 border-rose-200 text-rose-700'
                }`}
              >
                {holidayNotice.text}
              </div>
            )}

            <button
              type="submit"
              data-testid="add-holiday-btn"
              disabled={!canMutate || holidaySubmitting}
              className="w-full py-2 px-4 rounded-xl bg-[#0F172A] hover:bg-slate-800 text-white text-xs font-black transition-colors disabled:opacity-50 cursor-pointer flex items-center justify-center gap-1.5 motion-reduce:transition-none"
            >
              <Plus size={14} />
              <span>{holidaySubmitting ? 'جاري الإضافة...' : 'إضافة إجازة'}</span>
            </button>
          </form>

          <div className="pt-3 border-t border-slate-100 space-y-2 max-h-60 overflow-y-auto">
            {holidays.length === 0 ? (
              <p className="text-xs text-[#64748B] font-bold text-center py-4">
                لا توجد إجازات إضافية مسجلة حالياً.
              </p>
            ) : (
              holidays.map((holiday) => {
                const circleName =
                  holiday.scope === 'circle'
                    ? circles.find((c) => c.id === holiday.circleId)?.name || holiday.circleId
                    : null;
                return (
                  <div
                    key={holiday.id}
                    className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-[#FAF9F6] border border-slate-200 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-black text-[#0F172A]">{holiday.name}</span>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-white border border-slate-200 text-[#64748B]">
                          {holiday.scope === 'circle' ? `حلقة: ${circleName}` : 'المجمع'}
                        </span>
                      </div>
                      <p className="text-[11px] font-mono tabular-nums text-[#64748B] mt-0.5" dir="ltr">
                        {holiday.startDate}
                        {holiday.endDate && holiday.endDate !== holiday.startDate
                          ? ` — ${holiday.endDate}`
                          : ''}
                      </p>
                    </div>
                    {canMutate && (
                      <button
                        type="button"
                        onClick={() => onDeleteHoliday(holiday.id)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer shrink-0"
                        title="حذف الإجازة"
                      >
                        <Trash2 size={14} />
                      </button>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </section>
      </div>

      {/* Closed Cycles History */}
      <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-2xs space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <h3 className="text-base font-black text-[#0F172A]">سجل الدورات المغلقة</h3>
          <span className="text-xs font-mono tabular-nums text-[#64748B]">
            {closedCycles.length}
          </span>
        </div>

        {orderedClosedCycles.length === 0 ? (
          <p className="text-xs text-[#64748B] font-bold text-center py-6">
            لم يتم إغلاق أي دورة بعد.
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {orderedClosedCycles.map((cycle) => {
              const linkedArchive = cycle.archiveId
                ? archives.find((a) => a.id === cycle.archiveId) || null
                : null;
              return (
                <div
                  key={cycle.id}
                  className="p-4 rounded-xl border border-slate-200 bg-[#FAF9F6] flex flex-col justify-between gap-3"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <h4 className="font-black text-sm text-[#0F172A] truncate">{cycle.name}</h4>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-slate-200 text-slate-700 shrink-0">
                        مغلقة
                      </span>
                    </div>
                    <p className="text-[11px] font-mono tabular-nums text-[#64748B] mt-1" dir="ltr">
                      {cycle.startDate} — {cycle.endDate}
                    </p>
                  </div>

                  {linkedArchive && onEnterArchiveMode && (
                    <button
                      type="button"
                      onClick={() => onEnterArchiveMode(linkedArchive)}
                      className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-[#064E3B] hover:bg-emerald-950 text-white text-xs font-black transition-colors cursor-pointer"
                    >
                      <Eye size={14} />
                      <span>استعراض في وضع الأرشيف</span>
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
