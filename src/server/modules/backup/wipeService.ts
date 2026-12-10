/**
 * @module src/server/modules/backup/wipeService
 * خدمة المسح الشامل أو الجزئي حسب الفترات مع إنشاء نسخة أمان تلقائية قبل المسح (System Data Wipe Service).
 */

import fs from 'fs';
import path from 'path';
import { Server as SocketIOServer } from 'socket.io';
import { userAccounts, saveUserAccounts } from '../../auth';
import {
  getDbDir,
  getBackupsDir,
  readJsonFileSafe,
  writeJsonFileAtomic
} from '../../storage/fileStore';
import { gatherFullServerBackupData } from './backupService';

/**
 * ينفذ مسحاً شاملاً أو جزئياً حسب الفترات مع حفظ لقطة أمان تلقائية قبل المسح.
 */
export function executeSystemDataWipe(
  options: { targetPeriods?: any; saveBackupBeforeWipe?: boolean },
  io: SocketIOServer
) {
  const dbDir = getDbDir();
  const backupsDir = getBackupsDir();
  const { targetPeriods = 'all', saveBackupBeforeWipe = true } = options || {};
  const nowStr = new Date().toISOString();

  let targetPeriodsList: string[] = [];
  if (Array.isArray(targetPeriods)) {
    targetPeriodsList = targetPeriods.map((p) => String(p).trim()).filter((p) => p && p !== 'all');
  } else if (typeof targetPeriods === 'string' && targetPeriods.trim() !== 'all') {
    targetPeriodsList = targetPeriods
      .split(',')
      .map((p) => p.trim())
      .filter(Boolean);
  }

  const isPartialWipe = targetPeriodsList.length > 0;
  const targetPeriodSet = new Set<string>(targetPeriodsList);

  let safetySnapshotId: string | null = null;
  if (saveBackupBeforeWipe) {
    try {
      safetySnapshotId = `SNAP-PREWIPE-${Date.now()}`;
      const { data: currentBackup, stats: currentStats } = gatherFullServerBackupData();
      const timeStr = new Date().toLocaleTimeString('ar-SA', { hour: '2-digit', minute: '2-digit' });
      const dateStr = new Date().toLocaleDateString('ar-SA');
      const scopeLabel = isPartialWipe ? `فترة ${targetPeriodsList.join('، ')}` : 'شامل للموقع';
      const snapDoc = {
        id: safetySnapshotId,
        name: `نسخة أمان تلقائية قبل المسح (${scopeLabel}) - (${dateStr} ${timeStr})`,
        timestamp: nowStr,
        exportedPeriods: 'all',
        counts: {
          students: Array.isArray(currentBackup.students) ? currentBackup.students.length : 0,
          teachers: Array.isArray(currentBackup.teachers) ? currentBackup.teachers.length : 0,
          circles: Array.isArray(currentBackup.circles) ? currentBackup.circles.length : 0,
          archives: Array.isArray(currentBackup.archives) ? currentBackup.archives.length : 0
        },
        stats: currentStats,
        data: currentBackup
      };
      writeJsonFileAtomic(path.join(backupsDir, `${safetySnapshotId}.json`), snapDoc);
    } catch (snapErr) {
      console.warn('[Wipe API] Could not create pre-wipe snapshot:', snapErr);
    }
  }

  const stats: Record<string, number> = {};
  const mergedData: Record<string, any> = {};

  if (isPartialWipe) {
    const existingCircles: any[] = readJsonFileSafe(path.join(dbDir, 'circles.json'), []);
    const existingStudents: any[] = readJsonFileSafe(path.join(dbDir, 'students.json'), []);
    const existingTeachers: any[] = readJsonFileSafe(path.join(dbDir, 'teachers.json'), []);
    const existingAttendance: any[] = readJsonFileSafe(path.join(dbDir, 'attendance.json'), []);
    const existingTAttendance: any[] = readJsonFileSafe(path.join(dbDir, 'teacher_attendance.json'), []);
    const existingArchives: any[] = readJsonFileSafe(path.join(dbDir, 'archives.json'), []);
    const existingExpenses: any[] = readJsonFileSafe(path.join(dbDir, 'expenses.json'), []);
    const existingChallenges: any[] = readJsonFileSafe(path.join(dbDir, 'challenges.json'), []);

    const circlePeriodMap = new Map<string, string>();
    existingCircles.forEach((c) => {
      if (c?.id && c?.period) circlePeriodMap.set(c.id, c.period);
    });

    const removedCircleIds = new Set<string>(
      existingCircles.filter((c) => c && targetPeriodSet.has(c.period)).map((c) => c.id)
    );
    const keptCircles = existingCircles.filter((c) => c && !targetPeriodSet.has(c.period));

    const removedStudentIds = new Set<string>(
      existingStudents
        .filter((s) => {
          if (!s) return false;
          const sp = s.period || circlePeriodMap.get(s.circleId);
          return (sp && targetPeriodSet.has(sp)) || removedCircleIds.has(s.circleId);
        })
        .map((s) => s.id)
    );
    const keptStudents = existingStudents.filter((s) => s && !removedStudentIds.has(s.id));

    const teacherIdsInKeptCircles = new Set<string>();
    keptCircles.forEach((c) => {
      if (c.teacherId) teacherIdsInKeptCircles.add(c.teacherId);
      if (Array.isArray(c.teacherIds)) c.teacherIds.forEach((tid: string) => teacherIdsInKeptCircles.add(tid));
    });

    const removedTeacherIds = new Set<string>(
      existingTeachers
        .filter((t) => t && targetPeriodSet.has(t.period) && !teacherIdsInKeptCircles.has(t.id))
        .map((t) => t.id)
    );
    const keptTeachers = existingTeachers.filter((t) => t && !removedTeacherIds.has(t.id));

    const keptAttendance = existingAttendance.filter((a) => a && !removedStudentIds.has(a.studentId));
    const keptTAttendance = existingTAttendance.filter((a) => a && !removedTeacherIds.has(a.teacherId));

    const keptArchives = existingArchives
      .map((arch) => {
        if (!arch) return null;
        const filteredStudents = (arch.studentsSnapshot || []).filter((s: any) => {
          const sp = s?.period || circlePeriodMap.get(s?.circleId);
          return (!sp || !targetPeriodSet.has(sp)) && !removedStudentIds.has(s?.id);
        });
        const keptArchStudentIds = new Set(filteredStudents.map((s: any) => s.id));
        const filteredAtt = (arch.attendanceSnapshot || []).filter((a: any) => keptArchStudentIds.has(a?.studentId));
        return {
          ...arch,
          studentsSnapshot: filteredStudents,
          attendanceSnapshot: filteredAtt,
          updatedAt: nowStr
        };
      })
      .filter((arch) => arch && (arch.studentsSnapshot?.length > 0 || arch.attendanceSnapshot?.length > 0));

    const keptExpenses = existingExpenses.filter((e) => e && !targetPeriodSet.has(e.period));
    const keptChallenges = existingChallenges.filter((c) => c && !targetPeriodSet.has(c.period));

    const partialCollections: Record<string, any[]> = {
      circles: keptCircles,
      students: keptStudents,
      teachers: keptTeachers,
      attendance: keptAttendance,
      teacher_attendance: keptTAttendance,
      archives: keptArchives,
      expenses: keptExpenses,
      challenges: keptChallenges
    };

    for (const [col, items] of Object.entries(partialCollections)) {
      stats[col] = items.length;
      mergedData[col] = items;
      writeJsonFileAtomic(path.join(dbDir, `${col}.json`), items);
      io.emit('db-update', { collection: col, data: items });
    }

    const trackFile = path.join(dbDir, 'circle_tracking_settings.json');
    const existingTrack = readJsonFileSafe<any>(trackFile, {});
    if (existingTrack && typeof existingTrack === 'object') {
      const nextGeneral = { ...(existingTrack.circleGeneralSettings || {}) };
      const nextTracks = { ...(existingTrack.circleTracks || {}) };
      removedCircleIds.forEach((cid) => {
        delete nextGeneral[cid];
        delete nextTracks[cid];
      });
      const updatedTrack = {
        ...existingTrack,
        circleGeneralSettings: nextGeneral,
        circleTracks: nextTracks,
        updatedAt: nowStr
      };
      writeJsonFileAtomic(trackFile, updatedTrack);
      mergedData.circle_tracking_settings = updatedTrack;
      io.emit('db-update', { collection: 'circle_tracking_settings', data: updatedTrack });
    }

    let accountsRemoved = 0;
    for (const [uname, acc] of Array.from(userAccounts.entries())) {
      if (uname !== 'admin' && acc?.role !== 'admin' && acc?.teacherId && removedTeacherIds.has(acc.teacherId)) {
        userAccounts.delete(uname);
        accountsRemoved++;
      }
    }
    if (accountsRemoved > 0) {
      saveUserAccounts();
    }
  } else {
    const ARRAY_COLLECTIONS_TO_EMPTY = [
      'students',
      'teachers',
      'circles',
      'attendance',
      'teacher_attendance',
      'archives',
      'cycles',
      'holidays',
      'expenses',
      'challenges',
      'programs',
      'program_participants',
      'program_records',
      'program_criteria',
      'parent_reports',
      'access_codes',
      'notifications'
    ];

    for (const col of ARRAY_COLLECTIONS_TO_EMPTY) {
      stats[col] = 0;
      mergedData[col] = [];
      writeJsonFileAtomic(path.join(dbDir, `${col}.json`), []);
      io.emit('db-update', { collection: col, data: [] });
    }
    io.emit('cycles-update', {
      success: true,
      cycles: [],
      activeCycle: null,
      activeCycleWeeks: [],
      holidays: [],
      serverCyclesInitialized: true,
      serverHolidaysInitialized: true,
    });
    io.emit('holidays-update', {
      success: true,
      cycles: [],
      activeCycle: null,
      activeCycleWeeks: [],
      holidays: [],
      serverCyclesInitialized: true,
      serverHolidaysInitialized: true,
    });

    const emptyTracking = {
      circleGeneralSettings: {},
      circleTracks: {},
      updatedAt: nowStr
    };
    writeJsonFileAtomic(path.join(dbDir, 'circle_tracking_settings.json'), emptyTracking);
    mergedData.circle_tracking_settings = emptyTracking;
    io.emit('db-update', { collection: 'circle_tracking_settings', data: emptyTracking });

    try {
      const allFiles = fs
        .readdirSync(dbDir)
        .filter((f) => f.startsWith('circle_tracking_settings_') && f.endsWith('.json'));
      for (const file of allFiles) {
        writeJsonFileAtomic(path.join(dbDir, file), emptyTracking);
      }
    } catch (e) {}

    for (const [uname, acc] of Array.from(userAccounts.entries())) {
      if (uname !== 'admin' && acc?.role !== 'admin') {
        userAccounts.delete(uname);
      }
    }
    saveUserAccounts();
    stats.userAccounts = userAccounts.size;
  }

  io.emit('db-restore-completed', {
    timestamp: nowStr,
    mode: isPartialWipe ? 'partial_wipe' : 'full_wipe',
    targetPeriods: isPartialWipe ? targetPeriodsList : 'all',
    stats
  });

  return {
    success: true,
    mode: isPartialWipe ? 'partial' : 'full',
    targetPeriods: isPartialWipe ? targetPeriodsList : 'all',
    safetySnapshotId,
    stats,
    mergedData,
    message: isPartialWipe
      ? `تم مسح كافة بيانات الفترة المحددة (${targetPeriodsList.join('، ')}) بنجاح دون المساس بباقي الفترات!`
      : 'تم المسح الشامل لجميع بيانات الموقع بنجاح وإعادة ضبط قاعدة البيانات بالكامل!'
  };
}
