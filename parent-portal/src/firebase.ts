import { initializeApp } from 'firebase/app';
import { getFirestore, doc, getDoc, updateDoc, setDoc, increment, onSnapshot } from 'firebase/firestore';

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
 * Record a report open event in Firestore (increments clickCount & updates lastOpenedAt)
 */
export async function recordReportOpenInFirestore(token: string) {
  if (!token || token === 'demo' || token === 'preview') return;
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
 * Fetch a parent report once by token
 */
export async function getParentReportByToken(token: string) {
  if (!token) return null;
  try {
    const docRef = doc(db, 'parent_reports', token);
    const docSnap = await getDoc(docRef);
    if (docSnap.exists()) {
      return docSnap.data();
    } else {
      console.warn('No report found in Firestore for token:', token);
      return null;
    }
  } catch (error) {
    console.error('Error fetching report from Firestore:', error);
    throw error;
  }
}

/**
 * Subscribe in real-time to updates for a parent report token.
 * Fires callback whenever admin publishes updates to the current academic month or student report.
 */
export function subscribeParentReportByToken(
  token: string,
  onData: (data: any) => void,
  onError?: (err: any) => void
) {
  if (!token) return () => {};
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
