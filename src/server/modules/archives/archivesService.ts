/**
 * @module src/server/modules/archives/archivesService
 * خدمة إدارة الأرشيف الشهري والتعافي الذاتي وحماية السجلات التاريخية (Archives & Self-Healing Service).
 */

import fs from 'fs';
import path from 'path';
import { Server as SocketIOServer } from 'socket.io';
import {
  getDbDir,
  getBackupsDir,
  getArchivesSafetyBackupFile,
  writeJsonAtomicForData,
  writeJsonFileAtomic
} from '../../storage/fileStore';
import { gatherFullServerBackupData } from '../backup/backupService';
import { ensureLegacyArchivesMigratedOnServer } from '../cycles/cyclesMigrationService';

/**
 * يقرأ سجلات الأرشيف الشهري مع تفعيل آلية التعافي الذاتي (`archives_safety_backup.json`) إذا فُرّغ الملف بالخطأ.
 */
export function readAndSelfHealArchives(): any[] {
  const dbDir = getDbDir();
  const archivesSafetyBackupFile = getArchivesSafetyBackupFile();
  const file = path.join(dbDir, 'archives.json');
  let parsed: any[] = [];

  if (fs.existsSync(file)) {
    try {
      const raw = JSON.parse(fs.readFileSync(file, 'utf8'));
      if (Array.isArray(raw)) {
        parsed = raw.filter((item: any) => item && item.isDeleted !== true);
      }
    } catch (e) {}
  }

  if (parsed.length === 0 && fs.existsSync(archivesSafetyBackupFile)) {
    try {
      const backupRaw = JSON.parse(fs.readFileSync(archivesSafetyBackupFile, 'utf8'));
      if (Array.isArray(backupRaw)) {
        const activeBackup = backupRaw.filter((item: any) => item && item.isDeleted !== true);
        if (activeBackup.length > 0) {
          console.info(`[Archives Self-Heal] Restored ${activeBackup.length} archive(s) from safety backup.`);
          writeJsonAtomicForData(file, activeBackup);
          return activeBackup;
        }
      }
    } catch (e) {}
  }

  if (parsed.length > 0) {
    try {
      writeJsonAtomicForData(archivesSafetyBackupFile, parsed);
    } catch (e) {}
    try {
      const migrationRes = ensureLegacyArchivesMigratedOnServer();
      if (migrationRes.changed && fs.existsSync(file)) {
        const refreshed = JSON.parse(fs.readFileSync(file, 'utf8'));
        if (Array.isArray(refreshed)) {
          return refreshed.filter((item: any) => item && item.isDeleted !== true);
        }
      }
    } catch (e) {}
  }

  return parsed;
}

/**
 * يدمج مصفوفة أرشيف واردة مع السجلات الحالية دون السماح بمسح الأرشيفات السابقة.
 */
export function mergeAndSaveArchivesCollection(incomingArchives: any[], io: SocketIOServer): any[] {
  const dbDir = getDbDir();
  const file = path.join(dbDir, 'archives.json');
  const archivesSafetyBackupFile = getArchivesSafetyBackupFile();

  const existingArchives = readAndSelfHealArchives();
  const archiveMap = new Map<string, any>();
  existingArchives.forEach((a: any) => {
    if (a && a.id && a.isDeleted !== true) {
      archiveMap.set(String(a.id), a);
    }
  });
  incomingArchives.forEach((a: any) => {
    if (a && a.id) {
      if (a.isDeleted === true) {
        archiveMap.delete(String(a.id));
      } else {
        archiveMap.set(String(a.id), a);
      }
    }
  });

  const mergedArchives = Array.from(archiveMap.values());
  writeJsonAtomicForData(file, mergedArchives);
  writeJsonAtomicForData(archivesSafetyBackupFile, mergedArchives);
  try {
    const migrationRes = ensureLegacyArchivesMigratedOnServer(io);
    if (migrationRes.changed && fs.existsSync(file)) {
      const refreshed = JSON.parse(fs.readFileSync(file, 'utf8'));
      if (Array.isArray(refreshed)) {
        const clean = refreshed.filter((item: any) => item && item.isDeleted !== true);
        io.emit('db-update', { collection: 'archives', data: clean });
        return clean;
      }
    }
  } catch (e) {}
  io.emit('db-update', { collection: 'archives', data: mergedArchives });
  return mergedArchives;
}

/**
 * ينفذ أرشفة الشهر ذرياً مع حفظ لقطة احتياطية وقائية (`SNAP-PREARCHIVE-*`) قبل حفظ الأرشيف.
 */
export function archiveMonthAtomically(archive: any, io: SocketIOServer) {
  const dbDir = getDbDir();
  const backupsDir = getBackupsDir();
  const archivesSafetyBackupFile = getArchivesSafetyBackupFile();

  const nowStr = new Date().toISOString();
  const timeStr = new Date().toLocaleTimeString('ar-SA', { hour: '2-digit', minute: '2-digit' });
  const dateStr = new Date().toLocaleDateString('ar-SA');

  let safetySnapshotId: string | null = null;
  try {
    safetySnapshotId = `SNAP-PREARCHIVE-${Date.now()}`;
    const { data: currentBackup, stats: currentStats } = gatherFullServerBackupData();
    const snapDoc = {
      id: safetySnapshotId,
      name: `نسخة أمان تلقائية قبل أرشفة (${archive.name || 'الشهر'}) - (${dateStr} ${timeStr})`,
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
    console.warn('[Archive API] Notice: Could not create pre-archive snapshot:', snapErr);
  }

  const archivesFile = path.join(dbDir, 'archives.json');
  const existingArchives: any[] = readAndSelfHealArchives();
  const stampedArchive = {
    ...archive,
    isDeleted: false,
    updatedAt: nowStr,
    syncStatus: 'pending'
  };
  const filteredExisting = existingArchives.filter((a: any) => a && a.id !== stampedArchive.id);
  const updatedArchives = [stampedArchive, ...filteredExisting];

  writeJsonFileAtomic(archivesFile, updatedArchives);
  writeJsonFileAtomic(archivesSafetyBackupFile, updatedArchives);
  io.emit('db-update', { collection: 'archives', data: updatedArchives });

  return {
    success: true,
    safetySnapshotId,
    archive: stampedArchive,
    archives: updatedArchives,
    archivesCount: updatedArchives.length
  };
}
