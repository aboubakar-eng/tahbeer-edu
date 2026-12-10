/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * @module src/core/engines/calendar/cyclesEngine
 * محرك الدورات الأكاديمية المستقلة، توليد الأسابيع الديناميكية، واحتساب العطل والإجازات (الجمعة والسبت + إجازات المجمع والحلقات).
 */

import type {
  AcademicCycle,
  CycleDurationMethod,
  CycleDurationPreset,
  CycleWeek,
  HolidayEntry,
  MonthArchive,
} from '../../../types';

export interface CycleDurationMethodOption {
  id: CycleDurationMethod;
  label: string;
  description: string;
}

export const CYCLE_DURATION_METHODS: CycleDurationMethodOption[] = [
  {
    id: 'start_and_weeks',
    label: 'تاريخ البداية + عدد الأسابيع',
    description: 'تحديد تاريخ البدء وعدد الأسابيع مع احتساب تاريخ النهاية تلقائياً وإمكانية التعديل لاحقاً.',
  },
  {
    id: 'custom_dates',
    label: 'تواريخ مخصصة (بداية ونهاية)',
    description: 'تحديد تاريخ البداية والنهاية يدوياً.',
  },
];

export interface CycleDurationPresetOption {
  id: CycleDurationPreset;
  label: string;
  days: number | null;
  weeksLabel: string;
}

export const CYCLE_DURATION_PRESETS: CycleDurationPresetOption[] = [
  { id: '2_weeks', label: 'أسبوعان (دورة مكثفة)', days: 14, weeksLabel: '2 أسابيع' },
  { id: '4_weeks', label: '4 أسابيع (دورة شهرية)', days: 28, weeksLabel: '4 أسابيع' },
  { id: '6_weeks', label: '6 أسابيع (دورة متوسطة)', days: 42, weeksLabel: '6 أسابيع' },
  { id: '8_weeks', label: '8 أسابيع (فترة دراسية)', days: 56, weeksLabel: '8 أسابيع' },
  { id: '12_weeks', label: '12 أسبوعاً (فصل قياسي)', days: 84, weeksLabel: '12 أسبوعاً' },
  { id: '16_weeks', label: '16 أسبوعاً (فصل مطوّل)', days: 112, weeksLabel: '16 أسبوعاً' },
  { id: 'custom', label: 'مدة مخصصة (تواريخ يدوية)', days: null, weeksLabel: 'حسب التواريخ' },
];

export function normalizeIsoDateOnly(input: string): string {
  if (!input || typeof input !== 'string') return '';
  const clean = input.split('T')[0].trim();
  const match = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(clean);
  if (!match) return '';
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31) return '';
  const dt = new Date(year, month - 1, day);
  if (
    dt.getFullYear() !== year ||
    dt.getMonth() !== month - 1 ||
    dt.getDate() !== day
  ) {
    return '';
  }
  return `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

export function parseIsoDateLocal(isoDate: string): Date {
  const normalized = normalizeIsoDateOnly(isoDate);
  if (!normalized) return new Date(NaN);
  const [y, m, d] = normalized.split('-').map(Number);
  return new Date(y, m - 1, d, 0, 0, 0, 0);
}

export function formatIsoDateLocal(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

export function addDaysToIsoDate(isoDate: string, days: number): string {
  const dt = parseIsoDateLocal(isoDate);
  if (isNaN(dt.getTime())) return '';
  dt.setDate(dt.getDate() + days);
  return formatIsoDateLocal(dt);
}

export function enumerateIsoDates(startDate: string, endDate: string): string[] {
  const start = normalizeIsoDateOnly(startDate);
  const end = normalizeIsoDateOnly(endDate);
  if (!start || !end || start > end) return [];

  const result: string[] = [];
  let cursor = parseIsoDateLocal(start);
  const endDt = parseIsoDateLocal(end);
  // Safety cap at 730 days (2 years) to prevent runaway loops on bad input
  let guard = 0;
  while (cursor.getTime() <= endDt.getTime() && guard < 730) {
    result.push(formatIsoDateLocal(cursor));
    cursor.setDate(cursor.getDate() + 1);
    guard++;
  }
  return result;
}

/**
 * الجمعة (5) والسبت (6) عطلة نهاية الأسبوع الافتراضية.
 */
export function isFridayOrSaturday(isoDate: string): boolean {
  const dt = parseIsoDateLocal(isoDate);
  if (isNaN(dt.getTime())) return false;
  const day = dt.getDay();
  return day === 5 || day === 6;
}

export function computeCycleEndDateFromWeeks(
  startDate: string,
  weeksCount: number,
): string {
  const normalizedStart = normalizeIsoDateOnly(startDate);
  if (!normalizedStart) return '';
  const safeWeeks = Math.max(1, Math.min(104, Math.floor(Number(weeksCount) || 1)));
  return addDaysToIsoDate(normalizedStart, safeWeeks * 7 - 1);
}

export function inferWeeksCountFromRange(startDate: string, endDate: string): number {
  const s = normalizeIsoDateOnly(startDate);
  const e = normalizeIsoDateOnly(endDate);
  if (!s || !e || s > e) return 4;
  const startMs = parseIsoDateLocal(s).getTime();
  const endMs = parseIsoDateLocal(e).getTime();
  const totalDays = Math.round((endMs - startMs) / 86400000) + 1;
  return Math.max(1, Math.ceil(totalDays / 7));
}

export function mapWeeksCountToPreset(weeksCount: number): CycleDurationPreset {
  const safe = Math.max(1, Math.floor(Number(weeksCount) || 0));
  if (safe === 2) return '2_weeks';
  if (safe === 4) return '4_weeks';
  if (safe === 6) return '6_weeks';
  if (safe === 8) return '8_weeks';
  if (safe === 12) return '12_weeks';
  if (safe === 16) return '16_weeks';
  return 'custom';
}

export function inferWeeksCountFromPreset(preset?: CycleDurationPreset): number | null {
  if (!preset || preset === 'custom') return null;
  const found = CYCLE_DURATION_PRESETS.find((p) => p.id === preset);
  if (!found || !found.days) return null;
  return Math.max(1, Math.round(found.days / 7));
}

export function computeCycleEndDateFromPreset(
  startDate: string,
  preset: CycleDurationPreset,
  customEndDate?: string,
): string {
  const normalizedStart = normalizeIsoDateOnly(startDate);
  if (!normalizedStart) return '';
  if (preset === 'custom') {
    return normalizeIsoDateOnly(customEndDate || normalizedStart);
  }
  const found = CYCLE_DURATION_PRESETS.find((p) => p.id === preset);
  if (!found || !found.days) {
    return normalizeIsoDateOnly(customEndDate || normalizedStart);
  }
  return addDaysToIsoDate(normalizedStart, found.days - 1);
}

/**
 * نقطة موحدة وقابلة للتوسع لحساب تاريخ نهاية الدورة حسب طريقة التحديد المختارة.
 */
export function resolveCycleEndDate(input: {
  startDate: string;
  durationMethod?: CycleDurationMethod;
  weeksCount?: number;
  durationPreset?: CycleDurationPreset;
  endDate?: string;
}): string {
  const normalizedStart = normalizeIsoDateOnly(input.startDate);
  if (!normalizedStart) return '';

  const method = input.durationMethod;
  if (method === 'start_and_weeks') {
    const weeks =
      typeof input.weeksCount === 'number' && input.weeksCount > 0
        ? input.weeksCount
        : inferWeeksCountFromPreset(input.durationPreset) ?? 4;
    return computeCycleEndDateFromWeeks(normalizedStart, weeks);
  }

  if (method === 'custom_dates') {
    return normalizeIsoDateOnly(input.endDate || normalizedStart);
  }

  if (typeof input.weeksCount === 'number' && input.weeksCount > 0) {
    return computeCycleEndDateFromWeeks(normalizedStart, input.weeksCount);
  }

  if (input.endDate) {
    return normalizeIsoDateOnly(input.endDate);
  }

  return computeCycleEndDateFromPreset(normalizedStart, input.durationPreset || '4_weeks');
}

export function getCycleWeeksCount(
  cycle: Pick<AcademicCycle, 'startDate' | 'endDate' | 'weeksCount'> | null | undefined,
): number {
  if (!cycle) return 0;
  if (typeof cycle.weeksCount === 'number' && cycle.weeksCount > 0) {
    return Math.floor(cycle.weeksCount);
  }
  return inferWeeksCountFromRange(cycle.startDate, cycle.endDate);
}

function extractGregorianYear(isoOrTimestamp?: string): number | null {
  if (!isoOrTimestamp || typeof isoOrTimestamp !== 'string') return null;
  const match = /^(\d{4})-\d{1,2}-\d{1,2}/.exec(isoOrTimestamp.trim());
  if (match) {
    const y = Number(match[1]);
    if (y >= 1900 && y <= 2200) return y;
  }
  const dt = new Date(isoOrTimestamp);
  if (!isNaN(dt.getTime())) {
    const y = dt.getFullYear();
    if (y >= 1900 && y <= 2200) return y;
  }
  return null;
}

/**
 * يعيد السنة الفعلية التي أُنشئت بها الدورة (ميلادياً، مثل 2026).
 */
export function getCycleActualYear(
  cycle: Pick<AcademicCycle, 'createdAt' | 'startDate'> | null | undefined,
): number {
  if (cycle) {
    const fromCreated = extractGregorianYear(cycle.createdAt);
    if (fromCreated) return fromCreated;
    const fromStart = extractGregorianYear(cycle.startDate);
    if (fromStart) return fromStart;
  }
  return new Date().getFullYear();
}

/**
 * يعيد السنة الفعلية للأرشيف التاريخي (تُستخرج من تاريخ إنشاء الدورة أو تاريخ الأرشيف).
 */
export function getArchiveActualYear(
  archive: Pick<MonthArchive, 'cycleSnapshot' | 'startDate' | 'timestamp' | 'trackingYear'> | null | undefined,
): number {
  if (archive) {
    const fromCycleCreated = extractGregorianYear(archive.cycleSnapshot?.createdAt);
    if (fromCycleCreated) return fromCycleCreated;
    const fromCycleStart = extractGregorianYear(archive.cycleSnapshot?.startDate);
    if (fromCycleStart) return fromCycleStart;
    const fromStart = extractGregorianYear(archive.startDate);
    if (fromStart) return fromStart;
    const fromTs = extractGregorianYear(archive.timestamp);
    if (fromTs) return fromTs;
    if (typeof archive.trackingYear === 'number' && archive.trackingYear > 0) {
      return archive.trackingYear;
    }
  }
  return new Date().getFullYear();
}

/**
 * ترتيب الدورات من الأقدم إلى الأحدث اعتماداً على تاريخ الإنشاء (createdAt) ثم البداية.
 */
export function sortCyclesOldestFirst<
  T extends Pick<AcademicCycle, 'createdAt' | 'startDate'> & { id?: string }
>(cycles: T[]): T[] {
  return [...cycles].sort((a, b) => {
    const aKey = a.createdAt || a.startDate || '';
    const bKey = b.createdAt || b.startDate || '';
    const cmp = aKey.localeCompare(bKey);
    if (cmp !== 0) return cmp;
    return (a.startDate || '').localeCompare(b.startDate || '');
  });
}

/**
 * ترتيب الأرشيف من الأقدم إلى الأحدث اعتماداً على تاريخ إنشاء الدورة أو وقت الأرشفة.
 */
export function sortArchivesOldestFirst<T extends MonthArchive>(archives: T[]): T[] {
  return [...archives].sort((a, b) => {
    const aKey = a.cycleSnapshot?.createdAt || a.startDate || a.timestamp || '';
    const bKey = b.cycleSnapshot?.createdAt || b.startDate || b.timestamp || '';
    return aKey.localeCompare(bKey);
  });
}

export function validateCycleDateRange(
  startDate: string,
  endDate: string,
): { valid: boolean; error?: string; totalDays: number } {
  const s = normalizeIsoDateOnly(startDate);
  const e = normalizeIsoDateOnly(endDate);
  if (!s || !e) {
    return { valid: false, error: 'صيغة تاريخ البداية أو النهاية غير صالحة (YYYY-MM-DD).', totalDays: 0 };
  }
  if (s > e) {
    return { valid: false, error: 'تاريخ نهاية الدورة يجب أن يكون مساوياً أو لاحقاً لتاريخ البداية.', totalDays: 0 };
  }
  const startMs = parseIsoDateLocal(s).getTime();
  const endMs = parseIsoDateLocal(e).getTime();
  const totalDays = Math.round((endMs - startMs) / 86400000) + 1;
  if (totalDays > 730) {
    return { valid: false, error: 'مدة الدورة القصوى المسموح بها هي سنتان (730 يوماً).', totalDays };
  }
  return { valid: true, totalDays };
}

export function doesHolidayApplyToDate(
  holiday: HolidayEntry,
  dateStr: string,
  circleId?: string,
): boolean {
  if (!holiday || holiday.isDeleted) return false;
  const d = normalizeIsoDateOnly(dateStr);
  const hStart = normalizeIsoDateOnly(holiday.startDate);
  const hEnd = normalizeIsoDateOnly(holiday.endDate || holiday.startDate);
  if (!d || !hStart || !hEnd) return false;
  if (d < hStart || d > hEnd) return false;

  if (holiday.scope === 'complex') return true;
  if (holiday.scope === 'circle') {
    return Boolean(circleId && holiday.circleId && holiday.circleId === circleId);
  }
  return false;
}

export function getHolidayForDate(
  dateStr: string,
  holidays: HolidayEntry[] = [],
  circleId?: string,
): HolidayEntry | null {
  for (const h of holidays) {
    if (doesHolidayApplyToDate(h, dateStr, circleId)) {
      return h;
    }
  }
  return null;
}

export function getDayOffReason(
  dateStr: string,
  holidays: HolidayEntry[] = [],
  circleId?: string,
): { isOff: boolean; reasonType: 'weekend' | 'holiday' | null; label: string | null } {
  const dt = parseIsoDateLocal(dateStr);
  if (!isNaN(dt.getTime())) {
    const day = dt.getDay();
    if (day === 5) {
      return { isOff: true, reasonType: 'weekend', label: 'عطلة نهاية الأسبوع (الجمعة)' };
    }
    if (day === 6) {
      return { isOff: true, reasonType: 'weekend', label: 'عطلة نهاية الأسبوع (السبت)' };
    }
  }
  const holiday = getHolidayForDate(dateStr, holidays, circleId);
  if (holiday) {
    return {
      isOff: true,
      reasonType: 'holiday',
      label: holiday.name || (holiday.scope === 'circle' ? 'إجازة حلقة' : 'إجازة مجمع'),
    };
  }
  return { isOff: false, reasonType: null, label: null };
}

export function isCycleWorkingDay(
  dateStr: string,
  holidays: HolidayEntry[] = [],
  circleId?: string,
): boolean {
  const normalized = normalizeIsoDateOnly(dateStr);
  if (!normalized) return false;
  return !getDayOffReason(normalized, holidays, circleId).isOff;
}

/**
 * يولد أسابيع الدورة تلقائياً من تاريخ البداية حتى النهاية مهما كان عددها (2، 4، 6، 12، 16+ أسبوعاً).
 */
export function generateCycleWeeks(
  startDate: string,
  endDate: string,
  holidays: HolidayEntry[] = [],
  circleId?: string,
): CycleWeek[] {
  const range = validateCycleDateRange(startDate, endDate);
  if (!range.valid) return [];

  const allDates = enumerateIsoDates(startDate, endDate);
  const weeks: CycleWeek[] = [];

  for (let i = 0; i < allDates.length; i += 7) {
    const slice = allDates.slice(i, i + 7);
    const weekNumber = weeks.length + 1;
    const schoolDates: string[] = [];
    const weekendDates: string[] = [];
    const holidayDates: string[] = [];

    for (const d of slice) {
      const reason = getDayOffReason(d, holidays, circleId);
      if (reason.reasonType === 'weekend') {
        weekendDates.push(d);
      } else if (reason.reasonType === 'holiday') {
        holidayDates.push(d);
      } else {
        schoolDates.push(d);
      }
    }

    weeks.push({
      weekNumber,
      startDate: slice[0],
      endDate: slice[slice.length - 1],
      dates: slice,
      schoolDates,
      weekendDates,
      holidayDates,
      workingDaysCount: schoolDates.length,
    });
  }

  return weeks;
}

export interface ResolvedCycleDateContext {
  inCycle: boolean;
  cycleId?: string;
  cycleWeekNum: number | null;
  week: CycleWeek | null;
  isWorkingDay: boolean;
  offReason: string | null;
}

/**
 * يربط التاريخ بالدورة وأسبوعها الفعلي وحالة الدوام/الإجازة.
 */
export function resolveCycleWeekForDate(
  dateStr: string,
  cycle: Pick<AcademicCycle, 'id' | 'startDate' | 'endDate' | 'holidays'> | null | undefined,
  extraHolidays: HolidayEntry[] = [],
  circleId?: string,
): ResolvedCycleDateContext {
  const d = normalizeIsoDateOnly(dateStr);
  const mergedHolidays = [
    ...(Array.isArray(cycle?.holidays) ? cycle.holidays : []),
    ...extraHolidays,
  ];
  const dayOff = d ? getDayOffReason(d, mergedHolidays, circleId) : { isOff: false, reasonType: null, label: null };

  if (!cycle || !d) {
    return {
      inCycle: false,
      cycleId: cycle?.id,
      cycleWeekNum: null,
      week: null,
      isWorkingDay: !dayOff.isOff,
      offReason: dayOff.label,
    };
  }

  const weeks = generateCycleWeeks(cycle.startDate, cycle.endDate, mergedHolidays, circleId);
  const matchedWeek = weeks.find((w) => d >= w.startDate && d <= w.endDate) || null;

  return {
    inCycle: Boolean(matchedWeek),
    cycleId: cycle.id,
    cycleWeekNum: matchedWeek ? matchedWeek.weekNumber : null,
    week: matchedWeek,
    isWorkingDay: !dayOff.isOff,
    offReason: dayOff.label,
  };
}

/**
 * يعيد رقم الأسبوع الحالي للدورة (1..N) مع التقييد بين الأسبوع الأول والأخير لواجهة العرض.
 */
export function getActiveCycleWeekNumber(
  dateStr: string,
  cycle: Pick<AcademicCycle, 'id' | 'startDate' | 'endDate' | 'holidays'> | null | undefined,
  extraHolidays: HolidayEntry[] = [],
): number {
  if (!cycle) return 1;
  const weeks = generateCycleWeeks(cycle.startDate, cycle.endDate, extraHolidays);
  if (weeks.length === 0) return 1;
  const d = normalizeIsoDateOnly(dateStr);
  if (!d || d < weeks[0].startDate) return 1;
  if (d > weeks[weeks.length - 1].endDate) return weeks[weeks.length - 1].weekNumber;
  const found = weeks.find((w) => d >= w.startDate && d <= w.endDate);
  return found ? found.weekNumber : 1;
}

export function createAcademicCycleRecord(input: {
  id?: string;
  name: string;
  startDate: string;
  endDate?: string;
  durationMethod?: CycleDurationMethod;
  weeksCount?: number;
  durationPreset?: CycleDurationPreset;
  holidays?: HolidayEntry[];
  complexId?: string;
  trackingYear?: number;
  trackingMonth?: number;
  now?: Date;
}): AcademicCycle {
  const nowIso = (input.now || new Date()).toISOString();
  const normalizedStart = normalizeIsoDateOnly(input.startDate);
  const resolvedMethod: CycleDurationMethod =
    input.durationMethod ||
    (typeof input.weeksCount === 'number' && input.weeksCount > 0
      ? 'start_and_weeks'
      : input.endDate && !input.durationPreset
        ? 'custom_dates'
        : 'start_and_weeks');

  const computedEnd = resolveCycleEndDate({
    startDate: normalizedStart,
    durationMethod: resolvedMethod,
    weeksCount: input.weeksCount,
    durationPreset: input.durationPreset,
    endDate: input.endDate,
  });

  const check = validateCycleDateRange(normalizedStart, computedEnd);
  if (!check.valid) {
    throw new Error(check.error || 'تواريخ الدورة غير صالحة.');
  }

  const effectiveWeeksCount =
    typeof input.weeksCount === 'number' && input.weeksCount > 0
      ? Math.floor(input.weeksCount)
      : inferWeeksCountFromRange(normalizedStart, computedEnd);
  const effectivePreset: CycleDurationPreset =
    input.durationPreset || mapWeeksCountToPreset(effectiveWeeksCount);

  const tsCode = Date.now().toString(36).toUpperCase();
  const rnd = Math.random().toString(36).substring(2, 7).toUpperCase();

  return {
    id: input.id || `CYC-${tsCode}-${rnd}`,
    name: input.name.trim(),
    startDate: normalizedStart,
    endDate: computedEnd,
    durationMethod: resolvedMethod,
    weeksCount: effectiveWeeksCount,
    durationPreset: effectivePreset,
    status: 'active',
    holidays: input.holidays ? [...input.holidays] : [],
    complexId: input.complexId,
    trackingYear: input.trackingYear,
    trackingMonth: input.trackingMonth,
    createdAt: nowIso,
    updatedAt: nowIso,
    isDeleted: false,
  };
}
