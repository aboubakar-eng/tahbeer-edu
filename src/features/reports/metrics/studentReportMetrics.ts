import { Student } from "../../../types";
import {
  calculateStudentWeeklyTarget,
  formatQuranSegmentText,
  calculateTargetSegment,
  calculateCumulativeSegment,
  linesToPages,
  isMemorizationOffDay
} from "../../../core/engines/quran";
import { getBlockById, getQuranBlocksByTrack, resolveCumulativeReviewStatus } from "../../../data/quranBlocks";
import { getSurahByNumber } from "../../../data/quranMetadata";

export function getStudentReportMetrics(
  student: Student,
  selectedDate: string,
  selectedWeek: number,
  reportType: "daily" | "weekly" | "monthly" | "annual",
  stats: any,
  circleSettings?: any,
  circleTracks?: any[]
) {
  const plan = student.smartPlan;
  const hasRevAssignment = Boolean(
    plan?.currentReviewBlockId ||
    (plan?.masteredReviewBlocks && plan.masteredReviewBlocks.length > 0) ||
    (plan?.customTarget?.dailyReviewPages && plan.customTarget.dailyReviewPages > 0) ||
    (plan?.customTarget?.weeklyReviewPages && plan.customTarget.weeklyReviewPages > 0)
  );

  const isMemEnabled = plan?.enableMemorization !== false;
  const isCumEnabled = plan?.enableCumulative !== false;
  const isRevEnabled = (plan?.enableReview !== false) && hasRevAssignment;

  const resolvedTarget = calculateStudentWeeklyTarget(student, circleSettings, circleTracks);

  const safeNum = (val: any) => {
    if (val === null || val === undefined) return 0;
    const n = Number(val);
    return isNaN(n) ? 0 : n;
  };

  const isMemOffDayToday =
    reportType === "daily" &&
    isMemorizationOffDay(selectedDate, student.circleId, circleSettings);

  let memTarget = isMemOffDayToday ? 0 : safeNum(resolvedTarget.dailyMemorizationPages);
  let cumTarget = safeNum(resolvedTarget.dailyCumulativePages);
  let revTarget = safeNum(resolvedTarget.dailyReviewPages);

  if (reportType === "weekly") {
    memTarget = safeNum(resolvedTarget.weeklyMemorizationTargetPages);
    cumTarget = safeNum(resolvedTarget.weeklyCumulativeTargetPages);
    revTarget = safeNum(resolvedTarget.weeklyReviewTargetPages);
  } else if (reportType === "monthly") {
    memTarget = safeNum((resolvedTarget.weeklyMemorizationTargetPages * 4).toFixed(1));
    cumTarget = safeNum((resolvedTarget.weeklyCumulativeTargetPages * 4).toFixed(1));
    revTarget = safeNum((resolvedTarget.weeklyReviewTargetPages * 4).toFixed(1));
  } else if (reportType === "annual") {
    memTarget = safeNum((resolvedTarget.weeklyMemorizationTargetPages * 52).toFixed(1));
    cumTarget = safeNum((resolvedTarget.weeklyCumulativeTargetPages * 52).toFixed(1));
    revTarget = safeNum((resolvedTarget.weeklyReviewTargetPages * 52).toFixed(1));
  }

  const dailyRecord = student.dailyProgressRecords?.find((r) => r.date === selectedDate);
  const td = student.trackingData || {};

  let memActual = 0;
  let cumActual = 0;
  let revActual = 0;

  if (reportType === "daily") {
    if (dailyRecord) {
      if (dailyRecord.isAbsent) {
        memActual = 0;
        cumActual = 0;
        revActual = 0;
      } else {
        memActual = safeNum(dailyRecord.memorizationPages || (dailyRecord.memorizationDetails?.linesCount ? linesToPages(dailyRecord.memorizationDetails.linesCount) : 0));
        cumActual = safeNum(dailyRecord.cumulativePages || (dailyRecord.cumulativeDetails?.linesCount ? linesToPages(dailyRecord.cumulativeDetails.linesCount) : 0));
        revActual = safeNum(dailyRecord.reviewPages || dailyRecord.reviewDetails?.pagesCount || 0);
      }
    } else {
      // In smart tracking mode or if student has plans/records, absence or no session today = 0!
      if (plan || (student.dailyProgressRecords && student.dailyProgressRecords.length > 0)) {
        memActual = 0;
        cumActual = 0;
        revActual = 0;
      } else {
        // Classic mode only: find the correct day index (Sunday = 0 .. Thursday = 4)
        const dateObj = new Date(selectedDate);
        const dayOfWeek = isNaN(dateObj.getTime()) ? 0 : dateObj.getDay();
        const effectiveDay = (dayOfWeek >= 0 && dayOfWeek <= 4) ? dayOfWeek : 0;
        memActual = safeNum(td[`${selectedWeek}-${effectiveDay}-memorization-amount`]);
        cumActual = safeNum(td[`${selectedWeek}-${effectiveDay}-cumulative-amount`]);
        revActual = safeNum(td[`${selectedWeek}-${effectiveDay}-review-amount`]);
      }
    }
  } else {
    memActual = safeNum(stats?.totalMemAmount);
    cumActual = safeNum(stats?.totalCumAmount);
    revActual = safeNum(stats?.totalRevAmount);
  }

  const recAny = dailyRecord as any;
  let mistakesCount = 0;
  if (reportType === "daily") {
    mistakesCount = safeNum(recAny?.memorizationMistakes ?? dailyRecord?.mistakesCount ?? td[`${selectedWeek}-0-memorization-mistakes`]) +
      safeNum(recAny?.cumulativeMistakes ?? td[`${selectedWeek}-0-cumulative-mistakes`]) +
      safeNum(recAny?.reviewMistakes ?? td[`${selectedWeek}-0-review-mistakes`]);
  } else {
    mistakesCount = safeNum(stats?.totalMistakes);
  }

  // Helper to detect if a string is just page count or invalid as a Quran passage
  const isOnlyPagesString = (txt?: string) => {
    if (!txt) return true;
    const trimmed = txt.trim();
    return trimmed.endsWith("وجه") || trimmed.endsWith("أوجه") || !isNaN(Number(trimmed));
  };

  // 1. Memorization Text ("المقدار من إلى" طبقاً لمحرك الرصد الذكي)
  let memText = "لا يوجد مقرر";
  let memPagesVsTarget = "لا يوجد مقرر";
  if (isMemEnabled && isMemOffDayToday) {
    let resolvedMemPassage = "";
    if (dailyRecord?.memorizationDetails?.fromSurah && dailyRecord?.memorizationDetails?.toSurah && memActual > 0) {
      resolvedMemPassage = formatQuranSegmentText(
        dailyRecord.memorizationDetails.fromSurah,
        dailyRecord.memorizationDetails.fromAyah || 1,
        dailyRecord.memorizationDetails.toSurah,
        dailyRecord.memorizationDetails.toAyah || 1
      );
    }
    memText = resolvedMemPassage || "لا يوجد حفظ جديد اليوم";
    memPagesVsTarget = `${memActual} من 0`;
  } else if (isMemEnabled && memTarget > 0) {
    let resolvedMemPassage = "";
    if (dailyRecord?.memorizationDetails?.fromSurah && dailyRecord?.memorizationDetails?.toSurah) {
      resolvedMemPassage = formatQuranSegmentText(
        dailyRecord.memorizationDetails.fromSurah,
        dailyRecord.memorizationDetails.fromAyah || 1,
        dailyRecord.memorizationDetails.toSurah,
        dailyRecord.memorizationDetails.toAyah || 1
      );
    } else if (dailyRecord?.memorizationDetails?.displayText) {
      const clean = dailyRecord.memorizationDetails.displayText.replace(/^لم يُسمّع\s*\((.*)\)$/, '$1').trim();
      if (!isOnlyPagesString(clean)) resolvedMemPassage = clean;
    }

    if (!resolvedMemPassage && plan) {
      if (plan.customMemorizationSegment?.displayText) {
        resolvedMemPassage = plan.customMemorizationSegment.displayText;
      } else {
        try {
          const seg = calculateTargetSegment(
            plan.currentSurah || 78,
            plan.currentAyah || 1,
            plan.targetLinesPerDay || 15,
            plan.memorizationDirection || "forward"
          );
          if (seg?.displayText) resolvedMemPassage = seg.displayText;
        } catch {
          // fallback
        }
      }
    }

    if (!resolvedMemPassage && plan?.currentSurah) {
      resolvedMemPassage = `سورة ${getSurahByNumber(plan.currentSurah)?.name || plan.currentSurah}`;
    }

    memText = resolvedMemPassage || "مقرر الحفظ";
    memPagesVsTarget = `${memActual} من ${memTarget}`;
  }

  // 2. Cumulative Text ("المقدار من إلى" طبقاً لمحرك الرصد الذكي)
  let cumText = "لا يوجد مقرر";
  let cumPagesVsTarget = "لا يوجد مقرر";
  if (isCumEnabled && cumTarget > 0) {
    let resolvedCumPassage = "";
    if (dailyRecord?.cumulativeDetails?.fromSurah && dailyRecord?.cumulativeDetails?.toSurah) {
      resolvedCumPassage = formatQuranSegmentText(
        dailyRecord.cumulativeDetails.fromSurah,
        dailyRecord.cumulativeDetails.fromAyah || 1,
        dailyRecord.cumulativeDetails.toSurah,
        dailyRecord.cumulativeDetails.toAyah || 1
      );
    } else if (dailyRecord?.cumulativeDetails?.displayText) {
      const clean = dailyRecord.cumulativeDetails.displayText.replace(/^لم يُسمّع\s*\((.*)\)$/, '$1').trim();
      if (!isOnlyPagesString(clean)) resolvedCumPassage = clean;
    }

    if (!resolvedCumPassage && plan) {
      if (plan.customCumulativeSegment?.displayText) {
        resolvedCumPassage = plan.customCumulativeSegment.displayText;
      } else {
        try {
          const targetSeg = plan.customMemorizationSegment || calculateTargetSegment(
            plan.currentSurah || 78,
            plan.currentAyah || 1,
            plan.targetLinesPerDay || 15,
            plan.memorizationDirection || "forward"
          );
          const autoCum = calculateCumulativeSegment(plan, targetSeg);
          if (autoCum?.displayText) resolvedCumPassage = autoCum.displayText;
        } catch {
          // fallback
        }
      }
    }

    if (!resolvedCumPassage && plan?.cumulativeStartSurah) {
      resolvedCumPassage = `سورة ${getSurahByNumber(plan.cumulativeStartSurah)?.name || ""}`;
    }

    cumText = resolvedCumPassage || "مقرر التراكمي";
    cumPagesVsTarget = `${cumActual} من ${cumTarget}`;
  }

  // 3. Review Text ("المقدار / السورة / الحزب")
  let revText = "لا يوجد مقرر";
  let revPagesVsTarget = "لا يوجد مقرر";
  if (isRevEnabled && revTarget > 0) {
    let resolvedRevPassage = "";
    if (dailyRecord?.reviewDetails?.displayText) {
      const clean = dailyRecord.reviewDetails.displayText.replace(/^لم يُسمّع\s*\((.*)\)$/, '$1').trim();
      if (!isOnlyPagesString(clean)) resolvedRevPassage = clean;
    } else if (dailyRecord?.reviewDetails?.blockName) {
      resolvedRevPassage = dailyRecord.reviewDetails.blockName;
    } else if ((dailyRecord?.reviewDetails?.blockId || (dailyRecord as any)?.reviewBlockId)) {
      const blk = getBlockById(dailyRecord?.reviewDetails?.blockId || (dailyRecord as any)?.reviewBlockId);
      if (blk) resolvedRevPassage = `${blk.name} (ص ${blk.startPage} - ${blk.endPage})`;
    }
    if (!resolvedRevPassage && plan) {
      try {
        const cumStatus = resolveCumulativeReviewStatus(plan);
        const track = plan.reviewTrack || 'half_juz';
        const dir = cumStatus.direction;
        const allBlocks = getQuranBlocksByTrack(track, dir);
        const masteredSet = new Set<string>([
          ...(plan.masteredReviewBlocks || []),
          ...cumStatus.masteredReviewBlocks,
        ]);
        const availableBlocks = allBlocks.filter((b) => masteredSet.has(b.id));
        const validBlockId =
          plan.currentReviewBlockId && availableBlocks.some((b) => b.id === plan.currentReviewBlockId)
            ? plan.currentReviewBlockId
            : availableBlocks[0]?.id || plan.currentReviewBlockId || '';
        const currentReviewBlock = availableBlocks.find((b) => b.id === validBlockId) || availableBlocks[0] || (validBlockId ? getBlockById(validBlockId) : undefined);
        if (currentReviewBlock) {
          resolvedRevPassage = `${currentReviewBlock.name} (ص ${currentReviewBlock.startPage} - ${currentReviewBlock.endPage})`;
        } else if (validBlockId) {
          const blk = getBlockById(validBlockId);
          if (blk) resolvedRevPassage = `${blk.name} (ص ${blk.startPage} - ${blk.endPage})`;
        }
      } catch {
        // fallback
      }
    }

    if (!resolvedRevPassage && plan?.currentReviewBlockId) {
      const blk = getBlockById(plan.currentReviewBlockId);
      if (blk) resolvedRevPassage = `${blk.name} (ص ${blk.startPage} - ${blk.endPage})`;
    }

    revText = resolvedRevPassage || "مقرر المراجعة";
    revPagesVsTarget = `${revActual} من ${revTarget}`;
  }

  return {
    memActual,
    memTarget,
    memText,
    memPagesVsTarget,
    cumActual,
    cumTarget,
    cumText,
    cumPagesVsTarget,
    revActual,
    revTarget,
    revText,
    revPagesVsTarget,
    mistakesCount,
  };
}
