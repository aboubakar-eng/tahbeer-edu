/**
 * Local Dirty Queue for End-of-Shift Cloud Batch Sync
 * Records dirty item IDs during daily operations so that clicking "رفع التعديلات ☁️"
 * batch uploads ONLY modified items to Firebase Firestore.
 */

export interface DirtyQueueItem {
  coll: string;
  collection: string;
  id: string;
  op?: 'upsert' | 'delete';
  timestamp: number;
}

const DIRTY_QUEUE_KEY = 'sms_dirty_queue';

export function getDirtyQueue(): DirtyQueueItem[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(DIRTY_QUEUE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (e) {
    return [];
  }
}

export function saveDirtyQueue(queue: DirtyQueueItem[]): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(DIRTY_QUEUE_KEY, JSON.stringify(queue));
  } catch (e) {}
}

export function markManyDirty(
  collectionName: string,
  items: (string | { id: string; op?: 'upsert' | 'delete' })[]
): void {
  if (!items || items.length === 0) return;
  const queue = getDirtyQueue();
  const map = new Map<string, DirtyQueueItem>();

  queue.forEach(item => {
    map.set(`${item.coll || item.collection}:${item.id}`, item);
  });

  items.forEach(item => {
    const id = typeof item === 'string' ? item : item.id;
    const op = typeof item === 'object' && item.op ? item.op : 'upsert';
    if (id) {
      map.set(`${collectionName}:${id}`, {
        coll: collectionName,
        collection: collectionName,
        id: String(id),
        op,
        timestamp: Date.now()
      });
    }
  });

  saveDirtyQueue(Array.from(map.values()));
}

export function removeDirtyItems(
  itemsToRemove: { coll?: string; collection?: string; id: string }[]
): void {
  if (!itemsToRemove || itemsToRemove.length === 0) return;
  const removeSet = new Set(
    itemsToRemove.map(i => `${i.coll || i.collection || ''}:${i.id}`)
  );
  const queue = getDirtyQueue().filter(
    item => !removeSet.has(`${item.coll || item.collection}:${item.id}`)
  );
  saveDirtyQueue(queue);
}

export function initDirtyQueueFromLocalCache(_collections?: string[]): void {
  // Utility hook
}
