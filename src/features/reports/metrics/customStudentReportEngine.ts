/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * @module src/features/reports/metrics/customStudentReportEngine
 * محرك حساب التقرير الإحصائي الثالث: "تقرير أداء وتقييم الطلاب المخصص".
 * يعتمد بالكامل على الدالة المركزية الموحدة `evaluateStudentUnifiedPeriod`
 * وأوزان `loadUnifiedPenaltiesSettings` من `src/core/engines/scoring/unifiedEvaluation.ts`
 * كمصدر حقيقة واحد (Single Source of Truth) دون تكرار أي معادلة حسابية.
 */

import type {
  AcademicCycle,
  AttendanceRecord,
  Circle,
  CycleWeek,
  HolidayEntry,
  MonthArchive,
  Student,
  Teacher,
  TrackDefinition,
} from '../../../types';
import {
  formatLocalDate,
  generateCycleWeeks,
  getArchiveActualYear,
  getCycleActualYear,
  migrateLegacyArchivesAndCycles,
  normalizeIsoDateOnly,
  sortCyclesOldestFirst,
} from '../../../core/engines/calendar';
import {
  evaluateStudentUnifiedPeriod,
  loadUnifiedPenaltiesSettings,
  type EvaluateUnifiedScopeContext,
  type UnifiedBehaviorEvent,
  type UnifiedPenaltiesSettings,
  type UnifiedStudentPeriodEvaluation,
} from '../../../core/engines/scoring/unifiedEvaluation';

export type CustomReportTimeMode = 'cycles_weeks' | 'date_range';

export type CustomReportSortBy =
  | 'overall'
  | 'academic'
  | 'totalPages'
  | 'attendance'
  | 'behavior'
  | 'name';

export interface CycleWeeksSelection {
  cycleId: string;
  selectedWeeks: number[];
}

export interface ResolvedReportCycleEntry {
  cycle: AcademicCycle;
  archive?: MonthArchive;
  actualYear: number;
  weeks: CycleWeek[];
  isActive: boolean;
}

export interface CustomStudentReportConfig {
  timeMode: CustomReportTimeMode;
  cycleSelections: CycleWeeksSelection[];
  startDate: string;
  endDate: string;
  selectedCircleIds: string[];

  // المحاور الرئيسية للتقييم
  includeOverallScore: boolean;
  includeAcademic: boolean;
  includeAttendance: boolean;
  includeBehavior: boolean;

  // تخصيص المسارات الفرعية داخل الأداء الأكاديمي
  includeMemorization: boolean;
  includeCumulative: boolean;
  includeReview: boolean;

  // خيارات إظهار الدرجات والأوجه والتفاصيل
  showAcademicScore: boolean;
  showTrackScores: boolean;
  showTrackPages: boolean;
  showTrackTargetPages: boolean;
  showTotalPages: boolean;
  showMistakesCount: boolean;
  showAttendanceCounts: boolean;
  showBehaviorCounts: boolean;

  // تنظيم وترتيب التقرير
  groupByCircle: boolean;
  onlyStudentsWithData: boolean;
  sortBy: CustomReportSortBy;
}

export interface CustomStudentReportRow {
  rank: number;
  studentId: string;
  studentName: string;
  circleId: string;
  circleName: string;
  teacherName: string;
  periodName: string;
  hasData: boolean;

  // الدرجات المحسوبة من المصدر الموحد
  customOverallScore: number | null;
  customAcademicScore: number | null;
  memScore: number | null;
  cumScore: number | null;
  revScore: number | null;
  attendanceScore: number | null;
  behaviorScore: number;

  // الأوجه المنجزة والمستهدفة
  memPages: number;
  memTargetPages: number;
  cumPages: number;
  cumTargetPages: number;
  revPages: number;
  revTargetPages: number;
  selectedTotalPages: number;
  selectedTotalTargetPages: number;

  // الأخطاء
  memMistakes: number;
  cumMistakes: number;
  revMistakes: number;
  selectedTotalMistakes: number;

  // المواظبة والسلوك
  presentCount: number;
  purePresentCount: number;
  lateCount: number;
  absentCount: number;
  excusedCount: number;
  totalScheduledDays: number;
  positiveNotes: number;
  negativeNotes: number;
}

export interface CustomStudentCircleGroup {
  circleId: string;
  circleName: string;
  teacherName: string;
  periodName: string;
  students: CustomStudentReportRow[];
  summary: {
    studentsCount: number;
    avgOverallScore: number;
    avgAcademicScore: number;
    avgMemScore: number;
    avgCumScore: number;
    avgRevScore: number;
    avgAttendanceScore: number;
    avgBehaviorScore: number;
    totalMemPages: number;
    totalMemTargetPages: number;
    totalCumPages: number;
    totalCumTargetPages: number;
    totalRevPages: number;
    totalRevTargetPages: number;
    totalSelectedPages: number;
    totalSelectedTargetPages: number;
    totalSelectedMistakes: number;
    totalPresent: number;
    totalLate: number;
    totalAbsent: number;
    totalExcused: number;
    totalPositiveNotes: number;
    totalNegativeNotes: number;
  };
}

export interface CustomStudentReportDataset {
  timeScopeLabel: string;
  rows: CustomStudentReportRow[];
  circleGroups: CustomStudentCircleGroup[];
  grandSummary: {
    totalStudents: number;
    totalCircles: number;
    avgOverallScore: number;
    avgAcademicScore: number;
    avgMemScore: number;
    avgCumScore: number;
    avgRevScore: number;
    avgAttendanceScore: number;
    avgBehaviorScore: number;
    totalMemPages: number;
    totalMemTargetPages: number;
    totalCumPages: number;
    totalCumTargetPages: number;
    totalRevPages: number;
    totalRevTargetPages: number;
    totalSelectedPages: number;
    totalSelectedTargetPages: number;
    totalSelectedMistakes: number;
    totalPresent: number;
    totalLate: number;
    totalAbsent: number;
    totalExcused: number;
    totalPositiveNotes: number;
    totalNegativeNotes: number;
  };
}

export function createDefaultCustomStudentReportConfig(params: {
  availableCycles: ResolvedReportCycleEntry[];
  circles: Circle[];
  todayIso?: string;
}): CustomStudentReportConfig {
  const { availableCycles, circles, todayIso = formatLocalDate(new Date()) } = params;
  const activeOrLatest =
    availableCycles.find((c) => c.isActive) ||
    availableCycles[availableCycles.length - 1] ||
    null;

  const defaultCycleSelections: CycleWeeksSelection[] = activeOrLatest
    ? [
        {
          cycleId: activeOrLatest.cycle.id,
          selectedWeeks: activeOrLatest.weeks.map((w) => w.weekNumber),
        },
      ]
    : [];

  const startD = activeOrLatest?.cycle.startDate || todayIso;
  const endD = activeOrLatest?.cycle.endDate || todayIso;

  return {
    timeMode: availableCycles.length > 0 ? 'cycles_weeks' : 'date_range',
    cycleSelections: defaultCycleSelections,
    startDate: startD,
    endDate: endD,
    selectedCircleIds: circles.filter((c) => !c.isDeleted).map((c) => c.id),

    includeOverallScore: true,
    includeAcademic: true,
    includeAttendance: true,
    includeBehavior: true,

    includeMemorization: true,
    includeCumulative: true,
    includeReview: true,

    showAcademicScore: true,
    showTrackScores: true,
    showTrackPages: true,
    showTrackTargetPages: false,
    showTotalPages: true,
    showMistakesCount: false,
    showAttendanceCounts: true,
    showBehaviorCounts: false,

    groupByCircle: true,
    onlyStudentsWithData: false,
    sortBy: 'overall',
  };
}

/**
 * استخراج قائمة الدورات المتاحة (الحالية والمؤرشفة) مع أسابيع كل دورة.
 */
export function resolveAvailableReportCycles(params: {
  cycles?: AcademicCycle[];
  activeCycle?: AcademicCycle | null;
  archives?: MonthArchive[];
  holidays?: HolidayEntry[];
}): ResolvedReportCycleEntry[] {
  const { cycles = [], activeCycle = null, archives = [], holidays = [] } = params;
  const { archives: resolvedArchives, cycles: resolvedCycles } =
    migrateLegacyArchivesAndCycles({
      archives: archives || [],
      cycles: cycles || [],
    });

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
}

/**
 * دمج تقييمات متعددة مستخرجة من `evaluateStudentUnifiedPeriod` (مثلاً عبر عدة أسابيع أو عدة دورات)
 * باستخدام نفس أوزان ومعادلات المحرك الموحد (`UnifiedPenaltiesSettings`).
 */
export function mergeUnifiedEvaluations(
  student: Student,
  evaluations: UnifiedStudentPeriodEvaluation[],
  penalties: UnifiedPenaltiesSettings,
): UnifiedStudentPeriodEvaluation {
  if (evaluations.length === 0) {
    return {
      studentId: student.id,
      overall: null,
      academicScore: null,
      memScore: null,
      cumScore: null,
      revScore: null,
      attendanceScore: null,
      behaviorScore: 100,
      avgMistakes: 0,
      presentCount: 0,
      purePresentCount: 0,
      lateCount: 0,
      absentCount: 0,
      excusedCount: 0,
      totalScheduledDays: 0,
      eligibleWorkingDays: 0,
      totalMemAmount: 0,
      totalMemTarget: 0,
      totalCumAmount: 0,
      totalCumTarget: 0,
      totalRevAmount: 0,
      totalRevTarget: 0,
      memMistakes: 0,
      cumMistakes: 0,
      revMistakes: 0,
      totalMistakes: 0,
      positiveNotes: 0,
      negativeNotes: 0,
      netBehaviorPoints: 0,
      behaviorEvents: [],
      attendanceTimeline: [],
      effectiveJoinDate: student.registrationDate?.split('T')[0] || '',
      hasData: false,
      hasAcademicData: false,
      hasAttendanceData: false,
    };
  }

  if (evaluations.length === 1) {
    return evaluations[0];
  }

  let memWeightedSum = 0;
  let memWeightDays = 0;
  let cumWeightedSum = 0;
  let cumWeightDays = 0;
  let revWeightedSum = 0;
  let revWeightDays = 0;

  let totalMemAmount = 0;
  let totalMemTarget = 0;
  let totalCumAmount = 0;
  let totalCumTarget = 0;
  let totalRevAmount = 0;
  let totalRevTarget = 0;

  let memMistakes = 0;
  let cumMistakes = 0;
  let revMistakes = 0;

  let purePresentCount = 0;
  let lateCount = 0;
  let absentCount = 0;
  let excusedCount = 0;
  let eligibleWorkingDays = 0;

  const allBehaviorEvents: UnifiedBehaviorEvent[] = [];
  const attendanceTimelineMap = new Map<string, UnifiedStudentPeriodEvaluation['attendanceTimeline'][number]>();

  for (const ev of evaluations) {
    const evalDaysWeight = Math.max(1, ev.totalScheduledDays || ev.eligibleWorkingDays || 1);

    if (ev.memScore !== null) {
      memWeightedSum += ev.memScore * evalDaysWeight;
      memWeightDays += evalDaysWeight;
    }
    if (ev.cumScore !== null) {
      cumWeightedSum += ev.cumScore * evalDaysWeight;
      cumWeightDays += evalDaysWeight;
    }
    if (ev.revScore !== null) {
      revWeightedSum += ev.revScore * evalDaysWeight;
      revWeightDays += evalDaysWeight;
    }

    totalMemAmount += ev.totalMemAmount;
    totalMemTarget += ev.totalMemTarget;
    totalCumAmount += ev.totalCumAmount;
    totalCumTarget += ev.totalCumTarget;
    totalRevAmount += ev.totalRevAmount;
    totalRevTarget += ev.totalRevTarget;

    memMistakes += ev.memMistakes;
    cumMistakes += ev.cumMistakes;
    revMistakes += ev.revMistakes;

    purePresentCount += ev.purePresentCount;
    lateCount += ev.lateCount;
    absentCount += ev.absentCount;
    excusedCount += ev.excusedCount;
    eligibleWorkingDays += ev.eligibleWorkingDays;

    for (const pt of ev.attendanceTimeline) {
      if (!attendanceTimelineMap.has(pt.date)) {
        attendanceTimelineMap.set(pt.date, pt);
      }
    }
    allBehaviorEvents.push(...ev.behaviorEvents);
  }

  // deduplicate behavior events by id and compute cumulative behavior score from 100
  allBehaviorEvents.sort((a, b) => a.date.localeCompare(b.date));
  const seenBehaviorIds = new Set<string>();
  const dedupBehaviorEvents: UnifiedBehaviorEvent[] = [];
  let runningBeh = 100;
  let positiveNotes = 0;
  let negativeNotes = 0;
  let netBehaviorPoints = 0;

  for (const ev of allBehaviorEvents) {
    if (seenBehaviorIds.has(ev.id)) continue;
    seenBehaviorIds.add(ev.id);
    if (ev.type === 'negative') negativeNotes++;
    else positiveNotes++;
    netBehaviorPoints += ev.delta;
    runningBeh = Math.max(0, Math.min(100, Math.round((runningBeh + ev.delta) * 10) / 10));
    dedupBehaviorEvents.push({ ...ev, scoreAfter: runningBeh });
  }

  const behaviorScore = Math.max(
    0,
    Math.min(100, Math.round((100 + netBehaviorPoints) * 10) / 10),
  );

  const presentCount = purePresentCount + lateCount + excusedCount;
  const totalScheduledDays = purePresentCount + lateCount + absentCount + excusedCount;

  let attendanceScore: number | null = null;
  if (totalScheduledDays > 0) {
    if (absentCount === totalScheduledDays && presentCount === 0) {
      attendanceScore = 0;
    } else {
      attendanceScore = Math.max(
        0,
        Math.min(
          100,
          Math.round(
            (100 -
              absentCount * penalties.penaltyAbsence -
              lateCount * penalties.penaltyLate -
              excusedCount * penalties.penaltyExcused) *
              10,
          ) / 10,
        ),
      );
    }
  }

  const memScore = memWeightDays > 0 ? Math.round(memWeightedSum / memWeightDays) : null;
  const cumScore = cumWeightDays > 0 ? Math.round(cumWeightedSum / cumWeightDays) : null;
  const revScore = revWeightDays > 0 ? Math.round(revWeightedSum / revWeightDays) : null;

  let academicScore: number | null = null;
  let trWSum = 0;
  let trWTot = 0;
  if (memScore !== null) {
    trWSum += memScore * penalties.weightMemorization;
    trWTot += penalties.weightMemorization;
  }
  if (cumScore !== null) {
    trWSum += cumScore * penalties.weightCumulative;
    trWTot += penalties.weightCumulative;
  }
  if (revScore !== null) {
    trWSum += revScore * penalties.weightReview;
    trWTot += penalties.weightReview;
  }
  if (trWTot > 0) {
    academicScore = Math.round(trWSum / trWTot);
  }

  const totalMistakes = memMistakes + cumMistakes + revMistakes;
  const hasAcademicData = academicScore !== null;
  const hasAttendanceData = attendanceScore !== null;
  const hasBehaviorNotes = dedupBehaviorEvents.length > 0;
  const hasData = hasAcademicData || hasAttendanceData || hasBehaviorNotes;

  let overall: number | null = null;
  if (hasData) {
    const sumWeights =
      penalties.weightAcademic + penalties.weightAttendance + penalties.weightBehavior || 100;
    const effAcad = academicScore ?? 0;
    const effAtt = attendanceScore ?? 0;
    overall = Math.max(
      0,
      Math.min(
        100,
        Math.round(
          (effAcad * penalties.weightAcademic +
            effAtt * penalties.weightAttendance +
            behaviorScore * penalties.weightBehavior) /
            sumWeights,
        ),
      ),
    );
  }

  return {
    studentId: student.id,
    overall,
    academicScore,
    memScore,
    cumScore,
    revScore,
    attendanceScore,
    behaviorScore,
    avgMistakes: totalScheduledDays > 0 ? Number((totalMistakes / totalScheduledDays).toFixed(1)) : 0,
    presentCount,
    purePresentCount,
    lateCount,
    absentCount,
    excusedCount,
    totalScheduledDays,
    eligibleWorkingDays,
    totalMemAmount: Math.round(totalMemAmount * 10) / 10,
    totalMemTarget: Math.round(totalMemTarget * 10) / 10,
    totalCumAmount: Math.round(totalCumAmount * 10) / 10,
    totalCumTarget: Math.round(totalCumTarget * 10) / 10,
    totalRevAmount: Math.round(totalRevAmount * 10) / 10,
    totalRevTarget: Math.round(totalRevTarget * 10) / 10,
    memMistakes,
    cumMistakes,
    revMistakes,
    totalMistakes,
    positiveNotes,
    negativeNotes,
    netBehaviorPoints: Math.round(netBehaviorPoints * 10) / 10,
    behaviorEvents: dedupBehaviorEvents,
    attendanceTimeline: Array.from(attendanceTimelineMap.values()).sort((a, b) =>
      a.date.localeCompare(b.date),
    ),
    effectiveJoinDate: evaluations[0]?.effectiveJoinDate || '',
    hasData,
    hasAcademicData,
    hasAttendanceData,
  };
}

/**
 * حساب الدرجة الأكاديمية المخصصة والدرجة الإجمالية المخصصة بناءً على المسارات والمحاور التي اختارها المستخدم،
 * مع الاعتماد على أوزان `UnifiedPenaltiesSettings` المعتمدة في النظام.
 */
export function computeCustomizedPillarScores(
  ev: UnifiedStudentPeriodEvaluation,
  config: CustomStudentReportConfig,
  penalties: UnifiedPenaltiesSettings,
): {
  customAcademicScore: number | null;
  customOverallScore: number | null;
  selectedTotalPages: number;
  selectedTotalTargetPages: number;
  selectedTotalMistakes: number;
} {
  const {
    includeAcademic,
    includeAttendance,
    includeBehavior,
    includeMemorization,
    includeCumulative,
    includeReview,
  } = config;

  // 1. حساب إجمالي الأوجه والأخطاء للمسارات المختارة فقط
  let selectedTotalPages = 0;
  let selectedTotalTargetPages = 0;
  let selectedTotalMistakes = 0;

  if (includeMemorization) {
    selectedTotalPages += ev.totalMemAmount;
    selectedTotalTargetPages += ev.totalMemTarget;
    selectedTotalMistakes += ev.memMistakes;
  }
  if (includeCumulative) {
    selectedTotalPages += ev.totalCumAmount;
    selectedTotalTargetPages += ev.totalCumTarget;
    selectedTotalMistakes += ev.cumMistakes;
  }
  if (includeReview) {
    selectedTotalPages += ev.totalRevAmount;
    selectedTotalTargetPages += ev.totalRevTarget;
    selectedTotalMistakes += ev.revMistakes;
  }

  selectedTotalPages = Math.round(selectedTotalPages * 10) / 10;
  selectedTotalTargetPages = Math.round(selectedTotalTargetPages * 10) / 10;

  // 2. حساب درجة الأداء الأكاديمي للمسارات المحددة بأوزانها الرسمية
  let customAcademicScore: number | null = null;
  if (includeAcademic) {
    if (includeMemorization && includeCumulative && includeReview) {
      customAcademicScore = ev.academicScore;
    } else {
      let wSum = 0;
      let wTot = 0;
      if (includeMemorization && ev.memScore !== null) {
        wSum += ev.memScore * penalties.weightMemorization;
        wTot += penalties.weightMemorization;
      }
      if (includeCumulative && ev.cumScore !== null) {
        wSum += ev.cumScore * penalties.weightCumulative;
        wTot += penalties.weightCumulative;
      }
      if (includeReview && ev.revScore !== null) {
        wSum += ev.revScore * penalties.weightReview;
        wTot += penalties.weightReview;
      }
      if (wTot > 0) {
        customAcademicScore = Math.round(wSum / wTot);
      }
    }
  }

  // 3. حساب الدرجة الإجمالية للمحاور المختارة بأوزانها الرسمية
  let customOverallScore: number | null = null;
  const allThreePillarsAndTracks =
    includeAcademic &&
    includeAttendance &&
    includeBehavior &&
    includeMemorization &&
    includeCumulative &&
    includeReview;

  if (allThreePillarsAndTracks) {
    customOverallScore = ev.overall;
  } else if (ev.hasData) {
    let pillarWeightedSum = 0;
    let pillarWeightsTotal = 0;

    if (includeAcademic) {
      pillarWeightedSum += (customAcademicScore ?? 0) * penalties.weightAcademic;
      pillarWeightsTotal += penalties.weightAcademic;
    }
    if (includeAttendance) {
      pillarWeightedSum += (ev.attendanceScore ?? 0) * penalties.weightAttendance;
      pillarWeightsTotal += penalties.weightAttendance;
    }
    if (includeBehavior) {
      pillarWeightedSum += ev.behaviorScore * penalties.weightBehavior;
      pillarWeightsTotal += penalties.weightBehavior;
    }

    if (pillarWeightsTotal > 0) {
      customOverallScore = Math.max(
        0,
        Math.min(100, Math.round(pillarWeightedSum / pillarWeightsTotal)),
      );
    } else if (includeAcademic && customAcademicScore !== null) {
      customOverallScore = customAcademicScore;
    } else if (includeAttendance && ev.attendanceScore !== null) {
      customOverallScore = Math.round(ev.attendanceScore);
    } else if (includeBehavior) {
      customOverallScore = Math.round(ev.behaviorScore);
    }
  }

  return {
    customAcademicScore,
    customOverallScore,
    selectedTotalPages,
    selectedTotalTargetPages,
    selectedTotalMistakes,
  };
}

/**
 * بناء وصف نصي واضح للنطاق الزمني المختار في التقرير.
 */
export function buildCustomReportTimeScopeLabel(
  config: CustomStudentReportConfig,
  availableCycles: ResolvedReportCycleEntry[],
): string {
  if (config.timeMode === 'date_range') {
    const s = normalizeIsoDateOnly(config.startDate) || config.startDate;
    const e = normalizeIsoDateOnly(config.endDate) || config.endDate;
    return `من ${s} إلى ${e}`;
  }

  const cycleMap = new Map(availableCycles.map((c) => [c.cycle.id, c]));
  const parts: string[] = [];

  for (const sel of config.cycleSelections) {
    if (!sel.selectedWeeks || sel.selectedWeeks.length === 0) continue;
    const entry = cycleMap.get(sel.cycleId);
    if (!entry) continue;
    const sortedW = [...sel.selectedWeeks].sort((a, b) => a - b);
    const totalW = entry.weeks.length;
    if (totalW > 0 && sortedW.length >= totalW) {
      parts.push(`${entry.cycle.name} (كامل الدورة - ${totalW} أسابيع)`);
    } else {
      parts.push(
        `${entry.cycle.name} (الأسابيع: ${sortedW.map((w) => `أسبوع ${w}`).join('، ')})`,
      );
    }
  }

  return parts.length > 0 ? parts.join(' + ') : 'لم يتم تحديد دورة أو أسبوع';
}

/**
 * الدالة الرئيسية لحساب بيانات التقرير المخصص للطلاب (التقرير الإحصائي الثالث).
 */
export function evaluateCustomStudentReport(params: {
  students: Student[];
  circles: Circle[];
  teachers: Teacher[];
  attendanceRecords: AttendanceRecord[];
  archives?: MonthArchive[];
  cycles?: AcademicCycle[];
  activeCycle?: AcademicCycle | null;
  holidays?: HolidayEntry[];
  globalCircleSettings?: any;
  getCircleTracks?: (circleId: string) => TrackDefinition[] | undefined;
  getCircleGeneralSettings?: (circleId: string) => any;
  activeTrackingYear?: number;
  activeTrackingMonth?: number;
  todayIso?: string;
  penaltiesOverride?: Partial<UnifiedPenaltiesSettings>;
  config: CustomStudentReportConfig;
}): CustomStudentReportDataset {
  const {
    students,
    circles,
    teachers,
    attendanceRecords,
    archives = [],
    cycles = [],
    activeCycle = null,
    holidays = [],
    globalCircleSettings,
    getCircleTracks,
    getCircleGeneralSettings,
    activeTrackingYear,
    activeTrackingMonth,
    todayIso = formatLocalDate(new Date()),
    penaltiesOverride,
    config,
  } = params;

  const penalties = loadUnifiedPenaltiesSettings(penaltiesOverride);
  const availableCycles = resolveAvailableReportCycles({
    cycles,
    activeCycle,
    archives,
    holidays,
  });
  const cycleEntryById = new Map(availableCycles.map((c) => [c.cycle.id, c]));

  const evalCtx: EvaluateUnifiedScopeContext = {
    attendanceRecords,
    archives,
    holidays,
    globalCircleSettings,
    getCircleTracks,
    getCircleGeneralSettings,
    activeTrackingYear,
    activeTrackingMonth,
    todayIso,
    penaltiesOverride,
  };

  // تجميع قائمة الطلاب النشطين مع دعم الطلاب الموجودين في لقطات الدورات المؤرشفة المختارة
  const studentMap = new Map<string, Student>();
  for (const s of students) {
    if (s && !s.isDeleted && s.status !== 'inactive' && s.enrollmentStatus !== 'discontinued') {
      studentMap.set(s.id, s);
    }
  }

  if (config.timeMode === 'cycles_weeks') {
    for (const sel of config.cycleSelections) {
      if (!sel.selectedWeeks || sel.selectedWeeks.length === 0) continue;
      const entry = cycleEntryById.get(sel.cycleId);
      if (entry?.archive?.studentsSnapshot) {
        for (const snapS of entry.archive.studentsSnapshot) {
          if (
            snapS &&
            !snapS.isDeleted &&
            snapS.status !== 'inactive' &&
            snapS.enrollmentStatus !== 'discontinued' &&
            !studentMap.has(snapS.id)
          ) {
            studentMap.set(snapS.id, snapS);
          }
        }
      }
    }
  }

  const selectedCircleIdSet = new Set(config.selectedCircleIds);
  const circleMap = new Map(circles.map((c) => [c.id, c]));
  const teacherMap = new Map(
    teachers.map((t) => [t.id, t.fullName || t.name || 'غير محدد']),
  );

  const candidateStudents = Array.from(studentMap.values()).filter((s) =>
    selectedCircleIdSet.size > 0 ? Boolean(s.circleId && selectedCircleIdSet.has(s.circleId)) : true,
  );

  const rawRows: Omit<CustomStudentReportRow, 'rank'>[] = [];

  for (const student of candidateStudents) {
    const evaluations: UnifiedStudentPeriodEvaluation[] = [];

    if (config.timeMode === 'cycles_weeks') {
      const validSelections = config.cycleSelections.filter(
        (sel) => sel.selectedWeeks && sel.selectedWeeks.length > 0 && cycleEntryById.has(sel.cycleId),
      );

      for (const sel of validSelections) {
        const entry = cycleEntryById.get(sel.cycleId)!;
        const uniqueWeeks = Array.from(new Set(sel.selectedWeeks)).sort((a, b) => a - b);
        const isFullCycleSelected =
          entry.weeks.length > 0 &&
          entry.weeks.every((w) => uniqueWeeks.includes(w.weekNumber));

        if (isFullCycleSelected && validSelections.length === 1) {
          // استدعاء مباشر للدورة كاملة من الدالة المركزية الموحدة
          evaluations.push(
            evaluateStudentUnifiedPeriod(evalCtx, student, {
              period: 'month',
              cycle: entry.cycle,
              cycleId: entry.cycle.id,
              cycleWeeks: entry.weeks,
              archive: entry.archive || null,
              holidays,
            }),
          );
        } else {
          // استدعاء الدالة المركزية الموحدة لكل أسبوع محدد داخل الدورة
          for (const wNum of uniqueWeeks) {
            evaluations.push(
              evaluateStudentUnifiedPeriod(evalCtx, student, {
                period: 'week',
                week: wNum,
                cycle: entry.cycle,
                cycleId: entry.cycle.id,
                cycleWeeks: entry.weeks,
                archive: entry.archive || null,
                holidays,
              }),
            );
          }
        }
      }
    } else {
      // نطاق تاريخ مخصص من - إلى عبر الدالة المركزية الموحدة
      const normStart = normalizeIsoDateOnly(config.startDate) || todayIso;
      const normEnd = normalizeIsoDateOnly(config.endDate) || todayIso;
      const effStart = normStart <= normEnd ? normStart : normEnd;
      const effEnd = normStart <= normEnd ? normEnd : normStart;

      // فحص ما إذا كان النطاق الزمني يتقاطع مع دورات مؤرشفة لها snapshots خاصة
      const overlappingArchivedEntries = availableCycles.filter(
        (e) =>
          Boolean(e.archive) &&
          e.cycle.startDate <= effEnd &&
          e.cycle.endDate >= effStart,
      );

      if (overlappingArchivedEntries.length > 0) {
        for (const entry of overlappingArchivedEntries) {
          const clippedWeeks = entry.weeks
            .map((w) => {
              const clippedSchoolDates = w.schoolDates.filter(
                (d) => d >= effStart && d <= effEnd,
              );
              const clippedDates = w.dates.filter((d) => d >= effStart && d <= effEnd);
              return {
                ...w,
                dates: clippedDates,
                schoolDates: clippedSchoolDates,
                startDate: clippedDates[0] || w.startDate,
                endDate: clippedDates[clippedDates.length - 1] || w.endDate,
              };
            })
            .filter((w) => w.schoolDates.length > 0);

          for (const wk of clippedWeeks) {
            evaluations.push(
              evaluateStudentUnifiedPeriod(evalCtx, student, {
                period: 'week',
                week: wk.weekNumber,
                cycle: entry.cycle,
                cycleId: entry.cycle.id,
                cycleWeeks: clippedWeeks,
                archive: entry.archive || null,
                holidays,
              }),
            );
          }
        }

        // إضافة الفترة الحية غير المؤرشفة إن وجدت ضمن النطاق
        const latestArchivedEnd = overlappingArchivedEntries.reduce(
          (maxD, e) => (e.cycle.endDate > maxD ? e.cycle.endDate : maxD),
          '',
        );
        if (effEnd > latestArchivedEnd) {
          const liveStart = effStart > latestArchivedEnd ? effStart : latestArchivedEnd;
          const syntheticLiveCycle: Pick<
            AcademicCycle,
            'id' | 'name' | 'startDate' | 'endDate' | 'createdAt' | 'holidays'
          > = {
            id: '__custom_date_range_live__',
            name: `فترة مخصصة (${liveStart} - ${effEnd})`,
            startDate: liveStart,
            endDate: effEnd,
            createdAt: liveStart,
            holidays,
          };
          evaluations.push(
            evaluateStudentUnifiedPeriod(evalCtx, student, {
              period: 'month',
              cycle: syntheticLiveCycle,
              holidays,
            }),
          );
        }
      } else {
        const syntheticCycle: Pick<
          AcademicCycle,
          'id' | 'name' | 'startDate' | 'endDate' | 'createdAt' | 'holidays'
        > = {
          id: '__custom_date_range__',
          name: `فترة مخصصة (${effStart} - ${effEnd})`,
          startDate: effStart,
          endDate: effEnd,
          createdAt: effStart,
          holidays,
        };
        evaluations.push(
          evaluateStudentUnifiedPeriod(evalCtx, student, {
            period: 'month',
            cycle: syntheticCycle,
            holidays,
          }),
        );
      }
    }

    const mergedEv = mergeUnifiedEvaluations(student, evaluations, penalties);
    if (config.onlyStudentsWithData && !mergedEv.hasData) {
      continue;
    }

    const customized = computeCustomizedPillarScores(mergedEv, config, penalties);
    const circle = student.circleId ? circleMap.get(student.circleId) : undefined;
    const teacherName =
      circle?.teacherId && teacherMap.has(circle.teacherId)
        ? teacherMap.get(circle.teacherId)!
        : 'غير محدد';

    rawRows.push({
      studentId: student.id,
      studentName: student.fullName || 'طالب',
      circleId: circle?.id || student.circleId || 'unassigned',
      circleName: circle?.name || 'غير محدد',
      teacherName,
      periodName: circle?.period ? `فترة ${circle.period}` : student.period ? `فترة ${student.period}` : 'عام',
      hasData: mergedEv.hasData,

      customOverallScore: customized.customOverallScore,
      customAcademicScore: customized.customAcademicScore,
      memScore: mergedEv.memScore,
      cumScore: mergedEv.cumScore,
      revScore: mergedEv.revScore,
      attendanceScore: mergedEv.attendanceScore !== null ? Math.round(mergedEv.attendanceScore) : null,
      behaviorScore: Math.round(mergedEv.behaviorScore),

      memPages: mergedEv.totalMemAmount,
      memTargetPages: mergedEv.totalMemTarget,
      cumPages: mergedEv.totalCumAmount,
      cumTargetPages: mergedEv.totalCumTarget,
      revPages: mergedEv.totalRevAmount,
      revTargetPages: mergedEv.totalRevTarget,
      selectedTotalPages: customized.selectedTotalPages,
      selectedTotalTargetPages: customized.selectedTotalTargetPages,

      memMistakes: mergedEv.memMistakes,
      cumMistakes: mergedEv.cumMistakes,
      revMistakes: mergedEv.revMistakes,
      selectedTotalMistakes: customized.selectedTotalMistakes,

      presentCount: mergedEv.presentCount,
      purePresentCount: mergedEv.purePresentCount,
      lateCount: mergedEv.lateCount,
      absentCount: mergedEv.absentCount,
      excusedCount: mergedEv.excusedCount,
      totalScheduledDays: mergedEv.totalScheduledDays,
      positiveNotes: mergedEv.positiveNotes,
      negativeNotes: mergedEv.negativeNotes,
    });
  }

  // ترتيب الطلاب حسب المعيار المختار
  const sortRows = (list: Omit<CustomStudentReportRow, 'rank'>[]) => {
    return [...list].sort((a, b) => {
      switch (config.sortBy) {
        case 'academic': {
          const diff = (b.customAcademicScore ?? -1) - (a.customAcademicScore ?? -1);
          if (diff !== 0) return diff;
          break;
        }
        case 'totalPages': {
          const diff = b.selectedTotalPages - a.selectedTotalPages;
          if (diff !== 0) return diff;
          break;
        }
        case 'attendance': {
          const diff = (b.attendanceScore ?? -1) - (a.attendanceScore ?? -1);
          if (diff !== 0) return diff;
          break;
        }
        case 'behavior': {
          const diff = b.behaviorScore - a.behaviorScore;
          if (diff !== 0) return diff;
          break;
        }
        case 'name':
          return a.studentName.localeCompare(b.studentName, 'ar');
        case 'overall':
        default: {
          const diff = (b.customOverallScore ?? -1) - (a.customOverallScore ?? -1);
          if (diff !== 0) return diff;
          break;
        }
      }
      const pageDiff = b.selectedTotalPages - a.selectedTotalPages;
      if (pageDiff !== 0) return pageDiff;
      return a.studentName.localeCompare(b.studentName, 'ar');
    });
  };

  const sortedRows: CustomStudentReportRow[] = sortRows(rawRows).map((r, idx) => ({
    ...r,
    rank: idx + 1,
  }));

  // بناء ملخص إحصائي لأي مجموعة من الصفوف
  const buildGroupSummary = (rowsSubset: CustomStudentReportRow[]) => {
    const count = rowsSubset.length;
    if (count === 0) {
      return {
        studentsCount: 0,
        avgOverallScore: 0,
        avgAcademicScore: 0,
        avgMemScore: 0,
        avgCumScore: 0,
        avgRevScore: 0,
        avgAttendanceScore: 0,
        avgBehaviorScore: 100,
        totalMemPages: 0,
        totalMemTargetPages: 0,
        totalCumPages: 0,
        totalCumTargetPages: 0,
        totalRevPages: 0,
        totalRevTargetPages: 0,
        totalSelectedPages: 0,
        totalSelectedTargetPages: 0,
        totalSelectedMistakes: 0,
        totalPresent: 0,
        totalLate: 0,
        totalAbsent: 0,
        totalExcused: 0,
        totalPositiveNotes: 0,
        totalNegativeNotes: 0,
      };
    }

    let overallSum = 0;
    let overallCnt = 0;
    let acadSum = 0;
    let acadCnt = 0;
    let memSum = 0;
    let memCnt = 0;
    let cumSum = 0;
    let cumCnt = 0;
    let revSum = 0;
    let revCnt = 0;
    let attSum = 0;
    let attCnt = 0;
    let behSum = 0;

    let totalMemPages = 0;
    let totalMemTargetPages = 0;
    let totalCumPages = 0;
    let totalCumTargetPages = 0;
    let totalRevPages = 0;
    let totalRevTargetPages = 0;
    let totalSelectedPages = 0;
    let totalSelectedTargetPages = 0;
    let totalSelectedMistakes = 0;

    let totalPresent = 0;
    let totalLate = 0;
    let totalAbsent = 0;
    let totalExcused = 0;
    let totalPositiveNotes = 0;
    let totalNegativeNotes = 0;

    for (const r of rowsSubset) {
      if (r.customOverallScore !== null) {
        overallSum += r.customOverallScore;
        overallCnt++;
      }
      if (r.customAcademicScore !== null) {
        acadSum += r.customAcademicScore;
        acadCnt++;
      }
      if (r.memScore !== null) {
        memSum += r.memScore;
        memCnt++;
      }
      if (r.cumScore !== null) {
        cumSum += r.cumScore;
        cumCnt++;
      }
      if (r.revScore !== null) {
        revSum += r.revScore;
        revCnt++;
      }
      if (r.attendanceScore !== null) {
        attSum += r.attendanceScore;
        attCnt++;
      }
      behSum += r.behaviorScore;

      totalMemPages += r.memPages;
      totalMemTargetPages += r.memTargetPages;
      totalCumPages += r.cumPages;
      totalCumTargetPages += r.cumTargetPages;
      totalRevPages += r.revPages;
      totalRevTargetPages += r.revTargetPages;
      totalSelectedPages += r.selectedTotalPages;
      totalSelectedTargetPages += r.selectedTotalTargetPages;
      totalSelectedMistakes += r.selectedTotalMistakes;

      totalPresent += r.purePresentCount;
      totalLate += r.lateCount;
      totalAbsent += r.absentCount;
      totalExcused += r.excusedCount;
      totalPositiveNotes += r.positiveNotes;
      totalNegativeNotes += r.negativeNotes;
    }

    return {
      studentsCount: count,
      avgOverallScore: overallCnt > 0 ? Math.round(overallSum / overallCnt) : 0,
      avgAcademicScore: acadCnt > 0 ? Math.round(acadSum / acadCnt) : 0,
      avgMemScore: memCnt > 0 ? Math.round(memSum / memCnt) : 0,
      avgCumScore: cumCnt > 0 ? Math.round(cumSum / cumCnt) : 0,
      avgRevScore: revCnt > 0 ? Math.round(revSum / revCnt) : 0,
      avgAttendanceScore: attCnt > 0 ? Math.round(attSum / attCnt) : 0,
      avgBehaviorScore: Math.round(behSum / count),
      totalMemPages: Math.round(totalMemPages * 10) / 10,
      totalMemTargetPages: Math.round(totalMemTargetPages * 10) / 10,
      totalCumPages: Math.round(totalCumPages * 10) / 10,
      totalCumTargetPages: Math.round(totalCumTargetPages * 10) / 10,
      totalRevPages: Math.round(totalRevPages * 10) / 10,
      totalRevTargetPages: Math.round(totalRevTargetPages * 10) / 10,
      totalSelectedPages: Math.round(totalSelectedPages * 10) / 10,
      totalSelectedTargetPages: Math.round(totalSelectedTargetPages * 10) / 10,
      totalSelectedMistakes,
      totalPresent,
      totalLate,
      totalAbsent,
      totalExcused,
      totalPositiveNotes,
      totalNegativeNotes,
    };
  };

  // تجميع الطلاب حسب الحلقات
  const circleOrder = circles
    .filter((c) => !c.isDeleted && (selectedCircleIdSet.size === 0 || selectedCircleIdSet.has(c.id)))
    .map((c) => c.id);

  const groupedByCircleMap = new Map<string, CustomStudentReportRow[]>();
  for (const r of sortedRows) {
    const list = groupedByCircleMap.get(r.circleId) || [];
    list.push(r);
    groupedByCircleMap.set(r.circleId, list);
  }

  const orderedCircleIds = Array.from(
    new Set([...circleOrder, ...Array.from(groupedByCircleMap.keys())]),
  );

  const circleGroups: CustomStudentCircleGroup[] = [];
  for (const cId of orderedCircleIds) {
    const groupRows = groupedByCircleMap.get(cId);
    if (!groupRows || groupRows.length === 0) continue;
    const circle = circleMap.get(cId);
    const teacherName =
      circle?.teacherId && teacherMap.has(circle.teacherId)
        ? teacherMap.get(circle.teacherId)!
        : groupRows[0]?.teacherName || 'غير محدد';
    const rankedInCircle = groupRows.map((r, i) => ({
      ...r,
      rank: i + 1,
    }));
    circleGroups.push({
      circleId: cId,
      circleName: circle?.name || groupRows[0]?.circleName || 'غير محدد',
      teacherName,
      periodName: circle?.period ? `فترة ${circle.period}` : groupRows[0]?.periodName || 'عام',
      students: rankedInCircle,
      summary: buildGroupSummary(rankedInCircle),
    });
  }

  const grandBase = buildGroupSummary(sortedRows);

  return {
    timeScopeLabel: buildCustomReportTimeScopeLabel(config, availableCycles),
    rows: sortedRows,
    circleGroups,
    grandSummary: {
      totalStudents: grandBase.studentsCount,
      totalCircles: circleGroups.length,
      avgOverallScore: grandBase.avgOverallScore,
      avgAcademicScore: grandBase.avgAcademicScore,
      avgMemScore: grandBase.avgMemScore,
      avgCumScore: grandBase.avgCumScore,
      avgRevScore: grandBase.avgRevScore,
      avgAttendanceScore: grandBase.avgAttendanceScore,
      avgBehaviorScore: grandBase.avgBehaviorScore,
      totalMemPages: grandBase.totalMemPages,
      totalMemTargetPages: grandBase.totalMemTargetPages,
      totalCumPages: grandBase.totalCumPages,
      totalCumTargetPages: grandBase.totalCumTargetPages,
      totalRevPages: grandBase.totalRevPages,
      totalRevTargetPages: grandBase.totalRevTargetPages,
      totalSelectedPages: grandBase.totalSelectedPages,
      totalSelectedTargetPages: grandBase.totalSelectedTargetPages,
      totalSelectedMistakes: grandBase.totalSelectedMistakes,
      totalPresent: grandBase.totalPresent,
      totalLate: grandBase.totalLate,
      totalAbsent: grandBase.totalAbsent,
      totalExcused: grandBase.totalExcused,
      totalPositiveNotes: grandBase.totalPositiveNotes,
      totalNegativeNotes: grandBase.totalNegativeNotes,
    },
  };
}

/**
 * توليد نص التقرير الإحصائي الثالث القابل للنسخ أو المشاركة عبر الواتساب.
 */
export function formatCustomStudentReportText(
  dataset: CustomStudentReportDataset,
  config: CustomStudentReportConfig,
): string {
  let text = `📊 *تقرير أداء وتقييم الطلاب المخصص*\n`;
  text += `📅 *النطاق الزمني:* ${dataset.timeScopeLabel}\n`;
  text += `👥 *إجمالي الطلاب:* ${dataset.grandSummary.totalStudents} طالب (${dataset.grandSummary.totalCircles} حلقة)\n`;
  text += `────────────────────\n\n`;

  const formatRowLine = (r: CustomStudentReportRow, idx: number) => {
    const metrics: string[] = [];
    if (config.includeOverallScore) {
      metrics.push(`الإجمالي: ${r.customOverallScore !== null ? `${r.customOverallScore}%` : '—'}`);
    }
    if (config.includeAcademic && config.showAcademicScore) {
      metrics.push(`الأكاديمي: ${r.customAcademicScore !== null ? `${r.customAcademicScore}%` : '—'}`);
    }
    if (config.includeAcademic && config.showTrackScores) {
      if (config.includeMemorization) {
        metrics.push(`حفظ%: ${r.memScore !== null ? `${r.memScore}%` : '—'}`);
      }
      if (config.includeCumulative) {
        metrics.push(`تراكمي%: ${r.cumScore !== null ? `${r.cumScore}%` : '—'}`);
      }
      if (config.includeReview) {
        metrics.push(`مراجعة%: ${r.revScore !== null ? `${r.revScore}%` : '—'}`);
      }
    }
    if (config.includeAcademic && config.showTrackPages) {
      if (config.includeMemorization) {
        metrics.push(
          `أوجه حفظ: ${r.memPages}${config.showTrackTargetPages ? `/${r.memTargetPages}` : ''}`,
        );
      }
      if (config.includeCumulative) {
        metrics.push(
          `أوجه تراكمي: ${r.cumPages}${config.showTrackTargetPages ? `/${r.cumTargetPages}` : ''}`,
        );
      }
      if (config.includeReview) {
        metrics.push(
          `أوجه مراجعة: ${r.revPages}${config.showTrackTargetPages ? `/${r.revTargetPages}` : ''}`,
        );
      }
    }
    if (config.includeAcademic && config.showTotalPages) {
      metrics.push(
        `إجمالي الأوجه: ${r.selectedTotalPages}${config.showTrackTargetPages ? `/${r.selectedTotalTargetPages}` : ''}`,
      );
    }
    if (config.includeAcademic && config.showMistakesCount) {
      metrics.push(`الأخطاء: ${r.selectedTotalMistakes}`);
    }
    if (config.includeAttendance) {
      metrics.push(`المواظبة: ${r.attendanceScore !== null ? `${r.attendanceScore}%` : '—'}`);
      if (config.showAttendanceCounts) {
        metrics.push(
          `(ح:${r.purePresentCount} | ت:${r.lateCount} | غ:${r.absentCount} | ع:${r.excusedCount})`,
        );
      }
    }
    if (config.includeBehavior) {
      metrics.push(`السلوك: ${r.behaviorScore}%`);
      if (config.showBehaviorCounts) {
        metrics.push(`(+${r.positiveNotes}/-${r.negativeNotes})`);
      }
    }

    return `${idx + 1}. *${r.studentName}* — ${metrics.join(' | ')}\n`;
  };

  if (config.groupByCircle) {
    for (const grp of dataset.circleGroups) {
      text += `🕌 *حلقة ${grp.circleName}* (المعلم: ${grp.teacherName} · ${grp.students.length} طالب)\n`;
      grp.students.forEach((r, idx) => {
        text += formatRowLine(r, idx);
      });
      const grpSummaryParts: string[] = [];
      if (config.includeOverallScore) {
        grpSummaryParts.push(`معدل الحلقة: ${grp.summary.avgOverallScore}%`);
      }
      if (config.includeAcademic && config.showAcademicScore) {
        grpSummaryParts.push(`معدل الأكاديمي: ${grp.summary.avgAcademicScore}%`);
      }
      if (config.includeAcademic && config.showTotalPages) {
        grpSummaryParts.push(`مجموع الأوجه: ${grp.summary.totalSelectedPages} وجه`);
      }
      if (config.includeAttendance) {
        grpSummaryParts.push(`معدل المواظبة: ${grp.summary.avgAttendanceScore}%`);
      }
      if (grpSummaryParts.length > 0) {
        text += `📌 *ملخص الحلقة:* ${grpSummaryParts.join(' | ')}\n`;
      }
      text += `\n`;
    }
  } else {
    dataset.rows.forEach((r, idx) => {
      text += formatRowLine(r, idx);
    });
    text += `\n`;
  }

  text += `⭐ *الملخص العام لجميع الطلاب المشمولين:*\n`;
  if (config.includeOverallScore) {
    text += `• متوسط الدرجة الإجمالية: ${dataset.grandSummary.avgOverallScore}%\n`;
  }
  if (config.includeAcademic && config.showAcademicScore) {
    text += `• متوسط الأداء الأكاديمي: ${dataset.grandSummary.avgAcademicScore}%\n`;
  }
  if (config.includeAcademic && config.showTrackPages) {
    if (config.includeMemorization) {
      text += `• إجمالي أوجه الحفظ: ${dataset.grandSummary.totalMemPages} وجه\n`;
    }
    if (config.includeCumulative) {
      text += `• إجمالي أوجه التراكمي: ${dataset.grandSummary.totalCumPages} وجه\n`;
    }
    if (config.includeReview) {
      text += `• إجمالي أوجه المراجعة: ${dataset.grandSummary.totalRevPages} وجه\n`;
    }
  }
  if (config.includeAcademic && config.showTotalPages) {
    text += `• إجمالي الأوجه المنجزة: ${dataset.grandSummary.totalSelectedPages} وجه\n`;
  }
  if (config.includeAttendance) {
    text += `• متوسط المواظبة: ${dataset.grandSummary.avgAttendanceScore}%\n`;
  }
  if (config.includeBehavior) {
    text += `• متوسط السلوك: ${dataset.grandSummary.avgBehaviorScore}%\n`;
  }

  return text;
}
