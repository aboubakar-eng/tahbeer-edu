import { initializeApp } from 'firebase/app';
import { getFirestore, doc, getDoc, setDoc, updateDoc, deleteDoc, increment, onSnapshot, collection, getDocs } from 'firebase/firestore';
import { CLOUD_SYNC_ENABLED } from './config';

export const FIREBASE_ENABLED = CLOUD_SYNC_ENABLED;

const firebaseConfig = {
  apiKey: import.meta.env?.VITE_FIREBASE_API_KEY || "local-mode-disabled",
  authDomain: import.meta.env?.VITE_FIREBASE_AUTH_DOMAIN || "localhost",
  projectId: import.meta.env?.VITE_FIREBASE_PROJECT_ID || "local-tahbeer",
  storageBucket: import.meta.env?.VITE_FIREBASE_STORAGE_BUCKET || "local-tahbeer.appspot.com",
  messagingSenderId: import.meta.env?.VITE_FIREBASE_MESSAGING_SENDER_ID || "000000000000",
  appId: import.meta.env?.VITE_FIREBASE_APP_ID || "1:000000000000:web:000000000000"
};

// Initialize Firebase App
const app = initializeApp(firebaseConfig);

// Initialize Firestore Database instance
export const db = getFirestore(app);

/**
 * Helper function to fetch a parent report by its unique token from Firestore
 * Collection name: 'parent_reports'
 */
export async function getParentReportByToken(token: string) {
  if (!FIREBASE_ENABLED || !token) return null;
  try {
    const docRef = doc(db, 'parent_reports', token);
    const docSnap = await getDoc(docRef);
    if (docSnap.exists()) {
      return docSnap.data();
    } else {
      console.warn('No such report snapshot found in Firestore for token:', token);
      return null;
    }
  } catch (error) {
    console.error('Error fetching parent report from Firestore:', error);
    throw error;
  }
}

/**
 * Helper function to upload/sync a parent report snapshot object to Firestore
 * Collection name: 'parent_reports', Document ID: linkPayload.token
 */
export async function uploadReportToFirestore(linkPayload: any) {
  if (!FIREBASE_ENABLED) return true;
  if (!linkPayload || !linkPayload.token) {
    throw new Error('بيانات التقرير أو رمز التوكن غير متوفرة للرفع السحابي');
  }
  try {
    const docRef = doc(db, 'parent_reports', linkPayload.token);

    const activeComplexId = typeof window !== 'undefined' ? (localStorage.getItem('sms_complex_id') || null) : null;

    // Sanitize data object to eliminate any `undefined` values that Firestore setDoc rejects
    const rawData = {
      ...linkPayload,
      ...(activeComplexId ? { complexId: activeComplexId } : {}),
      syncedAt: new Date().toISOString()
    };
    const sanitizedData = JSON.parse(JSON.stringify(rawData));

    // Direct merge write to avoid unnecessary pre-read (saves 1 Firestore Read per upload)
    await setDoc(docRef, sanitizedData, { merge: true });

    // Also write to isolated tenant path if complexId is active
    if (activeComplexId) {
      try {
        const isolatedRef = doc(db, 'complexes', activeComplexId, 'parent_reports', linkPayload.token);
        await setDoc(isolatedRef, sanitizedData, { merge: true });
      } catch (err) {
        console.warn('Could not save to isolated complex parent_reports:', err);
      }
    }

    return true;
  } catch (error: any) {
    console.error('Error uploading parent report to Firestore:', error);
    throw new Error(error.message || 'فشل في رفع التقرير إلى قاعدة بيانات Firebase');
  }
}

/**
 * Helper function to fetch all parent reports from Firestore (to merge view stats)
 */
export async function getAllParentReportsFromFirestore(): Promise<Record<string, any>> {
  if (!FIREBASE_ENABLED) return {};
  try {
    const colRef = collection(db, 'parent_reports');
    const snap = await getDocs(colRef);
    const map: Record<string, any> = {};
    snap.forEach((d) => {
      map[d.id] = d.data();
    });
    return map;
  } catch (err) {
    console.warn('Could not fetch all reports from Firestore:', err);
    return {};
  }
}

/**
 * Record a report view/open event directly in Firestore doc
 */
export async function recordReportOpenInFirestore(token: string) {
  if (!FIREBASE_ENABLED || !token) return;
  try {
    const docRef = doc(db, 'parent_reports', token);
    await updateDoc(docRef, {
      clickCount: increment(1),
      lastOpenedAt: new Date().toISOString()
    });
  } catch (err) {
    try {
      const docRef = doc(db, 'parent_reports', token);
      await setDoc(docRef, {
        clickCount: increment(1),
        lastOpenedAt: new Date().toISOString()
      }, { merge: true });
    } catch (e) {
      console.warn('Could not record open event in Firestore:', e);
    }
  }
}

/**
 * Update link status (active/inactive) in Firestore
 */
export async function updateReportStatusInFirestore(token: string, status: 'active' | 'inactive') {
  if (!FIREBASE_ENABLED || !token) return;
  try {
    const docRef = doc(db, 'parent_reports', token);
    await setDoc(docRef, { status, updatedAt: new Date().toISOString() }, { merge: true });
  } catch (err) {
    console.warn('Could not update status in Firestore:', err);
  }
}

/**
 * Update link expiry date in Firestore
 */
export async function updateReportExpiryInFirestore(token: string, expiryDate: string) {
  if (!FIREBASE_ENABLED || !token) return;
  try {
    const docRef = doc(db, 'parent_reports', token);
    await setDoc(docRef, { expiryDate, updatedAt: new Date().toISOString() }, { merge: true });
  } catch (err) {
    console.warn('Could not update expiry in Firestore:', err);
  }
}

/**
 * Delete link from Firestore
 */
export async function deleteReportFromFirestore(token: string) {
  if (!FIREBASE_ENABLED || !token) return;
  try {
    const docRef = doc(db, 'parent_reports', token);
    await deleteDoc(docRef);
  } catch (err) {
    console.warn('Could not delete report from Firestore:', err);
  }
}

/**
 * Collection-wide real-time listener disabled to prevent Firestore read/write quota depletion.
 * Returns a no-op cleanup function.
 */
export function subscribeAllParentReportsFromFirestore(
  _onData: (reportsMap: Record<string, any>) => void
) {
  // Disabled to prevent open stream consumption on entire collection
  return () => {};
}

/**
 * Subscribe in real-time to updates for a parent report token.
 */
export function subscribeParentReportByToken(
  token: string,
  onData: (data: any) => void,
  onError?: (err: any) => void
) {
  if (!FIREBASE_ENABLED || !token) return () => {};
  try {
    const docRef = doc(db, 'parent_reports', token);
    return onSnapshot(
      docRef,
      (docSnap) => {
        if (docSnap.exists()) {
          onData(docSnap.data());
        } else {
          onData(null);
        }
      },
      (err) => {
        console.error('Real-time listener error:', err);
        if (onError) onError(err);
      }
    );
  } catch (err) {
    console.error('Failed to subscribe to Firestore:', err);
    if (onError) onError(err);
    return () => {};
  }
}

export default app;
