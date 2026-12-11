/**
 * @module src/utils/webPushClient
 * أداة العميل لتسجيل اشتراك Web Push ومزامنة حالة كتم إشعارات الجوال في الخلفية والعداد الأحمر على أيقونة التطبيق.
 */

import { apiFetch } from './api';

export type WebPushSyncStatus =
  | 'subscribed'
  | 'muted'
  | 'denied'
  | 'default'
  | 'unsupported'
  | 'ios_needs_pwa'
  | 'error';

export interface WebPushSyncResult {
  status: WebPushSyncStatus;
  endpoint?: string;
}

const DEVICE_ID_STORAGE_KEY = 'sms_push_device_id_v1';

/**
 * يعيد معرّفاً فريداً للجهاز/المتصفح الحالي حتى تصل إشعارات الخلفية لجوال المستخدم حتى لو أرسل من نفس الحساب على جهاز آخر.
 */
export function getOrCreatePushDeviceId(): string {
  if (typeof window === 'undefined') return 'server';
  try {
    const existing = localStorage.getItem(DEVICE_ID_STORAGE_KEY);
    if (existing && existing.trim().length >= 8) {
      return existing.trim();
    }
    const generated =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? `DEV-${crypto.randomUUID()}`
        : `DEV-${Date.now().toString(36)}-${Math.random().toString(36).substring(2, 10)}`;
    localStorage.setItem(DEVICE_ID_STORAGE_KEY, generated);
    return generated;
  } catch {
    return `DEV-${Date.now().toString(36)}`;
  }
}

/**
 * يحدّث الرقم الأحمر (App Icon Badge) على أيقونة التطبيق الخارجية في شاشة الآيفون والأندرويد والكمبيوتر.
 */
export async function syncAppIconBadge(unreadCount: number): Promise<void> {
  if (typeof navigator === 'undefined') return;
  try {
    const nav = navigator as any;
    if (unreadCount > 0 && typeof nav.setAppBadge === 'function') {
      await nav.setAppBadge(unreadCount);
    } else if (unreadCount <= 0 && typeof nav.clearAppBadge === 'function') {
      await nav.clearAppBadge();
    }
  } catch {
    // Ignore if Badging API is not supported or permission not granted yet
  }
}

export function isIosBrowserWithoutStandalone(): boolean {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent || '';
  const isIos = /iPad|iPhone|iPod/.test(ua) || (ua.includes('Mac') && 'ontouchend' in document);
  if (!isIos) return false;
  const isStandalone =
    (navigator as any).standalone === true ||
    window.matchMedia?.('(display-mode: standalone)')?.matches === true;
  return !isStandalone;
}

export function isWebPushSupported(): boolean {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return false;
  return (
    Boolean(window.isSecureContext) &&
    'serviceWorker' in navigator &&
    'PushManager' in window &&
    'Notification' in window
  );
}

export function getNotificationPermissionState(): NotificationPermission | 'unsupported' {
  if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported';
  return Notification.permission;
}

function urlBase64ToUint8Array(base64String: string): Uint8Array<ArrayBuffer> {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = window.atob(base64);
  const buffer = new ArrayBuffer(rawData.length);
  const outputArray = new Uint8Array(buffer);
  for (let i = 0; i < rawData.length; i += 1) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

async function waitForRegistrationReady(
  reg: ServiceWorkerRegistration,
  timeoutMs = 6000
): Promise<ServiceWorkerRegistration> {
  if (reg.active) return reg;
  const readyPromise = navigator.serviceWorker.ready;
  const timeoutPromise = new Promise<ServiceWorkerRegistration>((resolve) =>
    setTimeout(() => resolve(reg), timeoutMs)
  );
  return Promise.race([readyPromise, timeoutPromise]);
}

async function getOrRegisterPushServiceWorker(): Promise<ServiceWorkerRegistration | null> {
  if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return null;

  try {
    const existingRegs = await navigator.serviceWorker.getRegistrations();
    const preferred = existingRegs.find((r) => {
      const scriptUrl = r.active?.scriptURL || r.waiting?.scriptURL || r.installing?.scriptURL || '';
      return scriptUrl.endsWith('/sw.js') || scriptUrl.endsWith('/push-sw.js');
    });

    if (preferred) {
      return await waitForRegistrationReady(preferred);
    }

    const reg = await navigator.serviceWorker.register('/push-sw.js', { scope: '/' });
    return await waitForRegistrationReady(reg);
  } catch (err) {
    console.warn('[WebPushClient] Service worker registration skipped:', err);
    return null;
  }
}

/**
 * يزامن اشتراك Web Push للجهاز الحالي مع الخادم ويطلب إذن الإشعارات عند الحاجة.
 */
export async function syncPushSubscription(params: {
  userId: string;
  username?: string;
  role: 'teacher' | 'supervisor' | 'admin';
  muted: boolean;
  requestPermission?: boolean;
}): Promise<WebPushSyncResult> {
  if (isIosBrowserWithoutStandalone()) {
    return { status: 'ios_needs_pwa' };
  }
  if (!isWebPushSupported()) {
    return { status: 'unsupported' };
  }

  let permission: NotificationPermission = Notification.permission;
  if (permission === 'default' && params.requestPermission) {
    try {
      permission = await Notification.requestPermission();
    } catch {
      return { status: 'error' };
    }
  }

  if (permission === 'denied') {
    return { status: 'denied' };
  }
  if (permission !== 'granted') {
    return { status: 'default' };
  }

  try {
    const registration = await getOrRegisterPushServiceWorker();
    if (!registration || !registration.pushManager) {
      return { status: 'unsupported' };
    }

    let subscription = await registration.pushManager.getSubscription();
    if (!subscription) {
      const keyRes = await apiFetch('/api/notifications/push/public-key');
      if (!keyRes.ok) return { status: 'error' };
      const keyData = await keyRes.json();
      if (!keyData?.publicKey) return { status: 'error' };

      subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(String(keyData.publicKey)),
      });
    }

    const subJson = subscription.toJSON();
    if (!subJson?.endpoint || !subJson?.keys?.p256dh || !subJson?.keys?.auth) {
      return { status: 'error' };
    }

    const deviceId = getOrCreatePushDeviceId();

    const saveRes = await apiFetch('/api/notifications/push/subscribe', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        subscription: {
          endpoint: subJson.endpoint,
          keys: {
            p256dh: subJson.keys.p256dh,
            auth: subJson.keys.auth,
          },
        },
        userId: params.userId,
        username: params.username,
        deviceId,
        role: params.role,
        muted: params.muted,
      }),
    });

    if (!saveRes.ok) {
      return { status: 'error' };
    }

    return {
      status: params.muted ? 'muted' : 'subscribed',
      endpoint: subJson.endpoint,
    };
  } catch (err) {
    console.warn('[WebPushClient] Failed to sync push subscription:', err);
    return { status: 'error' };
  }
}

/**
 * يحدّث حالة كتم إشعارات الجوال الخلفية على الخادم مباشرة عند الضغط على زر الصوت.
 */
export async function setServerPushMuted(params: {
  userId: string;
  muted: boolean;
}): Promise<boolean> {
  let endpoint: string | undefined;

  if (isWebPushSupported()) {
    try {
      const existingRegs = await navigator.serviceWorker.getRegistrations();
      for (const reg of existingRegs) {
        const sub = await reg.pushManager?.getSubscription();
        if (sub?.endpoint) {
          endpoint = sub.endpoint;
          break;
        }
      }
    } catch {
      // Proceed with userId-only update
    }
  }

  try {
    const res = await apiFetch('/api/notifications/push/preference', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        userId: params.userId,
        muted: params.muted,
        endpoint,
      }),
    });
    return res.ok;
  } catch {
    return false;
  }
}
