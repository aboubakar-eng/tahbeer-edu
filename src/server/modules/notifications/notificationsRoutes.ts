/**
 * @module src/server/modules/notifications/notificationsRoutes
 * نظام الإشعارات الداخلية، التعاميم، الشات العام للمعلمين والمشرفين، وإشعارات الجوال الخلفية (Web Push).
 */

import express, { Express } from 'express';
import path from 'path';
import jwt from 'jsonwebtoken';
import { Server as SocketIOServer } from 'socket.io';
import { getDbDir, readJsonFileSafe, writeJsonFileAtomic } from '../../storage/fileStore';
import { requireAuth } from '../../middlewares/authMiddleware';
import { JWT_SECRET } from '../../auth';
import {
  getVapidPublicKey,
  isValidPushEndpoint,
  upsertPushSubscription,
  updatePushMutePreference,
  removePushSubscription,
  dispatchWebPushForNotification,
} from './webPushService';

const ALLOWED_TARGET_TYPES = ['all', 'teachers', 'supervisors', 'specific', 'general_chat'] as const;
type NotificationTargetType = (typeof ALLOWED_TARGET_TYPES)[number];

function getNotificationsFile(): string {
  return path.join(getDbDir(), 'notifications.json');
}

export function loadNotifications(): any[] {
  const list = readJsonFileSafe(getNotificationsFile(), []);
  return Array.isArray(list) ? list : [];
}

export function saveNotifications(items: any[]): void {
  try {
    writeJsonFileAtomic(getNotificationsFile(), items);
  } catch (e) {
    console.error('Failed to save notifications.json:', e);
  }
}

/**
 * يستخلص دور وهوية المستخدم من رمز JWT أو الترويسات الموثقة للتحقق من الصلاحيات على الخادم.
 */
function resolveCallerContext(req: express.Request): {
  role: 'teacher' | 'supervisor' | 'admin' | null;
  userId?: string;
  complexId?: string;
} {
  const complexId = String(req.headers['x-complex-id'] || '').trim() || undefined;
  const authHeader = String(req.headers['authorization'] || '');

  if (authHeader.startsWith('Bearer ')) {
    const token = authHeader.substring(7);
    if (!token.startsWith('local_session_')) {
      try {
        const decoded = jwt.verify(token, JWT_SECRET) as any;
        const role =
          decoded?.role === 'teacher'
            ? 'teacher'
            : decoded?.role === 'supervisor'
            ? 'supervisor'
            : 'admin';
        return {
          role,
          userId: decoded?.teacherId || decoded?.id || decoded?.username,
          complexId,
        };
      } catch {
        // Fallback to header below if token rotated on LAN
      }
    }
  }

  const headerRole = String(req.headers['x-user-role'] || '').trim().toLowerCase();
  if (headerRole === 'teacher') return { role: 'teacher', complexId };
  if (headerRole === 'supervisor') return { role: 'supervisor', complexId };
  if (headerRole === 'admin') return { role: 'admin', complexId };

  return { role: null, complexId };
}

/**
 * يسجل مسارات الإشعارات الداخلية والتعاميم والشات العام وإشعارات Web Push (`/api/notifications*`).
 */
export function registerNotificationsRoutes(app: Express, io: SocketIOServer): void {
  app.get('/api/notifications', (req, res) => {
    try {
      const reqComplexId = String(req.headers['x-complex-id'] || '').trim();
      const all = loadNotifications().filter((n) => {
        if (!n) return false;
        if (reqComplexId && n.complexId && String(n.complexId) !== reqComplexId) {
          return false;
        }
        return true;
      });
      all.sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime());
      res.json({ success: true, notifications: all });
    } catch (err: any) {
      res.status(500).json({ error: 'فشل جلب الإشعارات' });
    }
  });

  app.post('/api/notifications', express.json(), (req, res) => {
    try {
      const caller = resolveCallerContext(req);
      const {
        senderId,
        senderName,
        senderRole,
        senderDeviceId,
        targetType = 'all',
        recipientIds = [],
        recipientNames = [],
        title = '',
        content = '',
        priority = 'normal'
      } = req.body || {};

      const resolvedTargetType: NotificationTargetType = ALLOWED_TARGET_TYPES.includes(targetType)
        ? targetType
        : 'all';

      const effectiveRole = caller.role || (String(senderRole || '').toLowerCase() === 'teacher' ? 'teacher' : 'supervisor');

      // Server-side authorization: teachers can ONLY send messages in 'general_chat', never formal announcements
      if (effectiveRole === 'teacher' && resolvedTargetType !== 'general_chat') {
        return res.status(403).json({
          error: 'غير مصرح للمعلمين بإرسال التعاميم الرسمية؛ يمكنك الإرسال في الشات العام فقط.'
        });
      }

      const cleanContent = String(content || '').trim();
      if (!cleanContent) {
        return res.status(400).json({ error: 'يرجى كتابة نص الرسالة أو الإشعار أولاً.' });
      }
      if (cleanContent.length > 2000) {
        return res.status(400).json({ error: 'تجاوزت الرسالة الحد الأقصى المسموح به (2000 حرف).' });
      }

      const cleanTitle = String(title || '').trim().slice(0, 140);
      const safePriority =
        resolvedTargetType === 'general_chat'
          ? 'normal'
          : ['normal', 'important', 'urgent'].includes(priority)
          ? priority
          : 'normal';

      const nowStr = new Date().toISOString();
      const newNotification = {
        id: `NOTIF-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
        senderId: String(senderId || caller.userId || 'admin'),
        senderName: String(senderName || (effectiveRole === 'teacher' ? 'معلم' : 'المشرف العام')).slice(0, 120),
        senderRole: String(effectiveRole || senderRole || 'supervisor'),
        ...(senderDeviceId ? { senderDeviceId: String(senderDeviceId).slice(0, 100) } : {}),
        targetType: resolvedTargetType,
        recipientIds: resolvedTargetType === 'specific' && Array.isArray(recipientIds) ? recipientIds.map(String) : [],
        recipientNames: resolvedTargetType === 'specific' && Array.isArray(recipientNames) ? recipientNames.map(String) : [],
        title: cleanTitle,
        content: cleanContent,
        priority: safePriority,
        ...(caller.complexId ? { complexId: caller.complexId } : {}),
        createdAt: nowStr,
        readBy: senderId ? [String(senderId)] : []
      };

      const all = loadNotifications();
      const updated = [newNotification, ...all].slice(0, 500);
      saveNotifications(updated);

      io.emit('site-notification:new', newNotification);
      io.emit('db-update', { collection: 'notifications', data: updated });

      // Fire-and-forget Web Push dispatch to background / closed mobile devices
      dispatchWebPushForNotification(newNotification, updated).catch((pushErr) => {
        console.warn('[Notifications API] WebPush dispatch notice:', pushErr?.message || pushErr);
      });

      res.json({ success: true, notification: newNotification, notifications: updated });
    } catch (err: any) {
      console.error('[Notifications API] Error creating notification:', err);
      res.status(500).json({ error: 'حدث خطأ أثناء إرسال الإشعار.' });
    }
  });

  app.post('/api/notifications/read', express.json(), (req, res) => {
    try {
      const { userId, notificationIds } = req.body || {};
      if (!userId) {
        return res.status(400).json({ error: 'معرف المستخدم مطلوب' });
      }
      const uid = String(userId);
      const idSet = Array.isArray(notificationIds) ? new Set(notificationIds.map(String)) : null;

      const all = loadNotifications();
      let changed = false;
      const updated = all.map((notif) => {
        if (!notif) return notif;
        if (!idSet || idSet.has(String(notif.id))) {
          const readList: string[] = Array.isArray(notif.readBy) ? [...notif.readBy] : [];
          if (!readList.includes(uid)) {
            readList.push(uid);
            changed = true;
            return { ...notif, readBy: readList };
          }
        }
        return notif;
      });

      if (changed) {
        saveNotifications(updated);
        io.emit('site-notification:read', { userId: uid, notificationIds: idSet ? Array.from(idSet) : 'all' });
        io.emit('db-update', { collection: 'notifications', data: updated });
      }

      res.json({ success: true, notifications: updated });
    } catch (err: any) {
      res.status(500).json({ error: 'فشل تحديث حالة القراءة' });
    }
  });

  app.delete('/api/notifications/:id', (req, res) => {
    try {
      const caller = resolveCallerContext(req);
      const targetId = String(req.params.id || '');
      const requesterId = String(req.query.userId || caller.userId || '').trim();
      const isTeacherCaller = caller.role === 'teacher';

      const all = loadNotifications();
      let updated: any[];

      if (targetId === 'all' || targetId === 'announcements' || targetId === 'general_chat') {
        if (isTeacherCaller) {
          return res.status(403).json({ error: 'مسح السجل بالكامل متاح للمشرفين فقط.' });
        }
        if (targetId === 'general_chat') {
          updated = all.filter((n) => n && n.targetType !== 'general_chat');
        } else if (targetId === 'announcements') {
          updated = all.filter((n) => n && n.targetType === 'general_chat');
        } else {
          updated = [];
        }
      } else {
        const found = all.find((n) => n && String(n.id) === targetId);
        if (found && isTeacherCaller) {
          const isOwnGeneralMessage =
            found.targetType === 'general_chat' &&
            requesterId !== '' &&
            String(found.senderId) === requesterId;
          if (!isOwnGeneralMessage) {
            return res.status(403).json({ error: 'يمكنك حذف رسائلك في الشات العام فقط.' });
          }
        }
        updated = all.filter((n) => n && String(n.id) !== targetId);
      }

      saveNotifications(updated);
      io.emit('site-notification:deleted', { id: targetId });
      io.emit('db-update', { collection: 'notifications', data: updated });
      res.json({ success: true, notifications: updated });
    } catch (err: any) {
      res.status(500).json({ error: 'فشل حذف الإشعار' });
    }
  });

  // =========================================================================
  // Web Push (Background Mobile/Desktop Notifications) Endpoints
  // =========================================================================
  app.get('/api/notifications/push/public-key', (_req, res) => {
    try {
      const publicKey = getVapidPublicKey();
      res.json({ success: true, publicKey });
    } catch (err: any) {
      console.error('[WebPush] Failed to provide public key:', err);
      res.status(500).json({ error: 'تعذر تجهيز مفتاح إشعارات الجوال.' });
    }
  });

  app.post('/api/notifications/push/subscribe', requireAuth, express.json(), (req, res) => {
    try {
      const { subscription, userId, username, deviceId, role, muted = false } = req.body || {};
      const complexId = String(req.headers['x-complex-id'] || '').trim() || undefined;

      if (
        !subscription ||
        !isValidPushEndpoint(subscription.endpoint) ||
        !subscription.keys ||
        typeof subscription.keys.p256dh !== 'string' ||
        !subscription.keys.p256dh.trim() ||
        typeof subscription.keys.auth !== 'string' ||
        !subscription.keys.auth.trim()
      ) {
        return res.status(400).json({ error: 'بيانات اشتراك إشعارات الجهاز غير صالحة.' });
      }

      const authUser = (req as any).user;
      const verifiedTeacherId =
        authUser?.role === 'teacher' ? String(authUser?.teacherId || authUser?.id || '').trim() : '';
      const cleanUserId =
        verifiedTeacherId || String(userId || authUser?.teacherId || authUser?.id || '').trim();
      if (!cleanUserId) {
        return res.status(400).json({ error: 'معرف المستخدم مطلوب لتفعيل الإشعارات.' });
      }

      const normalizedRole: 'teacher' | 'supervisor' | 'admin' =
        authUser?.role === 'teacher' || role === 'teacher'
          ? 'teacher'
          : role === 'supervisor'
          ? 'supervisor'
          : 'admin';

      const saved = upsertPushSubscription({
        subscription: {
          endpoint: subscription.endpoint,
          keys: {
            p256dh: subscription.keys.p256dh,
            auth: subscription.keys.auth,
          },
        },
        userId: cleanUserId,
        username: username ? String(username) : undefined,
        deviceId: deviceId ? String(deviceId) : undefined,
        role: normalizedRole,
        complexId,
        muted: Boolean(muted),
      });

      res.json({ success: true, muted: saved.muted });
    } catch (err: any) {
      console.error('[WebPush] Subscribe error:', err);
      res.status(500).json({ error: 'تعذر حفظ اشتراك إشعارات الجوال.' });
    }
  });

  app.post('/api/notifications/push/preference', requireAuth, express.json(), (req, res) => {
    try {
      const { userId, muted, endpoint } = req.body || {};
      const authUser = (req as any).user;
      const verifiedTeacherId =
        authUser?.role === 'teacher' ? String(authUser?.teacherId || authUser?.id || '').trim() : '';
      const cleanUserId =
        verifiedTeacherId || String(userId || authUser?.teacherId || authUser?.id || '').trim();
      if (!cleanUserId && !endpoint) {
        return res.status(400).json({ error: 'معرف المستخدم مطلوب لتحديث حالة الإشعارات.' });
      }

      const updatedCount = updatePushMutePreference({
        userId: cleanUserId,
        muted: Boolean(muted),
        endpoint: typeof endpoint === 'string' ? endpoint : undefined,
      });

      res.json({ success: true, muted: Boolean(muted), updatedCount });
    } catch (err: any) {
      console.error('[WebPush] Preference update error:', err);
      res.status(500).json({ error: 'تعذر تحديث حالة إشعارات الجوال.' });
    }
  });

  app.post('/api/notifications/push/unsubscribe', requireAuth, express.json(), (req, res) => {
    try {
      const { endpoint } = req.body || {};
      if (!endpoint || typeof endpoint !== 'string') {
        return res.status(400).json({ error: 'رابط الاشتراك مطلوب.' });
      }
      const removed = removePushSubscription(endpoint);
      res.json({ success: true, removed });
    } catch (err: any) {
      res.status(500).json({ error: 'تعذر إلغاء اشتراك إشعارات الجوال.' });
    }
  });
}
