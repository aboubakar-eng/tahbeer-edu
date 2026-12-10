/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * @module src/components/StatisticsView
 * صفحة الإحصاءات والترتيب والمتابعة الموحدة في تحبير 2.0.
 * تعتمد على محرك التقييم الموحد كمصدر حقيقة واحد عبر جميع التبويبات:
 * الترتيب (طلاب وحلقات عبر 7 معايير)، المتابعة والرسوم، ملخص الأداء العام،
 * رصد المعلمين، الإحصاء اليومي، وإحصاءات الرسوم.
 */

import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  Award,
  Banknote,
  BarChart,
  Clock,
  FileText,
  PlusCircle,
  Share2,
  ShieldCheck,
  Timer,
  UserCheck,
  Users,
  UserX,
} from 'lucide-react';
import { AnimatePresence } from 'motion/react';
import type {
  AcademicCycle,
  AttendanceRecord,
  Circle,
  CycleWeek,
  HolidayEntry,
  MonthArchive,
  Student,
  Teacher,
  TeacherAttendanceRecord,
} from '../types';
import {
  formatLocalDate,
  generateCycleWeeks,
  getActiveCycleWeekNumber,
  getArchiveActualYear,
  getCurrentAcademicWeek,
  getCycleActualYear,
  getHijriParts,
  migrateLegacyArchivesAndCycles,
  sortCyclesOldestFirst,
} from '../core/engines/calendar';
import { AchievementMetric, SummaryCard } from './CommonUI';
import { GraphicalCharts } from './GraphicalCharts';
import { TeacherRecordingStats } from './TeacherRecordingStats';
import { ExportOptionsModal, StatisticalReportModal } from '../features/reports';
import { useCircleSettings } from '../context/CircleSettingsContext';
import {
  computeStatisticsDataset,
  getPenaltiesRevisionKey,
  RankingsSection,
  StatisticsScopeBar,
  type CohortCalculationMode,
  type CycleDirectoryEntry,
  type RankingsEntityMode,
  type StatisticsMainTab,
  type StatisticsTimeScope,
  type UnifiedRankingCriterion,
} from '../features/statistics';

interface StatisticsViewProps {
  students: Student[];
  circles: Circle[];
  teachers: Teacher[];
  attendanceRecords: AttendanceRecord[];
  teacherRecords: TeacherAttendanceRecord[];
  archives: MonthArchive[];
  period: 'week' | 'month' | 'year';
  setPeriod: (p: 'week' | 'month' | 'year') => void;
  onStudentClick: (student: Student) => void;
  activeUserRole?: 'teacher' | 'supervisor';
  activeUserTeacherId?: string;
  manualTrackingEnabled?: boolean;
  activeTrackingMonth?: number;
  activeTrackingYear?: number;
  calculateStudentStats: (
    student: Student,
    targetPeriod: 'week' | 'month' | 'year',
    options?: any,
  ) => any;
  cycles?: AcademicCycle[];
  activeCycle?: AcademicCycle | null;
  holidays?: HolidayEntry[];
}

export function StatisticsView({
  students,
  circles,
  teachers,
  attendanceRecords,
  teacherRecords,
  archives,
  period,
  setPeriod,
  onStudentClick,
  activeUserRole,
  activeUserTeacherId,
  manualTrackingEnabled,
  activeTrackingMonth,
  activeTrackingYear,
  calculateStudentStats,
  cycles = [],
  activeCycle = null,
  holidays = [],
}: StatisticsViewProps) {
  const {
    settings: globalCircleSettings,
    getCircleTracks,
    getCircleGeneralSettings,
  } = useCircleSettings();

  const now = new Date();
  const currentHijri = getHijriParts(now);

  const { archives: resolvedArchives, cycles: resolvedCycles } = useMemo(
    () =>
      migrateLegacyArchivesAndCycles({
        archives: archives || [],
        cycles: cycles || [],
      }),
    [archives, cycles],
  );

  const cycleEntries = useMemo<CycleDirectoryEntry[]>(() => {
    const byId = new Map<string, AcademicCycle>();
    for (const c of resolvedCycles) {
      if (c && !c.isDeleted) {
        byId.set(c.id, c);
      }
    }
    if (activeCycle && !activeCycle.isDeleted && !byId.has(activeCycle.id)) {
      byId.set(activeCycle.id, activeCycle);
    }
    for (const arc of resolvedArchives) {
      if (arc && arc.archiveType === 'cycle') {
        const cid = arc.cycleId || arc.cycleSnapshot?.id || arc.id;
        if (!byId.has(cid)) {
          byId.set(cid, {
            id: cid,
            name: arc.cycleSnapshot?.name || arc.name,
            startDate:
              arc.cycleSnapshot?.startDate ||
              arc.startDate ||
              arc.weeksSnapshot?.[0]?.startDate ||
              arc.timestamp.split('T')[0],
            endDate:
              arc.cycleSnapshot?.endDate ||
              arc.endDate ||
              arc.weeksSnapshot?.[arc.weeksSnapshot.length - 1]?.endDate ||
              arc.timestamp.split('T')[0],
            durationMethod: arc.cycleSnapshot?.durationMethod,
            weeksCount: arc.cycleSnapshot?.weeksCount ?? arc.weeksSnapshot?.length,
            durationPreset: arc.cycleSnapshot?.durationPreset || 'custom',
            status: 'closed',
            archiveId: arc.id,
            holidays: arc.holidaysSnapshot || [],
            createdAt: arc.cycleSnapshot?.createdAt || arc.timestamp,
            updatedAt: arc.cycleSnapshot?.updatedAt || arc.timestamp,
          });
        }
      }
    }

    const sortedCycles = sortCyclesOldestFirst(Array.from(byId.values()));
    return sortedCycles.map((c) => {
      const archive = resolvedArchives.find(
        (a) => (c.archiveId && a.id === c.archiveId) || a.cycleId === c.id,
      );
      const effHolidays = archive?.holidaysSnapshot || holidays || [];
      const weeks: CycleWeek[] =
        archive?.weeksSnapshot && archive.weeksSnapshot.length > 0
          ? archive.weeksSnapshot
          : generateCycleWeeks(c.startDate, c.endDate, [...(c.holidays || []), ...effHolidays]);
      const actualYear = archive ? getArchiveActualYear(archive) : getCycleActualYear(c);
      return {
        cycle: c,
        archive,
        actualYear,
        weeks,
        isActive: Boolean(activeCycle?.id === c.id || (c.status === 'active' && !archive)),
      };
    });
  }, [resolvedCycles, activeCycle, resolvedArchives, holidays]);

  const isCycleStatsMode = cycleEntries.length > 0;

  const cycleYears = useMemo(() => {
    if (!isCycleStatsMode) return [];
    const set = new Set<number>(cycleEntries.map((e) => e.actualYear));
    return Array.from(set).sort((a, b) => b - a);
  }, [isCycleStatsMode, cycleEntries]);

  const initialYear =
    activeCycle && !activeCycle.isDeleted
      ? getCycleActualYear(activeCycle)
      : cycleYears[0] ?? now.getFullYear();
  const initialMonth = activeTrackingMonth ?? currentHijri.month;

  const [scopeMode, setScopeMode] = useState<StatisticsTimeScope>(() =>
    period === 'month' ? 'cycle' : period,
  );
  const [selectedDate, setSelectedDate] = useState<string>(() => formatLocalDate(now));
  const [selectedYear, setSelectedYear] = useState<number>(initialYear);
  const [selectedMonth, setSelectedMonth] = useState<number>(initialMonth);
  const [selectedCycleId, setSelectedCycleId] = useState<string>(() => {
    if (!isCycleStatsMode) return '';
    if (activeCycle && !activeCycle.isDeleted) return activeCycle.id;
    return cycleEntries[cycleEntries.length - 1]?.cycle.id || '';
  });
  const [selectedWeek, setSelectedWeek] = useState<number>(() => {
    if (isCycleStatsMode && activeCycle) {
      return getActiveCycleWeekNumber(formatLocalDate(now), activeCycle, holidays);
    }
    return getCurrentAcademicWeek(initialYear, initialMonth);
  });

  useEffect(() => {
    if (scopeMode !== 'day') {
      const mapped = period === 'month' ? 'cycle' : period;
      if (scopeMode !== mapped) {
        setScopeMode(mapped);
      }
    }
  }, [period]);

  useEffect(() => {
    if (!isCycleStatsMode) return;
    if (cycleYears.length > 0 && !cycleYears.includes(selectedYear)) {
      setSelectedYear(
        activeCycle && !activeCycle.isDeleted
          ? getCycleActualYear(activeCycle)
          : cycleYears[0],
      );
    }
  }, [isCycleStatsMode, cycleYears, selectedYear, activeCycle]);

  const cyclesInSelectedYear = useMemo(
    () => cycleEntries.filter((e) => e.actualYear === selectedYear),
    [cycleEntries, selectedYear],
  );

  useEffect(() => {
    if (!isCycleStatsMode) return;
    if (cyclesInSelectedYear.length === 0) {
      if (selectedCycleId) setSelectedCycleId('');
      return;
    }
    const stillValid = cyclesInSelectedYear.some((e) => e.cycle.id === selectedCycleId);
    if (!stillValid) {
      const preferred =
        cyclesInSelectedYear.find((e) => e.isActive) ||
        cyclesInSelectedYear[cyclesInSelectedYear.length - 1];
      setSelectedCycleId(preferred.cycle.id);
    }
  }, [isCycleStatsMode, cyclesInSelectedYear, selectedCycleId]);

  const selectedCycleEntry = useMemo(
    () =>
      cyclesInSelectedYear.find((e) => e.cycle.id === selectedCycleId) ||
      cyclesInSelectedYear[0] ||
      null,
    [cyclesInSelectedYear, selectedCycleId],
  );

  const selectedCycleWeeks = selectedCycleEntry?.weeks || [];

  useEffect(() => {
    if (isCycleStatsMode && selectedCycleEntry) {
      const maxWeeks = Math.max(1, selectedCycleWeeks.length);
      if (selectedCycleEntry.isActive) {
        const activeWk = getActiveCycleWeekNumber(
          formatLocalDate(new Date()),
          selectedCycleEntry.cycle,
          holidays,
        );
        setSelectedWeek(Math.min(maxWeeks, Math.max(1, activeWk)));
      } else if (selectedWeek > maxWeeks || selectedWeek < 1) {
        setSelectedWeek(1);
      }
    }
  }, [isCycleStatsMode, selectedCycleEntry?.cycle.id, selectedCycleWeeks.length]);

  useEffect(() => {
    const handleAcademicUpdate = () => {
      if (isCycleStatsMode && selectedCycleEntry) {
        setSelectedWeek(
          getActiveCycleWeekNumber(formatLocalDate(new Date()), selectedCycleEntry.cycle, holidays),
        );
      } else {
        setSelectedWeek(getCurrentAcademicWeek(selectedYear, selectedMonth));
      }
    };
    window.addEventListener('sms-academic-settings-updated', handleAcademicUpdate);
    return () => window.removeEventListener('sms-academic-settings-updated', handleAcademicUpdate);
  }, [isCycleStatsMode, selectedCycleEntry, holidays, selectedYear, selectedMonth]);

  // Real-time Penalties / Weights invalidation
  const [penaltiesRevision, setPenaltiesRevision] = useState<string>(() =>
    getPenaltiesRevisionKey(),
  );
  useEffect(() => {
    const handlePenaltiesUpdate = () => {
      if (typeof window !== 'undefined') {
        (window as any).__sms_stats_cache = {};
      }
      setPenaltiesRevision(getPenaltiesRevisionKey());
    };
    window.addEventListener('sms-penalties-settings-updated', handlePenaltiesUpdate);
    return () =>
      window.removeEventListener('sms-penalties-settings-updated', handlePenaltiesUpdate);
  }, []);

  const [timePeriodFilter, setTimePeriodFilter] = useState<'all' | 'عصر' | 'مغرب'>('all');
  const [rankingScope, setRankingScope] = useState<'all' | 'period'>('all');
  const [activeTab, setActiveTab] = useState<StatisticsMainTab>('charts');
  const [rankEntityMode, setRankEntityMode] = useState<RankingsEntityMode>('students');
  const [rankCriterion, setRankCriterion] = useState<UnifiedRankingCriterion>('overall');
  const [circleCalcMode, setCircleCalcMode] = useState<CohortCalculationMode>('all_students');

  const [showExportMenu, setShowExportMenu] = useState(false);
  const [dailySummaryText, setDailySummaryText] = useState('');
  const [isExportOptionsModalOpen, setIsExportOptionsModalOpen] = useState(false);
  const [isStatisticalReportModalOpen, setIsStatisticalReportModalOpen] = useState(false);
  const [exportOptions, setExportOptions] = useState({
    summary: true,
    studentStats: true,
    teacherStats: true,
    absentStudents: true,
    excusedStudents: true,
    studentNotes: true,
    teacherNotes: true,
  });

  const years = cycleYears.length > 0 ? cycleYears : [now.getFullYear()];
  const availableWeeks =
    isCycleStatsMode && selectedCycleWeeks.length > 0
      ? selectedCycleWeeks.map((w) => w.weekNumber)
      : [1, 2, 3, 4];

  const handleScopeChange = (nextScope: StatisticsTimeScope) => {
    setScopeMode(nextScope);
    if (nextScope === 'week' || nextScope === 'year') {
      setPeriod(nextScope);
    } else if (nextScope === 'cycle') {
      setPeriod('month');
    }
  };

  // Single Unified Dataset (Source of Truth for Rankings, Monitoring & Summary)
  const dataset = useMemo(
    () =>
      computeStatisticsDataset({
        students,
        circles,
        teachers,
        attendanceRecords,
        archives: resolvedArchives,
        holidays,
        scope: scopeMode,
        selectedDate,
        selectedYear,
        selectedMonth,
        selectedWeek,
        isCycleMode: isCycleStatsMode,
        selectedCycleEntry,
        cyclesInSelectedYear,
        timePeriodFilter,
        rankingScope,
        rankCriterion,
        circleCalcMode,
        activeUserRole,
        activeUserTeacherId,
        activeTrackingYear,
        activeTrackingMonth,
        globalCircleSettings,
        getCircleTracks,
        getCircleGeneralSettings,
        manualTrackingEnabled,
      }),
    [
      students,
      circles,
      teachers,
      attendanceRecords,
      resolvedArchives,
      holidays,
      scopeMode,
      selectedDate,
      selectedYear,
      selectedMonth,
      selectedWeek,
      isCycleStatsMode,
      selectedCycleEntry,
      cyclesInSelectedYear,
      timePeriodFilter,
      rankingScope,
      rankCriterion,
      circleCalcMode,
      activeUserRole,
      activeUserTeacherId,
      activeTrackingYear,
      activeTrackingMonth,
      globalCircleSettings,
      getCircleTracks,
      getCircleGeneralSettings,
      manualTrackingEnabled,
      penaltiesRevision,
    ],
  );

  const handleExportTextSummary = (targetPeriod: 'week' | 'month' | 'year') => {
    setShowExportMenu(false);
    const exportScope: StatisticsTimeScope = targetPeriod === 'month' ? 'cycle' : targetPeriod;
    const exportDataset = computeStatisticsDataset({
      students,
      circles,
      teachers,
      attendanceRecords,
      archives: resolvedArchives,
      holidays,
      scope: exportScope,
      selectedDate,
      selectedYear,
      selectedMonth,
      selectedWeek,
      isCycleMode: isCycleStatsMode,
      selectedCycleEntry,
      cyclesInSelectedYear,
      timePeriodFilter,
      rankingScope,
      rankCriterion: 'overall',
      circleCalcMode: 'all_students',
      activeUserRole,
      activeUserTeacherId,
      activeTrackingYear,
      activeTrackingMonth,
      globalCircleSettings,
      getCircleTracks,
      getCircleGeneralSettings,
      manualTrackingEnabled,
    });

    const s = exportDataset.summary;
    const cycleLabel = selectedCycleEntry?.cycle.name || 'الدورة الأكاديمية';
    const periodStr =
      targetPeriod === 'week'
        ? `الأسبوع ${selectedWeek} - ${cycleLabel} (${selectedYear})`
        : targetPeriod === 'month'
          ? `${cycleLabel} (${selectedYear})`
          : `العام ${selectedYear}`;

    const text = `📊 *إحصائية المنظومة ${activeUserRole === 'teacher' ? 'لحلقاتي' : 'الرسمية'}*
📅 الفترة: ${periodStr}
📈 معدل الأداء (لكل الحلقة): ${s.avgAllStudents}%
📈 معدل الأداء (للحضور فقط): ${s.avgAttendeesOnly}%

👥 *التعداد العام:*
- إجمالي الطلاب: ${s.studentsCount}
- إجمالي الحلقات: ${s.circlesCount}${activeUserRole !== 'teacher' ? `\n- إجمالي المعلمين: ${s.teachersCount}\n- إجمالي المشرفين: ${s.supervisorsCount}` : ''}

📚 *الإنجاز الأكاديمي:*
- المحفوظ: ${s.memDone} من ${s.memExpected} وجه
- التراكمي: ${s.cumDone} من ${s.cumExpected} وجه
- المراجعة: ${s.revDone} من ${s.revExpected} وجه

⏳ *سجل المواظبة:*
- الحضور: ${s.presentCount}
- التأخير: ${s.lateCount}
- الغياب: ${s.absentCount}
- غياب بعذر: ${s.excusedCount}`;

    if (typeof navigator !== 'undefined' && navigator.share) {
      navigator
        .share({ title: 'إحصائية المنظومة', text })
        .catch(() => {
          navigator.clipboard?.writeText(text);
        });
    } else if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(text);
    }
  };

  const performExportDailyStats = () => {
    const relevantStudentIds = new Set(
      students
        .filter((s) => timePeriodFilter === 'all' || s.period === timePeriodFilter)
        .map((s) => s.id),
    );
    const dailyRecords = attendanceRecords.filter(
      (r) => r.date === selectedDate && relevantStudentIds.has(r.studentId),
    );
    const dailyTeacherRecords = teacherRecords.filter((r) => r.date === selectedDate);

    const absentRecords = dailyRecords.filter((r) => r.status === 'absent');
    const presentRecords = dailyRecords.filter((r) => r.status === 'present');
    const excusedRecords = dailyRecords.filter((r) => r.status === 'excused');
    const lateRecords = dailyRecords.filter((r) => r.status === 'late');

    const teacherAbsent = dailyTeacherRecords.filter((r) => r.status === 'absent');
    const teacherExcused = dailyTeacherRecords.filter((r) => r.status === 'excused');
    const teacherPresent = dailyTeacherRecords.filter((r) => r.status === 'present');
    const teacherLate = dailyTeacherRecords.filter((r) => r.status === 'late');

    const isNegativeNote = (note: any) => note.pointsDeducted < 0 || note.type === 'negative';
    const filteredStudentsForDaily = students.filter(
      (s) => timePeriodFilter === 'all' || s.period === timePeriodFilter,
    );
    const dailyNotes = filteredStudentsForDaily.flatMap((s) =>
      (s.behaviorNotes || [])
        .filter((n) => n.date.startsWith(selectedDate) && isNegativeNote(n))
        .map((n) => ({ student: s, note: n })),
    );
    const teacherNotes = teachers.flatMap((t) =>
      (t.behaviorNotes || [])
        .filter((n) => n.date.startsWith(selectedDate) && isNegativeNote(n))
        .map((n) => ({ teacher: t, note: n })),
    );

    const dateObj = new Date(selectedDate);
    const dayName = dateObj.toLocaleDateString('ar-SA-u-ca-islamic-umalqura', {
      weekday: 'long',
    });
    const hijriDateStr = dateObj.toLocaleDateString('ar-SA-u-ca-islamic-umalqura', {
      year: 'numeric',
      month: 'numeric',
      day: 'numeric',
    });

    let text = `*التقرير اليومي:* ${dayName} | ${hijriDateStr}\n\n`;
    if (exportOptions.summary) {
      text += `*ملخص اليوم:*\n${dailySummaryText || 'لا يوجد ملخص'}\n\n---\n\n`;
    }
    if (exportOptions.studentStats) {
      text += `*إحصائيات الطلاب:*\n- الحضور: ${presentRecords.length + lateRecords.length}\n- الغياب: ${absentRecords.length}\n- الغياب بعذر: ${excusedRecords.length}\n- التأخير: ${lateRecords.length}\n\n`;
    }
    if (exportOptions.teacherStats) {
      text += `*إحصائيات المعلمين والمشرفين:*\n- الحضور: ${teacherPresent.length + teacherLate.length}\n- الغياب: ${teacherAbsent.length}\n- الغياب بعذر: ${teacherExcused.length}\n- التأخير: ${teacherLate.length}\n\n`;
    }
    if (exportOptions.absentStudents && absentRecords.length > 0) {
      text += `*الطلاب الغائبون:*\n`;
      absentRecords.forEach((r, i) => {
        const student = students.find((s) => s.id === r.studentId);
        text += `${i + 1}. ${student?.fullName || 'غير معروف'} (${r.note || 'بدون سبب'})\n`;
      });
      text += '\n';
    }
    if (exportOptions.excusedStudents && excusedRecords.length > 0) {
      text += `*الطلاب الغائبون بعذر:*\n`;
      excusedRecords.forEach((r, i) => {
        const student = students.find((s) => s.id === r.studentId);
        text += `${i + 1}. ${student?.fullName || 'غير معروف'} (${r.note || 'بدون سبب'})\n`;
      });
      text += '\n';
    }
    if (exportOptions.studentNotes && dailyNotes.length > 0) {
      text += `*ملاحظات الطلاب:*\n`;
      dailyNotes.forEach(({ student, note }, i) => {
        text += `${i + 1}. ${student.fullName} — ${note.title}${note.description ? `: ${note.description}` : ''}\n`;
      });
      text += '\n';
    }
    if (exportOptions.teacherNotes && teacherNotes.length > 0) {
      text += `*ملاحظات المعلمين:*\n`;
      teacherNotes.forEach(({ teacher, note }, i) => {
        text += `${i + 1}. ${teacher.fullName} — ${note.title}${note.description ? `: ${note.description}` : ''}\n`;
      });
    }

    if (typeof window !== 'undefined') {
      window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`, '_blank');
    }
    setIsExportOptionsModalOpen(false);
  };

  const navTabs: Array<{ id: StatisticsMainTab; label: string }> = [
    { id: 'charts', label: 'المتابعة والرسوم' },
    { id: 'students', label: 'ترتيب الطلاب والحلقات' },
    { id: 'summary', label: 'ملخص الأداء العام' },
    { id: 'teacherRecording', label: 'رصد المعلمين للحلقات' },
    { id: 'daily', label: 'الإحصاء اليومي' },
    { id: 'fees', label: 'إحصاءات الرسوم' },
  ];

  const isRankingsActive = activeTab === 'students' || activeTab === 'circles';

  const handleNavTabClick = (id: StatisticsMainTab) => {
    setActiveTab(id);
    if (id === 'students') setRankEntityMode('students');
    else if (id === 'circles') setRankEntityMode('circles');
  };

  const s = dataset.summary;
  const scopedDisplayStudents =
    timePeriodFilter === 'all'
      ? students
      : students.filter((st) => st.period === timePeriodFilter);

  return (
    <div className="space-y-4">
      {/* Unified Scope & Time Filter Bar */}
      <StatisticsScopeBar
        scope={scopeMode}
        onScopeChange={handleScopeChange}
        selectedDate={selectedDate}
        onDateChange={setSelectedDate}
        selectedYear={selectedYear}
        onYearChange={setSelectedYear}
        years={years}
        selectedMonth={selectedMonth}
        onMonthChange={setSelectedMonth}
        selectedCycleId={selectedCycleEntry?.cycle.id || ''}
        onCycleChange={setSelectedCycleId}
        cyclesInSelectedYear={cyclesInSelectedYear}
        isCycleMode={isCycleStatsMode}
        selectedWeek={selectedWeek}
        onWeekChange={setSelectedWeek}
        availableWeeks={availableWeeks}
        timePeriodFilter={timePeriodFilter}
        onTimePeriodChange={setTimePeriodFilter}
        rankingScope={rankingScope}
        onRankingScopeChange={setRankingScope}
        onOpenStatisticalReportModal={() => setIsStatisticalReportModalOpen(true)}
        showExportMenu={showExportMenu}
        onToggleExportMenu={() => setShowExportMenu((v) => !v)}
        onExportTextSummary={handleExportTextSummary}
        canExportAllPeriods={true}
      />

      {/* Primary Sub-Navigation Tabs */}
      <div className="flex items-center gap-1 overflow-x-auto rounded-xl border border-slate-200 bg-white p-1.5 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
        {navTabs.map((tab) => {
          const active =
            tab.id === 'students' ? isRankingsActive : activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => handleNavTabClick(tab.id)}
              className={`whitespace-nowrap shrink-0 rounded-lg px-3.5 py-2 text-xs font-bold transition-colors cursor-pointer ${
                active
                  ? 'bg-[#064E3B] text-white'
                  : 'text-slate-600 hover:bg-[#FAF9F6] hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Main Content */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {activeTab === 'charts' && (
          <GraphicalCharts
            students={students}
            circles={circles}
            attendanceRecords={attendanceRecords}
            archives={archives}
            period={period}
            selectedYear={selectedYear}
            selectedMonth={selectedMonth}
            selectedWeek={selectedWeek}
            manualTrackingEnabled={manualTrackingEnabled}
            activeTrackingYear={activeTrackingYear}
            activeTrackingMonth={activeTrackingMonth}
            selectedCycle={isCycleStatsMode ? selectedCycleEntry?.cycle || null : undefined}
            selectedCycleWeeks={isCycleStatsMode ? selectedCycleWeeks : undefined}
            selectedCycleArchive={
              isCycleStatsMode ? selectedCycleEntry?.archive || null : undefined
            }
            cyclesInYear={isCycleStatsMode ? cyclesInSelectedYear : undefined}
            holidays={holidays}
            scope={scopeMode}
            selectedDate={selectedDate}
            precomputedDataset={dataset}
            penaltiesRevisionKey={penaltiesRevision}
          />
        )}

        {isRankingsActive && (
          <div className="lg:col-span-2">
            <RankingsSection
              entityMode={rankEntityMode}
              onEntityModeChange={setRankEntityMode}
              criterion={rankCriterion}
              onCriterionChange={setRankCriterion}
              circleCalcMode={circleCalcMode}
              onCircleCalcModeChange={setCircleCalcMode}
              studentRows={dataset.studentRows}
              circleRows={dataset.circleRows}
              onStudentClick={onStudentClick}
              scopeLabel={dataset.scopeLabel}
            />
          </div>
        )}

        {activeTab === 'summary' && (
          <div className="lg:col-span-2 space-y-4">
            <div
              className={`grid grid-cols-1 gap-3 sm:grid-cols-2 ${
                activeUserRole === 'teacher' ? 'md:grid-cols-3' : 'md:grid-cols-4'
              }`}
            >
              {activeUserRole === 'teacher' ? (
                <>
                  <SummaryCard
                    icon={<Users className="text-[#064E3B]" size={22} />}
                    label="طلاب حلقاتك"
                    value={s.studentsCount}
                    sub="طالب نشط"
                  />
                  <SummaryCard
                    icon={<PlusCircle className="text-[#C5A46D]" size={22} />}
                    label="حلقاتك المسندة"
                    value={s.circlesCount}
                    sub="حلقة نشطة"
                  />
                  <SummaryCard
                    icon={<Award className="text-[#0F172A]" size={22} />}
                    label="متوسط الأداء العام"
                    value={s.avgAllStudents}
                    sub="وفق الأوزان المعتمدة"
                    unit="%"
                  />
                </>
              ) : (
                <>
                  <SummaryCard
                    icon={<Users className="text-[#064E3B]" size={22} />}
                    label="إجمالي الطلاب"
                    value={s.studentsCount}
                    sub="طالب مسجل"
                  />
                  <SummaryCard
                    icon={<PlusCircle className="text-[#C5A46D]" size={22} />}
                    label="إجمالي الحلقات"
                    value={s.circlesCount}
                    sub="حلقة نشطة"
                  />
                  <SummaryCard
                    icon={<UserCheck className="text-[#0F172A]" size={22} />}
                    label="إجمالي المعلمين"
                    value={s.teachersCount}
                    sub="معلم ومحفظ"
                  />
                  <SummaryCard
                    icon={<ShieldCheck className="text-[#064E3B]" size={22} />}
                    label="إجمالي المشرفين"
                    value={s.supervisorsCount}
                    sub="مشرف نظام"
                  />
                </>
              )}
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
                <div>
                  <p className="text-xs font-extrabold text-slate-900 dark:text-slate-100">
                    متوسط الأداء العام (لكل الطلاب)
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-500 font-mono tabular-nums">
                    {s.studentsCount} طالب · {dataset.scopeLabel}
                  </p>
                </div>
                <span className="text-2xl font-black text-[#0F172A] font-mono tabular-nums dark:text-slate-100">
                  {s.avgAllStudents}%
                </span>
              </div>
              <div className="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 dark:border-emerald-800 dark:bg-emerald-950/30">
                <div>
                  <p className="text-xs font-extrabold text-[#064E3B] dark:text-emerald-300">
                    متوسط الأداء العام (للحضور والمرصود لهم)
                  </p>
                  <p className="mt-0.5 text-[11px] text-emerald-700/80 dark:text-emerald-400">
                    يستبعد غير المرصود لهم في النطاق المحدد
                  </p>
                </div>
                <span className="text-2xl font-black text-[#064E3B] font-mono tabular-nums dark:text-emerald-300">
                  {s.avgAttendeesOnly}%
                </span>
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5 dark:border-slate-800 dark:bg-slate-900">
              <div className="mb-4 flex items-center justify-between">
                <h3 className="text-sm font-extrabold text-slate-900 dark:text-slate-100">
                  الأوجه المنجزة والمطلوبة ({dataset.scopeLabel})
                </h3>
                <BarChart size={18} className="text-[#064E3B] dark:text-emerald-400" />
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <AchievementMetric
                  label="أوجه الحفظ"
                  expected={s.memExpected}
                  value={s.memDone}
                  color="bg-[#064E3B]"
                  icon={<Award size={18} />}
                  suffix="وجه"
                />
                <AchievementMetric
                  label="أوجه التراكمي"
                  expected={s.cumExpected}
                  value={s.cumDone}
                  color="bg-[#C5A46D]"
                  icon={<Activity size={18} />}
                  suffix="وجه"
                />
                <AchievementMetric
                  label="أوجه المراجعة"
                  expected={s.revExpected}
                  value={s.revDone}
                  color="bg-[#0F172A]"
                  icon={<FileText size={18} />}
                  suffix="وجه"
                />
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5 dark:border-slate-800 dark:bg-slate-900">
              <div className="mb-4 flex items-center justify-between">
                <h3 className="text-sm font-extrabold text-slate-900 dark:text-slate-100">
                  ملخص المواظبة والأخطاء ({dataset.scopeLabel})
                </h3>
                <UserCheck size={18} className="text-[#064E3B] dark:text-emerald-400" />
              </div>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <AchievementMetric
                  label="الحضور"
                  value={s.presentCount}
                  color="bg-[#16A34A]"
                  icon={<UserCheck size={18} />}
                  suffix="يوم"
                  hideExpected
                />
                <AchievementMetric
                  label="التأخير"
                  value={s.lateCount}
                  color="bg-[#D97706]"
                  icon={<Timer size={18} />}
                  suffix="يوم"
                  hideExpected
                />
                <AchievementMetric
                  label="الغياب"
                  value={s.absentCount}
                  color="bg-[#DC2626]"
                  icon={<UserX size={18} />}
                  suffix="يوم"
                  hideExpected
                />
                <AchievementMetric
                  label="الغياب بعذر"
                  value={s.excusedCount}
                  color="bg-sky-600"
                  icon={<Clock size={18} />}
                  suffix="يوم"
                  hideExpected
                />
              </div>
            </div>
          </div>
        )}

        {activeTab === 'teacherRecording' && (
          <div className="lg:col-span-2">
            <TeacherRecordingStats
              students={students}
              circles={circles}
              teachers={teachers}
              attendanceRecords={attendanceRecords}
              archives={archives}
              selectedYear={selectedYear}
              selectedMonth={selectedMonth}
              selectedWeek={selectedWeek}
              period={period}
              manualTrackingEnabled={manualTrackingEnabled}
              activeTrackingYear={activeTrackingYear}
              activeTrackingMonth={activeTrackingMonth}
              onStudentClick={onStudentClick}
              selectedCycle={isCycleStatsMode ? selectedCycleEntry?.cycle || null : undefined}
              selectedCycleWeeks={isCycleStatsMode ? selectedCycleWeeks : undefined}
              selectedCycleArchive={
                isCycleStatsMode ? selectedCycleEntry?.archive || null : undefined
              }
              calculateStudentStats={calculateStudentStats}
            />
          </div>
        )}

        {activeTab === 'daily' && (
          <div className="lg:col-span-2">
            <div className="rounded-xl border border-slate-200 bg-white p-4 sm:p-6 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
              <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h3 className="text-base font-extrabold text-slate-900 dark:text-slate-100">
                    الإحصاء اليومي
                  </h3>
                  <p className="mt-0.5 text-xs text-slate-500">
                    استعراض وتصدير إحصاءات الحضور والانضباط ليوم محدد
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="date"
                    aria-label="تاريخ الإحصاء اليومي"
                    value={selectedDate}
                    onChange={(e) => setSelectedDate(e.target.value)}
                    className="h-9 rounded-lg border border-slate-200 bg-[#FAF9F6] px-3 text-xs font-bold text-slate-800 font-mono tabular-nums outline-none focus:border-[#064E3B] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  />
                  <button
                    type="button"
                    onClick={() => setIsExportOptionsModalOpen(true)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#064E3B] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#053D2E] cursor-pointer"
                  >
                    <Share2 size={14} />
                    <span>تصدير كرسالة</span>
                  </button>
                </div>
              </div>

              <div className="mb-5">
                <label className="mb-1.5 block text-xs font-bold text-slate-700 dark:text-slate-300">
                  ملخص اليوم (اختياري)
                </label>
                <textarea
                  value={dailySummaryText}
                  onChange={(e) => setDailySummaryText(e.target.value)}
                  placeholder="أدخل ملخصاً لأبرز أحداث اليوم لإدراجه في التقرير..."
                  className="h-20 w-full resize-none rounded-lg border border-slate-200 bg-[#FAF9F6] p-3 text-xs font-medium text-slate-800 outline-none focus:border-[#064E3B] focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                />
              </div>

              <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
                <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3.5 dark:border-emerald-800 dark:bg-emerald-950/30">
                  <div className="text-xs font-bold text-[#064E3B] dark:text-emerald-300">الحضور</div>
                  <div className="mt-1 text-2xl font-black text-slate-900 font-mono tabular-nums dark:text-slate-100">
                    {
                      attendanceRecords.filter(
                        (r) =>
                          r.date === selectedDate &&
                          (r.status === 'present' || r.status === 'late'),
                      ).length
                    }
                  </div>
                </div>
                <div className="rounded-xl border border-rose-200 bg-rose-50/70 p-3.5 dark:border-rose-800 dark:bg-rose-950/30">
                  <div className="text-xs font-bold text-rose-700 dark:text-rose-300">الغياب</div>
                  <div className="mt-1 text-2xl font-black text-slate-900 font-mono tabular-nums dark:text-slate-100">
                    {
                      attendanceRecords.filter(
                        (r) => r.date === selectedDate && r.status === 'absent',
                      ).length
                    }
                  </div>
                </div>
                <div className="rounded-xl border border-sky-200 bg-sky-50/70 p-3.5 dark:border-sky-800 dark:bg-sky-950/30">
                  <div className="text-xs font-bold text-sky-700 dark:text-sky-300">بعذر</div>
                  <div className="mt-1 text-2xl font-black text-slate-900 font-mono tabular-nums dark:text-slate-100">
                    {
                      attendanceRecords.filter(
                        (r) => r.date === selectedDate && r.status === 'excused',
                      ).length
                    }
                  </div>
                </div>
                <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3.5 dark:border-amber-800 dark:bg-amber-950/30">
                  <div className="text-xs font-bold text-amber-800 dark:text-amber-300">تأخير</div>
                  <div className="mt-1 text-2xl font-black text-slate-900 font-mono tabular-nums dark:text-slate-100">
                    {
                      attendanceRecords.filter(
                        (r) => r.date === selectedDate && r.status === 'late',
                      ).length
                    }
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'fees' && (
          <FeesStatistics
            students={scopedDisplayStudents}
            selectedYear={selectedYear}
            selectedMonth={selectedMonth}
            period={period}
          />
        )}
      </div>

      <AnimatePresence>
        {isExportOptionsModalOpen && (
          <ExportOptionsModal
            options={exportOptions}
            onChange={(options: any) => setExportOptions(options)}
            onClose={() => setIsExportOptionsModalOpen(false)}
            onExport={performExportDailyStats}
          />
        )}
      </AnimatePresence>

      <StatisticalReportModal
        isOpen={isStatisticalReportModalOpen}
        onClose={() => setIsStatisticalReportModalOpen(false)}
        circles={circles}
        students={students}
        teachers={teachers}
        attendanceRecords={attendanceRecords}
        teacherRecords={teacherRecords}
        archives={resolvedArchives}
        cycles={resolvedCycles}
        activeCycle={activeCycle}
        holidays={holidays}
        activeTrackingYear={activeTrackingYear}
        activeTrackingMonth={activeTrackingMonth}
        calculateStudentStats={calculateStudentStats}
      />
    </div>
  );
}

export function FeesStatistics({
  students = [],
  selectedYear,
  selectedMonth,
}: {
  students: any[];
  archives?: any[];
  selectedYear: number;
  selectedMonth: number;
  period?: 'week' | 'month' | 'year';
}) {
  const currentPeriodKey = `${selectedYear}-${selectedMonth}`;
  let totalAmount = 0;
  let paidCount = 0;
  const processedSiblings = new Set<string>();

  (students || []).forEach((s) => {
    if (s && s.fees && s.fees[currentPeriodKey]) {
      if (s.siblingGroupId) {
        if (!processedSiblings.has(s.siblingGroupId)) {
          totalAmount += s.fees[currentPeriodKey].amount || 0;
          paidCount++;
          processedSiblings.add(s.siblingGroupId);
        }
      } else {
        totalAmount += s.fees[currentPeriodKey].amount || 0;
        paidCount++;
      }
    }
  });

  const handleExport = () => {
    const paidStudents = (students || []).filter((s) => s && s.fees && s.fees[currentPeriodKey]);
    const exportList: { name: string; amount: number }[] = [];
    const seenSiblings = new Set<string>();

    paidStudents.forEach((s) => {
      if (s.siblingGroupId) {
        if (!seenSiblings.has(s.siblingGroupId)) {
          const siblings = (students || []).filter(
            (sib) => sib && sib.siblingGroupId === s.siblingGroupId,
          );
          const oldest =
            siblings.length > 0
              ? siblings.reduce((p, c) => ((p?.age || 0) > (c?.age || 0) ? p : c), s)
              : s;
          exportList.push({
            name:
              (oldest?.fullName || s.fullName || 'طالب') +
              (siblings.length > 1 ? ` وإخوته (${siblings.length})` : ''),
            amount: s.fees?.[currentPeriodKey]?.amount || 0,
          });
          seenSiblings.add(s.siblingGroupId);
        }
      } else {
        exportList.push({
          name: s.fullName || 'طالب',
          amount: s.fees?.[currentPeriodKey]?.amount || 0,
        });
      }
    });

    exportList.sort((a, b) => a.name.localeCompare(b.name, 'ar'));
    let text = `*إحصائية الرسوم (${selectedMonth} - ${selectedYear})*\n\n`;
    exportList.forEach((item, index) => {
      text += `${index + 1}. ${item.name} - ${item.amount} ريال\n`;
    });
    text += `\n*الإجمالي:* ${totalAmount} ريال\n*عدد المساهمات:* ${paidCount}\n`;
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank');
  };

  return (
    <div className="lg:col-span-2">
      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-6 flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h3 className="text-lg font-extrabold text-slate-900 dark:text-slate-100">
              إحصاءات الرسوم
            </h3>
            <p className="mt-0.5 text-xs text-slate-500 font-mono tabular-nums">
              {selectedYear} / {selectedMonth}
            </p>
          </div>
          <button
            type="button"
            onClick={handleExport}
            className="inline-flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2 text-xs font-bold text-[#064E3B] hover:bg-emerald-100 cursor-pointer dark:border-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-300"
          >
            <Share2 size={14} />
            <span>مشاركة التقرير عبر واتساب</span>
          </button>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="flex items-center gap-4 rounded-xl border border-slate-200 bg-[#FAF9F6] p-5 dark:border-slate-800 dark:bg-slate-800/50">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-slate-200 bg-white text-[#064E3B] dark:border-slate-700 dark:bg-slate-900 dark:text-emerald-400">
              <Banknote size={24} />
            </div>
            <div>
              <p className="text-xs font-bold text-slate-500">المبلغ الإجمالي المحصل</p>
              <div className="mt-1 text-2xl font-black text-slate-900 font-mono tabular-nums dark:text-slate-100">
                {totalAmount} <span className="text-xs font-bold text-slate-500">ريال</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-4 rounded-xl border border-slate-200 bg-[#FAF9F6] p-5 dark:border-slate-800 dark:bg-slate-800/50">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-slate-200 bg-white text-[#C5A46D] dark:border-slate-700 dark:bg-slate-900">
              <Users size={24} />
            </div>
            <div>
              <p className="text-xs font-bold text-slate-500">عدد المساهمات (الطلاب والعائلات)</p>
              <div className="mt-1 text-2xl font-black text-slate-900 font-mono tabular-nums dark:text-slate-100">
                {paidCount} <span className="text-xs font-bold text-slate-500">مساهمة</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
