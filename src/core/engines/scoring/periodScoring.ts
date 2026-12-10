/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Period Student Scoring Engine (Week, Month, and Annual Aggregates)
 * Computes weekly, monthly (4-week cycle), and annual (12-month) student scores
 * with memoized state-signature caches.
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
  getCycleActualYear,
  generateCycleWeeks,
  getHijriParts,
  getSchoolWeeksInMonth,
  inferStartDateFromAttendance,
  isWeekendDay,
  parseIsoDateLocal,
} from '../calendar';
import { calculateStudentWeeklyTarget } from '../quran';
import {
  ScoringPenaltiesSettings,
  WeekScoreResult,
  MonthScoreResult,
  getStudentAttendanceFast,
  getStudentAttendanceForDateFast,
  getProgressRecordForDateFast,
  getStudentStateSignature,
} from './scoringConfigAndIndexes';
import { calculateDailyStudentScore } from './dailyScoring';

const _weekScoreCache = new Map<string, WeekScoreResult>();
const _monthScoreCache = new Map<string, MonthScoreResult>();
const MAX_SCORE_CACHE_ENTRIES = 8000;

/**
 * Calculates a student's score for a specific academic week.
 */
export function calculateStudentWeekScore(
  student: Student,
  year: number,
  month: number,
  weekNum: number,
  attendanceRecords: AttendanceRecord[],
  progressRecords: DailyProgressRecord[] = [],
  customSettings?: ScoringPenaltiesSettings,
  customStartDate?: string
): WeekScoreResult {
  const studentAttendance = getStudentAttendanceFast(attendanceRecords, student.id);
  const cacheKey = !customSettings
    ? `W|${year}|${month}|${weekNum}|${getStudentStateSignature(student, studentAttendance, progressRecords, customStartDate)}`
    : '';
  if (cacheKey) {
    const cached = _weekScoreCache.get(cacheKey);
    if (cached) return cached;
  }

  const weeks = getSchoolWeeksInMonth(year, month, customStartDate);
  const targetWeek = weeks.find((w) => w.weekNum === weekNum) || weeks[0];

  if (!targetWeek) {
    return {
      weekNum,
      week: weekNum,
      startDateIso: "",
      endDateIso: "",
      start: new Date(),
      end: new Date(),
      compositeScore: 0,
      totalWeeklyAvg: 0,
      academicScore: 0,
      academicAverage: 0,
      attendanceScore: 0,
      behaviorScore: 0,
      memAmount: 0,
      cumAmount: 0,
      revAmount: 0,
      memTotal: 0,
      cumTotal: 0,
      revTotal: 0,
      memScore: 0,
      cumScore: 0,
      revScore: 0,
      mistakes: 0,
      presentDays: 0,
      lateDays: 0,
      absentDays: 0,
      excusedDays: 0,
      presentCount: 0,
      validSchoolDays: 0,
      totalWorkingDays: 0,
      hasData: false,
    };
  }

  const todayIso = formatLocalDate(new Date());
  const startDateIso = formatLocalDate(targetWeek.start);
  const endDateIso = formatLocalDate(targetWeek.end);

  // 5 School days: Sunday (0) to Thursday (4)
  const days: string[] = [];
  for (let d = 0; d < 5; d++) {
    const dt = new Date(targetWeek.start);
    dt.setDate(dt.getDate() + d);
    days.push(formatLocalDate(dt));
  }

  let sumComposite = 0;
  let sumAcademic = 0;
  let sumAttendance = 0;
  let sumBehavior = 0;
  let evaluatedDaysCount = 0;

  let memAmount = 0;
  let cumAmount = 0;
  let revAmount = 0;
  let mistakes = 0;

  let presentDays = 0;
  let lateDays = 0;
  let absentDays = 0;
  let excusedDays = 0;

  // Check classic fallback cell if present in student.trackingData
  const td = student.trackingData || {};
  const targetProgList = (progressRecords && progressRecords.length > 0) ? progressRecords : student.dailyProgressRecords;

  for (let idx = 0; idx < days.length; idx++) {
    const dayStr = days[idx];
    // O(1) lookup for whether this day has attendance or progress data
    const hasDataToday =
      Boolean(getStudentAttendanceForDateFast(studentAttendance, student.id, dayStr)) ||
      Boolean(getProgressRecordForDateFast(targetProgList, dayStr));

    // Also check classic data cell
    const classicMem = td[`${weekNum}-${idx}-memorization-amount`];
    const hasClassic = classicMem !== undefined && classicMem !== "";

    if (dayStr <= todayIso || Boolean(customStartDate) || hasDataToday || hasClassic) {
      evaluatedDaysCount++;
      const res = calculateDailyStudentScore(student, dayStr, studentAttendance, progressRecords, customSettings);

      sumComposite += res.compositeScore;
      sumAcademic += res.academicScore;
      sumAttendance += res.attendanceScore;
      sumBehavior += res.behaviorScore;

      memAmount += res.memPages;
      cumAmount += res.cumPages;
      revAmount += res.revPages;
      mistakes += res.mistakes;

      if (res.attendanceStatus === 'present') presentDays++;
      else if (res.attendanceStatus === 'late') lateDays++;
      else if (res.attendanceStatus === 'absent') absentDays++;
      else if (res.attendanceStatus === 'excused') excusedDays++;

      if (hasClassic && res.memPages === 0) {
        memAmount += Number(classicMem) || 0;
        cumAmount += Number(td[`${weekNum}-${idx}-cumulative-amount`]) || 0;
        revAmount += Number(td[`${weekNum}-${idx}-review-amount`]) || 0;
        mistakes += Number(td[`${weekNum}-${idx}-memorization-mistakes`]) || 0;
      }
    }
  }

  const resolvedWeeklyTarget = calculateStudentWeeklyTarget(student);
  const memTotal = Math.round(resolvedWeeklyTarget.weeklyMemorizationTargetPages * 10) / 10;
  const cumTotal = Math.round(resolvedWeeklyTarget.weeklyCumulativeTargetPages * 10) / 10;
  const revTotal = Math.round(resolvedWeeklyTarget.weeklyReviewTargetPages * 10) / 10;

  const memScore = memTotal > 0 ? Math.min(100, Math.round((memAmount / memTotal) * 100)) : (memAmount > 0 ? 100 : 0);
  const cumScore = cumTotal > 0 ? Math.min(100, Math.round((cumAmount / cumTotal) * 100)) : (cumAmount > 0 ? 100 : 0);
  const revScore = revTotal > 0 ? Math.min(100, Math.round((revAmount / revTotal) * 100)) : (revAmount > 0 ? 100 : 0);

  const hasData = evaluatedDaysCount > 0 && (presentDays > 0 || lateDays > 0 || absentDays > 0 || excusedDays > 0 || memAmount > 0 || cumAmount > 0 || revAmount > 0);
  const count = Math.max(1, evaluatedDaysCount);

  const finalComposite = hasData ? Math.round(sumComposite / count) : 0;
  const finalAcademic = hasData ? Math.round(sumAcademic / count) : 0;
  const finalAttendance = hasData ? Math.round(sumAttendance / count) : 0;
  const finalBehavior = hasData ? Math.round(sumBehavior / count) : 0;

  const result: WeekScoreResult = {
    weekNum,
    week: weekNum,
    startDateIso,
    endDateIso,
    start: targetWeek.start,
    end: targetWeek.end,
    compositeScore: finalComposite,
    totalWeeklyAvg: finalComposite,
    academicScore: finalAcademic,
    academicAverage: finalAcademic,
    attendanceScore: finalAttendance,
    behaviorScore: finalBehavior,
    memAmount: Math.round(memAmount * 10) / 10,
    cumAmount: Math.round(cumAmount * 10) / 10,
    revAmount: Math.round(revAmount * 10) / 10,
    memTotal,
    cumTotal,
    revTotal,
    memScore,
    cumScore,
    revScore,
    mistakes,
    presentDays,
    lateDays,
    absentDays,
    excusedDays,
    presentCount: presentDays + lateDays + excusedDays,
    validSchoolDays: evaluatedDaysCount || 5,
    totalWorkingDays: evaluatedDaysCount,
    hasData,
  };

  if (cacheKey) {
    if (_weekScoreCache.size >= MAX_SCORE_CACHE_ENTRIES) {
      _weekScoreCache.clear();
    }
    _weekScoreCache.set(cacheKey, result);
  }
  return result;
}

/**
 * Calculates a student's score for a specific academic month.
 * The monthly score is the exact average of its 4 academic weeks.
 */
export function calculateStudentMonthScore(
  student: Student,
  year: number,
  month: number,
  attendanceRecords: AttendanceRecord[],
  progressRecords: DailyProgressRecord[] = [],
  customSettings?: ScoringPenaltiesSettings,
  customStartDate?: string
): MonthScoreResult {
  const studentAttendance = getStudentAttendanceFast(attendanceRecords, student.id);
  const cacheKey = !customSettings
    ? `M|${year}|${month}|${getStudentStateSignature(student, studentAttendance, progressRecords, customStartDate)}`
    : '';
  if (cacheKey) {
    const cached = _monthScoreCache.get(cacheKey);
    if (cached) return cached;
  }

  const weeks: WeekScoreResult[] = [];

  let sumComposite = 0;
  let sumAcademic = 0;
  let sumAttendance = 0;
  let sumBehavior = 0;
  let activeWeeksCount = 0;

  let totalMemAmount = 0;
  let totalCumAmount = 0;
  let totalRevAmount = 0;
  let totalMistakes = 0;

  let presentDays = 0;
  let lateDays = 0;
  let absentDays = 0;
  let excusedDays = 0;

  for (let w = 1; w <= 4; w++) {
    const wRes = calculateStudentWeekScore(
      student,
      year,
      month,
      w,
      studentAttendance,
      progressRecords,
      customSettings,
      customStartDate
    );
    weeks.push(wRes);

    if (wRes.hasData) {
      activeWeeksCount++;
      sumComposite += wRes.compositeScore;
      sumAcademic += wRes.academicScore;
      sumAttendance += wRes.attendanceScore;
      sumBehavior += wRes.behaviorScore;
    }

    totalMemAmount += wRes.memAmount;
    totalCumAmount += wRes.cumAmount;
    totalRevAmount += wRes.revAmount;
    totalMistakes += wRes.mistakes;

    presentDays += wRes.presentDays;
    lateDays += wRes.lateDays;
    absentDays += wRes.absentDays;
    excusedDays += wRes.excusedDays;
  }

  const divisor = Math.max(1, activeWeeksCount);
  const hasData = activeWeeksCount > 0;

  const result: MonthScoreResult = {
    year,
    month,
    compositeScore: hasData ? Math.round(sumComposite / divisor) : 0,
    academicScore: hasData ? Math.round(sumAcademic / divisor) : 0,
    attendanceScore: hasData ? Math.round(sumAttendance / divisor) : 0,
    behaviorScore: hasData ? Math.round(sumBehavior / divisor) : 0,
    weeks,
    totalMemAmount: Math.round(totalMemAmount * 10) / 10,
    totalCumAmount: Math.round(totalCumAmount * 10) / 10,
    totalRevAmount: Math.round(totalRevAmount * 10) / 10,
    totalMistakes,
    presentDays,
    lateDays,
    absentDays,
    excusedDays,
    hasData,
  };

  if (cacheKey) {
    if (_monthScoreCache.size >= MAX_SCORE_CACHE_ENTRIES) {
      _monthScoreCache.clear();
    }
    _monthScoreCache.set(cacheKey, result);
  }
  return result;
}

/**
 * Calculates a student's annual score across all 12 months.
 */
export function calculateStudentYearScore(
  student: Student,
  year: number,
  archives: MonthArchive[] = [],
  attendanceRecords: AttendanceRecord[] = [],
  progressRecords: DailyProgressRecord[] = [],
  customSettings?: ScoringPenaltiesSettings
): {
  year: number;
  compositeScore: number;
  monthlyScores: Array<{ monthIndex: number; monthName: string; score: number; memAmount: number; cumAmount: number; revAmount: number; mistakes: number; hasData: boolean }>;
} {
  const monthsNames = [
    'محرم', 'صفر', 'ربيع الأول', 'ربيع الآخر',
    'جمادى الأولى', 'جمادى الآخرة', 'رجب', 'شعبان',
    'رمضان', 'شوال', 'ذو القعدة', 'ذو الحجة'
  ];

  const nowHijri = getHijriParts(new Date());
  let activeYear = nowHijri.year;
  let activeMonth = nowHijri.month;
  if (typeof localStorage !== 'undefined') {
    const sy = localStorage.getItem('sms_active_tracking_year');
    const sm = localStorage.getItem('sms_active_tracking_month');
    if (sy !== null && sy !== '') activeYear = Number(sy);
    if (sm !== null && sm !== '') activeMonth = Number(sm);
  }

  const monthlyScores: Array<{ monthIndex: number; monthName: string; score: number; memAmount: number; cumAmount: number; revAmount: number; mistakes: number; hasData: boolean }> = [];
  let sumScore = 0;
  let activeMonthsCount = 0;

  for (let m = 0; m < 12; m++) {
    // Check if archived month exists for this year and month
    const archiveForMonth = archives.find((a) => {
      const aYear = a.trackingYear ?? getHijriParts(a.timestamp).year;
      const aMonth = a.trackingMonth ?? getHijriParts(a.timestamp).month;
      return Number(aYear) === Number(year) && Number(aMonth) === Number(m);
    });

    const isCurrentActiveMonth = Number(year) === Number(activeYear) && Number(m) === Number(activeMonth);

    if (!archiveForMonth && !isCurrentActiveMonth) {
      monthlyScores.push({
        monthIndex: m,
        monthName: monthsNames[m],
        score: 0,
        memAmount: 0,
        cumAmount: 0,
        revAmount: 0,
        mistakes: 0,
        hasData: false,
      });
      continue;
    }

    let targetStudent = student;
    let targetAttendance = attendanceRecords;
    let customStartDate: string | undefined = undefined;

    if (archiveForMonth) {
      const snap = archiveForMonth.studentsSnapshot?.find((s: any) => s.id === student.id);
      if (snap) {
        targetStudent = snap;
      } else if (!isCurrentActiveMonth) {
        monthlyScores.push({
          monthIndex: m,
          monthName: monthsNames[m],
          score: 0,
          memAmount: 0,
          cumAmount: 0,
          revAmount: 0,
          mistakes: 0,
          hasData: false,
        });
        continue;
      }
      if (archiveForMonth.attendanceSnapshot) targetAttendance = archiveForMonth.attendanceSnapshot;
      customStartDate =
        archiveForMonth.startDate ||
        inferStartDateFromAttendance(archiveForMonth.attendanceSnapshot || []);
    }

    const mRes = calculateStudentMonthScore(
      targetStudent,
      year,
      m,
      targetAttendance,
      targetStudent.dailyProgressRecords || progressRecords,
      customSettings,
      customStartDate
    );

    if (mRes.hasData) {
      activeMonthsCount++;
      sumScore += mRes.compositeScore;
    }

    monthlyScores.push({
      monthIndex: m,
      monthName: monthsNames[m],
      score: mRes.compositeScore,
      memAmount: mRes.totalMemAmount,
      cumAmount: mRes.totalCumAmount,
      revAmount: mRes.totalRevAmount,
      mistakes: mRes.totalMistakes,
      hasData: mRes.hasData,
    });
  }

  const divisor = Math.max(1, activeMonthsCount);

  return {
    year,
    compositeScore: activeMonthsCount > 0 ? Math.round(sumScore / divisor) : 0,
    monthlyScores,
  };
}

/**
 * يحسب نتيجة الطالب لأسبوع دورة أكاديمية واحد مع احترام أيام الدوام والعطل والإجازات.
 */
export function calculateStudentCycleWeekScore(
  student: Student,
  cycleWeek: CycleWeek,
  attendanceRecords: AttendanceRecord[],
  progressRecords: DailyProgressRecord[] = [],
  customSettings?: ScoringPenaltiesSettings,
): WeekScoreResult {
  const weekNum = cycleWeek.weekNumber;
  const studentAttendance = getStudentAttendanceFast(attendanceRecords, student.id);
  const startDt = parseIsoDateLocal(cycleWeek.startDate);
  const endDt = parseIsoDateLocal(cycleWeek.endDate);
  const days =
    Array.isArray(cycleWeek.schoolDates) && cycleWeek.schoolDates.length > 0
      ? cycleWeek.schoolDates
      : (cycleWeek.dates || []).filter((d) => !isWeekendDay(d));

  const todayIso = formatLocalDate(new Date());
  const td = student.trackingData || {};
  const targetProgList =
    progressRecords && progressRecords.length > 0
      ? progressRecords
      : student.dailyProgressRecords;

  let sumComposite = 0;
  let sumAcademic = 0;
  let sumAttendance = 0;
  let sumBehavior = 0;
  let evaluatedDaysCount = 0;

  let memAmount = 0;
  let cumAmount = 0;
  let revAmount = 0;
  let mistakes = 0;

  let presentDays = 0;
  let lateDays = 0;
  let absentDays = 0;
  let excusedDays = 0;

  for (let idx = 0; idx < days.length; idx++) {
    const dayStr = days[idx];
    const hasDataToday =
      Boolean(getStudentAttendanceForDateFast(studentAttendance, student.id, dayStr)) ||
      Boolean(getProgressRecordForDateFast(targetProgList, dayStr));
    const classicMem = td[`${weekNum}-${idx}-memorization-amount`];
    const hasClassic = classicMem !== undefined && classicMem !== '';

    if (dayStr <= todayIso || hasDataToday || hasClassic) {
      evaluatedDaysCount++;
      const res = calculateDailyStudentScore(
        student,
        dayStr,
        studentAttendance,
        progressRecords,
        customSettings,
      );

      sumComposite += res.compositeScore;
      sumAcademic += res.academicScore;
      sumAttendance += res.attendanceScore;
      sumBehavior += res.behaviorScore;

      memAmount += res.memPages;
      cumAmount += res.cumPages;
      revAmount += res.revPages;
      mistakes += res.mistakes;

      if (res.attendanceStatus === 'present') presentDays++;
      else if (res.attendanceStatus === 'late') lateDays++;
      else if (res.attendanceStatus === 'absent') absentDays++;
      else if (res.attendanceStatus === 'excused') excusedDays++;

      if (hasClassic && res.memPages === 0) {
        memAmount += Number(classicMem) || 0;
        cumAmount += Number(td[`${weekNum}-${idx}-cumulative-amount`]) || 0;
        revAmount += Number(td[`${weekNum}-${idx}-review-amount`]) || 0;
        mistakes += Number(td[`${weekNum}-${idx}-memorization-mistakes`]) || 0;
      }
    }
  }

  const resolvedWeeklyTarget = calculateStudentWeeklyTarget(student);
  const memTotal = Math.round(resolvedWeeklyTarget.weeklyMemorizationTargetPages * 10) / 10;
  const cumTotal = Math.round(resolvedWeeklyTarget.weeklyCumulativeTargetPages * 10) / 10;
  const revTotal = Math.round(resolvedWeeklyTarget.weeklyReviewTargetPages * 10) / 10;

  const memScore =
    memTotal > 0 ? Math.min(100, Math.round((memAmount / memTotal) * 100)) : memAmount > 0 ? 100 : 0;
  const cumScore =
    cumTotal > 0 ? Math.min(100, Math.round((cumAmount / cumTotal) * 100)) : cumAmount > 0 ? 100 : 0;
  const revScore =
    revTotal > 0 ? Math.min(100, Math.round((revAmount / revTotal) * 100)) : revAmount > 0 ? 100 : 0;

  const hasData =
    evaluatedDaysCount > 0 &&
    (presentDays > 0 ||
      lateDays > 0 ||
      absentDays > 0 ||
      excusedDays > 0 ||
      memAmount > 0 ||
      cumAmount > 0 ||
      revAmount > 0);
  const count = Math.max(1, evaluatedDaysCount);

  const finalComposite = hasData ? Math.round(sumComposite / count) : 0;
  const finalAcademic = hasData ? Math.round(sumAcademic / count) : 0;
  const finalAttendance = hasData ? Math.round(sumAttendance / count) : 0;
  const finalBehavior = hasData ? Math.round(sumBehavior / count) : 0;

  return {
    weekNum,
    week: weekNum,
    startDateIso: cycleWeek.startDate,
    endDateIso: cycleWeek.endDate,
    start: isNaN(startDt.getTime()) ? new Date() : startDt,
    end: isNaN(endDt.getTime()) ? new Date() : endDt,
    compositeScore: finalComposite,
    totalWeeklyAvg: finalComposite,
    academicScore: finalAcademic,
    academicAverage: finalAcademic,
    attendanceScore: finalAttendance,
    behaviorScore: finalBehavior,
    memAmount: Math.round(memAmount * 10) / 10,
    cumAmount: Math.round(cumAmount * 10) / 10,
    revAmount: Math.round(revAmount * 10) / 10,
    memTotal,
    cumTotal,
    revTotal,
    memScore,
    cumScore,
    revScore,
    mistakes,
    presentDays,
    lateDays,
    absentDays,
    excusedDays,
    presentCount: presentDays + lateDays + excusedDays,
    validSchoolDays: evaluatedDaysCount || Math.max(1, days.length),
    totalWorkingDays: evaluatedDaysCount,
    hasData,
  };
}

/**
 * يحسب نتيجة الطالب الكاملة عبر جميع أسابيع الدورة الأكاديمية (1..N).
 */
export function calculateStudentCycleScore(
  student: Student,
  cycle: Pick<AcademicCycle, 'id' | 'startDate' | 'endDate' | 'createdAt' | 'holidays'> & {
    weeksSnapshot?: CycleWeek[];
  },
  attendanceRecords: AttendanceRecord[],
  progressRecords: DailyProgressRecord[] = [],
  holidays: HolidayEntry[] = [],
  customSettings?: ScoringPenaltiesSettings,
): MonthScoreResult {
  const mergedHolidays = [...(cycle.holidays || []), ...holidays];
  const cycleWeeks =
    Array.isArray(cycle.weeksSnapshot) && cycle.weeksSnapshot.length > 0 && !holidays.length
      ? cycle.weeksSnapshot
      : generateCycleWeeks(cycle.startDate, cycle.endDate, mergedHolidays, student.circleId);

  const weeks: WeekScoreResult[] = [];
  let sumComposite = 0;
  let sumAcademic = 0;
  let sumAttendance = 0;
  let sumBehavior = 0;
  let activeWeeksCount = 0;

  let totalMemAmount = 0;
  let totalCumAmount = 0;
  let totalRevAmount = 0;
  let totalMistakes = 0;

  let presentDays = 0;
  let lateDays = 0;
  let absentDays = 0;
  let excusedDays = 0;

  for (let i = 0; i < cycleWeeks.length; i++) {
    const wRes = calculateStudentCycleWeekScore(
      student,
      cycleWeeks[i],
      attendanceRecords,
      progressRecords,
      customSettings,
    );
    weeks.push(wRes);

    if (wRes.hasData) {
      activeWeeksCount++;
      sumComposite += wRes.compositeScore;
      sumAcademic += wRes.academicScore;
      sumAttendance += wRes.attendanceScore;
      sumBehavior += wRes.behaviorScore;
    }

    totalMemAmount += wRes.memAmount;
    totalCumAmount += wRes.cumAmount;
    totalRevAmount += wRes.revAmount;
    totalMistakes += wRes.mistakes;

    presentDays += wRes.presentDays;
    lateDays += wRes.lateDays;
    absentDays += wRes.absentDays;
    excusedDays += wRes.excusedDays;
  }

  const divisor = Math.max(1, activeWeeksCount);
  const hasData = activeWeeksCount > 0;

  return {
    year: getCycleActualYear(cycle),
    month: 0,
    compositeScore: hasData ? Math.round(sumComposite / divisor) : 0,
    academicScore: hasData ? Math.round(sumAcademic / divisor) : 0,
    attendanceScore: hasData ? Math.round(sumAttendance / divisor) : 0,
    behaviorScore: hasData ? Math.round(sumBehavior / divisor) : 0,
    weeks,
    totalMemAmount: Math.round(totalMemAmount * 10) / 10,
    totalCumAmount: Math.round(totalCumAmount * 10) / 10,
    totalRevAmount: Math.round(totalRevAmount * 10) / 10,
    totalMistakes,
    presentDays,
    lateDays,
    absentDays,
    excusedDays,
    hasData,
  };
}
