/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * @module src/features/statistics/services/statisticsAdapter
 * محول الإحصاءات والترتيب والمتابعة الموحد (Single Source of Truth Adapter).
 * يستخرج بيانات الترتيب للمعايير السبعة (للطلاب والحلقات) وبيانات الرسوم البيانية
 * للمتابعة الأكاديمية (نصف دائرة + تطور الأوجه)، المواظبة (مقارنة الحلقات + كستريك الطالب)،
 * والسلوك (أيام الخصومات والملاحظات فقط) عبر نطاقات اليوم / الأسبوع / الدورة / السنة.
 */

import type {
  AttendanceRecord,
  AttendanceStatus,
  Circle,
  HolidayEntry,
  MonthArchive,
  Student,
  Teacher,
} from '../../../types';
import {
  enumerateIsoDates,
  formatLocalDate,
  getSchoolWeeksInMonth,
  inferStartDateFromAttendance,
  isCycleWorkingDay,
} from '../../../core/engines/calendar';
import {
  evaluateStudentUnifiedPeriod,
  evaluateUnifiedCohortCircles,
  getUnifiedPenaltiesSignature,
  type EvaluateUnifiedScopeContext,
  type EvaluateUnifiedScopeOptions,
  type UnifiedBehaviorEvent,
  type UnifiedRankingCriterion,
  type UnifiedStudentPeriodEvaluation,
} from '../../../core/engines/scoring';
import type {
  AcademicTimeSeriesPoint,
  BehaviorChartEventPoint,
  CircleAttendanceComparisonPoint,
  CohortCalculationMode,
  CycleDirectoryEntry,
  RankedCircleRow,
  RankedStudentRow,
  SemiDonutTrackSegment,
  StatisticsComputedDataset,
  StatisticsTimeScope,
  StudentStreakPoint,
} from '../types';

export const RANKING_CRITERIA_OPTIONS: Array<{
  id: UnifiedRankingCriterion;
  label: string;
  shortLabel: string;
}> = [
  { id: 'overall', label: 'الأداء العام', shortLabel: 'الأداء العام' },
  { id: 'academic', label: 'الأداء الأكاديمي العام', shortLabel: 'الأكاديمي العام' },
  { id: 'mem', label: 'الأداء الأكاديمي - الحفظ', shortLabel: 'الحفظ' },
  { id: 'cum', label: 'الأداء الأكاديمي - التراكمي', shortLabel: 'التراكمي' },
  { id: 'rev', label: 'الأداء الأكاديمي - المراجعة', shortLabel: 'المراجعة' },
  { id: 'behavior', label: 'السلوك والانضباط', shortLabel: 'السلوك' },
  { id: 'attendance', label: 'المواظبة والحضور', shortLabel: 'المواظبة' },
];

export function getCriterionLabel(criterion: UnifiedRankingCriterion): string {
  return RANKING_CRITERIA_OPTIONS.find((c) => c.id === criterion)?.label || 'الأداء العام';
}

export function getStudentScoreForCriterion(
  ev: UnifiedStudentPeriodEvaluation,
  criterion: UnifiedRankingCriterion,
): number {
  switch (criterion) {
    case 'overall':
      return ev.overall ?? -1;
    case 'academic':
      return ev.academicScore ?? -1;
    case 'mem':
      return ev.memScore ?? -1;
    case 'cum':
      return ev.cumScore ?? -1;
    case 'rev':
      return ev.revScore ?? -1;
    case 'behavior':
      return ev.behaviorScore;
    case 'attendance':
      return ev.attendanceScore ?? -1;
  }
}

export function buildUnifiedScopeOptions(params: {
  scope: StatisticsTimeScope;
  selectedDate: string;
  selectedYear: number;
  selectedMonth: number;
  selectedWeek: number;
  isCycleMode: boolean;
  selectedCycleEntry: CycleDirectoryEntry | null;
  cyclesInSelectedYear: CycleDirectoryEntry[];
  holidays: HolidayEntry[];
}): EvaluateUnifiedScopeOptions {
  const {
    scope,
    selectedDate,
    selectedYear,
    selectedMonth,
    selectedWeek,
    isCycleMode,
    selectedCycleEntry,
    cyclesInSelectedYear,
    holidays,
  } = params;

  const mappedPeriod: EvaluateUnifiedScopeOptions['period'] =
    scope === 'day' ? 'daily' : scope === 'cycle' ? 'month' : scope;

  if (scope === 'day') {
    return {
      period: 'daily',
      date: selectedDate,
      year: selectedYear,
      month: selectedMonth,
      week: selectedWeek,
      cycle: selectedCycleEntry?.cycle || null,
      cycles: cyclesInSelectedYear.map((e) => e.cycle),
      holidays,
    };
  }

  if (isCycleMode) {
    return {
      period: mappedPeriod,
      year: selectedYear,
      month: selectedMonth,
      week: selectedWeek,
      cycle: selectedCycleEntry?.cycle || null,
      cycleId: selectedCycleEntry?.cycle.id,
      cycles: cyclesInSelectedYear.map((e) => e.cycle),
      cycleWeeks: selectedCycleEntry?.weeks,
      archive: selectedCycleEntry?.archive || null,
      holidays,
    };
  }

  return {
    period: mappedPeriod,
    year: selectedYear,
    month: selectedMonth,
    week: selectedWeek,
    holidays,
  };
}

function formatScopeArabicLabel(params: {
  scope: StatisticsTimeScope;
  selectedDate: string;
  selectedYear: number;
  selectedMonth: number;
  selectedWeek: number;
  isCycleMode: boolean;
  selectedCycleEntry: CycleDirectoryEntry | null;
}): string {
  const { scope, selectedDate, selectedYear, selectedWeek, selectedCycleEntry } = params;
  if (scope === 'day') return `يوم ${selectedDate}`;
  if (scope === 'year') return `السنة ${selectedYear}`;
  const baseName = selectedCycleEntry?.cycle.name || 'الدورة الأكاديمية';
  if (scope === 'week') {
    return `الأسبوع ${selectedWeek} · ${baseName}`;
  }
  return `${baseName} (${selectedYear})`;
}

function assignDenseTieRanks<T>(
  sortedItems: T[],
  getScore: (item: T) => number,
  getId: (item: T) => string,
): { ranks: Map<string, number>; tiedIds: Set<string> } {
  const ranks = new Map<string, number>();
  const scoreCounts = new Map<number, number>();
  for (const item of sortedItems) {
    const s = getScore(item);
    scoreCounts.set(s, (scoreCounts.get(s) || 0) + 1);
  }
  const tiedIds = new Set<string>();
  let currentRank = 1;
  for (let i = 0; i < sortedItems.length; i++) {
    const s = getScore(sortedItems[i]);
    if (i > 0 && s !== getScore(sortedItems[i - 1])) {
      currentRank = i + 1;
    }
    const id = getId(sortedItems[i]);
    ranks.set(id, currentRank);
    if ((scoreCounts.get(s) || 0) > 1 && s >= 0) {
      tiedIds.add(id);
    }
  }
  return { ranks, tiedIds };
}

export function computeStatisticsDataset(params: {
  students: Student[];
  circles: Circle[];
  teachers: Teacher[];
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
  timePeriodFilter: 'all' | 'عصر' | 'مغرب';
  rankingScope: 'all' | 'period';
  rankCriterion: UnifiedRankingCriterion;
  circleCalcMode: CohortCalculationMode;
  activeUserRole?: 'teacher' | 'supervisor';
  activeUserTeacherId?: string;
  activeTrackingYear?: number;
  activeTrackingMonth?: number;
  globalCircleSettings?: any;
  getCircleTracks?: (circleId: string) => any;
  getCircleGeneralSettings?: (circleId: string) => any;
  manualTrackingEnabled?: boolean;
}): StatisticsComputedDataset {
  const {
    students,
    circles,
    teachers,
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
  } = params;

  const evalCtx: EvaluateUnifiedScopeContext = {
    attendanceRecords,
    archives,
    holidays,
    globalCircleSettings,
    getCircleTracks,
    getCircleGeneralSettings,
    activeTrackingYear,
    activeTrackingMonth,
    manualTrackingEnabled,
  };

  const scopeOptions = buildUnifiedScopeOptions({
    scope,
    selectedDate,
    selectedYear,
    selectedMonth,
    selectedWeek,
    isCycleMode,
    selectedCycleEntry,
    cyclesInSelectedYear,
    holidays,
  });

  // Resolve active students source respecting archives in closed cycles / months
  let baseStudents: Student[] = students;
  if (isCycleMode) {
    if (scope === 'year') {
      const map = new Map<string, Student>();
      if (cyclesInSelectedYear.some((e) => e.isActive)) {
        students.forEach((s) => map.set(s.id, s));
      }
      cyclesInSelectedYear.forEach((e) => {
        if (e.archive?.studentsSnapshot?.length) {
          e.archive.studentsSnapshot.forEach((s) => {
            if (!map.has(s.id)) map.set(s.id, s);
          });
        }
      });
      baseStudents = Array.from(map.values());
    } else if (selectedCycleEntry?.archive?.studentsSnapshot?.length) {
      baseStudents = selectedCycleEntry.archive.studentsSnapshot;
    }
  } else if (scope !== 'year' && scope !== 'day') {
    const matchedArchive = archives.find((a) => {
      const ay = a.trackingYear;
      const am = a.trackingMonth;
      return Number(ay) === Number(selectedYear) && Number(am) === Number(selectedMonth);
    });
    if (matchedArchive?.studentsSnapshot?.length) {
      const isLiveCurrent =
        Number(selectedYear) === Number(activeTrackingYear) &&
        Number(selectedMonth) === Number(activeTrackingMonth);
      if (!isLiveCurrent) {
        baseStudents = matchedArchive.studentsSnapshot;
      }
    }
  }

  const activeStudents = baseStudents.filter(
    (s) =>
      s &&
      !s.isDeleted &&
      s.status !== 'inactive' &&
      s.enrollmentStatus !== 'discontinued' &&
      (rankingScope === 'all' || timePeriodFilter === 'all' || s.period === timePeriodFilter),
  );

  const scopedCircles =
    rankingScope === 'all' || timePeriodFilter === 'all'
      ? circles.filter((c) => !c.isDeleted)
      : circles.filter((c) => !c.isDeleted && c.period === timePeriodFilter);

  const visibleCirclesForUser =
    activeUserRole === 'teacher' && activeUserTeacherId
      ? scopedCircles.filter((c) => c.teacherId === activeUserTeacherId)
      : scopedCircles;

  const visibleCircleIds = new Set(visibleCirclesForUser.map((c) => c.id));
  const circleNameMap = new Map(circles.map((c) => [c.id, c.name]));
  const teacherNameMap = new Map(teachers.map((t) => [t.id, t.fullName || t.name || 'غير محدد']));

  const evaluationsByStudentId = new Map<string, UnifiedStudentPeriodEvaluation>();
  const behaviorEventsByStudentId = new Map<string, UnifiedBehaviorEvent[]>();

  for (const s of activeStudents) {
    const ev = evaluateStudentUnifiedPeriod(evalCtx, s, scopeOptions);
    evaluationsByStudentId.set(s.id, ev);
    behaviorEventsByStudentId.set(s.id, ev.behaviorEvents);
  }

  const rankingStudentsPool =
    activeUserRole === 'teacher'
      ? activeStudents.filter((s) => s.circleId && visibleCircleIds.has(s.circleId))
      : activeStudents;

  // Build rank maps across all 7 criteria
  const criteriaList: UnifiedRankingCriterion[] = [
    'overall',
    'academic',
    'mem',
    'cum',
    'rev',
    'behavior',
    'attendance',
  ];

  const rankMapsByCriterion = {} as Record<UnifiedRankingCriterion, Map<string, number>>;
  for (const crit of criteriaList) {
    const sorted = [...rankingStudentsPool].sort((a, b) => {
      const evA = evaluationsByStudentId.get(a.id)!;
      const evB = evaluationsByStudentId.get(b.id)!;
      const diff = getStudentScoreForCriterion(evB, crit) - getStudentScoreForCriterion(evA, crit);
      if (diff !== 0) return diff;
      if (crit === 'mem') return (evB.totalMemAmount || 0) - (evA.totalMemAmount || 0);
      if (crit === 'cum') return (evB.totalCumAmount || 0) - (evA.totalCumAmount || 0);
      if (crit === 'rev') return (evB.totalRevAmount || 0) - (evA.totalRevAmount || 0);
      return (evB.overall ?? -1) - (evA.overall ?? -1);
    });
    rankMapsByCriterion[crit] = assignDenseTieRanks(
      sorted,
      (s) => getStudentScoreForCriterion(evaluationsByStudentId.get(s.id)!, crit),
      (s) => s.id,
    ).ranks;
  }

  const studentRows: RankedStudentRow[] = [...rankingStudentsPool]
    .sort((a, b) => {
      const rA = rankMapsByCriterion[rankCriterion].get(a.id) || 9999;
      const rB = rankMapsByCriterion[rankCriterion].get(b.id) || 9999;
      if (rA !== rB) return rA - rB;
      return (a.fullName || '').localeCompare(b.fullName || '', 'ar');
    })
    .map((s) => {
      const ev = evaluationsByStudentId.get(s.id)!;
      const scoresByCriterion: Record<UnifiedRankingCriterion, number> = {
        overall: ev.overall ?? -1,
        academic: ev.academicScore ?? -1,
        mem: ev.memScore ?? -1,
        cum: ev.cumScore ?? -1,
        rev: ev.revScore ?? -1,
        behavior: ev.behaviorScore,
        attendance: ev.attendanceScore ?? -1,
      };
      const ranksByCriterion: Record<UnifiedRankingCriterion, number> = {
        overall: rankMapsByCriterion.overall.get(s.id) || 1,
        academic: rankMapsByCriterion.academic.get(s.id) || 1,
        mem: rankMapsByCriterion.mem.get(s.id) || 1,
        cum: rankMapsByCriterion.cum.get(s.id) || 1,
        rev: rankMapsByCriterion.rev.get(s.id) || 1,
        behavior: rankMapsByCriterion.behavior.get(s.id) || 1,
        attendance: rankMapsByCriterion.attendance.get(s.id) || 1,
      };
      return {
        student: s,
        circleName: circleNameMap.get(s.circleId || '') || 'غير مسجل بحلقة',
        evaluation: ev,
        scoresByCriterion,
        ranksByCriterion,
        activeScore: scoresByCriterion[rankCriterion],
        activeRank: ranksByCriterion[rankCriterion],
      };
    });

  // Evaluate Circles via unified cohort aggregation
  const circleEvaluations = evaluateUnifiedCohortCircles({
    circles: visibleCirclesForUser,
    students: activeStudents,
    evaluationsByStudentId,
  });

  const getCircleSortScore = (cEv: (typeof circleEvaluations)[number]) =>
    circleCalcMode === 'attendees_only'
      ? cEv.attendeesOnly[rankCriterion]
      : cEv.allStudents[rankCriterion];

  const sortedCircleEvs = [...circleEvaluations].sort((a, b) => {
    const diff = getCircleSortScore(b) - getCircleSortScore(a);
    if (diff !== 0) return diff;
    return a.circleName.localeCompare(b.circleName, 'ar');
  });

  const circleRankRes = assignDenseTieRanks(
    sortedCircleEvs,
    (c) => getCircleSortScore(c),
    (c) => c.circleId,
  );

  const rowsByCircleId = new Map<string, RankedStudentRow[]>();
  for (const row of studentRows) {
    const cid = row.student.circleId || '';
    const arr = rowsByCircleId.get(cid);
    if (arr) arr.push(row);
    else rowsByCircleId.set(cid, [row]);
  }

  const circleRows: RankedCircleRow[] = sortedCircleEvs.map((cEv) => {
    const circleObj = visibleCirclesForUser.find((c) => c.id === cEv.circleId)!;
    return {
      circle: circleObj,
      teacherName: circleObj.teacherId ? teacherNameMap.get(circleObj.teacherId) || 'غير محدد' : 'غير محدد',
      evaluation: cEv,
      activeScore: getCircleSortScore(cEv),
      allStudentsScore: cEv.allStudents[rankCriterion],
      attendeesOnlyScore: cEv.attendeesOnly[rankCriterion],
      activeRank: circleRankRes.ranks.get(cEv.circleId) || 1,
      isTied: circleRankRes.tiedIds.has(cEv.circleId),
      studentsInCircle: rowsByCircleId.get(cEv.circleId) || [],
    };
  });

  // Summary metrics matching period filter when active
  const summaryStudents =
    timePeriodFilter === 'all'
      ? studentRows
      : studentRows.filter((r) => r.student.period === timePeriodFilter);

  let sumAll = 0;
  let sumAtt = 0;
  let attCnt = 0;
  let memDone = 0;
  let memExpected = 0;
  let cumDone = 0;
  let cumExpected = 0;
  let revDone = 0;
  let revExpected = 0;
  let presentCount = 0;
  let lateCount = 0;
  let excusedCount = 0;
  let absentCount = 0;
  let totalMistakes = 0;
  let behaviorNotesCount = 0;

  for (const r of summaryStudents) {
    const ev = r.evaluation;
    sumAll += ev.overall ?? 0;
    if (ev.hasData && ev.overall !== null) {
      sumAtt += ev.overall;
      attCnt++;
    }
    memDone += ev.totalMemAmount;
    memExpected += ev.totalMemTarget;
    cumDone += ev.totalCumAmount;
    cumExpected += ev.totalCumTarget;
    revDone += ev.totalRevAmount;
    revExpected += ev.totalRevTarget;
    presentCount += ev.purePresentCount;
    lateCount += ev.lateCount;
    excusedCount += ev.excusedCount;
    absentCount += ev.absentCount;
    totalMistakes += ev.totalMistakes;
    behaviorNotesCount += ev.behaviorEvents.length;
  }

  const supervisorsCount = teachers.filter((t) => !t.isDeleted && (t.role === 'supervisor' || t.role === 'admin')).length;
  const regularTeachersCount = teachers.filter((t) => !t.isDeleted && (t.role === 'teacher' || !t.role)).length;

  return {
    scopeLabel: formatScopeArabicLabel({
      scope,
      selectedDate,
      selectedYear,
      selectedMonth,
      selectedWeek,
      isCycleMode,
      selectedCycleEntry,
    }),
    studentRows,
    circleRows,
    summary: {
      studentsCount: summaryStudents.length,
      circlesCount: visibleCirclesForUser.length,
      teachersCount: activeUserRole === 'teacher' ? 1 : regularTeachersCount,
      supervisorsCount: activeUserRole === 'teacher' ? 0 : supervisorsCount,
      avgAllStudents: summaryStudents.length > 0 ? Math.round(sumAll / summaryStudents.length) : 0,
      avgAttendeesOnly: attCnt > 0 ? Math.round(sumAtt / attCnt) : 0,
      memDone: Math.round(memDone * 10) / 10,
      memExpected: Math.round(memExpected * 10) / 10,
      cumDone: Math.round(cumDone * 10) / 10,
      cumExpected: Math.round(cumExpected * 10) / 10,
      revDone: Math.round(revDone * 10) / 10,
      revExpected: Math.round(revExpected * 10) / 10,
      presentCount,
      lateCount,
      excusedCount,
      absentCount,
      totalMistakes,
      behaviorNotesCount,
    },
    evaluationsByStudentId,
    behaviorEventsByStudentId,
  };
}

/**
 * استخراج بيانات نصف الدائرة البيانية للمسارات الثلاثة (الحفظ، التراكمي، المراجعة)
 */
export function buildAcademicSemiDonutData(params: {
  studentRows: RankedStudentRow[];
  filterCircleId: string;
  filterStudentId: string;
  calcMode: CohortCalculationMode;
}): {
  segments: SemiDonutTrackSegment[];
  totalDoneFaces: number;
  totalExpectedFaces: number;
  overallCompletionPct: number;
  overallAcademicScore: number;
} {
  const { studentRows, filterCircleId, filterStudentId, calcMode } = params;

  const filtered = studentRows.filter((row) => {
    if (filterCircleId !== 'all' && row.student.circleId !== filterCircleId) return false;
    if (filterStudentId !== 'all' && row.student.id !== filterStudentId) return false;
    if (calcMode === 'attendees_only' && !row.evaluation.hasData) return false;
    return true;
  });

  let memDone = 0;
  let memExp = 0;
  let memMistakes = 0;
  let memScoreSum = 0;
  let memScoreCnt = 0;

  let cumDone = 0;
  let cumExp = 0;
  let cumMistakes = 0;
  let cumScoreSum = 0;
  let cumScoreCnt = 0;

  let revDone = 0;
  let revExp = 0;
  let revMistakes = 0;
  let revScoreSum = 0;
  let revScoreCnt = 0;

  let acadSum = 0;
  let acadCnt = 0;

  for (const r of filtered) {
    const ev = r.evaluation;
    memDone += ev.totalMemAmount;
    memExp += ev.totalMemTarget;
    memMistakes += ev.memMistakes;
    if (ev.memScore !== null) {
      memScoreSum += ev.memScore;
      memScoreCnt++;
    }

    cumDone += ev.totalCumAmount;
    cumExp += ev.totalCumTarget;
    cumMistakes += ev.cumMistakes;
    if (ev.cumScore !== null) {
      cumScoreSum += ev.cumScore;
      cumScoreCnt++;
    }

    revDone += ev.totalRevAmount;
    revExp += ev.totalRevTarget;
    revMistakes += ev.revMistakes;
    if (ev.revScore !== null) {
      revScoreSum += ev.revScore;
      revScoreCnt++;
    }

    if (ev.academicScore !== null) {
      acadSum += ev.academicScore;
      acadCnt++;
    } else if (calcMode === 'all_students') {
      acadCnt++;
    }
  }

  const r1 = (n: number) => Math.round(n * 10) / 10;
  const pct = (done: number, exp: number) =>
    exp > 0 ? Math.min(100, Math.round((done / exp) * 100)) : done > 0 ? 100 : 0;

  const segments: SemiDonutTrackSegment[] = [
    {
      key: 'mem',
      name: 'الحفظ الجديد',
      facesDone: r1(memDone),
      facesExpected: r1(memExp),
      completionPct: pct(memDone, memExp),
      score: memScoreCnt > 0 ? Math.round(memScoreSum / memScoreCnt) : null,
      mistakes: memMistakes,
      fill: '#064E3B',
    },
    {
      key: 'cum',
      name: 'التراكمي والتثبيت',
      facesDone: r1(cumDone),
      facesExpected: r1(cumExp),
      completionPct: pct(cumDone, cumExp),
      score: cumScoreCnt > 0 ? Math.round(cumScoreSum / cumScoreCnt) : null,
      mistakes: cumMistakes,
      fill: '#C5A46D',
    },
    {
      key: 'rev',
      name: 'المراجعة القديمة',
      facesDone: r1(revDone),
      facesExpected: r1(revExp),
      completionPct: pct(revDone, revExp),
      score: revScoreCnt > 0 ? Math.round(revScoreSum / revScoreCnt) : null,
      mistakes: revMistakes,
      fill: '#0F172A',
    },
  ];

  const totalDoneFaces = r1(memDone + cumDone + revDone);
  const totalExpectedFaces = r1(memExp + cumExp + revExp);
  const overallCompletionPct = pct(totalDoneFaces, totalExpectedFaces);
  const overallAcademicScore = acadCnt > 0 ? Math.round(acadSum / acadCnt) : overallCompletionPct;

  return {
    segments,
    totalDoneFaces,
    totalExpectedFaces,
    overallCompletionPct,
    overallAcademicScore,
  };
}

/**
 * استخراج السلسلة الزمنية للأداء الأكاديمي (الأوجه والنسب) حسب النطاق المختار.
 */
export function buildAcademicTimeSeries(params: {
  students: Student[];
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
  filterCircleId: string;
  filterStudentId: string;
  calcMode: CohortCalculationMode;
  globalCircleSettings?: any;
  getCircleTracks?: (circleId: string) => any;
  getCircleGeneralSettings?: (circleId: string) => any;
}): AcademicTimeSeriesPoint[] {
  const {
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
  } = params;

  const evalCtx: EvaluateUnifiedScopeContext = {
    attendanceRecords,
    archives,
    holidays,
    globalCircleSettings,
    getCircleTracks,
    getCircleGeneralSettings,
  };

  const cohort = students.filter((s) => {
    if (!s || s.isDeleted || s.status === 'inactive' || s.enrollmentStatus === 'discontinued') return false;
    if (filterCircleId !== 'all' && s.circleId !== filterCircleId) return false;
    if (filterStudentId !== 'all' && s.id !== filterStudentId) return false;
    return true;
  });

  const aggregateBucket = (label: string, subLabel: string | undefined, opts: EvaluateUnifiedScopeOptions, overrideStudents?: Student[], overrideAtt?: AttendanceRecord[]): AcademicTimeSeriesPoint => {
    const bucketStudents = (overrideStudents || cohort).filter((s) => {
      if (!s || s.isDeleted || s.status === 'inactive' || s.enrollmentStatus === 'discontinued') return false;
      if (filterCircleId !== 'all' && s.circleId !== filterCircleId) return false;
      if (filterStudentId !== 'all' && s.id !== filterStudentId) return false;
      return true;
    });
    const bucketCtx = overrideAtt ? { ...evalCtx, attendanceRecords: overrideAtt } : evalCtx;

    let memDone = 0;
    let memExpected = 0;
    let cumDone = 0;
    let cumExpected = 0;
    let revDone = 0;
    let revExpected = 0;

    for (const st of bucketStudents) {
      const ev = evaluateStudentUnifiedPeriod(bucketCtx, st, opts);
      if (calcMode === 'attendees_only' && !ev.hasData) continue;
      memDone += ev.totalMemAmount;
      memExpected += ev.totalMemTarget;
      cumDone += ev.totalCumAmount;
      cumExpected += ev.totalCumTarget;
      revDone += ev.totalRevAmount;
      revExpected += ev.totalRevTarget;
    }

    const r1 = (n: number) => Math.round(n * 10) / 10;
    const pct = (d: number, e: number) => (e > 0 ? Math.min(100, Math.round((d / e) * 100)) : d > 0 ? 100 : 0);
    const totalDone = r1(memDone + cumDone + revDone);
    const totalExpected = r1(memExpected + cumExpected + revExpected);

    return {
      label,
      subLabel,
      memDone: r1(memDone),
      memExpected: r1(memExpected),
      cumDone: r1(cumDone),
      cumExpected: r1(cumExpected),
      revDone: r1(revDone),
      revExpected: r1(revExpected),
      totalDone,
      totalExpected,
      completionPct: pct(totalDone, totalExpected),
      memPct: pct(memDone, memExpected),
      cumPct: pct(cumDone, cumExpected),
      revPct: pct(revDone, revExpected),
    };
  };

  if (scope === 'day') {
    return [
      aggregateBucket(selectedDate, 'التقييم اليومي', {
        period: 'daily',
        date: selectedDate,
        cycle: selectedCycleEntry?.cycle || null,
        holidays,
      }),
    ];
  }

  if (scope === 'week') {
    let weekDates: string[] = [];
    if (isCycleMode && selectedCycleEntry) {
      const targetWk =
        selectedCycleEntry.weeks.find((w) => w.weekNumber === selectedWeek) ||
        selectedCycleEntry.weeks[0];
      weekDates = targetWk?.schoolDates || [];
    } else {
      const startD = inferStartDateFromAttendance(attendanceRecords);
      const weeks = getSchoolWeeksInMonth(selectedYear, selectedMonth, startD);
      const targetWk = weeks.find((w) => w.weekNum === selectedWeek) || weeks[0];
      if (targetWk) {
        weekDates = enumerateIsoDates(formatLocalDate(targetWk.start), formatLocalDate(targetWk.end)).filter((d) =>
          isCycleWorkingDay(d, holidays),
        );
      }
    }

    const dayNames = ['الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
    return weekDates.map((d) => {
      const [yy, mm, dd] = d.split('-').map(Number);
      const dayLabel = dayNames[new Date(yy, mm - 1, dd).getDay()] || d;
      return aggregateBucket(
        dayLabel,
        d,
        {
          period: 'daily',
          date: d,
          cycle: selectedCycleEntry?.cycle || null,
          holidays,
        },
        selectedCycleEntry?.archive?.studentsSnapshot,
        selectedCycleEntry?.archive?.attendanceSnapshot,
      );
    });
  }

  if (scope === 'cycle') {
    if (isCycleMode && selectedCycleEntry) {
      return selectedCycleEntry.weeks.map((wk) =>
        aggregateBucket(
          `أسبوع ${wk.weekNumber}`,
          `${wk.startDate} → ${wk.endDate}`,
          {
            period: 'week',
            week: wk.weekNumber,
            cycle: selectedCycleEntry.cycle,
            cycleWeeks: selectedCycleEntry.weeks,
            archive: selectedCycleEntry.archive || null,
            holidays,
          },
          selectedCycleEntry.archive?.studentsSnapshot,
          selectedCycleEntry.archive?.attendanceSnapshot,
        ),
      );
    }

    const weeks = getSchoolWeeksInMonth(selectedYear, selectedMonth);
    return weeks.map((wk) =>
      aggregateBucket(`أسبوع ${wk.weekNum}`, undefined, {
        period: 'week',
        year: selectedYear,
        month: selectedMonth,
        week: wk.weekNum,
        holidays,
      }),
    );
  }

  // Year scope -> Cycles ordered oldest-to-newest
  if (cyclesInSelectedYear.length > 0) {
    return cyclesInSelectedYear.map((entry) =>
      aggregateBucket(
        entry.cycle.name,
        `${entry.cycle.startDate}`,
        {
          period: 'month',
          cycle: entry.cycle,
          cycleWeeks: entry.weeks,
          archive: entry.archive || null,
          holidays,
        },
        entry.archive?.studentsSnapshot,
        entry.archive?.attendanceSnapshot,
      ),
    );
  }

  return [];
}

/**
 * استخراج بيانات مقارنة المواظبة بين الحلقات (عند عدم اختيار طالب محدد)
 */
export function buildMultiCircleAttendanceData(params: {
  circleRows: RankedCircleRow[];
  filterCircleId: string;
}): CircleAttendanceComparisonPoint[] {
  const { circleRows, filterCircleId } = params;
  return circleRows
    .filter((row) => filterCircleId === 'all' || row.circle.id === filterCircleId)
    .map((row) => {
      const ev = row.evaluation;
      const total = ev.presentCount + ev.lateCount + ev.excusedCount + ev.absentCount;
      return {
        circleId: row.circle.id,
        circleName: row.circle.name,
        present: ev.presentCount,
        late: ev.lateCount,
        excused: ev.excusedCount,
        absent: ev.absentCount,
        attendanceRate: ev.allStudents.attendance,
        totalEvaluatedDays: total,
      };
    });
}

const ATTENDANCE_STATUS_LABEL: Record<AttendanceStatus, string> = {
  present: 'حاضر',
  late: 'متأخر',
  excused: 'غائب بعذر',
  absent: 'غائب',
};

/**
 * استخراج بيانات كستريك (Streak Chart) لمواظبة طالب محدد عبر الأيام الزمنية
 */
export function buildStudentAttendanceStreakData(
  evaluation: UnifiedStudentPeriodEvaluation | undefined,
): {
  points: StudentStreakPoint[];
  currentStreak: number;
  longestStreak: number;
} {
  if (!evaluation || evaluation.attendanceTimeline.length === 0) {
    return { points: [], currentStreak: 0, longestStreak: 0 };
  }

  let streak = 0;
  let longest = 0;
  const points: StudentStreakPoint[] = evaluation.attendanceTimeline.map((pt) => {
    if (pt.status === 'present' || pt.status === 'late') {
      streak += 1;
      if (streak > longest) longest = streak;
    } else if (pt.status === 'absent') {
      streak = 0;
    }
    const parts = pt.date.split('-');
    const shortDate = parts.length === 3 ? `${parts[2]}/${parts[1]}` : pt.date;
    return {
      date: pt.date,
      shortDate,
      status: pt.status,
      statusLabel: ATTENDANCE_STATUS_LABEL[pt.status],
      score: pt.score,
      streakCount: streak,
      note: pt.note,
    };
  });

  return {
    points,
    currentStreak: streak,
    longestStreak: longest,
  };
}

/**
 * استخراج أحداث السلوك لأيام الخصومات والملاحظات الفعلية فقط (دون عرض الأيام الفارغة).
 */
export function buildBehaviorEventDaysData(params: {
  studentRows: RankedStudentRow[];
  filterCircleId: string;
  filterStudentId: string;
}): {
  events: BehaviorChartEventPoint[];
  totalDeductions: number;
  totalAdditions: number;
  deductionEventsCount: number;
  affectedStudentsCount: number;
} {
  const { studentRows, filterCircleId, filterStudentId } = params;
  const filtered = studentRows.filter((row) => {
    if (filterCircleId !== 'all' && row.student.circleId !== filterCircleId) return false;
    if (filterStudentId !== 'all' && row.student.id !== filterStudentId) return false;
    return true;
  });

  const allEvents: BehaviorChartEventPoint[] = [];
  const affectedStudents = new Set<string>();
  let totalDeductions = 0;
  let totalAdditions = 0;
  let deductionEventsCount = 0;

  for (const row of filtered) {
    for (const ev of row.evaluation.behaviorEvents) {
      const parts = ev.date.split('-');
      const shortDate = parts.length === 3 ? `${parts[2]}/${parts[1]}` : ev.date;
      if (ev.delta < 0) {
        totalDeductions += Math.abs(ev.delta);
        deductionEventsCount++;
      } else if (ev.delta > 0) {
        totalAdditions += ev.delta;
      }
      affectedStudents.add(row.student.id);
      allEvents.push({
        id: `${row.student.id}_${ev.id}`,
        date: ev.date,
        shortDate,
        studentId: row.student.id,
        studentName: row.student.fullName,
        circleName: row.circleName,
        title: ev.title,
        description: ev.description,
        type: ev.type,
        delta: ev.delta,
        absDelta: Math.abs(ev.delta),
        scoreAfter: ev.scoreAfter,
      });
    }
  }

  allEvents.sort((a, b) => a.date.localeCompare(b.date));

  return {
    events: allEvents,
    totalDeductions: Math.round(totalDeductions * 10) / 10,
    totalAdditions: Math.round(totalAdditions * 10) / 10,
    deductionEventsCount,
    affectedStudentsCount: affectedStudents.size,
  };
}

export function getPenaltiesRevisionKey(): string {
  return getUnifiedPenaltiesSignature();
}
