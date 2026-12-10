/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { db } from '../firebase';
import { doc, getDoc, setDoc, onSnapshot, serverTimestamp } from 'firebase/firestore';
import { apiFetch } from '../utils/api';
import { getComplexId, isComplexActive } from '../utils/complexManager';
import { io as socketIO } from 'socket.io-client';
import { clearSchoolWeeksCache } from "../core/engines/calendar";
import { CLOUD_SYNC_ENABLED } from '../config';

export interface AcademicSettings {
  academicMonthStartDate?: string | null;
  activeTrackingMonth?: number | null;
  activeTrackingYear?: number | null;
  complexId?: string | null;
  updatedAt?: string;
}

let socketInstance: any = null;
function getSocket() {
  if (!socketInstance && typeof window !== 'undefined') {
    socketInstance = socketIO();
  }
  return socketInstance;
}

/**
 * Saves academic calendar settings to both Local Server (Laptop) and Firebase Firestore (Cloud),
 * ensuring complete tenant isolation per complex.
 */
export async function saveAcademicSettings(settings: AcademicSettings): Promise<void> {
  const rawComplexId = settings.complexId && settings.complexId !== 'default' ? settings.complexId : getComplexId();
  const complexId = rawComplexId && rawComplexId !== 'default' ? rawComplexId : null;
  
  // 1. Update localStorage immediately for instantaneous synchronous reads (date.ts, StatisticsView, etc.)
  if (settings.academicMonthStartDate !== undefined) {
    if (settings.academicMonthStartDate && settings.academicMonthStartDate.trim()) {
      localStorage.setItem('sms_academic_month_start_date', settings.academicMonthStartDate.trim());
    } else if (settings.academicMonthStartDate === null) {
      localStorage.removeItem('sms_academic_month_start_date');
    }
  }
  if (settings.activeTrackingMonth !== undefined && settings.activeTrackingMonth !== null) {
    localStorage.setItem('sms_active_tracking_month', String(settings.activeTrackingMonth));
  }
  if (settings.activeTrackingYear !== undefined && settings.activeTrackingYear !== null) {
    localStorage.setItem('sms_active_tracking_year', String(settings.activeTrackingYear));
  }

  // Invalidate school weeks cache so calculations immediately reflect the new date
  clearSchoolWeeksCache();

  // 2. Dispatch local window event so any listening React component updates immediately
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('sms-academic-settings-updated', { detail: settings }));
  }

  // 3. Persist to Local Server (Broadcasts to all LAN connected devices via Socket.IO)
  try {
    const token = localStorage.getItem('sms_auth_token');
    const res = await apiFetch('/api/academic-settings', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(complexId ? { 'x-complex-id': complexId } : {})
      },
      body: JSON.stringify({
        complexId: complexId || undefined,
        academicMonthStartDate: settings.academicMonthStartDate,
        activeTrackingMonth: settings.activeTrackingMonth,
        activeTrackingYear: settings.activeTrackingYear,
        explicitClear: settings.academicMonthStartDate === null
      })
    });
    if (res.ok) {
      const data = await res.json().catch(() => null);
      if (data && data.settings) {
        applySettingsToLocalStorage(data.settings);
      }
    }
  } catch (err) {
    console.warn('Could not save academic settings to local server:', err);
  }

  // 4. Persist to Cloud (Firebase Firestore) under the isolated complex collection (when CLOUD_SYNC_ENABLED)
  if (CLOUD_SYNC_ENABLED && complexId && isComplexActive()) {
    try {
      const nowIso = new Date().toISOString();
      
      // A. Write to complexes/{complexId}/system_settings/default
      const settingsDocRef = doc(db, 'complexes', complexId, 'system_settings', 'default');
      await setDoc(settingsDocRef, {
        sms_academic_month_start_date: settings.academicMonthStartDate || '',
        sms_active_tracking_month: settings.activeTrackingMonth !== undefined && settings.activeTrackingMonth !== null ? String(settings.activeTrackingMonth) : '',
        sms_active_tracking_year: settings.activeTrackingYear !== undefined && settings.activeTrackingYear !== null ? String(settings.activeTrackingYear) : '',
        complexId,
        updatedAt: serverTimestamp()
      }, { merge: true });

      // B. Write directly on the complex root document complexes/{complexId}
      const complexDocRef = doc(db, 'complexes', complexId);
      await setDoc(complexDocRef, {
        academicSettings: {
          academicMonthStartDate: settings.academicMonthStartDate || null,
          activeTrackingMonth: settings.activeTrackingMonth ?? null,
          activeTrackingYear: settings.activeTrackingYear ?? null,
          updatedAt: nowIso
        },
        updatedAt: nowIso
      }, { merge: true });

      // C. Write to dedicated sub-document complexes/{complexId}/academic_calendar/current
      const calendarDocRef = doc(db, 'complexes', complexId, 'academic_calendar', 'current');
      await setDoc(calendarDocRef, {
        complexId,
        academicMonthStartDate: settings.academicMonthStartDate || null,
        activeTrackingMonth: settings.activeTrackingMonth ?? null,
        activeTrackingYear: settings.activeTrackingYear ?? null,
        updatedAt: serverTimestamp()
      }, { merge: true });
    } catch (fireErr) {
      console.warn('Could not save academic settings to Firebase Firestore:', fireErr);
    }
  }
}

/**
 * Loads academic settings from server or cloud on startup.
 */
export async function loadAcademicSettings(targetComplexId?: string | null): Promise<AcademicSettings | null> {
  const rawComplexId = targetComplexId && targetComplexId !== 'default' ? targetComplexId : getComplexId();
  const complexId = rawComplexId && rawComplexId !== 'default' ? rawComplexId : null;
  
  // 1. Try local server first (fastest, authoritative for LAN connected devices)
  try {
    const res = await apiFetch(`/api/academic-settings?complexId=${encodeURIComponent(complexId || '')}`, {
      headers: {
        ...(complexId ? { 'x-complex-id': complexId } : {})
      }
    });
    if (res.ok) {
      const data = await res.json();
      if (data && data.settings && (data.settings.academicMonthStartDate !== null || data.settings.activeTrackingMonth !== null || data.settings.activeTrackingYear !== null)) {
        const s: AcademicSettings = {
          academicMonthStartDate: data.settings.academicMonthStartDate || null,
          activeTrackingMonth: data.settings.activeTrackingMonth !== null && data.settings.activeTrackingMonth !== undefined ? Number(data.settings.activeTrackingMonth) : null,
          activeTrackingYear: data.settings.activeTrackingYear !== null && data.settings.activeTrackingYear !== undefined ? Number(data.settings.activeTrackingYear) : null,
          complexId: data.complexId || complexId
        };
        applySettingsToLocalStorage(s);
        return s;
      }
    }
  } catch (err) {
    console.warn('Could not load academic settings from local server:', err);
  }

  // 2. If online and complex is active, fetch from Firebase Firestore (when CLOUD_SYNC_ENABLED)
  if (CLOUD_SYNC_ENABLED && complexId && isComplexActive()) {
    try {
      const calendarDocRef = doc(db, 'complexes', complexId, 'academic_calendar', 'current');
      const snap = await getDoc(calendarDocRef);
      if (snap.exists()) {
        const data = snap.data();
        const s: AcademicSettings = {
          academicMonthStartDate: data.academicMonthStartDate || null,
          activeTrackingMonth: data.activeTrackingMonth !== null && data.activeTrackingMonth !== undefined ? Number(data.activeTrackingMonth) : null,
          activeTrackingYear: data.activeTrackingYear !== null && data.activeTrackingYear !== undefined ? Number(data.activeTrackingYear) : null,
          complexId
        };
        applySettingsToLocalStorage(s);
        return s;
      }

      // Fallback: Check complexes/{complexId}
      const compDocRef = doc(db, 'complexes', complexId);
      const compSnap = await getDoc(compDocRef);
      if (compSnap.exists() && compSnap.data()?.academicSettings) {
        const cloudSettings = compSnap.data().academicSettings;
        const s: AcademicSettings = {
          academicMonthStartDate: cloudSettings.academicMonthStartDate || null,
          activeTrackingMonth: cloudSettings.activeTrackingMonth !== null && cloudSettings.activeTrackingMonth !== undefined ? Number(cloudSettings.activeTrackingMonth) : null,
          activeTrackingYear: cloudSettings.activeTrackingYear !== null && cloudSettings.activeTrackingYear !== undefined ? Number(cloudSettings.activeTrackingYear) : null,
          complexId
        };
        applySettingsToLocalStorage(s);
        return s;
      }
    } catch (fireErr) {
      console.warn('Could not load academic settings from Firebase:', fireErr);
    }
  }

  return null;
}

function applySettingsToLocalStorage(s: AcademicSettings) {
  if (s.academicMonthStartDate && s.academicMonthStartDate.trim()) {
    localStorage.setItem('sms_academic_month_start_date', s.academicMonthStartDate.trim());
  }
  if (s.activeTrackingMonth !== undefined && s.activeTrackingMonth !== null) {
    localStorage.setItem('sms_active_tracking_month', String(s.activeTrackingMonth));
  }
  if (s.activeTrackingYear !== undefined && s.activeTrackingYear !== null) {
    localStorage.setItem('sms_active_tracking_year', String(s.activeTrackingYear));
  }
  clearSchoolWeeksCache();
}

/**
 * Subscribes to real-time changes from both Socket.IO (Local Server LAN) and Firestore (Cloud).
 */
export function subscribeToAcademicSettings(
  onUpdate: (settings: AcademicSettings) => void
): () => void {
  // A. Socket.IO listener for LAN devices connected to host laptop
  const socket = getSocket();
  const handleSocketUpdate = (data: any) => {
    const currentComplexId = getComplexId();
    if (!data.complexId || data.complexId === 'default' || !currentComplexId || data.complexId === currentComplexId) {
      const s: AcademicSettings = {
        academicMonthStartDate: data.academicMonthStartDate || null,
        activeTrackingMonth: data.activeTrackingMonth !== null && data.activeTrackingMonth !== undefined ? Number(data.activeTrackingMonth) : null,
        activeTrackingYear: data.activeTrackingYear !== null && data.activeTrackingYear !== undefined ? Number(data.activeTrackingYear) : null,
        complexId: data.complexId
      };
      applySettingsToLocalStorage(s);
      onUpdate(s);
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('sms-academic-settings-updated', { detail: s }));
      }
    }
  };

  if (socket) {
    socket.on('academic-settings-update', handleSocketUpdate);
  }

  // B. Firestore onSnapshot listener for Cloud sync (only when CLOUD_SYNC_ENABLED)
  let unsubFirestore: (() => void) | null = null;
  const currentComplexId = getComplexId();
  if (CLOUD_SYNC_ENABLED && currentComplexId && isComplexActive()) {
    try {
      const calendarDocRef = doc(db, 'complexes', currentComplexId, 'academic_calendar', 'current');
      unsubFirestore = onSnapshot(calendarDocRef, (snap) => {
        if (snap.exists()) {
          const data = snap.data();
          const s: AcademicSettings = {
            academicMonthStartDate: data.academicMonthStartDate || null,
            activeTrackingMonth: data.activeTrackingMonth !== null && data.activeTrackingMonth !== undefined ? Number(data.activeTrackingMonth) : null,
            activeTrackingYear: data.activeTrackingYear !== null && data.activeTrackingYear !== undefined ? Number(data.activeTrackingYear) : null,
            complexId: currentComplexId
          };
          applySettingsToLocalStorage(s);
          onUpdate(s);
        }
      }, (err) => {
        console.warn('Firestore academic calendar snapshot error:', err);
      });
    } catch (e) {
      console.warn('Failed to attach Firestore academic listener:', e);
    }
  }

  // Return cleanup function
  return () => {
    if (socket) {
      socket.off('academic-settings-update', handleSocketUpdate);
    }
    if (unsubFirestore) {
      unsubFirestore();
    }
  };
}
