/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Cohort & Circle Summary Scoring Engine
 * Computes unified circle and cohort performance summaries (all-students vs attendees-only).
 */

import {
  AcademicCycle,
  AttendanceRecord,
  CycleWeek,
  DailyProgressRecord,
  HolidayEntry,
  MonthArchive,
  Student,
} from '../../../types';
import {
  formatLocalDate,
  generateCycleWeeks,
  getHijriParts,
  inferStartDateFromAttendance,
  isWeekendDay,
} from '../calendar';
import { ScoringPenaltiesSettings, UnifiedCohortSummary } from './scoringConfigAndIndexes';
import { calculateDailyStudentScore } from './dailyScoring';
import {
  calculateStudentCycleScore,
  calculateStudentCycleWeekScore,
  calculateStudentMonthScore,
  calculateStudentWeekScore,
} from './periodScoring';

/**
 * Calculates the Circle Average score for a single date or a list of dates.
 */
export function calculateCircleAverage(
  circleStudents: Student[],
  dateList: string[],
  attendanceRecords: AttendanceRecord[],
  progressRecords: DailyProgressRecord[] = [],
  customSettings?: ScoringPenaltiesSettings,
  calcMode: 'all_students' | 'attendees_only' = 'all_students',
  todayStr: string = formatLocalDate(new Date())
): {
  averageScore: number;
  totalRegularStudentsCount: number;
  activeAttendeesCount: number;
} {
  const regularStudents = circleStudents.filter(
    (s) => s.status !== 'inactive' && s.enrollmentStatus !== 'discontinued' && !s.isDeleted
  );

  if (regularStudents.length === 0) {
    return { averageScore: 0, totalRegularStudentsCount: 0, activeAttendeesCount: 0 };
  }

  const workingDays = dateList.filter((d) => !isWeekendDay(d) && d <= todayStr);
  if (workingDays.length === 0) {
    return { averageScore: 0, totalRegularStudentsCount: regularStudents.length, activeAttendeesCount: 0 };
  }

  if (workingDays.length === 1) {
    const targetDate = workingDays[0];
    let totalScoreSum = 0;
    let attendeesCount = 0;

    for (const student of regularStudents) {
      const scoreRes = calculateDailyStudentScore(
        student,
        targetDate,
        attendanceRecords,
        progressRecords,
        customSettings
      );

      if (scoreRes.attendanceStatus === 'present' || scoreRes.attendanceStatus === 'late' || scoreRes.attendanceStatus === 'excused' || scoreRes.hasRecitation) {
        attendeesCount++;
      }

      totalScoreSum += scoreRes.compositeScore;
    }

    const divisor = calcMode === 'attendees_only' ? (attendeesCount || 1) : regularStudents.length;
    const avg = Math.round((totalScoreSum / divisor) * 10) / 10;

    return {
      averageScore: Math.min(100, avg),
      totalRegularStudentsCount: regularStudents.length,
      activeAttendeesCount: attendeesCount,
    };
  }

  let totalCirclePeriodSum = 0;
  let activeAttendeesSet = new Set<string>();

  for (const student of regularStudents) {
    let studentSum = 0;
    let attended = false;

    for (const d of workingDays) {
      const res = calculateDailyStudentScore(student, d, attendanceRecords, progressRecords, customSettings);
      studentSum += res.compositeScore;
      if (res.attendanceStatus === 'present' || res.attendanceStatus === 'late' || res.attendanceStatus === 'excused' || res.hasRecitation) {
        attended = true;
      }
    }

    const studentAvg = Math.round((studentSum / workingDays.length) * 10) / 10;
    totalCirclePeriodSum += studentAvg;
    if (attended) activeAttendeesSet.add(student.id);
  }

  const divisor = calcMode === 'attendees_only' ? (activeAttendeesSet.size || 1) : regularStudents.length;
  const avg = Math.round((totalCirclePeriodSum / divisor) * 10) / 10;

  return {
    averageScore: Math.min(100, avg),
    totalRegularStudentsCount: regularStudents.length,
    activeAttendeesCount: activeAttendeesSet.size,
  };
}

/**
 * Centralized, unified calculation for a cohort's weekly performance (both all-students and attendees-only),
 * ensuring 100% identical numbers across GraphicalCharts, ArchivesView, and StatisticsView.
 */
export function calculateUnifiedWeekCohortSummary(params: {
  year: number;
  month: number;
  weekNum: number;
  students?: Student[];
  attendanceRecords?: AttendanceRecord[];
  archive?: MonthArchive | null;
  filterCircleId?: string;
  filterStudentId?: string;
  allowedCircleIds?: Set<string> | null;
  customSettings?: ScoringPenaltiesSettings;
  customStartDate?: string;
}): UnifiedCohortSummary {
  const {
    year,
    month,
    weekNum,
    students = [],
    attendanceRecords = [],
    archive = null,
    filterCircleId = 'all',
    filterStudentId = 'all',
    allowedCircleIds = null,
    customSettings,
    customStartDate,
  } = params;

  const isArchive = Boolean(archive);
  const rawStudents: Student[] = isArchive ? (archive!.studentsSnapshot || []) : students;
  const targetAtt: AttendanceRecord[] = isArchive ? (archive!.attendanceSnapshot || []) : attendanceRecords;
  const evalYear = isArchive ? Number(archive!.trackingYear ?? getHijriParts(archive!.timestamp).year) : Number(year);
  const evalMonth = isArchive ? Number(archive!.trackingMonth ?? getHijriParts(archive!.timestamp).month) : Number(month);
  const effectiveStartDate =
    customStartDate ||
    (isArchive
      ? archive!.startDate || inferStartDateFromAttendance(targetAtt)
      : undefined);

  const cohort = rawStudents.filter((s) => {
    if (!s || s.isDeleted) return false;
    if (allowedCircleIds && (!s.circleId || !allowedCircleIds.has(s.circleId))) return false;
    if (filterCircleId && filterCircleId !== 'all' && s.circleId !== filterCircleId) return false;
    if (filterStudentId && filterStudentId !== 'all' && s.id !== filterStudentId) return false;
    return true;
  });

  let totalScoreAll = 0;
  let totalScoreAttendees = 0;
  let totalCountAll = 0;
  let attendeesCount = 0;
  let dMem = 0,
    dCum = 0,
    dRev = 0,
    dMistakes = 0,
    dMemExp = 0,
    dCumExp = 0,
    dRevExp = 0;

  for (let i = 0; i < cohort.length; i++) {
    const s = cohort[i];
    const wScore = calculateStudentWeekScore(
      s,
      evalYear,
      evalMonth,
      weekNum,
      targetAtt,
      s.dailyProgressRecords || [],
      customSettings,
      effectiveStartDate
    );

    dMem += wScore.memAmount;
    dCum += wScore.cumAmount;
    dRev += wScore.revAmount;
    dMistakes += wScore.mistakes;
    dMemExp += wScore.memTotal || 0;
    dCumExp += wScore.cumTotal || 0;
    dRevExp += wScore.revTotal || 0;

    totalScoreAll += wScore.compositeScore;
    totalCountAll++;

    if (wScore.presentCount > 0 || wScore.hasData) {
      totalScoreAttendees += wScore.compositeScore;
      attendeesCount++;
    }
  }

  return {
    allStudentsScore: totalCountAll > 0 ? Math.round(totalScoreAll / totalCountAll) : 0,
    attendeesOnlyScore: attendeesCount > 0 ? Math.round(totalScoreAttendees / attendeesCount) : 0,
    totalStudentsCount: totalCountAll,
    attendeesCount,
    memAmount: Math.round(dMem * 10) / 10,
    cumAmount: Math.round(dCum * 10) / 10,
    revAmount: Math.round(dRev * 10) / 10,
    mistakes: dMistakes,
    memExpected: Math.round(dMemExp * 10) / 10,
    cumExpected: Math.round(dCumExp * 10) / 10,
    revExpected: Math.round(dRevExp * 10) / 10,
  };
}

/**
 * Centralized, unified calculation for a cohort's monthly performance (both all-students and attendees-only),
 * ensuring 100% identical numbers across GraphicalCharts, ArchivesView, StatisticsView, and Archive creation.
 */
export function calculateUnifiedMonthCohortSummary(params: {
  year: number;
  month: number;
  students?: Student[];
  attendanceRecords?: AttendanceRecord[];
  archive?: MonthArchive | null;
  filterCircleId?: string;
  filterStudentId?: string;
  allowedCircleIds?: Set<string> | null;
  customSettings?: ScoringPenaltiesSettings;
  customStartDate?: string;
}): UnifiedCohortSummary {
  const {
    year,
    month,
    students = [],
    attendanceRecords = [],
    archive = null,
    filterCircleId = 'all',
    filterStudentId = 'all',
    allowedCircleIds = null,
    customSettings,
    customStartDate,
  } = params;

  const isArchive = Boolean(archive);
  if (
    archive &&
    archive.archiveType === 'cycle' &&
    (archive.cycleSnapshot || (Array.isArray(archive.weeksSnapshot) && archive.weeksSnapshot.length > 0))
  ) {
    return calculateUnifiedCycleCohortSummary({
      cycle: archive.cycleSnapshot || {
        id: archive.cycleId || archive.id,
        startDate: archive.startDate || archive.weeksSnapshot?.[0]?.startDate || archive.timestamp.split('T')[0],
        endDate:
          archive.endDate ||
          archive.weeksSnapshot?.[archive.weeksSnapshot.length - 1]?.endDate ||
          archive.timestamp.split('T')[0],
        createdAt: archive.timestamp,
        holidays: archive.holidaysSnapshot || [],
      },
      archive,
      filterCircleId,
      filterStudentId,
      allowedCircleIds,
      customSettings,
      holidays: archive.holidaysSnapshot || [],
    });
  }

  const rawStudents: Student[] = isArchive ? (archive!.studentsSnapshot || []) : students;
  const targetAtt: AttendanceRecord[] = isArchive ? (archive!.attendanceSnapshot || []) : attendanceRecords;
  const evalYear = isArchive ? Number(archive!.trackingYear ?? getHijriParts(archive!.timestamp).year) : Number(year);
  const evalMonth = isArchive ? Number(archive!.trackingMonth ?? getHijriParts(archive!.timestamp).month) : Number(month);
  const effectiveStartDate =
    customStartDate ||
    (isArchive
      ? archive!.startDate || inferStartDateFromAttendance(targetAtt)
      : undefined);

  const cohort = rawStudents.filter((s) => {
    if (!s || s.isDeleted) return false;
    if (allowedCircleIds && (!s.circleId || !allowedCircleIds.has(s.circleId))) return false;
    if (filterCircleId && filterCircleId !== 'all' && s.circleId !== filterCircleId) return false;
    if (filterStudentId && filterStudentId !== 'all' && s.id !== filterStudentId) return false;
    return true;
  });

  let totalScoreAll = 0;
  let totalScoreAttendees = 0;
  let totalCountAll = 0;
  let attendeesCount = 0;
  let dMem = 0,
    dCum = 0,
    dRev = 0,
    dMistakes = 0,
    dMemExp = 0,
    dCumExp = 0,
    dRevExp = 0;

  for (let i = 0; i < cohort.length; i++) {
    const s = cohort[i];
    const mRes = calculateStudentMonthScore(
      s,
      evalYear,
      evalMonth,
      targetAtt,
      s.dailyProgressRecords || [],
      customSettings,
      effectiveStartDate
    );

    dMem += mRes.totalMemAmount;
    dCum += mRes.totalCumAmount;
    dRev += mRes.totalRevAmount;
    dMistakes += mRes.totalMistakes;

    for (let wIdx = 0; wIdx < mRes.weeks.length; wIdx++) {
      const w = mRes.weeks[wIdx];
      dMemExp += w.memTotal || 0;
      dCumExp += w.cumTotal || 0;
      dRevExp += w.revTotal || 0;
    }

    totalScoreAll += mRes.compositeScore;
    totalCountAll++;

    if (mRes.hasData) {
      totalScoreAttendees += mRes.compositeScore;
      attendeesCount++;
    }
  }

  return {
    allStudentsScore: totalCountAll > 0 ? Math.round(totalScoreAll / totalCountAll) : 0,
    attendeesOnlyScore: attendeesCount > 0 ? Math.round(totalScoreAttendees / attendeesCount) : 0,
    totalStudentsCount: totalCountAll,
    attendeesCount,
    memAmount: Math.round(dMem * 10) / 10,
    cumAmount: Math.round(dCum * 10) / 10,
    revAmount: Math.round(dRev * 10) / 10,
    mistakes: dMistakes,
    memExpected: Math.round(dMemExp * 10) / 10,
    cumExpected: Math.round(dCumExp * 10) / 10,
    revExpected: Math.round(dRevExp * 10) / 10,
  };
}

/**
 * يحسب ملخص المجمع أو الحلقة لأسبوع محدد داخل الدورة الأكاديمية.
 */
export function calculateUnifiedCycleWeekCohortSummary(params: {
  cycle: Pick<AcademicCycle, 'id' | 'startDate' | 'endDate' | 'createdAt' | 'holidays'>;
  weekNum: number;
  students?: Student[];
  attendanceRecords?: AttendanceRecord[];
  archive?: MonthArchive | null;
  holidays?: HolidayEntry[];
  filterCircleId?: string;
  filterStudentId?: string;
  allowedCircleIds?: Set<string> | null;
  customSettings?: ScoringPenaltiesSettings;
}): UnifiedCohortSummary {
  const {
    cycle,
    weekNum,
    students = [],
    attendanceRecords = [],
    archive = null,
    holidays = [],
    filterCircleId = 'all',
    filterStudentId = 'all',
    allowedCircleIds = null,
    customSettings,
  } = params;

  const isArchive = Boolean(archive);
  const rawStudents: Student[] = isArchive ? archive!.studentsSnapshot || [] : students;
  const targetAtt: AttendanceRecord[] = isArchive ? archive!.attendanceSnapshot || [] : attendanceRecords;
  const effectiveHolidays = isArchive ? archive!.holidaysSnapshot || holidays : holidays;

  const cohort = rawStudents.filter((s) => {
    if (!s || s.isDeleted) return false;
    if (allowedCircleIds && (!s.circleId || !allowedCircleIds.has(s.circleId))) return false;
    if (filterCircleId && filterCircleId !== 'all' && s.circleId !== filterCircleId) return false;
    if (filterStudentId && filterStudentId !== 'all' && s.id !== filterStudentId) return false;
    return true;
  });

  const mergedHolidays = [...(cycle.holidays || []), ...effectiveHolidays];
  const baseWeeks =
    isArchive && Array.isArray(archive!.weeksSnapshot) && archive!.weeksSnapshot.length > 0
      ? archive!.weeksSnapshot
      : generateCycleWeeks(cycle.startDate, cycle.endDate, mergedHolidays);

  const fallbackWeek = baseWeeks.find((w) => w.weekNumber === weekNum) || baseWeeks[0];
  if (!fallbackWeek) {
    return {
      allStudentsScore: 0,
      attendeesOnlyScore: 0,
      totalStudentsCount: cohort.length,
      attendeesCount: 0,
      memAmount: 0,
      cumAmount: 0,
      revAmount: 0,
      mistakes: 0,
      memExpected: 0,
      cumExpected: 0,
      revExpected: 0,
    };
  }

  let totalScoreAll = 0;
  let totalScoreAttendees = 0;
  let totalCountAll = 0;
  let attendeesCount = 0;
  let dMem = 0;
  let dCum = 0;
  let dRev = 0;
  let dMistakes = 0;
  let dMemExp = 0;
  let dCumExp = 0;
  let dRevExp = 0;

  for (let i = 0; i < cohort.length; i++) {
    const s = cohort[i];
    const studentWeeks =
      isArchive && Array.isArray(archive!.weeksSnapshot) && archive!.weeksSnapshot.length > 0
        ? archive!.weeksSnapshot
        : generateCycleWeeks(cycle.startDate, cycle.endDate, mergedHolidays, s.circleId);
    const targetWeek = studentWeeks.find((w) => w.weekNumber === weekNum) || fallbackWeek;
    const wScore = calculateStudentCycleWeekScore(
      s,
      targetWeek,
      targetAtt,
      s.dailyProgressRecords || [],
      customSettings,
    );

    dMem += wScore.memAmount;
    dCum += wScore.cumAmount;
    dRev += wScore.revAmount;
    dMistakes += wScore.mistakes;
    dMemExp += wScore.memTotal || 0;
    dCumExp += wScore.cumTotal || 0;
    dRevExp += wScore.revTotal || 0;

    totalScoreAll += wScore.compositeScore;
    totalCountAll++;

    if (wScore.presentCount > 0 || wScore.hasData) {
      totalScoreAttendees += wScore.compositeScore;
      attendeesCount++;
    }
  }

  return {
    allStudentsScore: totalCountAll > 0 ? Math.round(totalScoreAll / totalCountAll) : 0,
    attendeesOnlyScore: attendeesCount > 0 ? Math.round(totalScoreAttendees / attendeesCount) : 0,
    totalStudentsCount: totalCountAll,
    attendeesCount,
    memAmount: Math.round(dMem * 10) / 10,
    cumAmount: Math.round(dCum * 10) / 10,
    revAmount: Math.round(dRev * 10) / 10,
    mistakes: dMistakes,
    memExpected: Math.round(dMemExp * 10) / 10,
    cumExpected: Math.round(dCumExp * 10) / 10,
    revExpected: Math.round(dRevExp * 10) / 10,
  };
}

/**
 * يحسب ملخص المجمع أو الحلقة للدورة الأكاديمية كاملة مهما كان عدد أسابيعها.
 */
export function calculateUnifiedCycleCohortSummary(params: {
  cycle: Pick<AcademicCycle, 'id' | 'startDate' | 'endDate' | 'createdAt' | 'holidays'>;
  students?: Student[];
  attendanceRecords?: AttendanceRecord[];
  archive?: MonthArchive | null;
  holidays?: HolidayEntry[];
  filterCircleId?: string;
  filterStudentId?: string;
  allowedCircleIds?: Set<string> | null;
  customSettings?: ScoringPenaltiesSettings;
}): UnifiedCohortSummary {
  const {
    cycle,
    students = [],
    attendanceRecords = [],
    archive = null,
    holidays = [],
    filterCircleId = 'all',
    filterStudentId = 'all',
    allowedCircleIds = null,
    customSettings,
  } = params;

  const isArchive = Boolean(archive);
  const rawStudents: Student[] = isArchive ? archive!.studentsSnapshot || [] : students;
  const targetAtt: AttendanceRecord[] = isArchive ? archive!.attendanceSnapshot || [] : attendanceRecords;
  const effectiveHolidays = isArchive ? archive!.holidaysSnapshot || holidays : holidays;

  const cohort = rawStudents.filter((s) => {
    if (!s || s.isDeleted) return false;
    if (allowedCircleIds && (!s.circleId || !allowedCircleIds.has(s.circleId))) return false;
    if (filterCircleId && filterCircleId !== 'all' && s.circleId !== filterCircleId) return false;
    if (filterStudentId && filterStudentId !== 'all' && s.id !== filterStudentId) return false;
    return true;
  });

  let totalScoreAll = 0;
  let totalScoreAttendees = 0;
  let totalCountAll = 0;
  let attendeesCount = 0;
  let dMem = 0;
  let dCum = 0;
  let dRev = 0;
  let dMistakes = 0;
  let dMemExp = 0;
  let dCumExp = 0;
  let dRevExp = 0;

  const cycleInput =
    isArchive && Array.isArray(archive!.weeksSnapshot) && archive!.weeksSnapshot.length > 0
      ? { ...cycle, weeksSnapshot: archive!.weeksSnapshot }
      : cycle;

  for (let i = 0; i < cohort.length; i++) {
    const s = cohort[i];
    const mRes = calculateStudentCycleScore(
      s,
      cycleInput,
      targetAtt,
      s.dailyProgressRecords || [],
      effectiveHolidays,
      customSettings,
    );

    dMem += mRes.totalMemAmount;
    dCum += mRes.totalCumAmount;
    dRev += mRes.totalRevAmount;
    dMistakes += mRes.totalMistakes;

    for (let wIdx = 0; wIdx < mRes.weeks.length; wIdx++) {
      const w = mRes.weeks[wIdx];
      dMemExp += w.memTotal || 0;
      dCumExp += w.cumTotal || 0;
      dRevExp += w.revTotal || 0;
    }

    totalScoreAll += mRes.compositeScore;
    totalCountAll++;

    if (mRes.hasData) {
      totalScoreAttendees += mRes.compositeScore;
      attendeesCount++;
    }
  }

  return {
    allStudentsScore: totalCountAll > 0 ? Math.round(totalScoreAll / totalCountAll) : 0,
    attendeesOnlyScore: attendeesCount > 0 ? Math.round(totalScoreAttendees / attendeesCount) : 0,
    totalStudentsCount: totalCountAll,
    attendeesCount,
    memAmount: Math.round(dMem * 10) / 10,
    cumAmount: Math.round(dCum * 10) / 10,
    revAmount: Math.round(dRev * 10) / 10,
    mistakes: dMistakes,
    memExpected: Math.round(dMemExp * 10) / 10,
    cumExpected: Math.round(dCumExp * 10) / 10,
    revExpected: Math.round(dRevExp * 10) / 10,
  };
}
