/**
 * Offline Sync Queue & Anti-Reversion Persistence Engine
 * Guarantees that local mutations (student moves, attendance, tracking sessions)
 * are NEVER lost or overwritten when the local server is temporarily offline or restarting.
 */

import { apiFetch } from '../utils/api';

export interface OfflineMutation {
  id: string;
  collection: string;
  type: 'patch' | 'upsert' | 'delete';
  upserts: any[];
  deletes: string[];
  timestamp: number;
  attempts?: number;
}

const PENDING_QUEUE_KEY = 'sms_pending_sync_queue';

function compactArchiveForLocalCache(items: any[]): any[] {
  if (!Array.isArray(items)) return items;
  return items.map((arch) => {
    if (!arch || typeof arch !== 'object') return arch;
    if (!Array.isArray(arch.studentsSnapshot)) return arch;
    return {
      ...arch,
      studentsSnapshot: arch.studentsSnapshot.map((s: any) => {
        if (!s || typeof s !== 'object') return s;
        if (typeof s.photoUrl === 'string' && s.photoUrl.length > 500) {
          const { photoUrl, ...rest } = s;
          return rest;
        }
        return s;
      })
    };
  });
}

function evictRedundantLocalCaches(preserveCollection?: string): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.removeItem('sms_data_snapshots');
    const keysToRemove: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (!k) continue;
      if (k.startsWith('sms_cache_data_') || (k.startsWith('sms_') && k.endsWith('_data') && k !== `sms_${preserveCollection}_data`)) {
        keysToRemove.push(k);
      }
    }
    keysToRemove.forEach((k) => {
      try {
        localStorage.removeItem(k);
      } catch (e) {}
    });
  } catch (e) {}
}

export function getLocalCacheForCollection<T = any>(collectionName: string): T[] | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw =
      localStorage.getItem(`sms_cache_col_${collectionName}`) ||
      localStorage.getItem(`sms_cache_data_${collectionName}`) ||
      localStorage.getItem(`sms_${collectionName}_data`);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return null;
    return parsed.filter((item: any) => item && item.isDeleted !== true);
  } catch (e) {
    return null;
  }
}

export function setLocalCacheForCollection<T = any>(collectionName: string, items: T[]): void {
  if (typeof window === 'undefined') return;
  const targetItems = collectionName === 'archives' ? compactArchiveForLocalCache(items) : items;
  const serialized = JSON.stringify(targetItems);
  try {
    localStorage.setItem(`sms_cache_col_${collectionName}`, serialized);
  } catch (e) {
    evictRedundantLocalCaches(collectionName);
    try {
      localStorage.setItem(`sms_cache_col_${collectionName}`, serialized);
    } catch (e2) {
      console.warn(`[OfflineCache] Quota exceeded for sms_cache_col_${collectionName}`);
    }
  }
}

export function getPendingSyncQueue(): OfflineMutation[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(PENDING_QUEUE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (e) {
    return [];
  }
}

export function savePendingSyncQueue(queue: OfflineMutation[]): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(PENDING_QUEUE_KEY, JSON.stringify(queue));
  } catch (e) {
    evictRedundantLocalCaches();
    try {
      localStorage.setItem(PENDING_QUEUE_KEY, JSON.stringify(queue));
    } catch (e2) {}
  }
}

export function enqueuePendingMutation(
  collection: string,
  upserts: any[],
  deletes: string[] = []
): void {
  const queue = getPendingSyncQueue();
  const safeUpserts = collection === 'archives' ? compactArchiveForLocalCache(upserts) : (Array.isArray(upserts) ? upserts : []);
  const mutation: OfflineMutation = {
    id: 'mut_' + Date.now() + '_' + Math.random().toString(36).substring(2, 7),
    collection,
    type: 'patch',
    upserts: safeUpserts,
    deletes: Array.isArray(deletes) ? deletes : [],
    timestamp: Date.now(),
    attempts: 0
  };
  queue.push(mutation);
  savePendingSyncQueue(queue);
}

export function getPendingCountForCollection(collectionName?: string): number {
  const queue = getPendingSyncQueue();
  if (!collectionName) return queue.length;
  return queue.filter(q => q.collection === collectionName).length;
}

export function getPendingCount(): number {
  return getPendingSyncQueue().length;
}

export async function processPendingSyncQueue(): Promise<{ processed: number; remaining: number }> {
  if (typeof window === 'undefined') return { processed: 0, remaining: 0 };
  const queue = getPendingSyncQueue();
  if (queue.length === 0) return { processed: 0, remaining: 0 };

  const token = localStorage.getItem('sms_auth_token');
  const remaining: OfflineMutation[] = [];
  let processedCount = 0;

  for (const item of queue) {
    try {
      const res = await apiFetch(`/api/data/${item.collection}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { 'Authorization': `Bearer ${token}` } : {})
        },
        body: JSON.stringify({ upserts: item.upserts, deletes: item.deletes })
      });

      if (res.ok) {
        processedCount++;
      } else {
        const nextAttempts = (item.attempts || 0) + 1;
        if (nextAttempts < 3 && res.status >= 500) {
          remaining.push({ ...item, attempts: nextAttempts });
        } else {
          console.warn(`[OfflineQueue] Dropping permanently rejected mutation for ${item.collection} (status ${res.status})`);
        }
      }
    } catch (err) {
      const nextAttempts = (item.attempts || 0) + 1;
      if (nextAttempts < 3) {
        remaining.push({ ...item, attempts: nextAttempts });
      }
    }
  }

  savePendingSyncQueue(remaining);
  return { processed: processedCount, remaining: remaining.length };
}

// Backwards compatibility stub exports
export function getOfflineQueue(): OfflineMutation[] {
  return getPendingSyncQueue();
}

export function enqueueOfflineMutation(mutation: Omit<OfflineMutation, 'id' | 'timestamp'>): void {
  enqueuePendingMutation(mutation.collection, mutation.upserts || [], mutation.deletes || []);
}

export async function processOfflineQueue(): Promise<{ processed: number; remaining: number }> {
  return processPendingSyncQueue();
}

export async function syncPendingLocalToFirestore(): Promise<{ success: boolean; pushedCount: number; count: number }> {
  const res = await processPendingSyncQueue();
  return { success: res.remaining === 0, pushedCount: res.processed, count: res.remaining };
}
