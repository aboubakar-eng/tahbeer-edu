/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * @module src/core/engines/calendar/cycleArchiveBuilder
 * محرك بناء اللقطة التاريخية الكاملة عند إغلاق الدورة واستخراج عرض القراءة فقط دون تعديل البيانات الأصلية.
 */

import type {
  AcademicCycle,
  AttendanceRecord,
  Circle,
  CircleTrackingSettings,
  CycleWeek,
  HolidayEntry,
  MonthArchive,
  Student,
  Teacher,
  TeacherAttendanceRecord,
  TrackDefinition,
} from '../../../types';
import { generateCycleWeeks } from './cyclesEngine';

export interface BuildCycleArchiveParams {
  archiveId?: string;
  archiveName?: string;
  cycle: AcademicCycle;
  holidays: HolidayEntry[];
  students: Student[];
  attendanceRecords: AttendanceRecord[];
  teacherAttendanceRecords?: TeacherAttendanceRecord[];
  circles: Circle[];
  teachers: Teacher[];
  circleSettingsSnapshot?: {
    global?: CircleTrackingSettings;
    circleGeneralSettings?: Record<string, any>;
    circleTracks?: Record<string, TrackDefinition[]>;
  };
  overallPerformanceSnapshot?: number;
  now?: Date;
}

function deepCloneSafe<T>(val: T): T {
  return JSON.parse(JSON.stringify(val));
}

function stripLargeStudentPhotos(students: Student[]): Student[] {
  return deepCloneSafe(students).map((s: any) => {
    if (s && typeof s.photoUrl === 'string' && s.photoUrl.length > 500) {
      const { photoUrl: _ignored, ...rest } = s;
      return rest;
    }
    return s;
  });
}

function filterAttendanceForCycle(
  records: AttendanceRecord[],
  cycle: AcademicCycle,
): AttendanceRecord[] {
  const filtered = records.filter((r) => {
    if (!r || (r as any).isDeleted) return false;
    if (r.cycleId) return r.cycleId === cycle.id;
    const d = String(r.date || '').split('T')[0].trim();
    return Boolean(d && d >= cycle.startDate && d <= cycle.endDate);
  });
  return deepCloneSafe(filtered);
}

function filterTeacherAttendanceForCycle(
  records: TeacherAttendanceRecord[],
  cycle: AcademicCycle,
): TeacherAttendanceRecord[] {
  const filtered = records.filter((r) => {
    if (!r || (r as any).isDeleted) return false;
    const d = String(r.date || '').split('T')[0].trim();
    return Boolean(d && d >= cycle.startDate && d <= cycle.endDate);
  });
  return deepCloneSafe(filtered);
}

/**
 * يبني أرشيف دورة تاريخي كامل غير قابل للتعديل دون مسح السجلات الأصلية.
 */
export function buildCycleArchiveSnapshot(params: BuildCycleArchiveParams): {
  archive: MonthArchive;
  closedCycle: AcademicCycle;
} {
  const now = params.now || new Date();
  const nowIso = now.toISOString();
  const tsCode = now.getTime().toString(36).toUpperCase();
  const rnd = Math.random().toString(36).substring(2, 8).toUpperCase();
  const archiveId = params.archiveId || `ARC-CYC-${tsCode}-${rnd}`;

  const mergedHolidays = deepCloneSafe(
    params.holidays.filter((h) => !h.isDeleted && (!h.cycleId || h.cycleId === params.cycle.id)),
  );

  const weeksSnapshot: CycleWeek[] = generateCycleWeeks(
    params.cycle.startDate,
    params.cycle.endDate,
    mergedHolidays,
  );

  const closedCycle: AcademicCycle = {
    ...deepCloneSafe(params.cycle),
    status: 'closed',
    closedAt: nowIso,
    archiveId,
    holidays: mergedHolidays,
    updatedAt: nowIso,
  };

  // تصفية السجلات اليومية الخاصة بالدورة أو نطاقها الزمني داخل نسخة اللقطة مع حفظ سجل الطالب الكامل
  const studentsSnapshot = stripLargeStudentPhotos(params.students).map((s) => ({
    ...s,
    dailyProgressRecords: Array.isArray(s.dailyProgressRecords)
      ? s.dailyProgressRecords.filter((rec) => {
          if (!rec) return false;
          if (rec.cycleId) return rec.cycleId === params.cycle.id;
          const d = String(rec.date || '').split('T')[0].trim();
          return Boolean(d && d >= params.cycle.startDate && d <= params.cycle.endDate);
        })
      : [],
  }));

  const attendanceSnapshot = filterAttendanceForCycle(params.attendanceRecords, params.cycle);
  const teacherAttendanceSnapshot = filterTeacherAttendanceForCycle(
    params.teacherAttendanceRecords || [],
    params.cycle,
  );

  const archive: MonthArchive = {
    id: archiveId,
    name: (params.archiveName || params.cycle.name).trim(),
    timestamp: nowIso,
    archiveType: 'cycle',
    cycleId: params.cycle.id,
    startDate: params.cycle.startDate,
    endDate: params.cycle.endDate,
    trackingYear: params.cycle.trackingYear,
    trackingMonth: params.cycle.trackingMonth,
    overallPerformanceSnapshot: params.overallPerformanceSnapshot,
    studentsSnapshot,
    attendanceSnapshot,
    teacherAttendanceSnapshot,
    circlesSnapshot: deepCloneSafe(params.circles),
    teachersSnapshot: deepCloneSafe(params.teachers),
    cycleSnapshot: closedCycle,
    weeksSnapshot,
    holidaysSnapshot: mergedHolidays,
    circleSettingsSnapshot: params.circleSettingsSnapshot
      ? deepCloneSafe(params.circleSettingsSnapshot)
      : undefined,
    isDeleted: false,
    updatedAt: nowIso,
  };

  return { archive, closedCycle };
}

export interface ArchiveReadOnlyProjection {
  archive: MonthArchive;
  isLegacyArchive: boolean;
  cycle: AcademicCycle | null;
  weeks: CycleWeek[];
  holidays: HolidayEntry[];
  students: Student[];
  attendanceRecords: AttendanceRecord[];
  teacherAttendanceRecords: TeacherAttendanceRecord[];
  circles: Circle[];
  teachers: Teacher[];
}

/**
 * يستخرج بيانات العرض القابلة للقراءة فقط من أرشيف دورة أو أرشيف شهري قديم
 * مع الحفاظ التام على الأرشيفات القديمة دون تخمين أو إعادة حساب.
 */
export function resolveArchiveViewProjection(
  archive: MonthArchive,
  fallbackCircles: Circle[] = [],
  fallbackTeachers: Teacher[] = [],
): ArchiveReadOnlyProjection {
  const isLegacy = archive.archiveType !== 'cycle';

  const students = Array.isArray(archive.studentsSnapshot) ? archive.studentsSnapshot : [];
  const attendanceRecords = Array.isArray(archive.attendanceSnapshot)
    ? archive.attendanceSnapshot
    : [];
  const teacherAttendanceRecords = Array.isArray(archive.teacherAttendanceSnapshot)
    ? archive.teacherAttendanceSnapshot
    : [];
  const circles =
    Array.isArray(archive.circlesSnapshot) && archive.circlesSnapshot.length > 0
      ? archive.circlesSnapshot
      : fallbackCircles;
  const teachers =
    Array.isArray(archive.teachersSnapshot) && archive.teachersSnapshot.length > 0
      ? archive.teachersSnapshot
      : fallbackTeachers;
  const holidays = Array.isArray(archive.holidaysSnapshot) ? archive.holidaysSnapshot : [];

  const cycle = archive.cycleSnapshot || null;
  const weeks =
    Array.isArray(archive.weeksSnapshot) && archive.weeksSnapshot.length > 0
      ? archive.weeksSnapshot
      : cycle
        ? generateCycleWeeks(cycle.startDate, cycle.endDate, holidays)
        : [];

  return {
    archive,
    isLegacyArchive: isLegacy,
    cycle,
    weeks,
    holidays,
    students,
    attendanceRecords,
    teacherAttendanceRecords,
    circles,
    teachers,
  };
}
