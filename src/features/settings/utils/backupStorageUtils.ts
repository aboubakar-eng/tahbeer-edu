/**
 * @module src/features/settings/utils/backupStorageUtils
 * دوال مساعدة نقية للتعامل مع التخزين المحلي والنسخ الاحتياطي وتجميع الأرشيف وإعدادات العميل.
 */

import { ACADEMIC_MONTHS, getHijriParts } from "../../../core/engines/calendar";
import { ActiveDatabaseStats } from "../types";

export function safeSetLocalStorage(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
  } catch (err: any) {
    if (err?.name === "QuotaExceededError" || err?.code === 22) {
      try {
        localStorage.removeItem("sms_data_snapshots");
        localStorage.setItem(key, value);
      } catch {
        console.warn(`[LocalStorage Shield] Bypassed local caching of ${key} (persisted on server).`);
      }
    }
  }
}

export function readLocalCollection(col: string, legacyKey?: string): any[] {
  try {
    const colCacheRaw = localStorage.getItem(`sms_cache_col_${col}`);
    if (colCacheRaw) {
      const parsed = JSON.parse(colCacheRaw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed.filter((item: any) => item && item.isDeleted !== true);
      }
    }
    const sharedRaw = localStorage.getItem(`sms_cache_data_${col}`);
    if (sharedRaw) {
      const parsed = JSON.parse(sharedRaw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed.filter((item: any) => item && item.isDeleted !== true);
      }
    }
    if (legacyKey) {
      const legacyRaw = localStorage.getItem(legacyKey);
      if (legacyRaw) {
        const parsed = JSON.parse(legacyRaw);
        if (Array.isArray(parsed)) {
          return parsed.filter((item: any) => item && item.isDeleted !== true);
        }
      }
    }
  } catch {
    // ignore storage read errors
  }
  return [];
}

export function clearPendingSyncForCollections(targetCols?: string[]): void {
  try {
    const raw = localStorage.getItem("sms_pending_sync_queue");
    if (!raw) return;
    if (!targetCols || targetCols.length === 0) {
      localStorage.removeItem("sms_pending_sync_queue");
      return;
    }
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      const set = new Set(targetCols);
      const filtered = parsed.filter((q: any) => q && !set.has(q.collection));
      localStorage.setItem("sms_pending_sync_queue", JSON.stringify(filtered));
    }
  } catch {
    // ignore
  }
}

export function extractOrSynthesizeArchivesFromPayload(
  payload: any,
  wrapperTimestamp?: string
): any[] {
  if (!payload || typeof payload !== "object") return [];
  const nowIso = new Date().toISOString();
  const rawArchives: any[] = [
    ...(Array.isArray(payload.archives) ? payload.archives : []),
    ...(Array.isArray(payload.sms_archives_data) ? payload.sms_archives_data : []),
    ...(Array.isArray(payload.sms_cache_col_archives) ? payload.sms_cache_col_archives : []),
    ...(Array.isArray(payload.sms_cache_data_archives) ? payload.sms_cache_data_archives : []),
  ]
    .map((a: any) => (a ? { ...a, isDeleted: false } : null))
    .filter(Boolean);

  const incStudents: any[] = (
    Array.isArray(payload.students)
      ? payload.students
      : Array.isArray(payload.sms_students_data)
        ? payload.sms_students_data
        : []
  ).filter((s: any) => s && !s.isDeleted);

  const incAttendance: any[] = (
    Array.isArray(payload.attendance)
      ? payload.attendance
      : Array.isArray(payload.studentAttendance)
        ? payload.studentAttendance
        : Array.isArray(payload.sms_attendance_data)
          ? payload.sms_attendance_data
          : []
  )
    .filter((r: any) => r && r.date && r.studentId && !r.isDeleted)
    .map((r: any) => ({ ...r, date: String(r.date).split("T")[0], isDeleted: false }));

  const acadRaw = Array.isArray(payload.academic_settings)
    ? payload.academic_settings[0]
    : payload.academic_settings;
  const clientSet = payload.clientSettings || {};

  let backupMonth: number | undefined =
    acadRaw?.activeTrackingMonth !== undefined
      ? Number(acadRaw.activeTrackingMonth)
      : clientSet.sms_active_tracking_month !== undefined
        ? Number(clientSet.sms_active_tracking_month)
        : undefined;
  let backupYear: number | undefined =
    acadRaw?.activeTrackingYear !== undefined
      ? Number(acadRaw.activeTrackingYear)
      : clientSet.sms_active_tracking_year !== undefined
        ? Number(clientSet.sms_active_tracking_year)
        : undefined;
  const backupStartDate: string | undefined =
    acadRaw?.academicMonthStartDate ||
    clientSet.sms_academic_month_start_date ||
    undefined;

  if (
    backupMonth === undefined ||
    backupYear === undefined ||
    isNaN(backupMonth) ||
    isNaN(backupYear)
  ) {
    const refDate =
      backupStartDate || wrapperTimestamp || payload.timestamp || incAttendance[0]?.date || nowIso;
    const hp = getHijriParts(refDate);
    if (backupMonth === undefined || isNaN(backupMonth)) backupMonth = hp.month;
    if (backupYear === undefined || isNaN(backupYear)) backupYear = hp.year;
  }

  const hasStudentTracking = incStudents.some(
    (s: any) =>
      (s.trackingData && Object.keys(s.trackingData).length > 0) ||
      (Array.isArray(s.dailyProgressRecords) && s.dailyProgressRecords.length > 0)
  );

  if ((hasStudentTracking || incAttendance.length > 0) && incStudents.length > 0) {
    const alreadyHasMonthArchive = rawArchives.some((a: any) => {
      const ay = a.trackingYear ?? getHijriParts(a.timestamp || nowIso).year;
      const am = a.trackingMonth ?? getHijriParts(a.timestamp || nowIso).month;
      return Number(ay) === Number(backupYear) && Number(am) === Number(backupMonth);
    });

    if (!alreadyHasMonthArchive) {
      const sortedDates = incAttendance
        .map((a: any) => a.date)
        .filter(Boolean)
        .sort();
      rawArchives.push({
        id: `ARC-${backupYear}-${backupMonth}`,
        name: `شهر ${ACADEMIC_MONTHS[backupMonth] || ""} ${backupYear} هـ`,
        timestamp: wrapperTimestamp || payload.timestamp || nowIso,
        startDate: backupStartDate || sortedDates[0] || undefined,
        trackingMonth: backupMonth,
        trackingYear: backupYear,
        studentsSnapshot: incStudents,
        attendanceSnapshot: incAttendance,
        isDeleted: false,
        updatedAt: nowIso,
      });
    }
  }

  const dedupMap = new Map<string, any>();
  rawArchives.forEach((a: any) => {
    if (a && a.id) dedupMap.set(String(a.id), { ...a, isDeleted: false });
  });
  return Array.from(dedupMap.values());
}

export function getActiveDatabaseStats(students?: any[], circles?: any[]): ActiveDatabaseStats {
  try {
    const liveStudents = students?.length
      ? students
      : readLocalCollection("students", "sms_students_data");
    const liveCircles = circles?.length
      ? circles
      : readLocalCollection("circles", "sms_circles_data");
    const liveTeachers = readLocalCollection("teachers", "sms_teachers_data");
    const sAttendance = readLocalCollection("attendance", "sms_attendance_data");
    const tAttendance = readLocalCollection("teacher_attendance", "sms_teacher_attendance_data");
    const archives = readLocalCollection("archives", "sms_archives_data");

    return {
      students: liveStudents.length,
      teachers: liveTeachers.length,
      circles: liveCircles.length,
      studentAttendance: sAttendance.length,
      teacherAttendance: tAttendance.length,
      archives: archives.length,
    };
  } catch {
    return {
      students: 0,
      teachers: 0,
      circles: 0,
      studentAttendance: 0,
      teacherAttendance: 0,
      archives: 0,
    };
  }
}

export function gatherClientLocalStorageSettings(): Record<string, any> {
  const clientSettings: Record<string, any> = {};
  const excludedPrefixes = [
    "sms_cache_data_",
    "sms_cache_ts_",
    "sms_data_snapshots",
    "sms_students_data",
    "sms_teachers_data",
    "sms_circles_data",
    "sms_attendance_data",
    "sms_teacher_attendance_data",
    "sms_archives_data",
    "sms_expenses_data",
    "sms_challenges_data",
    "sms_auth_token",
  ];
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (key && key.startsWith("sms_") && !excludedPrefixes.some((p) => key.startsWith(p))) {
      try {
        clientSettings[key] = JSON.parse(localStorage.getItem(key) || "null");
      } catch {
        clientSettings[key] = localStorage.getItem(key);
      }
    }
  }
  return clientSettings;
}
