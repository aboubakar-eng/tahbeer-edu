import {
  AcademicCycle,
  AttendanceRecord,
  CycleWeek,
  HolidayEntry,
  MonthArchive,
  Student,
} from '../../types';
import {
  getHijriParts,
  inferStartDateFromAttendance,
} from '../../core/engines/calendar';
import {
  calculateStudentWeekScore,
  calculateStudentMonthScore,
  calculateStudentYearScore,
  evaluateStudentUnifiedPeriod,
  getUnifiedPenaltiesSignature,
  resolveBehaviorRangeSummary,
  getEffectiveStudentJoinDate,
} from '../../core/engines/scoring';
import {
  getRecordsForStudentO1,
  buildStudentStatsCacheKey,
  getCachedStudentStats,
  setCachedStudentStats,
} from '../../core/engines/data';
import {
  calculateStudentWeeklyTarget,
  isMemorizationOffDay,
  linesToPages,
} from '../../core/engines/quran';

export interface ResolveStudentStatsContext {
  studentRecords: AttendanceRecord[];
  archives: MonthArchive[];
  activeTrackingYear: number;
  activeTrackingMonth: number;
  globalCircleSettings: any;
  getCircleTracks: (circleId: string) => any;
  getCircleGeneralSettings: (circleId: string) => any;
}

export interface StudentStatsOptions {
  year?: number;
  month?: number;
  week?: number;
  date?: string;
  archiveStartDate?: string;
  cycle?: Pick<AcademicCycle, 'id' | 'name' | 'startDate' | 'endDate' | 'createdAt' | 'holidays'> | null;
  cycleId?: string;
  cycles?: Array<Pick<AcademicCycle, 'id' | 'name' | 'startDate' | 'endDate' | 'createdAt' | 'holidays' | 'status' | 'archiveId'>>;
  cycleWeeks?: CycleWeek[];
  holidays?: HolidayEntry[];
  archive?: MonthArchive | null;
  unified?: boolean;
}

/**
 * محرك تجميع إحصاءات الطالب (يومي / أسبوعي / شهري / سنوي) مع التخزين المؤقت والبحث في الأرشيف.
 * نُقل حرفياً من App.tsx للحفاظ التام على سلوك الحساب والنتائج دون أي تعديل في المعادلات.
 */
export function resolveStudentStats(
  ctx: ResolveStudentStatsContext,
  student: Student,
  targetPeriod: 'daily' | 'week' | 'month' | 'year',
  options?: StudentStatsOptions,
) {
  const {
    studentRecords = [],
    archives = [],
    activeTrackingYear,
    activeTrackingMonth,
    globalCircleSettings,
    getCircleTracks,
    getCircleGeneralSettings,
  } = ctx;

  const evalYear = options?.year ?? (activeTrackingYear ?? getHijriParts(new Date()).year);
  const evalMonth = options?.month ?? (activeTrackingMonth ?? getHijriParts(new Date()).month);
  const evalWeek = options?.week ?? 1;
  const selectedDateForCache = options?.date || new Date().toISOString().split('T')[0];

  const studentOwnRecords = getRecordsForStudentO1(studentRecords, student.id);

  const explicitCycleKey = options?.cycle?.id || options?.cycleId || options?.archive?.id || '';
  const hasExplicitCycleContext = Boolean(explicitCycleKey || options?.cycles?.length || options?.unified);
  const penaltiesSig = getUnifiedPenaltiesSignature();

  const cacheKey = hasExplicitCycleContext
    ? `${buildStudentStatsCacheKey(
        student,
        studentOwnRecords,
        targetPeriod,
        evalYear,
        evalMonth,
        evalWeek,
        selectedDateForCache,
        options?.archiveStartDate,
        archives.length,
        penaltiesSig,
      )}|CYC:${explicitCycleKey}|YS:${options?.cycles?.length || 0}|UNI:${options?.unified ? 1 : 0}`
    : buildStudentStatsCacheKey(
        student,
        studentOwnRecords,
        targetPeriod,
        evalYear,
        evalMonth,
        evalWeek,
        selectedDateForCache,
        options?.archiveStartDate,
        archives.length,
        penaltiesSig,
      );

  const cachedResult = !hasExplicitCycleContext ? getCachedStudentStats(cacheKey) : undefined;
  if (cachedResult !== undefined) {
    return cachedResult;
  }

  const cacheAndReturn = (res: any) => {
    if (!hasExplicitCycleContext) {
      setCachedStudentStats(cacheKey, res);
    }
    return res;
  };

  const shouldUseUnifiedEngine = Boolean(
    options?.unified ||
      options?.cycle ||
      options?.cycleId ||
      options?.archive?.archiveType === 'cycle' ||
      (targetPeriod === 'year' && options?.cycles && options.cycles.length > 0),
  );

  if (shouldUseUnifiedEngine) {
    return cacheAndReturn(
      evaluateStudentUnifiedPeriod(
        {
          attendanceRecords: studentRecords,
          archives,
          holidays: options?.holidays,
          globalCircleSettings,
          getCircleTracks,
          getCircleGeneralSettings,
          activeTrackingYear,
          activeTrackingMonth,
        },
        student,
        {
          period: targetPeriod,
          date: selectedDateForCache,
          year: evalYear,
          month: evalMonth,
          week: evalWeek,
          archiveStartDate: options?.archiveStartDate,
          cycle: options?.cycle,
          cycleId: options?.cycleId,
          cycles: options?.cycles,
          cycleWeeks: options?.cycleWeeks,
          archive: options?.archive,
          holidays: options?.holidays,
        },
      ),
    );
  }

  if (student.enrollmentStatus === 'on_leave') {
    return cacheAndReturn({
      academicScore: 100,
      attendanceScore: 100,
      behaviorScore: 100,
      avgMistakes: 0,
      overall: 100,
      presentCount: 1,
      absentCount: 0,
      lateCount: 0,
      excusedCount: 0,
      totalScheduledDays: 1,
      totalMemAmount: 0,
      totalMemTarget: 0,
      totalCumAmount: 0,
      totalCumTarget: 0,
      totalRevAmount: 0,
      totalRevTarget: 0,
      totalMistakes: 0,
      purePresentCount: 1,
      positiveNotes: 0,
      negativeNotes: 0,
      hasData: true,
      hasAcademicData: true,
      hasAttendanceData: true,
    });
  }

  if (
    targetPeriod === 'daily' ||
    (options?.date && targetPeriod !== 'week' && targetPeriod !== 'month' && targetPeriod !== 'year')
  ) {
    const selectedDate = selectedDateForCache;
    const dailyRecord = student.dailyProgressRecords?.find((r) => r.date === selectedDate);
    const td = student.trackingData || {};
    const plan = student.smartPlan || {};

    const isMemEnabled = plan.enableMemorization !== false;
    const isCumEnabled = plan.enableCumulative !== false;
    const hasRevAssignment = Boolean(
      plan.currentReviewBlockId ||
        (plan.masteredReviewBlocks && plan.masteredReviewBlocks.length > 0) ||
        (plan.customTarget?.dailyReviewPages && plan.customTarget.dailyReviewPages > 0) ||
        (plan.customTarget?.weeklyReviewPages && plan.customTarget.weeklyReviewPages > 0),
    );
    const isRevEnabled = plan.enableReview !== false && hasRevAssignment;

    const circleTracks = student.circleId ? getCircleTracks(student.circleId) : undefined;
    const circleGen = student.circleId ? getCircleGeneralSettings(student.circleId) : null;
    const effSettings = {
      ...globalCircleSettings,
      workingDaysPerWeek: circleGen?.workingDaysPerWeek || globalCircleSettings.workingDaysPerWeek || 5,
      weeklyWorkingDays: circleGen?.workingDaysPerWeek || globalCircleSettings.weeklyWorkingDays || 5,
      enableWeeklyConsolidation: Boolean(circleGen?.enableWeeklyConsolidation),
    };
    const resolvedTarget = calculateStudentWeeklyTarget(student, effSettings, circleTracks);
    const isMemOffDayToday = isMemorizationOffDay(selectedDate, student.circleId, effSettings);

    const memTarget = isMemEnabled && !isMemOffDayToday ? resolvedTarget.dailyMemorizationPages : 0;
    const cumTarget = isCumEnabled ? resolvedTarget.dailyCumulativePages : 0;
    const revTarget = isRevEnabled ? resolvedTarget.dailyReviewPages : 0;

    const memActual = isMemEnabled
      ? dailyRecord?.memorizationPages !== undefined &&
        dailyRecord?.memorizationPages !== null &&
        dailyRecord.memorizationPages > 0
        ? Number(dailyRecord.memorizationPages)
        : dailyRecord?.memorizationDetails?.linesCount
          ? linesToPages(dailyRecord.memorizationDetails.linesCount)
          : Number(td[`${evalWeek}-0-memorization-amount`]) || 0
      : 0;
    const cumActual = isCumEnabled
      ? dailyRecord?.cumulativePages !== undefined &&
        dailyRecord?.cumulativePages !== null &&
        dailyRecord.cumulativePages > 0
        ? Number(dailyRecord.cumulativePages)
        : dailyRecord?.cumulativeDetails?.linesCount
          ? linesToPages(dailyRecord.cumulativeDetails.linesCount)
          : Number(td[`${evalWeek}-0-cumulative-amount`]) || 0
      : 0;
    const revActual = isRevEnabled
      ? dailyRecord?.reviewPages !== undefined &&
        dailyRecord?.reviewPages !== null &&
        dailyRecord.reviewPages > 0
        ? Number(dailyRecord.reviewPages)
        : dailyRecord?.reviewDetails?.pagesCount || Number(td[`${evalWeek}-0-review-amount`]) || 0
      : 0;

    const recAny = dailyRecord as any;
    const memMistakes = isMemEnabled
      ? recAny?.memorizationMistakes ??
        dailyRecord?.mistakesCount ??
        Number(td[`${evalWeek}-0-memorization-mistakes`]) ??
        0
      : 0;
    const cumMistakes = isCumEnabled
      ? recAny?.cumulativeMistakes ?? Number(td[`${evalWeek}-0-cumulative-mistakes`]) ?? 0
      : 0;
    const revMistakes = isRevEnabled
      ? recAny?.reviewMistakes ?? Number(td[`${evalWeek}-0-review-mistakes`]) ?? 0
      : 0;

    const pMistake = parseFloat(localStorage.getItem('sms_penalty_mistake') || '5');

    const calcTrackScore = (amount: number, target: number, mistakes: number) => {
      if (target === 0) {
        if (amount === 0) return null;
        return Math.max(0, 100 - mistakes * pMistake);
      }
      const ratio = amount >= target - 0.04 ? 1 : Math.min(1, amount / target);
      return Math.max(0, Math.min(100, Math.round(ratio * 100 - mistakes * pMistake)));
    };

    const memScore = isMemEnabled ? calcTrackScore(memActual, memTarget, memMistakes) : null;
    const cumScore = isCumEnabled ? calcTrackScore(cumActual, cumTarget, cumMistakes) : null;
    const revScore = isRevEnabled ? calcTrackScore(revActual, revTarget, revMistakes) : null;

    const wMem = parseFloat(localStorage.getItem('sms_weight_memorization') || '40');
    const wCum = parseFloat(localStorage.getItem('sms_weight_cumulative') || '30');
    const wRev = parseFloat(localStorage.getItem('sms_weight_review') || '30');

    let weightedSum = 0;
    let totalWeight = 0;
    if (memScore !== null) {
      weightedSum += memScore * wMem;
      totalWeight += wMem;
    }
    if (cumScore !== null) {
      weightedSum += cumScore * wCum;
      totalWeight += wCum;
    }
    if (revScore !== null) {
      weightedSum += revScore * wRev;
      totalWeight += wRev;
    }

    const academicScore =
      totalWeight > 0
        ? Math.round(weightedSum / totalWeight)
        : isMemOffDayToday && cumTarget === 0 && revTarget === 0
          ? 100
          : null;

    const attRecord = studentOwnRecords.find((r) => r.date === selectedDate);
    let attendanceScore: number | null = null;
    let presCount = 0;
    let absCount = 0;
    let lCount = 0;
    let excCount = 0;

    const hasDailyRecitation = Boolean(
      dailyRecord &&
        (dailyRecord.totalPages > 0 ||
          memActual > 0 ||
          cumActual > 0 ||
          revActual > 0 ||
          Boolean(dailyRecord.isApproved) ||
          Boolean(
            dailyRecord.memorizationDetails?.displayText &&
              !dailyRecord.memorizationDetails.displayText.includes('لم يُسمّع'),
          )),
    );

    const pLate = parseFloat(localStorage.getItem('sms_penalty_late') || '2.5');
    const pExcused = parseFloat(localStorage.getItem('sms_penalty_excused') || '0');

    if (attRecord) {
      if (attRecord.status === 'present') {
        attendanceScore = 100;
        presCount = 1;
      } else if (attRecord.status === 'excused') {
        attendanceScore = Math.max(0, 100 - pExcused);
        excCount = 1;
      } else if (attRecord.status === 'late') {
        attendanceScore = Math.max(0, 100 - pLate);
        lCount = 1;
      } else if (attRecord.status === 'absent') {
        attendanceScore = 0;
        absCount = 1;
      }
    } else if (hasDailyRecitation) {
      attendanceScore = 100;
      presCount = 1;
    }

    const behRange = resolveBehaviorRangeSummary(
      student,
      selectedDate,
      selectedDate,
      getEffectiveStudentJoinDate(student),
    );
    const dailyBehaviorScore = behRange.behaviorScore;
    const posNotes = behRange.positiveNotes;
    const negNotes = behRange.negativeNotes;

    const weightAcademic = parseFloat(localStorage.getItem('sms_weight_academic') || '60');
    const weightAttendance = parseFloat(localStorage.getItem('sms_weight_attendance') || '25');
    const weightBehavior = parseFloat(localStorage.getItem('sms_weight_behavior') || '15');
    const sumWeights = weightAcademic + weightAttendance + weightBehavior || 100;
    const wA = weightAcademic / sumWeights;
    const wAtt = weightAttendance / sumWeights;
    const wBeh = weightBehavior / sumWeights;

    let overall: number | null = null;
    if (academicScore !== null || attendanceScore !== null) {
      const effAcad = academicScore !== null ? academicScore : 0;
      const effAtt = attendanceScore !== null ? attendanceScore : 0;
      overall = Math.round(effAcad * wA + effAtt * wAtt + dailyBehaviorScore * wBeh);
      overall = Math.max(0, Math.min(100, overall));
    } else {
      overall = Math.round(dailyBehaviorScore * wBeh);
    }

    return cacheAndReturn({
      academicScore,
      memScore,
      cumScore,
      revScore,
      attendanceScore,
      behaviorScore: dailyBehaviorScore,
      avgMistakes: memMistakes + cumMistakes + revMistakes,
      overall,
      presentCount: presCount,
      absentCount: absCount,
      lateCount: lCount,
      excusedCount: excCount,
      totalScheduledDays: attRecord ? 1 : 0,
      totalMemAmount: memActual,
      totalMemTarget: memTarget,
      totalCumAmount: cumActual,
      totalCumTarget: cumTarget,
      totalRevAmount: revActual,
      totalRevTarget: revTarget,
      memMistakes,
      cumMistakes,
      revMistakes,
      totalMistakes: memMistakes + cumMistakes + revMistakes,
      purePresentCount: attRecord?.status === 'present' ? 1 : 0,
      positiveNotes: posNotes,
      negativeNotes: negNotes,
      netBehaviorPoints: behRange.netBehaviorPoints,
      behaviorEvents: behRange.events,
      effectiveJoinDate: getEffectiveStudentJoinDate(student),
      hasData: true,
      hasAcademicData: academicScore !== null,
      hasAttendanceData: attendanceScore !== null,
    });
  }

  const currentHijri = getHijriParts(new Date());

  // Legacy Hijri week/month/year path preserved below for strict baseline parity when unified/cycle is not passed.

  if (targetPeriod === 'week') {
    let customStartDate: string | undefined = options?.archiveStartDate;
    let targetStudent = student;
    let targetAttendance = studentOwnRecords;

    const relevantArchives = archives
      .filter((a) => {
        const timestamp = a.timestamp || new Date().toISOString();
        const dHijri = {
          year: a.trackingYear ?? getHijriParts(timestamp).year,
          month: a.trackingMonth ?? getHijriParts(timestamp).month,
        };
        return Number(dHijri.year) === Number(evalYear) && Number(dHijri.month) === Number(evalMonth);
      })
      .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

    if (relevantArchives.length > 0) {
      const archive = relevantArchives[0];
      const snapshot = archive.studentsSnapshot?.find((s: any) => s.id === student.id);
      if (snapshot) targetStudent = snapshot;
      if (archive.attendanceSnapshot) {
        targetAttendance = getRecordsForStudentO1(archive.attendanceSnapshot, student.id);
      }
      if (!customStartDate) {
        customStartDate = archive.startDate || inferStartDateFromAttendance(archive.attendanceSnapshot || []);
      }
    } else {
      const isCurrentMonth =
        Number(evalYear) === Number(activeTrackingYear ?? currentHijri.year) &&
        Number(evalMonth) === Number(activeTrackingMonth ?? currentHijri.month);
      if (!isCurrentMonth) {
        return cacheAndReturn({
          academicScore: null,
          attendanceScore: null,
          behaviorScore: 100,
          avgMistakes: 0,
          overall: null,
          presentCount: 0,
          totalScheduledDays: 0,
          totalMemAmount: 0,
          totalMemTarget: 0,
          totalCumAmount: 0,
          totalCumTarget: 0,
          totalRevAmount: 0,
          totalRevTarget: 0,
          totalMistakes: 0,
          absentCount: 0,
          lateCount: 0,
          excusedCount: 0,
          purePresentCount: 0,
          positiveNotes: 0,
          negativeNotes: 0,
          hasData: false,
          hasAcademicData: false,
          hasAttendanceData: false,
        });
      }
    }

    const wScore = calculateStudentWeekScore(
      targetStudent,
      evalYear,
      evalMonth,
      evalWeek,
      targetAttendance,
      targetStudent.dailyProgressRecords || [],
      undefined,
      customStartDate,
    );

    const totalExpected = wScore.presentDays + wScore.lateDays + wScore.absentDays + wScore.excusedDays;
    const avgMistakes = totalExpected > 0 ? Number((wScore.mistakes / totalExpected).toFixed(1)) : 0;

    return cacheAndReturn({
      academicScore: wScore.hasData ? wScore.academicScore : null,
      attendanceScore: wScore.hasData ? wScore.attendanceScore : null,
      behaviorScore: wScore.hasData ? wScore.behaviorScore : 100,
      avgMistakes,
      overall: wScore.hasData ? wScore.compositeScore : null,
      presentCount: wScore.presentDays + wScore.lateDays + wScore.excusedDays,
      totalScheduledDays: totalExpected,
      totalMemAmount: wScore.memAmount,
      totalMemTarget: wScore.memTotal,
      totalCumAmount: wScore.cumAmount,
      totalCumTarget: wScore.cumTotal,
      totalRevAmount: wScore.revAmount,
      totalRevTarget: wScore.revTotal,
      totalMistakes: wScore.mistakes,
      absentCount: wScore.absentDays,
      lateCount: wScore.lateDays,
      excusedCount: wScore.excusedDays,
      purePresentCount: wScore.presentDays,
      positiveNotes: 0,
      negativeNotes: 0,
      hasData: wScore.hasData,
      hasAcademicData: wScore.hasData && wScore.academicScore > 0,
      hasAttendanceData: wScore.hasData,
    });
  }

  if (targetPeriod === 'month') {
    let customStartDate: string | undefined = options?.archiveStartDate;
    let targetStudent = student;
    let targetAttendance = studentOwnRecords;

    const relevantArchives = archives
      .filter((a) => {
        const timestamp = a.timestamp || new Date().toISOString();
        const dHijri = {
          year: a.trackingYear ?? getHijriParts(timestamp).year,
          month: a.trackingMonth ?? getHijriParts(timestamp).month,
        };
        return Number(dHijri.year) === Number(evalYear) && Number(dHijri.month) === Number(evalMonth);
      })
      .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

    if (relevantArchives.length > 0) {
      const archive = relevantArchives[0];
      const snapshot = archive.studentsSnapshot?.find((s: any) => s.id === student.id);
      if (snapshot) targetStudent = snapshot;
      if (archive.attendanceSnapshot) {
        targetAttendance = getRecordsForStudentO1(archive.attendanceSnapshot, student.id);
      }
      if (!customStartDate) {
        customStartDate = archive.startDate || inferStartDateFromAttendance(archive.attendanceSnapshot || []);
      }
    } else {
      const isCurrentMonth =
        Number(evalYear) === Number(activeTrackingYear ?? currentHijri.year) &&
        Number(evalMonth) === Number(activeTrackingMonth ?? currentHijri.month);
      if (!isCurrentMonth) {
        return cacheAndReturn({
          academicScore: null,
          attendanceScore: null,
          behaviorScore: 100,
          avgMistakes: 0,
          overall: null,
          presentCount: 0,
          totalScheduledDays: 0,
          totalMemAmount: 0,
          totalMemTarget: 0,
          totalCumAmount: 0,
          totalCumTarget: 0,
          totalRevAmount: 0,
          totalRevTarget: 0,
          totalMistakes: 0,
          absentCount: 0,
          lateCount: 0,
          excusedCount: 0,
          purePresentCount: 0,
          positiveNotes: 0,
          negativeNotes: 0,
          hasData: false,
          hasAcademicData: false,
          hasAttendanceData: false,
        });
      }
    }

    const mScore = calculateStudentMonthScore(
      targetStudent,
      evalYear,
      evalMonth,
      targetAttendance,
      targetStudent.dailyProgressRecords || [],
      undefined,
      customStartDate,
    );

    const totalExpected = mScore.presentDays + mScore.lateDays + mScore.absentDays + mScore.excusedDays;
    const avgMistakes = totalExpected > 0 ? Number((mScore.totalMistakes / totalExpected).toFixed(1)) : 0;

    return cacheAndReturn({
      academicScore: mScore.hasData ? mScore.academicScore : null,
      attendanceScore: mScore.hasData ? mScore.attendanceScore : null,
      behaviorScore: mScore.hasData ? mScore.behaviorScore : 100,
      avgMistakes,
      overall: mScore.hasData ? mScore.compositeScore : null,
      presentCount: mScore.presentDays + mScore.lateDays + mScore.excusedDays,
      totalScheduledDays: totalExpected,
      totalMemAmount: mScore.totalMemAmount,
      totalMemTarget: mScore.weeks.reduce((acc, w) => acc + (w.memTotal || 0), 0),
      totalCumAmount: mScore.totalCumAmount,
      totalCumTarget: mScore.weeks.reduce((acc, w) => acc + (w.cumTotal || 0), 0),
      totalRevAmount: mScore.totalRevAmount,
      totalRevTarget: mScore.weeks.reduce((acc, w) => acc + (w.revTotal || 0), 0),
      totalMistakes: mScore.totalMistakes,
      absentCount: mScore.absentDays,
      lateCount: mScore.lateDays,
      excusedCount: mScore.excusedDays,
      purePresentCount: mScore.presentDays,
      positiveNotes: 0,
      negativeNotes: 0,
      hasData: mScore.hasData,
      hasAcademicData: mScore.hasData && mScore.academicScore > 0,
      hasAttendanceData: mScore.hasData,
    });
  }

  // targetPeriod === "year"
  const yRes = calculateStudentYearScore(
    student,
    evalYear,
    archives,
    studentOwnRecords,
    student.dailyProgressRecords || [],
  );

  let totalMem = 0;
  let totalCum = 0;
  let totalRev = 0;
  let totalMistakes = 0;
  yRes.monthlyScores.forEach((m) => {
    totalMem += m.memAmount;
    totalCum += m.cumAmount;
    totalRev += m.revAmount;
    totalMistakes += m.mistakes;
  });

  const hasYearData = yRes.monthlyScores.some((m) => m.hasData);
  const yearCircleTracks = student.circleId ? getCircleTracks(student.circleId) : undefined;
  const yearCircleGen = student.circleId ? getCircleGeneralSettings(student.circleId) : null;
  const yearEffSettings = {
    ...globalCircleSettings,
    workingDaysPerWeek: yearCircleGen?.workingDaysPerWeek || globalCircleSettings.workingDaysPerWeek || 5,
    weeklyWorkingDays: yearCircleGen?.workingDaysPerWeek || globalCircleSettings.weeklyWorkingDays || 5,
    enableWeeklyConsolidation: Boolean(yearCircleGen?.enableWeeklyConsolidation),
  };
  const yearResolvedTarget = calculateStudentWeeklyTarget(student, yearEffSettings, yearCircleTracks);

  return cacheAndReturn({
    academicScore: hasYearData ? yRes.compositeScore : null,
    attendanceScore: hasYearData ? yRes.compositeScore : null,
    behaviorScore: 100,
    avgMistakes: 0,
    overall: hasYearData ? yRes.compositeScore : null,
    presentCount: 0,
    totalScheduledDays: 0,
    totalMemAmount: totalMem,
    totalMemTarget: Number((yearResolvedTarget.weeklyMemorizationTargetPages * 52).toFixed(1)),
    totalCumAmount: totalCum,
    totalCumTarget: Number((yearResolvedTarget.weeklyCumulativeTargetPages * 52).toFixed(1)),
    totalRevAmount: totalRev,
    totalRevTarget: Number((yearResolvedTarget.weeklyReviewTargetPages * 52).toFixed(1)),
    totalMistakes,
    absentCount: 0,
    lateCount: 0,
    excusedCount: 0,
    purePresentCount: 0,
    positiveNotes: 0,
    negativeNotes: 0,
    hasData: hasYearData,
    hasAcademicData: hasYearData,
    hasAttendanceData: hasYearData,
  });
}
