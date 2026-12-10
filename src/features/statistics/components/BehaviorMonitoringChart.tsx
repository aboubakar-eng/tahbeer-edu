/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * @module src/features/statistics/components/BehaviorMonitoringChart
 * متابعة السلوك:
 * يعرض فقط الأيام التي سُجّلت فيها خصومات أو ملاحظات سلوكية فعلية
 * (دون إدراج الأيام الفارغة أو غير المتأثرة) مع جدول تفصيلي للأحداث.
 */

import React, { useEffect, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ShieldCheck } from 'lucide-react';
import { EmptyState } from '../../../../packages/ui';
import type { BehaviorChartEventPoint } from '../types';

interface BehaviorMonitoringChartProps {
  data: {
    events: BehaviorChartEventPoint[];
    totalDeductions: number;
    totalAdditions: number;
    deductionEventsCount: number;
    affectedStudentsCount: number;
  };
  isSingleStudent: boolean;
  selectedStudentName?: string;
  selectedStudentBehaviorScore?: number;
}

export function BehaviorMonitoringChart({
  data,
  isSingleStudent,
  selectedStudentName,
  selectedStudentBehaviorScore,
}: BehaviorMonitoringChartProps) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const chartPoints = data.events.map((ev, idx) => ({
    ...ev,
    axisLabel: isSingleStudent
      ? ev.shortDate
      : `${ev.shortDate} · ${ev.studentName.split(' ')[0] || idx + 1}`,
  }));

  return (
    <div className="space-y-4">
      {/* KPI Strip */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-900">
          <div className="text-[11px] font-bold text-slate-500">حالات الخصم السلوكي</div>
          <div className="mt-1 text-xl font-black text-rose-700 font-mono tabular-nums dark:text-rose-400">
            {data.deductionEventsCount}
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-900">
          <div className="text-[11px] font-bold text-slate-500">إجمالي النقاط المخصومة</div>
          <div className="mt-1 text-xl font-black text-[#DC2626] font-mono tabular-nums">
            {data.totalDeductions > 0 ? `-${data.totalDeductions}` : '0'}
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-900">
          <div className="text-[11px] font-bold text-slate-500">الملاحظات الإيجابية</div>
          <div className="mt-1 text-xl font-black text-[#16A34A] font-mono tabular-nums">
            {data.totalAdditions > 0 ? `+${data.totalAdditions}` : '0'}
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-900">
          <div className="text-[11px] font-bold text-slate-500">
            {isSingleStudent ? 'درجة السلوك النهائية' : 'الطلاب المتأثرون'}
          </div>
          <div className="mt-1 text-xl font-black text-[#064E3B] font-mono tabular-nums dark:text-emerald-400">
            {isSingleStudent
              ? `${selectedStudentBehaviorScore ?? 100}%`
              : data.affectedStudentsCount}
          </div>
        </div>
      </div>

      {/* Chart or Clean EmptyState */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-3 flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h4 className="text-sm font-extrabold text-slate-900 dark:text-slate-100">
              {isSingleStudent
                ? `سجل أحداث السلوك للطالب: ${selectedStudentName}`
                : 'أيام الخصومات والملاحظات السلوكية المسجلة'}
            </h4>
            <p className="text-[11px] text-slate-500">
              يعرض الرسم الأيام التي طرأت فيها خصومات أو نقاط سلوكية فقط (تبدأ الدرجة من 100 نقطة)
            </p>
          </div>
          <span className="text-[11px] font-mono tabular-nums text-slate-500">
            {data.events.length} حدث مسجل
          </span>
        </div>

        {data.events.length === 0 ? (
          <EmptyState
            icon={<ShieldCheck size={24} />}
            title="لا توجد خصومات أو ملاحظات سلوكية"
            description="سجل السلوك نظيف تماماً خلال هذه الفترة وتُحتسب الدرجة الكاملة 100٪."
          />
        ) : (
          <div className="space-y-4">
            <div className="h-[260px] w-full">
              {mounted && (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartPoints} margin={{ top: 12, right: 12, left: 0, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                    <XAxis dataKey="axisLabel" tick={{ fontSize: 11, fill: '#64748B' }} />
                    <YAxis tick={{ fontSize: 11, fill: '#64748B' }} />
                    <ReferenceLine y={0} stroke="#94A3B8" />
                    <Tooltip
                      content={({ active, payload }) => {
                        if (!active || !payload || payload.length === 0) return null;
                        const pt = payload[0]?.payload as BehaviorChartEventPoint;
                        return (
                          <div className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs shadow-md dark:border-slate-700 dark:bg-slate-900">
                            <div className="font-extrabold text-slate-900 dark:text-slate-100">
                              {pt.studentName}
                            </div>
                            <div className="text-[11px] text-slate-500">
                              {pt.circleName} · <span className="font-mono">{pt.date}</span>
                            </div>
                            <div className="mt-1 font-bold text-slate-800 dark:text-slate-200">
                              {pt.title}
                            </div>
                            {pt.description && (
                              <div className="text-[11px] text-slate-500">{pt.description}</div>
                            )}
                            <div className="mt-1 flex items-center gap-2 font-mono tabular-nums">
                              <span
                                className={
                                  pt.delta < 0
                                    ? 'font-bold text-[#DC2626]'
                                    : 'font-bold text-[#16A34A]'
                                }
                              >
                                الأثر: {pt.delta > 0 ? `+${pt.delta}` : pt.delta} نقطة
                              </span>
                              <span className="text-slate-500">
                                الرصيد بعد الحدث: {pt.scoreAfter}%
                              </span>
                            </div>
                          </div>
                        );
                      }}
                    />
                    <Bar dataKey="delta" name="التغير في النقاط" radius={[4, 4, 4, 4]}>
                      {chartPoints.map((entry) => (
                        <Cell
                          key={entry.id}
                          fill={entry.delta < 0 ? '#DC2626' : '#16A34A'}
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>

            {/* Recorded Events Table */}
            <div className="overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-800">
              <table className="w-full border-collapse text-start text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-[#FAF9F6] text-[11px] font-bold text-slate-600 dark:border-slate-800 dark:bg-slate-800/60 dark:text-slate-300">
                    <th className="px-3 py-2.5 text-start">التاريخ</th>
                    <th className="px-3 py-2.5 text-start">الطالب</th>
                    <th className="px-3 py-2.5 text-start">الحلقة</th>
                    <th className="px-3 py-2.5 text-start">الملاحظة / السبب</th>
                    <th className="px-3 py-2.5 text-center">التغيير</th>
                    <th className="px-3 py-2.5 text-center">الدرجة بعد الحدث</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {data.events.map((ev) => (
                    <tr key={ev.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30">
                      <td className="px-3 py-2 font-mono tabular-nums text-slate-600 dark:text-slate-300">
                        {ev.date}
                      </td>
                      <td className="px-3 py-2 font-bold text-slate-900 dark:text-slate-100">
                        {ev.studentName}
                      </td>
                      <td className="px-3 py-2 text-slate-500">{ev.circleName}</td>
                      <td className="px-3 py-2">
                        <div className="font-bold text-slate-800 dark:text-slate-200">{ev.title}</div>
                        {ev.description && (
                          <div className="text-[11px] text-slate-500">{ev.description}</div>
                        )}
                      </td>
                      <td className="px-3 py-2 text-center font-mono tabular-nums font-bold">
                        <span
                          className={
                            ev.delta < 0
                              ? 'text-[#DC2626]'
                              : 'text-[#16A34A]'
                          }
                        >
                          {ev.delta > 0 ? `+${ev.delta}` : ev.delta}
                        </span>
                      </td>
                      <td className="px-3 py-2 text-center font-mono tabular-nums font-extrabold text-slate-900 dark:text-slate-100">
                        {ev.scoreAfter}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
