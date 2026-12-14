/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Smart Plan Progression & Review Block Rotation Engine
 * Advances student memorization pointers, handles cumulative gap-bridging/block consolidation,
 * and rotates mastered review blocks.
 */

import { getSurahByNumber } from '../../../data/quranMetadata';
import {
  getBlockById,
  getDirectionalBlockBounds,
  getQuranBlocksByTrack,
  getBlocksCoveredByRange,
  resolveCumulativeReviewStatus,
} from '../../../data/quranBlocks';
import {
  StudentSmartPlan,
  CircleTrackingSettings,
  QuranBlock,
  ReviewTrackType,
  CurriculumSegment,
  DailyProgressRecord,
} from '../../../types';
import { calculateSegmentLines, getAyahCoordinate, getNextAyah, linesToPages } from './mushafLines';
import { calculateTargetSegment, getQuranBlockEnd } from './curriculumSegments';

/**
 * Returns the next review block in sequence (circular loop),
 * respecting the specified direction ('forward' = ascending 1->30, 'backward' = descending 30->1),
 * and strictly rotating ONLY within the allowed/mastered blocks list.
 */
export function getNextReviewBlock(
  currentBlockId: string,
  trackType: ReviewTrackType = 'half_juz',
  direction: 'forward' | 'backward' = 'forward',
  allowedBlockIds?: string[]
): QuranBlock | undefined {
  let blocks = getQuranBlocksByTrack(trackType, direction);
  if (!blocks || blocks.length === 0) return undefined;

  if (allowedBlockIds && allowedBlockIds.length > 0) {
    const filtered = blocks.filter((b) => allowedBlockIds.includes(b.id));
    if (filtered.length > 0) {
      blocks = filtered;
    }
  }

  const currentIndex = blocks.findIndex((b) => b.id === currentBlockId);
  if (currentIndex === -1) {
    return blocks[0];
  }

  // Advancing to the next block moves to the next index in the allowed blocks list
  const nextIndex = (currentIndex + 1) % blocks.length;
  return blocks[nextIndex];
}

/**
 * Default plan factory for a student if none exists.
 */
export function createDefaultSmartPlan(
  circleSettings?: CircleTrackingSettings,
  startSurah: number = 78, // Default to An-Naba (Juz Amma)
  startAyah: number = 1,
  direction: 'forward' | 'backward' = 'backward' // Default to descending in Quran circles
): StudentSmartPlan {
  const defaultReviewTrack = circleSettings?.defaultReviewTrack || 'half_juz';
  const defaultBlocks = getQuranBlocksByTrack(defaultReviewTrack, direction);
  const initialReviewBlock = defaultBlocks[0]?.id || (direction === 'backward' ? 'half-30-2' : 'half-1-1');
  void initialReviewBlock;

  const cumStartS = direction === 'backward' ? (startSurah > 1 ? 114 : startSurah) : 1;
  const cumStartA = 1;

  const planBase: StudentSmartPlan = {
    currentSurah: startSurah,
    currentAyah: startAyah,
    memorizationDirection: direction,
    targetLinesPerDay: circleSettings?.defaultLinesPerDay || 15,
    cumulativeMode: 'accumulative', // Defaults cleanly to continuous accumulative mode (تراكمي مستمر حتى 10 أوجه)
    cumulativeDirection: direction,
    cumulativeStartSurah: cumStartS,
    cumulativeStartAyah: cumStartA,
    cumulativePagesAccumulated: 0,
    cumulativeCapPages: circleSettings?.cumulativeCapPages || 10,
    pendingBufferPages: 0,
    reviewTrack: defaultReviewTrack,
    reviewDirection: direction,
    updatedAt: new Date().toISOString(),
  };

  const status = resolveCumulativeReviewStatus(planBase);

  return {
    ...planBase,
    currentCumulativeBlockId: status.currentCumulativeBlockId,
    currentCumulativeBlockName: status.currentCumulativeBlockName,
    masteredReviewBlocks: status.masteredReviewBlocks,
    currentReviewBlockId: status.masteredReviewBlocks[0] || undefined,
  };
}

/**
 * Advances the student's curriculum plan upon teacher approval:
 * 1. Moves new memorization pointer to the next verse for tomorrow.
 * 2. Updates `yesterdayMemorizedSegment` with today's completed segment.
 * 3. Handles Accumulative & Gap-Bridging cycles:
 *    - In closed milestone mode: stops at target endpoint and celebrates without jumping to Al-Fatihah.
 *    - In open continuous mode: seamlessly consolidates completed 10-page blocks into review.
 */
export function advanceStudentPlan(
  currentPlan: StudentSmartPlan,
  completedSegment: CurriculumSegment,
  options?: {
    completedCumulativeSegment?: CurriculumSegment;
    isManualOverride?: boolean;
    customNextSurah?: number;
    customNextAyah?: number;
    memorizationApproved?: boolean;
    cumulativeApproved?: boolean;
    reviewApproved?: boolean;
    closeGapNow?: boolean; // Teacher explicitly closed weak gap
    continueNextCumulativeBlock?: boolean; // Move forward from finished milestone
  }
): {
  updatedPlan: StudentSmartPlan;
  gapClosed: boolean;
  closedPagesCount: number;
  promotedToReview: boolean;
  consolidationMessage?: string;
} {
  const capPages = currentPlan.cumulativeCapPages || 10;
  void capPages;
  
  const isMemEnabled = currentPlan.enableMemorization !== false;
  const isCumEnabled = currentPlan.enableCumulative !== false;
  const isRevEnabled = currentPlan.enableReview !== false;
  void isRevEnabled;

  const isMemorizationApproved = isMemEnabled && (options?.memorizationApproved !== false);
  const isCumulativeApproved = isCumEnabled && (options?.cumulativeApproved !== false);

  // Calculate next pointer for new memorization based on memorization direction
  const memDirection = currentPlan.memorizationDirection || 'forward';
  let nextPointer = !isMemEnabled
    ? {
        surah: currentPlan.currentSurah || completedSegment.fromSurah,
        ayah: currentPlan.currentAyah || completedSegment.fromAyah,
      }
    : isMemorizationApproved
    ? getNextAyah(completedSegment.toSurah, completedSegment.toAyah, memDirection)
    : {
        surah: currentPlan.currentSurah || completedSegment.fromSurah,
        ayah: currentPlan.currentAyah || completedSegment.fromAyah,
      };
  if (isMemorizationApproved && options?.customNextSurah && options?.customNextAyah) {
    nextPointer = {
      surah: options.customNextSurah,
      ayah: options.customNextAyah,
    };
  }

  let gapClosed = false;
  let closedPagesCount = 0;
  let promotedToReview = false;
  let consolidationMessage: string | undefined = undefined;

  let currentCumulativeMode = currentPlan.cumulativeMode || 'gap_bridging';
  let pendingBuffer = currentPlan.pendingBufferPages || 0;
  const mastered = new Set<string>(currentPlan.masteredReviewBlocks || []);

  const cycleStartSurah =
    options?.completedCumulativeSegment?.fromSurah ||
    currentPlan.cumulativeStartSurah ||
    completedSegment.fromSurah;
  const cycleStartAyah =
    options?.completedCumulativeSegment?.fromAyah ||
    currentPlan.cumulativeStartAyah ||
    completedSegment.fromAyah;

  let nextCumulativeStartSurah = cycleStartSurah;
  let nextCumulativeStartAyah = cycleStartAyah;
  let nextCumulativeAnchorSurah = currentPlan.cumulativeAnchorSurah;
  let nextCumulativeAnchorAyah = currentPlan.cumulativeAnchorAyah;
  let nextCumulativeEndSurah = currentPlan.cumulativeEndSurah;
  let nextCumulativeEndAyah = currentPlan.cumulativeEndAyah;
  let nextCumulativeCurrentEndSurah = currentPlan.cumulativeCurrentEndSurah;
  let nextCumulativeCurrentEndAyah = currentPlan.cumulativeCurrentEndAyah;
  let accumulatedPages = currentPlan.cumulativePagesAccumulated || 0;
  let cumulativeFinished = currentPlan.cumulativeFinished || false;

  // The actual recited cumulative segment
  const cumRecited = options?.completedCumulativeSegment || completedSegment;

  const hasTargetEnd = Boolean(currentPlan.cumulativeHasTargetEnd && currentPlan.cumulativeTargetEndSurah);
  const finalGapEndSurah = currentPlan.cumulativeTargetEndSurah || currentPlan.cumulativeEndSurah || (memDirection === 'backward' ? 1 : 114);
  const finalGapEndAyah = currentPlan.cumulativeTargetEndAyah || currentPlan.cumulativeEndAyah || (memDirection === 'backward' ? 7 : 6);

  const isNaturalBackward = hasTargetEnd
    ? (cycleStartSurah > finalGapEndSurah || (cycleStartSurah === finalGapEndSurah && cycleStartAyah > finalGapEndAyah))
    : (memDirection === 'backward');
  const gapDir: 'forward' | 'backward' = currentPlan.cumulativeDirection || (isNaturalBackward ? 'backward' : memDirection);
  const dailyLines = currentPlan.cumulativeGapDailyLines || currentPlan.cumulativeDailyLines || currentPlan.targetLinesPerDay || 15;

  const todayRecitedEndS = cumRecited.toSurah;
  const todayRecitedEndA = cumRecited.toAyah;

  // 1. Discover historical memorization blocks from journey start up to today's progress
  const originSurah = (memDirection === 'backward' || gapDir === 'backward') ? 114 : 1;
  const originAyah = (memDirection === 'backward' || gapDir === 'backward') ? 6 : 1;
  const reachedSurah = (memDirection === 'backward' || gapDir === 'backward')
    ? Math.min(
        currentPlan.cumulativeCurrentEndSurah || currentPlan.currentSurah || 114,
        currentPlan.currentSurah || 114,
        todayRecitedEndS,
        nextPointer.surah
      )
    : Math.max(
        currentPlan.cumulativeCurrentEndSurah || currentPlan.currentSurah || 1,
        currentPlan.currentSurah || 1,
        todayRecitedEndS,
        nextPointer.surah
      );
  const reachedAyah = todayRecitedEndA || currentPlan.currentAyah || 1;

  const overallCovered = getBlocksCoveredByRange(
    originSurah,
    originAyah,
    reachedSurah,
    reachedAyah,
    gapDir,
    currentPlan.reviewTrack || 'half_juz'
  );
  overallCovered.forEach((b) => mastered.add(b.id));

  // 2. Also discover from current cumulative window
  if (cycleStartSurah && todayRecitedEndS) {
    const windowCovered = getBlocksCoveredByRange(
      cycleStartSurah,
      cycleStartAyah,
      todayRecitedEndS,
      todayRecitedEndA,
      gapDir,
      currentPlan.reviewTrack || 'half_juz'
    );
    windowCovered.forEach((b) => mastered.add(b.id));
  }

  // Determine current Block boundary (e.g. Al-A'la 19 for Hizb 60)
  const blockBoundary = getQuranBlockEnd(cycleStartSurah, cycleStartAyah, gapDir);

  // Check if block boundary was reached today
  const isBlockFinished = gapDir === 'backward'
    ? (todayRecitedEndS < blockBoundary.endSurah || (todayRecitedEndS === blockBoundary.endSurah && todayRecitedEndA >= blockBoundary.endAyah))
    : (todayRecitedEndS > blockBoundary.endSurah || (todayRecitedEndS === blockBoundary.endSurah && todayRecitedEndA >= blockBoundary.endAyah));

  // Check if closed target was reached today (if target is active)
  const isFinalGapReached = hasTargetEnd && (options?.closeGapNow || (gapDir === 'backward'
    ? (todayRecitedEndS < finalGapEndSurah || (todayRecitedEndS === finalGapEndSurah && todayRecitedEndA >= finalGapEndAyah))
    : (todayRecitedEndS > finalGapEndSurah || (todayRecitedEndS === finalGapEndSurah && todayRecitedEndA >= finalGapEndAyah))));

  // Check if end of Quran was reached in open mode
  const isQuranKhatmahReached = !hasTargetEnd && (gapDir === 'backward'
    ? (todayRecitedEndS === 1 && todayRecitedEndA >= 7)
    : (todayRecitedEndS === 114 && todayRecitedEndA >= 6));

  if (!isCumulativeApproved) {
    // Student did not recite cumulative: freeze endpoint so tomorrow recites the same portion
    nextCumulativeCurrentEndSurah = currentPlan.cumulativeCurrentEndSurah;
    nextCumulativeCurrentEndAyah = currentPlan.cumulativeCurrentEndAyah;
    nextCumulativeStartSurah = currentPlan.cumulativeStartSurah || cycleStartSurah;
    nextCumulativeStartAyah = currentPlan.cumulativeStartAyah || cycleStartAyah;
    accumulatedPages = currentPlan.cumulativePagesAccumulated || 0;
    cumulativeFinished = currentPlan.cumulativeFinished || false;
  } else if (isFinalGapReached) {
    // 🏆 Closed milestone reached! Stop and celebrate without jumping anywhere!
    gapClosed = true;
    const totalCycleLines = calculateSegmentLines(cycleStartSurah, cycleStartAyah, todayRecitedEndS, todayRecitedEndA, gapDir);
    closedPagesCount = linesToPages(totalCycleLines);
    pendingBuffer += closedPagesCount;
    promotedToReview = true;
    
    // Automatically discover and unlock all blocks covered by this cumulative range
    const coveredBlocks = getBlocksCoveredByRange(
      cycleStartSurah,
      cycleStartAyah,
      todayRecitedEndS,
      todayRecitedEndA,
      gapDir,
      currentPlan.reviewTrack || 'half_juz'
    );
    coveredBlocks.forEach((b) => mastered.add(b.id));
    if (blockBoundary.blockId) {
      mastered.add(blockBoundary.blockId);
    }

    cumulativeFinished = true;
    nextCumulativeCurrentEndSurah = finalGapEndSurah;
    nextCumulativeCurrentEndAyah = finalGapEndAyah;
    accumulatedPages = closedPagesCount;
    consolidationMessage = `🎉 مبارك! تم إغلاق الفجوة وتثبيتها بالكامل (${closedPagesCount} أوجه)! تم ضم المقدار لوعاء المراجعة القديمة.`;
  } else if (isQuranKhatmahReached) {
    // 🏆 Entire Quran completed in open cumulative!
    gapClosed = true;
    const totalCycleLines = calculateSegmentLines(cycleStartSurah, cycleStartAyah, todayRecitedEndS, todayRecitedEndA, gapDir);
    closedPagesCount = linesToPages(totalCycleLines);
    pendingBuffer += closedPagesCount;
    promotedToReview = true;
    
    // Automatically discover and unlock all blocks
    const coveredBlocks = getBlocksCoveredByRange(
      cycleStartSurah,
      cycleStartAyah,
      todayRecitedEndS,
      todayRecitedEndA,
      gapDir,
      currentPlan.reviewTrack || 'half_juz'
    );
    coveredBlocks.forEach((b) => mastered.add(b.id));
    if (blockBoundary.blockId) {
      mastered.add(blockBoundary.blockId);
    }
    cumulativeFinished = true;
    consolidationMessage = `🏆 ما شاء الله تبارك الله! تم إتمام ختم كامل القرآن الكريم بالتراكمي بنجاح!`;
  } else if (isBlockFinished) {
    // 🔄 Standard 10-page block finished (e.g. Hizb 60: An-Nas to Al-A'la)!
    gapClosed = true;
    const totalCycleLines = calculateSegmentLines(cycleStartSurah, cycleStartAyah, todayRecitedEndS, todayRecitedEndA, gapDir);
    closedPagesCount = linesToPages(totalCycleLines);
    pendingBuffer += closedPagesCount;
    promotedToReview = true;
    
    // Automatically discover and unlock all blocks covered by this cumulative range
    const coveredBlocks = getBlocksCoveredByRange(
      cycleStartSurah,
      cycleStartAyah,
      todayRecitedEndS,
      todayRecitedEndA,
      gapDir,
      currentPlan.reviewTrack || 'half_juz'
    );
    coveredBlocks.forEach((b) => mastered.add(b.id));
    if (blockBoundary.blockId) {
      mastered.add(blockBoundary.blockId);
    }

    // Start next block cycle seamlessly (e.g. At-Tariq 1)
    const nextCycleStart = getNextAyah(blockBoundary.endSurah, blockBoundary.endAyah, gapDir);
    nextCumulativeStartSurah = nextCycleStart.surah;
    nextCumulativeStartAyah = nextCycleStart.ayah;
    nextCumulativeAnchorSurah = nextCycleStart.surah;
    nextCumulativeAnchorAyah = nextCycleStart.ayah;
    nextCumulativeCurrentEndSurah = undefined;
    nextCumulativeCurrentEndAyah = undefined;
    accumulatedPages = 0;
    cumulativeFinished = false;

    const nextSurahName = getSurahByNumber(nextCycleStart.surah)?.name || '';
    consolidationMessage = `🎉 اكتملت كتلة ${blockBoundary.blockName} بنجاح (${closedPagesCount} أوجه)! تم ضمها للمراجعة وبدء الدورة التراكمية التالية من سورة ${nextSurahName}.`;
  } else {
    // Block is NOT yet finished -> tomorrow's new daily portion starts at the very next ayah after today's end
    const tomorrowStart = getNextAyah(todayRecitedEndS, todayRecitedEndA, gapDir);
    nextCumulativeAnchorSurah = tomorrowStart.surah;
    nextCumulativeAnchorAyah = tomorrowStart.ayah;

    const nextEndChunk = calculateTargetSegment(tomorrowStart.surah, tomorrowStart.ayah, dailyLines, gapDir);
    
    // Ensure tomorrow's endpoint does not overshoot block boundary
    let tomorrowEndS = nextEndChunk.toSurah;
    let tomorrowEndA = nextEndChunk.toAyah;
    
    const limitS = hasTargetEnd ? finalGapEndSurah : blockBoundary.endSurah;
    const limitA = hasTargetEnd ? finalGapEndAyah : blockBoundary.endAyah;

    if (gapDir === 'backward' && (tomorrowEndS < limitS || (tomorrowEndS === limitS && tomorrowEndA > limitA))) {
      tomorrowEndS = limitS;
      tomorrowEndA = limitA;
    } else if (gapDir === 'forward' && (tomorrowEndS > limitS || (tomorrowEndS === limitS && tomorrowEndA > limitA))) {
      tomorrowEndS = limitS;
      tomorrowEndA = limitA;
    }

    nextCumulativeCurrentEndSurah = tomorrowEndS;
    nextCumulativeCurrentEndAyah = tomorrowEndA;
    nextCumulativeStartSurah = cycleStartSurah; // Stays fixed at cycle start (e.g. An-Nas 1)
    nextCumulativeStartAyah = cycleStartAyah;
    
    const totalAccumLines = calculateSegmentLines(cycleStartSurah, cycleStartAyah, tomorrowEndS, tomorrowEndA, gapDir);
    accumulatedPages = linesToPages(totalAccumLines);
  }

  const masteredList = Array.from(mastered);

  // Review track advancement if review was completed and student actually has mastered blocks
  let nextReviewBlockId = currentPlan.currentReviewBlockId;
  if (masteredList.length === 0) {
    nextReviewBlockId = undefined;
  } else if (options?.reviewApproved && currentPlan.currentReviewBlockId && masteredList.includes(currentPlan.currentReviewBlockId)) {
    const nextBlock = getNextReviewBlock(
      currentPlan.currentReviewBlockId,
      currentPlan.reviewTrack,
      currentPlan.reviewDirection || 'backward',
      masteredList
    );
    if (nextBlock) {
      nextReviewBlockId = nextBlock.id;
    }
  } else if (!nextReviewBlockId || !masteredList.includes(nextReviewBlockId)) {
    nextReviewBlockId = masteredList[0];
  }

  const cumStatus = resolveCumulativeReviewStatus({
    cumulativeStartSurah: nextCumulativeStartSurah,
    cumulativeStartAyah: nextCumulativeStartAyah,
    cumulativeDirection: gapDir,
    memorizationDirection: memDirection,
    reviewTrack: currentPlan.reviewTrack,
    reviewDirection: currentPlan.reviewDirection,
    masteredReviewBlocks: masteredList,
    cumulativeFinished: cumulativeFinished,
  });

  const finalMasteredList = cumStatus.masteredReviewBlocks;
  if (!nextReviewBlockId || !finalMasteredList.includes(nextReviewBlockId)) {
    nextReviewBlockId = finalMasteredList[0];
  }

  const updatedPlan: StudentSmartPlan = {
    ...currentPlan,
    currentCumulativeBlockId: cumStatus.currentCumulativeBlockId,
    currentCumulativeBlockName: cumStatus.currentCumulativeBlockName,
    masteredReviewBlocks: finalMasteredList,
    currentReviewBlockId: nextReviewBlockId,
    currentSurah: nextPointer.surah,
    currentAyah: nextPointer.ayah,
    customMemorizationSegment: isMemorizationApproved ? undefined : currentPlan.customMemorizationSegment,
    customCumulativeSegment: isCumulativeApproved ? undefined : currentPlan.customCumulativeSegment,
    cumulativeMode: currentCumulativeMode,
    cumulativeStartSurah: nextCumulativeStartSurah,
    cumulativeStartAyah: nextCumulativeStartAyah,
    cumulativeAnchorSurah: nextCumulativeAnchorSurah,
    cumulativeAnchorAyah: nextCumulativeAnchorAyah,
    cumulativeEndSurah: nextCumulativeEndSurah,
    cumulativeEndAyah: nextCumulativeEndAyah,
    cumulativeCurrentEndSurah: nextCumulativeCurrentEndSurah,
    cumulativeCurrentEndAyah: nextCumulativeCurrentEndAyah,
    cumulativePagesAccumulated: Number(accumulatedPages.toFixed(2)),
    pendingBufferPages: Number(pendingBuffer.toFixed(2)),
    yesterdayMemorizedSegment: isMemorizationApproved ? completedSegment : currentPlan.yesterdayMemorizedSegment,
    cumulativeFinished: cumulativeFinished,
    lastCompletedGapMessage: consolidationMessage,
    updatedAt: new Date().toISOString(),
  };

  return {
    updatedPlan,
    gapClosed,
    closedPagesCount,
    promotedToReview,
    consolidationMessage,
  };
}

/**
 * Resolves the weekly consolidated Old Review block for the Thursday consolidation day
 * (when `enableWeeklyConsolidation` is enabled).
 * Spans from the first surah/ayah the student began Old Review with on Sunday
 * to the last surah/ayah they reached on Wednesday (or the last working day before consolidation),
 * working automatically for `hizb`, `half_juz`, and `juz` review tracks in both `backward` and `forward` directions.
 */
export function resolveWeeklyConsolidatedOldReviewBlock(params: {
  studentPlan: StudentSmartPlan;
  records: DailyProgressRecord[];
  selectedDateIso: string;
  workingDaysPerWeek?: number;
  enableWeeklyConsolidation?: boolean;
}): QuranBlock | undefined {
  const { studentPlan, records, selectedDateIso, enableWeeklyConsolidation } = params;
  if (!enableWeeklyConsolidation || studentPlan.enableReview === false) {
    return undefined;
  }

  const cleanIso = String(selectedDateIso || '').split('T')[0];
  const parts = cleanIso.split('-').map(Number);
  if (parts.length !== 3 || isNaN(parts[0]) || isNaN(parts[1]) || isNaN(parts[2])) {
    return undefined;
  }

  const targetDate = new Date(parts[0], parts[1] - 1, parts[2]);
  const dayOfWeek = targetDate.getDay();
  const effectiveMemDays = Math.min(4, params.workingDaysPerWeek || 5);
  if (dayOfWeek < effectiveMemDays || dayOfWeek > 4) {
    return undefined;
  }

  const revDir: 'forward' | 'backward' =
    studentPlan.reviewDirection ||
    studentPlan.memorizationDirection ||
    studentPlan.cumulativeDirection ||
    'backward';
  const trackType: ReviewTrackType = studentPlan.reviewTrack || 'half_juz';
  const allDirectionalBlocks = getQuranBlocksByTrack(trackType, revDir);
  if (!allDirectionalBlocks.length) return undefined;

  const allowedIds = studentPlan.masteredReviewBlocks;
  const sequenceBlocks =
    allowedIds && allowedIds.length > 0
      ? allDirectionalBlocks.filter((b) => allowedIds.includes(b.id))
      : allDirectionalBlocks;
  const activeSequence = sequenceBlocks.length > 0 ? sequenceBlocks : allDirectionalBlocks;

  const formatLocalIso = (dt: Date): string => {
    const y = dt.getFullYear();
    const m = String(dt.getMonth() + 1).padStart(2, '0');
    const d = String(dt.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  };

  // Sunday of the selected week (dayOfWeek = 0)
  const sundayDate = new Date(parts[0], parts[1] - 1, parts[2] - dayOfWeek);
  const recordByDate = new Map<string, DailyProgressRecord>();
  for (const r of records || []) {
    const dIso = String(r.date || '').split('T')[0];
    if (dIso) recordByDate.set(dIso, r);
  }

  interface DayReviewSpan {
    blockId?: string;
    fromSurah: number;
    fromAyah: number;
    toSurah: number;
    toAyah: number;
    startPage: number;
    endPage: number;
    pages: number;
  }

  const extractRecordedDaySpan = (rec?: DailyProgressRecord): DayReviewSpan | undefined => {
    if (!rec || rec.isAbsent) return undefined;
    const revPages = Number(rec.tracks?.review?.completedPages ?? rec.reviewPages ?? 0);
    const revApproved = rec.tracks?.review ? rec.tracks.review.approved : revPages > 0;
    if (!revApproved && revPages <= 0 && !rec.reviewBlockId && !rec.reviewDetails?.blockId) {
      return undefined;
    }

    const blkId =
      rec.tracks?.review?.completedRange?.blockId ||
      rec.reviewDetails?.blockId ||
      rec.reviewBlockId;
    if (blkId) {
      const rawBlk = getBlockById(blkId);
      if (rawBlk) {
        const bounds = getDirectionalBlockBounds(rawBlk, revDir);
        return {
          blockId: rawBlk.id,
          fromSurah: bounds.startSurah,
          fromAyah: bounds.startAyah,
          toSurah: bounds.endSurah,
          toAyah: bounds.endAyah,
          startPage: rawBlk.startPage,
          endPage: rawBlk.endPage,
          pages: revPages > 0 ? revPages : rawBlk.totalPages,
        };
      }
    }

    const cRange = rec.tracks?.review?.completedRange;
    const fS = cRange?.fromSurah ?? rec.reviewDetails?.fromSurah;
    const fA = cRange?.fromAyah ?? rec.reviewDetails?.fromAyah ?? 1;
    const tS = cRange?.toSurah ?? rec.reviewDetails?.toSurah;
    const tA = cRange?.toAyah ?? rec.reviewDetails?.toAyah ?? 1;
    if (fS && tS) {
      const fakeBlock: QuranBlock = {
        id: blkId || `custom-${fS}-${tS}`,
        name: '',
        type: trackType,
        startPage: getAyahCoordinate(Math.min(fS, tS), 1).page,
        endPage: getAyahCoordinate(Math.max(fS, tS), Math.max(fA, tA)).page,
        totalPages: revPages || 10,
        startSurah: fS,
        startAyah: fA,
        endSurah: tS,
        endAyah: tA,
      };
      const bounds = getDirectionalBlockBounds(fakeBlock, revDir);
      return {
        blockId: blkId,
        fromSurah: bounds.startSurah,
        fromAyah: bounds.startAyah,
        toSurah: bounds.endSurah,
        toAyah: bounds.endAyah,
        startPage: fakeBlock.startPage,
        endPage: fakeBlock.endPage,
        pages: fakeBlock.totalPages,
      };
    }

    return undefined;
  };

  // Collect recorded spans for Sunday (0) .. Wednesday (effectiveMemDays - 1)
  const recordedSpansByDay: (DayReviewSpan | undefined)[] = [];
  let lastRecordedDayIdx = -1;
  let firstRecordedDayIdx = -1;
  for (let d = 0; d < effectiveMemDays; d++) {
    const dt = new Date(sundayDate.getFullYear(), sundayDate.getMonth(), sundayDate.getDate() + d);
    const iso = formatLocalIso(dt);
    const span = extractRecordedDaySpan(recordByDate.get(iso));
    recordedSpansByDay.push(span);
    if (span) {
      if (firstRecordedDayIdx === -1) firstRecordedDayIdx = d;
      lastRecordedDayIdx = d;
    }
  }

  const daySpans: DayReviewSpan[] = [];

  if (lastRecordedDayIdx !== -1) {
    // Use recorded days, and for any unrecorded days AFTER the last recorded day, project from the sequence
    let simBlockId =
      recordedSpansByDay[lastRecordedDayIdx]?.blockId ||
      studentPlan.currentReviewBlockId ||
      activeSequence[0].id;

    // If the student's currentReviewBlockId already rotated after the last recorded day,
    // use currentReviewBlockId as the next unrecorded day's block; otherwise advance one step.
    const lastRecordedBlockId = recordedSpansByDay[lastRecordedDayIdx]?.blockId;
    let nextUnrecordedBlockId = studentPlan.currentReviewBlockId;
    if (!nextUnrecordedBlockId || nextUnrecordedBlockId === lastRecordedBlockId) {
      const nextBlk = getNextReviewBlock(
        simBlockId,
        trackType,
        revDir,
        activeSequence.map((b) => b.id)
      );
      nextUnrecordedBlockId = nextBlk?.id || simBlockId;
    }

    for (let d = 0; d < effectiveMemDays; d++) {
      const recSpan = recordedSpansByDay[d];
      if (recSpan) {
        daySpans.push(recSpan);
      } else if (d > lastRecordedDayIdx) {
        const blk =
          activeSequence.find((b) => b.id === nextUnrecordedBlockId) ||
          allDirectionalBlocks.find((b) => b.id === nextUnrecordedBlockId) ||
          activeSequence[0];
        if (blk) {
          daySpans.push({
            blockId: blk.id,
            fromSurah: blk.startSurah,
            fromAyah: blk.startAyah,
            toSurah: blk.endSurah,
            toAyah: blk.endAyah,
            startPage: blk.startPage,
            endPage: blk.endPage,
            pages: blk.totalPages,
          });
          const nextBlk = getNextReviewBlock(
            blk.id,
            trackType,
            revDir,
            activeSequence.map((b) => b.id)
          );
          if (nextBlk) {
            nextUnrecordedBlockId = nextBlk.id;
          }
        }
      }
    }
  } else {
    // No recorded days yet in this week: project the 4 review days starting from Sunday's block
    let simBlockId = studentPlan.currentReviewBlockId || activeSequence[0].id;
    for (let d = 0; d < effectiveMemDays; d++) {
      const blk =
        activeSequence.find((b) => b.id === simBlockId) ||
        allDirectionalBlocks.find((b) => b.id === simBlockId) ||
        activeSequence[0];
      if (blk) {
        daySpans.push({
          blockId: blk.id,
          fromSurah: blk.startSurah,
          fromAyah: blk.startAyah,
          toSurah: blk.endSurah,
          toAyah: blk.endAyah,
          startPage: blk.startPage,
          endPage: blk.endPage,
          pages: blk.totalPages,
        });
        const nextBlk = getNextReviewBlock(
          blk.id,
          trackType,
          revDir,
          activeSequence.map((b) => b.id)
        );
        if (nextBlk) {
          simBlockId = nextBlk.id;
        }
      }
    }
  }

  if (daySpans.length === 0) return undefined;

  const firstSpan = daySpans[0];
  const lastSpan = daySpans[daySpans.length - 1];
  const firstSurahName = getSurahByNumber(firstSpan.fromSurah)?.name || '';
  const lastSurahName = getSurahByNumber(lastSpan.toSurah)?.name || '';
  const minPage = Math.min(...daySpans.map((s) => Math.min(s.startPage, s.endPage)));
  const maxPage = Math.max(...daySpans.map((s) => Math.max(s.startPage, s.endPage)));
  const totalPages = Number(daySpans.reduce((sum, s) => sum + (s.pages || 0), 0).toFixed(2));

  return {
    id: `weekly-consolidated-${firstSpan.fromSurah}-${lastSpan.toSurah}`,
    name: `مراجعة الأسبوع التجميعية (من ${firstSurahName} إلى ${lastSurahName})`,
    type: trackType,
    startPage: minPage,
    endPage: maxPage,
    totalPages: totalPages || 20,
    startSurah: firstSpan.fromSurah,
    startAyah: firstSpan.fromAyah,
    endSurah: lastSpan.toSurah,
    endAyah: lastSpan.toAyah,
  };
}

/**
 * يحوّل «آخر آية أنجزها الطالب» في سورة معينة (0..عدد آيات السورة)
 * إلى نقطة البداية الفعلية في المتابعة (`currentSurah`, `currentAyah`) باستخدام المحرك الرسمي `getNextAyah`.
 * - إذا كانت آخر آية = 0 (لم يبدأ بالسورة بعد) ← تبدأ المتابعة من آية 1 في نفس السورة.
 * - إذا كانت آخر آية < عدد آيات السورة ← تبدأ المتابعة من (آخر آية + 1) في نفس السورة.
 * - إذا أتم آخر آية في السورة ← تنتقل المتابعة تلقائيًا لآية 1 من السورة التالية حسب الاتجاه.
 */
export function resolveNextMemorizationStart(
  reachedSurah: number,
  reachedAyah: number,
  direction: 'forward' | 'backward' = 'forward'
): { currentSurah: number; currentAyah: number; clampedReachedAyah: number; movedToNextSurah: boolean } {
  const safeSurah = Math.min(114, Math.max(1, Math.floor(reachedSurah || 78)));
  const surahMeta = getSurahByNumber(safeSurah);
  const maxAyahs = surahMeta?.numberOfAyahs || 40;
  const clampedReached = Math.min(
    maxAyahs,
    Math.max(0, Number.isFinite(reachedAyah) ? Math.floor(reachedAyah) : 0)
  );

  if (clampedReached <= 0) {
    return {
      currentSurah: safeSurah,
      currentAyah: 1,
      clampedReachedAyah: 0,
      movedToNextSurah: false,
    };
  }

  const next = getNextAyah(safeSurah, clampedReached, direction);
  return {
    currentSurah: next.surah,
    currentAyah: next.ayah,
    clampedReachedAyah: clampedReached,
    movedToNextSurah: next.surah !== safeSurah,
  };
}

/**
 * يستخرج «آخر آية وصل لها الطالب» من نقطة البداية المخزنة في خطة الطالب (`currentSurah`, `currentAyah`).
 */
export function deriveLastReachedFromPlan(
  currentSurah: number,
  currentAyah: number
): { reachedSurah: number; reachedAyah: number } {
  const safeSurah = Math.min(114, Math.max(1, Math.floor(currentSurah || 78)));
  const safeStartAyah = Math.max(1, Math.floor(currentAyah || 1));
  return {
    reachedSurah: safeSurah,
    reachedAyah: Math.max(0, safeStartAyah - 1),
  };
}

/**
 * يحدد ما إذا كان لدى الطالب مقرر مخصص ومُعدّ فعلياً.
 * يحافظ على التوافق الكامل مع الطلاب القدامى الذين يملكون `smartPlan` محفوظاً بدون حقل `isConfigured`.
 */
export function hasConfiguredSmartPlan(
  student?: { smartPlan?: StudentSmartPlan } | null
): boolean {
  if (!student?.smartPlan) return false;
  if (student.smartPlan.isConfigured === false) return false;
  return true;
}

/**
 * المصدر الموحد لقراءة خطة الطالب مع استنساخ نظيف وتطبيع اتجاه المراجعة،
 * أو توليد خطة تأسيسية جاهزة للتعديل عند إنشاء مقرر جديد لطالب بلا مقرر.
 */
export function resolveStudentSmartPlan(
  student?: { smartPlan?: StudentSmartPlan } | null,
  circleSettings?: CircleTrackingSettings
): StudentSmartPlan {
  if (student?.smartPlan) {
    const sp = student.smartPlan;
    const isBackward =
      sp.memorizationDirection === 'backward' ||
      sp.cumulativeDirection === 'backward' ||
      (sp.cumulativeStartSurah !== undefined && sp.cumulativeStartSurah > 1);
    return {
      ...sp,
      reviewDirection: sp.reviewDirection || (isBackward ? 'backward' : 'forward'),
    };
  }

  return {
    ...createDefaultSmartPlan(circleSettings, 78, 1, 'backward'),
    assignedTrack: 'none',
    enableMemorization: true,
    enableCumulative: true,
    enableReview: true,
    targetUnit: 'pages',
    targetPagesDisplay: linesToPages(circleSettings?.defaultLinesPerDay || 15),
    isConfigured: false,
  };
}

/**
 * يضبط السورة وآية البداية المباشرة للمقرر ضمن النطاق الصحيح للسورة (من 1 إلى عدد آياتها)
 * بدون أي إزاحة (+1 / -1) ليعرض في المتابعة بدءاً من نفس الآية المدخلة.
 */
export function clampDirectMemorizationStart(
  surahNumber: number,
  ayahNumber: number
): { currentSurah: number; currentAyah: number; maxAyahs: number } {
  const safeSurah = Math.min(114, Math.max(1, Math.floor(surahNumber || 78)));
  const surahMeta = getSurahByNumber(safeSurah);
  const maxAyahs = surahMeta?.numberOfAyahs || 40;
  const safeAyah = Math.min(
    maxAyahs,
    Math.max(1, Number.isFinite(ayahNumber) ? Math.floor(ayahNumber) : 1)
  );
  return {
    currentSurah: safeSurah,
    currentAyah: safeAyah,
    maxAyahs,
  };
}
