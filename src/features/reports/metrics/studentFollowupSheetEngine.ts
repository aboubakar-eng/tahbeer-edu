/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * @module src/features/reports/metrics/studentFollowupSheetEngine
 * محرك كشف متابعة الطالب الرسمي (لدورة نشطة أو دورة مؤرشفة):
 * - يربط سجلات التسميع اليومية (DailyProgressRecord) بأيام كل أسبوع من أسابيع الدورة المرنة (1، 2، 3، 4 أسابيع أو أكثر).
 * - يراعي إعدادات أيام التسميع الأسبوعية للحلقة (workingDaysPerWeek)، يوم التثبيت الأسبوعي، جدول الطالب، والإجازات.
 * - يحسب خانة "المطلوب إنجازه (من / إلى)" لكل أسبوع عبر محرك المقاطع القرآنية الذكي (calculateTargetSegment & getNextAyah).
 * - يحسب إجمالي أوجه الحفظ، ومجموع أوجه المراجعة (التراكمي + المراجعة القديمة)، ونسبة التقييم الأكاديمي فقط عبر الدالة المركزية الموحدة (evaluateStudentUnifiedPeriod).
 */

import { getSurahByNumber } from '../../../data/quranMetadata';
import { getBlockById, getDirectionalBlockBounds } from '../../../data/quranBlocks';
import type {
  AcademicCycle,
  AttendanceRecord,
  CircleTrackingSettings,
  CycleWeek,
  DailyProgressRecord,
  HolidayEntry,
  MonthArchive,
  Student,
  TrackDefinition,
} from '../../../types';
import {
  ACADEMIC_MONTHS,
  addDaysToIsoDate,
  formatIsoDateLocal,
  generateCycleWeeks,
  getHijriParts,
  getHolidayForDate,
  getSchoolWeeksInMonth,
  parseIsoDateLocal,
} from '../../../core/engines/calendar';
import {
  calculateStudentWeeklyTarget,
  calculateTargetSegment,
  getCircleRecitationSettings,
  getNextAyah,
  isMemorizationOffDay,
  resolveWeeklyConsolidatedOldReviewBlock,
} from '../../../core/engines/quran';
import {
  evaluateStudentUnifiedPeriod,
  loadUnifiedPenaltiesSettings,
} from '../../../core/engines/scoring';

export interface FollowupDayRow {
  dayIndex: number; // 0 = الأحد .. 4 = الخميس
  dayLabel: string;
  dateIso: string;
  isRecitationDay: boolean;
  isConsolidationDay: boolean;
  isHoliday: boolean;
  hasRecord: boolean;
  isAbsent: boolean;
  surahCell: string;
  memFromCell: string;
  memToCell: string;
  cumFromCell: string;
  cumToCell: string;
  revFromCell: string;
  revToCell: string;
  memorizationPages: number;
  cumulativePages: number;
  reviewPages: number;
}

export interface FollowupWeekBlock {
  weekNumber: number;
  startDateIso: string;
  endDateIso: string;
  activeMemorizationDaysCount: number;
  requiredFromText: string;
  requiredToText: string;
  days: FollowupDayRow[]; // دائماً 5 صفوف (الأحد .. الخميس) لمطابقة تصميم الكشف الرسمي
}

export interface StudentFollowupSheetData {
  studentId: string;
  studentName: string;
  circleId?: string;
  circleName?: string;
  periodTitle: string;
  workingDaysPerWeek: number;
  weeks: FollowupWeekBlock[];
  totalMemorizationPages: number;
  totalCumulativePages: number;
  totalOldReviewPages: number;
  totalCombinedReviewPages: number; // أوجه التراكمي + المراجعة القديمة معاً
  academicScore: number; // تقييم الأداء الأكاديمي فقط (%) من المحرك الموحد
}

export interface BuildStudentFollowupSheetInput {
  student: Student;
  circleName?: string;
  attendanceRecords?: AttendanceRecord[];
  activeCycle?: AcademicCycle | null;
  activeCycleWeeks?: CycleWeek[];
  holidays?: HolidayEntry[];
  archive?: MonthArchive | null;
  trackingYear?: number;
  trackingMonth?: number;
  academicMonthStartDate?: string;
  circleSettings?: CircleTrackingSettings & { enableWeeklyConsolidation?: boolean };
  customCircleTracks?: TrackDefinition[];
}

const WEEKDAY_LABELS: ReadonlyArray<{ index: number; label: string; key: 'sunday' | 'monday' | 'tuesday' | 'wednesday' | 'thursday' }> = [
  { index: 0, label: 'الأحد', key: 'sunday' },
  { index: 1, label: 'الإثنين', key: 'monday' },
  { index: 2, label: 'الثلاثاء', key: 'tuesday' },
  { index: 3, label: 'الأربعاء', key: 'wednesday' },
  { index: 4, label: 'الخميس', key: 'thursday' },
];

function cleanSurahName(surahNum?: number, fallbackName?: string): string {
  if (surahNum && surahNum >= 1 && surahNum <= 114) {
    const meta = getSurahByNumber(surahNum);
    if (meta?.name) {
      return meta.name.replace(/^سورة\s+/, '').trim();
    }
  }
  if (fallbackName) {
    return fallbackName.replace(/^سورة\s+/, '').trim();
  }
  return '';
}

function formatSurahAndAyah(surahNum?: number, ayahNum?: number): string {
  const sName = cleanSurahName(surahNum);
  if (!sName) return '';
  if (typeof ayahNum === 'number' && ayahNum > 0) {
    return `${sName} (${ayahNum})`;
  }
  return sName;
}

/**
 * Formats the "المطلوب إنجازه (من / إلى)" labels cleanly:
 * - If start and end are in different Surahs (e.g. الناس -> النصر), displays the clean Surah names ("الناس" / "النصر"),
 *   or includes the ayah number when starting/ending mid-long-surah.
 * - If start and end are within the same Surah (e.g. البقرة 1 -> البقرة 60), includes the ayah numbers so the range is clear.
 */
function formatRequiredTargetBounds(
  fromSurah: number,
  fromAyah: number,
  toSurah: number,
  toAyah: number,
): { fromText: string; toText: string } {
  const fromMeta = getSurahByNumber(fromSurah);
  const toMeta = getSurahByNumber(toSurah);
  const fromName = cleanSurahName(fromSurah);
  const toName = cleanSurahName(toSurah);

  if (!fromName || !toName) {
    return { fromText: '—', toText: '—' };
  }

  if (fromSurah === toSurah) {
    const isFullSingleSurah =
      fromAyah === 1 && toMeta && toAyah >= toMeta.numberOfAyahs;
    if (isFullSingleSurah) {
      return { fromText: `${fromName} (1)`, toText: `${toName} (${toAyah})` };
    }
    return {
      fromText: `${fromName} (${fromAyah})`,
      toText: `${toName} (${toAyah})`,
    };
  }

  const fromIsSurahBoundary =
    fromAyah <= 1 || (fromMeta ? fromAyah >= fromMeta.numberOfAyahs : false);
  const toIsSurahBoundary =
    toAyah <= 1 || (toMeta ? toAyah >= toMeta.numberOfAyahs : false);

  return {
    fromText: fromIsSurahBoundary ? fromName : `${fromName} (${fromAyah})`,
    toText: toIsSurahBoundary ? toName : `${toName} (${toAyah})`,
  };
}

function extractMemorizationCells(rec: DailyProgressRecord): {
  surahCell: string;
  fromCell: string;
  toCell: string;
  endSurah?: number;
  endAyah?: number;
  startSurah?: number;
  startAyah?: number;
} {
  const trackRange = rec.tracks?.memorization?.completedRange;
  const details = rec.memorizationDetails;
  const memApproved =
    rec.tracks?.memorization ? rec.tracks.memorization.approved : (rec.memorizationPages > 0 || Boolean(details));

  if (!memApproved || (rec.memorizationPages <= 0 && !trackRange && !details)) {
    return { surahCell: '', fromCell: '', toCell: '' };
  }

  const fromSurah = trackRange?.fromSurah ?? details?.fromSurah;
  const fromAyah = trackRange?.fromAyah ?? details?.fromAyah;
  const toSurah = trackRange?.toSurah ?? details?.toSurah ?? fromSurah;
  const toAyah = trackRange?.toAyah ?? details?.toAyah ?? fromAyah;

  if (!fromSurah || !toSurah) {
    return {
      surahCell: cleanSurahName(undefined, details?.surahName),
      fromCell: '',
      toCell: '',
    };
  }

  const fromName = cleanSurahName(fromSurah, details?.surahName);
  const toName = cleanSurahName(toSurah);

  if (fromSurah === toSurah) {
    return {
      surahCell: fromName,
      fromCell: fromAyah ? String(fromAyah) : '',
      toCell: toAyah ? String(toAyah) : '',
      startSurah: fromSurah,
      startAyah: fromAyah,
      endSurah: toSurah,
      endAyah: toAyah,
    };
  }

  return {
    surahCell: `${fromName} - ${toName}`,
    fromCell: formatSurahAndAyah(fromSurah, fromAyah),
    toCell: formatSurahAndAyah(toSurah, toAyah),
    startSurah: fromSurah,
    startAyah: fromAyah,
    endSurah: toSurah,
    endAyah: toAyah,
  };
}

function extractCumulativeCells(rec: DailyProgressRecord): {
  fromCell: string;
  toCell: string;
} {
  const trackRange = rec.tracks?.cumulative?.completedRange;
  const details = rec.cumulativeDetails;
  const cumApproved =
    rec.tracks?.cumulative ? rec.tracks.cumulative.approved : (rec.cumulativePages > 0 || Boolean(details));

  if (!cumApproved || (rec.cumulativePages <= 0 && !trackRange && !details)) {
    return { fromCell: '', toCell: '' };
  }

  const fromSurah = trackRange?.fromSurah ?? details?.fromSurah;
  const fromAyah = trackRange?.fromAyah ?? details?.fromAyah;
  const toSurah = trackRange?.toSurah ?? details?.toSurah;
  const toAyah = trackRange?.toAyah ?? details?.toAyah;

  if (fromSurah && toSurah) {
    return {
      fromCell: formatSurahAndAyah(fromSurah, fromAyah),
      toCell: formatSurahAndAyah(toSurah, toAyah),
    };
  }

  return { fromCell: '', toCell: '' };
}

function extractReviewCells(
  rec: DailyProgressRecord,
  revDirection: 'forward' | 'backward' = 'backward',
): {
  fromCell: string;
  toCell: string;
} {
  const trackRange = rec.tracks?.review?.completedRange;
  const details = rec.reviewDetails;
  const revApproved =
    rec.tracks?.review ? rec.tracks.review.approved : (rec.reviewPages > 0 || Boolean(details));

  if (!revApproved || (rec.reviewPages <= 0 && !trackRange && !details)) {
    return { fromCell: '', toCell: '' };
  }

  const blockId = details?.blockId || rec.reviewBlockId || trackRange?.blockId;
  const rawBlock = blockId ? getBlockById(blockId) : undefined;
  if (rawBlock) {
    const dirBounds = getDirectionalBlockBounds(rawBlock, revDirection);
    return {
      fromCell: formatSurahAndAyah(dirBounds.startSurah, dirBounds.startAyah),
      toCell: formatSurahAndAyah(dirBounds.endSurah, dirBounds.endAyah),
    };
  }

  let fromSurah = trackRange?.fromSurah ?? details?.fromSurah;
  let fromAyah = trackRange?.fromAyah ?? details?.fromAyah;
  let toSurah = trackRange?.toSurah ?? details?.toSurah;
  let toAyah = trackRange?.toAyah ?? details?.toAyah;

  if (fromSurah && toSurah) {
    if (revDirection === 'backward' && fromSurah < toSurah) {
      const minS = Math.min(fromSurah, toSurah);
      const maxS = Math.max(fromSurah, toSurah);
      fromSurah = maxS;
      fromAyah = 1;
      toSurah = minS;
      toAyah = getSurahByNumber(minS)?.numberOfAyahs || toAyah || 1;
    } else if (revDirection === 'forward' && fromSurah > toSurah) {
      const minS = Math.min(fromSurah, toSurah);
      const maxS = Math.max(fromSurah, toSurah);
      fromSurah = minS;
      fromAyah = 1;
      toSurah = maxS;
      toAyah = getSurahByNumber(maxS)?.numberOfAyahs || toAyah || 1;
    }
    return {
      fromCell: formatSurahAndAyah(fromSurah, fromAyah),
      toCell: formatSurahAndAyah(toSurah, toAyah),
    };
  }

  const blockLabel = details?.blockName || trackRange?.blockName || '';
  if (blockLabel) {
    return {
      fromCell: blockLabel,
      toCell: `${rec.reviewPages || details?.pagesCount || ''} وجه`.trim(),
    };
  }

  return { fromCell: '', toCell: '' };
}

/**
 * Resolves the Sunday (day 0) ISO date of a given week window so we can enumerate Sunday..Thursday (0..4).
 */
function resolveWeekSundayStartIso(weekStartIso: string): string {
  const d = parseIsoDateLocal(weekStartIso);
  if (!d) return weekStartIso;
  const dayOfWeek = d.getDay(); // 0 = Sun .. 6 = Sat
  if (dayOfWeek === 0) return weekStartIso;
  if (dayOfWeek === 6) return addDaysToIsoDate(weekStartIso, 1);
  if (dayOfWeek === 5) return addDaysToIsoDate(weekStartIso, 2);
  return addDaysToIsoDate(weekStartIso, -dayOfWeek);
}

/**
 * Builds the complete Student Follow-up Sheet Data (كشف متابعة الطالب)
 * for either the live active cycle/month or an archived cycle/month.
 */
export function buildStudentFollowupSheetData(
  input: BuildStudentFollowupSheetInput,
): StudentFollowupSheetData {
  const {
    student,
    circleName,
    attendanceRecords = [],
    activeCycle,
    activeCycleWeeks,
    holidays = [],
    archive,
    trackingYear,
    trackingMonth,
    academicMonthStartDate,
    circleSettings,
    customCircleTracks,
  } = input;

  const curHijri = getHijriParts(new Date().toISOString());
  const effectiveYear =
    archive?.trackingYear ?? trackingYear ?? curHijri.year;
  const effectiveMonth =
    archive?.trackingMonth ?? trackingMonth ?? curHijri.month;

  // 1. Resolve period title & weeks list (dynamic: 1, 2, 3, 4+ weeks)
  const resolvedCycle: AcademicCycle | null =
    archive?.cycleSnapshot || activeCycle || null;
  const resolvedHolidays: HolidayEntry[] =
    archive?.holidaysSnapshot || holidays || [];

  let resolvedCycleWeeks: CycleWeek[] = [];
  if (archive?.weeksSnapshot && archive.weeksSnapshot.length > 0) {
    resolvedCycleWeeks = archive.weeksSnapshot;
  } else if (activeCycleWeeks && activeCycleWeeks.length > 0) {
    resolvedCycleWeeks = activeCycleWeeks;
  } else if (resolvedCycle && resolvedCycle.startDate && resolvedCycle.endDate) {
    resolvedCycleWeeks = generateCycleWeeks(
      resolvedCycle.startDate,
      resolvedCycle.endDate,
      resolvedHolidays,
      student.circleId,
    );
  }

  let weekWindows: Array<{ weekNumber: number; startDateIso: string; endDateIso: string }> = [];
  if (resolvedCycleWeeks.length > 0) {
    weekWindows = resolvedCycleWeeks.map((cw) => ({
      weekNumber: cw.weekNumber,
      startDateIso: cw.startDate,
      endDateIso: cw.endDate,
    }));
  } else {
    const legacyWeeks = getSchoolWeeksInMonth(
      effectiveYear,
      effectiveMonth,
      archive?.startDate || academicMonthStartDate,
    );
    weekWindows = legacyWeeks.map((lw) => ({
      weekNumber: lw.weekNum,
      startDateIso: formatIsoDateLocal(lw.start),
      endDateIso: formatIsoDateLocal(lw.end),
    }));
  }

  const periodTitle =
    archive?.name ||
    resolvedCycle?.name ||
    `${ACADEMIC_MONTHS[effectiveMonth - 1] || 'الشهر الحالي'} ${effectiveYear} هـ`;

  // 2. Resolve circle recitation settings (workingDaysPerWeek & enableWeeklyConsolidation) and student weekly target
  const recConfig = getCircleRecitationSettings(student.circleId, circleSettings);
  const workingDaysPerWeek = Math.max(1, Math.min(5, recConfig.workingDaysPerWeek || 5));
  const effectiveMemDaysPerWeek = recConfig.enableWeeklyConsolidation
    ? Math.min(4, workingDaysPerWeek)
    : workingDaysPerWeek;

  const weeklyTarget = calculateStudentWeeklyTarget(
    student,
    circleSettings,
    customCircleTracks,
  );
  const dailyMemLines = Math.max(1, weeklyTarget.dailyMemorizationLines || student.smartPlan?.targetLinesPerDay || 15);
  const memDirection: 'forward' | 'backward' =
    student.smartPlan?.memorizationDirection ||
    student.smartPlan?.reviewDirection ||
    'backward';
  const revDirection: 'forward' | 'backward' =
    student.smartPlan?.reviewDirection ||
    student.smartPlan?.memorizationDirection ||
    student.smartPlan?.cumulativeDirection ||
    'backward';
  const isMemTrackEnabled = student.smartPlan?.enableMemorization !== false;

  // 3. Index student's daily progress records within the period range
  const cycleStartIso = weekWindows[0]?.startDateIso || '0000-01-01';
  const cycleEndIso = weekWindows[weekWindows.length - 1]?.endDateIso || '9999-12-31';

  const allDailyRecords = (student.dailyProgressRecords || []).slice().sort((a, b) =>
    (a.date || '').localeCompare(b.date || ''),
  );

  const recordsByDate = new Map<string, DailyProgressRecord>();
  for (const rec of allDailyRecords) {
    const dateOnly = (rec.date || '').split('T')[0];
    if (!dateOnly) continue;
    // Match either by cycleId or date within [cycleStartIso, cycleEndIso]
    if (resolvedCycle?.id && rec.cycleId === resolvedCycle.id) {
      recordsByDate.set(dateOnly, rec);
    } else if (dateOnly >= cycleStartIso && dateOnly <= addDaysToIsoDate(cycleEndIso, 2)) {
      recordsByDate.set(dateOnly, rec);
    }
  }

  // Merge cycle holidays with global holidays
  const mergedHolidaysMap = new Map<string, HolidayEntry>();
  for (const h of resolvedHolidays || []) {
    const key = h.id || `${h.startDate}_${h.endDate}_${h.name}`;
    mergedHolidaysMap.set(key, h);
  }
  for (const h of resolvedCycle?.holidays || []) {
    const key = h.id || `${h.startDate}_${h.endDate}_${h.name}`;
    mergedHolidaysMap.set(key, h);
  }
  const allEffectiveHolidays = Array.from(mergedHolidaysMap.values());

  // Determine the initial starting Surah/Ayah at the beginning of Week 1
  // If there are recorded memorization sessions in the cycle, the first one anchors the start;
  // otherwise we use the student's current smartPlan position.
  let runningSurah = student.smartPlan?.currentSurah || 78;
  let runningAyah = student.smartPlan?.currentAyah || 1;

  for (const rec of allDailyRecords) {
    const dateOnly = (rec.date || '').split('T')[0];
    if (!recordsByDate.has(dateOnly)) continue;
    const mem = extractMemorizationCells(rec);
    if (mem.startSurah && mem.startAyah) {
      runningSurah = mem.startSurah;
      runningAyah = mem.startAyah;
      break;
    }
  }

  let totalMemorizationPages = 0;
  let totalCumulativePages = 0;
  let totalOldReviewPages = 0;

  // 4. Build each week block (rows Sunday..Thursday + Required Target From/To)
  const weeks: FollowupWeekBlock[] = weekWindows.map((win) => {
    const sundayIso = resolveWeekSundayStartIso(win.startDateIso);

    // Check if any recorded session in this week anchors the start of the week
    let weekStartAnchored = false;
    let weekFromSurah = runningSurah;
    let weekFromAyah = runningAyah;
    let cursorSurah = runningSurah;
    let cursorAyah = runningAyah;
    let weekToSurah = runningSurah;
    let weekToAyah = runningAyah;
    let activeMemorizationDaysCount = 0;

    // Track actual recorded review cells across Sunday..Wednesday of this week for Thursday consolidation
    let firstWeekRevFromCell = '';
    let lastWeekRevToCell = '';

    const days: FollowupDayRow[] = WEEKDAY_LABELS.map((wd) => {
      const dateIso = addDaysToIsoDate(sundayIso, wd.index);
      const rec = recordsByDate.get(dateIso);

      // Check circle workingDaysPerWeek, consolidation off-day, student weeklySchedule, and holidays
      const isWithinCircleRecitationDays = wd.index < effectiveMemDaysPerWeek;
      const isConsolidationDay = isMemorizationOffDay(
        wd.index,
        student.circleId,
        circleSettings,
      );
      const studentScheduleDay = student.weeklySchedule?.[wd.key] as
        | { active?: boolean }
        | undefined;
      const isStudentScheduleActive = studentScheduleDay
        ? studentScheduleDay.active !== false
        : true;
      const isHoliday = Boolean(
        getHolidayForDate(
          dateIso,
          allEffectiveHolidays,
          student.circleId,
        ),
      );

      const isRecitationDay =
        isWithinCircleRecitationDays &&
        !isConsolidationDay &&
        isStudentScheduleActive &&
        !isHoliday;

      const isAbsent = Boolean(
        rec?.isAbsent ||
          rec?.attendanceStatus === 'absent' ||
          rec?.attendanceStatus === 'excused',
      );

      const mem =
        rec && !isAbsent && !isConsolidationDay
          ? extractMemorizationCells(rec)
          : { surahCell: '', fromCell: '', toCell: '' };
      const cum =
        rec && !isAbsent && !isConsolidationDay
          ? extractCumulativeCells(rec)
          : { fromCell: '', toCell: '' };
      let rev =
        rec && !isAbsent
          ? extractReviewCells(rec, revDirection)
          : { fromCell: '', toCell: '' };

      if (!isConsolidationDay && rev.fromCell && rev.toCell) {
        if (!firstWeekRevFromCell) firstWeekRevFromCell = rev.fromCell;
        lastWeekRevToCell = rev.toCell;
      }

      if (isConsolidationDay && rec && !isAbsent) {
        // On Thursday consolidation day, if a review session was recorded, ensure it displays
        // the consolidated week range (from Sunday's first review surah to Wednesday's last review surah)
        const isAlreadyConsolidatedId = Boolean(
          rec.reviewBlockId?.startsWith('weekly-consolidated-') ||
            rec.reviewDetails?.blockId?.startsWith('weekly-consolidated-') ||
            rec.tracks?.review?.completedRange?.blockId?.startsWith('weekly-consolidated-'),
        );
        if (!isAlreadyConsolidatedId && firstWeekRevFromCell && lastWeekRevToCell) {
          rev = {
            fromCell: firstWeekRevFromCell,
            toCell: lastWeekRevToCell,
          };
        } else if (!rev.fromCell && !rev.toCell && student.smartPlan) {
          const consolidatedBlock = resolveWeeklyConsolidatedOldReviewBlock({
            studentPlan: student.smartPlan,
            records: allDailyRecords,
            selectedDateIso: dateIso,
            workingDaysPerWeek,
            enableWeeklyConsolidation: recConfig.enableWeeklyConsolidation,
          });
          if (consolidatedBlock) {
            rev = {
              fromCell: formatSurahAndAyah(consolidatedBlock.startSurah, consolidatedBlock.startAyah),
              toCell: formatSurahAndAyah(consolidatedBlock.endSurah, consolidatedBlock.endAyah),
            };
          }
        }
      }

      const memPages = rec && !isAbsent && !isConsolidationDay ? Number(rec.memorizationPages || 0) : 0;
      const cumPages = rec && !isAbsent && !isConsolidationDay ? Number(rec.cumulativePages || 0) : 0;
      const revPages = rec && !isAbsent ? Number(rec.reviewPages || 0) : 0;

      totalMemorizationPages += memPages;
      totalCumulativePages += cumPages;
      totalOldReviewPages += revPages;

      // Advance the weekly "المطلوب إنجازه (من / إلى)" projection cursor
      if (isMemTrackEnabled && !isConsolidationDay) {
        if (mem.startSurah && mem.startAyah && mem.endSurah && mem.endAyah) {
          // Actual recorded memorization on this day
          if (!weekStartAnchored) {
            weekFromSurah = mem.startSurah;
            weekFromAyah = mem.startAyah;
            weekStartAnchored = true;
          }
          weekToSurah = mem.endSurah;
          weekToAyah = mem.endAyah;
          const nextPos = getNextAyah(mem.endSurah, mem.endAyah, memDirection);
          cursorSurah = nextPos.surah;
          cursorAyah = nextPos.ayah;
          activeMemorizationDaysCount += 1;
        } else if (isRecitationDay) {
          // Project this scheduled recitation day using the smart Quran lines engine
          if (!weekStartAnchored) {
            weekFromSurah = cursorSurah;
            weekFromAyah = cursorAyah;
            weekStartAnchored = true;
          }
          const projectedSeg = calculateTargetSegment(
            cursorSurah,
            cursorAyah,
            dailyMemLines,
            memDirection,
          );
          weekToSurah = projectedSeg.toSurah;
          weekToAyah = projectedSeg.toAyah;
          const nextPos = getNextAyah(
            projectedSeg.toSurah,
            projectedSeg.toAyah,
            memDirection,
          );
          cursorSurah = nextPos.surah;
          cursorAyah = nextPos.ayah;
          activeMemorizationDaysCount += 1;
        }
      }

      return {
        dayIndex: wd.index,
        dayLabel: wd.label,
        dateIso,
        isRecitationDay,
        isConsolidationDay,
        isHoliday,
        hasRecord: Boolean(rec),
        isAbsent,
        surahCell: isAbsent ? 'غائب' : isConsolidationDay ? 'تثبيت' : mem.surahCell,
        memFromCell: isConsolidationDay ? '' : mem.fromCell,
        memToCell: isConsolidationDay ? '' : mem.toCell,
        cumFromCell: isConsolidationDay ? '' : cum.fromCell,
        cumToCell: isConsolidationDay ? '' : cum.toCell,
        revFromCell: rev.fromCell,
        revToCell: rev.toCell,
        memorizationPages: Number(memPages.toFixed(2)),
        cumulativePages: Number(cumPages.toFixed(2)),
        reviewPages: Number(revPages.toFixed(2)),
      };
    });

    // Update running cursor for the next week
    runningSurah = cursorSurah;
    runningAyah = cursorAyah;

    const bounds =
      isMemTrackEnabled && activeMemorizationDaysCount > 0
        ? formatRequiredTargetBounds(
            weekFromSurah,
            weekFromAyah,
            weekToSurah,
            weekToAyah,
          )
        : { fromText: '—', toText: '—' };

    return {
      weekNumber: win.weekNumber,
      startDateIso: win.startDateIso,
      endDateIso: win.endDateIso,
      activeMemorizationDaysCount,
      requiredFromText: bounds.fromText,
      requiredToText: bounds.toText,
      days,
    };
  });

  // 5. Evaluate student's academic performance score via the central unified evaluation engine
  const penaltiesSettings = loadUnifiedPenaltiesSettings();
  const effectiveAttendance = archive?.attendanceSnapshot || attendanceRecords;

  const unifiedEval = evaluateStudentUnifiedPeriod(
    {
      attendanceRecords: effectiveAttendance,
      archives: archive ? [archive] : undefined,
      holidays: resolvedHolidays,
      globalCircleSettings: circleSettings,
      getCircleTracks: customCircleTracks ? () => customCircleTracks : undefined,
      activeTrackingYear: effectiveYear,
      activeTrackingMonth: effectiveMonth,
      penaltiesOverride: penaltiesSettings,
    },
    student,
    {
      period: 'month',
      year: effectiveYear,
      month: effectiveMonth,
      archiveStartDate: archive?.startDate || academicMonthStartDate,
      cycle: resolvedCycle,
      cycleId: resolvedCycle?.id,
    },
  );

  // Fallback to unifiedEval's completed pages if legacy trackingData was used without dailyProgressRecords
  const finalMemPages = Number(
    (totalMemorizationPages > 0
      ? totalMemorizationPages
      : unifiedEval.totalMemAmount || 0
    ).toFixed(2),
  );
  const finalCumPages = Number(
    (totalCumulativePages > 0
      ? totalCumulativePages
      : unifiedEval.totalCumAmount || 0
    ).toFixed(2),
  );
  const finalRevPages = Number(
    (totalOldReviewPages > 0
      ? totalOldReviewPages
      : unifiedEval.totalRevAmount || 0
    ).toFixed(2),
  );
  const finalCombinedReviewPages = Number((finalCumPages + finalRevPages).toFixed(2));

  return {
    studentId: student.id,
    studentName: student.fullName,
    circleId: student.circleId,
    circleName,
    periodTitle,
    workingDaysPerWeek,
    weeks,
    totalMemorizationPages: finalMemPages,
    totalCumulativePages: finalCumPages,
    totalOldReviewPages: finalRevPages,
    totalCombinedReviewPages: finalCombinedReviewPages,
    academicScore: Math.round(unifiedEval.academicScore ?? 0),
  };
}
