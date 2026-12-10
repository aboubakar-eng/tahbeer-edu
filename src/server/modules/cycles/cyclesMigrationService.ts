/**
 * @module src/server/modules/cycles/cyclesMigrationService
 * خدمة الترحيل الآلي للأرشيفات الشهرية القديمة إلى دورات أكاديمية مغلقة على الخادم.
 */

import fs from 'fs';
import path from 'path';
import type { Server as SocketIOServer } from 'socket.io';
import type { AcademicCycle, MonthArchive } from '../../../types';
import { migrateLegacyArchivesAndCycles } from '../../../core/engines/calendar';
import {
  getArchivesSafetyBackupFile,
  getBackupsDir,
  getDbDir,
  readJsonFileSafe,
  writeJsonAtomicForData,
  writeJsonFileAtomic,
} from '../../storage/fileStore';

export interface ServerMigrationSummary {
  migratedCount: number;
  changed: boolean;
  archivesCount: number;
  cyclesCount: number;
}

/**
 * يتحقق من وجود أرشيفات شهرية قديمة في التخزين المحلي للخادم ويرحّلها ذرياً (Idempotent)
 * إلى أرشيفات دورات مغلقة مع إنشاء سجل الدورة الموافق في `cycles.json`.
 */
export function ensureLegacyArchivesMigratedOnServer(
  io?: SocketIOServer,
): ServerMigrationSummary {
  const dbDir = getDbDir();
  const archivesFile = path.join(dbDir, 'archives.json');
  const safetyFile = getArchivesSafetyBackupFile();
  const cyclesFile = path.join(dbDir, 'cycles.json');

  let rawArchives = readJsonFileSafe<MonthArchive[]>(archivesFile, []);
  if (!Array.isArray(rawArchives) || rawArchives.length === 0) {
    const safetyRaw = readJsonFileSafe<MonthArchive[]>(safetyFile, []);
    if (Array.isArray(safetyRaw) && safetyRaw.length > 0) {
      rawArchives = safetyRaw;
    }
  }
  if (!Array.isArray(rawArchives)) {
    rawArchives = [];
  }

  const activeArchives = rawArchives.filter((a) => a && a.isDeleted !== true);
  const deletedArchives = rawArchives.filter((a) => a && a.isDeleted === true);

  if (activeArchives.length === 0) {
    return { migratedCount: 0, changed: false, archivesCount: 0, cyclesCount: 0 };
  }

  const rawCycles = readJsonFileSafe<AcademicCycle[]>(cyclesFile, []);
  const safeCycles = Array.isArray(rawCycles) ? rawCycles.filter(Boolean) : [];

  const result = migrateLegacyArchivesAndCycles({
    archives: activeArchives,
    cycles: safeCycles,
  });

  if (!result.changed) {
    return {
      migratedCount: 0,
      changed: false,
      archivesCount: activeArchives.length,
      cyclesCount: safeCycles.filter((c) => !c.isDeleted).length,
    };
  }

  if (result.migratedCount > 0) {
    try {
      const backupsDir = getBackupsDir();
      const backupFile = path.join(
        backupsDir,
        `LEGACY-ARCHIVES-PREMIGRATION-${Date.now()}.json`,
      );
      if (fs.existsSync(archivesFile)) {
        writeJsonFileAtomic(backupFile, activeArchives);
      }
    } catch {
      // Do not abort migration if pre-migration safety copy cannot be written
    }
  }

  const nextArchivesFull = [...result.archives, ...deletedArchives];
  writeJsonAtomicForData(cyclesFile, result.cycles);
  writeJsonAtomicForData(archivesFile, nextArchivesFull);
  writeJsonAtomicForData(safetyFile, result.archives);

  if (io) {
    io.emit('db-update', { collection: 'archives', data: result.archives });
  }

  return {
    migratedCount: result.migratedCount,
    changed: true,
    archivesCount: result.archives.length,
    cyclesCount: result.cycles.filter((c) => !c.isDeleted).length,
  };
}
