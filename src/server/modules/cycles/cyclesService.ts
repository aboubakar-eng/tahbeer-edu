/**
 * @module src/server/modules/cycles/cyclesService
 * خدمة إدارة الدورات الأكاديمية المستقلة والإجازات (الجمعة والسبت + إجازات المجمع والحلقات) وإغلاق الدورة الآمن.
 */

import fs from 'fs';
import path from 'path';
import { Server as SocketIOServer } from 'socket.io';
import type {
  AcademicCycle,
  CycleDurationMethod,
  CycleDurationPreset,
  HolidayEntry,
  HolidayScope,
} from '../../../types';
import {
  buildCycleArchiveSnapshot,
  computeCycleEndDateFromPreset,
  createAcademicCycleRecord,
  generateCycleWeeks,
  inferWeeksCountFromRange,
  mapWeeksCountToPreset,
  normalizeIsoDateOnly,
  resolveCycleEndDate,
  validateCycleDateRange,
} from '../../../core/engines/calendar';
import {
  getDbDir,
  readJsonFileSafe,
  writeJsonAtomicForData,
} from '../../storage/fileStore';
import { archiveMonthAtomically } from '../archives/archivesService';
import { saveAcademicSettings } from '../tracking/trackingSettingsService';
import { ensureLegacyArchivesMigratedOnServer } from './cyclesMigrationService';

function sanitizeId(raw: unknown): string {
  return String(raw || '').trim().replace(/[^a-zA-Z0-9_-]/g, '');
}

export function resolveServerComplexId(user: any, requestedComplexId?: unknown): string {
  const userComplexId = sanitizeId(user?.complexId);
  if (userComplexId) return userComplexId;

  const dbDir = getDbDir();
  const complexFile = path.join(dbDir, 'complex_info.json');
  if (fs.existsSync(complexFile)) {
    try {
      const compData = JSON.parse(fs.readFileSync(complexFile, 'utf8'));
      const fileComplexId = sanitizeId(compData?.complexId);
      if (fileComplexId) return fileComplexId;
    } catch (e) {}
  }

  const reqClean = sanitizeId(requestedComplexId);
  return reqClean === 'default' ? '' : reqClean;
}

function getCyclesFile(): string {
  return path.join(getDbDir(), 'cycles.json');
}

function getHolidaysFile(): string {
  return path.join(getDbDir(), 'holidays.json');
}

function belongsToComplex(item: { complexId?: string }, effectiveComplexId: string): boolean {
  if (!effectiveComplexId) return true;
  if (!item.complexId || item.complexId === 'default') return true;
  return item.complexId === effectiveComplexId;
}

export function listCyclesAndHolidays(user: any, requestedComplexId?: string) {
  const cyclesFile = getCyclesFile();
  const holidaysFile = getHolidaysFile();
  const hadCyclesFileBeforeMigration = fs.existsSync(cyclesFile);
  const hadHolidaysFileBeforeMigration = fs.existsSync(holidaysFile);

  try {
    ensureLegacyArchivesMigratedOnServer();
  } catch {}
  const complexId = resolveServerComplexId(user, requestedComplexId);
  const rawCycles = readJsonFileSafe<AcademicCycle[]>(cyclesFile, []);
  const rawHolidays = readJsonFileSafe<HolidayEntry[]>(holidaysFile, []);

  const cycles = (Array.isArray(rawCycles) ? rawCycles : [])
    .filter((c) => c && !c.isDeleted && belongsToComplex(c, complexId))
    .sort((a, b) => (b.startDate || '').localeCompare(a.startDate || ''));

  const holidays = (Array.isArray(rawHolidays) ? rawHolidays : [])
    .filter((h) => h && !h.isDeleted && belongsToComplex(h, complexId))
    .sort((a, b) => (a.startDate || '').localeCompare(b.startDate || ''));

  const activeCycle = cycles.find((c) => c.status === 'active') || null;
  const activeCycleWeeks = activeCycle
    ? generateCycleWeeks(activeCycle.startDate, activeCycle.endDate, holidays)
    : [];

  return {
    success: true,
    complexId: complexId || null,
    cycles,
    activeCycle,
    activeCycleWeeks,
    holidays,
    serverCyclesInitialized: hadCyclesFileBeforeMigration,
    serverHolidaysInitialized: hadHolidaysFileBeforeMigration,
  };
}

export function createCycleOnServer(
  body: any,
  user: any,
  io: SocketIOServer,
): { status: number; body: any } {
  const complexId = resolveServerComplexId(user, body?.complexId);
  const name = typeof body?.name === 'string' ? body.name.trim() : '';
  const startDate = normalizeIsoDateOnly(String(body?.startDate || ''));
  const durationMethod =
    body?.durationMethod === 'custom_dates' || body?.durationMethod === 'start_and_weeks'
      ? (body.durationMethod as CycleDurationMethod)
      : undefined;
  const weeksCount =
    typeof body?.weeksCount === 'number' && body.weeksCount > 0
      ? Math.floor(body.weeksCount)
      : typeof body?.weeksCount === 'string' && Number(body.weeksCount) > 0
        ? Math.floor(Number(body.weeksCount))
        : undefined;
  const durationPreset = (body?.durationPreset ||
    (weeksCount ? mapWeeksCountToPreset(weeksCount) : '4_weeks')) as CycleDurationPreset;
  const rawEndDate = body?.endDate ? normalizeIsoDateOnly(String(body.endDate)) : '';
  const endDate = resolveCycleEndDate({
    startDate,
    durationMethod,
    weeksCount,
    durationPreset,
    endDate: rawEndDate || undefined,
  });

  if (!name || name.length > 120) {
    return { status: 400, body: { error: 'يرجى إدخال اسم صالح للدورة (حتى 120 حرفاً).' } };
  }
  const rangeCheck = validateCycleDateRange(startDate, endDate);
  if (!rangeCheck.valid) {
    return { status: 400, body: { error: rangeCheck.error } };
  }

  const cyclesFile = getCyclesFile();
  const existing = readJsonFileSafe<AcademicCycle[]>(cyclesFile, []);
  const activeForComplex = existing.find(
    (c) => c && !c.isDeleted && c.status === 'active' && belongsToComplex(c, complexId),
  );
  if (activeForComplex && body?.replaceActive !== true) {
    return {
      status: 409,
      body: {
        error: `توجد دورة نشطة حالياً (${activeForComplex.name}). يرجى إغلاقها بأمان أولاً قبل إنشاء دورة نشطة جديدة.`,
      },
    };
  }

  const newCycle = createAcademicCycleRecord({
    id: sanitizeId(body?.id) || undefined,
    name,
    startDate,
    endDate,
    durationMethod,
    weeksCount,
    durationPreset,
    complexId: complexId || undefined,
    trackingYear: typeof body?.trackingYear === 'number' ? body.trackingYear : undefined,
    trackingMonth: typeof body?.trackingMonth === 'number' ? body.trackingMonth : undefined,
  });

  const updated = [newCycle, ...existing];
  writeJsonAtomicForData(cyclesFile, updated);

  // مزامنة تاريخ البداية مع إعدادات التقويم للتوافق الخلفي
  try {
    saveAcademicSettings(
      {
        complexId: complexId || undefined,
        academicMonthStartDate: newCycle.startDate,
        activeTrackingMonth: newCycle.trackingMonth,
        activeTrackingYear: newCycle.trackingYear,
      },
      complexId,
      io,
    );
  } catch (e) {}

  const state = listCyclesAndHolidays(user, complexId);
  io.emit('cycles-update', state);
  return { status: 201, body: { success: true, cycle: newCycle, ...state } };
}

export function updateCycleOnServer(
  rawCycleId: string,
  body: any,
  user: any,
  io: SocketIOServer,
): { status: number; body: any } {
  const cycleId = sanitizeId(rawCycleId);
  const complexId = resolveServerComplexId(user, body?.complexId);
  const cyclesFile = getCyclesFile();
  const existing = readJsonFileSafe<AcademicCycle[]>(cyclesFile, []);
  const targetIdx = existing.findIndex(
    (c) => c && !c.isDeleted && c.id === cycleId && belongsToComplex(c, complexId),
  );

  if (targetIdx === -1) {
    return { status: 404, body: { error: 'الدورة المطلوبة غير موجودة.' } };
  }
  const target = existing[targetIdx];
  if (target.status === 'closed') {
    return { status: 403, body: { error: 'لا يمكن تعديل دورة مغلقة ومؤرشفة؛ السجل محمي للقراءة فقط.' } };
  }

  const nextName =
    typeof body?.name === 'string' && body.name.trim() ? body.name.trim().slice(0, 120) : target.name;
  const nextStart = body?.startDate ? normalizeIsoDateOnly(String(body.startDate)) : target.startDate;
  const nextMethod: CycleDurationMethod =
    body?.durationMethod === 'custom_dates' || body?.durationMethod === 'start_and_weeks'
      ? body.durationMethod
      : target.durationMethod || 'start_and_weeks';
  const nextWeeksCount =
    typeof body?.weeksCount === 'number' && body.weeksCount > 0
      ? Math.floor(body.weeksCount)
      : typeof body?.weeksCount === 'string' && Number(body.weeksCount) > 0
        ? Math.floor(Number(body.weeksCount))
        : body?.durationPreset && body.durationPreset !== 'custom'
          ? undefined
          : target.weeksCount;
  const nextPreset = (body?.durationPreset ||
    (nextWeeksCount ? mapWeeksCountToPreset(nextWeeksCount) : target.durationPreset)) as CycleDurationPreset;
  const explicitEnd = body?.endDate ? normalizeIsoDateOnly(String(body.endDate)) : '';
  const nextEnd =
    nextMethod === 'start_and_weeks' && !explicitEnd && (body?.weeksCount !== undefined || body?.startDate !== undefined || body?.durationMethod !== undefined)
      ? resolveCycleEndDate({
          startDate: nextStart,
          durationMethod: nextMethod,
          weeksCount: nextWeeksCount,
          durationPreset: nextPreset,
        })
      : explicitEnd
        ? explicitEnd
        : body?.durationPreset
          ? computeCycleEndDateFromPreset(nextStart, nextPreset)
          : body?.startDate && nextMethod === 'start_and_weeks' && target.weeksCount
            ? resolveCycleEndDate({
                startDate: nextStart,
                durationMethod: 'start_and_weeks',
                weeksCount: target.weeksCount,
              })
            : target.endDate;

  const rangeCheck = validateCycleDateRange(nextStart, nextEnd);
  if (!rangeCheck.valid) {
    return { status: 400, body: { error: rangeCheck.error } };
  }

  const finalWeeksCount =
    typeof nextWeeksCount === 'number' && nextWeeksCount > 0 && nextMethod === 'start_and_weeks'
      ? nextWeeksCount
      : inferWeeksCountFromRange(nextStart, nextEnd);

  const updatedCycle: AcademicCycle = {
    ...target,
    name: nextName,
    startDate: nextStart,
    endDate: nextEnd,
    durationMethod: nextMethod,
    weeksCount: finalWeeksCount,
    durationPreset: nextPreset,
    updatedAt: new Date().toISOString(),
  };
  const nextList = existing.map((c, idx) => (idx === targetIdx ? updatedCycle : c));
  writeJsonAtomicForData(cyclesFile, nextList);

  if (updatedCycle.status === 'active') {
    try {
      saveAcademicSettings(
        {
          complexId: complexId || undefined,
          academicMonthStartDate: updatedCycle.startDate,
        },
        complexId,
        io,
      );
    } catch (e) {}
  }

  const state = listCyclesAndHolidays(user, complexId);
  io.emit('cycles-update', state);
  return { status: 200, body: { success: true, cycle: updatedCycle, ...state } };
}

export function addHolidayOnServer(
  body: any,
  user: any,
  io: SocketIOServer,
): { status: number; body: any } {
  const complexId = resolveServerComplexId(user, body?.complexId);
  const name = typeof body?.name === 'string' ? body.name.trim() : '';
  const startDate = normalizeIsoDateOnly(String(body?.startDate || ''));
  const endDate = normalizeIsoDateOnly(String(body?.endDate || body?.startDate || ''));
  const scope: HolidayScope = body?.scope === 'circle' ? 'circle' : 'complex';
  const circleId = scope === 'circle' ? sanitizeId(body?.circleId) : undefined;
  const cycleId = body?.cycleId ? sanitizeId(body.cycleId) : undefined;

  if (!name || name.length > 100) {
    return { status: 400, body: { error: 'يرجى إدخال اسم صالح للإجازة.' } };
  }
  const rangeCheck = validateCycleDateRange(startDate, endDate);
  if (!rangeCheck.valid) {
    return { status: 400, body: { error: rangeCheck.error } };
  }
  if (scope === 'circle' && !circleId) {
    return { status: 400, body: { error: 'يجب تحديد الحلقة عند إضافة إجازة خاصة بحلقة.' } };
  }

  const nowIso = new Date().toISOString();
  const newHoliday: HolidayEntry = {
    id: `HOL-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).substring(2, 6).toUpperCase()}`,
    name,
    startDate,
    endDate,
    scope,
    ...(circleId ? { circleId } : {}),
    ...(cycleId ? { cycleId } : {}),
    ...(complexId ? { complexId } : {}),
    createdAt: nowIso,
    updatedAt: nowIso,
    isDeleted: false,
  };

  const holidaysFile = getHolidaysFile();
  const existing = readJsonFileSafe<HolidayEntry[]>(holidaysFile, []);
  const updated = [newHoliday, ...existing];
  writeJsonAtomicForData(holidaysFile, updated);

  const state = listCyclesAndHolidays(user, complexId);
  io.emit('holidays-update', state);
  return { status: 201, body: { success: true, holiday: newHoliday, ...state } };
}

export function deleteHolidayOnServer(
  rawHolidayId: string,
  user: any,
  io: SocketIOServer,
): { status: number; body: any } {
  const holidayId = sanitizeId(rawHolidayId);
  const complexId = resolveServerComplexId(user);
  const holidaysFile = getHolidaysFile();
  const existing = readJsonFileSafe<HolidayEntry[]>(holidaysFile, []);
  const found = existing.find(
    (h) => h && !h.isDeleted && h.id === holidayId && belongsToComplex(h, complexId),
  );
  if (!found) {
    return { status: 404, body: { error: 'الإجازة المطلوبة غير موجودة.' } };
  }

  const nowIso = new Date().toISOString();
  const updated = existing.map((h) =>
    h && h.id === holidayId ? { ...h, isDeleted: true, updatedAt: nowIso } : h,
  );
  writeJsonAtomicForData(holidaysFile, updated);

  const state = listCyclesAndHolidays(user, complexId);
  io.emit('holidays-update', state);
  return { status: 200, body: { success: true, ...state } };
}

/**
 * يغلق الدورة بأمان مع إنشاء نسخة أمان وقائية وأرشفة اللقطة التاريخية الكاملة دون مسح البيانات الأصلية.
 */
export function closeCycleAtomicallyOnServer(
  rawCycleId: string,
  body: any,
  user: any,
  io: SocketIOServer,
): { status: number; body: any } {
  const cycleId = sanitizeId(rawCycleId);
  const complexId = resolveServerComplexId(user, body?.complexId);
  const dbDir = getDbDir();
  const cyclesFile = getCyclesFile();
  const cycles = readJsonFileSafe<AcademicCycle[]>(cyclesFile, []);
  const targetIdx = cycles.findIndex(
    (c) => c && !c.isDeleted && c.id === cycleId && belongsToComplex(c, complexId),
  );

  if (targetIdx === -1) {
    return { status: 404, body: { error: 'الدورة المطلوبة غير موجودة.' } };
  }

  const targetCycle = cycles[targetIdx];
  if (targetCycle.status === 'closed') {
    return { status: 409, body: { error: 'تم إغلاق وأرشفة هذه الدورة مسبقاً.' } };
  }

  const serverStudents = readJsonFileSafe<any[]>(path.join(dbDir, 'students.json'), []).filter(
    (s) => s && !s.isDeleted,
  );
  const serverAttendance = readJsonFileSafe<any[]>(path.join(dbDir, 'attendance.json'), []).filter(
    (r) => r && !r.isDeleted,
  );
  const serverTeacherAtt = readJsonFileSafe<any[]>(
    path.join(dbDir, 'teacher_attendance.json'),
    [],
  ).filter((r) => r && !r.isDeleted);
  const serverCircles = readJsonFileSafe<any[]>(path.join(dbDir, 'circles.json'), []).filter(
    (c) => c && !c.isDeleted,
  );
  const serverTeachers = readJsonFileSafe<any[]>(path.join(dbDir, 'teachers.json'), []).filter(
    (t) => t && !t.isDeleted,
  );
  const rawHolidays = readJsonFileSafe<HolidayEntry[]>(getHolidaysFile(), []).filter(
    (h) => h && !h.isDeleted && belongsToComplex(h, complexId),
  );
  const circleSettings = readJsonFileSafe<any>(
    path.join(dbDir, 'circle_tracking_settings.json'),
    null,
  );

  const studentsSource =
    Array.isArray(body?.studentsSnapshot) && body.studentsSnapshot.length > 0
      ? body.studentsSnapshot
      : serverStudents;
  const attendanceSource =
    Array.isArray(body?.attendanceSnapshot) && body.attendanceSnapshot.length > 0
      ? body.attendanceSnapshot
      : serverAttendance;
  const circlesSource =
    Array.isArray(body?.circlesSnapshot) && body.circlesSnapshot.length > 0
      ? body.circlesSnapshot
      : serverCircles;
  const teachersSource =
    Array.isArray(body?.teachersSnapshot) && body.teachersSnapshot.length > 0
      ? body.teachersSnapshot
      : serverTeachers;

  const { archive, closedCycle } = buildCycleArchiveSnapshot({
    archiveName: typeof body?.archiveName === 'string' && body.archiveName.trim() ? body.archiveName.trim() : targetCycle.name,
    cycle: targetCycle,
    holidays: rawHolidays,
    students: studentsSource,
    attendanceRecords: attendanceSource,
    teacherAttendanceRecords: serverTeacherAtt,
    circles: circlesSource,
    teachers: teachersSource,
    circleSettingsSnapshot: circleSettings
      ? {
          global: circleSettings.settings,
          circleGeneralSettings: circleSettings.circleGeneralSettings,
          circleTracks: circleSettings.circleTracks,
        }
      : body?.circleSettingsSnapshot,
    overallPerformanceSnapshot:
      typeof body?.overallPerformanceSnapshot === 'number'
        ? body.overallPerformanceSnapshot
        : undefined,
  });

  // حفظ الأرشيف ذرياً مع إنشاء نسخة أمان تلقائية SNAP-PREARCHIVE-* قبل الحفظ، ودون مسح البيانات الأصلية
  const archiveResult = archiveMonthAtomically(archive, io);

  let nextCycles = cycles.map((c, idx) => (idx === targetIdx ? closedCycle : c));
  let createdNextCycle: AcademicCycle | null = null;

  if (body?.nextCycle && body.nextCycle.name && body.nextCycle.startDate) {
    const nextStart = normalizeIsoDateOnly(String(body.nextCycle.startDate));
    const nextMethod =
      body.nextCycle.durationMethod === 'custom_dates' || body.nextCycle.durationMethod === 'start_and_weeks'
        ? (body.nextCycle.durationMethod as CycleDurationMethod)
        : undefined;
    const nextWeeksCount =
      typeof body.nextCycle.weeksCount === 'number' && body.nextCycle.weeksCount > 0
        ? Math.floor(body.nextCycle.weeksCount)
        : undefined;
    const nextPreset = (body.nextCycle.durationPreset ||
      (nextWeeksCount ? mapWeeksCountToPreset(nextWeeksCount) : '4_weeks')) as CycleDurationPreset;
    const rawNextEnd = body.nextCycle.endDate ? normalizeIsoDateOnly(String(body.nextCycle.endDate)) : '';
    const nextEnd = resolveCycleEndDate({
      startDate: nextStart,
      durationMethod: nextMethod,
      weeksCount: nextWeeksCount,
      durationPreset: nextPreset,
      endDate: rawNextEnd || undefined,
    });
    const nextCheck = validateCycleDateRange(nextStart, nextEnd);
    if (nextCheck.valid) {
      createdNextCycle = createAcademicCycleRecord({
        name: String(body.nextCycle.name),
        startDate: nextStart,
        endDate: nextEnd,
        durationMethod: nextMethod,
        weeksCount: nextWeeksCount,
        durationPreset: nextPreset,
        complexId: complexId || undefined,
      });
      nextCycles = [createdNextCycle, ...nextCycles];
      try {
        saveAcademicSettings(
          {
            complexId: complexId || undefined,
            academicMonthStartDate: createdNextCycle.startDate,
          },
          complexId,
          io,
        );
      } catch (e) {}
    }
  }

  writeJsonAtomicForData(cyclesFile, nextCycles);

  const state = listCyclesAndHolidays(user, complexId);
  io.emit('cycles-update', state);

  return {
    status: 200,
    body: {
      success: true,
      closedCycle,
      nextCycle: createdNextCycle,
      archive: archiveResult.archive,
      safetySnapshotId: archiveResult.safetySnapshotId,
      ...state,
    },
  };
}
