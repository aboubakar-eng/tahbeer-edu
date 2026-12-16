/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * @module src/core/engines/scoring/unifiedEvaluation
 * محرك التقييم الموحد في تحبير 2.0 (Single Source of Truth)
 * يطبق جميع أوزان وخصومات لوحة الإعدادات (PenaltiesSettingsView)،
 * أخطاء كل مسار قرآني (حفظ / تراكمي / مراجعة)، تاريخ انضمام الطالب،
 * عطلة الجمعة والسبت وإجازات المجمع والحلقات، وسجل أحداث السلوك.
 */

import type {
  AcademicCycle,
  AttendanceRecord,
  AttendanceStatus,
  Circle,
  CycleWeek,
  DailyProgressRecord,
  HolidayEntry,
  MonthArchive,
  Student,
  TrackDefinition,
} from '../../../types';
import {
  enumerateIsoDates,
  formatLocalDate,
  generateCycleWeeks,
  getCycleActualYear,
  getHijriParts,
  getSchoolWeeksInMonth,
  inferStartDateFromAttendance,
  isCycleWorkingDay,
  normalizeIsoDateOnly,
} from '../calendar';
import { calculateStudentWeeklyTarget, isMemorizationOffDay, linesToPages } from '../quran';
import { getAttendanceIndex } from '../data/dataIndexing';
import { getProgressRecordForDateFast } from './scoringConfigAndIndexes';

export interface UnifiedPenaltiesSettings {
  weightAcademic: number;
  weightAttendance: number;
  weightBehavior: number;
  weightMemorization: number;
  weightCumulative: number;
  weightReview: number;
  penaltyMistake: number;
  penaltyAbsence: number;
  penaltyLate: number;
  penaltyExcused: number;
}

export interface UnifiedBehaviorEvent {
  id: string;
  date: string;
  title: string;
  description: string;
  type: 'positive' | 'negative';
  delta: number;
  scoreAfter: number;
}

export interface UnifiedAttendanceDayPoint {
  date: string;
  status: AttendanceStatus;
  score: number;
  note?: string;
}

export interface UnifiedStudentPeriodEvaluation {
  studentId: string;
  overall: number | null;
  academicScore: number | null;
  memScore: number | null;
  cumScore: number | null;
  revScore: number | null;
  attendanceScore: number | null;
  behaviorScore: number;
  avgMistakes: number;
  presentCount: number;
  purePresentCount: number;
  lateCount: number;
  absentCount: number;
  excusedCount: number;
  totalScheduledDays: number;
  eligibleWorkingDays: number;
  totalMemAmount: number;
  totalMemTarget: number;
  totalCumAmount: number;
  totalCumTarget: number;
  totalRevAmount: number;
  totalRevTarget: number;
  memMistakes: number;
  cumMistakes: number;
  revMistakes: number;
  totalMistakes: number;
  positiveNotes: number;
  negativeNotes: number;
  netBehaviorPoints: number;
  behaviorEvents: UnifiedBehaviorEvent[];
  attendanceTimeline: UnifiedAttendanceDayPoint[];
  effectiveJoinDate: string;
  hasData: boolean;
  hasAcademicData: boolean;
  hasAttendanceData: boolean;
}

export type UnifiedRankingCriterion =
  | 'overall'
  | 'academic'
  | 'mem'
  | 'cum'
  | 'rev'
  | 'behavior'
  | 'attendance';

export interface UnifiedCircleEvaluation {
  circleId: string;
  circleName: string;
  totalStudentsCount: number;
  activeStudentsCount: number;
  attendeesCount: number;
  allStudents: Record<UnifiedRankingCriterion, number>;
  attendeesOnly: Record<UnifiedRankingCriterion, number>;
  memAmount: number;
  memExpected: number;
  cumAmount: number;
  cumExpected: number;
  revAmount: number;
  revExpected: number;
  presentCount: number;
  lateCount: number;
  absentCount: number;
  excusedCount: number;
  totalMistakes: number;
}

export interface EvaluateUnifiedScopeContext {
  attendanceRecords: AttendanceRecord[];
  archives?: MonthArchive[];
  holidays?: HolidayEntry[];
  globalCircleSettings?: any;
  getCircleTracks?: (circleId: string) => TrackDefinition[] | undefined;
  getCircleGeneralSettings?: (circleId: string) => any;
  activeTrackingYear?: number;
  activeTrackingMonth?: number;
  todayIso?: string;
  penaltiesOverride?: Partial<UnifiedPenaltiesSettings>;
  manualTrackingEnabled?: boolean;
}

export interface EvaluateUnifiedScopeOptions {
  period: 'daily' | 'week' | 'month' | 'year' | 'custom_dates';
  date?: string;
  customDates?: string[];
  year?: number;
  month?: number;
  week?: number;
  archiveStartDate?: string;
  cycle?: Pick<AcademicCycle, 'id' | 'name' | 'startDate' | 'endDate' | 'createdAt' | 'holidays'> | null;
  cycleId?: string;
  cycles?: Array<Pick<AcademicCycle, 'id' | 'name' | 'startDate' | 'endDate' | 'createdAt' | 'holidays' | 'status' | 'archiveId'>>;
  cycleWeeks?: CycleWeek[];
  archive?: MonthArchive | null;
  holidays?: HolidayEntry[];
}

function safeParseNumber(raw: string | null | undefined, fallback: number): number {
  if (raw === null || raw === undefined || raw === '') return fallback;
  const parsed = Number(raw);
  return Number.isFinite(parsed) ? parsed : fallback;
}

export function loadUnifiedPenaltiesSettings(
  override?: Partial<UnifiedPenaltiesSettings>,
): UnifiedPenaltiesSettings {
  const base: UnifiedPenaltiesSettings =
    typeof localStorage === 'undefined'
      ? {
          weightAcademic: 60,
          weightAttendance: 25,
          weightBehavior: 15,
          weightMemorization: 40,
          weightCumulative: 30,
          weightReview: 30,
          penaltyMistake: 5,
          penaltyAbsence: 5,
          penaltyLate: 2.5,
          penaltyExcused: 0,
        }
      : {
          weightAcademic: safeParseNumber(localStorage.getItem('sms_weight_academic'), 60),
          weightAttendance: safeParseNumber(localStorage.getItem('sms_weight_attendance'), 25),
          weightBehavior: safeParseNumber(localStorage.getItem('sms_weight_behavior'), 15),
          weightMemorization: safeParseNumber(localStorage.getItem('sms_weight_memorization'), 40),
          weightCumulative: safeParseNumber(localStorage.getItem('sms_weight_cumulative'), 30),
          weightReview: safeParseNumber(localStorage.getItem('sms_weight_review'), 30),
          penaltyMistake: safeParseNumber(localStorage.getItem('sms_penalty_mistake'), 5),
          penaltyAbsence: safeParseNumber(localStorage.getItem('sms_penalty_absence'), 5),
          penaltyLate: safeParseNumber(localStorage.getItem('sms_penalty_late'), 2.5),
          penaltyExcused: safeParseNumber(localStorage.getItem('sms_penalty_excused'), 0),
        };

  if (!override) return base;
  return {
    weightAcademic: override.weightAcademic ?? base.weightAcademic,
    weightAttendance: override.weightAttendance ?? base.weightAttendance,
    weightBehavior: override.weightBehavior ?? base.weightBehavior,
    weightMemorization: override.weightMemorization ?? base.weightMemorization,
    weightCumulative: override.weightCumulative ?? base.weightCumulative,
    weightReview: override.weightReview ?? base.weightReview,
    penaltyMistake: override.penaltyMistake ?? base.penaltyMistake,
    penaltyAbsence: override.penaltyAbsence ?? base.penaltyAbsence,
    penaltyLate: override.penaltyLate ?? base.penaltyLate,
    penaltyExcused: override.penaltyExcused ?? base.penaltyExcused,
  };
}

export function getUnifiedPenaltiesSignature(override?: Partial<UnifiedPenaltiesSettings>): string {
  const s = loadUnifiedPenaltiesSettings(override);
  return `${s.weightAcademic}_${s.weightAttendance}_${s.weightBehavior}|${s.weightMemorization}_${s.weightCumulative}_${s.weightReview}|${s.penaltyMistake}_${s.penaltyAbsence}_${s.penaltyLate}_${s.penaltyExcused}`;
}

export function getEffectiveStudentJoinDate(student: Pick<Student, 'joinCircleDate' | 'registrationDate'>): string {
  const fromCircle = normalizeIsoDateOnly(student.joinCircleDate || '');
  if (fromCircle) return fromCircle;
  const fromReg = normalizeIsoDateOnly(student.registrationDate || '');
  return fromReg;
}

export function isStudentOnLeaveForDate(student: Student, dateStr: string): boolean {
  if (student.enrollmentStatus !== 'on_leave') return false;
  const d = normalizeIsoDateOnly(dateStr);
  if (!d) return false;
  const leaveStart = normalizeIsoDateOnly(student.onLeaveStartDate || '');
  const leaveEnd = normalizeIsoDateOnly(student.onLeaveEndDate || '');
  if (!leaveStart && !leaveEnd) return true;
  if (leaveStart && d < leaveStart) return false;
  if (leaveEnd && d > leaveEnd) return false;
  return true;
}

export function resolveBehaviorRangeSummary(
  student: Student,
  startDate: string,
  endDate: string,
  joinDate?: string,
): {
  behaviorScore: number;
  positiveNotes: number;
  negativeNotes: number;
  netBehaviorPoints: number;
  events: UnifiedBehaviorEvent[];
} {
  const notes = Array.isArray(student.behaviorNotes) ? student.behaviorNotes : [];
  if (notes.length === 0) {
    return {
      behaviorScore: 100,
      positiveNotes: 0,
      negativeNotes: 0,
      netBehaviorPoints: 0,
      events: [],
    };
  }

  const effectiveStart = joinDate && joinDate > startDate ? joinDate : startDate;
  const filtered = notes
    .map((n, idx) => {
      const nDate = normalizeIsoDateOnly(n?.date || '');
      const rawPoints = Number(n?.pointsDeducted || 0);
      const isNegative = n?.type === 'negative' || (!n?.type && rawPoints < 0) || (n?.type !== 'positive' && rawPoints < 0);
      const absPts = Math.abs(rawPoints);
      const delta = isNegative ? -absPts : absPts;
      return {
        id: n?.id || `BN-${idx}-${nDate}`,
        date: nDate,
        title: n?.title || (isNegative ? 'خصم سلوكي' : 'تعزيز سلوكي'),
        description: n?.description || '',
        type: (isNegative ? 'negative' : 'positive') as 'positive' | 'negative',
        delta,
      };
    })
    .filter((item) => item.date && item.date >= effectiveStart && item.date <= endDate)
    .sort((a, b) => a.date.localeCompare(b.date));

  let running = 100;
  let positiveNotes = 0;
  let negativeNotes = 0;
  let netPoints = 0;
  const events: UnifiedBehaviorEvent[] = [];

  for (const item of filtered) {
    if (item.type === 'negative') negativeNotes++;
    else positiveNotes++;
    netPoints += item.delta;
    running = Math.max(0, Math.min(100, Math.round((running + item.delta) * 10) / 10));
    events.push({
      ...item,
      scoreAfter: running,
    });
  }

  return {
    behaviorScore: Math.max(0, Math.min(100, Math.round((100 + netPoints) * 10) / 10)),
    positiveNotes,
    negativeNotes,
    netBehaviorPoints: Math.round(netPoints * 10) / 10,
    events,
  };
}

interface DayTrackBreakdown {
  memEnabled: boolean;
  cumEnabled: boolean;
  revEnabled: boolean;
  memTarget: number;
  cumTarget: number;
  revTarget: number;
  memActual: number;
  cumActual: number;
  revActual: number;
  memMistakes: number;
  cumMistakes: number;
  revMistakes: number;
  memScore: number | null;
  cumScore: number | null;
  revScore: number | null;
  academicScore: number | null;
  hasRecitation: boolean;
  attendanceStatus: AttendanceStatus | 'unrecorded';
}

function calcSingleTrackScore(actual: number, target: number, mistakes: number, penaltyMistake: number): number | null {
  if (target <= 0) {
    if (actual <= 0) return null;
    return Math.max(0, Math.min(100, Math.round((100 - mistakes * penaltyMistake) * 10) / 10));
  }
  const ratio = actual >= target - 0.04 ? 1 : Math.min(1, Math.max(0, actual / target));
  return Math.max(0, Math.min(100, Math.round((ratio * 100 - mistakes * penaltyMistake) * 10) / 10));
}

function resolveLatestNoReviewCutoffDate(progressList?: DailyProgressRecord[]): string | null {
  if (!progressList || progressList.length === 0) return null;
  let earliestReviewDate: string | null = null;
  let latestNoReviewDate: string | null = null;

  for (const r of progressList) {
    const d = normalizeIsoDateOnly(r.date);
    if (!d) continue;
    const revTrack = r.tracks?.review;
    const hasReviewAssignedOrDone =
      Number(r.reviewPages || 0) > 0 ||
      Boolean(r.reviewBlockId || r.reviewDetails?.blockId) ||
      Boolean(revTrack && revTrack.enabled && Number(revTrack.targetPages || 0) > 0);

    if (hasReviewAssignedOrDone) {
      if (!earliestReviewDate || d < earliestReviewDate) {
        earliestReviewDate = d;
      }
    } else if (revTrack && (revTrack.enabled === false || Number(revTrack.targetPages || 0) === 0)) {
      if (!latestNoReviewDate || d > latestNoReviewDate) {
        latestNoReviewDate = d;
      }
    }
  }

  if (!latestNoReviewDate) return null;
  if (earliestReviewDate && earliestReviewDate <= latestNoReviewDate) {
    return null;
  }
  return latestNoReviewDate;
}

function resolveDayBreakdown(
  student: Student,
  dateStr: string,
  attMap: Map<string, AttendanceRecord> | undefined,
  progressList: DailyProgressRecord[] | undefined,
  penalties: UnifiedPenaltiesSettings,
  circleTracks: TrackDefinition[] | undefined,
  effSettings: any,
  weekNum: number,
  dayIndex: number,
  preReviewCutoffDate?: string | null,
): DayTrackBreakdown {
  const attRec = attMap?.get(`${student.id}_${dateStr}`);
  const pRec = getProgressRecordForDateFast(progressList, dateStr);
  const td = student.trackingData || {};
  const plan = student.smartPlan;

  const isBeforeFirstReview = Boolean(
    !pRec && preReviewCutoffDate && dateStr <= preReviewCutoffDate,
  );

  let isMemEnabled = plan ? plan.enableMemorization !== false : true;
  let isCumEnabled = plan ? plan.enableCumulative !== false : true;
  const hasRevAssignment = Boolean(
    !plan ||
      plan.currentReviewBlockId ||
      (plan.masteredReviewBlocks && plan.masteredReviewBlocks.length > 0) ||
      (plan.customTarget?.dailyReviewPages && plan.customTarget.dailyReviewPages > 0) ||
      (plan.customTarget?.weeklyReviewPages && plan.customTarget.weeklyReviewPages > 0) ||
      Number(td[`${weekNum}-${dayIndex}-review-amount`]) > 0 ||
      Number(pRec?.reviewPages) > 0,
  );
  let isRevEnabled = (plan ? plan.enableReview !== false : true) && hasRevAssignment && !isBeforeFirstReview;

  const resolvedTarget = calculateStudentWeeklyTarget(student, effSettings, circleTracks);
  const isMemOff = isMemorizationOffDay(dateStr, student.circleId, effSettings);

  let memTarget = isMemEnabled && !isMemOff ? Number(resolvedTarget.dailyMemorizationPages) || 0 : 0;
  let cumTarget = isCumEnabled && !isMemOff ? Number(resolvedTarget.dailyCumulativePages) || 0 : 0;
  let revTarget = isRevEnabled ? Number(resolvedTarget.dailyReviewPages) || 0 : 0;

  if (pRec?.tracks) {
    const memTrack = pRec.tracks.memorization;
    if (memTrack) {
      if (memTrack.enabled === false || (typeof memTrack.targetPages === 'number' && memTrack.targetPages <= 0)) {
        memTarget = 0;
        if (Number(pRec.memorizationPages || 0) <= 0 && Number(memTrack.completedPages || 0) <= 0) {
          isMemEnabled = false;
        }
      } else if (isMemEnabled && !isMemOff && typeof memTrack.targetPages === 'number' && memTrack.targetPages > 0) {
        memTarget = memTrack.targetPages;
      }
    }

    const cumTrack = pRec.tracks.cumulative;
    if (cumTrack) {
      if (cumTrack.enabled === false || (typeof cumTrack.targetPages === 'number' && cumTrack.targetPages <= 0)) {
        cumTarget = 0;
        if (Number(pRec.cumulativePages || 0) <= 0 && Number(cumTrack.completedPages || 0) <= 0) {
          isCumEnabled = false;
        }
      } else if (isCumEnabled && !isMemOff && typeof cumTrack.targetPages === 'number' && cumTrack.targetPages > 0) {
        cumTarget = cumTrack.targetPages;
      }
    }

    const revTrack = pRec.tracks.review;
    if (revTrack) {
      if (revTrack.enabled === false || (typeof revTrack.targetPages === 'number' && revTrack.targetPages <= 0)) {
        revTarget = 0;
        if (Number(pRec.reviewPages || 0) <= 0 && Number(revTrack.completedPages || 0) <= 0) {
          isRevEnabled = false;
        }
      } else if (typeof revTrack.targetPages === 'number' && revTrack.targetPages > 0) {
        isRevEnabled = true;
        revTarget = revTrack.targetPages;
      }
    }
  }

  const classicMem = Number(td[`${weekNum}-${dayIndex}-memorization-amount`]);
  const classicCum = Number(td[`${weekNum}-${dayIndex}-cumulative-amount`]);
  const classicRev = Number(td[`${weekNum}-${dayIndex}-review-amount`]);

  const memActual = isMemEnabled
    ? pRec?.memorizationPages !== undefined && pRec?.memorizationPages !== null && pRec.memorizationPages > 0
      ? Number(pRec.memorizationPages)
      : pRec?.memorizationDetails?.linesCount
        ? linesToPages(pRec.memorizationDetails.linesCount)
        : Number.isFinite(classicMem) && classicMem > 0
          ? classicMem
          : 0
    : 0;

  const cumActual = isCumEnabled
    ? pRec?.cumulativePages !== undefined && pRec?.cumulativePages !== null && pRec.cumulativePages > 0
      ? Number(pRec.cumulativePages)
      : pRec?.cumulativeDetails?.linesCount
        ? linesToPages(pRec.cumulativeDetails.linesCount)
        : Number.isFinite(classicCum) && classicCum > 0
          ? classicCum
          : 0
    : 0;

  const revActual = isRevEnabled
    ? pRec?.reviewPages !== undefined && pRec?.reviewPages !== null && pRec.reviewPages > 0
      ? Number(pRec.reviewPages)
      : pRec?.reviewDetails?.pagesCount
        ? Number(pRec.reviewDetails.pagesCount)
        : Number.isFinite(classicRev) && classicRev > 0
          ? classicRev
          : 0
    : 0;

  const recAny = pRec as any;
  const memMistakes = isMemEnabled
    ? Number(
        recAny?.memorizationMistakes ??
          pRec?.tracks?.memorization?.mistakes ??
          pRec?.mistakesCount ??
          td[`${weekNum}-${dayIndex}-memorization-mistakes`] ??
          0,
      ) || 0
    : 0;

  const cumMistakes = isCumEnabled
    ? Number(
        recAny?.cumulativeMistakes ??
          pRec?.tracks?.cumulative?.mistakes ??
          td[`${weekNum}-${dayIndex}-cumulative-mistakes`] ??
          0,
      ) || 0
    : 0;

  const revMistakes = isRevEnabled
    ? Number(
        recAny?.reviewMistakes ??
          pRec?.tracks?.review?.mistakes ??
          td[`${weekNum}-${dayIndex}-review-mistakes`] ??
          0,
      ) || 0
    : 0;

  const classicEntry = student.manualTrackingData?.[dateStr] || td[dateStr];
  const hasProgressContent = Boolean(
    pRec &&
      !pRec.isAbsent &&
      ((pRec.totalPages || 0) > 0 ||
        memActual > 0 ||
        cumActual > 0 ||
        revActual > 0 ||
        pRec.isApproved ||
        (pRec.memorizationDetails?.displayText && !pRec.memorizationDetails.displayText.includes('لم يُسمّع'))),
  );
  const hasRecitation = hasProgressContent || Boolean(classicEntry) || memActual > 0 || cumActual > 0 || revActual > 0;

  const rawStatus: AttendanceStatus | 'unrecorded' = attRec
    ? attRec.status
    : pRec?.attendanceStatus
      ? pRec.attendanceStatus
      : pRec?.isAbsent
        ? 'absent'
        : hasRecitation
          ? 'present'
          : 'unrecorded';

  if (isStudentOnLeaveForDate(student, dateStr)) {
    return {
      memEnabled: isMemEnabled,
      cumEnabled: isCumEnabled,
      revEnabled: isRevEnabled,
      memTarget: 0,
      cumTarget: 0,
      revTarget: 0,
      memActual: 0,
      cumActual: 0,
      revActual: 0,
      memMistakes: 0,
      cumMistakes: 0,
      revMistakes: 0,
      memScore: null,
      cumScore: null,
      revScore: null,
      academicScore: null,
      hasRecitation: false,
      attendanceStatus: 'excused',
    };
  }

  if (rawStatus === 'excused' && !hasRecitation) {
    return {
      memEnabled: isMemEnabled,
      cumEnabled: isCumEnabled,
      revEnabled: isRevEnabled,
      memTarget: 0,
      cumTarget: 0,
      revTarget: 0,
      memActual: 0,
      cumActual: 0,
      revActual: 0,
      memMistakes: 0,
      cumMistakes: 0,
      revMistakes: 0,
      memScore: null,
      cumScore: null,
      revScore: null,
      academicScore: null,
      hasRecitation: false,
      attendanceStatus: 'excused',
    };
  }

  let memScore: number | null = null;
  let cumScore: number | null = null;
  let revScore: number | null = null;

  if (rawStatus === 'absent' && !hasRecitation) {
    memScore = isMemEnabled && memTarget > 0 ? 0 : null;
    cumScore = isCumEnabled && cumTarget > 0 ? 0 : null;
    revScore = isRevEnabled && revTarget > 0 ? 0 : null;
  } else {
    memScore = isMemEnabled ? calcSingleTrackScore(memActual, memTarget, memMistakes, penalties.penaltyMistake) : null;
    cumScore = isCumEnabled ? calcSingleTrackScore(cumActual, cumTarget, cumMistakes, penalties.penaltyMistake) : null;
    revScore = isRevEnabled ? calcSingleTrackScore(revActual, revTarget, revMistakes, penalties.penaltyMistake) : null;
  }

  let wSum = 0;
  let wTot = 0;
  if (memScore !== null) {
    wSum += memScore * penalties.weightMemorization;
    wTot += penalties.weightMemorization;
  }
  if (cumScore !== null) {
    wSum += cumScore * penalties.weightCumulative;
    wTot += penalties.weightCumulative;
  }
  if (revScore !== null) {
    wSum += revScore * penalties.weightReview;
    wTot += penalties.weightReview;
  }

  const academicScore =
    wTot > 0
      ? Math.round((wSum / wTot) * 10) / 10
      : hasRecitation
        ? Math.max(0, 100 - (memMistakes + cumMistakes + revMistakes) * penalties.penaltyMistake)
        : null;

  return {
    memEnabled: isMemEnabled,
    cumEnabled: isCumEnabled,
    revEnabled: isRevEnabled,
    memTarget,
    cumTarget,
    revTarget,
    memActual,
    cumActual,
    revActual,
    memMistakes,
    cumMistakes,
    revMistakes,
    memScore,
    cumScore,
    revScore,
    academicScore,
    hasRecitation,
    attendanceStatus: rawStatus,
  };
}

interface ResolvedDateWindow {
  startDate: string;
  endDate: string;
  candidateDates: Array<{ date: string; weekNum: number; dayIndex: number }>;
  studentOverride?: Student;
  attendanceOverride?: AttendanceRecord[];
  holidays: HolidayEntry[];
  isHistoricalArchive: boolean;
}

function buildDateWindowForPeriod(
  ctx: EvaluateUnifiedScopeContext,
  student: Student,
  options: EvaluateUnifiedScopeOptions,
): ResolvedDateWindow[] {
  const todayIso = ctx.todayIso || formatLocalDate(new Date());
  const archives = ctx.archives || [];
  const baseHolidays = [...(options.holidays || []), ...(ctx.holidays || [])];

  if (options.period === 'daily') {
    const targetDate = normalizeIsoDateOnly(options.date || '') || todayIso;
    const matchedCycle = options.cycle || options.cycles?.find((c) => targetDate >= c.startDate && targetDate <= c.endDate);
    const mergedH = [...(matchedCycle?.holidays || []), ...baseHolidays];
    const resolvedCtx = matchedCycle
      ? generateCycleWeeks(matchedCycle.startDate, matchedCycle.endDate, mergedH, student.circleId)
      : [];
    const wk = resolvedCtx.find((w) => targetDate >= w.startDate && targetDate <= w.endDate);
    const dayIdx = wk ? Math.max(0, wk.dates.indexOf(targetDate)) : 0;
    return [
      {
        startDate: targetDate,
        endDate: targetDate,
        candidateDates: [{ date: targetDate, weekNum: wk?.weekNumber || options.week || 1, dayIndex: dayIdx }],
        holidays: mergedH,
        isHistoricalArchive: Boolean(options.archive),
      },
    ];
  }

  if (options.period === 'custom_dates') {
    const uniqueSorted = Array.from(
      new Set(
        (options.customDates || [])
          .map((d) => normalizeIsoDateOnly(d))
          .filter((d): d is string => Boolean(d)),
      ),
    ).sort();
    if (uniqueSorted.length === 0) {
      return [];
    }
    const mergedH = [...(options.cycle?.holidays || []), ...baseHolidays];
    const cycleWeeksCache = new Map<string, CycleWeek[]>();
    const candidateDates = uniqueSorted.map((d) => {
      const matchedCycle =
        options.cycle ||
        options.cycles?.find((c) => d >= c.startDate && d <= c.endDate);
      let weekNum = options.week ?? 1;
      let dayIndex = Math.max(0, Math.min(4, new Date(`${d}T12:00:00`).getDay()));
      if (matchedCycle) {
        let wks =
          options.cycleWeeks && options.cycleWeeks.length > 0 && matchedCycle.id === options.cycle?.id
            ? options.cycleWeeks
            : cycleWeeksCache.get(matchedCycle.id);
        if (!wks) {
          wks = generateCycleWeeks(
            matchedCycle.startDate,
            matchedCycle.endDate,
            [...(matchedCycle.holidays || []), ...mergedH],
            student.circleId,
          );
          cycleWeeksCache.set(matchedCycle.id, wks);
        }
        const wk = wks.find((w) => d >= w.startDate && d <= w.endDate);
        if (wk) {
          weekNum = wk.weekNumber;
          const idx = wk.dates.indexOf(d);
          if (idx >= 0) dayIndex = idx;
        }
      }
      return { date: d, weekNum, dayIndex };
    });
    return [
      {
        startDate: uniqueSorted[0],
        endDate: uniqueSorted[uniqueSorted.length - 1],
        candidateDates,
        holidays: mergedH,
        isHistoricalArchive: Boolean(options.archive),
      },
    ];
  }

  const resolvedArchive =
    options.archive ||
    (options.cycleId
      ? archives.find((a) => a.cycleId === options.cycleId || a.id === options.cycleId)
      : options.cycle?.id
        ? archives.find((a) => a.cycleId === options.cycle!.id || a.id === options.cycle!.id)
        : undefined);

  const resolvedCycle =
    options.cycle ||
    resolvedArchive?.cycleSnapshot ||
    (resolvedArchive && (resolvedArchive.startDate || resolvedArchive.weeksSnapshot?.length)
      ? {
          id: resolvedArchive.cycleId || resolvedArchive.id,
          name: resolvedArchive.name,
          startDate:
            resolvedArchive.startDate ||
            resolvedArchive.weeksSnapshot?.[0]?.startDate ||
            resolvedArchive.timestamp.split('T')[0],
          endDate:
            resolvedArchive.endDate ||
            resolvedArchive.weeksSnapshot?.[resolvedArchive.weeksSnapshot.length - 1]?.endDate ||
            resolvedArchive.timestamp.split('T')[0],
          createdAt: resolvedArchive.timestamp,
          holidays: resolvedArchive.holidaysSnapshot || [],
        }
      : null);

  if (options.period === 'year' && options.cycles && options.cycles.length > 0) {
    const evalYear = Number(options.year ?? new Date().getFullYear());
    const yearCycles = options.cycles.filter((c) => getCycleActualYear(c) === evalYear);
    return yearCycles.map((c) => {
      const arc = archives.find((a) => a.cycleId === c.id || (c.archiveId && a.id === c.archiveId));
      const snapStu = arc?.studentsSnapshot?.find((s) => s.id === student.id) || student;
      const mergedH = [...(c.holidays || []), ...(arc?.holidaysSnapshot || []), ...baseHolidays];
      const weeks =
        arc?.weeksSnapshot && arc.weeksSnapshot.length > 0 && baseHolidays.length === 0
          ? arc.weeksSnapshot
          : generateCycleWeeks(c.startDate, c.endDate, mergedH, snapStu.circleId);
      const dates: Array<{ date: string; weekNum: number; dayIndex: number }> = [];
      for (const w of weeks) {
        w.schoolDates.forEach((d, idx) => dates.push({ date: d, weekNum: w.weekNumber, dayIndex: idx }));
      }
      return {
        startDate: c.startDate,
        endDate: c.endDate,
        candidateDates: dates,
        studentOverride: snapStu,
        attendanceOverride: arc?.attendanceSnapshot,
        holidays: mergedH,
        isHistoricalArchive: Boolean(arc),
      };
    });
  }

  if (resolvedCycle) {
    const snapStu = resolvedArchive?.studentsSnapshot?.find((s) => s.id === student.id) || student;
    const mergedH = [...(resolvedCycle.holidays || []), ...(resolvedArchive?.holidaysSnapshot || []), ...baseHolidays];
    const allWeeks =
      options.cycleWeeks && options.cycleWeeks.length > 0
        ? options.cycleWeeks
        : resolvedArchive?.weeksSnapshot && resolvedArchive.weeksSnapshot.length > 0 && baseHolidays.length === 0
          ? resolvedArchive.weeksSnapshot
          : generateCycleWeeks(resolvedCycle.startDate, resolvedCycle.endDate, mergedH, snapStu.circleId);

    if (options.period === 'week') {
      const targetWk = allWeeks.find((w) => w.weekNumber === (options.week ?? 1)) || allWeeks[0];
      if (!targetWk) {
        return [];
      }
      return [
        {
          startDate: targetWk.startDate,
          endDate: targetWk.endDate,
          candidateDates: targetWk.schoolDates.map((d, idx) => ({
            date: d,
            weekNum: targetWk.weekNumber,
            dayIndex: idx,
          })),
          studentOverride: snapStu,
          attendanceOverride: resolvedArchive?.attendanceSnapshot,
          holidays: mergedH,
          isHistoricalArchive: Boolean(resolvedArchive),
        },
      ];
    }

    const dates: Array<{ date: string; weekNum: number; dayIndex: number }> = [];
    for (const w of allWeeks) {
      w.schoolDates.forEach((d, idx) => dates.push({ date: d, weekNum: w.weekNumber, dayIndex: idx }));
    }
    return [
      {
        startDate: resolvedCycle.startDate,
        endDate: resolvedCycle.endDate,
        candidateDates: dates,
        studentOverride: snapStu,
        attendanceOverride: resolvedArchive?.attendanceSnapshot,
        holidays: mergedH,
        isHistoricalArchive: Boolean(resolvedArchive),
      },
    ];
  }

  // Hijri fallback mode (no AcademicCycle configured)
  const currentHijri = getHijriParts(new Date());
  const evalYear = Number(options.year ?? ctx.activeTrackingYear ?? currentHijri.year);
  const evalMonth = Number(options.month ?? ctx.activeTrackingMonth ?? currentHijri.month);

  if (options.period === 'year') {
    const yearWindows: ResolvedDateWindow[] = [];
    const activeY = Number(ctx.activeTrackingYear ?? currentHijri.year);
    const activeM = Number(ctx.activeTrackingMonth ?? currentHijri.month);

    for (let m = 0; m < 12; m++) {
      const arc = archives.find((a) => {
        const ay = a.trackingYear ?? getHijriParts(a.timestamp).year;
        const am = a.trackingMonth ?? getHijriParts(a.timestamp).month;
        return Number(ay) === evalYear && Number(am) === m;
      });
      const isLive = evalYear === activeY && m === activeM;
      if (!arc && !isLive) continue;
      const snapStu = arc?.studentsSnapshot?.find((s) => s.id === student.id) || student;
      const startD =
        arc?.startDate ||
        (arc?.attendanceSnapshot ? inferStartDateFromAttendance(arc.attendanceSnapshot) : undefined);
      const weeks = getSchoolWeeksInMonth(evalYear, m, startD);
      const dates: Array<{ date: string; weekNum: number; dayIndex: number }> = [];
      for (const w of weeks) {
        const wStart = formatLocalDate(w.start);
        const wEnd = formatLocalDate(w.end);
        const rawDates = enumerateIsoDates(wStart, wEnd).filter((d) => isCycleWorkingDay(d, baseHolidays, snapStu.circleId));
        rawDates.forEach((d, idx) => dates.push({ date: d, weekNum: w.weekNum, dayIndex: idx }));
      }
      if (dates.length > 0) {
        yearWindows.push({
          startDate: dates[0].date,
          endDate: dates[dates.length - 1].date,
          candidateDates: dates,
          studentOverride: snapStu,
          attendanceOverride: arc?.attendanceSnapshot,
          holidays: baseHolidays,
          isHistoricalArchive: Boolean(arc),
        });
      }
    }
    return yearWindows;
  }

  const monthArc = archives.find((a) => {
    const ay = a.trackingYear ?? getHijriParts(a.timestamp).year;
    const am = a.trackingMonth ?? getHijriParts(a.timestamp).month;
    return Number(ay) === evalYear && Number(am) === evalMonth;
  });
  const isCurrentHijriMonth =
    evalYear === Number(ctx.activeTrackingYear ?? currentHijri.year) &&
    evalMonth === Number(ctx.activeTrackingMonth ?? currentHijri.month);

  if (!monthArc && !isCurrentHijriMonth) {
    return [];
  }

  const snapStu = monthArc?.studentsSnapshot?.find((s) => s.id === student.id) || student;
  const startD =
    options.archiveStartDate ||
    monthArc?.startDate ||
    (monthArc?.attendanceSnapshot ? inferStartDateFromAttendance(monthArc.attendanceSnapshot) : undefined);
  const weeks = getSchoolWeeksInMonth(evalYear, evalMonth, startD);

  if (options.period === 'week') {
    const targetWk = weeks.find((w) => w.weekNum === (options.week ?? 1)) || weeks[0];
    if (!targetWk) return [];
    const wStart = formatLocalDate(targetWk.start);
    const wEnd = formatLocalDate(targetWk.end);
    const dates = enumerateIsoDates(wStart, wEnd)
      .filter((d) => isCycleWorkingDay(d, baseHolidays, snapStu.circleId))
      .map((d, idx) => ({ date: d, weekNum: targetWk.weekNum, dayIndex: idx }));
    return [
      {
        startDate: wStart,
        endDate: wEnd,
        candidateDates: dates,
        studentOverride: snapStu,
        attendanceOverride: monthArc?.attendanceSnapshot,
        holidays: baseHolidays,
        isHistoricalArchive: Boolean(monthArc),
      },
    ];
  }

  const allDates: Array<{ date: string; weekNum: number; dayIndex: number }> = [];
  for (const w of weeks) {
    const rawDates = enumerateIsoDates(formatLocalDate(w.start), formatLocalDate(w.end)).filter((d) =>
      isCycleWorkingDay(d, baseHolidays, snapStu.circleId),
    );
    rawDates.forEach((d, idx) => allDates.push({ date: d, weekNum: w.weekNum, dayIndex: idx }));
  }

  return allDates.length > 0
    ? [
        {
          startDate: allDates[0].date,
          endDate: allDates[allDates.length - 1].date,
          candidateDates: allDates,
          studentOverride: snapStu,
          attendanceOverride: monthArc?.attendanceSnapshot,
          holidays: baseHolidays,
          isHistoricalArchive: Boolean(monthArc),
        },
      ]
    : [];
}

/**
 * المحرك الموحد لتقييم الطالب في أي نطاق زمني (يومي / أسبوعي / دورة أو شهر / سنة).
 */
export function evaluateStudentUnifiedPeriod(
  ctx: EvaluateUnifiedScopeContext,
  student: Student,
  options: EvaluateUnifiedScopeOptions,
): UnifiedStudentPeriodEvaluation {
  const penalties = loadUnifiedPenaltiesSettings(ctx.penaltiesOverride);
  const todayIso = ctx.todayIso || formatLocalDate(new Date());
  const windows = buildDateWindowForPeriod(ctx, student, options);
  const joinDate = getEffectiveStudentJoinDate(student);

  if (windows.length === 0) {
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
      effectiveJoinDate: joinDate,
      hasData: false,
      hasAcademicData: false,
      hasAttendanceData: false,
    };
  }

  let memSum = 0;
  let memCount = 0;
  let cumSum = 0;
  let cumCount = 0;
  let revSum = 0;
  let revCount = 0;
  let acadSum = 0;
  let acadCount = 0;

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

  const attendanceTimeline: UnifiedAttendanceDayPoint[] = [];
  const allBehaviorEvents: UnifiedBehaviorEvent[] = [];
  let positiveNotes = 0;
  let negativeNotes = 0;
  let netBehaviorPoints = 0;

  for (const win of windows) {
    const targetStu = win.studentOverride || student;
    const stuJoinDate = getEffectiveStudentJoinDate(targetStu);
    const attSource = win.attendanceOverride || ctx.attendanceRecords || [];
    const attIndex = getAttendanceIndex(attSource);
    const progressList = targetStu.dailyProgressRecords || [];
    const preReviewCutoffDate = resolveLatestNoReviewCutoffDate(progressList);
    const circleTracks = targetStu.circleId ? ctx.getCircleTracks?.(targetStu.circleId) : undefined;
    const circleGen = targetStu.circleId ? ctx.getCircleGeneralSettings?.(targetStu.circleId) : null;
    const effSettings = {
      ...(ctx.globalCircleSettings || {}),
      workingDaysPerWeek: circleGen?.workingDaysPerWeek || ctx.globalCircleSettings?.workingDaysPerWeek || 5,
      weeklyWorkingDays: circleGen?.workingDaysPerWeek || ctx.globalCircleSettings?.weeklyWorkingDays || 5,
      enableWeeklyConsolidation: Boolean(circleGen?.enableWeeklyConsolidation),
    };

    const seenDates = new Set<string>();

    for (const candidate of win.candidateDates) {
      const d = candidate.date;
      if (!d || seenDates.has(d)) continue;
      seenDates.add(d);

      // احترام تاريخ انضمام الطالب الفعلي
      if (stuJoinDate && d < stuJoinDate) continue;

      // استبعاد الجمعة والسبت وإجازات المجمع والحلقة (إلا في اليومي إن كان هناك رصد فعلي مسجل)
      const isWorking = isCycleWorkingDay(d, win.holidays, targetStu.circleId);
      const hasExplicitAtt = Boolean(attIndex.byStudentAndDate.get(`${targetStu.id}_${d}`));
      const hasExplicitProg = Boolean(getProgressRecordForDateFast(progressList, d));
      const allowSingleExplicitOffDay =
        options.period === 'daily' ||
        (options.period === 'custom_dates' && win.candidateDates.length === 1);
      if (!isWorking && !(allowSingleExplicitOffDay && (hasExplicitAtt || hasExplicitProg))) {
        continue;
      }

      // في النطاق الحي غير المؤرشف لا نحتسب الأيام المستقبلية إلا إذا سُجّل فيها رصد مسبقاً
      if (!win.isHistoricalArchive && d > todayIso && !hasExplicitAtt && !hasExplicitProg) {
        continue;
      }

      eligibleWorkingDays++;

      const bd = resolveDayBreakdown(
        targetStu,
        d,
        attIndex.byStudentAndDate,
        progressList,
        penalties,
        circleTracks,
        effSettings,
        candidate.weekNum,
        candidate.dayIndex,
        preReviewCutoffDate,
      );

      // تجاهل الأيام غير المرصودة نهائياً إذا لم يُسجل فيها حضور ولا تسميع
      const isExplicitlyEvaluated =
        bd.attendanceStatus !== 'unrecorded' || bd.hasRecitation;

      if (bd.attendanceStatus === 'present') {
        purePresentCount++;
        attendanceTimeline.push({
          date: d,
          status: 'present',
          score: 100,
          note: attIndex.byStudentAndDate.get(`${targetStu.id}_${d}`)?.note,
        });
      } else if (bd.attendanceStatus === 'late') {
        lateCount++;
        attendanceTimeline.push({
          date: d,
          status: 'late',
          score: Math.max(0, 100 - penalties.penaltyLate),
          note: attIndex.byStudentAndDate.get(`${targetStu.id}_${d}`)?.note,
        });
      } else if (bd.attendanceStatus === 'excused') {
        excusedCount++;
        attendanceTimeline.push({
          date: d,
          status: 'excused',
          score: Math.max(0, 100 - penalties.penaltyExcused),
          note: attIndex.byStudentAndDate.get(`${targetStu.id}_${d}`)?.note,
        });
      } else if (bd.attendanceStatus === 'absent') {
        absentCount++;
        attendanceTimeline.push({
          date: d,
          status: 'absent',
          score: 0,
          note: attIndex.byStudentAndDate.get(`${targetStu.id}_${d}`)?.note,
        });
      }

      if (isExplicitlyEvaluated && !(bd.attendanceStatus === 'excused' && !bd.hasRecitation)) {
        totalMemAmount += bd.memActual;
        totalMemTarget += bd.memTarget;
        totalCumAmount += bd.cumActual;
        totalCumTarget += bd.cumTarget;
        totalRevAmount += bd.revActual;
        totalRevTarget += bd.revTarget;

        memMistakes += bd.memMistakes;
        cumMistakes += bd.cumMistakes;
        revMistakes += bd.revMistakes;

        if (bd.memScore !== null) {
          memSum += bd.memScore;
          memCount++;
        }
        if (bd.cumScore !== null) {
          cumSum += bd.cumScore;
          cumCount++;
        }
        if (bd.revScore !== null) {
          revSum += bd.revScore;
          revCount++;
        }
        if (bd.academicScore !== null) {
          acadSum += bd.academicScore;
          acadCount++;
        }
      }
    }

    const behSummary = resolveBehaviorRangeSummary(targetStu, win.startDate, win.endDate, stuJoinDate);
    positiveNotes += behSummary.positiveNotes;
    negativeNotes += behSummary.negativeNotes;
    netBehaviorPoints += behSummary.netBehaviorPoints;
    allBehaviorEvents.push(...behSummary.events);
  }

  // إعادة ترتيب أحداث السلوك زمنياً وحساب الأثر التراكمي من 100
  allBehaviorEvents.sort((a, b) => a.date.localeCompare(b.date));
  let runningBeh = 100;
  const dedupBehaviorEvents: UnifiedBehaviorEvent[] = [];
  const seenEventIds = new Set<string>();
  for (const ev of allBehaviorEvents) {
    if (seenEventIds.has(ev.id)) continue;
    seenEventIds.add(ev.id);
    runningBeh = Math.max(0, Math.min(100, Math.round((runningBeh + ev.delta) * 10) / 10));
    dedupBehaviorEvents.push({ ...ev, scoreAfter: runningBeh });
  }
  const finalBehaviorScore = Math.max(
    0,
    Math.min(100, Math.round((100 + dedupBehaviorEvents.reduce((s, e) => s + e.delta, 0)) * 10) / 10),
  );

  const presentCount = purePresentCount + lateCount + excusedCount;
  const totalScheduledDays = purePresentCount + lateCount + absentCount + excusedCount;

  // درجة المواظبة الموحدة
  let attendanceScore: number | null = null;
  if (totalScheduledDays > 0) {
    if (options.period === 'daily' && totalScheduledDays === 1) {
      if (purePresentCount === 1) attendanceScore = 100;
      else if (lateCount === 1) attendanceScore = Math.max(0, 100 - penalties.penaltyLate);
      else if (excusedCount === 1) attendanceScore = Math.max(0, 100 - penalties.penaltyExcused);
      else attendanceScore = 0;
    } else if (absentCount === totalScheduledDays && presentCount === 0) {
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

  const memScore = memCount > 0 ? Math.round((memSum / memCount) * 10) / 10 : null;
  const cumScore = cumCount > 0 ? Math.round((cumSum / cumCount) * 10) / 10 : null;
  const revScore = revCount > 0 ? Math.round((revSum / revCount) * 10) / 10 : null;

  // درجة الأداء الأكاديمي العام بناءً على متوسط درجات المسارات الفعلية بأوزانها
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
    academicScore = Math.round((trWSum / trWTot) * 10) / 10;
  } else if (acadCount > 0) {
    academicScore = Math.round((acadSum / acadCount) * 10) / 10;
  }

  const totalMistakes = memMistakes + cumMistakes + revMistakes;
  const hasAcademicData = academicScore !== null;
  const hasAttendanceData = attendanceScore !== null;
  const hasBehaviorNotes = dedupBehaviorEvents.length > 0;
  const hasData = hasAcademicData || hasAttendanceData || hasBehaviorNotes;

  let overall: number | null = null;
  if (hasData) {
    const activeLeaveOnly =
      student.enrollmentStatus === 'on_leave' &&
      !hasAcademicData &&
      absentCount === 0 &&
      lateCount === 0 &&
      purePresentCount === 0;
    if (activeLeaveOnly) {
      academicScore = 100;
      attendanceScore = 100;
      overall = 100;
    } else {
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
              finalBehaviorScore * penalties.weightBehavior) /
              sumWeights,
          ),
        ),
      );
    }
  }

  return {
    studentId: student.id,
    overall,
    academicScore: academicScore !== null ? Math.round(academicScore) : null,
    memScore: memScore !== null ? Math.round(memScore) : null,
    cumScore: cumScore !== null ? Math.round(cumScore) : null,
    revScore: revScore !== null ? Math.round(revScore) : null,
    attendanceScore: attendanceScore !== null ? Math.round(attendanceScore * 10) / 10 : null,
    behaviorScore: finalBehaviorScore,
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
    netBehaviorPoints,
    behaviorEvents: dedupBehaviorEvents,
    attendanceTimeline: attendanceTimeline.sort((a, b) => a.date.localeCompare(b.date)),
    effectiveJoinDate: joinDate,
    hasData,
    hasAcademicData,
    hasAttendanceData,
  };
}

/**
 * تجميع درجات الحلقات عبر المعايير السبعة من نفس مصدر تقييم الطلاب الموحد.
 */
export function evaluateUnifiedCohortCircles(params: {
  circles: Circle[];
  students: Student[];
  evaluationsByStudentId: Map<string, UnifiedStudentPeriodEvaluation>;
}): UnifiedCircleEvaluation[] {
  const { circles, students, evaluationsByStudentId } = params;

  return circles.map((circle) => {
    const circleStudents = students.filter(
      (s) =>
        s &&
        !s.isDeleted &&
        s.circleId === circle.id &&
        s.status !== 'inactive' &&
        s.enrollmentStatus !== 'discontinued',
    );
    const activeNonLeave = circleStudents.filter((s) => s.enrollmentStatus !== 'on_leave');
    const pool = activeNonLeave.length > 0 ? activeNonLeave : circleStudents;

    const totalsAll: Record<UnifiedRankingCriterion, number> = {
      overall: 0,
      academic: 0,
      mem: 0,
      cum: 0,
      rev: 0,
      behavior: 0,
      attendance: 0,
    };
    const totalsAtt: Record<UnifiedRankingCriterion, number> = {
      overall: 0,
      academic: 0,
      mem: 0,
      cum: 0,
      rev: 0,
      behavior: 0,
      attendance: 0,
    };
    const countsAtt: Record<UnifiedRankingCriterion, number> = {
      overall: 0,
      academic: 0,
      mem: 0,
      cum: 0,
      rev: 0,
      behavior: 0,
      attendance: 0,
    };

    let memAmount = 0;
    let memExpected = 0;
    let cumAmount = 0;
    let cumExpected = 0;
    let revAmount = 0;
    let revExpected = 0;
    let presentCount = 0;
    let lateCount = 0;
    let absentCount = 0;
    let excusedCount = 0;
    let totalMistakes = 0;
    let attendeesCount = 0;

    for (const s of pool) {
      const ev = evaluationsByStudentId.get(s.id);
      if (!ev) continue;

      memAmount += ev.totalMemAmount;
      memExpected += ev.totalMemTarget;
      cumAmount += ev.totalCumAmount;
      cumExpected += ev.totalCumTarget;
      revAmount += ev.totalRevAmount;
      revExpected += ev.totalRevTarget;
      presentCount += ev.purePresentCount;
      lateCount += ev.lateCount;
      absentCount += ev.absentCount;
      excusedCount += ev.excusedCount;
      totalMistakes += ev.totalMistakes;

      const overallVal = ev.overall ?? 0;
      const academicVal = ev.academicScore ?? 0;
      const memVal = ev.memScore ?? 0;
      const cumVal = ev.cumScore ?? 0;
      const revVal = ev.revScore ?? 0;
      const attVal = ev.attendanceScore ?? 0;
      const behVal = ev.behaviorScore;

      totalsAll.overall += overallVal;
      totalsAll.academic += academicVal;
      totalsAll.mem += memVal;
      totalsAll.cum += cumVal;
      totalsAll.rev += revVal;
      totalsAll.attendance += attVal;
      totalsAll.behavior += behVal;

      if (ev.hasData) {
        attendeesCount++;
        if (ev.overall !== null) {
          totalsAtt.overall += ev.overall;
          countsAtt.overall++;
        }
        if (ev.academicScore !== null) {
          totalsAtt.academic += ev.academicScore;
          countsAtt.academic++;
        }
        if (ev.memScore !== null) {
          totalsAtt.mem += ev.memScore;
          countsAtt.mem++;
        }
        if (ev.cumScore !== null) {
          totalsAtt.cum += ev.cumScore;
          countsAtt.cum++;
        }
        if (ev.revScore !== null) {
          totalsAtt.rev += ev.revScore;
          countsAtt.rev++;
        }
        if (ev.attendanceScore !== null) {
          totalsAtt.attendance += ev.attendanceScore;
          countsAtt.attendance++;
        }
        totalsAtt.behavior += behVal;
        countsAtt.behavior++;
      }
    }

    const totalDenom = Math.max(1, pool.length);
    const makeAvgAll = (k: UnifiedRankingCriterion) =>
      pool.length > 0 ? Math.round(totalsAll[k] / totalDenom) : 0;
    const makeAvgAtt = (k: UnifiedRankingCriterion) =>
      countsAtt[k] > 0 ? Math.round(totalsAtt[k] / countsAtt[k]) : 0;

    return {
      circleId: circle.id,
      circleName: circle.name,
      totalStudentsCount: circleStudents.length,
      activeStudentsCount: pool.length,
      attendeesCount,
      allStudents: {
        overall: makeAvgAll('overall'),
        academic: makeAvgAll('academic'),
        mem: makeAvgAll('mem'),
        cum: makeAvgAll('cum'),
        rev: makeAvgAll('rev'),
        behavior: makeAvgAll('behavior'),
        attendance: makeAvgAll('attendance'),
      },
      attendeesOnly: {
        overall: makeAvgAtt('overall'),
        academic: makeAvgAtt('academic'),
        mem: makeAvgAtt('mem'),
        cum: makeAvgAtt('cum'),
        rev: makeAvgAtt('rev'),
        behavior: makeAvgAtt('behavior'),
        attendance: makeAvgAtt('attendance'),
      },
      memAmount: Math.round(memAmount * 10) / 10,
      memExpected: Math.round(memExpected * 10) / 10,
      cumAmount: Math.round(cumAmount * 10) / 10,
      cumExpected: Math.round(cumExpected * 10) / 10,
      revAmount: Math.round(revAmount * 10) / 10,
      revExpected: Math.round(revExpected * 10) / 10,
      presentCount,
      lateCount,
      absentCount,
      excusedCount,
      totalMistakes,
    };
  });
}
