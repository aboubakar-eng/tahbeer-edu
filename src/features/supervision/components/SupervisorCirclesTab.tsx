/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * @module src/features/supervision/components/SupervisorCirclesTab
 * قسم "الحلقات والمعلمون":
 * - على الكمبيوتر: جدول أفقي هادئ وسريع المسح (الحلقة والمعلم، تحضير المعلم، رصد الحضور، رصد المقرر، الأوجه، التنبيهات).
 * - على الجوال: صفوف لمسية من سطرين بحد أدنى 64px، وعند الضغط تنفتح لوحة التفاصيل الكاملة.
 */

import React from 'react';
import { ChevronLeft } from 'lucide-react';
import type { AttendanceStatus } from '../../../types';
import type { SupervisionScope, SupervisorCircleRow } from '../types';

interface SupervisorCirclesTabProps {
  rows: SupervisorCircleRow[];
  scope: SupervisionScope;
  isDesktop: boolean;
  onInspectCircle: (row: SupervisorCircleRow) => void;
}

const TEACHER_STATUS_META: Record<
  AttendanceStatus | 'unrecorded',
  { label: string; color: string }
> = {
  present: { label: 'حاضر', color: 'text-[#064E3B]' },
  late: { label: 'متأخر', color: 'text-amber-700' },
  absent: { label: 'غائب', color: 'text-rose-700' },
  excused: { label: 'بعذر', color: 'text-sky-700' },
  unrecorded: { label: 'غير محضّر', color: 'text-slate-400' },
};

function InlineMicroBar({ pct }: { pct: number }) {
  const safe = Math.min(100, Math.max(0, pct));
  const tone =
    safe >= 85 ? 'bg-[#064E3B]' : safe >= 50 ? 'bg-[#C5A46D]' : 'bg-rose-600';
  return (
    <div className="w-14 h-1.5 rounded-full bg-slate-100 overflow-hidden shrink-0">
      <div className={`h-full rounded-full ${tone}`} style={{ width: `${safe}%` }} />
    </div>
  );
}

export const SupervisorCirclesTab: React.FC<SupervisorCirclesTabProps> = ({
  rows,
  scope,
  isDesktop,
  onInspectCircle,
}) => {
  if (rows.length === 0) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200/90 py-14 px-6 text-center">
        <p className="text-sm font-bold text-slate-600">
          لا توجد حلقات مطابقة لمعايير التصفية الحالية.
        </p>
      </div>
    );
  }

  if (isDesktop) {
    return (
      <div
        className="bg-white rounded-2xl border border-slate-200/90 overflow-hidden"
        dir="rtl"
      >
        <div className="overflow-x-auto">
          <table className="w-full text-start border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-[#FAF9F6] text-[11px] font-bold text-slate-500">
                <th className="py-3 ps-4 pe-3 text-start">الحلقة والمعلم</th>
                <th className="py-3 px-3 text-start">تحضير المعلم</th>
                <th className="py-3 px-3 text-start">رصد الحضور</th>
                <th className="py-3 px-3 text-start">رصد المقرر</th>
                <th className="py-3 px-3 text-start">الأوجه المنجزة</th>
                <th className="py-3 ps-3 pe-4 text-end">المتابعة</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs tabular-nums">
              {rows.map((row) => {
                const tMeta = TEACHER_STATUS_META[row.teacherStatus];
                const uc = row.unifiedCircle;
                const totalDone = Number(
                  (uc.memAmount + uc.cumAmount + uc.revAmount).toFixed(1),
                );
                const totalExp = Number(
                  (uc.memExpected + uc.cumExpected + uc.revExpected).toFixed(1),
                );

                return (
                  <tr
                    key={row.circle.id}
                    onClick={() => onInspectCircle(row)}
                    className="hover:bg-[#FAF9F6] transition-colors cursor-pointer group"
                  >
                    <td className="py-3.5 ps-4 pe-3">
                      <div className="font-black text-slate-900 text-sm leading-snug">
                        {row.circle.name}
                      </div>
                      <div className="text-[11px] font-medium text-slate-500 mt-0.5">
                        {row.teacher?.fullName || 'بدون معلم'}
                        <span aria-hidden="true"> · </span>
                        <span>{row.totalStudents} طالب</span>
                      </div>
                    </td>

                    <td className="py-3.5 px-3 whitespace-nowrap">
                      {scope === 'daily' ? (
                        <span className={`font-black ${tMeta.color}`}>{tMeta.label}</span>
                      ) : (
                        <span className="font-bold text-slate-700 font-mono">
                          {row.teacherPresentDays}ح · {row.teacherLateDays}ت ·{' '}
                          {row.teacherAbsentDays}غ
                        </span>
                      )}
                    </td>

                    <td className="py-3.5 px-3 whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        <InlineMicroBar pct={row.attendanceRecordingPct} />
                        <span className="font-mono font-black text-slate-900 w-9">
                          {row.attendanceRecordingPct}%
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-500 mt-0.5">
                        حاضر {row.presentCount} · متأخر {row.lateCount} · غائب {row.absentCount}
                      </div>
                    </td>

                    <td className="py-3.5 px-3 whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        <InlineMicroBar pct={row.recitationRecordingPct} />
                        <span className="font-mono font-black text-slate-900 w-9">
                          {row.recitationRecordingPct}%
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-500 mt-0.5">
                        {row.recitationRecordedCount} من{' '}
                        {row.recitationEligibleCount || row.totalStudents}
                        {row.presentNoRecitationCount > 0 && (
                          <span className="text-rose-700 font-bold">
                            {' '}
                            · {row.presentNoRecitationCount} بلا تسميع
                          </span>
                        )}
                      </div>
                    </td>

                    <td className="py-3.5 px-3 whitespace-nowrap">
                      <div className="font-mono font-black text-[#064E3B]">
                        {totalDone}
                        <span className="text-slate-400 font-medium"> / {totalExp} وجه</span>
                      </div>
                      <div className="text-[11px] text-slate-500 mt-0.5 font-mono">
                        حفظ {uc.memAmount} · تراكمي {uc.cumAmount} · مراجعة {uc.revAmount}
                      </div>
                    </td>

                    <td className="py-3.5 ps-3 pe-4 text-end whitespace-nowrap">
                      <div className="inline-flex items-center gap-2">
                        <div className="text-end">
                          {row.strugglingCount > 0 ? (
                            <div className="font-bold text-rose-700">
                              {row.strugglingCount} متعثر
                            </div>
                          ) : (
                            <div className="font-bold text-[#064E3B]">منضبطة</div>
                          )}
                          {row.notesCount > 0 && (
                            <div className="text-[11px] text-slate-500">
                              {row.notesCount} ملاحظة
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
    );
  }

  // تصميم الجوال: صفوف لمسية هادئة من سطرين
  return (
    <div
      className="bg-white rounded-2xl border border-slate-200/90 divide-y divide-slate-100 overflow-hidden"
      dir="rtl"
    >
      {rows.map((row) => {
        const tMeta = TEACHER_STATUS_META[row.teacherStatus];
        return (
          <button
            key={row.circle.id}
            type="button"
            onClick={() => onInspectCircle(row)}
            className="w-full min-h-[68px] px-4 py-3.5 flex items-center justify-between gap-3 text-start active:bg-slate-50 transition-colors cursor-pointer"
          >
            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-black text-slate-900 truncate">
                  {row.circle.name}
                </span>
                {scope === 'daily' ? (
                  <span className={`text-xs font-black shrink-0 ${tMeta.color}`}>
                    {tMeta.label}
                  </span>
                ) : (
                  <span className="text-xs font-mono font-bold text-slate-600 shrink-0 tabular-nums">
                    {row.teacherPresentDays}ح · {row.teacherAbsentDays}غ
                  </span>
                )}
              </div>

              <div className="text-xs font-medium text-slate-500 truncate tabular-nums">
                <span>{row.teacher?.fullName || 'بدون معلم'}</span>
                <span aria-hidden="true"> · </span>
                <span>حضور {row.attendanceRecordingPct}%</span>
                <span aria-hidden="true"> · </span>
                <span>مقرر {row.recitationRecordingPct}%</span>
                {row.strugglingCount > 0 && (
                  <>
                    <span aria-hidden="true"> · </span>
                    <span className="text-rose-700 font-bold">
                      {row.strugglingCount} متعثر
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
  );
};
