/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * @module src/core/engines/calendar/legacyArchiveMigration
 * محرك الترحيل الآلي الآمن (Idempotent) لتحويل الأرشيفات الشهرية القديمة إلى دورات أكاديمية مغلقة وأرشيف دورات.
 */

import type { AcademicCycle, CycleWeek, HolidayEntry, MonthArchive } from '../../../types';
import {
  computeCycleEndDateFromWeeks,
  formatIsoDateLocal,
  generateCycleWeeks,
  mapWeeksCountToPreset,
  normalizeIsoDateOnly,
} from './cyclesEngine';

export interface LegacyArchiveMigrationInput {
  archives: MonthArchive[];
  cycles: AcademicCycle[];
  now?: Date;
}

export interface LegacyArchiveMigrationResult {
  archives: MonthArchive[];
  cycles: AcademicCycle[];
  migratedCount: number;
  changed: boolean;
}

function sanitizeCycleSlug(rawId: unknown): string {
  const cleaned = String(rawId || '')
    .trim()
    .replace(/[^a-zA-Z0-9_-]/g, '');
  return cleaned || 'LEGACY';
}

function collectValidDates(values: Array<string | undefined | null>): string[] {
  const result: string[] = [];
  for (let i = 0; i < values.length; i++) {
    const normalized = normalizeIsoDateOnly(values[i] || '');
    if (normalized) result.push(normalized);
  }
  return result;
}

function extractAttendanceDates(archive: MonthArchive): string[] {
  const out: string[] = [];
  if (Array.isArray(archive.attendanceSnapshot)) {
    for (let i = 0; i < archive.attendanceSnapshot.length; i++) {
      const r = archive.attendanceSnapshot[i];
      if (!r || r.isDeleted) continue;
      const d = normalizeIsoDateOnly(r.date || '');
      if (d) out.push(d);
    }
  }
  return out;
}

function extractTeacherAttendanceDates(archive: MonthArchive): string[] {
  const out: string[] = [];
  if (Array.isArray(archive.teacherAttendanceSnapshot)) {
    for (let i = 0; i < archive.teacherAttendanceSnapshot.length; i++) {
      const r = archive.teacherAttendanceSnapshot[i] as any;
      if (!r || r.isDeleted) continue;
      const d = normalizeIsoDateOnly(r.date || '');
      if (d) out.push(d);
    }
  }
  return out;
}

function extractStudentProgressDates(archive: MonthArchive): string[] {
  const out: string[] = [];
  if (Array.isArray(archive.studentsSnapshot)) {
    for (let i = 0; i < archive.studentsSnapshot.length; i++) {
      const stu = archive.studentsSnapshot[i];
      if (!stu || stu.isDeleted || !Array.isArray(stu.dailyProgressRecords)) continue;
      for (let j = 0; j < stu.dailyProgressRecords.length; j++) {
        const rec = stu.dailyProgressRecords[j];
        if (!rec) continue;
        const d = normalizeIsoDateOnly(rec.date || '');
        if (d) out.push(d);
      }
    }
  }
  return out;
}

/**
 * يستنتج تاريخ البداية والنهاية الفعليين للأرشيف استناداً إلى التواريخ المسجلة فعلياً داخله.
 */
export function inferLegacyArchiveDateRange(
  archive: MonthArchive,
  now: Date = new Date(),
): { startDate: string; endDate: string } {
  const attDates = extractAttendanceDates(archive);
  const teacherAttDates = extractTeacherAttendanceDates(archive);
  const progressDates = extractStudentProgressDates(archive);
  const tsDate = normalizeIsoDateOnly(archive.timestamp || '') || formatIsoDateLocal(now);

  const explicitStart = normalizeIsoDateOnly(archive.startDate || archive.cycleSnapshot?.startDate || '');
  let startDate = explicitStart;
  if (!startDate) {
    const candidates =
      attDates.length > 0
        ? attDates
        : teacherAttDates.length > 0
          ? teacherAttDates
          : progressDates.length > 0
            ? progressDates
            : [tsDate];
    candidates.sort();
    startDate = candidates[0] || tsDate;
  }

  const explicitEnd = normalizeIsoDateOnly(archive.endDate || archive.cycleSnapshot?.endDate || '');
  let endDate = explicitEnd && explicitEnd >= startDate ? explicitEnd : '';
  if (!endDate) {
    const inPeriodDates = collectValidDates([...attDates, ...teacherAttDates, ...progressDates]).filter(
      (d) => d >= startDate,
    );
    if (inPeriodDates.length > 0) {
      inPeriodDates.sort();
      endDate = inPeriodDates[inPeriodDates.length - 1];
    } else if (tsDate >= startDate) {
      endDate = tsDate;
    } else {
      endDate = computeCycleEndDateFromWeeks(startDate, 4);
    }
  }

  return { startDate, endDate };
}

/**
 * يحوّل أي أرشيفات شهرية قديمة إلى أرشيفات دورات مغلقة مع إنشاء سجل الدورة المقابل لها
 * بشكل آمن وقابل للتكرار (Idempotent) دون فقدان أي بيانات تاريخية.
 */
export function migrateLegacyArchivesAndCycles(
  input: LegacyArchiveMigrationInput,
): LegacyArchiveMigrationResult {
  const now = input.now || new Date();
  const nowIso = now.toISOString();

  const sourceArchives = Array.isArray(input.archives) ? input.archives : [];
  const sourceCycles = Array.isArray(input.cycles) ? input.cycles : [];

  const cyclesById = new Map<string, AcademicCycle>();
  const orderedCycleIds: string[] = [];
  for (let i = 0; i < sourceCycles.length; i++) {
    const c = sourceCycles[i];
    if (!c || !c.id) continue;
    cyclesById.set(c.id, c);
    orderedCycleIds.push(c.id);
  }

  let migratedCount = 0;
  let changed = false;

  const nextArchives: MonthArchive[] = sourceArchives.map((archive) => {
    if (!archive || archive.isDeleted) {
      return archive;
    }

    const existingCycleId = archive.cycleId || archive.cycleSnapshot?.id || '';
    const existingCycle = existingCycleId ? cyclesById.get(existingCycleId) : undefined;
    const validStart = normalizeIsoDateOnly(archive.startDate || '');
    const validEnd = normalizeIsoDateOnly(archive.endDate || '');
    const hasWeeks = Array.isArray(archive.weeksSnapshot) && archive.weeksSnapshot.length > 0;
    const hasCycleSnapshot = Boolean(archive.cycleSnapshot && archive.cycleSnapshot.id);
    const hasActiveCycleRecord = Boolean(existingCycle && !existingCycle.isDeleted);

    const isAlreadyComplete =
      archive.archiveType === 'cycle' &&
      Boolean(existingCycleId) &&
      Boolean(validStart) &&
      Boolean(validEnd) &&
      validEnd >= validStart &&
      hasWeeks &&
      hasCycleSnapshot &&
      hasActiveCycleRecord;

    if (isAlreadyComplete) {
      return archive;
    }

    const { startDate, endDate } = inferLegacyArchiveDateRange(archive, now);
    const holidays: HolidayEntry[] = Array.isArray(archive.holidaysSnapshot)
      ? archive.holidaysSnapshot
      : Array.isArray(archive.cycleSnapshot?.holidays)
        ? archive.cycleSnapshot!.holidays!
        : [];
    const weeksSnapshot: CycleWeek[] =
      hasWeeks && validStart === startDate && validEnd === endDate
        ? archive.weeksSnapshot!
        : generateCycleWeeks(startDate, endDate, holidays);

    const slug = sanitizeCycleSlug(archive.id);
    const cycleId = existingCycleId || (slug.startsWith('CYC-') ? slug : `CYC-${slug}`);
    const cycleName = (archive.cycleSnapshot?.name || archive.name || 'دورة مؤرشفة').trim();
    const createdAt =
      archive.cycleSnapshot?.createdAt || existingCycle?.createdAt || `${startDate}T00:00:00.000Z`;
    const closedAt =
      archive.cycleSnapshot?.closedAt || existingCycle?.closedAt || archive.timestamp || nowIso;

    const closedCycle: AcademicCycle = {
      ...(existingCycle || {}),
      ...(archive.cycleSnapshot || {}),
      id: cycleId,
      name: cycleName,
      startDate,
      endDate,
      durationMethod:
        archive.cycleSnapshot?.durationMethod || existingCycle?.durationMethod || 'custom_dates',
      weeksCount: weeksSnapshot.length,
      durationPreset: mapWeeksCountToPreset(weeksSnapshot.length),
      status: 'closed',
      holidays,
      trackingYear: archive.trackingYear ?? existingCycle?.trackingYear,
      trackingMonth: archive.trackingMonth ?? existingCycle?.trackingMonth,
      createdAt,
      closedAt,
      archiveId: archive.id,
      updatedAt: existingCycle?.updatedAt || archive.updatedAt || nowIso,
      isDeleted: false,
    };

    if (!cyclesById.has(cycleId)) {
      orderedCycleIds.push(cycleId);
    }
    cyclesById.set(cycleId, closedCycle);

    if (archive.archiveType !== 'cycle') {
      migratedCount++;
    }
    changed = true;

    return {
      ...archive,
      name: (archive.name || cycleName).trim(),
      archiveType: 'cycle',
      cycleId,
      startDate,
      endDate,
      cycleSnapshot: closedCycle,
      weeksSnapshot,
      holidaysSnapshot: holidays,
      updatedAt: archive.updatedAt || nowIso,
    };
  });

  const nextCycles = orderedCycleIds
    .map((id) => cyclesById.get(id)!)
    .filter(Boolean);

  return {
    archives: changed ? nextArchives : sourceArchives,
    cycles: changed ? nextCycles : sourceCycles,
    migratedCount,
    changed,
  };
}
