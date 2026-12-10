/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * @module src/features/statistics/components/RankingsSection
 * صفحة الترتيب الموحدة: التبديل بين ترتيب الطلاب وترتيب الحلقات عبر المعايير السبعة
 * (الأداء العام، الأكاديمي العام، الحفظ، التراكمي، المراجعة، السلوك، المواظبة).
 */

import React, { useMemo, useState } from 'react';
import {
  Award,
  ChevronDown,
  ChevronUp,
  LayoutGrid,
  Search,
  Table as TableIcon,
  Users,
} from 'lucide-react';
import { EmptyState } from '../../../../packages/ui';
import type { Student } from '../../../types';
import { getCriterionLabel, RANKING_CRITERIA_OPTIONS } from '../services/statisticsAdapter';
import type {
  CohortCalculationMode,
  RankedCircleRow,
  RankedStudentRow,
  RankingsEntityMode,
  UnifiedRankingCriterion,
} from '../types';

interface RankingsSectionProps {
  entityMode: RankingsEntityMode;
  onEntityModeChange: (mode: RankingsEntityMode) => void;
  criterion: UnifiedRankingCriterion;
  onCriterionChange: (criterion: UnifiedRankingCriterion) => void;
  circleCalcMode: CohortCalculationMode;
  onCircleCalcModeChange: (mode: CohortCalculationMode) => void;
  studentRows: RankedStudentRow[];
  circleRows: RankedCircleRow[];
  onStudentClick: (student: Student) => void;
  scopeLabel: string;
}

function formatScoreDisplay(val: number): string {
  if (val < 0) return '—';
  return `${val}%`;
}

function getScoreBadgeClasses(val: number): string {
  if (val < 0) return 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400';
  if (val >= 90) return 'bg-emerald-50 text-[#064E3B] border border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800';
  if (val >= 75) return 'bg-amber-50 text-amber-800 border border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800';
  return 'bg-rose-50 text-rose-700 border border-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800';
}

function getRankBadgeClasses(rank: number): string {
  if (rank === 1) return 'bg-[#FEF3C7] text-[#92400E] border border-[#FDE68A]';
  if (rank === 2) return 'bg-slate-100 text-slate-700 border border-slate-300 dark:bg-slate-800 dark:text-slate-200 dark:border-slate-600';
  if (rank === 3) return 'bg-[#FFEDD5] text-[#9A3412] border border-[#FED7AA]';
  return 'bg-[#FAF9F6] text-slate-600 border border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700';
}

export function RankingsSection({
  entityMode,
  onEntityModeChange,
  criterion,
  onCriterionChange,
  circleCalcMode,
  onCircleCalcModeChange,
  studentRows,
  circleRows,
  onStudentClick,
  scopeLabel,
}: RankingsSectionProps) {
  const [viewMode, setViewMode] = useState<'table' | 'cards'>('table');
  const [searchQuery, setSearchQuery] = useState('');
  const [filterCircleId, setFilterCircleId] = useState<string>('all');
  const [expandedIds, setExpandedIds] = useState<Set<string>>(() => new Set());

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const filteredStudents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return studentRows.filter((row) => {
      if (filterCircleId !== 'all' && row.student.circleId !== filterCircleId) return false;
      if (q && !(row.student.fullName || '').toLowerCase().includes(q) && !row.circleName.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [studentRows, filterCircleId, searchQuery]);

  const filteredCircles = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return circleRows;
    return circleRows.filter(
      (row) =>
        row.circle.name.toLowerCase().includes(q) ||
        row.teacherName.toLowerCase().includes(q),
    );
  }, [circleRows, searchQuery]);

  const criterionLabel = getCriterionLabel(criterion);

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div className="flex flex-wrap items-center gap-2.5">
            {/* Switch Students <-> Circles */}
            <div className="inline-flex rounded-lg border border-slate-200 bg-[#FAF9F6] p-1 dark:border-slate-700 dark:bg-slate-800">
              <button
                type="button"
                onClick={() => onEntityModeChange('students')}
                className={`inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-md px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
                  entityMode === 'students'
                    ? 'bg-[#064E3B] text-white'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-300'
                }`}
              >
                <Award size={14} />
                <span>ترتيب الطلاب</span>
              </button>
              <button
                type="button"
                onClick={() => onEntityModeChange('circles')}
                className={`inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-md px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
                  entityMode === 'circles'
                    ? 'bg-[#064E3B] text-white'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-300'
                }`}
              >
                <Users size={14} />
                <span>ترتيب الحلقات</span>
              </button>
            </div>

            {/* Unified 7-Criteria Selector */}
            <select
              aria-label="معيار الترتيب"
              value={criterion}
              onChange={(e) => onCriterionChange(e.target.value as UnifiedRankingCriterion)}
              className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs font-bold text-slate-800 outline-none focus:border-[#064E3B] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            >
              {RANKING_CRITERIA_OPTIONS.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  الترتيب حسب: {opt.label}
                </option>
              ))}
            </select>

            {entityMode === 'circles' && (
              <div className="inline-flex rounded-lg border border-slate-200 bg-[#FAF9F6] p-0.5 dark:border-slate-700 dark:bg-slate-800">
                <button
                  type="button"
                  onClick={() => onCircleCalcModeChange('all_students')}
                  className={`whitespace-nowrap shrink-0 rounded-md px-2.5 py-1.5 text-[11px] font-bold cursor-pointer ${
                    circleCalcMode === 'all_students'
                      ? 'bg-[#0F172A] text-white'
                      : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  لكل الحلقة
                </button>
                <button
                  type="button"
                  onClick={() => onCircleCalcModeChange('attendees_only')}
                  className={`whitespace-nowrap shrink-0 rounded-md px-2.5 py-1.5 text-[11px] font-bold cursor-pointer ${
                    circleCalcMode === 'attendees_only'
                      ? 'bg-[#0F172A] text-white'
                      : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  للحضور فقط
                </button>
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Search input */}
            <div className="relative">
              <Search
                size={14}
                className="pointer-events-none absolute top-1/2 start-3 -translate-y-1/2 text-slate-400"
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={entityMode === 'students' ? 'بحث باسم الطالب...' : 'بحث باسم الحلقة أو المعلم...'}
                className="h-9 w-48 rounded-lg border border-slate-200 bg-[#FAF9F6] ps-8 pe-3 text-xs font-medium text-slate-800 outline-none focus:border-[#064E3B] focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>

            {entityMode === 'students' && (
              <select
                aria-label="تصفية حسب الحلقة"
                value={filterCircleId}
                onChange={(e) => setFilterCircleId(e.target.value)}
                className="h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-bold text-slate-700 outline-none focus:border-[#064E3B] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                <option value="all">كل الحلقات</option>
                {circleRows.map((c) => (
                  <option key={c.circle.id} value={c.circle.id}>
                    {c.circle.name}
                  </option>
                ))}
              </select>
            )}

            <div className="inline-flex rounded-lg border border-slate-200 bg-[#FAF9F6] p-0.5 dark:border-slate-700 dark:bg-slate-800">
              <button
                type="button"
                aria-label="عرض جدولي"
                onClick={() => setViewMode('table')}
                className={`rounded-md p-1.5 cursor-pointer ${
                  viewMode === 'table'
                    ? 'bg-white text-[#064E3B] shadow-2xs dark:bg-slate-700 dark:text-emerald-300'
                    : 'text-slate-500'
                }`}
              >
                <TableIcon size={15} />
              </button>
              <button
                type="button"
                aria-label="عرض بطاقات"
                onClick={() => setViewMode('cards')}
                className={`rounded-md p-1.5 cursor-pointer ${
                  viewMode === 'cards'
                    ? 'bg-white text-[#064E3B] shadow-2xs dark:bg-slate-700 dark:text-emerald-300'
                    : 'text-slate-500'
                }`}
              >
                <LayoutGrid size={15} />
              </button>
            </div>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2.5 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
          <span>
            المعيار النشط: <strong className="text-slate-800 dark:text-slate-200">{criterionLabel}</strong>
            {' · '}
            <span>{scopeLabel}</span>
          </span>
          <span className="font-mono tabular-nums">
            {entityMode === 'students' ? `${filteredStudents.length} طالب` : `${filteredCircles.length} حلقة`}
          </span>
        </div>
      </div>

      {/* Students Rankings */}
      {entityMode === 'students' && (
        <>
          {filteredStudents.length === 0 ? (
            <div className="rounded-xl border border-slate-200 bg-white p-8 dark:border-slate-800 dark:bg-slate-900">
              <EmptyState
                title="لا توجد نتائج مطابقة"
                description="لم يتم العثور على طلاب ضمن معايير البحث أو النطاق الزمني المحدد."
              />
            </div>
          ) : viewMode === 'table' ? (
            <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xs dark:border-slate-800 dark:bg-slate-900">
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-start text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 bg-[#FAF9F6] text-[11px] font-bold text-slate-600 dark:border-slate-800 dark:bg-slate-800/60 dark:text-slate-300">
                      <th className="px-3 py-3 text-start">المركز</th>
                      <th className="px-3 py-3 text-start">الطالب</th>
                      <th className="px-3 py-3 text-start">الحلقة</th>
                      <th className="px-3 py-3 text-center">العام</th>
                      <th className="px-3 py-3 text-center">الأكاديمي</th>
                      <th className="px-3 py-3 text-center">الحفظ</th>
                      <th className="px-3 py-3 text-center">التراكمي</th>
                      <th className="px-3 py-3 text-center">المراجعة</th>
                      <th className="px-3 py-3 text-center">السلوك</th>
                      <th className="px-3 py-3 text-center">المواظبة</th>
                      <th className="px-3 py-3 text-center">التفاصيل</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {filteredStudents.map((row) => {
                      const isExpanded = expandedIds.has(row.student.id);
                      const ev = row.evaluation;
                      return (
                        <React.Fragment key={row.student.id}>
                          <tr className="hover:bg-slate-50/70 transition-colors dark:hover:bg-slate-800/40">
                            <td className="px-3 py-2.5">
                              <span
                                className={`inline-flex h-7 w-7 items-center justify-center rounded-lg text-xs font-extrabold font-mono tabular-nums ${getRankBadgeClasses(
                                  row.activeRank,
                                )}`}
                              >
                                {row.activeRank}
                              </span>
                            </td>
                            <td className="px-3 py-2.5">
                              <button
                                type="button"
                                onClick={() => onStudentClick(row.student)}
                                className="font-bold text-slate-900 hover:text-[#064E3B] hover:underline text-start cursor-pointer dark:text-slate-100 dark:hover:text-emerald-400"
                              >
                                {row.student.fullName}
                              </button>
                            </td>
                            <td className="px-3 py-2.5 text-slate-600 dark:text-slate-400">
                              {row.circleName}
                            </td>
                            <td className="px-2.5 py-2.5 text-center font-mono tabular-nums">
                              <span className={`inline-block rounded-md px-2 py-0.5 text-[11px] font-bold ${getScoreBadgeClasses(row.scoresByCriterion.overall)}`}>
                                {formatScoreDisplay(row.scoresByCriterion.overall)}
                              </span>
                            </td>
                            <td className="px-2.5 py-2.5 text-center font-mono tabular-nums font-semibold text-slate-700 dark:text-slate-300">
                              {formatScoreDisplay(row.scoresByCriterion.academic)}
                            </td>
                            <td className="px-2.5 py-2.5 text-center font-mono tabular-nums font-semibold text-slate-700 dark:text-slate-300">
                              {formatScoreDisplay(row.scoresByCriterion.mem)}
                            </td>
                            <td className="px-2.5 py-2.5 text-center font-mono tabular-nums font-semibold text-slate-700 dark:text-slate-300">
                              {formatScoreDisplay(row.scoresByCriterion.cum)}
                            </td>
                            <td className="px-2.5 py-2.5 text-center font-mono tabular-nums font-semibold text-slate-700 dark:text-slate-300">
                              {formatScoreDisplay(row.scoresByCriterion.rev)}
                            </td>
                            <td className="px-2.5 py-2.5 text-center font-mono tabular-nums font-semibold text-slate-700 dark:text-slate-300">
                              {formatScoreDisplay(row.scoresByCriterion.behavior)}
                            </td>
                            <td className="px-2.5 py-2.5 text-center font-mono tabular-nums font-semibold text-slate-700 dark:text-slate-300">
                              {formatScoreDisplay(row.scoresByCriterion.attendance)}
                            </td>
                            <td className="px-3 py-2.5 text-center">
                              <button
                                type="button"
                                aria-label="عرض تفاصيل الطالب"
                                onClick={() => toggleExpand(row.student.id)}
                                className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 text-slate-500 hover:border-[#064E3B] hover:text-[#064E3B] cursor-pointer dark:border-slate-700"
                              >
                                {isExpanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                              </button>
                            </td>
                          </tr>
                          {isExpanded && (
                            <tr className="bg-[#FAF9F6] dark:bg-slate-800/30">
                              <td colSpan={11} className="px-4 py-3">
                                <div className="grid grid-cols-1 gap-3 sm:grid-cols-4 text-xs">
                                  <div className="rounded-lg border border-slate-200 bg-white p-2.5 dark:border-slate-700 dark:bg-slate-900">
                                    <div className="text-[11px] font-bold text-slate-500">الحفظ الجديد</div>
                                    <div className="mt-1 font-mono tabular-nums font-bold text-slate-900 dark:text-slate-100">
                                      {ev.totalMemAmount} / {ev.totalMemTarget} وجه
                                    </div>
                                    <div className="mt-0.5 text-[11px] text-slate-500 font-mono tabular-nums">
                                      أخطاء: {ev.memMistakes} · الترتيب: #{row.ranksByCriterion.mem}
                                    </div>
                                  </div>
                                  <div className="rounded-lg border border-slate-200 bg-white p-2.5 dark:border-slate-700 dark:bg-slate-900">
                                    <div className="text-[11px] font-bold text-slate-500">التراكمي والتثبيت</div>
                                    <div className="mt-1 font-mono tabular-nums font-bold text-slate-900 dark:text-slate-100">
                                      {ev.totalCumAmount} / {ev.totalCumTarget} وجه
                                    </div>
                                    <div className="mt-0.5 text-[11px] text-slate-500 font-mono tabular-nums">
                                      أخطاء: {ev.cumMistakes} · الترتيب: #{row.ranksByCriterion.cum}
                                    </div>
                                  </div>
                                  <div className="rounded-lg border border-slate-200 bg-white p-2.5 dark:border-slate-700 dark:bg-slate-900">
                                    <div className="text-[11px] font-bold text-slate-500">المراجعة القديمة</div>
                                    <div className="mt-1 font-mono tabular-nums font-bold text-slate-900 dark:text-slate-100">
                                      {ev.totalRevAmount} / {ev.totalRevTarget} وجه
                                    </div>
                                    <div className="mt-0.5 text-[11px] text-slate-500 font-mono tabular-nums">
                                      أخطاء: {ev.revMistakes} · الترتيب: #{row.ranksByCriterion.rev}
                                    </div>
                                  </div>
                                  <div className="rounded-lg border border-slate-200 bg-white p-2.5 dark:border-slate-700 dark:bg-slate-900">
                                    <div className="text-[11px] font-bold text-slate-500">المواظبة والسلوك</div>
                                    <div className="mt-1 font-mono tabular-nums font-bold text-slate-900 dark:text-slate-100">
                                      ح:{ev.purePresentCount} · ت:{ev.lateCount} · ع:{ev.excusedCount} · غ:{ev.absentCount}
                                    </div>
                                    <div className="mt-0.5 text-[11px] text-slate-500 font-mono tabular-nums">
                                      أحداث السلوك: {ev.behaviorEvents.length} · صافي النقاط: {ev.netBehaviorPoints}
                                    </div>
                                  </div>
                                </div>
                              </td>
                            </tr>
                          )}
                        </React.Fragment>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
              {filteredStudents.map((row) => (
                <div
                  key={row.student.id}
                  onClick={() => onStudentClick(row.student)}
                  className="cursor-pointer rounded-xl border border-slate-200 bg-white p-4 shadow-2xs hover:border-[#064E3B] transition-colors dark:border-slate-800 dark:bg-slate-900"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <span
                        className={`inline-flex h-8 w-8 items-center justify-center rounded-lg text-xs font-extrabold font-mono tabular-nums ${getRankBadgeClasses(
                          row.activeRank,
                        )}`}
                      >
                        {row.activeRank}
                      </span>
                      <div>
                        <h4 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                          {row.student.fullName}
                        </h4>
                        <p className="text-[11px] text-slate-500">{row.circleName}</p>
                      </div>
                    </div>
                    <span
                      className={`rounded-lg px-2.5 py-1 text-xs font-extrabold font-mono tabular-nums ${getScoreBadgeClasses(
                        row.activeScore,
                      )}`}
                    >
                      {formatScoreDisplay(row.activeScore)}
                    </span>
                  </div>

                  <div className="mt-3 grid grid-cols-4 gap-1.5 border-t border-slate-100 pt-2.5 text-center text-[11px] dark:border-slate-800">
                    <div>
                      <div className="text-slate-400">الحفظ</div>
                      <div className="font-mono tabular-nums font-bold text-slate-800 dark:text-slate-200">
                        {formatScoreDisplay(row.scoresByCriterion.mem)}
                      </div>
                    </div>
                    <div>
                      <div className="text-slate-400">التراكمي</div>
                      <div className="font-mono tabular-nums font-bold text-slate-800 dark:text-slate-200">
                        {formatScoreDisplay(row.scoresByCriterion.cum)}
                      </div>
                    </div>
                    <div>
                      <div className="text-slate-400">المراجعة</div>
                      <div className="font-mono tabular-nums font-bold text-slate-800 dark:text-slate-200">
                        {formatScoreDisplay(row.scoresByCriterion.rev)}
                      </div>
                    </div>
                    <div>
                      <div className="text-slate-400">المواظبة</div>
                      <div className="font-mono tabular-nums font-bold text-slate-800 dark:text-slate-200">
                        {formatScoreDisplay(row.scoresByCriterion.attendance)}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {/* Circles Rankings */}
      {entityMode === 'circles' && (
        <>
          {filteredCircles.length === 0 ? (
            <div className="rounded-xl border border-slate-200 bg-white p-8 dark:border-slate-800 dark:bg-slate-900">
              <EmptyState
                title="لا توجد حلقات مطابقة"
                description="لم يتم العثور على حلقات ضمن الفلاتر الحالية."
              />
            </div>
          ) : viewMode === 'table' ? (
            <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xs dark:border-slate-800 dark:bg-slate-900">
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-start text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 bg-[#FAF9F6] text-[11px] font-bold text-slate-600 dark:border-slate-800 dark:bg-slate-800/60 dark:text-slate-300">
                      <th className="px-3 py-3 text-start">المركز</th>
                      <th className="px-3 py-3 text-start">الحلقة</th>
                      <th className="px-3 py-3 text-start">المعلم</th>
                      <th className="px-3 py-3 text-center">الطلاب</th>
                      <th className="px-3 py-3 text-center">العام</th>
                      <th className="px-3 py-3 text-center">الأكاديمي</th>
                      <th className="px-3 py-3 text-center">الحفظ</th>
                      <th className="px-3 py-3 text-center">التراكمي</th>
                      <th className="px-3 py-3 text-center">المراجعة</th>
                      <th className="px-3 py-3 text-center">السلوك</th>
                      <th className="px-3 py-3 text-center">المواظبة</th>
                      <th className="px-3 py-3 text-center">الطلاب</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {filteredCircles.map((row) => {
                      const isExpanded = expandedIds.has(row.circle.id);
                      const scores =
                        circleCalcMode === 'attendees_only'
                          ? row.evaluation.attendeesOnly
                          : row.evaluation.allStudents;
                      return (
                        <React.Fragment key={row.circle.id}>
                          <tr className="hover:bg-slate-50/70 transition-colors dark:hover:bg-slate-800/40">
                            <td className="px-3 py-2.5">
                              <div className="flex items-center gap-1.5">
                                <span
                                  className={`inline-flex h-7 w-7 items-center justify-center rounded-lg text-xs font-extrabold font-mono tabular-nums ${getRankBadgeClasses(
                                    row.activeRank,
                                  )}`}
                                >
                                  {row.activeRank}
                                </span>
                                {row.isTied && (
                                  <span className="text-[10px] font-bold text-slate-500">مكرر</span>
                                )}
                              </div>
                            </td>
                            <td className="px-3 py-2.5 font-bold text-slate-900 dark:text-slate-100">
                              {row.circle.name}
                            </td>
                            <td className="px-3 py-2.5 text-slate-600 dark:text-slate-400">
                              {row.teacherName}
                            </td>
                            <td className="px-3 py-2.5 text-center font-mono tabular-nums text-slate-700 dark:text-slate-300">
                              {row.evaluation.attendeesCount}/{row.evaluation.totalStudentsCount}
                            </td>
                            <td className="px-2.5 py-2.5 text-center font-mono tabular-nums">
                              <span className={`inline-block rounded-md px-2 py-0.5 text-[11px] font-bold ${getScoreBadgeClasses(scores.overall)}`}>
                                {scores.overall}%
                              </span>
                            </td>
                            <td className="px-2.5 py-2.5 text-center font-mono tabular-nums font-semibold">{scores.academic}%</td>
                            <td className="px-2.5 py-2.5 text-center font-mono tabular-nums font-semibold">{scores.mem}%</td>
                            <td className="px-2.5 py-2.5 text-center font-mono tabular-nums font-semibold">{scores.cum}%</td>
                            <td className="px-2.5 py-2.5 text-center font-mono tabular-nums font-semibold">{scores.rev}%</td>
                            <td className="px-2.5 py-2.5 text-center font-mono tabular-nums font-semibold">{scores.behavior}%</td>
                            <td className="px-2.5 py-2.5 text-center font-mono tabular-nums font-semibold">{scores.attendance}%</td>
                            <td className="px-3 py-2.5 text-center">
                              <button
                                type="button"
                                aria-label="عرض طلاب الحلقة"
                                onClick={() => toggleExpand(row.circle.id)}
                                className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 text-slate-500 hover:border-[#064E3B] hover:text-[#064E3B] cursor-pointer dark:border-slate-700"
                              >
                                {isExpanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                              </button>
                            </td>
                          </tr>
                          {isExpanded && (
                            <tr className="bg-[#FAF9F6] dark:bg-slate-800/30">
                              <td colSpan={12} className="px-4 py-3">
                                <div className="mb-2 flex items-center justify-between text-[11px] font-bold text-slate-600 dark:text-slate-300">
                                  <span>ترتيب طلاب {row.circle.name} حسب {criterionLabel}</span>
                                  <span className="font-mono tabular-nums">
                                    لكل الحلقة: {row.allStudentsScore}% · للحضور فقط: {row.attendeesOnlyScore}%
                                  </span>
                                </div>
                                {row.studentsInCircle.length === 0 ? (
                                  <p className="py-2 text-center text-xs text-slate-400">لا يوجد طلاب في هذه الحلقة.</p>
                                ) : (
                                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                                    {row.studentsInCircle.map((stRow, idx) => (
                                      <button
                                        key={stRow.student.id}
                                        type="button"
                                        onClick={() => onStudentClick(stRow.student)}
                                        className="flex items-center justify-between rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs hover:border-[#064E3B] cursor-pointer dark:border-slate-700 dark:bg-slate-900"
                                      >
                                        <span className="font-bold text-slate-800 dark:text-slate-100">
                                          <span className="me-1.5 font-mono text-slate-400">{idx + 1}.</span>
                                          {stRow.student.fullName}
                                        </span>
                                        <span className="font-mono tabular-nums font-extrabold text-[#064E3B] dark:text-emerald-400">
                                          {formatScoreDisplay(stRow.activeScore)}
                                        </span>
                                      </button>
                                    ))}
                                  </div>
                                )}
                              </td>
                            </tr>
                          )}
                        </React.Fragment>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
              {filteredCircles.map((row) => {
                const isExpanded = expandedIds.has(row.circle.id);
                return (
                  <div
                    key={row.circle.id}
                    className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs dark:border-slate-800 dark:bg-slate-900"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <span
                          className={`inline-flex h-9 w-9 items-center justify-center rounded-lg text-sm font-extrabold font-mono tabular-nums ${getRankBadgeClasses(
                            row.activeRank,
                          )}`}
                        >
                          {row.activeRank}
                        </span>
                        <div>
                          <div className="flex items-center gap-1.5">
                            <h4 className="text-sm font-extrabold text-slate-900 dark:text-slate-100">
                              {row.circle.name}
                            </h4>
                            {row.isTied && (
                              <span className="text-[10px] font-bold text-slate-500">مكرر</span>
                            )}
                          </div>
                          <p className="text-[11px] text-slate-500">المعلم: {row.teacherName}</p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 text-center font-mono tabular-nums">
                        <div className="rounded-lg border border-slate-200 bg-[#FAF9F6] px-2.5 py-1 dark:border-slate-700 dark:bg-slate-800">
                          <div className="text-sm font-extrabold text-[#0F172A] dark:text-slate-100">
                            {row.allStudentsScore}%
                          </div>
                          <div className="text-[10px] text-slate-500">لكل الحلقة</div>
                        </div>
                        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 dark:border-emerald-800 dark:bg-emerald-950/30">
                          <div className="text-sm font-extrabold text-[#064E3B] dark:text-emerald-300">
                            {row.attendeesOnlyScore}%
                          </div>
                          <div className="text-[10px] text-[#064E3B] dark:text-emerald-400">للحضور فقط</div>
                        </div>
                      </div>
                    </div>

                    <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-2.5 text-xs dark:border-slate-800">
                      <span className="text-slate-500 font-mono tabular-nums">
                        الطلاب: {row.evaluation.attendeesCount} منجز من {row.evaluation.totalStudentsCount}
                      </span>
                      <button
                        type="button"
                        onClick={() => toggleExpand(row.circle.id)}
                        className="inline-flex items-center gap-1 text-xs font-bold text-[#064E3B] hover:underline cursor-pointer dark:text-emerald-400"
                      >
                        <span>{isExpanded ? 'إخفاء الطلاب' : 'عرض ترتيب الطلاب'}</span>
                        {isExpanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                      </button>
                    </div>

                    {isExpanded && (
                      <div className="mt-3 space-y-1.5 border-t border-slate-100 pt-2.5 dark:border-slate-800">
                        {row.studentsInCircle.map((stRow, idx) => (
                          <button
                            key={stRow.student.id}
                            type="button"
                            onClick={() => onStudentClick(stRow.student)}
                            className="flex w-full items-center justify-between rounded-lg border border-slate-200 bg-[#FAF9F6] px-3 py-1.5 text-xs hover:border-[#064E3B] cursor-pointer dark:border-slate-700 dark:bg-slate-800"
                          >
                            <span className="font-bold text-slate-800 dark:text-slate-100">
                              <span className="me-1.5 font-mono text-slate-400">{idx + 1}.</span>
                              {stRow.student.fullName}
                            </span>
                            <span className="font-mono tabular-nums font-extrabold text-[#064E3B] dark:text-emerald-400">
                              {formatScoreDisplay(stRow.activeScore)}
                            </span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}
    </div>
  );
}
