/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * @module src/features/communication/missedRecitationHelper
 * محرك مساعد نقي لتحديد الطلاب الذين لم يُتمّوا مقررهم اليومي (حفظ / تراكمي / مراجعة قديمة)
 * واستخراج نص المقرر الفعلي المطلوب على الطالب في ذلك اليوم بالاعتماد الكامل على محركات القرآن والتقييم الموجودة.
 */

import type {
  AttendanceRecord,
  AttendanceStatus,
  DailyProgressRecord,
  Student,
  TrackDefinition,
  WeeklySchedule,
} from '../../types';
import {
  calculateCumulativeSegment,
  calculateStudentWeeklyTarget,
  calculateTargetSegment,
  formatQuranSegmentText,
  getCircleRecitationSettings,
  isMemorizationOffDay,
  linesToPages,
  resolveWeeklyConsolidatedOldReviewBlock,
} from '../../core/engines/quran';
import {
  getProgressRecordForDateFast,
  getStudentAttendanceForDateFast,
} from '../../core/engines/scoring';
import {
  getBlockById,
  getQuranBlocksByTrack,
  resolveCumulativeReviewStatus,
} from '../../data/quranBlocks';
import { getSurahByNumber } from '../../data/quranMetadata';

export type MissedTrackKey = 'memorization' | 'cumulative' | 'review';

export interface MissedTrackItem {
  key: MissedTrackKey;
  label: string;
  expectedText: string;
  targetPages: number;
  actualPages: number;
}

export interface StudentMissedRecitationAnalysis {
  student: Student;
  attendanceStatus: AttendanceStatus | 'unrecorded';
  hasSessionRecord: boolean;
  missedTracks: MissedTrackItem[];
}

export const DEFAULT_MISSED_RECITATION_TEMPLATE =
  'السلام عليكم ورحمة الله وبركاته\n' +
  'نفيدكم بأن الطالب/ة {name} لم يُنجز اليوم {day} الموافق {date} المقرر التالي:\n' +
  '{missed_details}\n\n' +
  'نرجو المتابعة والحرص على إتمام المقرر، نسأل الله له التوفيق والسداد.';

export const MISSED_TRACK_LABELS: Record<MissedTrackKey, string> = {
  memorization: 'الحفظ الجديد',
  cumulative: 'التراكمي',
  review: 'المراجعة القديمة',
};

const WEEKDAY_KEYS: Array<keyof WeeklySchedule | null> = [
  'sunday',
  'monday',
  'tuesday',
  'wednesday',
  'thursday',
  null,
  null,
];

function safeNum(val: unknown): number {
  if (val === null || val === undefined) return 0;
  const n = Number(val);
  return Number.isNaN(n) ? 0 : n;
}

function isOnlyPagesString(txt?: string): boolean {
  if (!txt) return true;
  const trimmed = txt.trim();
  if (!trimmed) return true;
  return (
    trimmed.endsWith('وجه') ||
    trimmed.endsWith('أوجه') ||
    trimmed === 'لم يُسمّع' ||
    trimmed === 'لا يوجد' ||
    !Number.isNaN(Number(trimmed))
  );
}

function cleanDisplayText(raw?: string): string {
  if (!raw) return '';
  const cleaned = raw.replace(/^لم يُسمّع\s*\((.*)\)$/, '$1').trim();
  return isOnlyPagesString(cleaned) ? '' : cleaned;
}

function getScheduleDayForDate(
  student: Student,
  selectedDate: string,
): { memorization?: string; cumulative?: string; revision?: string } | undefined {
  if (!student.weeklySchedule) return undefined;
  const dateObj = new Date(`${selectedDate}T12:00:00`);
  if (Number.isNaN(dateObj.getTime())) return undefined;
  const key = WEEKDAY_KEYS[dateObj.getDay()];
  if (!key) return undefined;
  return student.weeklySchedule[key];
}

function resolveMemorizationExpectedText(
  student: Student,
  dailyRecord: DailyProgressRecord | undefined,
  selectedDate: string,
  memTarget: number,
): string {
  const fromTrackTarget = cleanDisplayText(dailyRecord?.tracks?.memorization?.targetRange?.displayText);
  if (fromTrackTarget) return fromTrackTarget;

  if (dailyRecord?.memorizationDetails?.fromSurah && dailyRecord?.memorizationDetails?.toSurah) {
    return formatQuranSegmentText(
      dailyRecord.memorizationDetails.fromSurah,
      dailyRecord.memorizationDetails.fromAyah || 1,
      dailyRecord.memorizationDetails.toSurah,
      dailyRecord.memorizationDetails.toAyah || 1,
    );
  }

  const fromRecDisplay = cleanDisplayText(dailyRecord?.memorizationDetails?.displayText);
  if (fromRecDisplay) return fromRecDisplay;

  const plan = student.smartPlan;
  if (plan) {
    if (plan.customMemorizationSegment?.displayText && !isOnlyPagesString(plan.customMemorizationSegment.displayText)) {
      return plan.customMemorizationSegment.displayText;
    }
    try {
      const seg = calculateTargetSegment(
        plan.currentSurah || 78,
        plan.currentAyah || 1,
        plan.targetLinesPerDay || 15,
        plan.memorizationDirection || 'forward',
      );
      if (seg?.displayText) return seg.displayText;
    } catch {
      // fallback below
    }
    if (plan.currentSurah) {
      const surahName = getSurahByNumber(plan.currentSurah)?.name;
      if (surahName) return `سورة ${surahName} (${memTarget} وجه)`;
    }
  }

  const sched = getScheduleDayForDate(student, selectedDate);
  if (sched?.memorization && sched.memorization.trim() && sched.memorization.trim() !== 'لا يوجد') {
    return sched.memorization.trim();
  }

  return `${memTarget} وجه`;
}

function resolveCumulativeExpectedText(
  student: Student,
  dailyRecord: DailyProgressRecord | undefined,
  selectedDate: string,
  cumTarget: number,
): string {
  const fromTrackTarget = cleanDisplayText(dailyRecord?.tracks?.cumulative?.targetRange?.displayText);
  if (fromTrackTarget) return fromTrackTarget;

  if (dailyRecord?.cumulativeDetails?.fromSurah && dailyRecord?.cumulativeDetails?.toSurah) {
    return formatQuranSegmentText(
      dailyRecord.cumulativeDetails.fromSurah,
      dailyRecord.cumulativeDetails.fromAyah || 1,
      dailyRecord.cumulativeDetails.toSurah,
      dailyRecord.cumulativeDetails.toAyah || 1,
    );
  }

  const fromRecDisplay = cleanDisplayText(dailyRecord?.cumulativeDetails?.displayText);
  if (fromRecDisplay) return fromRecDisplay;

  const plan = student.smartPlan;
  if (plan) {
    if (plan.customCumulativeSegment?.displayText && !isOnlyPagesString(plan.customCumulativeSegment.displayText)) {
      return plan.customCumulativeSegment.displayText;
    }
    try {
      const targetSeg =
        plan.customMemorizationSegment ||
        calculateTargetSegment(
          plan.currentSurah || 78,
          plan.currentAyah || 1,
          plan.targetLinesPerDay || 15,
          plan.memorizationDirection || 'forward',
        );
      const autoCum = calculateCumulativeSegment(plan, targetSeg);
      if (autoCum?.displayText) return autoCum.displayText;
    } catch {
      // fallback below
    }
    if (plan.cumulativeStartSurah) {
      const surahName = getSurahByNumber(plan.cumulativeStartSurah)?.name;
      if (surahName) return `سورة ${surahName} (${cumTarget} وجه)`;
    }
  }

  const sched = getScheduleDayForDate(student, selectedDate);
  if (sched?.cumulative && sched.cumulative.trim() && sched.cumulative.trim() !== 'لا يوجد') {
    return sched.cumulative.trim();
  }

  return `${cumTarget} وجه`;
}

function resolveReviewExpectedText(
  student: Student,
  dailyRecord: DailyProgressRecord | undefined,
  selectedDate: string,
  revTarget: number,
  isMemOffDayToday: boolean,
  globalCircleSettings?: any,
): string {
  const fromTrackTarget = cleanDisplayText(dailyRecord?.tracks?.review?.targetRange?.displayText);
  if (fromTrackTarget) return fromTrackTarget;

  const fromRecDisplay = cleanDisplayText(dailyRecord?.reviewDetails?.displayText);
  if (fromRecDisplay) return fromRecDisplay;

  if (dailyRecord?.reviewDetails?.blockName) {
    return dailyRecord.reviewDetails.blockName;
  }

  const recBlockId = dailyRecord?.reviewDetails?.blockId || dailyRecord?.reviewBlockId;
  if (recBlockId) {
    const blk = getBlockById(recBlockId);
    if (blk) return `${blk.name} (ص ${blk.startPage} - ${blk.endPage})`;
  }

  const plan = student.smartPlan;
  if (plan) {
    // On Thursday weekly consolidation day, resolve the merged weekly old review block
    if (isMemOffDayToday) {
      try {
        const recSettings = getCircleRecitationSettings(student.circleId, globalCircleSettings);
        const consolidated = resolveWeeklyConsolidatedOldReviewBlock({
          studentPlan: plan,
          records: student.dailyProgressRecords || [],
          selectedDateIso: selectedDate,
          workingDaysPerWeek: recSettings.workingDaysPerWeek,
          enableWeeklyConsolidation: recSettings.enableWeeklyConsolidation,
        });
        if (consolidated) {
          return formatQuranSegmentText(
            consolidated.startSurah,
            consolidated.startAyah,
            consolidated.endSurah,
            consolidated.endAyah,
          );
        }
      } catch {
        // fallback to standard review block
      }
    }

    try {
      const cumStatus = resolveCumulativeReviewStatus(plan);
      const track = plan.reviewTrack || 'half_juz';
      const allBlocks = getQuranBlocksByTrack(track, cumStatus.direction);
      const masteredSet = new Set<string>([
        ...(plan.masteredReviewBlocks || []),
        ...cumStatus.masteredReviewBlocks,
      ]);
      const availableBlocks = allBlocks.filter((b) => masteredSet.has(b.id));
      const validBlockId =
        plan.currentReviewBlockId && availableBlocks.some((b) => b.id === plan.currentReviewBlockId)
          ? plan.currentReviewBlockId
          : availableBlocks[0]?.id || plan.currentReviewBlockId || '';
      const currentBlock =
        availableBlocks.find((b) => b.id === validBlockId) ||
        availableBlocks[0] ||
        (validBlockId ? getBlockById(validBlockId) : undefined);

      if (currentBlock) {
        return `${currentBlock.name} (ص ${currentBlock.startPage} - ${currentBlock.endPage})`;
      }
    } catch {
      // fallback below
    }

    if (plan.currentReviewBlockId) {
      const blk = getBlockById(plan.currentReviewBlockId);
      if (blk) return `${blk.name} (ص ${blk.startPage} - ${blk.endPage})`;
    }
  }

  const sched = getScheduleDayForDate(student, selectedDate);
  if (sched?.revision && sched.revision.trim() && sched.revision.trim() !== 'لا يوجد') {
    return sched.revision.trim();
  }

  return `${revTarget} وجه`;
}

export interface AnalyzeMissedRecitationOptions {
  student: Student;
  selectedDate: string;
  attendanceRecords: AttendanceRecord[];
  globalCircleSettings?: any;
  circleTracks?: TrackDefinition[];
  includeUnrecordedAttendance?: boolean;
}

/**
 * يحلل حالة الطالب في تاريخ محدد ويعيد قائمة المسارات التي لم يُتمّها فقط مع نص مقررها الفعلي.
 * يعيد `null` إذا كان الطالب غائباً/معذوراً/في إجازة، أو غير محضّر (ما لم يُفعّل خيار تضمين غير المحضّرين)، أو أتمّ كامل مقرره.
 */
export function analyzeStudentMissedRecitationForDate({
  student,
  selectedDate,
  attendanceRecords,
  globalCircleSettings,
  circleTracks,
  includeUnrecordedAttendance = false,
}: AnalyzeMissedRecitationOptions): StudentMissedRecitationAnalysis | null {
  if (!student || student.isDeleted || student.enrollmentStatus === 'on_leave') {
    return null;
  }

  const attRec =
    getStudentAttendanceForDateFast(attendanceRecords, student.id, selectedDate) ??
    (attendanceRecords.length <= 35
      ? attendanceRecords.find((r) => !r.isDeleted && r.studentId === student.id && r.date === selectedDate)
      : undefined);
  const dailyRecord = getProgressRecordForDateFast(student.dailyProgressRecords, selectedDate);

  const attendanceStatus: AttendanceStatus | 'unrecorded' =
    attRec?.status ??
    dailyRecord?.attendanceStatus ??
    (dailyRecord?.isAbsent ? 'absent' : 'unrecorded');

  // Exclude absent & excused students (they belong to the absence filters)
  if (attendanceStatus === 'absent' || attendanceStatus === 'excused' || dailyRecord?.isAbsent) {
    return null;
  }

  const hasSessionRecord = Boolean(dailyRecord && !dailyRecord.isAbsent);
  const isAttending = attendanceStatus === 'present' || attendanceStatus === 'late';

  if (!isAttending && !hasSessionRecord && !includeUnrecordedAttendance) {
    return null;
  }

  const plan = student.smartPlan;
  const resolvedTarget = calculateStudentWeeklyTarget(student, globalCircleSettings, circleTracks);
  const isMemOffDayToday = isMemorizationOffDay(selectedDate, student.circleId, globalCircleSettings);

  const hasRevAssignment = Boolean(
    plan?.currentReviewBlockId ||
      (plan?.masteredReviewBlocks && plan.masteredReviewBlocks.length > 0) ||
      (plan?.customTarget?.dailyReviewPages && plan.customTarget.dailyReviewPages > 0) ||
      (plan?.customTarget?.weeklyReviewPages && plan.customTarget.weeklyReviewPages > 0) ||
      (dailyRecord?.tracks?.review?.targetPages && dailyRecord.tracks.review.targetPages > 0),
  );

  const isMemEnabled = plan?.enableMemorization !== false;
  const isCumEnabled = plan?.enableCumulative !== false;
  const isRevEnabled = plan?.enableReview !== false && hasRevAssignment;

  const memTarget =
    isMemEnabled && !isMemOffDayToday
      ? safeNum(
          dailyRecord?.tracks?.memorization?.targetPages &&
            dailyRecord.tracks.memorization.targetPages > 0
            ? dailyRecord.tracks.memorization.targetPages
            : resolvedTarget.dailyMemorizationPages,
        )
      : 0;

  const cumTarget =
    isCumEnabled && !isMemOffDayToday
      ? safeNum(
          dailyRecord?.tracks?.cumulative?.targetPages &&
            dailyRecord.tracks.cumulative.targetPages > 0
            ? dailyRecord.tracks.cumulative.targetPages
            : resolvedTarget.dailyCumulativePages,
        )
      : 0;

  const revTarget = isRevEnabled
    ? safeNum(
        dailyRecord?.tracks?.review?.targetPages && dailyRecord.tracks.review.targetPages > 0
          ? dailyRecord.tracks.review.targetPages
          : resolvedTarget.dailyReviewPages,
      )
    : 0;

  const memActual = safeNum(
    dailyRecord?.memorizationPages ||
      (dailyRecord?.memorizationDetails?.linesCount
        ? linesToPages(dailyRecord.memorizationDetails.linesCount)
        : 0),
  );
  const cumActual = safeNum(
    dailyRecord?.cumulativePages ||
      (dailyRecord?.cumulativeDetails?.linesCount
        ? linesToPages(dailyRecord.cumulativeDetails.linesCount)
        : 0),
  );
  const revActual = safeNum(
    dailyRecord?.reviewPages || dailyRecord?.reviewDetails?.pagesCount || 0,
  );

  const missedTracks: MissedTrackItem[] = [];

  const memApproved = Boolean(dailyRecord?.tracks?.memorization?.approved);
  if (memTarget > 0 && !memApproved && memActual < memTarget - 0.04) {
    missedTracks.push({
      key: 'memorization',
      label: MISSED_TRACK_LABELS.memorization,
      expectedText: resolveMemorizationExpectedText(student, dailyRecord, selectedDate, memTarget),
      targetPages: memTarget,
      actualPages: memActual,
    });
  }

  const cumApproved = Boolean(dailyRecord?.tracks?.cumulative?.approved);
  if (cumTarget > 0 && !cumApproved && cumActual < cumTarget - 0.04) {
    missedTracks.push({
      key: 'cumulative',
      label: MISSED_TRACK_LABELS.cumulative,
      expectedText: resolveCumulativeExpectedText(student, dailyRecord, selectedDate, cumTarget),
      targetPages: cumTarget,
      actualPages: cumActual,
    });
  }

  const revApproved = Boolean(dailyRecord?.tracks?.review?.approved);
  if (revTarget > 0 && !revApproved && revActual < revTarget - 0.04) {
    missedTracks.push({
      key: 'review',
      label: MISSED_TRACK_LABELS.review,
      expectedText: resolveReviewExpectedText(
        student,
        dailyRecord,
        selectedDate,
        revTarget,
        isMemOffDayToday,
        globalCircleSettings,
      ),
      targetPages: revTarget,
      actualPages: revActual,
    });
  }

  if (missedTracks.length === 0) {
    return null;
  }

  return {
    student,
    attendanceStatus,
    hasSessionRecord,
    missedTracks,
  };
}

/**
 * يبني نص الرسالة المخصص للطالب بذكر المقررات التي لم ينجزها فقط مع مقدار/نص المقرر المطلوب عليه بذاك اليوم.
 */
export function formatMissedRecitationMessage(params: {
  template?: string;
  studentName: string;
  dayName: string;
  selectedDate: string;
  circleName: string;
  missedTracks: MissedTrackItem[];
}): string {
  const { template, studentName, dayName, selectedDate, circleName, missedTracks } = params;
  const baseTemplate =
    template && template.trim() ? template : DEFAULT_MISSED_RECITATION_TEMPLATE;

  const missedNamesText = missedTracks.map((t) => t.label).join(' و');

  const missedDetailsText = missedTracks
    .map((t) => {
      const partialNote =
        t.actualPages > 0.01 ? ` (أنجز ${t.actualPages} من ${t.targetPages} وجه فقط)` : '';
      return `• مقرر ${t.label}: ${t.expectedText}${partialNote}`;
    })
    .join('\n');

  return baseTemplate
    .replace(/{name}|{الاسم}/g, studentName)
    .replace(/{day}|{اليوم}|{dayName}/g, dayName)
    .replace(/{date}|{التاريخ}/g, selectedDate)
    .replace(/{circle}|{الحلقة}/g, circleName)
    .replace(/{missed_tracks}|{المقررات_الناقصة}/g, missedNamesText)
    .replace(/{missed_details}|{تفاصيل_المقرر}/g, missedDetailsText)
    .replace(/{missed_count}|{عدد_المقررات}/g, String(missedTracks.length));
}
