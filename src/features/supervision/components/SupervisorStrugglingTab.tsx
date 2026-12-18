/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * @module src/features/supervision/components/SupervisorStrugglingTab
 * قسم "المتعثرون ومقدار التعثر":
 * - فلاتر واضحة ومفصولة حسب نوع التعثر (حفظ / تراكمي / مراجعة / حاضر بلا تسميع / غياب / أخطاء / خطة).
 * - على الكمبيوتر: جدول أفقي يوضح عجز كل نوع بالأوجه أو الأسطر، والنقر يفتح تفاصيل الطالب الكاملة.
 * - على الجوال: صفوف لمسية من سطرين تُبرز إجمالي العجز وأسباب التعثر بنص نظيف.
 */

import React, { useEffect, useMemo, useState } from 'react';
import { ChevronLeft } from 'lucide-react';
import { pagesToLines } from '../../../core/engines/quran';
import type {
  DeficitDisplayUnit,
  StruggleCategory,
  SupervisionScope,
  SupervisorStudentRow,
} from '../types';
import { SupervisorPaginationBar } from './SupervisorPaginationBar';
import {
  STRUGGLE_CATEGORY_LABELS,
  StruggleCategoryFilter,
} from './StruggleCategoryFilter';

interface SupervisorStrugglingTabProps {
  rows: SupervisorStudentRow[];
  scope: SupervisionScope;
  unit: DeficitDisplayUnit;
  isDesktop: boolean;
  onInspectStudent: (row: SupervisorStudentRow) => void;
}

function formatDeficit(pages: number, unit: DeficitDisplayUnit): string {
  if (pages <= 0.05) return '—';
  const lines = pagesToLines(pages);
  if (unit === 'lines') return `${lines} س`;
  if (unit === 'pages') return `${pages} و`;
  return `${pages} و · ${lines} س`;
}

export const SupervisorStrugglingTab: React.FC<SupervisorStrugglingTabProps> = ({
  rows,
  scope: _scope,
  unit,
  isDesktop,
  onInspectStudent,
}) => {
  const [category, setCategory] = useState<StruggleCategory>('all');
  const [currentPage, setCurrentPage] = useState<number>(1);

  const pageSize = isDesktop ? 20 : 12;

  const counts = useMemo(() => {
    const map: Record<StruggleCategory, number> = {
      all: rows.length,
      mem_deficit: 0,
      cum_deficit: 0,
      rev_deficit: 0,
      present_no_recitation: 0,
      absent_issue: 0,
      high_mistakes: 0,
      unconfigured_plan: 0,
    };
    for (const r of rows) {
      for (const tag of r.struggleTags) {
        map[tag] += 1;
      }
    }
    return map;
  }, [rows]);

  const filtered = useMemo(() => {
    if (category === 'all') return rows;
    return rows.filter((r) => r.struggleTags.includes(category));
  }, [rows, category]);

  useEffect(() => {
    setCurrentPage(1);
  }, [category, rows.length, pageSize]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(currentPage, totalPages);
  const pageRows = useMemo(
    () => filtered.slice((safePage - 1) * pageSize, safePage * pageSize),
    [filtered, safePage, pageSize],
  );

  return (
    <div className="space-y-3" dir="rtl">
      <StruggleCategoryFilter
        category={category}
        counts={counts}
        isDesktop={isDesktop}
        onChange={setCategory}
      />

      {filtered.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200/90 py-14 px-6 text-center">
          <p className="text-sm font-bold text-[#064E3B]">
            لا يوجد طلاب متعثرون ضمن هذا التصنيف.
          </p>
        </div>
      ) : isDesktop ? (
        <div className="bg-white rounded-2xl border border-slate-200/90 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-start border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-[#FAF9F6] text-[11px] font-bold text-slate-500">
                  <th className="py-3 ps-4 pe-3 text-start">الطالب والحلقة</th>
                  <th className="py-3 px-3 text-start">أسباب التعثر</th>
                  <th className="py-3 px-3 text-start">عجز الحفظ</th>
                  <th className="py-3 px-3 text-start">عجز التراكمي</th>
                  <th className="py-3 px-3 text-start">عجز المراجعة</th>
                  <th className="py-3 ps-3 pe-4 text-end">إجمالي العجز</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs tabular-nums">
                {pageRows.map((row) => (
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
                        <span aria-hidden="true"> · </span>
                        <span>{row.teacherName}</span>
                      </div>
                    </td>

                    <td className="py-3 px-3 max-w-[260px]">
                      <div className="text-xs font-bold text-slate-700 leading-relaxed">
                        {row.struggleTags.map((t) => STRUGGLE_CATEGORY_LABELS[t]).join(' · ')}
                      </div>
                    </td>

                    <td className="py-3 px-3 whitespace-nowrap font-mono font-bold text-rose-700">
                      {formatDeficit(row.memDeficitPages, unit)}
                    </td>

                    <td className="py-3 px-3 whitespace-nowrap font-mono font-bold text-rose-700">
                      {formatDeficit(row.cumDeficitPages, unit)}
                    </td>

                    <td className="py-3 px-3 whitespace-nowrap font-mono font-bold text-rose-700">
                      {formatDeficit(row.revDeficitPages, unit)}
                    </td>

                    <td className="py-3 ps-3 pe-4 text-end whitespace-nowrap">
                      <div className="inline-flex items-center gap-2">
                        <span className="font-mono font-black text-rose-700">
                          {row.totalDeficitPages > 0.05
                            ? formatDeficit(row.totalDeficitPages, unit)
                            : 'ملاحظة متابعة'}
                        </span>
                        <ChevronLeft
                          size={16}
                          className="text-slate-300 group-hover:text-rose-700 transition-colors"
                        />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200/90 divide-y divide-slate-100 overflow-hidden">
          {pageRows.map((row) => (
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
                  <span className="text-xs font-mono font-black text-rose-700 shrink-0 tabular-nums">
                    {row.totalDeficitPages > 0.05
                      ? formatDeficit(row.totalDeficitPages, unit)
                      : STRUGGLE_CATEGORY_LABELS[row.struggleTags[0] || 'all']}
                  </span>
                </div>

                <div className="text-xs font-medium text-slate-500 truncate">
                  <span>{row.circleName}</span>
                  <span aria-hidden="true"> · </span>
                  <span className="text-slate-700">
                    {row.struggleTags.map((t) => STRUGGLE_CATEGORY_LABELS[t]).join(' · ')}
                  </span>
                </div>
              </div>

              <ChevronLeft size={18} className="text-slate-400 shrink-0" />
            </button>
          ))}
        </div>
      )}

      <SupervisorPaginationBar
        currentPage={safePage}
        totalPages={totalPages}
        totalItems={filtered.length}
        pageSize={pageSize}
        itemLabel="متعثر"
        onPageChange={setCurrentPage}
      />
    </div>
  );
};
