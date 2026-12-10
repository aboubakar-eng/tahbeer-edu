/**
 * @module src/server/modules/whatsapp/whatsappRoutes
 * مسارات API لإدارة جلسات واتساب، الطوابير، السجل التاريخي، وقوالب الرسائل (WhatsApp & Queue Routes).
 */

import crypto from 'crypto';
import { Express } from 'express';
import fs from 'fs';
import path from 'path';
import { Server as SocketIOServer } from 'socket.io';
import { requireAuth } from '../../middlewares/authMiddleware';
import { isValidTeacherId, sanitizeString, validatePhone } from '../../security';
import { robustDeleteFolder } from '../../storage/fileStore';
import { maskAccount, maskQueueArray, maskHistoryArray } from './whatsappMasking';
import { WhatsAppManager } from './whatsappEngine';
import { savePortableDispatchBatch, getPortableDispatchBatch, PortableDispatchItem } from './whatsappStorage';

/**
 * يسجل مسارات واتساب، الطابور، السجل التاريخي، وإعدادات القوالب.
 */
export function registerWhatsAppRoutes(app: Express, io: SocketIOServer, wa: WhatsAppManager): void {
  const {
    clients,
    whatsappStatuses,
    qrCodes,
    queues,
    isProcessingMap,
    sendingHistory,
    registeredAccounts,
    getSettings,
    saveSettings,
    saveQueues,
    saveRegisteredAccounts,
    reclaimIdleBrowserSlotIfNeeded,
    createWhatsAppClient,
    destroyWhatsAppClientAndClean,
    triggerOnDemandClient
  } = wa;

  app.get('/api/history-all', requireAuth, (req, res) => {
    const allHistory: any[] = [];
    sendingHistory.forEach((history) => {
      allHistory.push(...history);
    });
    allHistory.sort(
      (a, b) => new Date(b.sentAt || b.failedAt).getTime() - new Date(a.sentAt || a.failedAt).getTime()
    );
    const sliced = allHistory.slice(0, 100);
    res.json(maskHistoryArray(sliced));
  });

  app.get('/api/history/:teacherId', requireAuth, (req, res) => {
    const { teacherId } = req.params;
    if (!isValidTeacherId(teacherId)) {
      return res.status(400).json({ error: 'معرف المعلم غير صالح أو أمنيته مرفوضة' });
    }
    const rawHistory = sendingHistory.get(teacherId) || [];
    res.json({ history: maskHistoryArray(rawHistory) });
  });

  app.get('/api/whatsapp/instances', requireAuth, (req, res) => {
    const instances: Record<string, any> = {};
    whatsappStatuses.forEach((status, teacherId) => {
      instances[teacherId] = {
        status,
        qr: qrCodes.get(teacherId),
        account: maskAccount(registeredAccounts.get(teacherId))
      };
    });
    registeredAccounts.forEach((info, teacherId) => {
      if (!whatsappStatuses.has(teacherId)) {
        whatsappStatuses.set(teacherId, 'disconnected');
        instances[teacherId] = {
          status: 'disconnected',
          account: maskAccount(info)
        };
      }
    });
    res.json(instances);
  });

  app.post('/api/whatsapp/init', requireAuth, async (req, res) => {
    const { teacherId } = req.body;
    if (!teacherId || !isValidTeacherId(teacherId)) {
      return res.status(400).json({ error: 'يجب توفير معرف معلم صحيح (حروف وأرقام فقط بطول أقل من 50 حرف)' });
    }
    const currentStatus = whatsappStatuses.get(teacherId);
    if (['starting', 'initializing', 'qr', 'ready', 'loading'].includes(currentStatus || '')) {
      return res.json({ success: true, alreadyActive: true });
    }

    await reclaimIdleBrowserSlotIfNeeded(teacherId);

    const activeCount = clients.size;
    if (activeCount >= 3) {
      return res.status(400).json({
        error:
          'كامل الطاقة الاستيعابية مشغولة حالياً (الحد الأقصى 3 متصفحات متزامنة) لتجنب توقف السيرفر. يرجى الانتظار لحين إغلاق إحدى الجلسات تلقائياً عند خمولها 5 دقائق.'
      });
    }

    whatsappStatuses.set(teacherId, 'starting');
    io.emit('whatsapp-status-update', { teacherId, status: 'starting', message: 'جاري تشغيل المتصفح...' });
    createWhatsAppClient(teacherId).catch((err) => {
      whatsappStatuses.set(teacherId, 'failure');
      io.emit('whatsapp-status-update', { teacherId, status: 'failure', message: sanitizeString(err.message, 200) });
    });
    res.json({ success: true });
  });

  app.post('/api/whatsapp/reset-all', requireAuth, async (req, res) => {
    try {
      const allTeachers = Array.from(registeredAccounts.keys());
      const activeClients = Array.from(clients.keys());
      const teachersToReset = new Set([...allTeachers, ...activeClients]);

      for (const teacherId of teachersToReset) {
        const previousStatus = whatsappStatuses.get(teacherId);
        whatsappStatuses.set(teacherId, 'disconnected');
        registeredAccounts.delete(teacherId);

        const client = clients.get(teacherId);
        if (client && (previousStatus === 'ready' || previousStatus === 'authenticated')) {
          try {
            await Promise.race([
              client.logout(),
              new Promise((_, reject) => setTimeout(() => reject(new Error('Timeout')), 4000))
            ]);
          } catch (e) {}
        }

        await destroyWhatsAppClientAndClean(teacherId);
        whatsappStatuses.set(teacherId, 'disconnected');
      }

      await new Promise((r) => setTimeout(r, 1000));

      for (const relFolder of ['.wwebjs_auth', 'whatsapp_sessions', '.wwebjs_cache']) {
        const targetPath = path.join(process.cwd(), relFolder);
        if (fs.existsSync(targetPath)) {
          try {
            fs.rmSync(targetPath, { recursive: true, force: true });
            fs.mkdirSync(targetPath, { recursive: true });
          } catch (e) {}
        }
      }

      qrCodes.clear();
      queues.clear();
      isProcessingMap.clear();
      registeredAccounts.clear();

      saveRegisteredAccounts();
      saveQueues();

      io.emit('whatsapp-status-all-disconnected', { message: 'تم قطع جميع الاتصالات ومسح الجلسات بنجاح.' });
      res.json({ success: true });
    } catch (error: any) {
      res.status(500).json({ error: sanitizeString(error.message, 200) });
    }
  });

  app.post('/api/whatsapp/reset', requireAuth, async (req, res) => {
    const { teacherId } = req.body;
    if (!teacherId || !isValidTeacherId(teacherId)) {
      return res.status(400).json({ error: 'يجب توفير معرف معلم صحيح ولا يمكن كسر المسار' });
    }
    try {
      const previousStatus = whatsappStatuses.get(teacherId);
      whatsappStatuses.set(teacherId, 'disconnected');

      registeredAccounts.delete(teacherId);
      saveRegisteredAccounts();

      const client = clients.get(teacherId);
      if (client && (previousStatus === 'ready' || previousStatus === 'authenticated')) {
        try {
          await Promise.race([
            client.logout(),
            new Promise((_, reject) => setTimeout(() => reject(new Error('Timeout')), 4000))
          ]);
        } catch (e) {}
      }

      await destroyWhatsAppClientAndClean(teacherId);
      whatsappStatuses.set(teacherId, 'disconnected');
      await new Promise((r) => setTimeout(r, 2000));

      await robustDeleteFolder(path.join(process.cwd(), 'whatsapp_sessions', `teacher_${teacherId}`));
      await robustDeleteFolder(path.join(process.cwd(), 'whatsapp_sessions', `session-teacher_${teacherId}`));
      await robustDeleteFolder(path.join(process.cwd(), '.wwebjs_auth', `teacher_${teacherId}`));
      await robustDeleteFolder(path.join(process.cwd(), '.wwebjs_auth', `session-teacher_${teacherId}`));
      await robustDeleteFolder(path.join(process.cwd(), '.wwebjs_cache', `teacher_${teacherId}`));

      qrCodes.delete(teacherId);
      queues.delete(teacherId);
      isProcessingMap.delete(teacherId);

      saveQueues();
      io.emit('whatsapp-status-update', {
        teacherId,
        status: 'disconnected',
        message: 'تم قطع الاتصال ومسح الجلسة بنجاح.',
        account: null
      });
      res.json({ success: true });
    } catch (error: any) {
      res.status(500).json({ error: sanitizeString(error.message, 200) });
    }
  });

  app.get('/api/settings', requireAuth, (req, res) => {
    res.json(getSettings());
  });

  app.post('/api/settings', requireAuth, (req, res) => {
    const settings = getSettings();
    const body = req.body;
    if (body && typeof body === 'object') {
      if (body.minDelay !== undefined) {
        const val = Number(body.minDelay);
        if (!isNaN(val) && val >= 1000 && val <= 180000) {
          settings.minDelay = val;
        }
      }
      if (body.maxDelay !== undefined) {
        const val = Number(body.maxDelay);
        if (!isNaN(val) && val >= 1000 && val <= 180000) {
          settings.maxDelay = val;
        }
      }
      if (body.adminPhone !== undefined && typeof body.adminPhone === 'string') {
        const san = validatePhone(body.adminPhone);
        if (san !== null || body.adminPhone.trim() === '') {
          settings.adminPhone = san || '';
        }
      }
      if (body.templates && typeof body.templates === 'object') {
        const keys = Object.keys(settings.templates) as Array<keyof typeof settings.templates>;
        for (const k of keys) {
          if (body.templates[k] !== undefined && typeof body.templates[k] === 'string') {
            settings.templates[k] = body.templates[k].slice(0, 4000);
          }
        }
      }
    }
    saveSettings();
    res.json(settings);
  });

  app.get('/api/queue/:teacherId', requireAuth, (req, res) => {
    const { teacherId } = req.params;
    if (!isValidTeacherId(teacherId)) {
      return res.status(400).json({ error: 'معرف المعلم غير صالح' });
    }
    res.json({
      queue: maskQueueArray(queues.get(teacherId) || []),
      isProcessing: isProcessingMap.get(teacherId) || false
    });
  });

  app.post('/api/queue/add', requireAuth, (req, res) => {
    const { teacherId, items } = req.body;
    if (!teacherId || !isValidTeacherId(teacherId)) {
      return res.status(400).json({ error: 'يجب توفير معرف معلم صحيح وأمن' });
    }
    if (!Array.isArray(items)) {
      return res.status(400).json({ error: 'عنصر الإضافة للطابور يجب أن يكون مصفوفة صحيحة' });
    }

    const settings = getSettings();
    const newItems: any[] = [];
    for (const item of items) {
      if (!item || typeof item !== 'object') continue;
      const phone = validatePhone(item.phone);
      if (!phone) continue;

      const cleanMessage = sanitizeString(item.message, 4000);
      const cleanRecipientName = sanitizeString(item.recipientName, 100);

      const cleanedItem = {
        ...item,
        phone,
        message: cleanMessage,
        recipientName: cleanRecipientName,
        id: Math.random().toString(36).substr(2, 9),
        status: 'pending'
      };
      newItems.push(cleanedItem);

      if (settings.adminPhone && phone !== settings.adminPhone) {
        const adminPhoneClean = validatePhone(settings.adminPhone);
        if (adminPhoneClean) {
          newItems.push({
            ...cleanedItem,
            phone: adminPhoneClean,
            recipientName: 'نسخة للإدارة',
            id: Math.random().toString(36).substr(2, 9),
            status: 'pending'
          });
        }
      }
    }

    const currentQueue = queues.get(teacherId) || [];
    const updatedQueue = [...currentQueue, ...newItems];
    queues.set(teacherId, updatedQueue);
    saveQueues();

    io.emit('queue-update', { teacherId, queue: maskQueueArray(updatedQueue) });
    triggerOnDemandClient(teacherId);

    res.json({ success: true, count: newItems.length });
  });

  app.post('/api/queue/clear', requireAuth, (req, res) => {
    const { teacherId } = req.body;
    if (!teacherId || !isValidTeacherId(teacherId)) {
      return res.status(400).json({ error: 'معرف المعلم غير صالح' });
    }
    queues.set(teacherId, []);
    saveQueues();
    io.emit('queue-update', { teacherId, queue: [] });
    res.json({ success: true });
  });

  app.post('/api/whatsapp/dispatch-batch', requireAuth, (req, res) => {
    const { title, siteName, items } = req.body || {};
    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ error: 'قائمة الرسائل مطلوبة ولا يمكن أن تكون فارغة' });
    }

    const sanitizedItems: PortableDispatchItem[] = [];
    for (let i = 0; i < Math.min(items.length, 500); i++) {
      const raw = items[i];
      if (!raw || typeof raw !== 'object') continue;
      const phone = validatePhone(raw.phone);
      if (!phone) continue;
      sanitizedItems.push({
        id: sanitizeString(raw.id, 64) || `msg-${i + 1}`,
        recipientName: sanitizeString(raw.recipientName, 120) || `مستلم ${i + 1}`,
        phone,
        message: sanitizeString(raw.message, 4000),
        type: sanitizeString(raw.type, 40) || 'attendance',
        attendanceStatus: sanitizeString(raw.attendanceStatus, 30) || undefined,
        circleName: sanitizeString(raw.circleName, 100) || undefined,
      });
    }

    if (sanitizedItems.length === 0) {
      return res.status(400).json({ error: 'لم يتم العثور على أرقام هواتف صالحة في الدفعة' });
    }

    const token = crypto.randomBytes(16).toString('hex');
    const batch = {
      token,
      title: sanitizeString(title, 150) || 'دفعة إرسال رسائل تحبير',
      siteName: sanitizeString(siteName, 120) || 'نظام تحبير لإدارة الحلقات',
      createdAt: new Date().toISOString(),
      items: sanitizedItems,
    };

    savePortableDispatchBatch(batch);
    res.status(201).json({ success: true, token, batch });
  });

  app.get('/api/whatsapp/dispatch-batch/:token', (req, res) => {
    const { token } = req.params;
    const batch = getPortableDispatchBatch(token);
    if (!batch) {
      return res.status(404).json({ error: 'رابط الإرسال غير موجود أو منتهي الصلاحية' });
    }
    res.json(batch);
  });
}
