/**
 * @module src/server/modules/backup/backupService
 * خدمة تجميع النسخ الاحتياطية المركزية وإدارة اللقطات الاحتياطية على القرص (Central Backup & Server Snapshots Service).
 */

import fs from 'fs';
import path from 'path';
import { userAccounts } from '../../auth';
import {
  CORE_SYSTEM_COLLECTIONS,
  getDbDir,
  getBackupsDir,
  readJsonFileSafe,
  writeJsonFileAtomic
} from '../../storage/fileStore';

/**
 * يجمع بيانات جميع مجموعات النظام الأساسية وإعدادات المجمع وحسابات المستخدمين في حزمة نسخ احتياطي موحدة.
 */
export function gatherFullServerBackupData() {
  const dbDir = getDbDir();
  const data: Record<string, any> = {};
  const stats: Record<string, number> = {};

  for (const col of CORE_SYSTEM_COLLECTIONS) {
    const filePath = path.join(dbDir, `${col}.json`);
    if (fs.existsSync(filePath)) {
      const parsed = readJsonFileSafe(filePath, []);
      data[col] = parsed;
      if (Array.isArray(parsed)) {
        stats[col] = parsed.length;
      }
    } else {
      data[col] = [];
      stats[col] = 0;
    }
  }

  try {
    const allFiles = fs.readdirSync(dbDir).filter((f) => f.endsWith('.json'));
    for (const file of allFiles) {
      const colName = file.replace('.json', '');
      if (
        !CORE_SYSTEM_COLLECTIONS.includes(colName) &&
        (colName.startsWith('academic_settings_') ||
          colName.startsWith('circle_tracking_settings_') ||
          colName.startsWith('penalties_settings_'))
      ) {
        data[colName] = readJsonFileSafe(path.join(dbDir, file), {});
      }
    }
  } catch (e) {}

  try {
    const accountsObj = Object.fromEntries(userAccounts);
    data.userAccounts = accountsObj;
    stats.userAccounts = Object.keys(accountsObj).length;
  } catch (e) {
    data.userAccounts = {};
    stats.userAccounts = 0;
  }

  if (data.parent_reports) {
    data.parentLinks = data.parent_reports;
  }
  data.studentAttendance = data.attendance || [];
  data.teacherAttendance = data.teacher_attendance || [];

  return { data, stats };
}

/**
 * يعيد قائمة اللقطات الاحتياطية المخزنة على الخادم مرتبة من الأحدث للأقدم مع إحصائيات دقيقة.
 */
export function listServerSnapshots() {
  const backupsDir = getBackupsDir();
  if (!fs.existsSync(backupsDir)) return [];

  const files = fs.readdirSync(backupsDir).filter((f) => f.endsWith('.json'));
  return files
    .map((file) => {
      const filePath = path.join(backupsDir, file);
      const stat = fs.statSync(filePath);
      const parsed = readJsonFileSafe<any>(filePath, {});
      const snapData = parsed.data || parsed;
      const studentsCount =
        parsed.counts?.students ?? (Array.isArray(snapData.students) ? snapData.students.length : 0);
      const teachersCount =
        parsed.counts?.teachers ?? (Array.isArray(snapData.teachers) ? snapData.teachers.length : 0);
      const circlesCount = parsed.counts?.circles ?? (Array.isArray(snapData.circles) ? snapData.circles.length : 0);
      const archivesCount =
        parsed.counts?.archives ?? (Array.isArray(snapData.archives) ? snapData.archives.length : 0);

      return {
        id: parsed.id || file.replace('.json', ''),
        name: parsed.name || file.replace('.json', ''),
        fileName: file,
        timestamp: parsed.timestamp || stat.mtime.toISOString(),
        exportedPeriods: parsed.exportedPeriods || parsed.exportedPeriod || 'all',
        sizeBytes: stat.size,
        counts: {
          students: studentsCount,
          teachers: teachersCount,
          circles: circlesCount,
          archives: archivesCount
        }
      };
    })
    .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
}

/**
 * ينشئ ويحفظ لقطة احتياطية جديدة على قرص الخادم.
 */
export function createServerSnapshot(params: { name?: string; customData?: any; exportedPeriods?: any }) {
  const backupsDir = getBackupsDir();
  const { name, customData, exportedPeriods } = params;
  const snapId = `SNAP-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).substring(2, 7).toUpperCase()}`;
  const { data: fullServerData, stats } = customData
    ? { data: customData, stats: {} }
    : gatherFullServerBackupData();

  const snapDoc = {
    id: snapId,
    name: name || `نسخة احتياطية - ${new Date().toLocaleString('ar-SA')}`,
    timestamp: new Date().toISOString(),
    exportedPeriods: exportedPeriods || 'all',
    counts: {
      students: Array.isArray(fullServerData.students) ? fullServerData.students.length : 0,
      teachers: Array.isArray(fullServerData.teachers) ? fullServerData.teachers.length : 0,
      circles: Array.isArray(fullServerData.circles) ? fullServerData.circles.length : 0,
      archives: Array.isArray(fullServerData.archives) ? fullServerData.archives.length : 0
    },
    stats,
    data: fullServerData
  };

  writeJsonFileAtomic(path.join(backupsDir, `${snapId}.json`), snapDoc);
  return snapDoc;
}

/**
 * يحفظ نسخة احتياطية تلقائية قبل الاستعادة مع الاحتفاظ بآخر 15 نسخة كحد أقصى.
 */
export function saveAutoPreRestoreSnapshot() {
  try {
    const backupsDir = getBackupsDir();
    const autoSnapId = `SNAP-AUTO-${Date.now()}`;
    const { data: currentBackup, stats: currentStats } = gatherFullServerBackupData();
    const timeStr = new Date().toLocaleTimeString('ar-SA', { hour: '2-digit', minute: '2-digit' });
    const dateStr = new Date().toLocaleDateString('ar-SA');
    const snapDoc = {
      id: autoSnapId,
      name: `نسخة تلقائية قبل الاستعادة (${dateStr} - ${timeStr})`,
      timestamp: new Date().toISOString(),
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
    writeJsonFileAtomic(path.join(backupsDir, `${autoSnapId}.json`), snapDoc);

    const existingSnaps = fs
      .readdirSync(backupsDir)
      .filter((f) => f.endsWith('.json'))
      .map((f) => ({ f, mtime: fs.statSync(path.join(backupsDir, f)).mtimeMs }))
      .sort((a, b) => b.mtime - a.mtime);
    if (existingSnaps.length > 15) {
      for (const old of existingSnaps.slice(15)) {
        try {
          fs.unlinkSync(path.join(backupsDir, old.f));
        } catch (e) {}
      }
    }
  } catch (snapErr) {
    console.warn('[Restore API] Notice: Could not save pre-restore backup to disk:', snapErr);
  }
}
