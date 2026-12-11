/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * @module core/engines/tracking/unifiedProgressRecord
 * محرك السجل اليومي الموحد للرصد (Unified Daily Progress Record Engine)
 * يبني السجل اليومي الموحد بالمطلوب والمنجز وبدايات/نهايات الآيات والأخطاء المستقلة لكل مسار،
 * مع دعم الربط المستقبلي بمعرف الدورة والأسبوع، ومنع تكرار السجلات بنفس التاريخ، والتطبيع الآمن للسجلات القديمة.
 */

import {
  AttendanceStatus,
  CurriculumSegment,
  DailyProgressRecord,
  QuranBlock,
  TrackingMode,
  UnifiedTrackSnapshot,
  UnifiedTrackingTracks,
  VerseRangeRef,
} from '../../../types';
import { LINES_PER_PAGE, getSurahByNumber } from '../../../data/quranMetadata';
import {
  calculateLinesBetween,
  calculateSegmentLines,
  linesToPages,
} from '../quran/mushafLines';

/**
 * Normalizes any ISO or timestamp string to YYYY-MM-DD.
 */
export function normalizeProgressDate(dateInput?: string): string {
  if (!dateInput) return '';
  return String(dateInput).trim().split('T')[0].split(' ')[0].trim();
}

/**
 * Builds a canonical VerseRangeRef from a CurriculumSegment, ensuring consistent line/page metrics.
 */
export function buildVerseRangeRefFromSegment(
  segment: CurriculumSegment,
  direction?: 'forward' | 'backward'
): VerseRangeRef {
  const effectiveDir: 'forward' | 'backward' =
    direction || (segment.fromSurah > segment.toSurah ? 'backward' : 'forward');

  const computedLines =
    typeof segment.linesCount === 'number' && segment.linesCount >= 0
      ? segment.linesCount
      : calculateSegmentLines(
          segment.fromSurah,
          segment.fromAyah,
          segment.toSurah,
          segment.toAyah,
          effectiveDir
        );

  const computedPages =
    typeof segment.pagesCount === 'number' && segment.pagesCount >= 0
      ? Number(segment.pagesCount.toFixed(2))
      : linesToPages(computedLines);

  return {
    fromSurah: segment.fromSurah,
    fromAyah: segment.fromAyah,
    toSurah: segment.toSurah,
    toAyah: segment.toAyah,
    linesCount: computedLines,
    pagesCount: computedPages,
    displayText: segment.displayText,
  };
}

/**
 * Builds a canonical VerseRangeRef from a QuranBlock using physical Mushaf line counting
 * while preserving the block's standard page count (`block.totalPages`).
 */
export function buildVerseRangeRefFromBlock(block: QuranBlock): VerseRangeRef {
  const dir: 'forward' | 'backward' = block.startSurah > block.endSurah ? 'backward' : 'forward';
  const physicalLines = calculateSegmentLines(
    block.startSurah,
    block.startAyah,
    block.endSurah,
    block.endAyah,
    dir
  );

  return {
    fromSurah: block.startSurah,
    fromAyah: block.startAyah,
    toSurah: block.endSurah,
    toAyah: block.endAyah,
    linesCount: physicalLines,
    pagesCount: Number((block.totalPages || linesToPages(physicalLines)).toFixed(2)),
    displayText: `${block.name} (ص ${block.startPage} - ${block.endPage})`,
    blockId: block.id,
    blockName: block.name,
  };
}

export interface BuildUnifiedRecordParams {
  id?: string;
  studentId: string;
  date: string;
  trackingYear: number;
  trackingMonth: number;
  trackingMode?: TrackingMode;
  cycleId?: string;
  cycleWeekNum?: number;
  attendanceStatus?: AttendanceStatus;
  isAbsent?: boolean;
  statusLabel?: string;

  isMemEnabled: boolean;
  memApproved: boolean;
  memMistakes: number;
  plannedMemSegment?: CurriculumSegment;
  completedMemSegment?: CurriculumSegment;

  isCumEnabled: boolean;
  cumApproved: boolean;
  cumMistakes: number;
  plannedCumSegment?: CurriculumSegment;
  completedCumSegment?: CurriculumSegment;

  isRevEnabled: boolean;
  reviewApproved: boolean;
  revMistakes: number;
  plannedReviewBlock?: QuranBlock;
  completedReviewBlock?: QuranBlock;

  /** Preserves original assigned targets when editing an existing v2 record */
  existingTargets?: Partial<UnifiedTrackingTracks>;

  rating?: DailyProgressRecord['rating'];
  notes?: string;
  isApproved?: boolean;
  statusType?: string;
  createdAt?: string;
  updatedAt?: string;
}

function createRecordId(): string {
  const rnd = Math.random().toString(36).substring(2, 7).toUpperCase();
  return `DPR-${Date.now()}-${rnd}`;
}

/**
 * Builds a schemaVersion 2 DailyProgressRecord storing independent targets, completed amounts,
 * verse coordinate bounds, and per-track mistakes alongside backward-compatible legacy fields.
 */
export function buildUnifiedDailyProgressRecord(
  params: BuildUnifiedRecordParams
): DailyProgressRecord {
  const normalizedDate = normalizeProgressDate(params.date);
  const nowIso = params.updatedAt || new Date().toISOString();
  const isAbsent =
    params.isAbsent ??
    (params.attendanceStatus === 'absent' || params.attendanceStatus === 'excused');
  const statusLabel =
    params.statusLabel ||
    (params.attendanceStatus === 'excused'
      ? 'لم يُسمّع (غائب بعذر)'
      : 'لم يُسمّع (غائب)');

  // 1. Memorization track
  const memTargetSeg = params.plannedMemSegment || params.completedMemSegment;
  const memTargetRange =
    params.existingTargets?.memorization?.targetRange ||
    (params.isMemEnabled && memTargetSeg && memTargetSeg.linesCount > 0
      ? buildVerseRangeRefFromSegment(memTargetSeg)
      : undefined);
  const memTargetLines =
    params.existingTargets?.memorization?.targetLines ?? memTargetRange?.linesCount ?? 0;
  const memTargetPages =
    params.existingTargets?.memorization?.targetPages ?? memTargetRange?.pagesCount ?? 0;

  const isMemCompleted = !isAbsent && params.isMemEnabled && params.memApproved;
  const memCompletedRange =
    isMemCompleted && params.completedMemSegment
      ? buildVerseRangeRefFromSegment(params.completedMemSegment)
      : undefined;
  const memCompletedLines = isMemCompleted ? (memCompletedRange?.linesCount ?? 0) : 0;
  const memCompletedPages = isMemCompleted ? (memCompletedRange?.pagesCount ?? 0) : 0;
  const memTrackMistakes = isMemCompleted ? Math.max(0, Math.floor(params.memMistakes || 0)) : 0;

  // 2. Cumulative track
  const cumTargetSeg = params.plannedCumSegment || params.completedCumSegment;
  const cumTargetRange =
    params.existingTargets?.cumulative?.targetRange ||
    (params.isCumEnabled && cumTargetSeg && cumTargetSeg.linesCount > 0
      ? buildVerseRangeRefFromSegment(cumTargetSeg)
      : undefined);
  const cumTargetLines =
    params.existingTargets?.cumulative?.targetLines ?? cumTargetRange?.linesCount ?? 0;
  const cumTargetPages =
    params.existingTargets?.cumulative?.targetPages ?? cumTargetRange?.pagesCount ?? 0;

  const isCumCompleted = !isAbsent && params.isCumEnabled && params.cumApproved;
  const cumCompletedRange =
    isCumCompleted && params.completedCumSegment
      ? buildVerseRangeRefFromSegment(params.completedCumSegment)
      : undefined;
  const cumCompletedLines = isCumCompleted ? (cumCompletedRange?.linesCount ?? 0) : 0;
  const cumCompletedPages = isCumCompleted ? (cumCompletedRange?.pagesCount ?? 0) : 0;
  const cumTrackMistakes = isCumCompleted ? Math.max(0, Math.floor(params.cumMistakes || 0)) : 0;

  // 3. Review track
  const revTargetBlk = params.plannedReviewBlock || params.completedReviewBlock;
  const revTargetRange =
    params.existingTargets?.review?.targetRange ||
    (params.isRevEnabled && revTargetBlk ? buildVerseRangeRefFromBlock(revTargetBlk) : undefined);
  const revTargetLines =
    params.existingTargets?.review?.targetLines ?? revTargetRange?.linesCount ?? 0;
  const revTargetPages =
    params.existingTargets?.review?.targetPages ?? revTargetRange?.pagesCount ?? 0;

  const isRevCompleted =
    !isAbsent && params.isRevEnabled && params.reviewApproved && Boolean(params.completedReviewBlock);
  const revCompletedRange =
    isRevCompleted && params.completedReviewBlock
      ? buildVerseRangeRefFromBlock(params.completedReviewBlock)
      : undefined;
  const revCompletedLines = isRevCompleted ? (revCompletedRange?.linesCount ?? 0) : 0;
  const revCompletedPages = isRevCompleted ? (revCompletedRange?.pagesCount ?? 0) : 0;
  const revTrackMistakes = isRevCompleted ? Math.max(0, Math.floor(params.revMistakes || 0)) : 0;

  const tracks: UnifiedTrackingTracks = {
    memorization: {
      enabled: params.isMemEnabled,
      approved: isMemCompleted,
      targetLines: memTargetLines,
      targetPages: memTargetPages,
      ...(memTargetRange ? { targetRange: memTargetRange } : {}),
      completedLines: memCompletedLines,
      completedPages: memCompletedPages,
      ...(memCompletedRange ? { completedRange: memCompletedRange } : {}),
      mistakes: memTrackMistakes,
    },
    cumulative: {
      enabled: params.isCumEnabled,
      approved: isCumCompleted,
      targetLines: cumTargetLines,
      targetPages: cumTargetPages,
      ...(cumTargetRange ? { targetRange: cumTargetRange } : {}),
      completedLines: cumCompletedLines,
      completedPages: cumCompletedPages,
      ...(cumCompletedRange ? { completedRange: cumCompletedRange } : {}),
      mistakes: cumTrackMistakes,
    },
    review: {
      enabled: params.isRevEnabled,
      approved: isRevCompleted,
      targetLines: revTargetLines,
      targetPages: revTargetPages,
      ...(revTargetRange ? { targetRange: revTargetRange } : {}),
      completedLines: revCompletedLines,
      completedPages: revCompletedPages,
      ...(revCompletedRange ? { completedRange: revCompletedRange } : {}),
      mistakes: revTrackMistakes,
    },
  };

  const totalMistakes = memTrackMistakes + cumTrackMistakes + revTrackMistakes;
  const memSegForDetails = params.completedMemSegment || params.plannedMemSegment;
  const cumSegForDetails = params.completedCumSegment || params.plannedCumSegment;

  const memorizationDetails =
    params.isMemEnabled && memSegForDetails
      ? {
          fromSurah: memSegForDetails.fromSurah,
          fromAyah: memSegForDetails.fromAyah,
          toSurah: memSegForDetails.toSurah,
          toAyah: memSegForDetails.toAyah,
          linesCount: isMemCompleted ? memCompletedLines : 0,
          surahName: getSurahByNumber(memSegForDetails.toSurah)?.name || '',
          displayText: isMemCompleted || memSegForDetails.linesCount === 0
            ? memSegForDetails.displayText
            : isAbsent
            ? statusLabel
            : `لم يُسمّع (${memSegForDetails.displayText})`,
        }
      : undefined;

  const cumulativeDetails =
    params.isCumEnabled && cumSegForDetails
      ? {
          fromSurah: cumSegForDetails.fromSurah,
          fromAyah: cumSegForDetails.fromAyah,
          toSurah: cumSegForDetails.toSurah,
          toAyah: cumSegForDetails.toAyah,
          linesCount: isCumCompleted ? cumCompletedLines : 0,
          displayText: isCumCompleted || cumSegForDetails.linesCount === 0
            ? cumSegForDetails.displayText
            : isAbsent
            ? statusLabel
            : `لم يُسمّع (${cumSegForDetails.displayText})`,
        }
      : undefined;

  const reviewDetails =
    isRevCompleted && revCompletedRange
      ? {
          blockId: revCompletedRange.blockId,
          blockName: revCompletedRange.blockName || '',
          displayText: revCompletedRange.displayText,
          pagesCount: revCompletedRange.pagesCount,
          fromSurah: revCompletedRange.fromSurah,
          fromAyah: revCompletedRange.fromAyah,
          toSurah: revCompletedRange.toSurah,
          toAyah: revCompletedRange.toAyah,
          linesCount: revCompletedRange.linesCount,
        }
      : undefined;

  const hasAnyCompletedTrack = isMemCompleted || isCumCompleted || isRevCompleted;

  return {
    id: params.id || createRecordId(),
    studentId: params.studentId,
    date: normalizedDate,
    trackingYear: params.trackingYear,
    trackingMonth: params.trackingMonth,
    trackingMode: params.trackingMode || 'smart',
    schemaVersion: 2,
    ...(params.cycleId ? { cycleId: params.cycleId } : {}),
    ...(params.cycleWeekNum !== undefined ? { cycleWeekNum: params.cycleWeekNum } : {}),
    ...(params.attendanceStatus ? { attendanceStatus: params.attendanceStatus } : {}),
    updatedAt: nowIso,
    memorizationPages: memCompletedPages,
    cumulativePages: cumCompletedPages,
    reviewPages: revCompletedPages,
    totalPages: Number((memCompletedPages + cumCompletedPages + revCompletedPages).toFixed(2)),
    tracks,
    memorizationDetails,
    cumulativeDetails,
    reviewDetails,
    mistakesCount: totalMistakes,
    memorizationMistakes: memTrackMistakes,
    cumulativeMistakes: cumTrackMistakes,
    reviewMistakes: revTrackMistakes,
    ...(revCompletedRange?.blockId || revTargetRange?.blockId
      ? { reviewBlockId: revCompletedRange?.blockId || revTargetRange?.blockId }
      : {}),
    rating: hasAnyCompletedTrack ? params.rating || 'excellent' : 'acceptable',
    notes: params.notes,
    isApproved: params.isApproved ?? !isAbsent,
    isAbsent,
    ...(params.statusType ? { statusType: params.statusType } : {}),
    createdAt: params.createdAt || nowIso,
  };
}

/**
 * Inserts or updates a DailyProgressRecord without creating duplicate records for the same date.
 */
export function upsertDailyProgressRecord(
  records: DailyProgressRecord[],
  incoming: DailyProgressRecord
): DailyProgressRecord[] {
  const targetDate = normalizeProgressDate(incoming.date);
  const cleanIncoming: DailyProgressRecord = {
    ...incoming,
    date: targetDate || incoming.date,
  };

  let replaced = false;
  const result: DailyProgressRecord[] = [];

  for (const existing of records) {
    const existingDate = normalizeProgressDate(existing.date);
    const sameId = Boolean(cleanIncoming.id && existing.id === cleanIncoming.id);
    const sameDate = Boolean(targetDate && existingDate === targetDate);

    if (sameId || sameDate) {
      if (!replaced) {
        result.push({
          ...cleanIncoming,
          createdAt: existing.createdAt || cleanIncoming.createdAt,
        });
        replaced = true;
      }
      // Drop any additional duplicate records for the same date
      continue;
    }

    result.push(existing);
  }

  if (!replaced) {
    return [cleanIncoming, ...result];
  }
  return result;
}

/**
 * Removes a DailyProgressRecord by ID or normalized date without touching other dates.
 */
export function removeDailyProgressRecord(
  records: DailyProgressRecord[],
  recordId?: string,
  dateIso?: string
): DailyProgressRecord[] {
  const targetDate = normalizeProgressDate(dateIso);
  return records.filter((r) => {
    const rDate = normalizeProgressDate(r.date);
    const matchId = Boolean(recordId && r.id && r.id === recordId);
    const matchDate = Boolean(targetDate && rDate && rDate === targetDate);
    return !(matchId || matchDate);
  });
}

/**
 * Returns true if the student has any progress record strictly newer than the given date.
 */
export function hasNewerProgressRecords(
  records: DailyProgressRecord[],
  dateIso: string
): boolean {
  const targetDate = normalizeProgressDate(dateIso);
  if (!targetDate) return false;
  return records.some((r) => {
    const rDate = normalizeProgressDate(r.date);
    return Boolean(rDate && rDate > targetDate);
  });
}

/**
 * Extracts normalized UnifiedTrackingTracks from either a v2 or legacy v1 DailyProgressRecord.
 * Never guesses missing per-track mistakes (returns null when unrecorded) or missing targets.
 */
export function extractUnifiedTracks(
  record: DailyProgressRecord
): UnifiedTrackingTracks {
  if (record.tracks) {
    return record.tracks;
  }

  const hasPerTrackMistakes =
    record.memorizationMistakes !== undefined ||
    record.cumulativeMistakes !== undefined ||
    record.reviewMistakes !== undefined;

  const memPages = Number(record.memorizationPages) || 0;
  const memLines =
    memPages > 0
      ? record.memorizationDetails?.linesCount ?? Math.round(memPages * LINES_PER_PAGE)
      : 0;

  const cumPages = Number(record.cumulativePages) || 0;
  const cumLines =
    cumPages > 0
      ? record.cumulativeDetails?.linesCount ?? Math.round(cumPages * LINES_PER_PAGE)
      : 0;

  const revPages = Number(record.reviewPages) || 0;
  const revLines =
    revPages > 0
      ? record.reviewDetails?.linesCount ?? Math.round(revPages * LINES_PER_PAGE)
      : 0;

  const memorization: UnifiedTrackSnapshot = {
    enabled: Boolean(record.memorizationDetails) || memPages > 0,
    approved: memPages > 0,
    targetLines: 0,
    targetPages: 0,
    completedLines: memLines,
    completedPages: memPages,
    ...(memPages > 0 && record.memorizationDetails?.fromSurah
      ? {
          completedRange: {
            fromSurah: record.memorizationDetails.fromSurah,
            fromAyah: record.memorizationDetails.fromAyah,
            toSurah: record.memorizationDetails.toSurah,
            toAyah: record.memorizationDetails.toAyah,
            linesCount: memLines,
            pagesCount: memPages,
            displayText: record.memorizationDetails.displayText,
          },
        }
      : {}),
    mistakes: hasPerTrackMistakes ? (record.memorizationMistakes ?? null) : null,
  };

  const cumulative: UnifiedTrackSnapshot = {
    enabled: Boolean(record.cumulativeDetails) || cumPages > 0,
    approved: cumPages > 0,
    targetLines: 0,
    targetPages: 0,
    completedLines: cumLines,
    completedPages: cumPages,
    ...(cumPages > 0 && record.cumulativeDetails?.fromSurah
      ? {
          completedRange: {
            fromSurah: record.cumulativeDetails.fromSurah,
            fromAyah: record.cumulativeDetails.fromAyah,
            toSurah: record.cumulativeDetails.toSurah,
            toAyah: record.cumulativeDetails.toAyah,
            linesCount: cumLines,
            pagesCount: cumPages,
            displayText: record.cumulativeDetails.displayText,
          },
        }
      : {}),
    mistakes: hasPerTrackMistakes ? (record.cumulativeMistakes ?? null) : null,
  };

  const review: UnifiedTrackSnapshot = {
    enabled: Boolean(record.reviewDetails) || revPages > 0,
    approved: revPages > 0,
    targetLines: 0,
    targetPages: 0,
    completedLines: revLines,
    completedPages: revPages,
    ...(revPages > 0 &&
    record.reviewDetails?.fromSurah !== undefined &&
    record.reviewDetails?.toSurah !== undefined
      ? {
          completedRange: {
            fromSurah: record.reviewDetails.fromSurah,
            fromAyah: record.reviewDetails.fromAyah || 1,
            toSurah: record.reviewDetails.toSurah,
            toAyah: record.reviewDetails.toAyah || 1,
            linesCount: revLines,
            pagesCount: revPages,
            displayText: record.reviewDetails.displayText,
            blockId: record.reviewDetails.blockId,
            blockName: record.reviewDetails.blockName,
          },
        }
      : {}),
    mistakes: hasPerTrackMistakes ? (record.reviewMistakes ?? null) : null,
  };

  return { memorization, cumulative, review };
}

/**
 * Normalizes any DailyProgressRecord (v1 or v2) to expose canonical date and `tracks`
 * without mutating original totals or guessing unrecorded data.
 */
export function normalizeDailyProgressRecord(
  record: DailyProgressRecord
): DailyProgressRecord {
  const normalizedDate = normalizeProgressDate(record.date);
  return {
    ...record,
    date: normalizedDate || record.date,
    schemaVersion: record.schemaVersion || (record.tracks ? 2 : 1),
    tracks: extractUnifiedTracks(record),
  };
}
