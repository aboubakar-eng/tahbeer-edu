/**
 * @module src/server/modules/data/collectionsService
 * خدمة إدارة مجموعات البيانات الأساسية (الطلاب، الحلقات، المعلمين، الحضور، الرصد) والمزامنة الجزئية Delta Sync.
 */

import fs from 'fs';
import path from 'path';
import { Server as SocketIOServer } from 'socket.io';
import { getDbDir, getArchivesSafetyBackupFile, writeJsonAtomicForData } from '../../storage/fileStore';
import { isViewPermittedForUser } from '../permissions/permissionsService';
import { readAndSelfHealArchives, mergeAndSaveArchivesCollection } from '../archives/archivesService';
import { sanitizePermissionsForGeneralSupervisor } from '../../../utils/adminPermissionsGuard';

/**
 * يجلب بيانات مجموعة محددة (`students`, `circles`, `teachers`, `attendance`, `archives`, إلخ)
 * مع تصفية السجلات المحذوفة منطقياً (`isDeleted !== true`) ودعم التصفية بمعرفات `?ids=`.
 */
export function getCollectionData(rawCollection: string, user: any, queryIds?: string) {
  const col = rawCollection.replace(/[^a-z0-9_]/gi, '');
  const dbDir = getDbDir();
  const file = path.join(dbDir, `${col}.json`);

  if (col === 'attendance' && !isViewPermittedForUser(user, 'attendance')) {
    return [];
  }

  if (col === 'archives') {
    const activeArchives = readAndSelfHealArchives();
    if (queryIds) {
      const requestedIds = new Set(
        String(queryIds)
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean)
      );
      if (requestedIds.size > 0) {
        return activeArchives.filter((item: any) => item && item.id && requestedIds.has(String(item.id)));
      }
    }
    return activeArchives;
  }

  if (fs.existsSync(file)) {
    try {
      const parsed = JSON.parse(fs.readFileSync(file, 'utf8'));
      if (Array.isArray(parsed)) {
        const activeRecords = parsed.filter((item: any) => item && item.isDeleted !== true);
        if (col === 'permissions') {
          const { sanitized, changed } = sanitizePermissionsForGeneralSupervisor(activeRecords);
          if (changed) {
            try {
              writeJsonAtomicForData(file, sanitized);
            } catch (healErr) {
              console.warn('[Permissions Self-Heal] Could not persist cleaned permissions.json:', healErr);
            }
          }
          if (queryIds) {
            const requestedIds = new Set(
              String(queryIds)
                .split(',')
                .map((s) => s.trim())
                .filter(Boolean)
            );
            if (requestedIds.size > 0) {
              return sanitized.filter((item: any) => item && item.id && requestedIds.has(String(item.id)));
            }
          }
          return sanitized;
        }
        if (queryIds) {
          const requestedIds = new Set(
            String(queryIds)
              .split(',')
              .map((s) => s.trim())
              .filter(Boolean)
          );
          if (requestedIds.size > 0) {
            return activeRecords.filter((item: any) => item && item.id && requestedIds.has(String(item.id)));
          }
        }
        return activeRecords;
      }
      return parsed;
    } catch (e) {
      return null;
    }
  }
  return null;
}

/**
 * يحدّث حالة المزامنة (`mark-synced`) لمجموعة من المعرفات داخل مجموعة البيانات.
 */
export function markCollectionItemsSynced(rawCollection: string, ids: any[]): number {
  const col = rawCollection.replace(/[^a-z0-9_]/gi, '');
  const file = path.join(getDbDir(), `${col}.json`);

  if (!Array.isArray(ids) || ids.length === 0) {
    return 0;
  }

  if (fs.existsSync(file)) {
    const data = JSON.parse(fs.readFileSync(file, 'utf8'));
    if (Array.isArray(data)) {
      const idSet = new Set(ids.map((id: any) => String(id)));
      let updatedCount = 0;
      const updated = data.map((item: any) => {
        if (item && item.id && idSet.has(String(item.id))) {
          updatedCount++;
          const copy = { ...item };
          delete copy.syncStatus;
          return copy;
        }
        return item;
      });
      writeJsonAtomicForData(file, updated);
      return updatedCount;
    }
  }
  return 0;
}

/**
 * يحفظ بيانات مجموعة كاملة مع حماية الأرشيف من المسح وتصفية السجلات المحذوفة (`Tombstone Safeguard`) وبث التحديث عبر Socket.IO.
 */
export function saveCollectionData(rawCollection: string, user: any, body: any, io: SocketIOServer) {
  const col = rawCollection.replace(/[^a-z0-9_]/gi, '');
  const file = path.join(getDbDir(), `${col}.json`);

  if (col === 'attendance' && !isViewPermittedForUser(user, 'attendance')) {
    return {
      status: 403,
      body: { error: 'تم تعطيل صلاحية تحضير الطلاب وفقاً لإعدادات الصلاحيات في النظام' }
    };
  }

  if (col === 'archives' && Array.isArray(body)) {
    mergeAndSaveArchivesCollection(body, io);
    return { status: 200, body: { success: true } };
  }

  let payload = Array.isArray(body) ? body.filter((item: any) => item && item.isDeleted !== true) : body;
  if (col === 'permissions' && Array.isArray(payload)) {
    const { sanitized } = sanitizePermissionsForGeneralSupervisor(payload);
    payload = sanitized;
  }
  writeJsonAtomicForData(file, payload);
  io.emit('db-update', { collection: col, data: payload });
  if (col === 'cycles' && Array.isArray(payload)) {
    io.emit('cycles-update', { cycles: payload, serverCyclesInitialized: true });
  } else if (col === 'holidays' && Array.isArray(payload)) {
    io.emit('holidays-update', { holidays: payload, serverHolidaysInitialized: true });
  }
  return { status: 200, body: { success: true } };
}

/**
 * ينفذ المزامنة الجزئية (Delta PATCH) للإضافات والتعديلات والحذف دون فقدان تعديلات المستخدمين المتزامنين.
 */
export function patchCollectionDelta(rawCollection: string, user: any, body: any, io: SocketIOServer) {
  const col = rawCollection.replace(/[^a-z0-9_]/gi, '');
  const dbDir = getDbDir();
  const file = path.join(dbDir, `${col}.json`);
  const archivesSafetyBackupFile = getArchivesSafetyBackupFile();
  const { upserts = [], deletes = [], explicitArchiveDelete = false } = body || {};

  if (col === 'attendance' && !isViewPermittedForUser(user, 'attendance')) {
    return {
      status: 403,
      body: { error: 'تم تعطيل صلاحية تحضير الطلاب وفقاً لإعدادات الصلاحيات في النظام' }
    };
  }

  let currentData: any[] = [];
  if (col === 'archives') {
    currentData = readAndSelfHealArchives();
  } else if (fs.existsSync(file)) {
    try {
      currentData = JSON.parse(fs.readFileSync(file, 'utf8'));
    } catch (e) {
      console.warn(`[DB] Failed to parse ${file}, starting fresh.`);
    }
  }

  if (!Array.isArray(currentData)) {
    currentData = [];
  }

  const map = new Map(currentData.map((item: any) => [String(item.id), item]));
  const effectiveDeletes: string[] = [];

  for (const item of upserts) {
    if (item && item.id) {
      if (item.isDeleted === true) {
        map.delete(String(item.id));
        effectiveDeletes.push(String(item.id));
      } else {
        map.set(String(item.id), item);
      }
    }
  }

  if (col !== 'archives' || explicitArchiveDelete === true) {
    for (const id of deletes) {
      map.delete(String(id));
      effectiveDeletes.push(String(id));
    }
  }

  const finalData = Array.from(map.values()).filter((item: any) => item && item.isDeleted !== true);

  writeJsonAtomicForData(file, finalData);
  if (col === 'archives') {
    writeJsonAtomicForData(archivesSafetyBackupFile, finalData);
  }

  io.emit('db-update-delta', { collection: col, upserts, deletes: effectiveDeletes });
  if (col === 'cycles') {
    io.emit('cycles-update', { cycles: finalData, serverCyclesInitialized: true });
  } else if (col === 'holidays') {
    io.emit('holidays-update', { holidays: finalData, serverHolidaysInitialized: true });
  }
  return { status: 200, body: { success: true } };
}
