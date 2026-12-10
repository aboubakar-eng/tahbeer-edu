/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { doc, getDoc } from 'firebase/firestore';
import { db } from '../firebase';
import { apiFetch } from './api';
import { CLOUD_SYNC_ENABLED } from '../config';

export const CURRENT_APP_VERSION = '1.0.0';
export const MAX_OFFLINE_GRACE_DAYS = 45; // 45 days offline grace period before requiring online heartbeat

export const STORAGE_KEY_LAST_HEARTBEAT = 'sms_last_online_heartbeat';
export const STORAGE_KEY_CACHED_LATEST_VERSION = 'sms_cached_latest_version';
export const STORAGE_KEY_CACHED_MIN_VERSION = 'sms_cached_min_version';
export const STORAGE_KEY_CACHED_UPDATE_NOTES = 'sms_cached_update_notes';
export const STORAGE_KEY_CACHED_RELEASE_URL = 'sms_cached_release_url';

export interface VersionCheckResult {
  status: 'ok' | 'update_required' | 'heartbeat_expired';
  currentVersion: string;
  latestVersion?: string;
  minVersion?: string;
  updateNotes?: string;
  releaseUrl?: string;
  daysSinceLastCheck: number;
  daysRemainingInGracePeriod: number;
  isOnline: boolean;
  message?: string;
}

/**
 * Semver compare: returns 1 if v1 > v2, -1 if v1 < v2, 0 if equal
 */
export function compareVersions(v1: string, v2: string): number {
  const clean1 = (v1 || '').replace(/[^0-9.]/g, '').split('.').map(Number);
  const clean2 = (v2 || '').replace(/[^0-9.]/g, '').split('.').map(Number);
  
  const len = Math.max(clean1.length, clean2.length);
  for (let i = 0; i < len; i++) {
    const num1 = clean1[i] || 0;
    const num2 = clean2[i] || 0;
    if (num1 > num2) return 1;
    if (num1 < num2) return -1;
  }
  return 0;
}

/**
 * Gets the timestamp of the last successful online heartbeat check
 */
export function getLastHeartbeatTime(): number {
  if (typeof window === 'undefined') return Date.now();
  const raw = localStorage.getItem(STORAGE_KEY_LAST_HEARTBEAT);
  if (!raw) {
    // If not set yet, initialize to now
    const now = Date.now();
    localStorage.setItem(STORAGE_KEY_LAST_HEARTBEAT, String(now));
    return now;
  }
  const t = Number(raw);
  return isNaN(t) ? Date.now() : t;
}

/**
 * Records a fresh successful heartbeat timestamp
 */
export function recordHeartbeatSuccess(): void {
  if (typeof window !== 'undefined') {
    localStorage.setItem(STORAGE_KEY_LAST_HEARTBEAT, String(Date.now()));
  }
}

/**
 * Performs full version verification and heartbeat checking against Firebase & Server/GitHub
 */
export async function verifyAppVersionAndHeartbeat(): Promise<VersionCheckResult> {
  const now = Date.now();
  const lastCheck = getLastHeartbeatTime();
  const msElapsed = Math.max(0, now - lastCheck);
  const daysSinceLastCheck = Math.floor(msElapsed / (1000 * 60 * 60 * 24));
  const daysRemaining = Math.max(0, MAX_OFFLINE_GRACE_DAYS - daysSinceLastCheck);

  const isBrowserOnline = typeof navigator !== 'undefined' && navigator.onLine;

  let latestVer = localStorage.getItem(STORAGE_KEY_CACHED_LATEST_VERSION) || CURRENT_APP_VERSION;
  let minVer = localStorage.getItem(STORAGE_KEY_CACHED_MIN_VERSION) || CURRENT_APP_VERSION;
  let notes = localStorage.getItem(STORAGE_KEY_CACHED_UPDATE_NOTES) || '';
  let releaseUrl = localStorage.getItem(STORAGE_KEY_CACHED_RELEASE_URL) || '';

  // 1. If online, fetch authoritative version data from Firebase & Backend Server
  if (isBrowserOnline) {
    try {
      // A. Try Firebase Remote System Config (only when CLOUD_SYNC_ENABLED)
      if (CLOUD_SYNC_ENABLED) {
        const sysDoc = doc(db, 'system_config', 'app_version');
        const snap = await getDoc(sysDoc).catch(() => null);
        if (snap && snap.exists()) {
          const data = snap.data();
          if (data.latestVersion) latestVer = data.latestVersion;
          if (data.minRequiredVersion) minVer = data.minRequiredVersion;
          if (data.releaseNotes) notes = data.releaseNotes;
          if (data.releaseUrl) releaseUrl = data.releaseUrl;
        }
      }

      // B. Try Server Version endpoint
      const srvRes = await apiFetch('/api/system/version-check').catch(() => null);
      if (srvRes && srvRes.ok) {
        const srvData = await srvRes.json().catch(() => null);
        if (srvData) {
          if (srvData.latestVersion && compareVersions(srvData.latestVersion, latestVer) > 0) {
            latestVer = srvData.latestVersion;
          }
          if (srvData.minRequiredVersion && compareVersions(srvData.minRequiredVersion, minVer) > 0) {
            minVer = srvData.minRequiredVersion;
          }
          if (srvData.releaseNotes) notes = srvData.releaseNotes;
          if (srvData.releaseUrl) releaseUrl = srvData.releaseUrl;
        }
      }

      // Cache the latest remote metadata
      localStorage.setItem(STORAGE_KEY_CACHED_LATEST_VERSION, latestVer);
      localStorage.setItem(STORAGE_KEY_CACHED_MIN_VERSION, minVer);
      if (notes) localStorage.setItem(STORAGE_KEY_CACHED_UPDATE_NOTES, notes);
      if (releaseUrl) localStorage.setItem(STORAGE_KEY_CACHED_RELEASE_URL, releaseUrl);

      // Record fresh online heartbeat
      recordHeartbeatSuccess();
    } catch (e) {
      console.warn('[Version Check] Online query warning, falling back to cached state:', e);
    }
  }

  // 2. Evaluate if current version is outdated
  const isOutdated = compareVersions(CURRENT_APP_VERSION, minVer) < 0;
  if (isOutdated) {
    return {
      status: 'update_required',
      currentVersion: CURRENT_APP_VERSION,
      latestVersion: latestVer,
      minVersion: minVer,
      updateNotes: notes || 'يتوفر تحديث جديد للمنظومة يحتوي على تحسينات أمنية وميزات جديدة.',
      releaseUrl,
      daysSinceLastCheck: 0,
      daysRemainingInGracePeriod: MAX_OFFLINE_GRACE_DAYS,
      isOnline: isBrowserOnline,
      message: `يتطلب النظام التحديث إلى الإصدار v${minVer} للمتابعة.`
    };
  }

  // 3. Evaluate Heartbeat Grace Period (if offline)
  if (!isBrowserOnline && daysSinceLastCheck >= MAX_OFFLINE_GRACE_DAYS) {
    return {
      status: 'heartbeat_expired',
      currentVersion: CURRENT_APP_VERSION,
      latestVersion: latestVer,
      minVersion: minVer,
      daysSinceLastCheck,
      daysRemainingInGracePeriod: 0,
      isOnline: false,
      message: `مرت ${daysSinceLastCheck} يوماً دون اتصال بالإنترنت. يرجى توصيل الجهاز بالإنترنت لدقيقة واحدة للتحقق من التحديثات وتأكيد الترخيص.`
    };
  }

  return {
    status: 'ok',
    currentVersion: CURRENT_APP_VERSION,
    latestVersion: latestVer,
    minVersion: minVer,
    updateNotes: notes,
    releaseUrl,
    daysSinceLastCheck,
    daysRemainingInGracePeriod: daysRemaining,
    isOnline: isBrowserOnline
  };
}
