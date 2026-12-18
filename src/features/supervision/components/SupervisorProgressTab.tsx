/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * @module src/features/supervision/components/SupervisorProgressTab
 * قسم "التقدم والأوجه":
 * - شريط ملخص واحد مسطح للمسارات الثلاثة (الحفظ / التراكمي / المراجعة) دون صناديق متداخلة.
 * - على الكمبيوتر: جدول أفقي منظم لكل طالب مع إمكانية فتح تفاصيله الكاملة في اللوحة الجانبية.
 * - على الجوال: صفوف لمسية من سطرين مع ترقيم صفحات مريح.
 */

import React, { useEffect, useMemo, useState } from 'react';
import { ChevronLeft } from 'lucide-react';
import { pagesToLines } from '../../../core/engines/quran';
import type {
  DeficitDisplayUnit,
  StudentDailyStatus,
  SupervisionScope,
  SupervisorPulseSummary,
  SupervisorStudentRow,
} from '../types';
import { SupervisorPaginationBar } from './SupervisorPaginationBar';
import { SupervisionCategoryFilter } from './SupervisionCategoryFilter';

interface SupervisorProgressTabProps {
  rows: SupervisorStudentRow[];
  summary: SupervisorPulseSummary;
  scope: SupervisionScope;
  unit: DeficitDisplayUnit;
  isDesktop: boolean;
  onInspectStudent: (row: SupervisorStudentRow) => void;
}

const STATUS_TEXT: Record<StudentDailyStatus, { label: string; color: string }> = {
  completed: { label: 'أتمّ المقرر', color: 'text-[#064E3B]' },
  partial: { label: 'إنجاز جزئي', color: 'text-amber-700' },
  present_no_recitation: { label: 'حاضر بلا تسميع', color: 'text-rose-700' },
  absent: { label: 'غائب', color: 'text-rose-700' },
  excused: { label: 'بعذر', color: 'text-sky-700' },
  unrecorded: { label: 'غير مرصود', color: 'text-slate-400' },
};

function formatCompactAmount(pages: number, unit: DeficitDisplayUnit): string {
  const lines = pagesToLines(pages);
  if (unit === 'lines') return `${lines} س`;
  if (unit === 'pages') return `${pages} و`;
  return `${pages} و (${lines} س)`;
}

function TrackSummaryStrip({
  summary,
  unit,
}: {
  summary: SupervisorPulseSummary;
  unit: DeficitDisplayUnit;
}) {
  const items = [
    {
      label: 'الحفظ الجديد',
      done: summary.memCompletedPages,
      exp: summary.memExpectedPages,
    },
    {
      label: 'التراكمي',
      done: summary.cumCompletedPages,
      exp: summary.cumExpectedPages,
    },
    {
      label: 'المراجعة القديمة',
      done: summary.revCompletedPages,
      exp: summary.revExpectedPages,
    },
  ];

  return (
    <div
      className="bg-white rounded-2xl border border-slate-200/90 grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x md:divide-x-reverse divide-slate-200 tabular-nums"
      dir="rtl"
    >
      {items.map((item) => {
        const pct = item.exp > 0 ? Math.min(100, Math.round((item.done / item.exp) * 100)) : 0;
        const barTone =
          pct >= 85 ? 'bg-[#064E3B]' : pct >= 50 ? 'bg-[#C5A46D]' : 'bg-rose-600';
        return (
          <div key={item.label} className="px-4 py-3 space-y-1.5">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="font-bold text-slate-600">{item.label}</span>
              <span className="font-mono font-black text-slate-900">
                {item.exp > 0 ? `${pct}%` : '—'}
              </span>
            </div>
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-sm font-mono font-black text-[#064E3B]">
                {formatCompactAmount(item.done, unit)}
              </span>
              <span className="text-[11px] font-mono text-slate-500">
                المتوقع: {formatCompactAmount(item.exp, unit)}
              </span>
            </div>
            <div className="w-full h-1.5 rounded-full bg-slate-100 overflow-hidden">
              <div
                className={`h-full rounded-full ${barTone}`}
                style={{ width: `${item.exp > 0 ? pct : 0}%` }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}

export const SupervisorProgressTab: React.FC<SupervisorProgressTabProps> = ({
  rows,
  summary,
  scope,
  unit,
  isDesktop,
  onInspectStudent,
}) => {
  const [statusFilter, setStatusFilter] = useState<'all' | StudentDailyStatus>('all');
  const [currentPage, setCurrentPage] = useState<number>(1);

  const pageSize = isDesktop ? 20 : 12;

  const statusCounts = useMemo(() => {
    const counts: Record<'all' | StudentDailyStatus, number> = {
      all: rows.length,
      completed: 0,
      partial: 0,
      present_no_recitation: 0,
      absent: 0,
      excused: 0,
      unrecorded: 0,
    };
    for (const r of rows) counts[r.status] += 1;
    return counts;
  }, [rows]);

  const filtered = useMemo(
    () => (statusFilter === 'all' ? rows : rows.filter((r) => r.status === statusFilter)),
    [rows, statusFilter],
  );

  useEffect(() => {
    setCurrentPage(1);
  }, [statusFilter, rows.length, pageSize]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(currentPage, totalPages);
  const pageRows = useMemo(
    () => filtered.slice((safePage - 1) * pageSize, safePage * pageSize),
    [filtered, safePage, pageSize],
  );

  const statusOptions = [
    {
      id: 'completed' as const,
      label: 'أتمّ المقرر',
      count: statusCounts.completed,
      countToneClass: 'text-[#064E3B]',
    },
    {
      id: 'partial' as const,
      label: 'جزئي',
      count: statusCounts.partial,
      countToneClass: 'text-amber-700',
    },
    {
      id: 'present_no_recitation' as const,
      label: 'حاضر بلا تسميع',
      count: statusCounts.present_no_recitation,
      countToneClass: 'text-rose-700',
    },
    {
      id: 'absent' as const,
      label: 'غائب',
      count: statusCounts.absent,
      countToneClass: 'text-rose-700',
    },
    {
      id: 'unrecorded' as const,
      label: 'غير مرصود',
      count: statusCounts.unrecorded,
      countToneClass: 'text-slate-600',
    },
  ];

  return (
    <div className="space-y-3" dir="rtl">
      <SupervisionCategoryFilter
        value={statusFilter}
        allOption={{
          id: 'all',
          label: 'الكل',
          sheetLabel: 'جميع الطلاب',
          count: statusCounts.all,
        }}
        options={statusOptions}
        isDesktop={isDesktop}
        tone="emerald"
        triggerLabel="حالة التقدم"
        sheetTitle="تصفية حسب حالة التقدم"
        sheetSubtitle="اختر حالة لعرض الطلاب المطابقين لها"
        activeGroupLabel="الحالات"
        onChange={setStatusFilter}
      />

      <TrackSummaryStrip summary={summary} unit={unit} />

      {filtered.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200/90 py-14 px-6 text-center">
          <p className="text-sm font-bold text-slate-600">
            لا يوجد طلاب ضمن هذا التصنيف.
          </p>
        </div>
      ) : isDesktop ? (
        <div className="bg-white rounded-2xl border border-slate-200/90 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-start border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-[#FAF9F6] text-[11px] font-bold text-slate-500">
                  <th className="py-3 ps-4 pe-3 text-start">الطالب والحلقة</th>
                  <th className="py-3 px-3 text-start">الحالة</th>
                  <th className="py-3 px-3 text-start">الحفظ الجديد</th>
                  <th className="py-3 px-3 text-start">التراكمي</th>
                  <th className="py-3 px-3 text-start">المراجعة</th>
                  <th className="py-3 ps-3 pe-4 text-end">التقييم</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs tabular-nums">
                {pageRows.map((row) => {
                  const st = STATUS_TEXT[row.status];
                  const ev = row.evaluation;
                  const revInactive = ev.totalRevTarget <= 0 && ev.totalRevAmount <= 0;

                  return (
                    <tr
                      key={row.student.id}
                      onClick={() => onInspectStudent(row)}
                      className="hover:bg-[#FAF9F6] transition-colors cursor-pointer group"
                    >
                      <td className="py-3 ps-4 pe-3">
                        <div className="font-black text-slate-900 text-sm">
                          {row.student.fullName}
                        </div>
                        <div className="text-[11px] text-slate-500 mt-0.5">
                          {row.circleName}
                          {!row.hasConfiguredPlan && (
                            <span className="text-amber-700 font-bold"> · خطة غير مُعدّة</span>
                          )}
                        </div>
                      </td>

                      <td className="py-3 px-3 whitespace-nowrap">
                        <span className={`font-black ${st.color}`}>{st.label}</span>
                        {scope !== 'daily' && (
                          <div className="text-[11px] text-slate-500 mt-0.5 font-mono">
                            {ev.purePresentCount}ح · {ev.absentCount}غ
                          </div>
                        )}
                      </td>

                      <td className="py-3 px-3 whitespace-nowrap font-mono">
                        <span className="font-black text-slate-900">
                          {formatCompactAmount(ev.totalMemAmount, unit)}
                        </span>
                        <span className="text-slate-400">
                          {' '}
                          / {formatCompactAmount(ev.totalMemTarget, unit)}
                        </span>
                      </td>

                      <td className="py-3 px-3 whitespace-nowrap font-mono">
                        <span className="font-black text-slate-900">
                          {formatCompactAmount(ev.totalCumAmount, unit)}
                        </span>
                        <span className="text-slate-400">
                          {' '}
                          / {formatCompactAmount(ev.totalCumTarget, unit)}
                        </span>
                      </td>

                      <td className="py-3 px-3 whitespace-nowrap font-mono">
                        {revInactive ? (
                          <span className="text-slate-400">—</span>
                        ) : (
                          <>
                            <span className="font-black text-slate-900">
                              {formatCompactAmount(ev.totalRevAmount, unit)}
                            </span>
                            <span className="text-slate-400">
                              {' '}
                              / {formatCompactAmount(ev.totalRevTarget, unit)}
                            </span>
                          </>
                        )}
                      </td>

                      <td className="py-3 ps-3 pe-4 text-end whitespace-nowrap">
                        <div className="inline-flex items-center gap-2">
                          <div className="text-end">
                            <div className="font-mono font-black text-[#064E3B]">
                              {ev.academicScore !== null
                                ? `${Math.round(ev.academicScore)}%`
                                : '—'}
                            </div>
                            {row.totalDeficitPages > 0.05 && (
                              <div className="text-[11px] font-mono font-bold text-rose-700">
                                عجز {formatCompactAmount(row.totalDeficitPages, unit)}
                              </div>
                            )}
                          </div>
                          <ChevronLeft
                            size={16}
                            className="text-slate-300 group-hover:text-[#064E3B] transition-colors"
                          />
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200/90 divide-y divide-slate-100 overflow-hidden">
          {pageRows.map((row) => {
            const st = STATUS_TEXT[row.status];
            const ev = row.evaluation;
            const totalDone = Number(
              (ev.totalMemAmount + ev.totalCumAmount + ev.totalRevAmount).toFixed(1),
            );

            return (
              <button
                key={row.student.id}
                type="button"
                onClick={() => onInspectStudent(row)}
                className="w-full min-h-[68px] px-4 py-3.5 flex items-center justify-between gap-3 text-start active:bg-slate-50 transition-colors cursor-pointer"
              >
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-black text-slate-900 truncate">
                      {row.student.fullName}
                    </span>
                    <span className={`text-xs font-black shrink-0 ${st.color}`}>
                      {st.label}
                    </span>
                  </div>

                  <div className="text-xs font-medium text-slate-500 truncate tabular-nums">
                    <span>{row.circleName}</span>
                    <span aria-hidden="true"> · </span>
                    <span className="font-mono text-slate-700 font-bold">
                      {formatCompactAmount(totalDone, unit)}
                    </span>
                    {ev.academicScore !== null && (
                      <>
                        <span aria-hidden="true"> · </span>
                        <span className="font-mono font-bold text-[#064E3B]">
                          {Math.round(ev.academicScore)}%
                        </span>
                      </>
                    )}
                    {row.totalDeficitPages > 0.05 && (
                      <>
                        <span aria-hidden="true"> · </span>
                        <span className="font-mono font-bold text-rose-700">
                          عجز {formatCompactAmount(row.totalDeficitPages, unit)}
                        </span>
                      </>
                    )}
                  </div>
                </div>

                <ChevronLeft size={18} className="text-slate-400 shrink-0" />
              </button>
            );
          })}
        </div>
      )}

      <SupervisorPaginationBar
        currentPage={safePage}
        totalPages={totalPages}
        totalItems={filtered.length}
        pageSize={pageSize}
        itemLabel="طالب"
        onPageChange={setCurrentPage}
      />
    </div>
  );
};
