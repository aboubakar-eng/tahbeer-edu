/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * @module src/features/statistics/components/StatisticsScopeBar
 * شريط نطاق التصفية الزمني الموحد (أيام · أسابيع · دورات · سنوات) وأزرار التصدير والتقارير.
 */

import React from 'react';
import { Calendar, ChevronDown, Download, FileText, Filter } from 'lucide-react';
import type { CycleDirectoryEntry, StatisticsTimeScope } from '../types';

interface StatisticsScopeBarProps {
  scope: StatisticsTimeScope;
  onScopeChange: (scope: StatisticsTimeScope) => void;
  selectedDate: string;
  onDateChange: (date: string) => void;
  selectedYear: number;
  onYearChange: (year: number) => void;
  years: number[];
  selectedMonth: number;
  onMonthChange: (month: number) => void;
  selectedCycleId: string;
  onCycleChange: (cycleId: string) => void;
  cyclesInSelectedYear: CycleDirectoryEntry[];
  isCycleMode: boolean;
  selectedWeek: number;
  onWeekChange: (week: number) => void;
  availableWeeks: number[];
  timePeriodFilter: 'all' | 'عصر' | 'مغرب';
  onTimePeriodChange: (val: 'all' | 'عصر' | 'مغرب') => void;
  rankingScope: 'all' | 'period';
  onRankingScopeChange: (val: 'all' | 'period') => void;
  onOpenStatisticalReportModal: () => void;
  showExportMenu: boolean;
  onToggleExportMenu: () => void;
  onExportTextSummary: (target: 'week' | 'month' | 'year') => void;
  canExportAllPeriods: boolean;
}

export function StatisticsScopeBar({
  scope,
  onScopeChange,
  selectedDate,
  onDateChange,
  selectedYear,
  onYearChange,
  years,
  selectedMonth,
  onMonthChange,
  selectedCycleId,
  onCycleChange,
  cyclesInSelectedYear,
  isCycleMode,
  selectedWeek,
  onWeekChange,
  availableWeeks,
  timePeriodFilter,
  onTimePeriodChange,
  rankingScope,
  onRankingScopeChange,
  onOpenStatisticalReportModal,
  showExportMenu,
  onToggleExportMenu,
  onExportTextSummary,
  canExportAllPeriods,
}: StatisticsScopeBarProps) {
  const scopeTabs: Array<{ id: StatisticsTimeScope; label: string }> = [
    { id: 'day', label: 'إحصاء يومي' },
    { id: 'week', label: 'إحصاء أسبوعي' },
    { id: 'cycle', label: 'إحصاء الدورة' },
    { id: 'year', label: 'إحصاء سنوي' },
  ];

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        {/* Time Scope Switcher */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg border border-slate-200 bg-[#FAF9F6] p-1 dark:border-slate-700 dark:bg-slate-800/70">
            {scopeTabs.map((tab) => {
              const active = scope === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => onScopeChange(tab.id)}
                  className={`whitespace-nowrap shrink-0 rounded-md px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#064E3B] text-white shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {scope === 'day' && (
            <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 dark:border-slate-700 dark:bg-slate-800">
              <Calendar size={14} className="text-[#064E3B] dark:text-emerald-400 shrink-0" />
              <input
                type="date"
                aria-label="تاريخ التقييم اليومي"
                value={selectedDate}
                onChange={(e) => onDateChange(e.target.value)}
                className="bg-transparent text-xs font-bold text-slate-800 font-mono tabular-nums outline-none dark:text-slate-100"
              />
            </div>
          )}

          {scope !== 'day' && (
            <div className="flex flex-wrap items-center gap-2">
              <select
                aria-label="اختيار السنة"
                value={selectedYear}
                onChange={(e) => onYearChange(Number(e.target.value))}
                className="h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-bold text-slate-800 font-mono tabular-nums outline-none focus:border-[#064E3B] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                {years.map((y) => (
                  <option key={y} value={y}>
                    عام {y}
                  </option>
                ))}
              </select>

              {scope !== 'year' && (
                <select
                  aria-label="اختيار الدورة الأكاديمية"
                  value={selectedCycleId}
                  onChange={(e) => onCycleChange(e.target.value)}
                  className="h-9 max-w-[240px] rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-bold text-slate-800 outline-none focus:border-[#064E3B] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                >
                  {cyclesInSelectedYear.length === 0 ? (
                    <option value="">لا توجد دورات في {selectedYear}</option>
                  ) : (
                    cyclesInSelectedYear.map((entry, idx) => (
                      <option key={entry.cycle.id} value={entry.cycle.id}>
                        {idx + 1}. {entry.cycle.name} {entry.isActive ? '(النشطة)' : ''}
                      </option>
                    ))
                  )}
                </select>
              )}

              {scope === 'week' && (
                <select
                  aria-label="اختيار الأسبوع"
                  value={selectedWeek}
                  onChange={(e) => onWeekChange(Number(e.target.value))}
                  className="h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-bold text-slate-800 font-mono tabular-nums outline-none focus:border-[#064E3B] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                >
                  {availableWeeks.map((wk) => (
                    <option key={wk} value={wk}>
                      الأسبوع {wk}
                    </option>
                  ))}
                </select>
              )}
            </div>
          )}
        </div>

        {/* Period & Export Controls */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-[#FAF9F6] px-2.5 py-1 dark:border-slate-700 dark:bg-slate-800">
            <Filter size={13} className="text-slate-500 shrink-0" />
            <select
              aria-label="تصفية الفترة"
              value={timePeriodFilter}
              onChange={(e) => onTimePeriodChange(e.target.value as 'all' | 'عصر' | 'مغرب')}
              className="bg-transparent text-xs font-bold text-slate-700 outline-none dark:text-slate-200"
            >
              <option value="all">كل الفترات</option>
              <option value="عصر">فترة العصر</option>
              <option value="مغرب">فترة المغرب</option>
            </select>
          </div>

          {timePeriodFilter !== 'all' && (
            <div className="inline-flex rounded-lg border border-slate-200 bg-[#FAF9F6] p-0.5 dark:border-slate-700 dark:bg-slate-800">
              <button
                type="button"
                onClick={() => onRankingScopeChange('all')}
                className={`whitespace-nowrap shrink-0 rounded-md px-2.5 py-1 text-[11px] font-bold cursor-pointer ${
                  rankingScope === 'all'
                    ? 'bg-[#0F172A] text-white'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                المجمع كامل
              </button>
              <button
                type="button"
                onClick={() => onRankingScopeChange('period')}
                className={`whitespace-nowrap shrink-0 rounded-md px-2.5 py-1 text-[11px] font-bold cursor-pointer ${
                  rankingScope === 'period'
                    ? 'bg-[#0F172A] text-white'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                الفترة المحددة
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={onOpenStatisticalReportModal}
            className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:border-[#064E3B] hover:text-[#064E3B] transition-colors cursor-pointer dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <FileText size={14} />
            <span>تحميل تقرير إحصائي</span>
          </button>
        </div>
      </div>
    </div>
  );
}
