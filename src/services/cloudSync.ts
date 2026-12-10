import { db } from '../firebase';
import { doc, getDocs, collection, writeBatch, setDoc, getDoc, query, where, serverTimestamp, Timestamp } from 'firebase/firestore';
import { apiFetch } from '../utils/api';
import { getComplexId, isComplexActive } from '../utils/complexManager';
import { getLocalCacheForCollection, setLocalCacheForCollection } from './offlineSyncQueue';
import { handleFirestoreError, isFirestoreQuotaExceeded } from './cloudDirectSync';
import { 
  getDirtyQueue, 
  removeDirtyItems, 
  initDirtyQueueFromLocalCache, 
  DirtyQueueItem 
} from './dirtyQueue';
import { CLOUD_SYNC_ENABLED } from '../config';

const COLLECTIONS = [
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
  'program_criteria',
  'program_participants',
  'program_records',
  'permissions'
];

const SYSTEM_SETTING_KEYS = [
  'sms_custom_periods',
  'sms_hidden_periods',
  'sms_custom_age_groups',
  'sms_hidden_age_groups',
  'sms_penalty_absence',
  'sms_penalty_late',
  'sms_penalty_mistake',
  'sms_penalty_excused',
  'sms_weight_academic',
  'sms_weight_attendance',
  'sms_weight_behavior',
  'sms_weight_memorization',
  'sms_weight_cumulative',
  'sms_weight_review',
  'sms_site_name',
  'sms_site_logo',
  'sms_sidebar_categories',
  'sms_academic_month_start_date',
  'sms_active_tracking_month',
  'sms_active_tracking_year',
  'sms_manual_tracking_enabled',
  'sms_whatsapp_instances',
  'sms_privacy_enabled',
  'sms_privacy_password',
  'sms_privacy_duration',
  'sms_circle_tracking_settings',
  'sms_tracking_mode'
];

function checkSyncAuthorization() {
  const directRole = localStorage.getItem('sms_user_role');
  if (directRole === 'admin' || directRole === 'supervisor') return;

  const userStr = localStorage.getItem('sms_logged_in_user');
  if (userStr) {
    try {
      const user = JSON.parse(userStr);
      if (user) {
        if (user.role === 'admin' || user.role === 'supervisor' || user.username === 'admin') {
          return;
        }
        if (user.role === 'teacher') {
          throw new Error('غير مصرح لك بإجراء عملية المزامنة. هذه الصلاحية للمشرفين فقط.');
        }
      }
    } catch (e: any) {
      if (e.message && e.message.includes('غير مصرح لك')) throw e;
    }
  }

  if (directRole === 'teacher') {
    throw new Error('غير مصرح لك بإجراء عملية المزامنة. هذه الصلاحية للمشرفين فقط.');
  }
}

function simpleHash(str: string): string {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = ((hash << 5) - hash) + str.charCodeAt(i);
    hash |= 0;
  }
  return hash.toString(36);
}

let isPushingInProgress = false;

/**
 * Independent push for system settings, user accounts, and academic calendar
 * Uses local hash signatures to skip writes if nothing changed.
 */
export async function pushSettings(force: boolean = false): Promise<boolean> {
  if (!CLOUD_SYNC_ENABLED) return true;
  const complexId = getComplexId();
  if (!complexId || !isComplexActive()) return false;

  const token = localStorage.getItem('sms_auth_token');
  const authHeaders: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
    'x-complex-id': complexId
  };

  const tasks: Promise<any>[] = [];
  let userAccountsCount = 0;
  let supervisorsCount = 1;

  // Task A: User Accounts Sync (with hash check)
  try {
    const usersRes = await apiFetch('/api/admin/users/export-for-sync', { headers: authHeaders });
    if (usersRes.ok) {
      const usersData = await usersRes.json();
      if (usersData && Array.isArray(usersData.accounts)) {
        userAccountsCount = usersData.accounts.length;
        supervisorsCount = Math.max(1, usersData.accounts.filter((a: any) => a.role === 'admin' || a.role === 'supervisor').length);

        const usersStr = JSON.stringify(usersData.accounts);
        const usersHash = simpleHash(usersStr);
        const prevUsersHash = localStorage.getItem('sms_users_hash');

        if (force || usersHash !== prevUsersHash) {
          tasks.push((async () => {
            const userBatches = [];
            let uBatch = writeBatch(db);
            let uCount = 0;

            for (const uAcc of usersData.accounts) {
              if (!uAcc.username) continue;
              const cleanUser = String(uAcc.username).trim().toLowerCase();
              const uDocRef = doc(db, 'complexes', complexId, 'user_accounts', cleanUser);
              const uPayload = {
                ...uAcc,
                complexId,
                cloudUpdatedAt: serverTimestamp()
              };
              uBatch.set(uDocRef, uPayload, { merge: true });
              uCount++;
              if (uCount >= 450) {
                userBatches.push(uBatch);
                uBatch = writeBatch(db);
                uCount = 0;
              }
            }
            if (uCount > 0) userBatches.push(uBatch);
            if (userBatches.length > 0) {
              await Promise.all(userBatches.map(b => b.commit()));
            }
            localStorage.setItem('sms_users_hash', usersHash);
          })());
        }
      }
    }
  } catch (e) {
    console.warn('[pushSettings] User accounts check failed:', e);
  }

  // Task B: System Settings Sync (with hash check)
  try {
    const settingsPayload: Record<string, string> = {};
    for (const key of SYSTEM_SETTING_KEYS) {
      const val = localStorage.getItem(key);
      if (val !== null) settingsPayload[key] = val;
    }
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && (k.startsWith('sms_circle_tracks_') || k.startsWith('sms_circle_settings_'))) {
        const v = localStorage.getItem(k);
        if (v !== null) settingsPayload[k] = v;
      }
    }

    if (Object.keys(settingsPayload).length > 0) {
      const settingsStr = JSON.stringify(settingsPayload);
      const settingsHash = simpleHash(settingsStr);
      const prevSettingsHash = localStorage.getItem('sms_settings_hash');

      if (force || settingsHash !== prevSettingsHash) {
        tasks.push((async () => {
          const settingsRef = doc(db, 'complexes', complexId, 'system_settings', 'default');
          await setDoc(settingsRef, { ...settingsPayload, complexId, updatedAt: serverTimestamp() }, { merge: true });
          localStorage.setItem('sms_settings_hash', settingsHash);
        })());
      }
    }
  } catch (e) {
    console.warn('[pushSettings] System settings check failed:', e);
  }

  // Task C: Academic Calendar Document (with hash check)
  const acadStart = localStorage.getItem('sms_academic_month_start_date');
  const acadMonth = localStorage.getItem('sms_active_tracking_month');
  const acadYear = localStorage.getItem('sms_active_tracking_year');
  const calStr = `${acadStart}_${acadMonth}_${acadYear}`;
  const calHash = simpleHash(calStr);
  const prevCalHash = localStorage.getItem('sms_calendar_hash');

  if (calStr !== '__' && (force || calHash !== prevCalHash)) {
    tasks.push((async () => {
      try {
        const calDocRef = doc(db, 'complexes', complexId, 'academic_calendar', 'current');
        await setDoc(calDocRef, {
          complexId,
          academicMonthStartDate: acadStart || null,
          activeTrackingMonth: acadMonth !== null && acadMonth !== '' ? Number(acadMonth) : null,
          activeTrackingYear: acadYear !== null && acadYear !== '' ? Number(acadYear) : null,
          updatedAt: serverTimestamp()
        }, { merge: true });
        localStorage.setItem('sms_calendar_hash', calHash);
      } catch (err) {
        console.warn('[pushSettings] Academic calendar update failed:', err);
      }
    })());
  }

  if (tasks.length > 0) {
    await Promise.allSettled(tasks);
  }

  // Update complex stats
  try {
    const complexDocRef = doc(db, 'complexes', complexId);
    await setDoc(complexDocRef, {
      id: complexId,
      name: localStorage.getItem('sms_site_name') || 'مجمع حلقات',
      status: 'active',
      academicSettings: {
        academicMonthStartDate: acadStart || null,
        activeTrackingMonth: acadMonth !== null && acadMonth !== '' ? Number(acadMonth) : null,
        activeTrackingYear: acadYear !== null && acadYear !== '' ? Number(acadYear) : null,
        updatedAt: new Date().toISOString()
      },
      lastSyncAt: serverTimestamp(),
      updatedAt: new Date().toISOString(),
      stats: {
        supervisorsCount,
        userAccountsCount,
        lastPushedAt: new Date().toISOString()
      }
    }, { merge: true });
  } catch (e) {}

  return true;
}

/**
 * 1. Ultra-Fast Dirty Queue Push (Delta Push)
 * - Reads dirty items queue from localStorage (sms_dirty_queue)
 * - Fetches ONLY dirty items from local DB/cache
 * - Batch writes to Firestore (< 1 sec)
 * - Removes synced items from queue ONLY after batch.commit() succeeds
 */
export async function pushToCloud(forcePushAll: boolean = false): Promise<boolean> {
  if (!CLOUD_SYNC_ENABLED) return true;
  if (isPushingInProgress) {
    console.info('[pushToCloud] Sync already in progress, skipping duplicate call.');
    return false;
  }

  checkSyncAuthorization();

  const complexId = getComplexId();
  if (!complexId || !isComplexActive()) {
    throw new Error('لم يتم تفعيل رمز المجمع لهذا النظام. يرجى تفعيل المجمع في الإعدادات أولاً لعزل بياناتك في السحابة.');
  }

  isPushingInProgress = true;

  try {
    initDirtyQueueFromLocalCache(COLLECTIONS);

    const dirtyQueue = getDirtyQueue();
    if (dirtyQueue.length === 0 && !forcePushAll) {
      console.info('[pushToCloud] Dirty queue is empty. No pending records to push.');
      return true;
    }

    const token = localStorage.getItem('sms_auth_token');
    const authHeaders: Record<string, string> = {
      'Content-Type': 'application/json',
      ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
      'x-complex-id': complexId
    };

    const itemsByColl = new Map<string, DirtyQueueItem[]>();
    for (const item of dirtyQueue) {
      if (!itemsByColl.has(item.coll)) {
        itemsByColl.set(item.coll, []);
      }
      itemsByColl.get(item.coll)!.push(item);
    }

    const committedDirtyItems: { coll: string; id: string }[] = [];
    const allBatchPromises: Promise<any>[] = [];
    const collectionSyncUpdates: { collName: string; pushedIds: string[] }[] = [];

    for (const collName of COLLECTIONS) {
      const dirtyItems = itemsByColl.get(collName) || [];
      if (dirtyItems.length === 0 && !forcePushAll) continue;

      let localData: any[] = [];
      let idsToFetch: string[] = [];

      if (!forcePushAll) {
        idsToFetch = dirtyItems.map(d => d.id);
        try {
          const idsQuery = idsToFetch.join(',');
          const res = await apiFetch(`/api/data/${collName}?ids=${encodeURIComponent(idsQuery)}`, { headers: authHeaders });
          if (res.ok) {
            localData = await res.json();
          }
        } catch (e) {}

        if (!Array.isArray(localData) || localData.length === 0) {
          const cached = getLocalCacheForCollection(collName);
          if (cached && Array.isArray(cached)) {
            const idsSet = new Set(idsToFetch);
            localData = cached.filter(item => idsSet.has(String(item.id)));
          }
        }
      } else {
        try {
          const res = await apiFetch(`/api/data/${collName}`, { headers: authHeaders });
          if (res.ok) localData = await res.json();
        } catch (e) {}
        if (!Array.isArray(localData) || localData.length === 0) {
          localData = getLocalCacheForCollection(collName) || [];
        }
      }

      if (!Array.isArray(localData)) localData = [];

      const localMap = new Map(localData.map(item => [String(item.id), item]));
      const pushedIds: string[] = [];

      let currentBatch = writeBatch(db);
      let operationCount = 0;

      for (const dirty of dirtyItems) {
        const docId = dirty.id;
        const docRef = doc(db, 'complexes', complexId, collName, docId);

        if (dirty.op === 'delete') {
          // 🔒 TASK 1 TOMBSTONE: Wipe document and set minimal tombstone without merge
          const tombstonePayload = {
            id: String(docId),
            complexId,
            isDeleted: true,
            deletedAt: serverTimestamp(),
            cloudUpdatedAt: serverTimestamp(),
          };
          currentBatch.set(docRef, tombstonePayload);
          operationCount++;
          pushedIds.push(docId);
          committedDirtyItems.push({ coll: collName, id: docId });
        } else {
          const item = localMap.get(docId);
          if (item) {
            const rawPayload = { ...item, complexId };
            delete rawPayload.syncStatus;
            const cleanPayload = JSON.parse(JSON.stringify(rawPayload));
            cleanPayload.cloudUpdatedAt = serverTimestamp();

            currentBatch.set(docRef, cleanPayload, { merge: true });
            operationCount++;
            pushedIds.push(docId);
            committedDirtyItems.push({ coll: collName, id: docId });
          }
        }

        if (operationCount >= 450) {
          allBatchPromises.push(currentBatch.commit());
          currentBatch = writeBatch(db);
          operationCount = 0;
        }
      }

      if (operationCount > 0) {
        allBatchPromises.push(currentBatch.commit());
      }

      if (pushedIds.length > 0) {
        collectionSyncUpdates.push({ collName, pushedIds });
      }
    }

    if (allBatchPromises.length > 0) {
      try {
        await Promise.all(allBatchPromises);
      } catch (err) {
        handleFirestoreError(err, 'pushToCloud batch commit');
        return false;
      }
    }

    // ON SUCCESSFUL COMMIT:
    removeDirtyItems(committedDirtyItems);

    for (const { collName, pushedIds } of collectionSyncUpdates) {
      const cached = getLocalCacheForCollection(collName);
      if (cached && Array.isArray(cached)) {
        const setIds = new Set(pushedIds);
        const updatedCache = cached.map(item => {
          if (setIds.has(String(item.id))) {
            const copy = { ...item };
            delete copy.syncStatus;
            return copy;
          }
          return item;
        });
        setLocalCacheForCollection(collName, updatedCache);
      }

      apiFetch(`/api/data/${collName}/mark-synced`, {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({ ids: pushedIds })
      }).catch(() => {});
    }

    pushSettings().catch(() => {});

    return true;
  } catch (error) {
    console.error('[pushToCloud] Error during sync:', error);
    throw error;
  } finally {
    isPushingInProgress = false;
  }
}

/**
 * 2. Delta Pull (Smart Download)
 * - Uses Watermark (sms_last_cloud_sync) to fetch only modified records
 * - Scoped exclusively to the current complex (complexes/{complexId}/{collName})
 * - If a local record is pending, ignores cloud record (local edit wins conflicts)
 * - Patches local database via PATCH endpoint
 * - If forceReplace is true, it acts as an emergency reset (fetches all from cloud and OVERWRITES local db).
 */
export async function pullFromCloud(forceReplace: boolean = false, ignoreWatermark: boolean = false) {
  if (!CLOUD_SYNC_ENABLED) return { success: true, count: 0, ignoredPendingCount: 0 };
  checkSyncAuthorization();

  const complexId = getComplexId();
  if (!complexId || !isComplexActive()) {
    throw new Error('لم يتم تفعيل رمز المجمع لهذا النظام. يرجى تفعيل المجمع في الإعدادات أولاً.');
  }

  try {
    const token = localStorage.getItem('sms_auth_token');
    const authHeaders: Record<string, string> = {
      'Content-Type': 'application/json',
      ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
      'x-complex-id': complexId
    };

    const watermarkStr = localStorage.getItem('sms_last_cloud_sync');
    let watermark: Date | null = null;
    if (watermarkStr) {
      const ts = new Date(watermarkStr).getTime();
      if (!isNaN(ts) && ts > 0) {
        watermark = new Date(ts);
      }
    }

    let maxProcessedTime = watermark ? watermark.getTime() : 0;
    let totalIgnoredPendingCount = 0;

    // 1. Collections (Isolated under complexes/{complexId}/{collName})
    for (const collName of COLLECTIONS) {
      // Get local data first to check for pending local edits
      const localRes = await apiFetch(`/api/data/${collName}`, { headers: authHeaders });
      let localData: any[] = [];
      if (localRes.ok) {
        try {
          localData = await localRes.json();
          if (!Array.isArray(localData)) localData = [];
        } catch (e) {
          localData = [];
        }
      }
      
      const localMap = new Map(localData.map(item => [String(item.id), item]));
      
      // 🔒 TENANT ISOLATION: Scoped under complexes/{complexId}/{collName}
      const colRef = collection(db, 'complexes', complexId, collName);
      let q = query(colRef);
      
      if (watermark && !forceReplace && !ignoreWatermark) {
        // Fetch only records modified after watermark using the new cloudUpdatedAt field
        q = query(colRef, where('cloudUpdatedAt', '>', Timestamp.fromDate(watermark)));
      }
      
      const snapshot = await getDocs(q);
      const remoteData = snapshot.docs.map(doc => doc.data());
      
      const upserts: any[] = [];
      const deletes: string[] = [];
      const deletedDirtyQueueItems: { coll: string; id: string }[] = [];
      
      for (const remoteItem of remoteData) {
        // Track the latest timestamp we've seen from Firebase to update our watermark
        if (remoteItem.cloudUpdatedAt && typeof remoteItem.cloudUpdatedAt.toDate === 'function') {
          const remoteTime = remoteItem.cloudUpdatedAt.toDate().getTime();
          if (remoteTime > maxProcessedTime) {
            maxProcessedTime = remoteTime;
          }
        } else if (remoteItem.updatedAt) {
           // Fallback to old string timestamps if cloudUpdatedAt is missing (legacy records)
           const fallbackTime = new Date(remoteItem.updatedAt).getTime();
           if (!isNaN(fallbackTime) && fallbackTime > maxProcessedTime) {
             maxProcessedTime = fallbackTime;
           }
        }

        const remoteId = String(remoteItem.id);
        const localItem = localMap.get(remoteId);
        
        // 🔒 TASK 1 REQUIREMENT: Document without isDeleted is treated as false
        const isDeleted = remoteItem.isDeleted === true;

        if (isDeleted) {
          // 🔒 CONFLICT RESOLUTION: Cloud delete wins over local pending!
          if (localItem && localItem.syncStatus === 'pending') {
            totalIgnoredPendingCount++;
          }
          deletedDirtyQueueItems.push({ coll: collName, id: remoteId });
          deletes.push(remoteId);
          continue;
        }

        // Conflict Resolution: Protect local pending edits for non-deleted records
        if (!forceReplace && localItem && localItem.syncStatus === 'pending') {
           // Skip! Local edit is pending and hasn't been pushed yet. It wins the conflict.
           continue;
        }

        // Prepare for local upsert
        remoteItem.syncStatus = 'synced';
        
        // Convert any firebase Timestamps back to serializable types before sending to local server
        if (remoteItem.cloudUpdatedAt && typeof remoteItem.cloudUpdatedAt.toDate === 'function') {
           remoteItem.cloudUpdatedAt = remoteItem.cloudUpdatedAt.toDate().toISOString();
        }

        upserts.push(remoteItem);
      }

      // 🔒 TASK 1 REQUIREMENT: Apply deletion to 3 places
      // 1) Server JSON file via POST or PATCH
      if (forceReplace) {
        // Emergency: Full Overwrite of the local collection with non-deleted remote data
        const res = await apiFetch(`/api/data/${collName}`, {
          method: 'POST',
          headers: authHeaders,
          body: JSON.stringify(upserts)
        });
        
        if (!res.ok) {
          console.warn(`Failed to replace ${collName} to local server during emergency pull`);
        }
      } else if (upserts.length > 0 || deletes.length > 0) {
        // Normal Delta: Patch local server with only the updated/new records and tombstone deletes
        const res = await apiFetch(`/api/data/${collName}`, {
          method: 'PATCH',
          headers: authHeaders,
          body: JSON.stringify({ upserts, deletes })
        });
        
        if (!res.ok) {
          console.warn(`Failed to patch downloaded ${collName} to local server`);
        }
      }

      // 2) Cache in localStorage (sms_cache_col_${collName})
      const cached = getLocalCacheForCollection(collName);
      if (cached && Array.isArray(cached)) {
        const deletesSet = new Set(deletes);
        const upsertsMap = new Map(upserts.map((u: any) => [String(u.id), u]));
        const updatedCache = cached
          .filter((item: any) => item && !deletesSet.has(String(item.id)))
          .map((item: any) => {
            const u = upsertsMap.get(String(item.id));
            return u ? { ...item, ...u, syncStatus: 'synced' } : item;
          });
        const currentCacheIds = new Set(updatedCache.map((item: any) => String(item.id)));
        for (const u of upserts) {
          if (!currentCacheIds.has(String(u.id))) {
            updatedCache.push(u);
          }
        }
        setLocalCacheForCollection(collName, updatedCache);
      }

      // 3) Dirty Queue (sms_dirty_queue)
      if (deletedDirtyQueueItems.length > 0) {
        removeDirtyItems(deletedDirtyQueueItems);
      }
    }

    // 2. User Accounts Pull (Isolated under complexes/{complexId}/user_accounts)
    try {
      const userColRef = collection(db, 'complexes', complexId, 'user_accounts');
      // Always pull all user accounts, ignoring watermark. They are small in size and critical for login.
      const uQuery = query(userColRef);

      const uSnapshot = await getDocs(uQuery);
      const remoteUserAccounts = uSnapshot.docs.map(d => d.data());

      if (remoteUserAccounts.length > 0 || forceReplace) {
        const cleanAccounts = remoteUserAccounts.map((acc: any) => {
          const item = { ...acc };
          if (item.cloudUpdatedAt && typeof item.cloudUpdatedAt.toDate === 'function') {
            const remoteTime = item.cloudUpdatedAt.toDate().getTime();
            if (remoteTime > maxProcessedTime) {
              maxProcessedTime = remoteTime;
            }
            item.cloudUpdatedAt = item.cloudUpdatedAt.toDate().toISOString();
          } else if (item.updatedAt) {
            const fallbackTime = new Date(item.updatedAt).getTime();
            if (!isNaN(fallbackTime) && fallbackTime > maxProcessedTime) {
              maxProcessedTime = fallbackTime;
            }
          }
          return item;
        });

        const importRes = await apiFetch('/api/admin/users/import-from-sync', {
          method: 'POST',
          headers: authHeaders,
          body: JSON.stringify({ accounts: cleanAccounts, forceReplace })
        });

        if (!importRes.ok) {
          console.warn('Failed to import user accounts to local server during pull');
        }
      }
    } catch (userPullErr) {
      console.warn('Could not pull user accounts from cloud:', userPullErr);
    }

    // 3. System Settings (Isolated under complexes/{complexId}/system_settings/default)
    const settingsRef = doc(db, 'complexes', complexId, 'system_settings', 'default');
    const settingsSnap = await getDoc(settingsRef);
    if (settingsSnap.exists()) {
      const remoteSettings = settingsSnap.data();
      for (const [key, val] of Object.entries(remoteSettings)) {
        if (key.startsWith('sms_') && typeof val === 'string') {
          localStorage.setItem(key, val);
        }
      }

      // Propagate academic calendar settings to local server and React state
      const acadStart = remoteSettings.sms_academic_month_start_date;
      const acadMonth = remoteSettings.sms_active_tracking_month;
      const acadYear = remoteSettings.sms_active_tracking_year;

      if (acadStart !== undefined || acadMonth !== undefined || acadYear !== undefined) {
        const acadPayload = {
          complexId,
          academicMonthStartDate: acadStart || null,
          activeTrackingMonth: acadMonth !== undefined && acadMonth !== '' ? Number(acadMonth) : null,
          activeTrackingYear: acadYear !== undefined && acadYear !== '' ? Number(acadYear) : null
        };

        if (typeof window !== 'undefined') {
          window.dispatchEvent(new CustomEvent('sms-academic-settings-updated', { detail: acadPayload }));
        }

        try {
          await apiFetch('/api/academic-settings', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', ...(complexId ? { 'x-complex-id': complexId } : {}) },
            body: JSON.stringify(acadPayload)
          });
        } catch (e) {}
      }

      // Propagate penalties & track weights to local server
      if (remoteSettings.sms_penalty_mistake !== undefined || remoteSettings.sms_weight_memorization !== undefined) {
        const penaltiesPayload = {
          complexId,
          penaltyMistake: remoteSettings.sms_penalty_mistake || '5',
          penaltyAbsence: remoteSettings.sms_penalty_absence || '5',
          penaltyLate: remoteSettings.sms_penalty_late || '2.5',
          penaltyExcused: remoteSettings.sms_penalty_excused || '0',
          weightAcademic: remoteSettings.sms_weight_academic || '60',
          weightAttendance: remoteSettings.sms_weight_attendance || '25',
          weightBehavior: remoteSettings.sms_weight_behavior || '15',
          weightMemorization: remoteSettings.sms_weight_memorization || '40',
          weightCumulative: remoteSettings.sms_weight_cumulative || '30',
          weightReview: remoteSettings.sms_weight_review || '30',
        };

        if (typeof window !== 'undefined') {
          window.dispatchEvent(new CustomEvent('sms-penalties-settings-updated', { detail: penaltiesPayload }));
        }

        try {
          await apiFetch('/api/penalties-settings', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', ...(complexId ? { 'x-complex-id': complexId } : {}) },
            body: JSON.stringify(penaltiesPayload)
          });
        } catch (e) {}
      }
    }
    
    // Update watermark so next pull is delta
    if (maxProcessedTime > 0) {
      localStorage.setItem('sms_last_cloud_sync', new Date(maxProcessedTime).toISOString());
    } else if (!watermark) {
      // If it was the first time and DB was completely empty
      localStorage.setItem('sms_last_cloud_sync', new Date().toISOString());
    }

    await new Promise(resolve => setTimeout(resolve, 500));
    return { success: true, ignoredPendingCount: totalIgnoredPendingCount };
  } catch (error) {
    console.error('Pull from Cloud failed:', error);
    throw error;
  }
}

export async function performCloudSync() {
  throw new Error("استخدم دالة pushToCloud أو pullFromCloud بشكل منفصل.");
}

/**
 * 🔒 TASK 1 REQUIREMENT:
 * Count Tombstones eligible for cleanup (older than given days, default 90).
 * Queries exclusively by `where('deletedAt', '<', cutoff)` - single field, no composite index required!
 */
export async function countTombstonesToCleanup(days: number = 90): Promise<{ count: number; breakdown: Record<string, number> }> {
  if (!CLOUD_SYNC_ENABLED) return { count: 0, breakdown: {} };
  checkSyncAuthorization();

  const complexId = getComplexId();
  if (!complexId || !isComplexActive()) {
    throw new Error('رمز المجمع غير مفعل لهذا النظام.');
  }

  const cutoff = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
  const cutoffTimestamp = Timestamp.fromDate(cutoff);

  let totalCount = 0;
  const breakdown: Record<string, number> = {};

  for (const collName of COLLECTIONS) {
    try {
      const colRef = collection(db, 'complexes', complexId, collName);
      // 🔒 Single-field query: NO composite index required!
      const q = query(colRef, where('deletedAt', '<', cutoffTimestamp));
      const snap = await getDocs(q);
      const count = snap.docs.length;
      breakdown[collName] = count;
      totalCount += count;
    } catch (e) {
      console.warn(`[countTombstonesToCleanup] Error checking collection ${collName}:`, e);
      breakdown[collName] = 0;
    }
  }

  return { count: totalCount, breakdown };
}

/**
 * 🔒 TASK 1 REQUIREMENT:
 * Permanently cleanup old Tombstones from Firebase (older than given days, default 90).
 * Queries exclusively by `where('deletedAt', '<', cutoff)` and batch-deletes in chunks of 450.
 * Should ONLY be triggered manually by the supervisor with explicit warning about quota consumption.
 */
export async function cleanupTombstones(days: number = 90): Promise<{ success: boolean; deletedCount: number }> {
  if (!CLOUD_SYNC_ENABLED) return { success: true, deletedCount: 0 };
  checkSyncAuthorization();

  const complexId = getComplexId();
  if (!complexId || !isComplexActive()) {
    throw new Error('رمز المجمع غير مفعل لهذا النظام.');
  }

  const cutoff = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
  const cutoffTimestamp = Timestamp.fromDate(cutoff);

  let totalDeleted = 0;
  let currentBatch = writeBatch(db);
  let operationCount = 0;

  for (const collName of COLLECTIONS) {
    try {
      const colRef = collection(db, 'complexes', complexId, collName);
      // 🔒 Single-field query: NO composite index required!
      const q = query(colRef, where('deletedAt', '<', cutoffTimestamp));
      const snap = await getDocs(q);

      for (const docSnap of snap.docs) {
        currentBatch.delete(docSnap.ref);
        operationCount++;
        totalDeleted++;

        if (operationCount >= 450) {
          await currentBatch.commit();
          currentBatch = writeBatch(db);
          operationCount = 0;
        }
      }
    } catch (e) {
      console.error(`[cleanupTombstones] Error cleaning collection ${collName}:`, e);
      throw e;
    }
  }

  if (operationCount > 0) {
    await currentBatch.commit();
  }

  return { success: true, deletedCount: totalDeleted };
}

/**
 * Force uploads ALL existing local data across all collections, system settings,
 * user accounts, and calendar settings to Firebase (Full Overwrite / Full Upload).
 */
export async function forceUploadAllToFirebase(): Promise<{ success: boolean; totalUploaded: number; collectionsCount: number }> {
  if (!CLOUD_SYNC_ENABLED) return { success: true, totalUploaded: 0, collectionsCount: 0 };
  checkSyncAuthorization();

  const complexId = getComplexId();
  if (!complexId || !isComplexActive()) {
    throw new Error('لم يتم تفعيل رمز المجمع لهذا النظام. يرجى تفعيل كود المجمع في إعدادات النظام أولاً لعزل بياناتك في السحابة.');
  }

  if (!db) {
    throw new Error('خدمة السحابة (Firebase) غير متصلة حالياً. تحقق من إعدادات الاتصال.');
  }

  const token = localStorage.getItem('sms_auth_token');
  const authHeaders: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
    'x-complex-id': complexId
  };

  let totalUploaded = 0;
  let collectionsCount = 0;
  const committedDirtyItems: { coll: string; id: string }[] = [];
  const batchPromises: Promise<any>[] = [];

  let currentBatch = writeBatch(db);
  let operationCount = 0;

  for (const collName of COLLECTIONS) {
    let localData: any[] = [];
    try {
      const res = await apiFetch(`/api/data/${collName}`, { headers: authHeaders });
      if (res.ok) {
        const json = await res.json();
        if (Array.isArray(json)) localData = json;
      }
    } catch (e) {}

    if (!Array.isArray(localData) || localData.length === 0) {
      localData = getLocalCacheForCollection(collName) || [];
    }

    if (!Array.isArray(localData) || localData.length === 0) continue;

    collectionsCount++;

    for (const item of localData) {
      if (!item || !item.id) continue;
      const docId = String(item.id);
      const docRef = doc(db, 'complexes', complexId, collName, docId);

      const rawPayload = { ...item, complexId };
      delete rawPayload.syncStatus;
      const cleanPayload = JSON.parse(JSON.stringify(rawPayload));
      cleanPayload.cloudUpdatedAt = serverTimestamp();

      currentBatch.set(docRef, cleanPayload, { merge: true });
      operationCount++;
      totalUploaded++;
      committedDirtyItems.push({ coll: collName, id: docId });

      if (operationCount >= 450) {
        batchPromises.push(currentBatch.commit());
        currentBatch = writeBatch(db);
        operationCount = 0;
      }
    }
  }

  if (operationCount > 0) {
    batchPromises.push(currentBatch.commit());
  }

  if (batchPromises.length > 0) {
    await Promise.all(batchPromises);
  }

  // Clear dirty items queue since everything was uploaded
  removeDirtyItems(committedDirtyItems);

  // Force push all system settings, user accounts, and academic calendar
  await pushSettings(true);

  return {
    success: true,
    totalUploaded,
    collectionsCount
  };
}
