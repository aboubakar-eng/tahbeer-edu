/**
 * Cloud Direct Sync and Error Handling Utilities
 * Firebase Cloud Listener disabled to enforce Manual Bridge Only architecture.
 */

import { db } from '../firebase';
import { collection, doc, writeBatch } from 'firebase/firestore';
import { CLOUD_SYNC_ENABLED } from '../config';

export function handleFirestoreError(error: any, context?: string): void {
  console.warn(`[CloudDirectSync Error] ${context ? context + ': ' : ''}`, error?.message || error);
}

export function isFirestoreQuotaExceeded(error: any): boolean {
  if (!error) return false;
  const msg = (error.message || error.toString() || '').toLowerCase();
  return msg.includes('quota') || msg.includes('resource-exhausted') || msg.includes('429');
}

export function isCloudWebMode(): boolean {
  if (!CLOUD_SYNC_ENABLED || typeof window === 'undefined') return false;
  return localStorage.getItem('sms_cloud_web_mode') === 'true';
}

export async function saveCollectionDirectToCloud(
  collectionName: string,
  items: any[],
  deletes?: string[]
): Promise<boolean> {
  if (!CLOUD_SYNC_ENABLED) return false;
  try {
    if (!db) return false;

    const batch = writeBatch(db);
    const colRef = collection(db, collectionName);

    if (Array.isArray(items)) {
      items.forEach(item => {
        if (item && item.id) {
          const docRef = doc(colRef, String(item.id));
          batch.set(docRef, item, { merge: true });
        }
      });
    }

    if (Array.isArray(deletes)) {
      deletes.forEach(id => {
        if (id) {
          const docRef = doc(colRef, String(id));
          batch.delete(docRef);
        }
      });
    }

    await batch.commit();
    return true;
  } catch (err) {
    handleFirestoreError(err, `saveCollectionDirectToCloud (${collectionName})`);
    return false;
  }
}

/**
 * Cloud direct realtime listener disabled permanently.
 * Firebase acts ONLY as a manual data bridge when user clicks manual push/pull buttons.
 * Returns a no-op cleanup function.
 */
export function listenToCollectionDirectFromCloud<T = any>(
  _collectionName: string,
  _callback: (items: T[]) => void
): () => void {
  return () => {};
}
