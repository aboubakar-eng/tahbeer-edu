/**
 * @module src/server/modules/cycles/cyclesRoutes
 * مسارات API للدورات الأكاديمية المستقلة، الإجازات (المجمع والحلقات)، والإغلاق الآمن للدورة.
 */

import express, { Express } from 'express';
import { body, param } from 'express-validator';
import { Server as SocketIOServer } from 'socket.io';
import { handleValidationErrors, requireAdmin, requireAuth } from '../../middlewares/authMiddleware';
import {
  addHolidayOnServer,
  closeCycleAtomicallyOnServer,
  createCycleOnServer,
  deleteHolidayOnServer,
  listCyclesAndHolidays,
  updateCycleOnServer,
} from './cyclesService';

export function registerCyclesRoutes(app: Express, io: SocketIOServer): void {
  app.get('/api/cycles', requireAuth, (req: any, res: any) => {
    try {
      const requestedComplexId = (req.query?.complexId || req.headers['x-complex-id'] || '').toString().trim();
      return res.json(listCyclesAndHolidays(req.user, requestedComplexId));
    } catch (err: any) {
      console.error('[Cycles API] Failed to fetch cycles:', err);
      return res.status(500).json({ error: 'فشل جلب بيانات الدورات والإجازات.' });
    }
  });

  app.post(
    '/api/cycles',
    requireAdmin,
    express.json(),
    [
      body('name').isString().trim().isLength({ min: 1, max: 120 }).withMessage('اسم الدورة مطلوب'),
      body('startDate').isString().matches(/^\d{4}-\d{1,2}-\d{1,2}/).withMessage('تاريخ البداية غير صالح'),
    ],
    handleValidationErrors,
    (req: any, res: any) => {
      try {
        const result = createCycleOnServer(req.body, req.user, io);
        return res.status(result.status).json(result.body);
      } catch (err: any) {
        console.error('[Cycles API] Failed to create cycle:', err);
        return res.status(500).json({ error: err?.message || 'فشل إنشاء الدورة الأكاديمية.' });
      }
    },
  );

  app.patch(
    '/api/cycles/:cycleId',
    requireAdmin,
    express.json(),
    [param('cycleId').trim().matches(/^[a-zA-Z0-9_-]{1,80}$/).withMessage('معرف الدورة غير صالح')],
    handleValidationErrors,
    (req: any, res: any) => {
      try {
        const result = updateCycleOnServer(req.params.cycleId, req.body, req.user, io);
        return res.status(result.status).json(result.body);
      } catch (err: any) {
        console.error('[Cycles API] Failed to update cycle:', err);
        return res.status(500).json({ error: err?.message || 'فشل تحديث الدورة الأكاديمية.' });
      }
    },
  );

  app.post(
    '/api/cycles/:cycleId/close',
    requireAdmin,
    express.json({ limit: '100mb' }),
    [param('cycleId').trim().matches(/^[a-zA-Z0-9_-]{1,80}$/).withMessage('معرف الدورة غير صالح')],
    handleValidationErrors,
    (req: any, res: any) => {
      try {
        const result = closeCycleAtomicallyOnServer(req.params.cycleId, req.body, req.user, io);
        return res.status(result.status).json(result.body);
      } catch (err: any) {
        console.error('[Cycles API] Failed to close cycle:', err);
        return res.status(500).json({ error: err?.message || 'فشل إغلاق وأرشفة الدورة.' });
      }
    },
  );

  app.post(
    '/api/holidays',
    requireAdmin,
    express.json(),
    [
      body('name').isString().trim().isLength({ min: 1, max: 100 }).withMessage('اسم الإجازة مطلوب'),
      body('startDate').isString().matches(/^\d{4}-\d{1,2}-\d{1,2}/).withMessage('تاريخ بداية الإجازة غير صالح'),
      body('scope').optional().isIn(['complex', 'circle']).withMessage('نطاق الإجازة غير صالح'),
    ],
    handleValidationErrors,
    (req: any, res: any) => {
      try {
        const result = addHolidayOnServer(req.body, req.user, io);
        return res.status(result.status).json(result.body);
      } catch (err: any) {
        console.error('[Cycles API] Failed to add holiday:', err);
        return res.status(500).json({ error: err?.message || 'فشل حفظ الإجازة.' });
      }
    },
  );

  app.delete(
    '/api/holidays/:holidayId',
    requireAdmin,
    [param('holidayId').trim().matches(/^[a-zA-Z0-9_-]{1,80}$/).withMessage('معرف الإجازة غير صالح')],
    handleValidationErrors,
    (req: any, res: any) => {
      try {
        const result = deleteHolidayOnServer(req.params.holidayId, req.user, io);
        return res.status(result.status).json(result.body);
      } catch (err: any) {
        console.error('[Cycles API] Failed to delete holiday:', err);
        return res.status(500).json({ error: err?.message || 'فشل حذف الإجازة.' });
      }
    },
  );
}
