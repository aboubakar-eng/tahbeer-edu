/**
 * @module src/server/modules/archives/archivesRoutes
 * مسارات API لأرشفة الشهر ذرياً مع إنشاء نسخة أمان تلقائية.
 */

import express, { Express } from 'express';
import { Server as SocketIOServer } from 'socket.io';
import { requireAdmin } from '../../middlewares/authMiddleware';
import { archiveMonthAtomically } from './archivesService';

/**
 * يسجل مسار أرشفة الشهر (`POST /api/admin/archive-month`).
 */
export function registerArchivesRoutes(app: Express, io: SocketIOServer): void {
  app.post('/api/admin/archive-month', requireAdmin, express.json({ limit: '100mb' }), (req: any, res: any) => {
    try {
      const { archive } = req.body || {};
      if (!archive || !archive.id) {
        return res.status(400).json({ error: 'بيانات الأرشيف غير مكتملة' });
      }
      const result = archiveMonthAtomically(archive, io);
      return res.json(result);
    } catch (err: any) {
      console.error('[Archive API] Failed to save month archive on server disk:', err);
      return res
        .status(500)
        .json({ error: 'فشل حفظ الأرشيف على القرص في الخادم المركزي: ' + (err.message || err) });
    }
  });
}
