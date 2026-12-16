/**
 * @module features/tracking/services/smartTrackingService
 * خدمات نقية لحساب وبناء سجلات جلسة الرصد الذكي وتحديث بيانات الطالب والحضور
 * مع الحفاظ الكامل على محركات القرآن والتقويم دون أي تعديل في المعادلات.
 */

import {
  AttendanceRecord,
  CircleTrackingSettings,
  CurriculumSegment,
  DailyProgressRecord,
  HolidayEntry,
  QuranBlock,
  Student,
  StudentSmartPlan,
  TrackDefinition,
  TrackTier,
} from '../../../types';
import {
  advanceStudentPlan,
  calculateCumulativeSegment,
  calculateSegmentLines,
  calculateTargetSegment,
  formatQuranSegmentText,
  getNextAyah,
  getNextReviewBlock,
  linesToPages,
} from '../../../core/engines/quran';
import {
  buildUnifiedDailyProgressRecord,
  hasNewerProgressRecords,
  normalizeProgressDate,
  removeDailyProgressRecord,
  upsertDailyProgressRecord,
} from '../../../core/engines/tracking';
import { getDayOffReason, getHijriParts } from '../../../core/engines/calendar';
import { getSurahByNumber } from '../../../data/quranMetadata';
import {
  AttendanceSessionStatus,
  DisplayDateInfo,
  RecitationRating,
  TrackBadgeInfo,
} from '../types';

export const GREGORIAN_MONTHS = [
  'يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو',
  'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر',
];

export const ARABIC_DAYS_FULL = ['الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
export const ARABIC_DAYS_SHORT = ['أحد', 'إثن', 'ثلا', 'أرب', 'خمي', 'جمع', 'سبت'];

export function formatLocalDateIso(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/**
 * Returns true if the given date (YYYY-MM-DD) is a weekend (Friday/Saturday) or a cycle/global holiday.
 */
export function isSmartTrackingOffDate(
  dateIso: string,
  holidays: HolidayEntry[] = [],
  circleId?: string,
): boolean {
  const cleanIso = String(dateIso || '').split('T')[0];
  const parts = cleanIso.split('-').map(Number);
  if (parts.length === 3 && !isNaN(parts[0]) && !isNaN(parts[1]) && !isNaN(parts[2])) {
    const dayOfWeek = new Date(parts[0], parts[1] - 1, parts[2]).getDay();
    if (dayOfWeek === 5 || dayOfWeek === 6) return true;
  }
  return Boolean(getDayOffReason(cleanIso, holidays, circleId));
}

/**
 * Snaps a date (YYYY-MM-DD) to the nearest valid working day (skipping Fridays, Saturdays, and cycle holidays).
 * Prefers moving backward to the most recent working day first, then forward if needed.
 */
export function resolveNearestWorkingDateIso(
  dateIso: string,
  holidays: HolidayEntry[] = [],
  circleId?: string,
): string {
  const cleanIso = String(dateIso || '').split('T')[0];
  if (!isSmartTrackingOffDate(cleanIso, holidays, circleId)) {
    return cleanIso;
  }
  const parts = cleanIso.split('-').map(Number);
  const baseDate =
    parts.length === 3 && !isNaN(parts[0]) && !isNaN(parts[1]) && !isNaN(parts[2])
      ? new Date(parts[0], parts[1] - 1, parts[2])
      : new Date();

  for (let step = 1; step <= 60; step++) {
    const prev = new Date(baseDate.getFullYear(), baseDate.getMonth(), baseDate.getDate() - step);
    const prevIso = formatLocalDateIso(prev);
    if (!isSmartTrackingOffDate(prevIso, holidays, circleId)) {
      return prevIso;
    }
  }
  for (let step = 1; step <= 60; step++) {
    const next = new Date(baseDate.getFullYear(), baseDate.getMonth(), baseDate.getDate() + step);
    const nextIso = formatLocalDateIso(next);
    if (!isSmartTrackingOffDate(nextIso, holidays, circleId)) {
      return nextIso;
    }
  }
  return cleanIso;
}

/**
 * Steps backward (-1) or forward (+1) from `fromDateIso` to the next working day,
 * automatically skipping Fridays, Saturdays, and cycle holidays.
 */
export function stepWorkingDateIso(
  fromDateIso: string,
  direction: -1 | 1,
  holidays: HolidayEntry[] = [],
  circleId?: string,
): string {
  const cleanIso = String(fromDateIso || '').split('T')[0];
  const parts = cleanIso.split('-').map(Number);
  const baseDate =
    parts.length === 3 && !isNaN(parts[0]) && !isNaN(parts[1]) && !isNaN(parts[2])
      ? new Date(parts[0], parts[1] - 1, parts[2])
      : new Date();

  for (let step = 1; step <= 90; step++) {
    const candidate = new Date(
      baseDate.getFullYear(),
      baseDate.getMonth(),
      baseDate.getDate() + step * direction,
    );
    const candidateIso = formatLocalDateIso(candidate);
    if (!isSmartTrackingOffDate(candidateIso, holidays, circleId)) {
      return candidateIso;
    }
  }

  const fallback = new Date(
    baseDate.getFullYear(),
    baseDate.getMonth(),
    baseDate.getDate() + direction,
  );
  return formatLocalDateIso(fallback);
}

export function getDisplayDateInfo(dateInput: string | Date | undefined): DisplayDateInfo {
  let d: Date;
  if (!dateInput) {
    d = new Date();
  } else if (typeof dateInput === 'string') {
    const parts = dateInput.split('T')[0].split('-');
    if (parts.length === 3) {
      d = new Date(parseInt(parts[0], 10), parseInt(parts[1], 10) - 1, parseInt(parts[2], 10));
    } else {
      d = new Date(dateInput);
    }
  } else {
    d = dateInput;
  }
  const validDate = isNaN(d.getTime()) ? new Date() : d;
  const dayName = ARABIC_DAYS_FULL[validDate.getDay()] || '';
  const dayNum = validDate.getDate();
  const monthIdx = validDate.getMonth();
  const monthShort = GREGORIAN_MONTHS[monthIdx] || '';
  const year = validDate.getFullYear();
  const isoDate = formatLocalDateIso(validDate);

  return {
    dayName,
    dayNum,
    monthShort,
    monthIdx,
    year,
    isoDate,
    fullDate: `${dayName} ${dayNum} ${monthShort} ${year}م`,
  };
}

export function resolveTrackBadgeInfo(
  studentPlan: StudentSmartPlan,
  circleTracks: TrackDefinition[],
): TrackBadgeInfo {
  const tier: TrackTier = studentPlan.assignedTrack || (studentPlan.customTarget?.isCustom ? 'custom' : 'general');

  if (studentPlan.assignedTrackName) {
    return {
      label: studentPlan.assignedTrackName,
      color: 'bg-emerald-100 text-emerald-800 border-emerald-200',
      dot: 'bg-emerald-500',
      desc: `مقرر الحفظ اليومي: ${studentPlan.targetLinesPerDay || 15} سطراً`,
    };
  }

  const foundTrack = circleTracks.find((t) => t.id === tier);
  if (foundTrack) {
    const colorClass = foundTrack.color === 'emerald'
      ? 'bg-emerald-100 text-emerald-800 border-emerald-200'
      : foundTrack.color === 'purple'
      ? 'bg-purple-100 text-purple-800 border-purple-200'
      : foundTrack.color === 'amber'
      ? 'bg-amber-100 text-amber-800 border-amber-200'
      : 'bg-indigo-100 text-indigo-800 border-indigo-200';

    const dotClass = foundTrack.color === 'emerald'
      ? 'bg-emerald-500'
      : foundTrack.color === 'purple'
      ? 'bg-purple-500'
      : foundTrack.color === 'amber'
      ? 'bg-amber-500'
      : 'bg-indigo-500';

    return {
      label: foundTrack.name,
      color: colorClass,
      dot: dotClass,
      desc: foundTrack.description || `حفظ ${foundTrack.linesPerDay} سطراً ومراجعة ${foundTrack.reviewPagesPerDay} أوجه يومياً`,
    };
  }

  if (!tier || tier === 'none') {
    return {
      label: 'بدون مسار (مقرر حر)',
      color: 'bg-slate-100 text-slate-700 border-slate-200',
      dot: 'bg-slate-400',
      desc: 'مقرر مخصص حر غير مرتبط بمسار محدد',
    };
  }

  switch (tier) {
    case 'advanced':
      return {
        label: 'مسار الهمم (المتقدم)',
        color: 'bg-purple-100 text-purple-800 border-purple-200',
        dot: 'bg-purple-500',
        desc: 'حفظ صفحتين (30 سطراً) ومراجعة جزء يومياً',
      };
    case 'support':
      return {
        label: 'مسار التأسيس (الدعم)',
        color: 'bg-amber-100 text-amber-800 border-amber-200',
        dot: 'bg-amber-500',
        desc: 'حفظ نصف صفحة (8 أسطر) ومراجعة حزب يومياً',
      };
    case 'custom':
      return {
        label: 'مسار مخصص',
        color: 'bg-indigo-100 text-indigo-800 border-indigo-200',
        dot: 'bg-indigo-500',
        desc: 'خطة خاصة مخصصة للطالب',
      };
    case 'general':
    default:
      return {
        label: 'المسار العام (المتوسط)',
        color: 'bg-emerald-100 text-emerald-800 border-emerald-200',
        dot: 'bg-emerald-500',
        desc: 'حفظ صفحة (15 سطراً) ومراجعة نصف جزء يومياً',
      };
  }
}

export function resolveEffectiveLinesTarget(
  studentPlan: StudentSmartPlan,
  circleTracks: TrackDefinition[],
  circleSettings: CircleTrackingSettings,
): number {
  if (studentPlan.customTarget?.isCustom && studentPlan.customTarget.targetLinesPerDay) {
    return studentPlan.customTarget.targetLinesPerDay;
  }
  if (studentPlan.targetLinesPerDay) {
    return studentPlan.targetLinesPerDay;
  }
  const tier = studentPlan.assignedTrack;
  if (tier && tier !== 'none' && tier !== 'custom') {
    const foundTrack = circleTracks.find((t) => t.id === tier);
    if (foundTrack) {
      return foundTrack.linesPerDay;
    }
    if (circleSettings.circleTracks[tier]) {
      return circleSettings.circleTracks[tier].linesPerDay;
    }
  }
  return 15;
}

export function buildCompactCumulativeText(segment: CurriculumSegment): string {
  const s1 = getSurahByNumber(segment.fromSurah)?.name || '';
  const s2 = getSurahByNumber(segment.toSurah)?.name || '';
  const a1 = segment.fromAyah;
  const a2 = segment.toAyah;

  if (segment.fromSurah === segment.toSurah) {
    if (a1 === a2) return `${s1} ${a1}`;
    return `${s1} ${a1} - ${a2}`;
  }
  return `${s1} ${a1} - ${s2} ${a2}`;
}

export function computeWeeklyConsolidatedReview(
  isOffDay: boolean,
  records: DailyProgressRecord[],
  selectedDateObj: Date,
  rawDayOfWeek: number,
  workingDays: number,
) {
  if (!isOffDay) return null;

  const thisWeekRecords = records.filter((r) => {
    if (!r.date) return false;
    const rDate = new Date(r.date);
    const diffTime = selectedDateObj.getTime() - rDate.getTime();
    const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
    return diffDays > 0 && diffDays <= rawDayOfWeek + 1;
  });

  const validRecords = thisWeekRecords.filter(
    (r) => r.memorizationDetails && r.memorizationDetails.fromSurah && r.memorizationPages > 0,
  );

  const sourceRecords =
    validRecords.length > 0
      ? [...validRecords]
      : records
          .filter((r) => r.memorizationDetails && r.memorizationDetails.fromSurah && r.memorizationPages > 0)
          .slice(0, workingDays);

  if (sourceRecords.length === 0) return null;

  sourceRecords.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

  // Determine dominant progression direction across this week's memorized records
  const firstRec = sourceRecords[0].memorizationDetails!;
  const lastRec = sourceRecords[sourceRecords.length - 1].memorizationDetails!;
  const isBackwardDominant =
    firstRec.fromSurah > firstRec.toSurah ||
    lastRec.fromSurah > lastRec.toSurah ||
    firstRec.fromSurah > lastRec.toSurah;
  const dir: 'forward' | 'backward' = isBackwardDominant ? 'backward' : 'forward';

  interface MemInterval {
    lowSurah: number;
    lowAyah: number;
    highSurah: number;
    highAyah: number;
    origFromSurah: number;
    origFromAyah: number;
    origToSurah: number;
    origToAyah: number;
  }

  const toOrd = (s: number, a: number) => s * 1000 + a;
  const normalizedIntervals: MemInterval[] = sourceRecords.map((r) => {
    const md = r.memorizationDetails!;
    const fS = md.fromSurah;
    const fA = md.fromAyah || 1;
    const tS = md.toSurah;
    const tA = md.toAyah || 1;
    if (fS > tS) {
      // Backward cross-surah notation (e.g., 114:1 -> 112:4 covers all of 112:1..114:max)
      const highMeta = getSurahByNumber(fS);
      return {
        lowSurah: tS,
        lowAyah: 1,
        highSurah: fS,
        highAyah: highMeta?.numberOfAyahs || fA,
        origFromSurah: fS,
        origFromAyah: fA,
        origToSurah: tS,
        origToAyah: tA,
      };
    }
    if (fS === tS && fA > tA) {
      return {
        lowSurah: fS,
        lowAyah: tA,
        highSurah: fS,
        highAyah: fA,
        origFromSurah: fS,
        origFromAyah: fA,
        origToSurah: tS,
        origToAyah: tA,
      };
    }
    return {
      lowSurah: fS,
      lowAyah: fA,
      highSurah: tS,
      highAyah: tA,
      origFromSurah: fS,
      origFromAyah: fA,
      origToSurah: tS,
      origToAyah: tA,
    };
  });

  // Single record fast-path preserves exact original notation (e.g., 114:1 -> 112:4)
  if (normalizedIntervals.length === 1) {
    const only = normalizedIntervals[0];
    const lines = calculateSegmentLines(
      only.origFromSurah,
      only.origFromAyah,
      only.origToSurah,
      only.origToAyah,
      dir,
    );
    const s1 = getSurahByNumber(only.origFromSurah)?.name || '';
    const s2 = getSurahByNumber(only.origToSurah)?.name || '';
    return {
      fromSurah: only.origFromSurah,
      fromAyah: only.origFromAyah,
      toSurah: only.origToSurah,
      toAyah: only.origToAyah,
      linesCount: lines,
      pagesCount: linesToPages(lines),
      displayText: `مراجعة شاملة لحصاد الأسبوع: سورة ${s1} (${only.origFromAyah}) إلى ${s2} (${only.origToAyah})`,
      note: 'تجميع آلي لما تم تسميعه خلال أيام الأسبوع',
    };
  }

  // Sort and merge overlapping / adjacent canonical ranges
  normalizedIntervals.sort(
    (a, b) => toOrd(a.lowSurah, a.lowAyah) - toOrd(b.lowSurah, b.lowAyah),
  );
  const merged: Array<{ lowSurah: number; lowAyah: number; highSurah: number; highAyah: number }> = [];
  for (const iv of normalizedIntervals) {
    const prev = merged[merged.length - 1];
    if (!prev) {
      merged.push({
        lowSurah: iv.lowSurah,
        lowAyah: iv.lowAyah,
        highSurah: iv.highSurah,
        highAyah: iv.highAyah,
      });
      continue;
    }
    const prevHighOrd = toOrd(prev.highSurah, prev.highAyah);
    const curLowOrd = toOrd(iv.lowSurah, iv.lowAyah);
    const curHighOrd = toOrd(iv.highSurah, iv.highAyah);
    const prevHighMeta = getSurahByNumber(prev.highSurah);
    const isEndOfSurahAdjacent =
      prevHighMeta &&
      prev.highAyah >= prevHighMeta.numberOfAyahs &&
      iv.lowSurah === prev.highSurah + 1 &&
      iv.lowAyah <= 1;
    const isSameSurahAdjacent =
      iv.lowSurah === prev.highSurah && iv.lowAyah <= prev.highAyah + 1;

    if (curLowOrd <= prevHighOrd || isSameSurahAdjacent || isEndOfSurahAdjacent) {
      if (curHighOrd > prevHighOrd) {
        prev.highSurah = iv.highSurah;
        prev.highAyah = iv.highAyah;
      }
    } else {
      merged.push({
        lowSurah: iv.lowSurah,
        lowAyah: iv.lowAyah,
        highSurah: iv.highSurah,
        highAyah: iv.highAyah,
      });
    }
  }

  const ordered = dir === 'backward' ? [...merged].reverse() : merged;
  let totalLines = 0;
  const labelParts: string[] = [];
  for (const iv of ordered) {
    const segFromS = dir === 'backward' ? iv.highSurah : iv.lowSurah;
    const segFromA = dir === 'backward' ? 1 : iv.lowAyah;
    const segToS = dir === 'backward' ? iv.lowSurah : iv.highSurah;
    const segToA =
      dir === 'backward'
        ? iv.lowSurah === iv.highSurah
          ? iv.highAyah
          : getSurahByNumber(iv.lowSurah)?.numberOfAyahs || iv.lowAyah
        : iv.highAyah;
    totalLines += calculateSegmentLines(iv.lowSurah, iv.lowAyah, iv.highSurah, iv.highAyah, 'forward');
    const n1 = getSurahByNumber(segFromS)?.name || '';
    const n2 = getSurahByNumber(segToS)?.name || '';
    if (segFromS === segToS) {
      labelParts.push(`سورة ${n1} (${iv.lowAyah} - ${iv.highAyah})`);
    } else {
      labelParts.push(`سورة ${n1} (${segFromA}) إلى ${n2} (${segToA})`);
    }
  }

  const firstIv = ordered[0];
  const lastIv = ordered[ordered.length - 1];
  const fromSurah = dir === 'backward' ? firstIv.highSurah : firstIv.lowSurah;
  const fromAyah = dir === 'backward' ? 1 : firstIv.lowAyah;
  const toSurah = dir === 'backward' ? lastIv.lowSurah : lastIv.highSurah;
  const toAyah =
    dir === 'backward'
      ? getSurahByNumber(toSurah)?.numberOfAyahs || lastIv.lowAyah
      : lastIv.highAyah;

  return {
    fromSurah,
    fromAyah,
    toSurah,
    toAyah,
    linesCount: totalLines,
    pagesCount: linesToPages(totalLines),
    displayText: `مراجعة شاملة لحصاد الأسبوع: ${labelParts.join(' + ')}`,
    note: 'تجميع آلي لما تم تسميعه خلال أيام الأسبوع',
  };
}

function getSchoolDayIndex(isoDate: string): number | null {
  const cleanDate = normalizeProgressDate(isoDate);
  const dateParts = cleanDate.split('-').map(Number);
  if (dateParts.length !== 3 || dateParts.some((n) => isNaN(n))) return null;
  const dateObj = new Date(dateParts[0], dateParts[1] - 1, dateParts[2]);
  const rawDay = dateObj.getDay();
  return rawDay >= 0 && rawDay <= 4 ? rawDay : null;
}

function resolveAcademicPeriod(year?: number, month?: number, now: Date = new Date()) {
  const hijri = getHijriParts(now);
  const savedAcadYear = typeof localStorage !== 'undefined' ? localStorage.getItem('sms_active_tracking_year') : null;
  const savedAcadMonth = typeof localStorage !== 'undefined' ? localStorage.getItem('sms_active_tracking_month') : null;
  const curYear = year !== undefined ? year : savedAcadYear ? parseInt(savedAcadYear, 10) : hijri.year;
  const curMonth = month !== undefined ? month : savedAcadMonth ? parseInt(savedAcadMonth, 10) : hijri.month;
  return { curYear, curMonth };
}

function syncLegacyTrackingMirrors(params: {
  student: Student;
  dateIso: string;
  weekNum: number;
  curYear: number;
  curMonth: number;
  memPages: number;
  cumPages: number;
  revPages: number;
  memMistakes: number;
  cumMistakes: number;
  revMistakes: number;
  weeklyTarget?: {
    weeklyMemorizationTargetPages: number;
    weeklyCumulativeTargetPages: number;
    weeklyReviewTargetPages: number;
  };
}): { trackingData: Record<string, string>; manualTrackingData: Record<string, string> } {
  const { student, dateIso, weekNum, curYear, curMonth } = params;
  const dayIdx = getSchoolDayIndex(dateIso);
  const legacyData: Record<string, string> = { ...(student.trackingData || {}) };
  const manualData: Record<string, string> = { ...(student.manualTrackingData || {}) };

  if (dayIdx !== null) {
    legacyData[`${weekNum}-${dayIdx}-memorization-amount`] = String(params.memPages);
    legacyData[`${weekNum}-${dayIdx}-memorization-mistakes`] = String(params.memMistakes);
    legacyData[`${weekNum}-${dayIdx}-cumulative-amount`] = String(params.cumPages);
    legacyData[`${weekNum}-${dayIdx}-cumulative-mistakes`] = String(params.cumMistakes);
    legacyData[`${weekNum}-${dayIdx}-review-amount`] = String(params.revPages);
    legacyData[`${weekNum}-${dayIdx}-review-mistakes`] = String(params.revMistakes);

    let weekMemSum = 0;
    let weekCumSum = 0;
    let weekRevSum = 0;
    for (let d = 0; d <= 4; d++) {
      weekMemSum += Number(legacyData[`${weekNum}-${d}-memorization-amount`]) || 0;
      weekCumSum += Number(legacyData[`${weekNum}-${d}-cumulative-amount`]) || 0;
      weekRevSum += Number(legacyData[`${weekNum}-${d}-review-amount`]) || 0;
    }

    manualData[`${curYear}-${curMonth}-${weekNum}-actual-mem`] = String(Number(weekMemSum.toFixed(2)));
    manualData[`${curYear}-${curMonth}-${weekNum}-actual-cum`] = String(Number(weekCumSum.toFixed(2)));
    manualData[`${curYear}-${curMonth}-${weekNum}-actual-rev`] = String(Number(weekRevSum.toFixed(2)));
  }

  if (params.weeklyTarget) {
    if (!legacyData[`${weekNum}-memorization-total`]) {
      legacyData[`${weekNum}-memorization-total`] = String(params.weeklyTarget.weeklyMemorizationTargetPages);
    }
    if (!legacyData[`${weekNum}-cumulative-total`]) {
      legacyData[`${weekNum}-cumulative-total`] = String(params.weeklyTarget.weeklyCumulativeTargetPages);
    }
    if (!legacyData[`${weekNum}-review-total`]) {
      legacyData[`${weekNum}-review-total`] = String(params.weeklyTarget.weeklyReviewTargetPages);
    }

    if (!manualData[`${curYear}-${curMonth}-${weekNum}-expected-mem`]) {
      manualData[`${curYear}-${curMonth}-${weekNum}-expected-mem`] = String(params.weeklyTarget.weeklyMemorizationTargetPages);
    }
    if (!manualData[`${curYear}-${curMonth}-${weekNum}-expected-cum`]) {
      manualData[`${curYear}-${curMonth}-${weekNum}-expected-cum`] = String(params.weeklyTarget.weeklyCumulativeTargetPages);
    }
    if (!manualData[`${curYear}-${curMonth}-${weekNum}-expected-rev`]) {
      manualData[`${curYear}-${curMonth}-${weekNum}-expected-rev`] = String(params.weeklyTarget.weeklyReviewTargetPages);
    }
  }

  return { trackingData: legacyData, manualTrackingData: manualData };
}

function removeLegacyTrackingMirrors(params: {
  student: Student;
  dateIso: string;
  weekNum: number;
  curYear: number;
  curMonth: number;
}): { trackingData: Record<string, string>; manualTrackingData: Record<string, string> } {
  const { student, dateIso, weekNum, curYear, curMonth } = params;
  const dayIdx = getSchoolDayIndex(dateIso);
  const legacyData: Record<string, string> = { ...(student.trackingData || {}) };
  const manualData: Record<string, string> = { ...(student.manualTrackingData || {}) };

  if (dayIdx !== null) {
    delete legacyData[`${weekNum}-${dayIdx}-memorization-amount`];
    delete legacyData[`${weekNum}-${dayIdx}-memorization-mistakes`];
    delete legacyData[`${weekNum}-${dayIdx}-cumulative-amount`];
    delete legacyData[`${weekNum}-${dayIdx}-cumulative-mistakes`];
    delete legacyData[`${weekNum}-${dayIdx}-review-amount`];
    delete legacyData[`${weekNum}-${dayIdx}-review-mistakes`];

    let weekMemSum = 0;
    let weekCumSum = 0;
    let weekRevSum = 0;
    for (let d = 0; d <= 4; d++) {
      weekMemSum += Number(legacyData[`${weekNum}-${d}-memorization-amount`]) || 0;
      weekCumSum += Number(legacyData[`${weekNum}-${d}-cumulative-amount`]) || 0;
      weekRevSum += Number(legacyData[`${weekNum}-${d}-review-amount`]) || 0;
    }

    manualData[`${curYear}-${curMonth}-${weekNum}-actual-mem`] = String(Number(weekMemSum.toFixed(2)));
    manualData[`${curYear}-${curMonth}-${weekNum}-actual-cum`] = String(Number(weekCumSum.toFixed(2)));
    manualData[`${curYear}-${curMonth}-${weekNum}-actual-rev`] = String(Number(weekRevSum.toFixed(2)));
  }

  return { trackingData: legacyData, manualTrackingData: manualData };
}

export function buildAutoAttendanceRecord(
  attendanceRecordsList: AttendanceRecord[],
  studentId: string,
  selectedDateIso: string,
  attendanceStatus: AttendanceSessionStatus,
  curYear: number,
  curMonth: number,
  nowIso: string,
  cycleContext?: { cycleId?: string; cycleWeekNum?: number },
): { newAttRecord: AttendanceRecord; nextList: AttendanceRecord[] } {
  const normalizedDate = normalizeProgressDate(selectedDateIso) || selectedDateIso;
  const isAbsent = attendanceStatus === 'absent' || attendanceStatus === 'excused';
  const recordId = `${normalizedDate}_${studentId}`;
  const existingAtt = attendanceRecordsList.find(
    (r) => r.id === recordId || (normalizeProgressDate(r.date) === normalizedDate && r.studentId === studentId),
  );
  const targetAttStatus = isAbsent
    ? attendanceStatus === 'excused'
      ? 'excused'
      : 'absent'
    : existingAtt?.status === 'late'
    ? 'late'
    : attendanceStatus === 'late'
    ? 'late'
    : 'present';

  const newAttRecord: AttendanceRecord = {
    id: recordId,
    date: normalizedDate,
    studentId,
    status: targetAttStatus,
    trackingYear: curYear,
    trackingMonth: curMonth,
    ...(cycleContext?.cycleId ? { cycleId: cycleContext.cycleId } : {}),
    ...(cycleContext?.cycleWeekNum ? { cycleWeekNum: cycleContext.cycleWeekNum } : {}),
    updatedAt: nowIso,
  };
  const filteredAtt = attendanceRecordsList.filter(
    (r) => r.id !== recordId && !(normalizeProgressDate(r.date) === normalizedDate && r.studentId === studentId),
  );
  return { newAttRecord, nextList: [newAttRecord, ...filteredAtt] };
}

export interface ApproveSessionParams {
  student: Student;
  studentPlan: StudentSmartPlan;
  selectedDateIso: string;
  selectedWeekNum: number;
  cycleId?: string;
  cycleWeekNum?: number;
  year?: number;
  month?: number;
  attendanceStatus: AttendanceSessionStatus;
  isMemEnabled: boolean;
  isCumEnabled: boolean;
  isRevEnabled: boolean;
  memApproved: boolean;
  cumApproved: boolean;
  reviewApproved: boolean;
  memMistakes: number;
  cumMistakes: number;
  revMistakes: number;
  memRating: RecitationRating;
  forceCloseGap: boolean;
  currentMemorizationSegment: CurriculumSegment;
  currentCumulativeSegment: CurriculumSegment;
  currentReviewBlock?: QuranBlock;
  plannedMemorizationSegment?: CurriculumSegment;
  plannedCumulativeSegment?: CurriculumSegment;
  plannedReviewBlock?: QuranBlock;
  selectedReviewBlockId: string;
  availableReviewBlocks: QuranBlock[];
  weeklyTarget: {
    weeklyMemorizationTargetPages: number;
    weeklyCumulativeTargetPages: number;
    weeklyReviewTargetPages: number;
  };
  syncLegacyMirrors?: boolean;
  now?: Date;
}

export function buildApprovedSessionPayload(params: ApproveSessionParams) {
  const now = params.now || new Date();
  const nowIso = now.toISOString();
  const normalizedDate = normalizeProgressDate(params.selectedDateIso) || params.selectedDateIso;
  const { curYear, curMonth } = resolveAcademicPeriod(params.year, params.month, now);
  const isAbsentSession = params.attendanceStatus === 'absent' || params.attendanceStatus === 'excused';
  const statusLabel = params.attendanceStatus === 'excused' ? 'لم يُسمّع (غائب بعذر)' : 'لم يُسمّع (غائب)';
  const absenceNote = params.attendanceStatus === 'excused' ? 'لم يسمع بسبب الغياب بعذر' : 'لم يسمع بسبب الغياب';

  const mergedMasteredBlocks = Array.from(
    new Set([
      ...(params.studentPlan.masteredReviewBlocks || []),
      ...params.availableReviewBlocks.map((b) => b.id),
    ]),
  );

  const isWeeklyConsolidatedReview = Boolean(
    params.selectedReviewBlockId?.startsWith('weekly-consolidated-') ||
      params.currentReviewBlock?.id?.startsWith('weekly-consolidated-'),
  );
  const hasMemLines = params.currentMemorizationSegment.linesCount > 0;
  const hasCumLines = params.currentCumulativeSegment.linesCount > 0;

  const advanceResult = advanceStudentPlan(
    {
      ...params.studentPlan,
      currentReviewBlockId: isWeeklyConsolidatedReview
        ? params.studentPlan.currentReviewBlockId
        : params.selectedReviewBlockId,
      masteredReviewBlocks: mergedMasteredBlocks,
    },
    params.currentMemorizationSegment,
    {
      completedCumulativeSegment: params.currentCumulativeSegment,
      memorizationApproved: !isAbsentSession && params.isMemEnabled && hasMemLines ? params.memApproved : false,
      cumulativeApproved: !isAbsentSession && params.isCumEnabled && hasCumLines ? params.cumApproved : false,
      reviewApproved:
        !isAbsentSession && params.isRevEnabled && !isWeeklyConsolidatedReview
          ? params.reviewApproved
          : false,
      closeGapNow: params.forceCloseGap,
    },
  );

  const newProgressRecord = buildUnifiedDailyProgressRecord({
    studentId: params.student.id,
    date: normalizedDate,
    trackingYear: curYear,
    trackingMonth: curMonth,
    trackingMode: 'smart',
    cycleId: params.cycleId,
    cycleWeekNum: params.cycleWeekNum ?? params.selectedWeekNum,
    attendanceStatus: params.attendanceStatus,
    isAbsent: isAbsentSession,
    statusLabel,
    isMemEnabled: params.isMemEnabled,
    memApproved: params.memApproved,
    memMistakes: params.memMistakes,
    plannedMemSegment: params.plannedMemorizationSegment || params.currentMemorizationSegment,
    completedMemSegment: params.currentMemorizationSegment,
    isCumEnabled: params.isCumEnabled,
    cumApproved: params.cumApproved,
    cumMistakes: params.cumMistakes,
    plannedCumSegment: params.plannedCumulativeSegment || params.currentCumulativeSegment,
    completedCumSegment: params.currentCumulativeSegment,
    isRevEnabled: params.isRevEnabled,
    reviewApproved: params.reviewApproved,
    revMistakes: params.revMistakes,
    plannedReviewBlock: params.plannedReviewBlock || params.currentReviewBlock,
    completedReviewBlock: params.currentReviewBlock,
    rating: params.memRating,
    notes: isAbsentSession ? absenceNote : advanceResult.consolidationMessage,
    createdAt: nowIso,
    updatedAt: nowIso,
  });

  const existingRecords = params.student.dailyProgressRecords || [];
  const hasNewerRecords = hasNewerProgressRecords(existingRecords, normalizedDate);
  const updatedRecords = upsertDailyProgressRecord(existingRecords, newProgressRecord);

  const weekNum = params.selectedWeekNum || 3;
  const shouldSyncMirrors = params.syncLegacyMirrors !== false;
  const mirrors = shouldSyncMirrors
    ? syncLegacyTrackingMirrors({
        student: params.student,
        dateIso: normalizedDate,
        weekNum,
        curYear,
        curMonth,
        memPages: newProgressRecord.memorizationPages,
        cumPages: newProgressRecord.cumulativePages,
        revPages: newProgressRecord.reviewPages,
        memMistakes: newProgressRecord.memorizationMistakes || 0,
        cumMistakes: newProgressRecord.cumulativeMistakes || 0,
        revMistakes: newProgressRecord.reviewMistakes || 0,
        weeklyTarget: params.weeklyTarget,
      })
    : {
        trackingData: params.student.trackingData || {},
        manualTrackingData: params.student.manualTrackingData || {},
      };

  const finalSmartPlan = hasNewerRecords ? params.studentPlan : advanceResult.updatedPlan;

  const updatedStudent: Student = {
    ...params.student,
    smartPlan: finalSmartPlan,
    dailyProgressRecords: updatedRecords,
    trackingData: mirrors.trackingData,
    manualTrackingData: mirrors.manualTrackingData,
    updatedAt: nowIso,
  };

  return {
    updatedStudent,
    advanceResult,
    newProgressRecord,
    curYear,
    curMonth,
    nowIso,
    isAbsentSession,
  };
}

export interface EditSessionParams {
  student: Student;
  studentPlan: StudentSmartPlan;
  recordForSelectedDate: DailyProgressRecord;
  selectedDateIso: string;
  selectedWeekNum: number;
  cycleId?: string;
  cycleWeekNum?: number;
  year?: number;
  month?: number;
  attendanceStatus?: AttendanceSessionStatus;
  isMemEnabled: boolean;
  isCumEnabled: boolean;
  isRevEnabled: boolean;
  memApproved: boolean;
  cumApproved: boolean;
  reviewApproved: boolean;
  memMistakes: number;
  cumMistakes: number;
  revMistakes: number;
  memRating: RecitationRating;
  currentMemorizationSegment: CurriculumSegment;
  currentCumulativeSegment: CurriculumSegment;
  currentReviewBlock?: QuranBlock;
  plannedMemorizationSegment?: CurriculumSegment;
  plannedCumulativeSegment?: CurriculumSegment;
  plannedReviewBlock?: QuranBlock;
  syncLegacyMirrors?: boolean;
  now?: Date;
}

export function buildEditedSessionPayload(params: EditSessionParams) {
  const now = params.now || new Date();
  const nowIso = now.toISOString();
  const normalizedDate = normalizeProgressDate(params.selectedDateIso) || params.selectedDateIso;
  const { curYear, curMonth } = resolveAcademicPeriod(params.year, params.month, now);

  const hasAnyApprovedInEdit =
    (params.isMemEnabled && params.memApproved) ||
    (params.isCumEnabled && params.cumApproved) ||
    (params.isRevEnabled && params.reviewApproved);
  const resolvedAttendanceStatus: AttendanceSessionStatus | undefined =
    params.attendanceStatus ||
    (hasAnyApprovedInEdit ? 'present' : params.recordForSelectedDate.attendanceStatus);
  const isAbsentSession =
    !hasAnyApprovedInEdit &&
    (resolvedAttendanceStatus === 'absent' ||
      resolvedAttendanceStatus === 'excused' ||
      Boolean(params.recordForSelectedDate.isAbsent));

  const statusLabel =
    resolvedAttendanceStatus === 'excused'
      ? 'لم يُسمّع (غائب بعذر)'
      : resolvedAttendanceStatus === 'absent'
      ? 'لم يُسمّع (غائب)'
      : undefined;

  const builtEdited = buildUnifiedDailyProgressRecord({
    id: params.recordForSelectedDate.id,
    studentId: params.student.id,
    date: normalizedDate,
    trackingYear: curYear,
    trackingMonth: curMonth,
    trackingMode: params.recordForSelectedDate.trackingMode || 'smart',
    cycleId: params.cycleId ?? params.recordForSelectedDate.cycleId,
    cycleWeekNum:
      params.cycleWeekNum ?? params.recordForSelectedDate.cycleWeekNum ?? params.selectedWeekNum,
    attendanceStatus: resolvedAttendanceStatus,
    isAbsent: isAbsentSession,
    statusLabel,
    isMemEnabled: params.isMemEnabled,
    memApproved: params.memApproved,
    memMistakes: params.memMistakes,
    plannedMemSegment: params.plannedMemorizationSegment || params.currentMemorizationSegment,
    completedMemSegment: params.currentMemorizationSegment,
    isCumEnabled: params.isCumEnabled,
    cumApproved: params.cumApproved,
    cumMistakes: params.cumMistakes,
    plannedCumSegment: params.plannedCumulativeSegment || params.currentCumulativeSegment,
    completedCumSegment: params.currentCumulativeSegment,
    isRevEnabled: params.isRevEnabled,
    reviewApproved: params.reviewApproved,
    revMistakes: params.revMistakes,
    plannedReviewBlock: params.plannedReviewBlock || params.currentReviewBlock,
    completedReviewBlock: params.currentReviewBlock,
    existingTargets: params.recordForSelectedDate.tracks,
    rating: params.memRating,
    notes: params.recordForSelectedDate.notes,
    createdAt: params.recordForSelectedDate.createdAt,
    updatedAt: nowIso,
  });

  const updatedRecord: DailyProgressRecord = {
    ...params.recordForSelectedDate,
    ...builtEdited,
  };

  const existingRecords = params.student.dailyProgressRecords || [];
  const hasNewerRecords = hasNewerProgressRecords(existingRecords, normalizedDate);
  const updatedRecords = upsertDailyProgressRecord(existingRecords, updatedRecord);

  const weekNum = params.selectedWeekNum || 3;
  const shouldSyncMirrors = params.syncLegacyMirrors !== false;
  const mirrors = shouldSyncMirrors
    ? syncLegacyTrackingMirrors({
        student: params.student,
        dateIso: normalizedDate,
        weekNum,
        curYear,
        curMonth,
        memPages: updatedRecord.memorizationPages,
        cumPages: updatedRecord.cumulativePages,
        revPages: updatedRecord.reviewPages,
        memMistakes: updatedRecord.memorizationMistakes || 0,
        cumMistakes: updatedRecord.cumulativeMistakes || 0,
        revMistakes: updatedRecord.reviewMistakes || 0,
      })
    : {
        trackingData: params.student.trackingData || {},
        manualTrackingData: params.student.manualTrackingData || {},
      };

  let updatedPlan = params.studentPlan;
  if (!hasNewerRecords) {
    updatedPlan = { ...params.studentPlan };
    if (params.isMemEnabled) {
      if (params.memApproved && !isAbsentSession) {
        const nextAyah = getNextAyah(
          params.currentMemorizationSegment.toSurah,
          params.currentMemorizationSegment.toAyah,
          params.studentPlan.memorizationDirection || 'forward',
        );
        updatedPlan.currentSurah = nextAyah.surah;
        updatedPlan.currentAyah = nextAyah.ayah;
        updatedPlan.customMemorizationSegment = undefined;
      } else {
        updatedPlan.currentSurah = params.currentMemorizationSegment.fromSurah;
        updatedPlan.currentAyah = params.currentMemorizationSegment.fromAyah;
      }
    }
  }

  const updatedStudent: Student = {
    ...params.student,
    smartPlan: updatedPlan,
    dailyProgressRecords: updatedRecords,
    trackingData: mirrors.trackingData,
    manualTrackingData: mirrors.manualTrackingData,
    updatedAt: nowIso,
  };

  return { updatedStudent, curYear, curMonth, nowIso };
}

export function buildDeletedSessionPayload(
  student: Student,
  recordForSelectedDate: DailyProgressRecord,
  selectedDateIso: string,
  selectedWeekNum: number,
  year?: number,
  month?: number,
  now: Date = new Date(),
): Student {
  const { curYear, curMonth } = resolveAcademicPeriod(year, month, now);
  const existingRecords = student.dailyProgressRecords || [];
  const targetId = recordForSelectedDate.id;
  const targetIso = normalizeProgressDate(selectedDateIso) || selectedDateIso;

  const updatedRecords = removeDailyProgressRecord(existingRecords, targetId, targetIso);
  const hasNewerRecords = hasNewerProgressRecords(updatedRecords, targetIso);

  const weekNum = selectedWeekNum || 1;
  const mirrors = removeLegacyTrackingMirrors({
    student,
    dateIso: targetIso,
    weekNum,
    curYear,
    curMonth,
  });

  let updatedPlan: StudentSmartPlan | undefined = student.smartPlan;
  if (!hasNewerRecords) {
    const rewoundPlan: StudentSmartPlan = {
      currentSurah: 1,
      currentAyah: 1,
      cumulativePagesAccumulated: 0,
      cumulativeCapPages: 10,
      reviewTrack: 'half_juz',
      ...(student.smartPlan || {}),
    };

    if (recordForSelectedDate.memorizationDetails && recordForSelectedDate.memorizationDetails.fromSurah) {
      rewoundPlan.currentSurah = recordForSelectedDate.memorizationDetails.fromSurah;
      rewoundPlan.currentAyah = recordForSelectedDate.memorizationDetails.fromAyah;
      rewoundPlan.customMemorizationSegment = undefined;
    }
    if (recordForSelectedDate.cumulativeDetails && recordForSelectedDate.cumulativeDetails.fromSurah) {
      rewoundPlan.cumulativeStartSurah = recordForSelectedDate.cumulativeDetails.fromSurah;
      rewoundPlan.cumulativeStartAyah = recordForSelectedDate.cumulativeDetails.fromAyah;
      rewoundPlan.cumulativeCurrentEndSurah = undefined;
      rewoundPlan.cumulativeCurrentEndAyah = undefined;
      rewoundPlan.customCumulativeSegment = undefined;
    } else {
      rewoundPlan.cumulativeCurrentEndSurah = undefined;
      rewoundPlan.cumulativeCurrentEndAyah = undefined;
    }
    updatedPlan = rewoundPlan;
  }

  return {
    ...student,
    smartPlan: updatedPlan,
    dailyProgressRecords: updatedRecords,
    trackingData: mirrors.trackingData,
    manualTrackingData: mirrors.manualTrackingData,
    updatedAt: now.toISOString(),
  };
}

export interface HistoricalDatePreview {
  isRetroactiveWithNewer: boolean;
  latestNewerDateIso?: string;
  nearestPriorDateIso?: string;
  nearestNextDateIso?: string;
  suggestedMemorizationSegment?: CurriculumSegment;
  suggestedCumulativeSegment?: CurriculumSegment;
  wasReviewUnlockedOnDate: boolean;
  suggestedReviewBlockId?: string;
  hintMessage?: string;
}

function getPreviousAyah(
  surahNumber: number,
  ayahNumber: number,
  direction: 'forward' | 'backward' = 'forward',
): { surah: number; ayah: number } | null {
  if (ayahNumber > 1) {
    return { surah: surahNumber, ayah: ayahNumber - 1 };
  }
  if (direction === 'backward') {
    if (surahNumber < 114) {
      const prevSurah = surahNumber + 1;
      const meta = getSurahByNumber(prevSurah);
      return { surah: prevSurah, ayah: meta?.numberOfAyahs || 1 };
    }
    return null;
  }
  if (surahNumber > 1) {
    const prevSurah = surahNumber - 1;
    const meta = getSurahByNumber(prevSurah);
    return { surah: prevSurah, ayah: meta?.numberOfAyahs || 1 };
  }
  return null;
}

function buildSegmentEndingAt(
  endSurah: number,
  endAyah: number,
  targetLines: number,
  direction: 'forward' | 'backward',
): CurriculumSegment {
  let curS = endSurah;
  let curA = endAyah;
  let steps = 0;
  const maxSteps = 260;

  while (steps < maxSteps) {
    const lines = calculateSegmentLines(curS, curA, endSurah, endAyah, direction);
    if (lines >= targetLines) break;
    const prev = getPreviousAyah(curS, curA, direction);
    if (!prev) break;
    curS = prev.surah;
    curA = prev.ayah;
    steps++;
  }

  const finalLines = calculateSegmentLines(curS, curA, endSurah, endAyah, direction);
  return {
    fromSurah: curS,
    fromAyah: curA,
    toSurah: endSurah,
    toAyah: endAyah,
    linesCount: finalLines,
    pagesCount: linesToPages(finalLines),
    displayText: formatQuranSegmentText(curS, curA, endSurah, endAyah),
    note: 'مقرر متوقع محسوب تلقائياً بناءً على بداية الرصد اللاحق',
  };
}

function compareInDirection(
  a: { surah: number; ayah: number },
  b: { surah: number; ayah: number },
  direction: 'forward' | 'backward',
): number {
  if (a.surah !== b.surah) {
    return direction === 'backward' ? b.surah - a.surah : a.surah - b.surah;
  }
  return a.ayah - b.ayah;
}

/**
 * On-demand (single-date) historical curriculum preview when the teacher clicks an
 * unrecorded past date that has newer recorded sessions after it.
 * Does zero work for live/today sessions or already-recorded dates.
 */
export function resolveHistoricalDatePreview(params: {
  studentPlan: StudentSmartPlan;
  records: DailyProgressRecord[];
  selectedDateIso: string;
  targetLines: number;
  isOffDay: boolean;
  isEditingSession?: boolean;
}): HistoricalDatePreview {
  const { studentPlan, records, selectedDateIso, targetLines, isOffDay, isEditingSession } = params;
  const selectedIso = normalizeProgressDate(selectedDateIso);
  if (!selectedIso || isEditingSession || !records || records.length === 0) {
    return { isRetroactiveWithNewer: false, wasReviewUnlockedOnDate: true };
  }

  const hasRecordOnDate = records.some((r) => normalizeProgressDate(r.date) === selectedIso);
  if (hasRecordOnDate) {
    return { isRetroactiveWithNewer: false, wasReviewUnlockedOnDate: true };
  }

  const priorRecords: DailyProgressRecord[] = [];
  const newerRecords: DailyProgressRecord[] = [];
  for (const r of records) {
    const d = normalizeProgressDate(r.date);
    if (!d) continue;
    if (d < selectedIso) priorRecords.push(r);
    else if (d > selectedIso) newerRecords.push(r);
  }

  if (newerRecords.length === 0) {
    return { isRetroactiveWithNewer: false, wasReviewUnlockedOnDate: true };
  }

  priorRecords.sort((a, b) => normalizeProgressDate(a.date).localeCompare(normalizeProgressDate(b.date)));
  newerRecords.sort((a, b) => normalizeProgressDate(a.date).localeCompare(normalizeProgressDate(b.date)));

  const memDir: 'forward' | 'backward' = studentPlan.memorizationDirection || 'backward';
  const extractMemRange = (rec: DailyProgressRecord) => {
    const c = rec.tracks?.memorization?.completedRange || rec.tracks?.memorization?.targetRange;
    if (c && c.fromSurah && c.toSurah) {
      return {
        fromSurah: c.fromSurah,
        fromAyah: c.fromAyah || 1,
        toSurah: c.toSurah,
        toAyah: c.toAyah || 1,
      };
    }
    const md = rec.memorizationDetails;
    if (md && md.fromSurah && md.toSurah && Number(rec.memorizationPages || 0) > 0) {
      return {
        fromSurah: md.fromSurah,
        fromAyah: md.fromAyah || 1,
        toSurah: md.toSurah,
        toAyah: md.toAyah || 1,
      };
    }
    return null;
  };

  let nearestPriorMemRec: DailyProgressRecord | undefined;
  for (let i = priorRecords.length - 1; i >= 0; i--) {
    if (!priorRecords[i].isAbsent && extractMemRange(priorRecords[i])) {
      nearestPriorMemRec = priorRecords[i];
      break;
    }
  }
  const nearestNextMemRec = newerRecords.find((r) => !r.isAbsent && extractMemRange(r));

  let suggestedMemorizationSegment: CurriculumSegment | undefined;
  let suggestedCumulativeSegment: CurriculumSegment | undefined;

  if (!isOffDay) {
    const priorMem = nearestPriorMemRec ? extractMemRange(nearestPriorMemRec) : null;
    const nextMem = nearestNextMemRec ? extractMemRange(nearestNextMemRec) : null;

    if (priorMem) {
      const gapStart = getNextAyah(priorMem.toSurah, priorMem.toAyah, memDir);
      let candidate = calculateTargetSegment(gapStart.surah, gapStart.ayah, targetLines, memDir);

      // If there is also a newer record right after this day, prevent overlapping into the newer record
      if (nextMem) {
        const beforeNext = getPreviousAyah(nextMem.fromSurah, nextMem.fromAyah, memDir);
        if (
          beforeNext &&
          compareInDirection(gapStart, beforeNext, memDir) <= 0 &&
          compareInDirection(
            { surah: candidate.toSurah, ayah: candidate.toAyah },
            beforeNext,
            memDir,
          ) > 0
        ) {
          const clampedLines = calculateSegmentLines(
            gapStart.surah,
            gapStart.ayah,
            beforeNext.surah,
            beforeNext.ayah,
            memDir,
          );
          candidate = {
            fromSurah: gapStart.surah,
            fromAyah: gapStart.ayah,
            toSurah: beforeNext.surah,
            toAyah: beforeNext.ayah,
            linesCount: clampedLines,
            pagesCount: linesToPages(clampedLines),
            displayText: formatQuranSegmentText(
              gapStart.surah,
              gapStart.ayah,
              beforeNext.surah,
              beforeNext.ayah,
            ),
            note: 'مقرر متوقع لسد الفجوة بين الرصد السابق واللاحق',
          };
        }
      }
      suggestedMemorizationSegment = {
        ...candidate,
        note: candidate.note || 'مقرر متوقع بناءً على آخر رصد سابق لهذا التاريخ',
      };
    } else if (nextMem) {
      const beforeNext = getPreviousAyah(nextMem.fromSurah, nextMem.fromAyah, memDir);
      if (beforeNext) {
        suggestedMemorizationSegment = buildSegmentEndingAt(
          beforeNext.surah,
          beforeNext.ayah,
          targetLines,
          memDir,
        );
      }
    }

    if (suggestedMemorizationSegment) {
      const priorCumRange = nearestPriorMemRec
        ? nearestPriorMemRec.tracks?.cumulative?.completedRange ||
          (nearestPriorMemRec.cumulativeDetails?.fromSurah
            ? {
                fromSurah: nearestPriorMemRec.cumulativeDetails.fromSurah,
                fromAyah: nearestPriorMemRec.cumulativeDetails.fromAyah || 1,
                toSurah: nearestPriorMemRec.cumulativeDetails.toSurah,
                toAyah: nearestPriorMemRec.cumulativeDetails.toAyah || 1,
              }
            : null)
        : null;

      const historicalPlanForCum: StudentSmartPlan = {
        ...studentPlan,
        currentSurah: suggestedMemorizationSegment.fromSurah,
        currentAyah: suggestedMemorizationSegment.fromAyah,
        customCumulativeSegment: undefined,
        ...(priorCumRange
          ? {
              cumulativeStartSurah: priorCumRange.fromSurah,
              cumulativeStartAyah: priorCumRange.fromAyah,
              cumulativeCurrentEndSurah: priorCumRange.toSurah,
              cumulativeCurrentEndAyah: priorCumRange.toAyah,
            }
          : {}),
      };
      suggestedCumulativeSegment = calculateCumulativeSegment(
        historicalPlanForCum,
        suggestedMemorizationSegment,
      );
    }
  }

  // Determine whether review was actually unlocked on this historical date
  const hasPriorReviewActivity = priorRecords.some(
    (r) =>
      Number(r.reviewPages || 0) > 0 ||
      Boolean(r.reviewBlockId || r.reviewDetails?.blockId) ||
      Boolean(r.tracks?.review && r.tracks.review.enabled && Number(r.tracks.review.targetPages || 0) > 0),
  );
  const nearestNextRec = newerRecords[0];
  const nextExplicitlyHasNoReview = Boolean(
    nearestNextRec?.tracks?.review &&
      (nearestNextRec.tracks.review.enabled === false ||
        Number(nearestNextRec.tracks.review.targetPages || 0) === 0) &&
      Number(nearestNextRec.reviewPages || 0) <= 0,
  );
  const wasReviewUnlockedOnDate = hasPriorReviewActivity || !nextExplicitlyHasNoReview;

  let suggestedReviewBlockId: string | undefined;
  if (wasReviewUnlockedOnDate && priorRecords.length > 0) {
    for (let i = priorRecords.length - 1; i >= 0; i--) {
      const prevBlkId =
        priorRecords[i].tracks?.review?.completedRange?.blockId ||
        priorRecords[i].reviewDetails?.blockId ||
        priorRecords[i].reviewBlockId;
      if (prevBlkId && !prevBlkId.startsWith('weekly-consolidated-')) {
        const revDir =
          studentPlan.reviewDirection || studentPlan.memorizationDirection || 'backward';
        const nextBlk = getNextReviewBlock(
          prevBlkId,
          studentPlan.reviewTrack || 'half_juz',
          revDir,
          studentPlan.masteredReviewBlocks,
        );
        suggestedReviewBlockId = nextBlk?.id || prevBlkId;
        break;
      }
    }
  }

  const nearestPriorDateIso = priorRecords[priorRecords.length - 1]
    ? normalizeProgressDate(priorRecords[priorRecords.length - 1].date)
    : undefined;
  const nearestNextDateIso = normalizeProgressDate(nearestNextRec.date);
  const latestNewerDateIso = normalizeProgressDate(newerRecords[newerRecords.length - 1].date);

  const hintMessage =
    nearestPriorMemRec && nearestNextMemRec
      ? `تم استنتاج المقرر المتوقع تلقائياً بين رصد (${nearestPriorDateIso}) ورصد (${nearestNextDateIso}). اعتماد هذا اليوم سيُحفظ في تاريخه دون تعديل موقع الطالب الحالي في الخطة.`
      : `يوجد رصد أحدث بتاريخ (${latestNewerDateIso}) — تم حساب المقرر المتوقع لهذا اليوم تلقائياً، واعتماده سيُسجّل في تاريخه دون تعديل موقع الطالب الحالي في الخطة.`;

  return {
    isRetroactiveWithNewer: true,
    latestNewerDateIso,
    nearestPriorDateIso,
    nearestNextDateIso,
    suggestedMemorizationSegment,
    suggestedCumulativeSegment,
    wasReviewUnlockedOnDate,
    suggestedReviewBlockId,
    hintMessage,
  };
}

