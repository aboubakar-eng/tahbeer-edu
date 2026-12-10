/**
 * @module src/server/modules/data/collectionsRoutes
 * مسارات API لمجموعات البيانات (الطلاب، الحلقات، المعلمين، الحضور، الرصد) والمزامنة الجزئية Delta Sync.
 */

import express, { Express } from 'express';
import { param } from 'express-validator';
import { Server as SocketIOServer } from 'socket.io';
import { requireAuth, handleValidationErrors } from '../../middlewares/authMiddleware';
import {
  getCollectionData,
  markCollectionItemsSynced,
  saveCollectionData,
  patchCollectionDelta
} from './collectionsService';

/**
 * يسجل مسارات القراءة والحفظ والمزامنة الجزئية لجميع مجموعات البيانات (`/api/data/:collection`).
 */
export function registerCollectionsRoutes(app: Express, io: SocketIOServer): void {
  app.get('/api/data/:collection', requireAuth, (req: any, res: any) => {
    const queryIds = req.query.ids ? String(req.query.ids) : undefined;
    const data = getCollectionData(req.params.collection, req.user, queryIds);
    return res.json(data);
  });

  app.post('/api/data/:collection/mark-synced', requireAuth, express.json(), (req: any, res: any) => {
    try {
      const { ids = [] } = req.body || {};
      const updatedCount = markCollectionItemsSynced(req.params.collection, ids);
      return res.json({ success: true, count: updatedCount });
    } catch (e) {
      console.error(`[DB] Error marking items synced for ${req.params.collection}:`, e);
      return res.status(500).json({ error: 'Failed to update sync status' });
    }
  });

  app.post(
    '/api/data/:collection',
    requireAuth,
    express.json({ limit: '50mb' }),
    [param('collection').trim().matches(/^[a-zA-Z0-9_]+$/).withMessage('اسم المجموعة غير صالح')],
    handleValidationErrors,
    (req: any, res: any) => {
      try {
        const result = saveCollectionData(req.params.collection, req.user, req.body, io);
        return res.status(result.status).json(result.body);
      } catch (error) {
        console.error(`[DB] Error saving collection ${req.params.collection}:`, error);
        return res.status(500).json({ error: 'Failed to save data' });
      }
    }
  );

  app.patch(
    '/api/data/:collection',
    requireAuth,
    express.json({ limit: '50mb' }),
    [param('collection').trim().matches(/^[a-zA-Z0-9_]+$/).withMessage('اسم المجموعة غير صالح')],
    handleValidationErrors,
    (req: any, res: any) => {
      try {
        const result = patchCollectionDelta(req.params.collection, req.user, req.body, io);
        return res.status(result.status).json(result.body);
      } catch (error) {
        console.error(`[DB] Error patching collection ${req.params.collection}:`, error);
        return res.status(500).json({ error: 'Failed to patch data' });
      }
    }
  );
}
