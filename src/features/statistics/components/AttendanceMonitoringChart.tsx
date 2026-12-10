/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * @module src/features/statistics/components/AttendanceMonitoringChart
 * متابعة المواظبة:
 * - في الوضع العام (بدون اختيار طالب): رسم بياني مقارن بين الحلقات (حاضر / متأخر / بعذر / غائب ونسبة المواظبة).
 * - عند اختيار طالب محدد: رسم كستريك (Streak Chart) يوضح سلسلة الحضور والانضباط اليومي عبر النطاق.
 */

import React, { useEffect, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Flame, UserCheck } from 'lucide-react';
import { EmptyState } from '../../../../packages/ui';
import type {
  CircleAttendanceComparisonPoint,
  StudentStreakPoint,
} from '../types';

interface AttendanceMonitoringChartProps {
  isSingleStudent: boolean;
  selectedStudentName?: string;
  circleComparisonData: CircleAttendanceComparisonPoint[];
  studentStreak: {
    points: StudentStreakPoint[];
    currentStreak: number;
    longestStreak: number;
  };
  totals: {
    present: number;
    late: number;
    excused: number;
    absent: number;
  };
}

const STATUS_STYLE_MAP: Record<string, { chip: string; dot: string }> = {
  present: {
    chip: 'bg-emerald-50 text-[#064E3B] border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800',
    dot: 'bg-[#16A34A] text-white',
  },
  late: {
    chip: 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800',
    dot: 'bg-[#D97706] text-white',
  },
  excused: {
    chip: 'bg-sky-50 text-sky-800 border-sky-200 dark:bg-sky-950/40 dark:text-sky-300 dark:border-sky-800',
    dot: 'bg-[#0284C7] text-white',
  },
  absent: {
    chip: 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800',
    dot: 'bg-[#DC2626] text-white',
  },
};

export function AttendanceMonitoringChart({
  isSingleStudent,
  selectedStudentName,
  circleComparisonData,
  studentStreak,
  totals,
}: AttendanceMonitoringChartProps) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const totalMarked = totals.present + totals.late + totals.excused + totals.absent;
  const attendancePct =
    totalMarked > 0
      ? Math.round(((totals.present + totals.late + totals.excused) / totalMarked) * 100)
      : 0;

  return (
    <div className="space-y-4">
      {/* KPI Strip */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
        <div className="rounded-xl border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-900">
          <div className="text-[11px] font-bold text-slate-500">نسبة الانضباط</div>
          <div className="mt-1 text-xl font-black text-[#064E3B] font-mono tabular-nums dark:text-emerald-400">
            {attendancePct}%
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-900">
          <div className="text-[11px] font-bold text-slate-500">حاضر</div>
          <div className="mt-1 text-xl font-black text-[#16A34A] font-mono tabular-nums">
            {totals.present}
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-900">
          <div className="text-[11px] font-bold text-slate-500">متأخر</div>
          <div className="mt-1 text-xl font-black text-[#D97706] font-mono tabular-nums">
            {totals.late}
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-900">
          <div className="text-[11px] font-bold text-slate-500">بعذر</div>
          <div className="mt-1 text-xl font-black text-sky-700 font-mono tabular-nums dark:text-sky-400">
            {totals.excused}
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-900">
          <div className="text-[11px] font-bold text-slate-500">غائب</div>
          <div className="mt-1 text-xl font-black text-[#DC2626] font-mono tabular-nums">
            {totals.absent}
          </div>
        </div>
      </div>

      {/* Single Student Mode -> Streak Chart */}
      {isSingleStudent ? (
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h4 className="flex items-center gap-2 text-sm font-extrabold text-slate-900 dark:text-slate-100">
                <Flame size={16} className="text-[#C5A46D]" />
                <span>سلسلة مواظبة الطالب: {selectedStudentName}</span>
              </h4>
              <p className="mt-0.5 text-[11px] text-slate-500">
                تتبع السلسلة اليومية (حاضر · متأخر · بعذر · غائب) خلال أيام الدوام الفعلية
              </p>
            </div>
            <div className="flex items-center gap-3 text-xs font-mono tabular-nums">
              <span className="rounded-lg border border-slate-200 bg-[#FAF9F6] px-2.5 py-1 font-bold text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
                السلسلة الحالية: {studentStreak.currentStreak} يوم
              </span>
              <span className="rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 font-bold text-[#064E3B] dark:border-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-300">
                أطول سلسلة: {studentStreak.longestStreak} يوم
              </span>
            </div>
          </div>

          {studentStreak.points.length === 0 ? (
            <div className="mt-4">
              <EmptyState
                icon={<UserCheck size={24} />}
                title="لا توجد سجلات حضور لهذا الطالب"
                description="لم تُسجّل أيام حضور أو غياب للطالب في هذه الفترة بعد انضمامه."
              />
            </div>
          ) : (
            <div className="mt-4 space-y-4">
              {/* Visual Streak Progression Chart */}
              <div className="h-[240px] w-full">
                {mounted && (
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart
                      data={studentStreak.points}
                      margin={{ top: 10, right: 12, left: 0, bottom: 5 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                      <XAxis dataKey="shortDate" tick={{ fontSize: 11, fill: '#64748B' }} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748B' }} />
                      <Tooltip
                        content={({ active, payload }) => {
                          if (!active || !payload || payload.length === 0) return null;
                          const pt = payload[0]?.payload as StudentStreakPoint;
                          return (
                            <div className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs shadow-md dark:border-slate-700 dark:bg-slate-900">
                              <div className="font-mono font-bold text-slate-900 dark:text-slate-100">
                                {pt.date}
                              </div>
                              <div className="mt-1 font-bold text-[#064E3B] dark:text-emerald-400">
                                الحالة: {pt.statusLabel} ({pt.score}%)
                              </div>
                              <div className="font-mono tabular-nums text-slate-600 dark:text-slate-300">
                                السلسلة المتواصلة: {pt.streakCount}
                              </div>
                              {pt.note && (
                                <div className="mt-1 text-[11px] text-slate-500">{pt.note}</div>
                              )}
                            </div>
                          );
                        }}
                      />
                      <Line
                        type="stepAfter"
                        dataKey="streakCount"
                        name="سلسلة الحضور"
                        stroke="#064E3B"
                        strokeWidth={2.5}
                        dot={(dotProps: any) => {
                          const { cx, cy, payload } = dotProps;
                          const fill =
                            payload.status === 'present'
                              ? '#16A34A'
                              : payload.status === 'late'
                                ? '#D97706'
                                : payload.status === 'excused'
                                  ? '#0284C7'
                                  : '#DC2626';
                          return (
                            <circle
                              key={`dot-${payload.date}`}
                              cx={cx}
                              cy={cy}
                              r={5}
                              fill={fill}
                              stroke="#FFFFFF"
                              strokeWidth={1.5}
                            />
                          );
                        }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                )}
              </div>

              {/* Chronological Streak Strip */}
              <div className="border-t border-slate-100 pt-3 dark:border-slate-800">
                <div className="mb-2 text-[11px] font-bold text-slate-500">
                  التسلسل اليومي ({studentStreak.points.length} يوم):
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {studentStreak.points.map((pt) => {
                    const cls = STATUS_STYLE_MAP[pt.status] || STATUS_STYLE_MAP.present;
                    return (
                      <div
                        key={pt.date}
                        title={`${pt.date} · ${pt.statusLabel}${pt.note ? ` (${pt.note})` : ''}`}
                        className={`flex items-center gap-1.5 rounded-lg border px-2 py-1 text-[11px] font-bold ${cls.chip}`}
                      >
                        <span className="font-mono tabular-nums">{pt.shortDate}</span>
                        <span>{pt.statusLabel}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>
      ) : (
        /* Multi-Circle Comparison Chart */
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-3 flex items-center justify-between">
            <div>
              <h4 className="text-sm font-extrabold text-slate-900 dark:text-slate-100">
                مقارنة المواظبة بين الحلقات
              </h4>
              <p className="text-[11px] text-slate-500">
                توزيع الحضور والتأخير والاستئذان والغياب لكل حلقة (اختر طالباً محدداً لعرض رسم السلسلة)
              </p>
            </div>
          </div>

          {circleComparisonData.length === 0 ? (
            <EmptyState
              title="لا توجد بيانات حلقات"
              description="لم تتوفر سجلات مواظبة للحلقات في النطاق الزمني المحدد."
            />
          ) : (
            <div className="h-[300px] w-full">
              {mounted && (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={circleComparisonData}
                    margin={{ top: 10, right: 10, left: 0, bottom: 5 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                    <XAxis dataKey="circleName" tick={{ fontSize: 11, fill: '#64748B' }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748B' }} />
                    <Tooltip
                      content={({ active, payload }) => {
                        if (!active || !payload || payload.length === 0) return null;
                        const pt = payload[0]?.payload as CircleAttendanceComparisonPoint;
                        return (
                          <div className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs shadow-md dark:border-slate-700 dark:bg-slate-900">
                            <div className="font-extrabold text-slate-900 dark:text-slate-100">
                              {pt.circleName}
                            </div>
                            <div className="mt-1 space-y-0.5 font-mono tabular-nums">
                              <div className="text-[#064E3B] dark:text-emerald-400">
                                نسبة المواظبة: {pt.attendanceRate}%
                              </div>
                              <div className="text-[#16A34A]">حاضر: {pt.present}</div>
                              <div className="text-[#D97706]">متأخر: {pt.late}</div>
                              <div className="text-sky-600">بعذر: {pt.excused}</div>
                              <div className="text-[#DC2626]">غائب: {pt.absent}</div>
                            </div>
                          </div>
                        );
                      }}
                    />
                    <Legend wrapperStyle={{ fontSize: '11px' }} />
                    <Bar dataKey="present" name="حاضر" stackId="att" fill="#16A34A" />
                    <Bar dataKey="late" name="متأخر" stackId="att" fill="#D97706" />
                    <Bar dataKey="excused" name="بعذر" stackId="att" fill="#0284C7" />
                    <Bar dataKey="absent" name="غائب" stackId="att" fill="#DC2626" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
