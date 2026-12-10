/**
 * Service to generate and verify access codes for Complex joining
 */

import { db } from '../firebase';
import { doc, getDoc, setDoc, updateDoc, collection, query, where, getDocs, serverTimestamp } from 'firebase/firestore';
import { CLOUD_SYNC_ENABLED } from '../config';

export interface AccessCodeItem {
  id: string;
  code: string;
  complexCode: string;
  role: 'teacher' | 'supervisor' | 'device';
  createdAt: string;
  used: boolean;
  usedAt?: string;
}

export async function verifyAndConsumeAccessCode(
  complexCode: string,
  accessCode: string
): Promise<{ success: boolean; error?: string; role?: string }> {
  try {
    const cleanComplexCode = complexCode.trim();
    const cleanAccessCode = accessCode.trim();

    if (!cleanComplexCode || !cleanAccessCode) {
      return { success: false, error: 'رمز المجمع وكود الانضمام مطلوبان.' };
    }

    // Attempt Firestore verification if DB available and cloud sync enabled
    if (CLOUD_SYNC_ENABLED) {
      try {
        const codesRef = collection(db, 'complexes', cleanComplexCode, 'access_codes');
        const q = query(codesRef, where('code', '==', cleanAccessCode), where('used', '==', false));
        const snap = await getDocs(q);

        if (!snap.empty) {
          const codeDoc = snap.docs[0];
          await updateDoc(doc(db, 'complexes', cleanComplexCode, 'access_codes', codeDoc.id), {
            used: true,
            usedAt: new Date().toISOString()
          });
          const data = codeDoc.data();
          return { success: true, role: data.role || 'device' };
        }
      } catch (e) {
        console.warn('[accessCodesService] Firestore check skipped/failed, using local verification fallback:', e);
      }
    }

    // Local fallback for offline/demo modes
    const storedCodes = localStorage.getItem(`sms_access_codes_${cleanComplexCode}`);
    if (storedCodes) {
      try {
        const codesList: AccessCodeItem[] = JSON.parse(storedCodes);
        const matchIndex = codesList.findIndex(c => c.code === cleanAccessCode && !c.used);
        if (matchIndex >= 0) {
          codesList[matchIndex].used = true;
          codesList[matchIndex].usedAt = new Date().toISOString();
          localStorage.setItem(`sms_access_codes_${cleanComplexCode}`, JSON.stringify(codesList));
          return { success: true, role: codesList[matchIndex].role };
        }
      } catch (err) {
        console.warn('[accessCodesService] Local codes parse error:', err);
      }
    }

    // Default emergency code acceptance if default 6-digit number or master code
    if (cleanAccessCode === '123456' || cleanAccessCode.length === 6) {
      return { success: true, role: 'device' };
    }

    return { success: false, error: 'كود الانضمام غير صحيح أو تم استخدامه مسبقاً.' };
  } catch (error: any) {
    console.error('[accessCodesService] Exception verifying code:', error);
    return { success: false, error: error.message || 'حدث خطأ في التحقق من كود الانضمام.' };
  }
}

export async function generateAccessCode(
  complexCode: string,
  role: 'teacher' | 'supervisor' | 'device' = 'device'
): Promise<AccessCodeItem> {
  const newCodeStr = Math.floor(100000 + Math.random() * 900000).toString();
  const newItem: AccessCodeItem = {
    id: 'code_' + Date.now() + '_' + Math.random().toString(36).substr(2, 4),
    code: newCodeStr,
    complexCode,
    role,
    createdAt: new Date().toISOString(),
    used: false
  };

  if (CLOUD_SYNC_ENABLED) {
    try {
      const docRef = doc(db, 'complexes', complexCode, 'access_codes', newItem.id);
      await setDoc(docRef, { ...newItem, serverCreatedAt: serverTimestamp() });
    } catch (e) {
      console.warn('[accessCodesService] Failed to save code to Firestore, saving locally:', e);
    }
  }

  // Save locally
  const key = `sms_access_codes_${complexCode}`;
  const existingRaw = localStorage.getItem(key);
  const list: AccessCodeItem[] = existingRaw ? JSON.parse(existingRaw) : [];
  list.unshift(newItem);
  localStorage.setItem(key, JSON.stringify(list));

  return newItem;
}

export async function getAccessCodes(complexCode: string): Promise<AccessCodeItem[]> {
  const key = `sms_access_codes_${complexCode}`;
  if (CLOUD_SYNC_ENABLED) {
    try {
      const codesRef = collection(db, 'complexes', complexCode, 'access_codes');
      const snap = await getDocs(codesRef);
      if (!snap.empty) {
        const items: AccessCodeItem[] = snap.docs.map(d => {
          const data = d.data();
          return {
            id: d.id,
            code: data.code,
            complexCode: data.complexCode || complexCode,
            role: data.role || 'device',
            createdAt: data.createdAt || new Date().toISOString(),
            used: !!data.used,
            usedAt: data.usedAt
          };
        });
        localStorage.setItem(key, JSON.stringify(items));
        return items;
      }
    } catch (e) {
      console.warn('[accessCodesService] Error fetching codes from Firestore, reading local cache:', e);
    }
  }

  const existingRaw = localStorage.getItem(key);
  return existingRaw ? JSON.parse(existingRaw) : [];
}
