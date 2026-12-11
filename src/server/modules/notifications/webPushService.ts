/**
 * @module src/server/modules/notifications/webPushService
 * خدمة إشعارات الجوال والخلفية عبر Web Push (VAPID) وإدارة اشتراكات الأجهزة وحالة الكتم.
 */

import path from 'path';
import * as webpushModule from 'web-push';
import { getDbDir, readJsonFileSafe, writeJsonFileAtomic } from '../../storage/fileStore';

const webpush = ((webpushModule as any).default || webpushModule) as typeof webpushModule;

export interface StoredPushSubscription {
  endpoint: string;
  keys: {
    p256dh: string;
    auth: string;
  };
  userId: string;
  username?: string;
  deviceId?: string;
  role: 'teacher' | 'supervisor' | 'admin';
  complexId?: string;
  muted: boolean;
  updatedAt: string;
}

interface VapidKeyPair {
  publicKey: string;
  privateKey: string;
  subject: string;
}

let cachedVapid: VapidKeyPair | null = null;
let cachedVapidDbDir: string | null = null;

function getVapidFilePath(): string {
  return path.join(getDbDir(), 'vapid_keys.json');
}

function getSubscriptionsFilePath(): string {
  return path.join(getDbDir(), 'push_subscriptions.json');
}

/**
 * يتحقق من أن رابط نقطة الإشعار (Push Endpoint) صالح وآمن (HTTPS عام فقط، يمنع الشبكات الداخلية والـ SSRF).
 */
export function isValidPushEndpoint(endpoint: unknown): endpoint is string {
  if (typeof endpoint !== 'string') return false;
  const trimmed = endpoint.trim();
  if (!trimmed || trimmed.length > 2048) return false;

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:') return false;
    const host = parsed.hostname.toLowerCase();
    if (!host) return false;

    // Block loopback, link-local, metadata, and private RFC1918 IPv4/IPv6 ranges
    if (
      host === 'localhost' ||
      host === '::1' ||
      host === '[::1]' ||
      host.endsWith('.local') ||
      host.endsWith('.internal') ||
      /^127\./.test(host) ||
      /^10\./.test(host) ||
      /^192\.168\./.test(host) ||
      /^169\.254\./.test(host) ||
      /^172\.(1[6-9]|2\d|3[0-1])\./.test(host) ||
      /^0\./.test(host) ||
      /^fc00:|^fd/i.test(host)
    ) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

/**
 * يهيئ أو يولّد مفاتيح VAPID على الخادم فقط دون تعريض المفتاح الخاص للواجهة.
 */
export function ensureVapidKeys(): VapidKeyPair {
  const currentDbDir = getDbDir();
  if (cachedVapid && cachedVapidDbDir === currentDbDir) {
    return cachedVapid;
  }

  const subject = String(process.env.VAPID_SUBJECT || 'mailto:notifications@tahbeer.app').trim();
  const envPublic = String(process.env.VAPID_PUBLIC_KEY || '').trim();
  const envPrivate = String(process.env.VAPID_PRIVATE_KEY || '').trim();

  if (envPublic && envPrivate) {
    cachedVapid = { publicKey: envPublic, privateKey: envPrivate, subject };
    cachedVapidDbDir = currentDbDir;
    webpush.setVapidDetails(subject, envPublic, envPrivate);
    return cachedVapid;
  }

  const stored = readJsonFileSafe(getVapidFilePath(), null) as Partial<VapidKeyPair> | null;
  if (stored?.publicKey && stored?.privateKey) {
    const pair: VapidKeyPair = {
      publicKey: String(stored.publicKey),
      privateKey: String(stored.privateKey),
      subject: String(stored.subject || subject),
    };
    cachedVapid = pair;
    cachedVapidDbDir = currentDbDir;
    webpush.setVapidDetails(pair.subject, pair.publicKey, pair.privateKey);
    return pair;
  }

  const generated = webpush.generateVAPIDKeys();
  const pair: VapidKeyPair = {
    publicKey: generated.publicKey,
    privateKey: generated.privateKey,
    subject,
  };
  try {
    writeJsonFileAtomic(getVapidFilePath(), pair);
  } catch (err) {
    console.warn('[WebPush] Could not persist generated VAPID keys:', err);
  }

  cachedVapid = pair;
  cachedVapidDbDir = currentDbDir;
  webpush.setVapidDetails(pair.subject, pair.publicKey, pair.privateKey);
  return pair;
}

export function getVapidPublicKey(): string {
  return ensureVapidKeys().publicKey;
}

export function loadPushSubscriptions(): StoredPushSubscription[] {
  const raw = readJsonFileSafe(getSubscriptionsFilePath(), []);
  return Array.isArray(raw) ? raw : [];
}

function savePushSubscriptions(list: StoredPushSubscription[]): void {
  try {
    writeJsonFileAtomic(getSubscriptionsFilePath(), list);
  } catch (err) {
    console.error('[WebPush] Failed to save push_subscriptions.json:', err);
  }
}

export function upsertPushSubscription(params: {
  subscription: { endpoint: string; keys: { p256dh: string; auth: string } };
  userId: string;
  username?: string;
  deviceId?: string;
  role: 'teacher' | 'supervisor' | 'admin';
  complexId?: string;
  muted?: boolean;
}): StoredPushSubscription {
  const list = loadPushSubscriptions();
  const cleanEndpoint = params.subscription.endpoint.trim();
  const nowStr = new Date().toISOString();

  const existing = list.find((s) => s.endpoint === cleanEndpoint);
  const record: StoredPushSubscription = {
    endpoint: cleanEndpoint,
    keys: {
      p256dh: String(params.subscription.keys.p256dh).trim(),
      auth: String(params.subscription.keys.auth).trim(),
    },
    userId: String(params.userId).trim(),
    username: params.username ? String(params.username).trim() : existing?.username,
    deviceId: params.deviceId ? String(params.deviceId).trim().slice(0, 100) : existing?.deviceId,
    role: params.role,
    complexId: params.complexId ? String(params.complexId).trim() : existing?.complexId,
    muted: typeof params.muted === 'boolean' ? params.muted : (existing?.muted ?? false),
    updatedAt: nowStr,
  };

  const next = [record, ...list.filter((s) => s.endpoint !== cleanEndpoint)].slice(0, 1000);
  savePushSubscriptions(next);
  return record;
}

export function updatePushMutePreference(params: {
  userId: string;
  muted: boolean;
  endpoint?: string;
}): number {
  const uid = String(params.userId || '').trim();
  const targetEndpoint = params.endpoint ? String(params.endpoint).trim() : '';
  if (!uid && !targetEndpoint) return 0;

  const list = loadPushSubscriptions();
  let updatedCount = 0;
  const nowStr = new Date().toISOString();

  const next = list.map((sub) => {
    const matchEndpoint = targetEndpoint && sub.endpoint === targetEndpoint;
    const matchUser = uid && sub.userId === uid;
    if (matchEndpoint || matchUser) {
      updatedCount += 1;
      return { ...sub, muted: Boolean(params.muted), updatedAt: nowStr };
    }
    return sub;
  });

  if (updatedCount > 0) {
    savePushSubscriptions(next);
  }
  return updatedCount;
}

export function removePushSubscription(endpoint: string): boolean {
  const cleanEndpoint = String(endpoint || '').trim();
  if (!cleanEndpoint) return false;
  const list = loadPushSubscriptions();
  const next = list.filter((s) => s.endpoint !== cleanEndpoint);
  if (next.length !== list.length) {
    savePushSubscriptions(next);
    return true;
  }
  return false;
}

function isNotificationRelevantForSubscription(
  sub: StoredPushSubscription,
  notif: {
    senderId: string;
    targetType: string;
    recipientIds?: string[];
    complexId?: string;
  }
): boolean {
  if (notif.complexId && sub.complexId && notif.complexId !== sub.complexId) {
    return false;
  }
  if (notif.targetType === 'general_chat' || notif.targetType === 'all') {
    return true;
  }
  if (notif.targetType === 'teachers') {
    return sub.role === 'teacher';
  }
  if (notif.targetType === 'supervisors') {
    return sub.role === 'supervisor' || sub.role === 'admin';
  }
  if (notif.targetType === 'specific') {
    const recIds = Array.isArray(notif.recipientIds) ? notif.recipientIds.map(String) : [];
    const subUserLower = String(sub.username || '').toLowerCase();
    return (
      recIds.includes(String(sub.userId)) ||
      (subUserLower !== '' && recIds.some((r) => r.toLowerCase() === subUserLower))
    );
  }
  return false;
}

function shouldReceivePush(
  sub: StoredPushSubscription,
  notif: {
    senderId: string;
    senderDeviceId?: string;
    targetType: string;
    recipientIds?: string[];
    complexId?: string;
  }
): boolean {
  if (sub.muted) return false;

  // Skip the exact browser/device that sent the message, while allowing other devices (e.g. phone) on the same account to receive the push!
  if (notif.senderDeviceId && sub.deviceId) {
    if (notif.senderDeviceId === sub.deviceId) {
      return false;
    }
  } else if (sub.userId && notif.senderId && String(sub.userId) === String(notif.senderId) && !notif.senderDeviceId) {
    return false;
  }

  return isNotificationRelevantForSubscription(sub, notif);
}

function computeUnreadBadgeCountForSub(sub: StoredPushSubscription, allNotifs: any[]): number {
  const uid = String(sub.userId || '');
  let count = 0;
  for (const n of allNotifs) {
    if (!n) continue;
    if (!isNotificationRelevantForSubscription(sub, n)) continue;
    const readList = Array.isArray(n.readBy) ? n.readBy.map(String) : [];
    if (!readList.includes(uid)) {
      count += 1;
    }
  }
  return Math.max(1, count);
}

/**
 * يرسل إشعارات Web Push في الخلفية لجميع الأجهزة المشتركة وغير المكتومة فور وصول رسالة جديدة.
 */
export async function dispatchWebPushForNotification(
  notif: {
    id: string;
    senderId: string;
    senderName: string;
    senderDeviceId?: string;
    targetType: string;
    recipientIds?: string[];
    title?: string;
    content: string;
    priority?: string;
    complexId?: string;
  },
  allNotifs: any[] = []
): Promise<void> {
  const subs = loadPushSubscriptions();
  if (subs.length === 0) return;

  const targets = subs.filter((sub) => shouldReceivePush(sub, notif));
  if (targets.length === 0) return;

  ensureVapidKeys();

  const isGeneralChat = notif.targetType === 'general_chat';
  const channelLabel = isGeneralChat ? 'الشات العام' : 'تعميمات تحبير';
  const titleText = notif.title
    ? `${notif.senderName} • ${notif.title}`
    : `${channelLabel} — ${notif.senderName}`;
  const bodyText =
    notif.content.length > 180 ? `${notif.content.slice(0, 177)}...` : notif.content;

  const expiredEndpoints: string[] = [];

  await Promise.allSettled(
    targets.map(async (sub) => {
      try {
        const unreadCount = computeUnreadBadgeCountForSub(sub, allNotifs);
        const payload = JSON.stringify({
          title: titleText,
          body: bodyText,
          tag: isGeneralChat ? 'tahbeer-general-chat' : `tahbeer-notif-${notif.id}`,
          channel: isGeneralChat ? 'general_chat' : 'announcements',
          notificationId: notif.id,
          priority: notif.priority || 'normal',
          unreadCount,
          icon: '/logo.png',
          badge: '/logo.png',
          url: `/?openBell=${isGeneralChat ? 'general_chat' : 'announcements'}`,
        });

        await webpush.sendNotification(
          {
            endpoint: sub.endpoint,
            keys: sub.keys,
          },
          payload,
          { TTL: 60 * 60 * 12 }
        );
      } catch (err: any) {
        const statusCode = err?.statusCode;
        if (statusCode === 404 || statusCode === 410) {
          expiredEndpoints.push(sub.endpoint);
        } else {
          console.warn('[WebPush] Send failed for endpoint:', statusCode || err?.message);
        }
      }
    })
  );

  if (expiredEndpoints.length > 0) {
    const expiredSet = new Set(expiredEndpoints);
    const current = loadPushSubscriptions();
    const cleaned = current.filter((s) => !expiredSet.has(s.endpoint));
    if (cleaned.length !== current.length) {
      savePushSubscriptions(cleaned);
    }
  }
}
