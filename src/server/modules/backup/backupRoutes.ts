/**
 * @module src/server/modules/backup/backupRoutes
 * مسارات API للنسخ الاحتياطي المركزي، اللقطات الاحتياطية (Snapshots)، الاستعادة، والمسح الشامل/الجزئي.
 */

import express, { Express } from 'express';
import fs from 'fs';
import path from 'path';
import { Server as SocketIOServer } from 'socket.io';
import { requireAdmin } from '../../middlewares/authMiddleware';
import { getBackupsDir, readJsonFileSafe, writeJsonFileAtomic } from '../../storage/fileStore';
import { gatherFullServerBackupData, listServerSnapshots, createServerSnapshot } from './backupService';
import { executeServerDatabaseRestore, executeSystemDataWipe } from './restoreService';

/**
 * يسجل مسارات النسخ الاحتياطي والاستعادة واللقطات والمسح (`/api/admin/system/*`).
 */
export function registerBackupRoutes(app: Express, io: SocketIOServer): void {
  app.get('/api/admin/system/backup', requireAdmin, (req: any, res: any) => {
    try {
      const { data, stats } = gatherFullServerBackupData();
      res.json({
        version: '2.1',
        timestamp: new Date().toISOString(),
        exportedPeriod: 'all',
        exportedPeriods: 'all',
        source: 'central_server',
        stats,
        data
      });
    } catch (err: any) {
      console.error('[Backup API] Failed to generate central system backup:', err);
      res.status(500).json({ error: 'فشل تجميع النسخة الاحتياطية من الخادم المركزي' });
    }
  });

  app.post('/api/admin/system/restore', requireAdmin, express.json({ limit: '100mb' }), (req: any, res: any) => {
    try {
      const payload = req.body;
      if (!payload) {
        return res.status(400).json({ error: 'ملف البيانات المرفوع فارغ' });
      }
      const result = executeServerDatabaseRestore(payload, io);
      res.json({
        success: true,
        mode: result.isPartialPeriodRestore ? 'partial' : 'full',
        targetPeriods: result.targetPeriods,
        message: result.isPartialPeriodRestore
          ? `تم تحديث واستعادة بيانات الفترات المحددة (${(result.targetPeriods as string[]).join('، ')}) فقط دون المساس ببيانات باقي الفترات!`
          : 'تمت استعادة كافة البيانات وحفظها بنجاح في الخادم المحلي المركزي!',
        stats: result.stats,
        mergedData: result.mergedData
      });
    } catch (err: any) {
      console.error('[Restore API] Critical error restoring database:', err);
      res
        .status(500)
        .json({ error: 'حدث خطأ أثناء حفظ واستعادة البيانات في الخادم المركزي: ' + (err.message || err) });
    }
  });

  app.get('/api/admin/system/snapshots', requireAdmin, (req: any, res: any) => {
    try {
      return res.json(listServerSnapshots());
    } catch (err: any) {
      return res.status(500).json({ error: 'فشل جلب قائمة النسخ الاحتياطية' });
    }
  });

  app.post('/api/admin/system/snapshots', requireAdmin, express.json({ limit: '100mb' }), (req: any, res: any) => {
    try {
      const { name, customData, exportedPeriods } = req.body || {};
      const snapDoc = createServerSnapshot({ name, customData, exportedPeriods });
      res.json({
        success: true,
        snapshot: {
          id: snapDoc.id,
          name: snapDoc.name,
          timestamp: snapDoc.timestamp,
          exportedPeriods: snapDoc.exportedPeriods,
          counts: snapDoc.counts
        }
      });
    } catch (err: any) {
      console.error('[Snapshot Create] Error:', err);
      res.status(500).json({ error: 'فشل حفظ النسخة الاحتياطية على الخادم' });
    }
  });

  app.get('/api/admin/system/snapshots/:id', requireAdmin, (req: any, res: any) => {
    try {
      const snapId = req.params.id.replace(/[^a-zA-Z0-9_-]/g, '');
      const filePath = path.join(getBackupsDir(), `${snapId}.json`);
      if (!fs.existsSync(filePath)) {
        return res.status(404).json({ error: 'ملف النسخة الاحتياطية غير موجود على الخادم' });
      }
      const parsed = readJsonFileSafe(filePath, {});
      res.json(parsed);
    } catch (err: any) {
      res.status(500).json({ error: 'فشل تحميل النسخة الاحتياطية' });
    }
  });

  app.patch('/api/admin/system/snapshots/:id', requireAdmin, express.json(), (req: any, res: any) => {
    try {
      const snapId = req.params.id.replace(/[^a-zA-Z0-9_-]/g, '');
      const filePath = path.join(getBackupsDir(), `${snapId}.json`);
      if (!fs.existsSync(filePath)) {
        return res.status(404).json({ error: 'ملف النسخة الاحتياطية غير موجود' });
      }
      const parsed = readJsonFileSafe<any>(filePath, {});
      parsed.name = (req.body?.name || parsed.name || snapId).trim();
      writeJsonFileAtomic(filePath, parsed);
      res.json({ success: true, name: parsed.name });
    } catch (err: any) {
      res.status(500).json({ error: 'فشل تعديل اسم النسخة الاحتياطية' });
    }
  });

  app.delete('/api/admin/system/snapshots/:id', requireAdmin, (req: any, res: any) => {
    try {
      const snapId = req.params.id.replace(/[^a-zA-Z0-9_-]/g, '');
      const filePath = path.join(getBackupsDir(), `${snapId}.json`);
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
      }
      res.json({ success: true });
    } catch (err: any) {
      res.status(500).json({ error: 'فشل حذف النسخة الاحتياطية' });
    }
  });

  app.post('/api/admin/system/snapshots/:id/restore', requireAdmin, express.json(), (req: any, res: any) => {
    try {
      const snapId = req.params.id.replace(/[^a-zA-Z0-9_-]/g, '');
      const filePath = path.join(getBackupsDir(), `${snapId}.json`);
      if (!fs.existsSync(filePath)) {
        return res.status(404).json({ error: 'ملف النسخة الاحتياطية غير موجود على الخادم' });
      }

      const parsed = readJsonFileSafe<any>(filePath, {});
      const targetPeriods = req.body?.targetPeriods || req.body?.period || 'all';
      const restoreArchivesOnly = Boolean(req.body?.restoreArchivesOnly);
      const result = executeServerDatabaseRestore(
        {
          ...parsed,
          targetPeriods,
          restoreArchivesOnly
        },
        io
      );

      res.json({
        success: true,
        mode: result.restoreArchivesOnly ? 'archives_only' : result.isPartialPeriodRestore ? 'partial' : 'full',
        restoreArchivesOnly: Boolean(result.restoreArchivesOnly),
        targetPeriods: result.targetPeriods,
        stats: result.stats,
        mergedData: result.mergedData,
        message: result.restoreArchivesOnly
          ? `تم استعادة سجل الأرشيف فقط من النسخة [${parsed.name || snapId}] بنجاح دون المساس بأي بيانات أخرى!`
          : `تم استعادة النسخة [${parsed.name || snapId}] بنجاح!`
      });
    } catch (err: any) {
      console.error('[Snapshot Restore] Failed:', err);
      res.status(500).json({ error: 'فشل استعادة النسخة المحددة من الخادم' });
    }
  });

  app.post('/api/admin/system/wipe', requireAdmin, express.json(), (req: any, res: any) => {
    try {
      const result = executeSystemDataWipe(req.body, io);
      res.json(result);
    } catch (err: any) {
      console.error('[Wipe API] Error wiping system data:', err);
      res.status(500).json({ error: 'حدث خطأ أثناء تنفيذ المسح الشامل للبيانات: ' + (err.message || err) });
    }
  });
}
