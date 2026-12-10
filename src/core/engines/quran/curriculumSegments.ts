/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Quran Curriculum & Smart Segments Engine
 * Generates daily memorization and cumulative segments with magnetic surah-end snapping
 * and adaptive page closure.
 */

import { getSurahByNumber } from '../../../data/quranMetadata';
import { getAyahLayout } from '../../../data/quranLayout';
import { ALL_HALF_JUZ_BLOCKS, formatBackwardBlock } from '../../../data/quranBlocks';
import { StudentSmartPlan, CurriculumSegment } from '../../../types';
import {
  calculateLinesBetween,
  calculateSegmentLines,
  formatQuranSegmentText,
  getNextAyah,
  linesToPages,
} from './mushafLines';

/**
 * Computes the recommended daily curriculum segment for a student,
 * starting from currentAyah and spanning targetLines count.
 * Includes:
 * 1. Physical Layout mapping (Unique Lines Set).
 * 2. Automatic physical header & Basmalah inclusion.
 * 3. Smart Magnetic Snapping for Surah Endings.
 * 4. Adaptive Page Snapping (closes page if next ayah finishes on the same page without overflowing target significantly).
 */
export function calculateTargetSegment(
  startSurah: number,
  startAyah: number,
  targetLines: number = 15,
  direction: 'forward' | 'backward' = 'forward'
): CurriculumSegment {
  let currSurah = startSurah;
  let currAyah = startAyah;

  let accumulatedLines = 0;
  let lastValidSurah = currSurah;
  let lastValidAyah = currAyah;

  // Track if physical header/basmalah was encountered in this segment
  let basmalahOffsetApplied = 0;
  if (startAyah === 1 && startSurah !== 1 && startSurah !== 9) {
    basmalahOffsetApplied = 2;
  }

  // Step forward ayah by ayah until accumulated physical lines reach targetLines
  for (let step = 0; step < 400; step++) {
    lastValidSurah = currSurah;
    lastValidAyah = currAyah;

    const lines = calculateSegmentLines(startSurah, startAyah, currSurah, currAyah, direction);
    accumulatedLines = lines;

    if (lines >= targetLines) {
      break;
    }

    const next = getNextAyah(currSurah, currAyah, direction);
    if (
      (direction === 'forward' && next.surah === 1 && next.ayah === 1 && currSurah === 114) ||
      (direction === 'backward' && next.surah === 114 && next.ayah === 1 && currSurah === 1)
    ) {
      // Reached boundary of Quran
      break;
    }

    if (next.surah !== currSurah && next.ayah === 1 && next.surah !== 1 && next.surah !== 9) {
      basmalahOffsetApplied = 2;
    }

    currSurah = next.surah;
    currAyah = next.ayah;
  }

  let snappedToEndOfSurah = false;
  let note: string | undefined = undefined;

  // 1. Smart Magnetic Snapping for Surah Endings:
  const currentSurahMeta = getSurahByNumber(lastValidSurah);
  if (currentSurahMeta && lastValidAyah < currentSurahMeta.numberOfAyahs) {
    const remainingAyahs = currentSurahMeta.numberOfAyahs - lastValidAyah;
    const remainingLines = calculateLinesBetween(
      lastValidSurah,
      lastValidAyah + 1,
      lastValidSurah,
      currentSurahMeta.numberOfAyahs
    );

    // Adaptive threshold:
    // - For standard targets (>= 12 lines): snap if remaining lines <= 3 or remaining ayahs <= 2.
    // - For smaller targets (< 12 lines): snap if remaining lines <= 1.5 or remaining ayahs === 1.
    const snapThreshold = targetLines >= 12 ? 3 : 1.5;

    if (remainingLines <= snapThreshold || remainingAyahs === 1) {
      lastValidAyah = currentSurahMeta.numberOfAyahs;
      snappedToEndOfSurah = true;
      accumulatedLines = calculateSegmentLines(startSurah, startAyah, lastValidSurah, lastValidAyah, direction);
      note = 'تم إكمال السورة تلقائياً لحسن الوقف وتثبيت المعنى ✨';
    }
  }

  // 2. Adaptive Page Snapping (إغلاق الوجه إذا كانت الآية التالية تختم الوجه دون زيادة في الأسطر أو بزيادة مقبولة):
  if (!snappedToEndOfSurah && targetLines >= 10 && currentSurahMeta && lastValidAyah < currentSurahMeta.numberOfAyahs) {
    const lastAyahLayout = getAyahLayout(lastValidSurah, lastValidAyah);
    const nextAyahLayout = getAyahLayout(lastValidSurah, lastValidAyah + 1);

    if (lastAyahLayout && nextAyahLayout) {
      // If next ayah is on the same page and finishes at line 15:
      if (nextAyahLayout.p === lastAyahLayout.p && nextAyahLayout.el === 15) {
        const linesWithNext = calculateSegmentLines(startSurah, startAyah, lastValidSurah, lastValidAyah + 1, direction);
        if (linesWithNext <= targetLines + 1) {
          lastValidAyah = lastValidAyah + 1;
          accumulatedLines = linesWithNext;
          note = 'تم إغلاق الوجه تلقائياً لحسن الوقف وعدم ترك سطر يتيم 📖';
        }
      }
    }
  }

  const finalLines = Math.max(1, accumulatedLines);
  const pagesCount = linesToPages(finalLines);
  const displayText = formatQuranSegmentText(startSurah, startAyah, lastValidSurah, lastValidAyah);

  return {
    fromSurah: startSurah,
    fromAyah: startAyah,
    toSurah: lastValidSurah,
    toAyah: lastValidAyah,
    linesCount: finalLines,
    pagesCount,
    displayText,
    snappedToEndOfSurah,
    basmalahOffsetApplied,
    note,
  };
}

/**
 * Gets the standard Quran Block / Hizb boundary for cumulative consolidation.
 * Uses the complete 60 half-juz / ahzab list across the entire Quran.
 */
export function getQuranBlockEnd(
  surah: number,
  ayah: number,
  direction: 'forward' | 'backward' = 'forward'
): { endSurah: number; endAyah: number; blockName: string; blockId: string } {
  const blocks = ALL_HALF_JUZ_BLOCKS;

  for (const block of blocks) {
    const minSurah = Math.min(block.startSurah, block.endSurah);
    const maxSurah = Math.max(block.startSurah, block.endSurah);

    if (surah >= minSurah && surah <= maxSurah) {
      if (direction === 'backward') {
        const minSurahMeta = getSurahByNumber(minSurah);
        const maxAyahInMinSurah = minSurahMeta ? minSurahMeta.numberOfAyahs : (block.startAyah || 1);
        const bName = formatBackwardBlock(block).name;
        return {
          endSurah: minSurah,
          endAyah: maxAyahInMinSurah,
          blockName: bName,
          blockId: block.id,
        };
      } else {
        return {
          endSurah: maxSurah,
          endAyah: block.endAyah,
          blockName: block.name,
          blockId: block.id,
        };
      }
    }
  }

  if (direction === 'backward') {
    return { endSurah: 1, endAyah: 7, blockName: 'ختام القرآن', blockId: 'half-1-1' };
  } else {
    return { endSurah: 114, endAyah: 6, blockName: 'ختام القرآن', blockId: 'half-30-2' };
  }
}

/**
 * Computes the cumulative segment based on the student's mode:
 * 1. Accumulative mode (التراكمي المستمر - الافتراضي)
 * 2. Gap-bridging mode (إغلاق فجوة الضعف المحددة مسبقاً)
 * 3. Shadowing mode (الظل المصاحب)
 */
export function calculateCumulativeSegment(
  plan: StudentSmartPlan,
  todayTargetSegment: CurriculumSegment
): CurriculumSegment {
  const memDirection = plan.memorizationDirection || 'forward';

  const cycleStartS = plan.cumulativeStartSurah || (memDirection === 'backward' ? 114 : 1);
  const cycleStartA = plan.cumulativeStartAyah || 1;
  const hasTargetEnd = Boolean(plan.cumulativeHasTargetEnd && plan.cumulativeTargetEndSurah);
  const finalEndS = plan.cumulativeTargetEndSurah || plan.cumulativeEndSurah || (memDirection === 'backward' ? 1 : 114);
  const finalEndA = plan.cumulativeTargetEndAyah || plan.cumulativeEndAyah || (memDirection === 'backward' ? 7 : 6);

  // Automatic direction inference
  const isNaturalBackward = hasTargetEnd
    ? (cycleStartS > finalEndS || (cycleStartS === finalEndS && cycleStartA > finalEndA))
    : (memDirection === 'backward');
  const gapDir: 'forward' | 'backward' = plan.cumulativeDirection || (isNaturalBackward ? 'backward' : memDirection);

  const blockBoundary = getQuranBlockEnd(cycleStartS, cycleStartA, gapDir);

  // If milestone is already finished, show clean celebration state
  if (plan.cumulativeFinished) {
    const fromText = `${getSurahByNumber(cycleStartS)?.name || ''} (${cycleStartA})`;
    const toText = `${getSurahByNumber(finalEndS)?.name || ''} (${finalEndA})`;
    return {
      fromSurah: cycleStartS,
      fromAyah: cycleStartA,
      toSurah: finalEndS,
      toAyah: finalEndA,
      linesCount: 0,
      pagesCount: 0,
      displayText: `🏆 اكتملت الفجوة (${fromText} إلى ${toText})`,
      note: 'تم إغلاق الفجوة وتثبيتها بنجاح وترحيل المقدار للمراجعة. يمكنك متابعة التراكمي للحزب التالي أو تعديل الخطة.',
    };
  }

  const targetDailyLines = plan.cumulativeGapDailyLines || plan.cumulativeDailyLines || plan.targetLinesPerDay || 15;

  let todayEndS = plan.cumulativeCurrentEndSurah;
  let todayEndA = plan.cumulativeCurrentEndAyah;

  // If today's accumulated end pointer is not yet initialized for this cycle, compute chunk from targetDailyLines
  if (!todayEndS || !todayEndA) {
    const firstChunk = calculateTargetSegment(cycleStartS, cycleStartA, targetDailyLines, gapDir);
    todayEndS = firstChunk.toSurah;
    todayEndA = firstChunk.toAyah;

    // Ensure we don't overshoot the boundary
    const effectiveLimitS = hasTargetEnd ? finalEndS : blockBoundary.endSurah;
    const effectiveLimitA = hasTargetEnd ? finalEndA : blockBoundary.endAyah;
    const totalLimitLines = calculateSegmentLines(cycleStartS, cycleStartA, effectiveLimitS, effectiveLimitA, gapDir);
    const chunkLines = calculateSegmentLines(cycleStartS, cycleStartA, todayEndS, todayEndA, gapDir);
    if (chunkLines >= totalLimitLines) {
      todayEndS = effectiveLimitS;
      todayEndA = effectiveLimitA;
    }
  }

  const linesCount = calculateSegmentLines(cycleStartS, cycleStartA, todayEndS, todayEndA, gapDir);
  const pagesCount = linesToPages(linesCount);
  const displayText = formatQuranSegmentText(cycleStartS, cycleStartA, todayEndS, todayEndA);

  return {
    fromSurah: cycleStartS,
    fromAyah: cycleStartA,
    toSurah: todayEndS,
    toAyah: todayEndA,
    linesCount,
    pagesCount,
    displayText,
    note: `مقرر التراكمي والتثبيت (${pagesCount} وجه متراكم نحو ${blockBoundary.blockName})`,
  };
}
