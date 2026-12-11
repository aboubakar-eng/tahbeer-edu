/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { db } from '../firebase';
import { doc, setDoc, getDoc, updateDoc, onSnapshot, serverTimestamp, collection, query, where, getDocs, deleteDoc } from 'firebase/firestore';
import { apiFetch } from './api';
import { ComplexInfo, ComplexFeatures, ComplexPlanTier, ComplexRegistrationRequest } from '../types';
import { CLOUD_SYNC_ENABLED } from '../config';

export const DEFAULT_PLAN_FEATURES: Record<ComplexPlanTier, ComplexFeatures> = {
  basic: {
    smartTracking: false,
    parentPortal: false,
    whatsappGateway: false,
    expensesManagement: false,
    groupChallenges: false,
    advancedReports: false,
  },
  pro: {
    smartTracking: true,
    parentPortal: true,
    whatsappGateway: false,
    expensesManagement: false,
    groupChallenges: true,
    advancedReports: true,
  },
  enterprise: {
    smartTracking: true,
    parentPortal: true,
    whatsappGateway: true,
    expensesManagement: true,
    groupChallenges: true,
    advancedReports: true,
  },
};

const STORAGE_KEY_COMPLEX_ID = 'sms_complex_id';
const STORAGE_KEY_COMPLEX_STATUS = 'sms_complex_status';
const STORAGE_KEY_COMPLEX_ACTIVATED_AT = 'sms_complex_activated_at';
const STORAGE_KEY_COMPLEX_PLAN = 'sms_complex_plan';
const STORAGE_KEY_COMPLEX_FEATURES = 'sms_complex_features';
const STORAGE_KEY_SUBSCRIPTION_EXPIRES_AT = 'sms_subscription_expires_at';
const STORAGE_KEY_IS_TRIAL = 'sms_is_trial';
const STORAGE_KEY_SUPERVISOR_NAME = 'sms_supervisor_name';
const STORAGE_KEY_SUPERVISOR_PHONE = 'sms_supervisor_phone';
const STORAGE_KEY_LAST_VERIFIED_TIME = 'sms_last_verified_system_time';
const STORAGE_KEY_DEVICE_FINGERPRINT = 'sms_device_fingerprint';
const STORAGE_KEY_SUSPENSION_REASON = 'sms_complex_suspension_reason';
export const STORAGE_KEY_EXPLICITLY_UNLINKED = 'sms_explicitly_unlinked';

/**
 * Generates or retrieves a persistent, stable device fingerprint for this host machine.
 */
export function getDeviceFingerprint(): string {
  if (typeof window === 'undefined') return 'server';
  let fp = localStorage.getItem(STORAGE_KEY_DEVICE_FINGERPRINT);
  if (!fp) {
    const rawData = [
      navigator.userAgent || '',
      screen?.width || 0,
      screen?.height || 0,
      navigator.language || '',
      navigator.hardwareConcurrency || 2,
      Date.now().toString(36),
      Math.random().toString(36).substring(2, 9)
    ].join('###');

    // Create a compact stable hash
    let hash = 0;
    for (let i = 0; i < rawData.length; i++) {
      hash = (hash << 5) - hash + rawData.charCodeAt(i);
      hash |= 0;
    }
    fp = `dev_${Math.abs(hash).toString(36)}_${Date.now().toString(36)}`;
    localStorage.setItem(STORAGE_KEY_DEVICE_FINGERPRINT, fp);
  }
  return fp;
}

/**
 * Checks if the current device or phone number is in the blacklisted devices registry.
 */
export async function checkIfDeviceBanned(phone?: string): Promise<{ banned: boolean; reason?: string }> {
  if (!CLOUD_SYNC_ENABLED) return { banned: false };
  const fp = getDeviceFingerprint();
  try {
    // 1. Check by fingerprint
    const fpRef = doc(db, 'complexes_blacklist', fp);
    const fpSnap = await getDoc(fpRef);
    if (fpSnap.exists()) {
      const data = fpSnap.data();
      return { banned: true, reason: data.reason || 'تم حظر هذا الجهاز من تقديم طلبات جديدة من قبل الإدارة.' };
    }

    // 2. Check by phone number if provided
    if (phone && phone.trim()) {
      const cleanPhone = phone.trim().replace(/\D/g, '');
      const phoneRef = doc(db, 'complexes_blacklist', `phone_${cleanPhone}`);
      const phoneSnap = await getDoc(phoneRef);
      if (phoneSnap.exists()) {
        const data = phoneSnap.data();
        return { banned: true, reason: data.reason || 'تم حظر رقم الجوال هذا من تقديم طلبات جديدة.' };
      }
    }
  } catch (err) {
    console.warn('Could not check blacklist status from Firebase:', err);
  }
  return { banned: false };
}

/**
 * Retrieves the currently active complex ID.
 */
export function getComplexId(): string | null {
  if (typeof window === 'undefined') return null;
  if (localStorage.getItem(STORAGE_KEY_EXPLICITLY_UNLINKED) === 'true') return null;
  return localStorage.getItem(STORAGE_KEY_COMPLEX_ID) || null;
}

/**
 * Retrieves the activation status of the complex.
 */
export function getComplexStatus(): 'active' | 'inactive' | 'pending_approval' | 'suspended' {
  if (typeof window === 'undefined') return 'inactive';
  if (localStorage.getItem(STORAGE_KEY_EXPLICITLY_UNLINKED) === 'true') return 'inactive';
  const status = localStorage.getItem(STORAGE_KEY_COMPLEX_STATUS);
  if (status === 'active' || status === 'pending_approval' || status === 'suspended') {
    return status;
  }
  return 'inactive';
}

/**
 * Retrieves the current plan tier of the complex.
 */
export function getComplexPlan(): ComplexPlanTier {
  if (typeof window === 'undefined') return 'enterprise';
  const p = localStorage.getItem(STORAGE_KEY_COMPLEX_PLAN);
  if (p === 'basic' || p === 'pro' || p === 'enterprise') return p;
  return 'enterprise';
}

/**
 * Retrieves the local features map for the complex.
 */
export function getComplexFeatures(): ComplexFeatures {
  const defaultFeatures = DEFAULT_PLAN_FEATURES[getComplexPlan()];
  if (typeof window === 'undefined') return defaultFeatures;
  try {
    const raw = localStorage.getItem(STORAGE_KEY_COMPLEX_FEATURES);
    if (raw) {
      return { ...defaultFeatures, ...JSON.parse(raw) };
    }
  } catch (e) {}
  return defaultFeatures;
}

/**
 * Retrieves the subscription expiration date (ISO string YYYY-MM-DD).
 */
export function getSubscriptionExpiresAt(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem(STORAGE_KEY_SUBSCRIPTION_EXPIRES_AT) || null;
}

/**
 * Retrieves the suspension reason if complex is suspended.
 */
export function getComplexSuspensionReason(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem(STORAGE_KEY_SUSPENSION_REASON) || null;
}

/**
 * Checks whether the subscription is active and has not expired (runs completely OFFLINE).
 * Includes anti-tampering check against manipulating the local computer clock.
 */
export function isSubscriptionActive(): { active: boolean; reason?: string; daysRemaining?: number } {
  const status = getComplexStatus();
  if (status === 'suspended') {
    const reason = getComplexSuspensionReason();
    return { active: false, reason: reason || 'تم تعليق حساب هذا المجمع من قبل إدارة تحبير.' };
  }
  if (status === 'pending_approval') {
    return { active: false, reason: 'طلب تفعيل المجمع لا يزال قيد مراجعة الإدارة.' };
  }
  if (status !== 'active') {
    return { active: false, reason: 'المجمع غير مفعل بعد.' };
  }

  const expDateStr = getSubscriptionExpiresAt();
  if (!expDateStr) {
    // If no expiration date set yet, treat as active
    return { active: true };
  }

  const expTime = new Date(expDateStr).getTime();
  const now = new Date().getTime();

  // Anti-Clock Tampering Check: Check against last known verified timestamp
  const lastKnownStr = localStorage.getItem(STORAGE_KEY_LAST_VERIFIED_TIME);
  if (lastKnownStr) {
    const lastKnown = Number(lastKnownStr);
    // If current system clock is moved back by more than 2 days before last known time
    if (!isNaN(lastKnown) && (lastKnown - now) > (2 * 24 * 60 * 60 * 1000)) {
      return {
        active: false,
        reason: 'تم رصد تغيير في ساعة النظام المحلية. يرجى ضبط تاريخ وساعة الكمبيوتر والاتصال بالإنترنت لتأكيد الترخيص.'
      };
    }
  }

  // Update last verified timestamp if clock is moving forward
  localStorage.setItem(STORAGE_KEY_LAST_VERIFIED_TIME, String(now));

  if (now > expTime) {
    return {
      active: false,
      reason: 'انتهت فترة اشتراك المجمع. يرجى تجديد الاشتراك مع إدارة النظام لتفعيل النسخة.',
      daysRemaining: 0
    };
  }

  const msRemaining = expTime - now;
  const daysRemaining = Math.max(0, Math.ceil(msRemaining / (1000 * 60 * 60 * 24)));

  return { active: true, daysRemaining };
}

/**
 * Determines whether a complex has been linked / created on this device.
 */
export function isComplexLinked(): boolean {
  const id = getComplexId();
  const status = getComplexStatus();
  return Boolean(id && id.trim().length > 0 && status !== 'inactive');
}

/**
 * Determines whether the complex has been properly activated with a unique code.
 */
export function isComplexActive(): boolean {
  const id = getComplexId();
  const sub = isSubscriptionActive();
  return Boolean(id && id.trim().length > 0 && sub.active);
}

/**
 * Generates an unbreakable, cryptographically unique collision-proof code for the complex.
 */
export function generateUniqueComplexCode(prefix: string = 'moga'): string {
  const cleanPrefix = prefix.replace(/[^a-zA-Z0-9]/g, '').toLowerCase() || 'moga';
  const timePart = Date.now().toString(36);
  
  let perfPart = '';
  if (typeof performance !== 'undefined' && performance.now) {
    perfPart = Math.floor(performance.now() * 1000).toString(36).substring(0, 4);
  } else {
    perfPart = Math.floor(Math.random() * 46656).toString(36);
  }

  let entropy = '';
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    entropy = crypto.randomUUID().replace(/-/g, '').substring(0, 8);
  } else {
    entropy = Math.random().toString(36).substring(2, 10);
  }

  return `${cleanPrefix}_${timePart}_${perfPart}_${entropy}`;
}

/**
 * Wipes all local database collection files on the local server and cleans browser storage,
 * preventing old complex records (students, teachers, circles, attendance) from leaking into a new complex!
 */
export async function clearLocalComplexData(): Promise<void> {
  // 1. Wipe server data collections
  try {
    await apiFetch('/api/complex/reset-local-data', { method: 'POST' });
  } catch (e) {
    console.warn('Could not reset local server collections:', e);
  }

  // 2. Clear browser local storage cached collections
  if (typeof window !== 'undefined') {
    const dataKeys = [
      'students',
      'teachers',
      'circles',
      'attendance',
      'sms_cycles_cache',
      'sms_holidays_cache',
      'sms_daily_logs',
      'sms_academic_calendar',
      'sms_academic_settings',
      'sms_active_tracking_year',
      'sms_active_tracking_month',
      'sms_academic_month_start_date',
      'sms_last_sync_time',
      'sms_parent_reports',
      'sms_dirty_queue',
    ];
    dataKeys.forEach((k) => localStorage.removeItem(k));
    const keysToRemove: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.startsWith('sms_cache_col_')) {
        keysToRemove.push(k);
      }
    }
    keysToRemove.forEach((k) => localStorage.removeItem(k));
  }
}

/**
 * Submits a new complex registration request to Firebase with status: 'pending_approval'.
 */
export async function submitComplexRegistrationRequest(req: ComplexRegistrationRequest): Promise<{ complexId: string; status: 'active' | 'pending_approval' }> {
  // Check blacklist first (only when CLOUD_SYNC_ENABLED)
  const banCheck = await checkIfDeviceBanned(req.supervisorPhone);
  if (banCheck.banned) {
    throw new Error(banCheck.reason || 'تم حظر هذا الجهاز أو الرقم من تقديم طلبات جديدة.');
  }

  // CRITICAL: Clean slate so no records from a previous complex bleed into the new one!
  await clearLocalComplexData();
  localStorage.removeItem(STORAGE_KEY_EXPLICITLY_UNLINKED);

  const complexId = generateUniqueComplexCode('moga');
  const now = new Date();
  const createdAt = now.toISOString();

  // Calculate default expiration based on requested duration
  const defaultExpiry = new Date(now);
  if (req.requestedDuration === 'trial_30_days') {
    defaultExpiry.setDate(defaultExpiry.getDate() + 30);
  } else {
    defaultExpiry.setFullYear(defaultExpiry.getFullYear() + 1);
  }
  const expiryIso = defaultExpiry.toISOString().split('T')[0];

  const defaultFeatures = DEFAULT_PLAN_FEATURES[req.plan];
  const initialStatus: 'active' | 'pending_approval' = CLOUD_SYNC_ENABLED ? 'pending_approval' : 'active';

  const payload: ComplexInfo = {
    id: complexId,
    name: req.complexName.trim(),
    status: initialStatus,
    supervisorName: req.supervisorName.trim(),
    supervisorPhone: req.supervisorPhone.trim(),
    plan: req.plan,
    features: defaultFeatures,
    deviceFingerprint: req.deviceFingerprint,
    subscriptionExpiresAt: expiryIso,
    isTrial: req.requestedDuration === 'trial_30_days',
    activatedAt: createdAt,
    createdAt: createdAt,
    stats: {
      studentsCount: 0,
      teachersCount: 0,
      circlesCount: 0,
      lastPushedAt: createdAt
    }
  };

  // 1. Save to local storage
  localStorage.setItem(STORAGE_KEY_COMPLEX_ID, complexId);
  localStorage.setItem(STORAGE_KEY_COMPLEX_STATUS, initialStatus);
  localStorage.setItem(STORAGE_KEY_COMPLEX_ACTIVATED_AT, createdAt);
  localStorage.setItem(STORAGE_KEY_COMPLEX_PLAN, req.plan);
  localStorage.setItem(STORAGE_KEY_COMPLEX_FEATURES, JSON.stringify(defaultFeatures));
  localStorage.setItem(STORAGE_KEY_SUPERVISOR_NAME, req.supervisorName);
  localStorage.setItem(STORAGE_KEY_SUPERVISOR_PHONE, req.supervisorPhone);
  localStorage.setItem('sms_site_name', req.complexName);
  localStorage.setItem(STORAGE_KEY_SUBSCRIPTION_EXPIRES_AT, expiryIso);
  localStorage.setItem(STORAGE_KEY_IS_TRIAL, req.requestedDuration === 'trial_30_days' ? 'true' : 'false');

  // 2. Persist to Firestore (when CLOUD_SYNC_ENABLED)
  if (CLOUD_SYNC_ENABLED) {
    try {
      const complexDocRef = doc(db, 'complexes', complexId);
      await setDoc(complexDocRef, {
        ...payload,
        createdAtServer: serverTimestamp(),
        updatedAtServer: serverTimestamp()
      }, { merge: true });
    } catch (err: any) {
      console.warn('Could not immediately post request to Firestore, stored locally:', err);
      throw new Error('تعذر إرسال الطلب للسحابة. يرجى التحقق من اتصالك بالإنترنت والمحاولة مجدداً.');
    }
  }

  // 3. Persist to local server
  try {
    const token = localStorage.getItem('sms_auth_token');
    await apiFetch('/api/complex-info', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {})
      },
      body: JSON.stringify({
        complexId,
        name: req.complexName,
        status: initialStatus,
        activatedAt: createdAt,
        plan: req.plan,
        features: defaultFeatures,
        subscriptionExpiresAt: expiryIso
      })
    });
  } catch (err) {
    console.warn('Failed to save complex status to local server:', err);
  }

  if (initialStatus === 'active' && typeof window !== 'undefined') {
    window.dispatchEvent(
      new CustomEvent('sms-complex-activated', {
        detail: { complexId, status: 'active', features: defaultFeatures, plan: req.plan },
      })
    );
  }

  return { complexId, status: initialStatus };
}

/**
 * Listens for real-time changes to the complex's status (approvals, feature toggles, suspensions).
 */
export function listenToComplexStatus(
  complexId: string,
  onUpdate: (complex: ComplexInfo) => void
): () => void {
  if (!CLOUD_SYNC_ENABLED || !complexId) return () => {};

  const docRef = doc(db, 'complexes', complexId);
  return onSnapshot(docRef, (snap) => {
    if (snap.exists()) {
      const data = snap.data() as ComplexInfo;
      
      // Update local storage values reactively
      if (data.status) {
        localStorage.setItem(STORAGE_KEY_COMPLEX_STATUS, data.status);
        if (data.status === 'active') {
          localStorage.removeItem(STORAGE_KEY_SUSPENSION_REASON);
        }
        try {
          apiFetch('/api/complex-info', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              complexId,
              name: data.name,
              status: data.status,
              plan: data.plan,
              features: data.features,
              subscriptionExpiresAt: data.subscriptionExpiresAt,
              suspensionReason: data.status === 'active' ? '' : data.suspensionReason
            })
          }).catch(() => {});
        } catch (e) {}
      }
      if (data.plan) {
        localStorage.setItem(STORAGE_KEY_COMPLEX_PLAN, data.plan);
      }
      if (data.features) {
        localStorage.setItem(STORAGE_KEY_COMPLEX_FEATURES, JSON.stringify(data.features));
      }
      if (data.subscriptionExpiresAt) {
        localStorage.setItem(STORAGE_KEY_SUBSCRIPTION_EXPIRES_AT, data.subscriptionExpiresAt);
      }
      if (data.isTrial !== undefined) {
        localStorage.setItem(STORAGE_KEY_IS_TRIAL, data.isTrial ? 'true' : 'false');
      }
      if (data.name) {
        localStorage.setItem('sms_site_name', data.name);
      }
      if (data.status === 'active') {
        localStorage.removeItem(STORAGE_KEY_SUSPENSION_REASON);
      } else if (data.suspensionReason !== undefined) {
        localStorage.setItem(STORAGE_KEY_SUSPENSION_REASON, data.suspensionReason || '');
      }

      onUpdate(data);

      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('sms-complex-status-changed', { detail: data }));
      }
    }
  }, (err) => {
    console.warn('listenToComplexStatus error:', err);
  });
}

/**
 * Activates the site directly with a code and metadata.
 */
export async function activateComplex(
  code: string,
  siteName: string = 'مجمع حلقات البراء القرآني',
  options?: {
    plan?: ComplexPlanTier;
    features?: ComplexFeatures;
    subscriptionExpiresAt?: string;
  }
): Promise<{ success: boolean; complexInfo: ComplexInfo }> {
  const cleanCode = code.trim();
  if (!cleanCode) {
    throw new Error('رمز المجمع غير صالح أو فارغ.');
  }

  const activatedAt = new Date().toISOString();
  const plan = options?.plan || 'enterprise';
  const features = options?.features || DEFAULT_PLAN_FEATURES[plan];
  const expiresAt = options?.subscriptionExpiresAt || null;

  // 1. Store in localStorage
  localStorage.removeItem(STORAGE_KEY_EXPLICITLY_UNLINKED);
  localStorage.setItem(STORAGE_KEY_COMPLEX_ID, cleanCode);
  localStorage.setItem(STORAGE_KEY_COMPLEX_STATUS, 'active');
  localStorage.setItem(STORAGE_KEY_COMPLEX_ACTIVATED_AT, activatedAt);
  localStorage.setItem(STORAGE_KEY_COMPLEX_PLAN, plan);
  localStorage.setItem(STORAGE_KEY_COMPLEX_FEATURES, JSON.stringify(features));
  if (expiresAt) {
    localStorage.setItem(STORAGE_KEY_SUBSCRIPTION_EXPIRES_AT, expiresAt);
  }

  const complexInfo: ComplexInfo = {
    id: cleanCode,
    name: siteName,
    status: 'active',
    plan,
    features,
    subscriptionExpiresAt: expiresAt || undefined,
    activatedAt,
  };

  // 2. Persist to local server
  try {
    const token = localStorage.getItem('sms_auth_token');
    await apiFetch('/api/complex-info', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify({
        complexId: cleanCode,
        name: siteName,
        status: 'active',
        plan,
        features,
        subscriptionExpiresAt: expiresAt,
        activatedAt,
      }),
    });
  } catch (err) {
    console.warn('Could not save complex-info to local server:', err);
  }

  // 3. Register and bind in Firebase Firestore (when CLOUD_SYNC_ENABLED)
  if (CLOUD_SYNC_ENABLED) {
    try {
      const complexDocRef = doc(db, 'complexes', cleanCode);
      await setDoc(
        complexDocRef,
        {
          id: cleanCode,
          name: siteName,
          status: 'active',
          plan,
          features,
          subscriptionExpiresAt: expiresAt,
          activatedAt,
          createdAt: serverTimestamp(),
          lastSyncAt: serverTimestamp(),
          stats: {
            activatedFrom: typeof window !== 'undefined' ? window.location.origin : 'app',
          },
        },
        { merge: true }
      );
    } catch (fireErr) {
      console.warn('Could not register complex in Firebase immediately (will sync on push):', fireErr);
    }
  }

  // 4. Dispatch notification event for reactive UI updates
  if (typeof window !== 'undefined') {
    window.dispatchEvent(
      new CustomEvent('sms-complex-activated', {
        detail: { complexId: cleanCode, status: 'active', features, plan },
      })
    );
  }

  return { success: true, complexInfo };
}

/**
 * Verifies an existing complex code and connects this device to it directly (local-first when CLOUD_SYNC_ENABLED is false).
 */
export async function verifyAndConnectExistingComplex(code: string): Promise<{ success: boolean; name?: string; status?: string }> {
  const cleanCode = code.trim();
  if (!cleanCode) {
    throw new Error('الرمز فارغ.');
  }

  // Local mode: directly activate without hitting Firestore or requiring cloud access codes
  if (!CLOUD_SYNC_ENABLED) {
    let resolvedName = localStorage.getItem('sms_site_name') || 'مجمع حلقات قرآني';
    let resolvedPlan: ComplexPlanTier = 'enterprise';
    try {
      const res = await apiFetch('/api/complex-info');
      if (res.ok) {
        const srv = await res.json();
        if (srv?.name) resolvedName = srv.name;
        if (srv?.plan) resolvedPlan = srv.plan;
      }
    } catch (e) {}

    await activateComplex(cleanCode, resolvedName, {
      plan: resolvedPlan,
      features: DEFAULT_PLAN_FEATURES[resolvedPlan],
    });
    return { success: true, name: resolvedName, status: 'active' };
  }

  try {
    const complexDocRef = doc(db, 'complexes', cleanCode);
    const snap = await getDoc(complexDocRef);

    if (snap.exists()) {
      const data = snap.data();
      const name = data.name || 'مجمع حلقات';

      if (data.status === 'suspended') {
        localStorage.setItem(STORAGE_KEY_COMPLEX_ID, cleanCode);
        localStorage.setItem(STORAGE_KEY_COMPLEX_STATUS, 'suspended');
        localStorage.setItem('sms_site_name', name);
        if (data.suspensionReason) {
          localStorage.setItem(STORAGE_KEY_SUSPENSION_REASON, data.suspensionReason);
        }
        if (data.plan) {
          localStorage.setItem(STORAGE_KEY_COMPLEX_PLAN, data.plan);
        }
        if (data.features) {
          localStorage.setItem(STORAGE_KEY_COMPLEX_FEATURES, JSON.stringify(data.features));
        }
        if (data.subscriptionExpiresAt) {
          localStorage.setItem(STORAGE_KEY_SUBSCRIPTION_EXPIRES_AT, data.subscriptionExpiresAt);
        }

        try {
          await apiFetch('/api/complex-info', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              complexId: cleanCode,
              name,
              status: 'suspended',
              suspensionReason: data.suspensionReason || ''
            })
          });
        } catch (e) {}

        if (typeof window !== 'undefined') {
          window.dispatchEvent(
            new CustomEvent('sms-complex-status-changed', {
              detail: { complexId: cleanCode, status: 'suspended', suspensionReason: data.suspensionReason }
            })
          );
        }

        return { success: true, name, status: 'suspended' };
      }
      
      if (data.status === 'pending_approval') {
        localStorage.setItem(STORAGE_KEY_COMPLEX_ID, cleanCode);
        localStorage.setItem(STORAGE_KEY_COMPLEX_STATUS, 'pending_approval');
        localStorage.setItem('sms_site_name', name);
        if (data.plan) localStorage.setItem(STORAGE_KEY_COMPLEX_PLAN, data.plan);
        if (data.features) localStorage.setItem(STORAGE_KEY_COMPLEX_FEATURES, JSON.stringify(data.features));
        if (data.subscriptionExpiresAt) localStorage.setItem(STORAGE_KEY_SUBSCRIPTION_EXPIRES_AT, data.subscriptionExpiresAt);
        if (data.supervisorName) localStorage.setItem(STORAGE_KEY_SUPERVISOR_NAME, data.supervisorName);
        if (data.supervisorPhone) localStorage.setItem(STORAGE_KEY_SUPERVISOR_PHONE, data.supervisorPhone);

        try {
          await apiFetch('/api/complex-info', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              complexId: cleanCode,
              name,
              status: 'pending_approval',
              plan: data.plan,
              subscriptionExpiresAt: data.subscriptionExpiresAt
            })
          });
        } catch (e) {}

        if (typeof window !== 'undefined') {
          window.dispatchEvent(
            new CustomEvent('sms-complex-status-changed', {
              detail: { complexId: cleanCode, status: 'pending_approval' }
            })
          );
        }

        throw new Error('هذا الرمز مسجل ولكنه بانتظار تفعيل وموافقة الإدارة. لا يمكن الدخول حتى يتم اعتماده وتفعيله من إدارة تحبير.');
      }

      if (data.status !== 'active') {
        throw new Error('هذا الرمز غير مفعل حالياً من قبل إدارة تحبير. يرجى مراجعة إدارة النظام.');
      }

      await clearLocalComplexData();

      await activateComplex(cleanCode, name, {
        plan: data.plan || 'enterprise',
        features: data.features || DEFAULT_PLAN_FEATURES[data.plan || 'enterprise'],
        subscriptionExpiresAt: data.subscriptionExpiresAt
      });

      return { success: true, name, status: 'active' };
    } else {
      throw new Error('هذا الرمز غير مسجل في السحابة. يرجى التأكد من صحة الرمز أو إنشاء مجمع جديد.');
    }
  } catch (err: any) {
    if (
      err.message &&
      (err.message.includes('غير مسجل') ||
        err.message.includes('تعليق') ||
        err.message.includes('بانتظار تفعيل') ||
        err.message.includes('غير مفعل'))
    ) {
      throw err;
    }
    console.error('Error verifying existing complex:', err);
    throw new Error('تعذر الاتصال بالسحابة للتحقق من الرمز. تأكد من اتصالك بالإنترنت.');
  }
}

/**
 * Checks if a complex exists and is active. In local mode (!CLOUD_SYNC_ENABLED), resolves directly from local server/storage.
 */
export async function checkComplexExists(code: string): Promise<{
  success: boolean;
  name: string;
  status: string;
  plan?: string;
  supervisorName?: string;
}> {
  const cleanCode = code.trim();
  if (!cleanCode) {
    throw new Error('رمز المجمع مطلوب.');
  }

  if (!CLOUD_SYNC_ENABLED) {
    let resolvedName = localStorage.getItem('sms_site_name') || 'مجمع حلقات قرآني';
    try {
      const res = await apiFetch('/api/complex-info');
      if (res.ok) {
        const srv = await res.json();
        if (srv?.name) resolvedName = srv.name;
      }
    } catch (e) {}
    return {
      success: true,
      name: resolvedName,
      status: 'active',
      plan: 'enterprise',
      supervisorName: '',
    };
  }

  try {
    const complexDocRef = doc(db, 'complexes', cleanCode);
    const snap = await getDoc(complexDocRef);

    if (!snap.exists()) {
      throw new Error('رمز المجمع غير مسجل في السحابة. يرجى التأكد من كتابة الرمز بدقة.');
    }

    const data = snap.data();
    const name = data.name || 'مجمع حلقات قرآني';

    if (data.status === 'suspended') {
      throw new Error('حساب هذا المجمع معلق وموقوف حالياً من قبل الإدارة.');
    }
    if (data.status === 'pending_approval') {
      throw new Error('هذا المجمع مسجل ولكنه بانتظار الموافقة والتفعيل من الإدارة.');
    }
    if (data.status !== 'active') {
      throw new Error('هذا المجمع غير نشط حالياً.');
    }

    return {
      success: true,
      name,
      status: data.status,
      plan: data.plan || 'enterprise',
      supervisorName: data.supervisorName || ''
    };
  } catch (err: any) {
    if (err.message && (err.message.includes('غير مسجل') || err.message.includes('معلق') || err.message.includes('بانتظار') || err.message.includes('غير نشط'))) {
      throw err;
    }
    console.error('Error checking complex existence:', err);
    throw new Error('تعذر الاتصال بالسحابة للتحقق من المجمع. تأكد من اتصال الإنترنت.');
  }
}

/**
 * Connects this device to an existing complex. When CLOUD_SYNC_ENABLED is false, connects directly without requiring an access code.
 */
export async function verifyAndConnectWithAccessCode(
  complexCode: string,
  accessCode?: string
): Promise<{ success: boolean; name: string; status: string }> {
  const cleanCode = complexCode.trim();
  if (!cleanCode) {
    throw new Error('رمز المجمع مطلوب.');
  }

  if (!CLOUD_SYNC_ENABLED) {
    const res = await verifyAndConnectExistingComplex(cleanCode);
    return {
      success: res.success,
      name: res.name || 'مجمع حلقات قرآني',
      status: res.status || 'active',
    };
  }

  const cleanAccessCode = (accessCode || '').replace(/\D/g, '').trim();
  if (!cleanAccessCode || cleanAccessCode.length < 4) {
    throw new Error('يرجى إدخال كود الانضمام المكون من 6 أرقام والممنوح من مدير المجمع.');
  }

  // 1. Verify Complex exists & is active
  const check = await checkComplexExists(cleanCode);

  // 2. Dynamically import and verify the Access Code
  const { verifyAndConsumeAccessCode } = await import('../services/accessCodesService');
  const codeResult = await verifyAndConsumeAccessCode(cleanCode, cleanAccessCode);

  if (!codeResult.success) {
    throw new Error(codeResult.error || 'كود الانضمام غير صحيح أو انتهت صلاحيته.');
  }

  // 3. Clear old data and activate this device for this complex
  await clearLocalComplexData();
  await activateComplex(cleanCode, check.name, {
    plan: (check.plan as any) || 'enterprise'
  });

  return { success: true, name: check.name, status: 'active' };
}

/**
 * Disconnects / unlinks the current device from the complex and resets activation.
 */
export async function unlinkComplex(): Promise<void> {
  const currentId = getComplexId();
  if (typeof window !== 'undefined') {
    localStorage.setItem(STORAGE_KEY_EXPLICITLY_UNLINKED, 'true');
    localStorage.removeItem(STORAGE_KEY_COMPLEX_ID);
    localStorage.removeItem(STORAGE_KEY_COMPLEX_STATUS);
    localStorage.removeItem(STORAGE_KEY_COMPLEX_ACTIVATED_AT);
    localStorage.removeItem(STORAGE_KEY_COMPLEX_PLAN);
    localStorage.removeItem(STORAGE_KEY_COMPLEX_FEATURES);
    localStorage.removeItem(STORAGE_KEY_SUBSCRIPTION_EXPIRES_AT);
    localStorage.removeItem(STORAGE_KEY_IS_TRIAL);
    localStorage.removeItem(STORAGE_KEY_SUPERVISOR_NAME);
    localStorage.removeItem(STORAGE_KEY_SUPERVISOR_PHONE);
    localStorage.removeItem(STORAGE_KEY_SUSPENSION_REASON);
    localStorage.removeItem(STORAGE_KEY_LAST_VERIFIED_TIME);
    localStorage.removeItem('sms_site_name');
    localStorage.removeItem('sms_site_logo');
    localStorage.removeItem('sms_auth_token');
    localStorage.removeItem('sms_active_user');
    localStorage.removeItem('sms_logged_in_user');
  }

  // Completely wipe local data collections so they never bleed into a new complex
  await clearLocalComplexData();

  try {
    const token = typeof window !== 'undefined' ? localStorage.getItem('sms_auth_token') : null;
    await apiFetch('/api/complex/unlink', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {})
      }
    });
  } catch (e) {
    console.warn('Could not reset complex on local server:', e);
  }

  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('sms-complex-unlinked', { detail: { previousId: currentId } }));
  }
}

/**
 * Initializes and synchronizes complex ID on application bootstrap.
 */
export async function syncComplexInfoFromServer(): Promise<string | null> {
  // If explicitly unlinked, DO NOT resurrect any old complex from server!
  if (typeof window !== 'undefined' && localStorage.getItem(STORAGE_KEY_EXPLICITLY_UNLINKED) === 'true') {
    return null;
  }
  try {
    const res = await apiFetch('/api/complex-info');
    if (res.ok) {
      const data = await res.json();
      if (data && data.complexId && data.status !== 'inactive') {
        let finalStatus = data.status || 'active';
        let finalPlan = data.plan;
        let finalFeatures = data.features;
        let finalExpiry = data.subscriptionExpiresAt;
        let finalSuspensionReason = data.suspensionReason;

        // Check authoritative Firestore document if online and CLOUD_SYNC_ENABLED
        if (CLOUD_SYNC_ENABLED) {
          try {
            const snap = await getDoc(doc(db, 'complexes', data.complexId));
            if (snap.exists()) {
              const remote = snap.data();
              if (remote.status) finalStatus = remote.status;
              if (remote.plan) finalPlan = remote.plan;
              if (remote.features) finalFeatures = remote.features;
              if (remote.subscriptionExpiresAt) finalExpiry = remote.subscriptionExpiresAt;
              if (remote.suspensionReason !== undefined) finalSuspensionReason = remote.suspensionReason;

              // If remote differed from local server, update server so next loads don't lag or flash
              if (remote.status !== data.status || remote.plan !== data.plan) {
                apiFetch('/api/complex-info', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({
                    complexId: data.complexId,
                    name: data.name,
                    status: finalStatus,
                    plan: finalPlan,
                    features: finalFeatures,
                    subscriptionExpiresAt: finalExpiry,
                    suspensionReason: finalSuspensionReason
                  })
                }).catch(() => {});
              }
            }
          } catch (err) {}
        }

        localStorage.setItem(STORAGE_KEY_COMPLEX_ID, data.complexId);
        localStorage.setItem(STORAGE_KEY_COMPLEX_STATUS, finalStatus);
        if (data.activatedAt) {
          localStorage.setItem(STORAGE_KEY_COMPLEX_ACTIVATED_AT, data.activatedAt);
        }
        if (data.name) {
          localStorage.setItem('sms_site_name', data.name);
        }
        if (finalPlan) {
          localStorage.setItem(STORAGE_KEY_COMPLEX_PLAN, finalPlan);
        }
        if (finalFeatures) {
          localStorage.setItem(STORAGE_KEY_COMPLEX_FEATURES, JSON.stringify(finalFeatures));
        }
        if (finalExpiry) {
          localStorage.setItem(STORAGE_KEY_SUBSCRIPTION_EXPIRES_AT, finalExpiry);
        }
        if (finalStatus === 'active') {
          localStorage.removeItem(STORAGE_KEY_SUSPENSION_REASON);
          if (typeof window !== 'undefined') {
            window.dispatchEvent(
              new CustomEvent('sms-complex-activated', {
                detail: { complexId: data.complexId, status: 'active', features: finalFeatures, plan: finalPlan }
              })
            );
          }
        } else if (finalSuspensionReason) {
          localStorage.setItem(STORAGE_KEY_SUSPENSION_REASON, finalSuspensionReason);
          if (typeof window !== 'undefined') {
            window.dispatchEvent(
              new CustomEvent('sms-complex-status-changed', {
                detail: { complexId: data.complexId, status: finalStatus }
              })
            );
          }
        }
        return data.complexId;
      } else if (data && data.status === 'inactive' && localStorage.getItem(STORAGE_KEY_EXPLICITLY_UNLINKED) === 'true') {
        // Only wipe if server explicitly marked inactive AND client unlinked
        localStorage.removeItem(STORAGE_KEY_COMPLEX_ID);
        localStorage.setItem(STORAGE_KEY_COMPLEX_STATUS, 'inactive');
        localStorage.removeItem(STORAGE_KEY_SUSPENSION_REASON);
        return null;
      }
    }
  } catch (e) {
    console.warn('Failed to fetch complex-info from server:', e);
  }

  return getComplexId();
}

/**
 * Highly scalable stats synchronizer:
 * Aggregates counts (students, teachers, circles, supervisors) and stores them in
 * the complex's top-level document in Firestore.
 * This enables O(1) reads for Master Dashboard without iterating collections!
 */
export async function syncComplexStats(complexId: string): Promise<{
  studentsCount: number;
  teachersCount: number;
  circlesCount: number;
  supervisorsCount: number;
  lastCalculatedAt: string;
} | null> {
  if (!CLOUD_SYNC_ENABLED || !complexId) return null;
  try {
    const [studentsSnap, teachersSnap, circlesSnap, usersSnap] = await Promise.all([
      getDocs(collection(db, 'complexes', complexId, 'students')),
      getDocs(collection(db, 'complexes', complexId, 'teachers')),
      getDocs(collection(db, 'complexes', complexId, 'circles')),
      getDocs(collection(db, 'complexes', complexId, 'user_accounts')),
    ]);

    const studentsCount = studentsSnap.docs.filter((d) => !d.data().isDeleted).length;
    const teachersCount = teachersSnap.docs.filter((d) => !d.data().isDeleted).length;
    const circlesCount = circlesSnap.docs.filter((d) => !d.data().isDeleted).length;
    const supervisorsCount = Math.max(
      1,
      usersSnap.docs.filter((d) => {
        const r = d.data().role;
        return r === 'admin' || r === 'supervisor';
      }).length
    );

    const stats = {
      studentsCount,
      teachersCount,
      circlesCount,
      supervisorsCount,
      lastCalculatedAt: new Date().toISOString(),
    };

    await updateDoc(doc(db, 'complexes', complexId), {
      stats,
      updatedAtServer: serverTimestamp(),
    });

    return stats;
  } catch (err) {
    console.warn(`Failed to sync complex stats for ${complexId}:`, err);
    return null;
  }
}
