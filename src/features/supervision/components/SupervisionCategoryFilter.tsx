/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * @module src/features/supervision/components/SupervisionCategoryFilter
 * مكون تصفية موحّد لأقسام متابعة المشرف (التقدم والمتعثرون):
 * - على سطح المكتب: أزرار تصفية ملتفة بوضوح دون تداخل مع إبراز الفئات النشطة.
 * - على الجوال: شريط اختيار مدمج بسطر واحد يفتح لوحة سفلية شبكية (عمودان) مريحة للإبهام
 *   تعرض جميع الخيارات وأعدادها دفعة واحدة مع زر عودة سريع إلى «الكل».
 */

import React, { useEffect, useId, useState } from 'react';
import { Check, ChevronDown, SlidersHorizontal, X } from 'lucide-react';

export interface SupervisionFilterOption<T extends string> {
  id: T;
  label: string;
  count: number;
  countToneClass?: string;
}

interface SupervisionCategoryFilterProps<T extends string> {
  value: T;
  allOption: {
    id: T;
    label: string;
    sheetLabel: string;
    count: number;
  };
  options: Array<SupervisionFilterOption<T>>;
  isDesktop: boolean;
  tone: 'emerald' | 'rose';
  triggerLabel: string;
  sheetTitle: string;
  sheetSubtitle: string;
  activeGroupLabel: string;
  unitLabel?: string;
  onChange: (next: T) => void;
}

const TONE_STYLES = {
  emerald: {
    activeBtn: 'bg-[#064E3B] text-white',
    activeCount: 'text-emerald-200',
    focusOutline: 'focus-visible:outline-[#064E3B]',
    iconActiveBg: 'bg-emerald-50 text-[#064E3B]',
    textActive: 'text-[#064E3B]',
    resetBtn:
      'border-emerald-200 bg-emerald-50/70 text-[#064E3B] active:bg-emerald-100',
    sheetActiveCard: 'bg-[#064E3B] border-[#064E3B] text-white',
    sheetDefaultCount: 'text-[#064E3B]',
    sheetCardActiveTap: 'active:bg-emerald-50/50',
  },
  rose: {
    activeBtn: 'bg-rose-700 text-white',
    activeCount: 'text-rose-200',
    focusOutline: 'focus-visible:outline-rose-700',
    iconActiveBg: 'bg-rose-50 text-rose-700',
    textActive: 'text-rose-700',
    resetBtn: 'border-rose-200 bg-rose-50/70 text-rose-700 active:bg-rose-100',
    sheetActiveCard: 'bg-rose-700 border-rose-700 text-white',
    sheetDefaultCount: 'text-rose-700',
    sheetCardActiveTap: 'active:bg-rose-50/50',
  },
} as const;

export function SupervisionCategoryFilter<T extends string>({
  value,
  allOption,
  options,
  isDesktop,
  tone,
  triggerLabel,
  sheetTitle,
  sheetSubtitle,
  activeGroupLabel,
  unitLabel = 'طالب',
  onChange,
}: SupervisionCategoryFilterProps<T>) {
  const [isSheetOpen, setIsSheetOpen] = useState(false);
  const sheetTitleId = useId();
  const palette = TONE_STYLES[tone];

  useEffect(() => {
    if (!isSheetOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsSheetOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isSheetOpen]);

  useEffect(() => {
    if (isDesktop && isSheetOpen) {
      setIsSheetOpen(false);
    }
  }, [isDesktop, isSheetOpen]);

  const handleSelect = (next: T) => {
    onChange(next);
    setIsSheetOpen(false);
  };

  if (isDesktop) {
    const desktopOptions: Array<SupervisionFilterOption<T>> = [
      { id: allOption.id, label: allOption.label, count: allOption.count },
      ...options,
    ];

    return (
      <div
        role="group"
        aria-label={sheetTitle}
        className="flex flex-wrap items-center gap-1.5"
      >
        {desktopOptions.map((item) => {
          const active = value === item.id;
          const isZero = item.id !== allOption.id && item.count === 0;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onChange(item.id)}
              aria-pressed={active}
              className={`shrink-0 min-h-[36px] px-3.5 rounded-xl text-xs font-bold whitespace-nowrap inline-flex items-center gap-1.5 transition-colors cursor-pointer tabular-nums focus-visible:outline-2 focus-visible:outline-offset-2 ${palette.focusOutline} ${
                active
                  ? palette.activeBtn
                  : isZero
                    ? 'bg-white/70 border border-slate-200/70 text-slate-400 hover:text-slate-700 hover:border-slate-300'
                    : 'bg-white border border-slate-200/90 text-slate-700 hover:text-slate-900 hover:border-slate-300'
              }`}
            >
              <span>{item.label}</span>
              <span
                className={`font-mono ${
                  active
                    ? palette.activeCount
                    : isZero
                      ? 'text-slate-300'
                      : 'text-slate-400'
                }`}
              >
                {item.count}
              </span>
            </button>
          );
        })}
      </div>
    );
  }

  const isFiltered = value !== allOption.id;
  const currentOption =
    options.find((opt) => opt.id === value) ?? {
      id: allOption.id,
      label: allOption.label,
      count: allOption.count,
    };
  const activeOptionsCount = options.filter((opt) => opt.count > 0).length;

  return (
    <>
      {/* شريط اختيار مدمج بسطر واحد على الجوال يمنع أي تداخل أو تمرير أفقي مزعج */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-1.5 flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => setIsSheetOpen(true)}
          aria-haspopup="dialog"
          aria-expanded={isSheetOpen}
          className={`flex-1 min-w-0 min-h-[44px] px-3 rounded-xl flex items-center justify-between gap-2 text-start active:bg-slate-50 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 ${palette.focusOutline}`}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <span
              className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                isFiltered ? palette.iconActiveBg : 'bg-[#FAF9F6] text-slate-600'
              }`}
            >
              <SlidersHorizontal size={16} />
            </span>

            <div className="min-w-0">
              <div className="text-[11px] font-bold text-slate-500 leading-tight">
                {triggerLabel}
              </div>
              <div className="flex items-center gap-1.5 text-xs font-black truncate mt-0.5 tabular-nums">
                <span
                  className={
                    isFiltered ? `${palette.textActive} truncate` : 'text-slate-900 truncate'
                  }
                >
                  {currentOption.label}
                </span>
                <span aria-hidden="true" className="text-slate-300 shrink-0">
                  ·
                </span>
                <span className="font-mono text-slate-600 shrink-0">
                  {currentOption.count} {unitLabel}
                </span>
              </div>
            </div>
          </div>

          <span className="shrink-0 inline-flex items-center gap-1 text-xs font-black text-[#064E3B] ps-2">
            <span>{isFiltered ? 'تغيير' : `${activeGroupLabel} (${activeOptionsCount})`}</span>
            <ChevronDown size={15} />
          </span>
        </button>

        {isFiltered && (
          <button
            type="button"
            onClick={() => onChange(allOption.id)}
            aria-label={`إلغاء التصفية والعودة إلى ${allOption.label}`}
            className={`shrink-0 min-h-[44px] px-3 rounded-xl border text-xs font-black inline-flex items-center gap-1 transition-colors cursor-pointer ${palette.resetBtn}`}
          >
            <X size={14} />
            <span>{allOption.label}</span>
          </button>
        )}
      </div>

      {/* اللوحة السفلية الشبكية (عمودان) لاختيار التصنيف بوضوح وسرعة بيد واحدة */}
      {isSheetOpen && (
        <div className="fixed inset-0 z-50" dir="rtl">
          <button
            type="button"
            aria-label={`إغلاق ${sheetTitle}`}
            onClick={() => setIsSheetOpen(false)}
            className="fixed inset-0 bg-slate-950/40 backdrop-blur-[2px] cursor-default"
          />

          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby={sheetTitleId}
            className="fixed inset-x-0 bottom-0 z-50 bg-white rounded-t-3xl border-t border-slate-200 shadow-2xl max-h-[84vh] flex flex-col animate-in slide-in-from-bottom duration-200 motion-reduce:animate-none"
          >
            <div className="pt-3 pb-1 flex justify-center shrink-0">
              <div className="w-10 h-1.5 rounded-full bg-slate-300" />
            </div>

            <div className="px-5 py-3 border-b border-slate-200 flex items-center justify-between gap-2 shrink-0">
              <div>
                <h3 id={sheetTitleId} className="text-base font-black text-slate-900">
                  {sheetTitle}
                </h3>
                <p className="text-xs font-medium text-slate-500 mt-0.5 tabular-nums">
                  {sheetSubtitle}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsSheetOpen(false)}
                aria-label="إغلاق"
                className="min-w-[44px] min-h-[44px] rounded-xl text-slate-500 hover:bg-slate-100 active:bg-slate-100 flex items-center justify-center shrink-0 cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-5 py-4 pb-[calc(1.25rem+env(safe-area-inset-bottom,0px))] space-y-3">
              {/* خيار الكل بعرض كامل في الأعلى */}
              <button
                type="button"
                onClick={() => handleSelect(allOption.id)}
                aria-pressed={value === allOption.id}
                className={`w-full min-h-[54px] px-4 py-3 rounded-2xl border flex items-center justify-between gap-3 transition-colors cursor-pointer tabular-nums ${
                  value === allOption.id
                    ? palette.sheetActiveCard
                    : 'bg-[#FAF9F6] border-slate-200/90 text-slate-900 active:bg-slate-100'
                }`}
              >
                <div className="flex items-center gap-2 min-w-0">
                  {value === allOption.id && <Check size={16} className="shrink-0" />}
                  <span className="text-sm font-black truncate">{allOption.sheetLabel}</span>
                </div>
                <span
                  className={`font-mono text-base font-black shrink-0 ${
                    value === allOption.id ? 'text-white' : palette.sheetDefaultCount
                  }`}
                >
                  {allOption.count}
                </span>
              </button>

              {/* شبكة من عمودين لجميع الخيارات بمساحة لمس مريحة */}
              <div className="grid grid-cols-2 gap-2.5">
                {options.map((item) => {
                  const active = value === item.id;
                  const isZero = item.count === 0;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleSelect(item.id)}
                      aria-pressed={active}
                      className={`min-h-[72px] p-3.5 rounded-2xl border text-start flex flex-col justify-between gap-2 transition-colors cursor-pointer tabular-nums ${
                        active
                          ? palette.sheetActiveCard
                          : isZero
                            ? 'bg-white border-slate-100 text-slate-400 active:bg-slate-50'
                            : `bg-[#FAF9F6] border-slate-200/90 text-slate-900 ${palette.sheetCardActiveTap}`
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`font-mono text-lg font-black leading-none ${
                            active
                              ? 'text-white'
                              : isZero
                                ? 'text-slate-300'
                                : item.countToneClass || palette.sheetDefaultCount
                          }`}
                        >
                          {item.count}
                        </span>
                        {active && <Check size={15} className="shrink-0 text-white" />}
                      </div>

                      <span
                        className={`text-xs font-black leading-snug ${
                          active ? 'text-white' : isZero ? 'text-slate-400' : 'text-slate-800'
                        }`}
                      >
                        {item.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
