/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * @module src/features/statistics/components/MonitoringSection
 * قسم المتابعة والرسوم البيانية الموحد:
 * - الأداء الأكاديمي (نصف دائرة بيانية للمسارات الثلاثة + تطور الأوجه)
 * - المواظبة (مقارنة الحلقات أو كستريك الطالب عند اختياره)
 * - السلوك (أيام الخصومات والملاحظات الفعلية فقط)
 */

import React, { useMemo, useState } from 'react';
import { Award, BookOpen, CalendarCheck2, Search, ShieldAlert, X } from 'lucide-react';
import type {
  AttendanceRecord,
  Circle,
  HolidayEntry,
  MonthArchive,
  Student,
} from '../../../types';
import {
  buildAcademicSemiDonutData,
  buildAcademicTimeSeries,
  buildBehaviorEventDaysData,
  buildMultiCircleAttendanceData,
  buildStudentAttendanceStreakData,
} from '../services/statisticsAdapter';
import type {
  AcademicTrackFilter,
  CohortCalculationMode,
  CycleDirectoryEntry,
  MonitoringSubSection,
  StatisticsComputedDataset,
  StatisticsTimeScope,
} from '../types';
import { AcademicMonitoringChart } from './AcademicMonitoringChart';
import { AttendanceMonitoringChart } from './AttendanceMonitoringChart';
import { BehaviorMonitoringChart } from './BehaviorMonitoringChart';

interface MonitoringSectionProps {
  students: Student[];
  circles: Circle[];
  attendanceRecords: AttendanceRecord[];
  archives: MonthArchive[];
  holidays: HolidayEntry[];
  scope: StatisticsTimeScope;
  selectedDate: string;
  selectedYear: number;
  selectedMonth: number;
  selectedWeek: number;
  isCycleMode: boolean;
  selectedCycleEntry: CycleDirectoryEntry | null;
  cyclesInSelectedYear: CycleDirectoryEntry[];
  dataset: StatisticsComputedDataset;
  calcMode: CohortCalculationMode;
  onCalcModeChange: (mode: CohortCalculationMode) => void;
  globalCircleSettings?: any;
  getCircleTracks?: (circleId: string) => any;
  getCircleGeneralSettings?: (circleId: string) => any;
  penaltiesRevisionKey?: string;
}

const SUB_SECTIONS: Array<{
  id: MonitoringSubSection;
  label: string;
  icon: React.ReactNode;
}> = [
  { id: 'academic', label: 'الأداء الأكاديمي', icon: <BookOpen size={14} /> },
  { id: 'attendance', label: 'المواظبة', icon: <CalendarCheck2 size={14} /> },
  { id: 'behavior', label: 'السلوك', icon: <ShieldAlert size={14} /> },
];

export function MonitoringSection({
  students,
  circles,
  attendanceRecords,
  archives,
  holidays,
  scope,
  selectedDate,
  selectedYear,
  selectedMonth,
  selectedWeek,
  isCycleMode,
  selectedCycleEntry,
  cyclesInSelectedYear,
  dataset,
  calcMode,
  onCalcModeChange,
  globalCircleSettings,
  getCircleTracks,
  getCircleGeneralSettings,
  penaltiesRevisionKey,
}: MonitoringSectionProps) {
  const [subSection, setSubSection] = useState<MonitoringSubSection>('academic');
  const [filterCircleId, setFilterCircleId] = useState<string>('all');
  const [filterStudentId, setFilterStudentId] = useState<string>('all');
  const [studentSearch, setStudentSearch] = useState<string>('');
  const [trackFilter, setTrackFilter] = useState<AcademicTrackFilter>('all');

  const circleOptions = useMemo(
    () => dataset.circleRows.map((c) => c.circle),
    [dataset.circleRows],
  );

  const availableStudents = useMemo(() => {
    const q = studentSearch.trim().toLowerCase();
    return dataset.studentRows
      .filter((row) => {
        if (filterCircleId !== 'all' && row.student.circleId !== filterCircleId) return false;
        if (q && !(row.student.fullName || '').toLowerCase().includes(q)) return false;
        return true;
      })
      .map((row) => row.student);
  }, [dataset.studentRows, filterCircleId, studentSearch]);

  const handleCircleChange = (nextCircleId: string) => {
    setFilterCircleId(nextCircleId);
    if (filterStudentId !== 'all' && nextCircleId !== 'all') {
      const current = dataset.studentRows.find((r) => r.student.id === filterStudentId);
      if (current && current.student.circleId !== nextCircleId) {
        setFilterStudentId('all');
      }
    }
  };

  const selectedStudentRow = useMemo(
    () =>
      filterStudentId === 'all'
        ? undefined
        : dataset.studentRows.find((r) => r.student.id === filterStudentId),
    [dataset.studentRows, filterStudentId],
  );

  // Academic Monitoring Data
  const semiDonutData = useMemo(
    () =>
      buildAcademicSemiDonutData({
        studentRows: dataset.studentRows,
        filterCircleId,
        filterStudentId,
        calcMode,
      }),
    [dataset.studentRows, filterCircleId, filterStudentId, calcMode],
  );

  const academicTimeSeries = useMemo(
    () =>
      buildAcademicTimeSeries({
        students,
        attendanceRecords,
        archives,
        holidays,
        scope,
        selectedDate,
        selectedYear,
        selectedMonth,
        selectedWeek,
        isCycleMode,
        selectedCycleEntry,
        cyclesInSelectedYear,
        filterCircleId,
        filterStudentId,
        calcMode,
        globalCircleSettings,
        getCircleTracks,
        getCircleGeneralSettings,
      }),
    [
      students,
      attendanceRecords,
      archives,
      holidays,
      scope,
      selectedDate,
      selectedYear,
      selectedMonth,
      selectedWeek,
      isCycleMode,
      selectedCycleEntry,
      cyclesInSelectedYear,
      filterCircleId,
      filterStudentId,
      calcMode,
      globalCircleSettings,
      getCircleTracks,
      getCircleGeneralSettings,
      penaltiesRevisionKey,
    ],
  );

  // Attendance Monitoring Data
  const multiCircleAttendance = useMemo(
    () =>
      buildMultiCircleAttendanceData({
        circleRows: dataset.circleRows,
        filterCircleId,
      }),
    [dataset.circleRows, filterCircleId],
  );

  const studentStreak = useMemo(
    () => buildStudentAttendanceStreakData(selectedStudentRow?.evaluation),
    [selectedStudentRow],
  );

  const attendanceTotals = useMemo(() => {
    let present = 0;
    let late = 0;
    let excused = 0;
    let absent = 0;

    for (const row of dataset.studentRows) {
      if (filterCircleId !== 'all' && row.student.circleId !== filterCircleId) continue;
      if (filterStudentId !== 'all' && row.student.id !== filterStudentId) continue;
      if (calcMode === 'attendees_only' && !row.evaluation.hasData) continue;
      present += row.evaluation.purePresentCount;
      late += row.evaluation.lateCount;
      excused += row.evaluation.excusedCount;
      absent += row.evaluation.absentCount;
    }

    return { present, late, excused, absent };
  }, [dataset.studentRows, filterCircleId, filterStudentId, calcMode]);

  // Behavior Monitoring Data (only actual event days)
  const behaviorEventData = useMemo(
    () =>
      buildBehaviorEventDaysData({
        studentRows: dataset.studentRows,
        filterCircleId,
        filterStudentId,
      }),
    [dataset.studentRows, filterCircleId, filterStudentId],
  );

  const isSingleStudent = Boolean(selectedStudentRow);

  return (
    <div className="space-y-4">
      {/* Unified Monitoring Filter Bar */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          {/* Sub-section switcher */}
          <div className="inline-flex flex-wrap rounded-lg border border-slate-200 bg-[#FAF9F6] p-1 dark:border-slate-700 dark:bg-slate-800">
            {SUB_SECTIONS.map((sec) => {
              const active = subSection === sec.id;
              return (
                <button
                  key={sec.id}
                  type="button"
                  onClick={() => setSubSection(sec.id)}
                  className={`inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-md px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#064E3B] text-white'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-300'
                  }`}
                >
                  {sec.icon}
                  <span>{sec.label}</span>
                </button>
              );
            })}
          </div>

          {/* Cohort / Student / Circle filters */}
          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="تصفية المتابعة حسب الحلقة"
              value={filterCircleId}
              onChange={(e) => handleCircleChange(e.target.value)}
              className="h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-bold text-slate-800 outline-none focus:border-[#064E3B] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            >
              <option value="all">كل الحلقات ({circles.filter((c) => !c.isDeleted).length})</option>
              {circleOptions.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>

            <div className="relative flex items-center">
              <Search
                size={13}
                className="pointer-events-none absolute start-2.5 text-slate-400"
              />
              <input
                type="text"
                aria-label="بحث عن طالب للمتابعة"
                value={studentSearch}
                onChange={(e) => setStudentSearch(e.target.value)}
                placeholder="بحث بالاسم..."
                className="h-9 w-36 rounded-lg border border-slate-200 bg-[#FAF9F6] ps-7 pe-7 text-xs font-medium text-slate-800 outline-none focus:border-[#064E3B] focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
              {studentSearch && (
                <button
                  type="button"
                  aria-label="مسح البحث"
                  onClick={() => setStudentSearch('')}
                  className="absolute end-2 text-slate-400 hover:text-slate-700 cursor-pointer"
                >
                  <X size={13} />
                </button>
              )}
            </div>

            <select
              aria-label="اختيار طالب للمتابعة التفصيلية"
              value={filterStudentId}
              onChange={(e) => setFilterStudentId(e.target.value)}
              className="h-9 max-w-[200px] rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-bold text-slate-800 outline-none focus:border-[#064E3B] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            >
              <option value="all">جميع الطلاب ({availableStudents.length})</option>
              {availableStudents.map((st) => (
                <option key={st.id} value={st.id}>
                  {st.fullName}
                </option>
              ))}
            </select>
          </div>
        </div>

        {selectedStudentRow && (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2.5 text-xs dark:border-slate-800">
            <div className="flex flex-wrap items-center gap-2 text-slate-700 dark:text-slate-200">
              <Award size={14} className="text-[#C5A46D]" />
              <span className="font-extrabold">{selectedStudentRow.student.fullName}</span>
              <span aria-hidden="true" className="text-slate-400">·</span>
              <span className="text-slate-500">{selectedStudentRow.circleName}</span>
              <span aria-hidden="true" className="text-slate-400">·</span>
              <span className="font-mono tabular-nums font-bold text-[#064E3B] dark:text-emerald-400">
                الدرجة العامة: {selectedStudentRow.evaluation.overall ?? '—'}%
              </span>
            </div>
            <button
              type="button"
              onClick={() => setFilterStudentId('all')}
              className="text-[11px] font-bold text-slate-500 hover:text-slate-800 cursor-pointer dark:hover:text-slate-200"
            >
              إلغاء تحديد الطالب
            </button>
          </div>
        )}
      </div>

      {/* Active Monitoring Sub-Section */}
      {subSection === 'academic' && (
        <AcademicMonitoringChart
          trackFilter={trackFilter}
          onTrackFilterChange={setTrackFilter}
          semiDonut={semiDonutData}
          timeSeries={academicTimeSeries}
          scopeLabel={dataset.scopeLabel}
        />
      )}

      {subSection === 'attendance' && (
        <AttendanceMonitoringChart
          isSingleStudent={isSingleStudent}
          selectedStudentName={selectedStudentRow?.student.fullName}
          circleComparisonData={multiCircleAttendance}
          studentStreak={studentStreak}
          totals={attendanceTotals}
        />
      )}

      {subSection === 'behavior' && (
        <BehaviorMonitoringChart
          data={behaviorEventData}
          isSingleStudent={isSingleStudent}
          selectedStudentName={selectedStudentRow?.student.fullName}
          selectedStudentBehaviorScore={selectedStudentRow?.evaluation.behaviorScore}
        />
      )}
    </div>
  );
}
