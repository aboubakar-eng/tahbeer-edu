import React, { useEffect, useState } from 'react';
import { CalendarDays, CheckCircle2, ShieldAlert, X } from 'lucide-react';
import type {
  AcademicCycle,
  CycleDurationMethod,
  CycleDurationPreset,
  HolidayEntry,
} from '../../types';
import {
  getCycleWeeksCount,
  resolveCycleEndDate,
  validateCycleDateRange,
} from '../../core/engines/calendar';
import {
  buildCyclePayloadFromForm,
  CycleFormFields,
  CycleFormValues,
} from './CycleFormFields';

function getTodayIso(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export interface CycleSetupModalProps {
  isOpen: boolean;
  mode: 'create' | 'edit';
  initialCycle?: AcademicCycle | null;
  holidays?: HolidayEntry[];
  onClose: () => void;
  onCreateCycle?: (input: {
    name: string;
    startDate: string;
    durationMethod?: CycleDurationMethod;
    weeksCount?: number;
    durationPreset?: CycleDurationPreset;
    endDate?: string;
    replaceActive?: boolean;
  }) => Promise<{ ok: boolean; error?: string; cycle?: AcademicCycle }>;
  onUpdateCycle?: (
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
  onSuccess?: (message: string, cycle?: AcademicCycle) => void;
}

export const CycleSetupModal: React.FC<CycleSetupModalProps> = ({
  isOpen,
  mode,
  initialCycle,
  holidays = [],
  onClose,
  onCreateCycle,
  onUpdateCycle,
  onSuccess,
}) => {
  const buildInitialForm = (): CycleFormValues => {
    if (mode === 'edit' && initialCycle) {
      const weeks = getCycleWeeksCount(initialCycle) || 4;
      const method: CycleDurationMethod = initialCycle.durationMethod || 'start_and_weeks';
      return {
        name: initialCycle.name,
        startDate: initialCycle.startDate,
        durationMethod: method,
        weeksCount: weeks,
        endDate: initialCycle.endDate,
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
  };

  const [formValues, setFormValues] = useState<CycleFormValues>(buildInitialForm);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setFormValues(buildInitialForm());
      setErrorMsg(null);
      setSuccessMsg(null);
    }
  }, [isOpen, mode, initialCycle?.id]);

  if (!isOpen) return null;

  const computedEnd = resolveCycleEndDate({
    startDate: formValues.startDate,
    durationMethod: formValues.durationMethod,
    weeksCount: formValues.weeksCount,
    endDate: formValues.endDate,
  });
  const rangeCheck = validateCycleDateRange(formValues.startDate, computedEnd);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setErrorMsg(null);
    setSuccessMsg(null);

    if (!formValues.name.trim()) {
      setErrorMsg('يرجى إدخال اسم الدورة الأكاديمية.');
      return;
    }
    if (!rangeCheck.valid) {
      setErrorMsg(rangeCheck.error || 'تواريخ الدورة غير صالحة.');
      return;
    }

    const payload = buildCyclePayloadFromForm(formValues);
    setSubmitting(true);
    try {
      if (mode === 'edit' && initialCycle && onUpdateCycle) {
        const res = await onUpdateCycle(initialCycle.id, payload);
        if (!res.ok) {
          setErrorMsg(res.error || 'تعذر تحديث الدورة.');
          return;
        }
        const okText = 'تم تحديث الدورة بنجاح';
        setSuccessMsg(okText);
        onSuccess?.(okText, res.cycle);
        onClose();
      } else if (onCreateCycle) {
        const res = await onCreateCycle({
          ...payload,
          replaceActive: Boolean(initialCycle && mode === 'create'),
        });
        if (!res.ok) {
          setErrorMsg(res.error || 'تعذر إنشاء الدورة.');
          return;
        }
        const okText = 'تم الإنشاء بنجاح';
        setSuccessMsg(okText);
        onSuccess?.(okText, res.cycle);
        onClose();
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center p-4"
      dir="rtl"
      role="dialog"
      aria-modal="true"
      aria-label={mode === 'edit' ? 'تعديل الدورة الحالية' : 'إنشاء دورة جديدة'}
    >
      <div
        onClick={onClose}
        className="absolute inset-0 bg-slate-900/50 backdrop-blur-xs"
      />
      <div className="relative z-10 w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xl max-h-[90vh] overflow-y-auto text-start">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3.5 mb-4">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-[#064E3B] text-white shrink-0">
              <CalendarDays size={18} />
            </div>
            <div>
              <h3 className="text-base font-black text-[#0F172A]">
                {mode === 'edit' ? 'تعديل إعدادات الدورة الحالية' : 'إنشاء دورة أكاديمية جديدة'}
              </h3>
              <p className="text-[11px] font-bold text-[#64748B]">
                {mode === 'edit'
                  ? 'يمكنك تعديل اسم الدورة أو تاريخ البداية أو عدد الأسابيع.'
                  : 'حدد اسم الدورة وتاريخ البداية وعدد الأسابيع لبدء المتابعة.'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق النافذة"
            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <CycleFormFields
            values={formValues}
            onChange={setFormValues}
            holidays={holidays}
            disabled={submitting}
            nameTestId="cycle-modal-name-input"
            startTestId="cycle-modal-start-input"
            endTestId="cycle-modal-end-input"
            weeksTestId="cycle-modal-weeks-input"
            methodTestId="cycle-modal-method-select"
          />

          {errorMsg && (
            <div className="p-3 rounded-xl border border-rose-200 bg-rose-50 text-xs font-bold text-rose-700 flex items-center gap-2">
              <ShieldAlert size={15} className="shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {successMsg && (
            <div className="p-3 rounded-xl border border-emerald-200 bg-emerald-50 text-xs font-bold text-[#064E3B] flex items-center gap-2">
              <CheckCircle2 size={15} className="shrink-0" />
              <span>{successMsg}</span>
            </div>
          )}

          <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-bold text-[#64748B] hover:bg-slate-100 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              إلغاء
            </button>
            <button
              type="submit"
              data-testid="cycle-modal-submit-btn"
              disabled={submitting || !rangeCheck.valid || !formValues.name.trim()}
              className="px-5 py-2.5 rounded-xl bg-[#064E3B] hover:bg-emerald-950 text-white text-xs font-black transition-colors disabled:opacity-50 cursor-pointer whitespace-nowrap shrink-0"
            >
              {submitting
                ? 'جاري الحفظ...'
                : mode === 'edit'
                  ? 'حفظ تعديلات الدورة'
                  : 'إنشاء وتفعيل الدورة'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
