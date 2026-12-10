/**
 * @module src/server/modules/backup/restoreService
 * خدمة الاستعادة الشاملة أو الجزئية حسب الفترات واستعادة الأرشيف والمسح الآمن (Database Restore & System Wipe Service).
 */

import fs from 'fs';
import path from 'path';
import { Server as SocketIOServer } from 'socket.io';
import { userAccounts, saveUserAccounts } from '../../auth';
import {
  CORE_SYSTEM_COLLECTIONS,
  getDbDir,
  getBackupsDir,
  getArchivesSafetyBackupFile,
  readJsonFileSafe,
  writeJsonFileAtomic
} from '../../storage/fileStore';
import { readAndSelfHealArchives } from '../archives/archivesService';
import { gatherFullServerBackupData, saveAutoPreRestoreSnapshot } from './backupService';

const HIJRI_MONTHS_AR = [
  'محرم',
  'صفر',
  'ربيع الأول',
  'ربيع الآخر',
  'جمادى الأولى',
  'جمادى الآخرة',
  'رجب',
  'شعبان',
  'رمضان',
  'شوال',
  'ذو القعدة',
  'ذو الحجة'
];

function getHijriPartsServer(dateInput?: string) {
  try {
    const d = dateInput ? new Date(dateInput.includes('T') ? dateInput : `${dateInput}T12:00:00`) : new Date();
    const validD = isNaN(d.getTime()) ? new Date() : d;
    const fmt = new Intl.DateTimeFormat('en-TN-u-ca-islamic-umalqura', {
      day: 'numeric',
      month: 'numeric',
      year: 'numeric'
    });
    const parts = fmt.formatToParts(validD);
    const m = parseInt(parts.find((p) => p.type === 'month')?.value || '1', 10) - 1;
    const y = parseInt((parts.find((p) => p.type === 'year')?.value || '1447').replace(/[^0-9]/g, ''), 10);
    return { month: Math.max(0, Math.min(11, m)), year: y || 1447 };
  } catch (e) {
    return { month: 0, year: 1447 };
  }
}

/**
 * ينفذ استعادة شاملة أو استعادة جزئية مدمجة حسب الفترات (`targetPeriods`) أو استعادة الأرشيف فقط (`restoreArchivesOnly`).
 */
export function executeServerDatabaseRestore(payload: any, io: SocketIOServer) {
  const dbDir = getDbDir();
  const archivesSafetyBackupFile = getArchivesSafetyBackupFile();

  const incomingData =
    payload && typeof payload.data === 'object' && payload.data !== null && !Array.isArray(payload.data)
      ? payload.data
      : payload;
  if (!incomingData || typeof incomingData !== 'object') {
    throw new Error('صيغة البيانات المرفوعة غير صالحة');
  }

  const rawTargetPeriods =
    payload.targetPeriods ??
    payload.exportedPeriods ??
    incomingData.exportedPeriods ??
    payload.exportedPeriod ??
    incomingData.exportedPeriod ??
    'all';

  let targetPeriodsList: string[] = [];
  if (Array.isArray(rawTargetPeriods)) {
    targetPeriodsList = rawTargetPeriods
      .map((p) => String(p).trim())
      .filter((p) => p && p !== 'all' && p !== 'multiple');
  } else if (typeof rawTargetPeriods === 'string') {
    const trimmed = rawTargetPeriods.trim();
    if (trimmed && trimmed !== 'all' && trimmed !== 'multiple') {
      targetPeriodsList = trimmed
        .split(',')
        .map((p) => p.trim())
        .filter(Boolean);
    }
  }

  const isPartialPeriodRestore = targetPeriodsList.length > 0;
  const targetPeriodSet = new Set(targetPeriodsList);

  saveAutoPreRestoreSnapshot();

  if (!incomingData.attendance && incomingData.studentAttendance) {
    incomingData.attendance = incomingData.studentAttendance;
  }
  if (!incomingData.teacher_attendance && incomingData.teacherAttendance) {
    incomingData.teacher_attendance = incomingData.teacherAttendance;
  }
  if (!incomingData.parent_reports && incomingData.parentLinks) {
    incomingData.parent_reports = incomingData.parentLinks;
  }
  if (!incomingData.students && Array.isArray(incomingData.sms_students_data)) {
    incomingData.students = incomingData.sms_students_data;
  }
  if (!incomingData.teachers && Array.isArray(incomingData.sms_teachers_data)) {
    incomingData.teachers = incomingData.sms_teachers_data;
  }
  if (!incomingData.circles && Array.isArray(incomingData.sms_circles_data)) {
    incomingData.circles = incomingData.sms_circles_data;
  }

  const nowStr = new Date().toISOString();
  const stampArray = (arr: any[]) => {
    if (!Array.isArray(arr)) return [];
    return arr.map((item) => ({
      ...item,
      updatedAt: nowStr,
      syncStatus: 'pending'
    }));
  };

  const stats: Record<string, number> = {};
  const mergedResult: Record<string, any> = {};
  const restoreArchivesOnly = Boolean(payload.restoreArchivesOnly);

  if (restoreArchivesOnly) {
    const existingArchives: any[] = readJsonFileSafe(path.join(dbDir, 'archives.json'), []);
    const existingStudents: any[] = readJsonFileSafe(path.join(dbDir, 'students.json'), []);
    const existingAttendance: any[] = readJsonFileSafe(path.join(dbDir, 'attendance.json'), []);

    const rawIncArchives: any[] = [
      ...(Array.isArray(incomingData.archives) ? incomingData.archives : []),
      ...(Array.isArray(incomingData.sms_archives_data) ? incomingData.sms_archives_data : []),
      ...(Array.isArray(incomingData.sms_cache_col_archives) ? incomingData.sms_cache_col_archives : []),
      ...(Array.isArray(incomingData.sms_cache_data_archives) ? incomingData.sms_cache_data_archives : [])
    ];

    const incStudents: any[] = Array.isArray(incomingData.students)
      ? incomingData.students.filter((s: any) => s && !s.isDeleted)
      : [];
    const incAttendance: any[] = Array.isArray(incomingData.attendance)
      ? incomingData.attendance.filter((a: any) => a && a.date && a.studentId && !a.isDeleted)
      : [];

    const acadRaw = Array.isArray(incomingData.academic_settings)
      ? incomingData.academic_settings[0]
      : incomingData.academic_settings;
    const clientSet = incomingData.clientSettings || {};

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
      acadRaw?.academicMonthStartDate || clientSet.sms_academic_month_start_date || undefined;

    if (backupMonth === undefined || backupYear === undefined || isNaN(backupMonth) || isNaN(backupYear)) {
      const refDate = backupStartDate || payload.timestamp || incomingData.timestamp || incAttendance[0]?.date;
      const hp = getHijriPartsServer(refDate);
      if (backupMonth === undefined || isNaN(backupMonth)) backupMonth = hp.month;
      if (backupYear === undefined || isNaN(backupYear)) backupYear = hp.year;
    }

    const hasStudentTrackingInBackup = incStudents.some(
      (s: any) =>
        (s.trackingData && Object.keys(s.trackingData).length > 0) ||
        (Array.isArray(s.dailyProgressRecords) && s.dailyProgressRecords.length > 0)
    );

    if ((hasStudentTrackingInBackup || incAttendance.length > 0) && incStudents.length > 0) {
      const alreadyInIncArchives = rawIncArchives.some((a: any) => {
        if (!a) return false;
        const ay = a.trackingYear ?? getHijriPartsServer(a.timestamp).year;
        const am = a.trackingMonth ?? getHijriPartsServer(a.timestamp).month;
        return Number(ay) === Number(backupYear) && Number(am) === Number(backupMonth);
      });

      if (!alreadyInIncArchives) {
        const sortedDates = incAttendance
          .map((a: any) => String(a.date).split('T')[0])
          .filter(Boolean)
          .sort();
        rawIncArchives.push({
          id: `ARC-${backupYear}-${backupMonth}`,
          name: `شهر ${HIJRI_MONTHS_AR[backupMonth] || ''} ${backupYear} هـ`,
          timestamp: payload.timestamp || incomingData.timestamp || nowStr,
          startDate: backupStartDate || sortedDates[0] || undefined,
          trackingMonth: backupMonth,
          trackingYear: backupYear,
          studentsSnapshot: incStudents,
          attendanceSnapshot: incAttendance,
          isDeleted: false,
          updatedAt: nowStr,
          syncStatus: 'pending'
        });
      }
    }

    const archiveMap = new Map<string, any>();
    existingArchives.forEach((arch) => {
      if (arch && arch.id && !arch.isDeleted) {
        archiveMap.set(String(arch.id), { ...arch, isDeleted: false });
      }
    });

    rawIncArchives.forEach((incArch) => {
      if (!incArch || !incArch.id) return;
      const cleanId = String(incArch.id);
      const existingArch = archiveMap.get(cleanId);

      if (existingArch) {
        const stuMap = new Map<string, any>();
        (existingArch.studentsSnapshot || []).forEach((s: any) => {
          if (s && s.id) stuMap.set(String(s.id), s);
        });
        (incArch.studentsSnapshot || []).forEach((s: any) => {
          if (s && s.id) stuMap.set(String(s.id), s);
        });

        const attMap = new Map<string, any>();
        (existingArch.attendanceSnapshot || []).forEach((r: any) => {
          if (r && r.date && r.studentId) {
            const d = String(r.date).split('T')[0];
            attMap.set(`${d}_${r.studentId}`, { ...r, date: d, isDeleted: false });
          }
        });
        (incArch.attendanceSnapshot || []).forEach((r: any) => {
          if (r && r.date && r.studentId) {
            const d = String(r.date).split('T')[0];
            attMap.set(`${d}_${r.studentId}`, { ...r, date: d, isDeleted: false });
          }
        });

        archiveMap.set(cleanId, {
          ...existingArch,
          ...incArch,
          isDeleted: false,
          studentsSnapshot: Array.from(stuMap.values()),
          attendanceSnapshot: Array.from(attMap.values()),
          updatedAt: nowStr,
          syncStatus: 'pending'
        });
      } else {
        archiveMap.set(cleanId, {
          ...incArch,
          isDeleted: false,
          studentsSnapshot: Array.isArray(incArch.studentsSnapshot) ? incArch.studentsSnapshot : incStudents,
          attendanceSnapshot: (Array.isArray(incArch.attendanceSnapshot) ? incArch.attendanceSnapshot : []).map(
            (r: any) => ({
              ...r,
              date: r?.date ? String(r.date).split('T')[0] : r?.date,
              isDeleted: false
            })
          ),
          updatedAt: nowStr,
          syncStatus: 'pending'
        });
      }
    });

    const finalArchives = Array.from(archiveMap.values());

    const currentStudentById = new Map<string, any>();
    const currentStudentByName = new Map<string, any>();
    existingStudents.forEach((s: any) => {
      if (s && s.id && !s.isDeleted) {
        currentStudentById.set(String(s.id), s);
        if (s.fullName) currentStudentByName.set(String(s.fullName).trim(), s);
      }
    });

    const attendanceMap = new Map<string, any>();
    existingAttendance.forEach((r: any) => {
      if (r && r.date && r.studentId) {
        const d = String(r.date).split('T')[0];
        attendanceMap.set(`${d}_${r.studentId}`, r);
      }
    });

    const addHistoricalAttendanceRecord = (r: any, snapshotStudents?: any[]) => {
      if (!r || !r.date || !r.studentId || r.isDeleted) return;
      const cleanDate = String(r.date).split('T')[0];
      let targetStudentId = String(r.studentId);

      if (!currentStudentById.has(targetStudentId) && Array.isArray(snapshotStudents)) {
        const snapStu = snapshotStudents.find((s: any) => s && String(s.id) === targetStudentId);
        if (snapStu?.fullName) {
          const matchedCurr = currentStudentByName.get(String(snapStu.fullName).trim());
          if (matchedCurr) targetStudentId = String(matchedCurr.id);
        }
      }

      const key = `${cleanDate}_${targetStudentId}`;
      if (!attendanceMap.has(key)) {
        attendanceMap.set(key, {
          ...r,
          id: r.id || `att_${cleanDate}_${targetStudentId}`,
          studentId: targetStudentId,
          date: cleanDate,
          isDeleted: false,
          updatedAt: nowStr,
          syncStatus: 'pending'
        });
      }
    };

    finalArchives.forEach((arch: any) => {
      (arch.attendanceSnapshot || []).forEach((r: any) => {
        addHistoricalAttendanceRecord(r, arch.studentsSnapshot);
      });
    });
    incAttendance.forEach((r: any) => {
      addHistoricalAttendanceRecord(r, incStudents);
    });

    const finalAttendance = Array.from(attendanceMap.values());

    stats.archives = finalArchives.length;
    stats.attendance = finalAttendance.length;
    mergedResult.archives = finalArchives;
    mergedResult.attendance = finalAttendance;

    writeJsonFileAtomic(path.join(dbDir, 'archives.json'), finalArchives);
    writeJsonFileAtomic(archivesSafetyBackupFile, finalArchives);
    writeJsonFileAtomic(path.join(dbDir, 'attendance.json'), finalAttendance);
    io.emit('db-update', { collection: 'archives', data: finalArchives });
    io.emit('db-update', { collection: 'attendance', data: finalAttendance });

    io.emit('db-restore-completed', {
      timestamp: nowStr,
      mode: 'archives_only',
      targetPeriods: 'all',
      stats
    });

    return {
      isPartialPeriodRestore: false,
      restoreArchivesOnly: true,
      targetPeriods: 'all',
      stats,
      mergedData: mergedResult
    };
  }

  if (isPartialPeriodRestore) {
    const existingCircles: any[] = readJsonFileSafe(path.join(dbDir, 'circles.json'), []);
    const existingStudents: any[] = readJsonFileSafe(path.join(dbDir, 'students.json'), []);
    const existingTeachers: any[] = readJsonFileSafe(path.join(dbDir, 'teachers.json'), []);
    const existingAttendance: any[] = readJsonFileSafe(path.join(dbDir, 'attendance.json'), []);
    const existingTAttendance: any[] = readJsonFileSafe(path.join(dbDir, 'teacher_attendance.json'), []);
    const existingArchives: any[] = readJsonFileSafe(path.join(dbDir, 'archives.json'), []);
    const existingExpenses: any[] = readJsonFileSafe(path.join(dbDir, 'expenses.json'), []);
    const existingChallenges: any[] = readJsonFileSafe(path.join(dbDir, 'challenges.json'), []);

    const existingCirclePeriodMap = new Map<string, string>();
    existingCircles.forEach((c) => {
      if (c && c.id && c.period) existingCirclePeriodMap.set(c.id, c.period);
    });

    const rawIncCircles: any[] = Array.isArray(incomingData.circles) ? incomingData.circles : [];
    const incCirclePeriodMap = new Map<string, string>();
    rawIncCircles.forEach((c) => {
      if (c && c.id && c.period) incCirclePeriodMap.set(c.id, c.period);
    });

    const incCircles = rawIncCircles
      .filter((c) => {
        if (!c.period) return targetPeriodsList.length === 1;
        return targetPeriodSet.has(c.period);
      })
      .map((c) => ({
        ...c,
        period: c.period || targetPeriodsList[0]
      }));
    const incCircleIds = new Set(incCircles.map((c) => c.id));
    const existingCircleIdsInPeriod = new Set(
      existingCircles.filter((c) => c && targetPeriodSet.has(c.period)).map((c) => c.id)
    );

    const keptCircles = existingCircles.filter((c) => c && !targetPeriodSet.has(c.period) && !incCircleIds.has(c.id));
    const finalCircles = [...keptCircles, ...stampArray(incCircles)];

    const rawIncStudents: any[] = Array.isArray(incomingData.students) ? incomingData.students : [];
    const incStudents = rawIncStudents
      .filter((s) => {
        const sPeriod = s.period || incCirclePeriodMap.get(s.circleId) || existingCirclePeriodMap.get(s.circleId);
        if (!sPeriod) return incCircleIds.has(s.circleId) || targetPeriodsList.length === 1;
        return targetPeriodSet.has(sPeriod) || incCircleIds.has(s.circleId);
      })
      .map((s) => ({
        ...s,
        period:
          s.period ||
          incCirclePeriodMap.get(s.circleId) ||
          existingCirclePeriodMap.get(s.circleId) ||
          targetPeriodsList[0]
      }));
    const incStudentIds = new Set(incStudents.map((s) => s.id));

    const existingStudentIdsInPeriod = new Set(
      existingStudents
        .filter((s) => {
          if (!s) return false;
          const sPeriod = s.period || existingCirclePeriodMap.get(s.circleId);
          return (sPeriod && targetPeriodSet.has(sPeriod)) || existingCircleIdsInPeriod.has(s.circleId);
        })
        .map((s) => s.id)
    );

    const keptStudents = existingStudents.filter(
      (s) => s && !existingStudentIdsInPeriod.has(s.id) && !incStudentIds.has(s.id)
    );
    const finalStudents = [...keptStudents, ...stampArray(incStudents)];

    const rawIncTeachers: any[] = Array.isArray(incomingData.teachers) ? incomingData.teachers : [];
    const incTeacherIdsFromCircles = new Set<string>();
    incCircles.forEach((c) => {
      if (c.teacherId) incTeacherIdsFromCircles.add(c.teacherId);
      if (Array.isArray(c.teacherIds)) c.teacherIds.forEach((tid: string) => incTeacherIdsFromCircles.add(tid));
    });

    const incTeachers = rawIncTeachers.filter((t) => {
      if (!t) return false;
      if (incTeacherIdsFromCircles.has(t.id)) return true;
      if (t.period && targetPeriodSet.has(t.period)) return true;
      if (!t.period && targetPeriodsList.length === 1) return true;
      return false;
    });
    const incTeacherIds = new Set(incTeachers.map((t) => t.id));

    const teacherIdsNeededInOtherPeriods = new Set<string>();
    keptCircles.forEach((c) => {
      if (c.teacherId) teacherIdsNeededInOtherPeriods.add(c.teacherId);
      if (Array.isArray(c.teacherIds)) c.teacherIds.forEach((tid: string) => teacherIdsNeededInOtherPeriods.add(tid));
    });

    const keptTeachers = existingTeachers.filter((t) => {
      if (!t) return false;
      if (incTeacherIds.has(t.id)) return false;
      if (teacherIdsNeededInOtherPeriods.has(t.id)) return true;
      return !targetPeriodSet.has(t.period);
    });
    const finalTeachers = [...keptTeachers, ...stampArray(incTeachers)];

    const affectedStudentIds = new Set([...existingStudentIdsInPeriod, ...incStudentIds]);
    const rawIncAttendance: any[] = Array.isArray(incomingData.attendance) ? incomingData.attendance : [];
    const incAttendance = rawIncAttendance.filter((a) => a && incStudentIds.has(a.studentId));
    const incAttendanceIds = new Set(incAttendance.map((a) => a.id).filter(Boolean));
    const keptAttendance = existingAttendance.filter(
      (a) => a && !affectedStudentIds.has(a.studentId) && (!a.id || !incAttendanceIds.has(a.id))
    );
    const finalAttendance = [...keptAttendance, ...stampArray(incAttendance)];

    const existingTeachersExclusivelyInPeriod = new Set(
      existingTeachers
        .filter((t) => t && targetPeriodSet.has(t.period) && !teacherIdsNeededInOtherPeriods.has(t.id))
        .map((t) => t.id)
    );
    const affectedTeacherIds = new Set([...existingTeachersExclusivelyInPeriod, ...incTeacherIds]);
    const rawIncTAttendance: any[] = Array.isArray(incomingData.teacher_attendance)
      ? incomingData.teacher_attendance
      : [];
    const incTAttendance = rawIncTAttendance.filter((a) => a && incTeacherIds.has(a.teacherId));
    const incTAttendanceIds = new Set(incTAttendance.map((a) => a.id).filter(Boolean));
    const keptTAttendance = existingTAttendance.filter(
      (a) => a && !affectedTeacherIds.has(a.teacherId) && (!a.id || !incTAttendanceIds.has(a.id))
    );
    const finalTAttendance = [...keptTAttendance, ...stampArray(incTAttendance)];

    const rawIncArchives: any[] = Array.isArray(incomingData.archives) ? incomingData.archives : [];
    const archiveMap = new Map<string, any>();
    existingArchives.forEach((arch) => {
      if (arch && arch.id) archiveMap.set(arch.id, { ...arch });
    });

    rawIncArchives.forEach((incArch) => {
      if (!incArch || !incArch.id) return;
      const incArchStudents = (incArch.studentsSnapshot || []).filter((s: any) => {
        const sp = s.period || incCirclePeriodMap.get(s.circleId) || existingCirclePeriodMap.get(s.circleId);
        return !sp || targetPeriodSet.has(sp) || incStudentIds.has(s.id);
      });
      const incArchStudentIds = new Set(incArchStudents.map((s: any) => s.id));
      const incArchAttendance = (incArch.attendanceSnapshot || []).filter((a: any) =>
        incArchStudentIds.has(a.studentId)
      );

      if (archiveMap.has(incArch.id)) {
        const existingArch = archiveMap.get(incArch.id);
        const keptArchStudents = (existingArch.studentsSnapshot || []).filter((s: any) => {
          const sp = s.period || existingCirclePeriodMap.get(s.circleId);
          return (
            (!sp || !targetPeriodSet.has(sp)) && !incArchStudentIds.has(s.id) && !existingStudentIdsInPeriod.has(s.id)
          );
        });
        const keptArchStudentIds = new Set(keptArchStudents.map((s: any) => s.id));
        const keptArchAttendance = (existingArch.attendanceSnapshot || []).filter((a: any) =>
          keptArchStudentIds.has(a.studentId)
        );

        archiveMap.set(incArch.id, {
          ...existingArch,
          ...incArch,
          studentsSnapshot: [...keptArchStudents, ...incArchStudents],
          attendanceSnapshot: [...keptArchAttendance, ...incArchAttendance],
          updatedAt: nowStr,
          syncStatus: 'pending'
        });
      } else if (incArchStudents.length > 0) {
        archiveMap.set(incArch.id, {
          ...incArch,
          studentsSnapshot: incArchStudents,
          attendanceSnapshot: incArchAttendance,
          updatedAt: nowStr,
          syncStatus: 'pending'
        });
      }
    });
    const finalArchives = Array.from(archiveMap.values());

    const rawIncExpenses: any[] = Array.isArray(incomingData.expenses) ? incomingData.expenses : [];
    const incExpenses = rawIncExpenses.filter((e) => !e.period || targetPeriodSet.has(e.period));
    const incExpenseIds = new Set(incExpenses.map((e) => e.id).filter(Boolean));
    const finalExpenses = [
      ...existingExpenses.filter((e) => e && !targetPeriodSet.has(e.period) && (!e.id || !incExpenseIds.has(e.id))),
      ...stampArray(incExpenses)
    ];

    const rawIncChallenges: any[] = Array.isArray(incomingData.challenges) ? incomingData.challenges : [];
    const incChallenges = rawIncChallenges.filter((c) => !c.period || targetPeriodSet.has(c.period));
    const incChallengeIds = new Set(incChallenges.map((c) => c.id).filter(Boolean));
    const finalChallenges = [
      ...existingChallenges.filter((c) => c && !targetPeriodSet.has(c.period) && (!c.id || !incChallengeIds.has(c.id))),
      ...stampArray(incChallenges)
    ];

    const partialCollections: Record<string, any[]> = {
      circles: finalCircles,
      students: finalStudents,
      teachers: finalTeachers,
      attendance: finalAttendance,
      teacher_attendance: finalTAttendance,
      archives: finalArchives,
      expenses: finalExpenses,
      challenges: finalChallenges
    };

    for (const [col, items] of Object.entries(partialCollections)) {
      stats[col] = items.length;
      mergedResult[col] = items;
      writeJsonFileAtomic(path.join(dbDir, `${col}.json`), items);
      io.emit('db-update', { collection: col, data: items });
    }

    if (incomingData.circle_tracking_settings && typeof incomingData.circle_tracking_settings === 'object') {
      const trackFile = path.join(dbDir, 'circle_tracking_settings.json');
      const existingTrack = readJsonFileSafe<any>(trackFile, {});
      const incTrack = incomingData.circle_tracking_settings;
      const mergedTrack = {
        ...existingTrack,
        circleGeneralSettings: { ...(existingTrack.circleGeneralSettings || {}) },
        circleTracks: { ...(existingTrack.circleTracks || {}) },
        updatedAt: nowStr
      };
      for (const cid of incCircleIds) {
        if (incTrack.circleGeneralSettings?.[cid]) {
          mergedTrack.circleGeneralSettings[cid] = incTrack.circleGeneralSettings[cid];
        }
        if (incTrack.circleTracks?.[cid]) {
          mergedTrack.circleTracks[cid] = incTrack.circleTracks[cid];
        }
      }
      writeJsonFileAtomic(trackFile, mergedTrack);
      mergedResult.circle_tracking_settings = mergedTrack;
      io.emit('db-update', { collection: 'circle_tracking_settings', data: mergedTrack });
    }

    if (incomingData.userAccounts && typeof incomingData.userAccounts === 'object') {
      let updatedAccounts = 0;
      Object.entries(incomingData.userAccounts).forEach(([uname, acc]: [string, any]) => {
        if (acc && (incTeacherIds.has(acc.teacherId) || !userAccounts.has(uname.toLowerCase()))) {
          userAccounts.set(uname.toLowerCase(), acc);
          updatedAccounts++;
        }
      });
      if (updatedAccounts > 0) {
        saveUserAccounts();
      }
    }
  } else {
    for (const col of CORE_SYSTEM_COLLECTIONS) {
      let items = incomingData[col];
      if (items === undefined) continue;

      if (col === 'archives' && Array.isArray(items)) {
        const existingArchives = readAndSelfHealArchives();
        const archMap = new Map<string, any>();
        existingArchives.forEach((a: any) => {
          if (a && a.id && !a.isDeleted) archMap.set(String(a.id), a);
        });
        stampArray(items).forEach((a: any) => {
          if (a && a.id && !a.isDeleted) archMap.set(String(a.id), a);
        });
        items = Array.from(archMap.values());
        stats[col] = items.length;
        writeJsonFileAtomic(archivesSafetyBackupFile, items);
      } else if (Array.isArray(items)) {
        items = stampArray(items);
        stats[col] = items.length;
      }

      mergedResult[col] = items;
      writeJsonFileAtomic(path.join(dbDir, `${col}.json`), items);
      io.emit('db-update', { collection: col, data: items });
    }

    Object.keys(incomingData).forEach((key) => {
      if (
        !CORE_SYSTEM_COLLECTIONS.includes(key) &&
        (key.startsWith('academic_settings_') ||
          key.startsWith('circle_tracking_settings_') ||
          key.startsWith('penalties_settings_'))
      ) {
        writeJsonFileAtomic(path.join(dbDir, `${key}.json`), incomingData[key]);
        io.emit('db-update', { collection: key, data: incomingData[key] });
      }
    });

    if (incomingData.userAccounts && typeof incomingData.userAccounts === 'object') {
      const existingAdmin = userAccounts.get('admin');
      Object.entries(incomingData.userAccounts).forEach(([uname, acc]: [string, any]) => {
        if (acc && uname) {
          userAccounts.set(uname.toLowerCase(), acc);
        }
      });
      if (existingAdmin && !userAccounts.has('admin')) {
        userAccounts.set('admin', existingAdmin);
      }
      saveUserAccounts();
      stats.userAccounts = userAccounts.size;
    }
  }

  io.emit('db-restore-completed', {
    timestamp: nowStr,
    mode: isPartialPeriodRestore ? 'partial' : 'full',
    targetPeriods: isPartialPeriodRestore ? targetPeriodsList : 'all',
    stats
  });

  return {
    isPartialPeriodRestore,
    restoreArchivesOnly: false,
    targetPeriods: isPartialPeriodRestore ? targetPeriodsList : 'all',
    stats,
    mergedData: mergedResult
  };
}

export { executeSystemDataWipe } from './wipeService';

