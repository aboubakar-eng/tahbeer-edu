/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * @module src/features/statistics/components/AcademicMonitoringChart
 * متابعة الأداء الأكاديمي:
 * - في وضع (عام): نصف دائرة بيانية (Semi-Donut) تعرض إجمالي الأوجه والنسبة بالمنتصف،
 *   وتُقسَّم إلى الحفظ والتراكمي والمراجعة مع إظهار عدد أوجه كل قسم عند التمرير.
 * - رسم بياني تطوري لعدد الأوجه ونسب الإنجاز عبر النطاق المختار،
 *   أو عرض مخصص لكل مسار منفرد (الحفظ / التراكمي / المراجعة).
 */

import React, { useEffect, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { BookOpen } from 'lucide-react';
import { EmptyState } from '../../../../packages/ui';
import type {
  AcademicTimeSeriesPoint,
  AcademicTrackFilter,
  SemiDonutTrackSegment,
} from '../types';

interface AcademicMonitoringChartProps {
  trackFilter: AcademicTrackFilter;
  onTrackFilterChange: (track: AcademicTrackFilter) => void;
  semiDonut: {
    segments: SemiDonutTrackSegment[];
    totalDoneFaces: number;
    totalExpectedFaces: number;
    overallCompletionPct: number;
    overallAcademicScore: number;
  };
  timeSeries: AcademicTimeSeriesPoint[];
  scopeLabel: string;
}

const TRACK_TABS: Array<{ id: AcademicTrackFilter; label: string }> = [
  { id: 'all', label: 'عام (حفظ · تراكمي · مراجعة)' },
  { id: 'mem', label: 'الحفظ الجديد' },
  { id: 'cum', label: 'التراكمي والتثبيت' },
  { id: 'rev', label: 'المراجعة القديمة' },
];

export function AcademicMonitoringChart({
  trackFilter,
  onTrackFilterChange,
  semiDonut,
  timeSeries,
  scopeLabel,
}: AcademicMonitoringChartProps) {
  const [mounted, setMounted] = useState(false);
  const [chartStyle, setChartStyle] = useState<'bar' | 'line'>('bar');

  useEffect(() => {
    setMounted(true);
  }, []);

  const hasPieFaces = semiDonut.segments.some((s) => s.facesDone > 0);
  const pieData = hasPieFaces
    ? semiDonut.segments.map((s) => ({ ...s, renderVal: Math.max(0.01, s.facesDone) }))
    : semiDonut.segments.map((s) => ({ ...s, renderVal: 1 }));

  const activeSegment =
    trackFilter === 'all'
      ? null
      : semiDonut.segments.find((s) => s.key === trackFilter) || null;

  return (
    <div className="space-y-4">
      {/* Track Filter Header */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="inline-flex flex-wrap rounded-lg border border-slate-200 bg-[#FAF9F6] p-1 dark:border-slate-700 dark:bg-slate-800">
          {TRACK_TABS.map((t) => {
            const active = trackFilter === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => onTrackFilterChange(t.id)}
                className={`whitespace-nowrap shrink-0 rounded-md px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#064E3B] text-white'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-300'
                }`}
              >
                {t.label}
              </button>
            );
          })}
        </div>

        <div className="inline-flex rounded-lg border border-slate-200 bg-[#FAF9F6] p-0.5 self-start dark:border-slate-700 dark:bg-slate-800">
          <button
            type="button"
            onClick={() => setChartStyle('bar')}
            className={`whitespace-nowrap shrink-0 rounded-md px-2.5 py-1 text-[11px] font-bold cursor-pointer ${
              chartStyle === 'bar'
                ? 'bg-white text-[#064E3B] shadow-2xs dark:bg-slate-700 dark:text-emerald-300'
                : 'text-slate-500'
            }`}
          >
            أعمدة
          </button>
          <button
            type="button"
            onClick={() => setChartStyle('line')}
            className={`whitespace-nowrap shrink-0 rounded-md px-2.5 py-1 text-[11px] font-bold cursor-pointer ${
              chartStyle === 'line'
                ? 'bg-white text-[#064E3B] shadow-2xs dark:bg-slate-700 dark:text-emerald-300'
                : 'text-slate-500'
            }`}
          >
            منحنى
          </button>
        </div>
      </div>

      {/* General Mode: Semi-Donut + Breakdown */}
      {trackFilter === 'all' ? (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          {/* Semi-Circle Donut Card */}
          <div className="lg:col-span-5 rounded-xl border border-slate-200 bg-white p-4 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-extrabold text-slate-900 dark:text-slate-100">
                توزيع الإنجاز الأكاديمي العام
              </h4>
              <span className="text-[11px] text-slate-500">{scopeLabel}</span>
            </div>

            <div className="relative mt-2 flex flex-col items-center">
              <div className="h-[210px] w-full max-w-[340px]">
                {mounted ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={pieData}
                        dataKey="renderVal"
                        nameKey="name"
                        cx="50%"
                        cy="86%"
                        startAngle={180}
                        endAngle={0}
                        innerRadius="64%"
                        outerRadius="94%"
                        paddingAngle={2}
                        stroke="none"
                      >
                        {pieData.map((entry) => (
                          <Cell
                            key={entry.key}
                            fill={hasPieFaces ? entry.fill : '#E2E8F0'}
                          />
                        ))}
                      </Pie>
                      <Tooltip
                        content={({ active, payload }) => {
                          if (!active || !payload || payload.length === 0) return null;
                          const item = payload[0]?.payload as SemiDonutTrackSegment | undefined;
                          if (!item) return null;
                          return (
                            <div className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs shadow-md dark:border-slate-700 dark:bg-slate-900">
                              <div className="font-extrabold text-slate-900 dark:text-slate-100">
                                {item.name}
                              </div>
                              <div className="mt-1 font-mono tabular-nums text-slate-700 dark:text-slate-300">
                                المنجز: <strong>{item.facesDone}</strong> من {item.facesExpected} وجه
                              </div>
                              <div className="font-mono tabular-nums text-[#064E3B] dark:text-emerald-400">
                                نسبة الإنجاز: {item.completionPct}% · الأخطاء: {item.mistakes}
                              </div>
                            </div>
                          );
                        }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="flex h-full items-center justify-center rounded-lg bg-[#FAF9F6] text-xs text-slate-500 dark:bg-slate-800">
                    جارٍ تهيئة الرسم البياني...
                  </div>
                )}
              </div>

              {/* Center readout inside the Semi-Circle */}
              <div className="pointer-events-none -mt-20 text-center">
                <div className="text-2xl font-black text-[#064E3B] font-mono tabular-nums dark:text-emerald-400">
                  {semiDonut.overallCompletionPct}%
                </div>
                <div className="mt-0.5 text-xs font-extrabold text-slate-900 font-mono tabular-nums dark:text-slate-100">
                  {semiDonut.totalDoneFaces} / {semiDonut.totalExpectedFaces} وجه
                </div>
                <div className="text-[11px] font-medium text-slate-500">
                  الدرجة الأكاديمية: <span className="font-mono tabular-nums font-bold">{semiDonut.overallAcademicScore}%</span>
                </div>
              </div>
            </div>

            {/* 3 Track Breakdown Cards */}
            <div className="mt-5 grid grid-cols-3 gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
              {semiDonut.segments.map((seg) => (
                <div
                  key={seg.key}
                  className="rounded-lg border border-slate-200/80 bg-[#FAF9F6] p-2.5 text-center dark:border-slate-700 dark:bg-slate-800/50"
                >
                  <div className="text-[11px] font-bold text-slate-600 dark:text-slate-300">
                    {seg.key === 'mem' ? 'الحفظ' : seg.key === 'cum' ? 'التراكمي' : 'المراجعة'}
                  </div>
                  <div className="mt-1 text-sm font-black text-slate-900 font-mono tabular-nums dark:text-slate-100">
                    {seg.facesDone} <span className="text-[10px] font-normal text-slate-500">وجه</span>
                  </div>
                  <div className="text-[10px] text-slate-500 font-mono tabular-nums">
                    من {seg.facesExpected} ({seg.completionPct}%)
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Time Series Faces & Completion Chart */}
          <div className="lg:col-span-7 rounded-xl border border-slate-200 bg-white p-4 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
            <div className="mb-3 flex items-center justify-between">
              <h4 className="text-sm font-extrabold text-slate-900 dark:text-slate-100">
                تطور الأوجه المنجزة عبر الفترة
              </h4>
              <span className="text-[11px] font-mono tabular-nums text-slate-500">
                الوحدة: وجه قرآني
              </span>
            </div>

            {timeSeries.length === 0 ? (
              <EmptyState
                icon={<BookOpen size={24} />}
                title="لا توجد بيانات مسجلة"
                description="لم يتم تسجيل أي جلسات تسميع أو مقررات ضمن النطاق الزمني المحدد."
              />
            ) : (
              <div className="h-[300px] w-full">
                {mounted && (
                  <ResponsiveContainer width="100%" height="100%">
                    {chartStyle === 'bar' ? (
                      <BarChart data={timeSeries} margin={{ top: 10, right: 10, left: 0, bottom: 5 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                        <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#64748B' }} />
                        <YAxis tick={{ fontSize: 11, fill: '#64748B' }} />
                        <Tooltip
                          content={({ active, payload, label }) => {
                            if (!active || !payload || payload.length === 0) return null;
                            const pt = payload[0]?.payload as AcademicTimeSeriesPoint;
                            return (
                              <div className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs shadow-md dark:border-slate-700 dark:bg-slate-900">
                                <div className="font-extrabold text-slate-900 dark:text-slate-100">{label}</div>
                                {pt.subLabel && <div className="text-[10px] text-slate-400">{pt.subLabel}</div>}
                                <div className="mt-1 space-y-0.5 font-mono tabular-nums">
                                  <div className="text-[#064E3B] dark:text-emerald-400">الحفظ: {pt.memDone} / {pt.memExpected} ({pt.memPct}%)</div>
                                  <div className="text-[#92400E] dark:text-amber-300">التراكمي: {pt.cumDone} / {pt.cumExpected} ({pt.cumPct}%)</div>
                                  <div className="text-[#0F172A] dark:text-slate-200">المراجعة: {pt.revDone} / {pt.revExpected} ({pt.revPct}%)</div>
                                  <div className="border-t border-slate-100 pt-1 font-bold">الإجمالي: {pt.totalDone} / {pt.totalExpected} ({pt.completionPct}%)</div>
                                </div>
                              </div>
                            );
                          }}
                        />
                        <Legend wrapperStyle={{ fontSize: '11px' }} />
                        <Bar dataKey="memDone" name="الحفظ" fill="#064E3B" radius={[4, 4, 0, 0]} />
                        <Bar dataKey="cumDone" name="التراكمي" fill="#C5A46D" radius={[4, 4, 0, 0]} />
                        <Bar dataKey="revDone" name="المراجعة" fill="#0F172A" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    ) : (
                      <LineChart data={timeSeries} margin={{ top: 10, right: 10, left: 0, bottom: 5 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                        <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#64748B' }} />
                        <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#64748B' }} unit="%" />
                        <Tooltip />
                        <Legend wrapperStyle={{ fontSize: '11px' }} />
                        <Line type="monotone" dataKey="memPct" name="الحفظ %" stroke="#064E3B" strokeWidth={2.5} dot={{ r: 4 }} />
                        <Line type="monotone" dataKey="cumPct" name="التراكمي %" stroke="#C5A46D" strokeWidth={2.5} dot={{ r: 4 }} />
                        <Line type="monotone" dataKey="revPct" name="المراجعة %" stroke="#0F172A" strokeWidth={2.5} dot={{ r: 4 }} />
                      </LineChart>
                    )}
                  </ResponsiveContainer>
                )}
              </div>
            )}
          </div>
        </div>
      ) : (
        /* Single Track Focused View */
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
          {activeSegment && (
            <div className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-lg border border-slate-200 bg-[#FAF9F6] p-3 dark:border-slate-700 dark:bg-slate-800/50">
                <div className="text-[11px] font-bold text-slate-500">الأوجه المنجزة</div>
                <div className="mt-1 text-lg font-black text-[#064E3B] font-mono tabular-nums dark:text-emerald-400">
                  {activeSegment.facesDone}
                </div>
              </div>
              <div className="rounded-lg border border-slate-200 bg-[#FAF9F6] p-3 dark:border-slate-700 dark:bg-slate-800/50">
                <div className="text-[11px] font-bold text-slate-500">الأوجه المطلوبة</div>
                <div className="mt-1 text-lg font-black text-slate-900 font-mono tabular-nums dark:text-slate-100">
                  {activeSegment.facesExpected}
                </div>
              </div>
              <div className="rounded-lg border border-slate-200 bg-[#FAF9F6] p-3 dark:border-slate-700 dark:bg-slate-800/50">
                <div className="text-[11px] font-bold text-slate-500">نسبة الإنجاز</div>
                <div className="mt-1 text-lg font-black text-slate-900 font-mono tabular-nums dark:text-slate-100">
                  {activeSegment.completionPct}%
                </div>
              </div>
              <div className="rounded-lg border border-slate-200 bg-[#FAF9F6] p-3 dark:border-slate-700 dark:bg-slate-800/50">
                <div className="text-[11px] font-bold text-slate-500">مجموع الأخطاء</div>
                <div className="mt-1 text-lg font-black text-rose-700 font-mono tabular-nums dark:text-rose-400">
                  {activeSegment.mistakes}
                </div>
              </div>
            </div>
          )}

          {timeSeries.length === 0 ? (
            <EmptyState
              title="لا توجد بيانات لهذا المسار"
              description="لم تُسجّل بيانات تسميع لهذا المسار في الفترة المختارة."
            />
          ) : (
            <div className="h-[290px] w-full">
              {mounted && (
                <ResponsiveContainer width="100%" height="100%">
                  {chartStyle === 'bar' ? (
                    <BarChart data={timeSeries} margin={{ top: 10, right: 10, left: 0, bottom: 5 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                      <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#64748B' }} />
                      <YAxis tick={{ fontSize: 11, fill: '#64748B' }} />
                      <Tooltip />
                      <Legend wrapperStyle={{ fontSize: '11px' }} />
                      <Bar
                        dataKey={trackFilter === 'mem' ? 'memDone' : trackFilter === 'cum' ? 'cumDone' : 'revDone'}
                        name="المنجز (وجه)"
                        fill={activeSegment?.fill || '#064E3B'}
                        radius={[4, 4, 0, 0]}
                      />
                      <Bar
                        dataKey={trackFilter === 'mem' ? 'memExpected' : trackFilter === 'cum' ? 'cumExpected' : 'revExpected'}
                        name="المطلوب (وجه)"
                        fill="#CBD5E1"
                        radius={[4, 4, 0, 0]}
                      />
                    </BarChart>
                  ) : (
                    <LineChart data={timeSeries} margin={{ top: 10, right: 10, left: 0, bottom: 5 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                      <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#64748B' }} />
                      <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#64748B' }} unit="%" />
                      <Tooltip />
                      <Legend wrapperStyle={{ fontSize: '11px' }} />
                      <Line
                        type="monotone"
                        dataKey={trackFilter === 'mem' ? 'memPct' : trackFilter === 'cum' ? 'cumPct' : 'revPct'}
                        name="نسبة الإنجاز %"
                        stroke={activeSegment?.fill || '#064E3B'}
                        strokeWidth={2.5}
                        dot={{ r: 4 }}
                      />
                    </LineChart>
                  )}
                </ResponsiveContainer>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
