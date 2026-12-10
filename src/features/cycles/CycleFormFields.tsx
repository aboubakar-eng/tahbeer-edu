import React, { useMemo } from 'react';
import type {
  CycleDurationMethod,
  CycleDurationPreset,
  HolidayEntry,
} from '../../types';
import {
  CYCLE_DURATION_METHODS,
  generateCycleWeeks,
  mapWeeksCountToPreset,
  resolveCycleEndDate,
  validateCycleDateRange,
} from '../../core/engines/calendar';

const QUICK_WEEK_OPTIONS = [2, 4, 6, 8, 12];

export interface CycleFormValues {
  name: string;
  startDate: string;
  durationMethod: CycleDurationMethod;
  weeksCount: number;
  endDate: string;
}

export interface CycleFormFieldsProps {
  values: CycleFormValues;
  onChange: (next: CycleFormValues) => void;
  holidays?: HolidayEntry[];
  disabled?: boolean;
  compact?: boolean;
  nameTestId?: string;
  startTestId?: string;
  endTestId?: string;
  weeksTestId?: string;
  methodTestId?: string;
  namePlaceholder?: string;
}

export function buildCyclePayloadFromForm(values: CycleFormValues): {
  name: string;
  startDate: string;
  durationMethod: CycleDurationMethod;
  weeksCount?: number;
  durationPreset: CycleDurationPreset;
  endDate: string;
} {
  const safeWeeks = Math.max(1, Math.min(104, Math.floor(Number(values.weeksCount) || 4)));
  const resolvedEnd = resolveCycleEndDate({
    startDate: values.startDate,
    durationMethod: values.durationMethod,
    weeksCount: values.durationMethod === 'start_and_weeks' ? safeWeeks : undefined,
    endDate: values.endDate,
  });
  return {
    name: values.name.trim(),
    startDate: values.startDate,
    durationMethod: values.durationMethod,
    ...(values.durationMethod === 'start_and_weeks' ? { weeksCount: safeWeeks } : {}),
    durationPreset:
      values.durationMethod === 'start_and_weeks' ? mapWeeksCountToPreset(safeWeeks) : 'custom',
    endDate: resolvedEnd,
  };
}

export const CycleFormFields: React.FC<CycleFormFieldsProps> = ({
  values,
  onChange,
  holidays = [],
  disabled = false,
  compact = false,
  nameTestId = 'cycle-name-input',
  startTestId = 'cycle-start-input',
  endTestId = 'cycle-end-input',
  weeksTestId = 'cycle-weeks-input',
  methodTestId = 'cycle-method-select',
  namePlaceholder = 'مثال: الدورة الأولى — الفصل الأول',
}) => {
  const computedEndDate = useMemo(
    () =>
      resolveCycleEndDate({
        startDate: values.startDate,
        durationMethod: values.durationMethod,
        weeksCount: values.weeksCount,
        endDate: values.endDate,
      }),
    [values.startDate, values.durationMethod, values.weeksCount, values.endDate],
  );

  const previewValidation = useMemo(
    () => validateCycleDateRange(values.startDate, computedEndDate),
    [values.startDate, computedEndDate],
  );

  const previewWeeks = useMemo(() => {
    if (!previewValidation.valid) return [];
    return generateCycleWeeks(values.startDate, computedEndDate, holidays);
  }, [previewValidation.valid, values.startDate, computedEndDate, holidays]);

  const handleMethodChange = (nextMethod: CycleDurationMethod) => {
    const nextEnd = resolveCycleEndDate({
      startDate: values.startDate,
      durationMethod: nextMethod,
      weeksCount: values.weeksCount,
      endDate: values.endDate || computedEndDate,
    });
    onChange({
      ...values,
      durationMethod: nextMethod,
      endDate: nextEnd,
    });
  };

  const handleStartChange = (nextStart: string) => {
    const nextEnd =
      values.durationMethod === 'start_and_weeks'
        ? resolveCycleEndDate({
            startDate: nextStart,
            durationMethod: 'start_and_weeks',
            weeksCount: values.weeksCount,
          })
        : values.endDate;
    onChange({
      ...values,
      startDate: nextStart,
      endDate: nextEnd,
    });
  };

  const handleWeeksChange = (rawWeeks: number) => {
    const safeWeeks = Math.max(1, Math.min(52, Math.floor(rawWeeks) || 1));
    const nextEnd = resolveCycleEndDate({
      startDate: values.startDate,
      durationMethod: 'start_and_weeks',
      weeksCount: safeWeeks,
    });
    onChange({
      ...values,
      durationMethod: 'start_and_weeks',
      weeksCount: safeWeeks,
      endDate: nextEnd,
    });
  };

  const handleEndChange = (nextEnd: string) => {
    onChange({
      ...values,
      durationMethod: 'custom_dates',
      endDate: nextEnd,
    });
  };

  const spacing = compact ? 'space-y-3' : 'space-y-4';

  return (
    <div className={spacing} dir="rtl">
      <div>
        <label className="block text-xs font-bold text-[#0F172A] mb-1.5">
          اسم الدورة
        </label>
        <input
          type="text"
          data-testid={nameTestId}
          disabled={disabled}
          value={values.name}
          onChange={(e) => onChange({ ...values, name: e.target.value })}
          placeholder={namePlaceholder}
          className="w-full rounded-xl border border-slate-200 bg-[#FAF9F6] px-3.5 py-2 text-xs font-bold text-[#0F172A] outline-none focus:border-[#064E3B] focus:bg-white transition-colors disabled:opacity-60"
        />
      </div>

      <div>
        <label className="block text-xs font-bold text-[#0F172A] mb-1.5">
          طريقة تحديد المدة
        </label>
        <select
          data-testid={methodTestId}
          disabled={disabled}
          value={values.durationMethod}
          onChange={(e) => handleMethodChange(e.target.value as CycleDurationMethod)}
          className="w-full rounded-xl border border-slate-200 bg-[#FAF9F6] px-3 py-2 text-xs font-bold text-[#0F172A] outline-none focus:border-[#064E3B] focus:bg-white transition-colors disabled:opacity-60"
        >
          {CYCLE_DURATION_METHODS.map((m) => (
            <option key={m.id} value={m.id}>
              {m.label}
            </option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className="block text-xs font-bold text-[#0F172A] mb-1.5">
            تاريخ البداية
          </label>
          <input
            type="date"
            data-testid={startTestId}
            disabled={disabled}
            value={values.startDate}
            onChange={(e) => handleStartChange(e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-[#FAF9F6] px-3 py-2 text-xs font-mono tabular-nums text-[#0F172A] outline-none focus:border-[#064E3B] focus:bg-white disabled:opacity-60"
          />
        </div>

        {values.durationMethod === 'start_and_weeks' ? (
          <div>
            <label className="block text-xs font-bold text-[#0F172A] mb-1.5">
              عدد الأسابيع
            </label>
            <input
              type="number"
              min={1}
              max={52}
              data-testid={weeksTestId}
              disabled={disabled}
              value={values.weeksCount}
              onChange={(e) => handleWeeksChange(parseInt(e.target.value, 10))}
              className="w-full rounded-xl border border-slate-200 bg-[#FAF9F6] px-3 py-2 text-xs font-mono tabular-nums font-bold text-[#0F172A] outline-none focus:border-[#064E3B] focus:bg-white disabled:opacity-60"
            />
          </div>
        ) : (
          <div>
            <label className="block text-xs font-bold text-[#0F172A] mb-1.5">
              تاريخ النهاية
            </label>
            <input
              type="date"
              data-testid={endTestId}
              disabled={disabled}
              value={computedEndDate}
              onChange={(e) => handleEndChange(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-[#FAF9F6] px-3 py-2 text-xs font-mono tabular-nums text-[#0F172A] outline-none focus:border-[#064E3B] focus:bg-white disabled:opacity-60"
            />
          </div>
        )}
      </div>

      {values.durationMethod === 'start_and_weeks' && (
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] font-bold text-[#64748B] me-1">اختيار سريع:</span>
          {QUICK_WEEK_OPTIONS.map((w) => {
            const active = Number(values.weeksCount) === w;
            return (
              <button
                key={w}
                type="button"
                disabled={disabled}
                onClick={() => handleWeeksChange(w)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold font-mono tabular-nums border transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50 ${
                  active
                    ? 'bg-[#064E3B] text-white border-[#064E3B]'
                    : 'bg-white text-[#0F172A] border-slate-200 hover:border-[#064E3B]'
                }`}
              >
                {w} أسابيع
              </button>
            );
          })}
        </div>
      )}

      <div className="p-3 rounded-xl bg-[#FAF9F6] border border-slate-200 text-xs space-y-1">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-bold text-[#64748B]">تاريخ النهاية المحتسب:</span>
          <span className="font-mono tabular-nums font-bold text-[#0F172A]" dir="ltr">
            {computedEndDate || '—'}
          </span>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-bold text-[#64748B]">المعاينة التلقائية للأسابيع:</span>
          {previewValidation.valid ? (
            <span className="font-black text-[#064E3B] font-mono tabular-nums">
              {previewWeeks.length} أسابيع ({previewValidation.totalDays} يوماً)
            </span>
          ) : (
            <span className="font-bold text-rose-700">{previewValidation.error}</span>
          )}
        </div>
      </div>
    </div>
  );
};
