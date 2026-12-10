/**
 * @module src/server/modules/tracking/trackingSettingsRoutes
 * مسارات API لإعدادات الشهر الأكاديمي، الخصومات والأوزان، وإعدادات الرصد ومسارات الحلقات.
 */

import express, { Express } from 'express';
import { Server as SocketIOServer } from 'socket.io';
import {
  getAcademicSettings,
  saveAcademicSettings,
  getPenaltiesSettings,
  savePenaltiesSettings,
  getCircleTrackingSettings,
  saveCircleTrackingSettings
} from './trackingSettingsService';

/**
 * يسجل مسارات إعدادات الدورة الأكاديمية، أوزان التقييم، ومسارات الرصد للحلقات.
 */
export function registerTrackingSettingsRoutes(app: Express, io: SocketIOServer): void {
  app.get('/api/academic-settings', (req: any, res: any) => {
    const rawComplexId = (req.query.complexId || req.headers['x-complex-id'] || '').toString().trim();
    return res.json(getAcademicSettings(rawComplexId));
  });

  app.post('/api/academic-settings', express.json(), (req: any, res: any) => {
    try {
      const headerComplexId = (req.headers['x-complex-id'] || '').toString().trim();
      const payload = saveAcademicSettings(req.body, headerComplexId, io);
      return res.json({ success: true, settings: payload });
    } catch (err) {
      console.error('[Academic Settings] Failed to save settings:', err);
      return res.status(500).json({ error: 'Failed to save academic settings' });
    }
  });

  app.get('/api/penalties-settings', (req: any, res: any) => {
    const rawComplexId = (req.query.complexId || req.headers['x-complex-id'] || '').toString().trim();
    const resolvedSettings = getPenaltiesSettings(rawComplexId);
    return res.json({ success: true, settings: resolvedSettings });
  });

  app.post('/api/penalties-settings', express.json(), (req: any, res: any) => {
    try {
      const headerComplexId = (req.headers['x-complex-id'] || '').toString().trim();
      const payload = savePenaltiesSettings(req.body, headerComplexId, io);
      return res.json({ success: true, settings: payload });
    } catch (err) {
      console.error('[Penalties Settings] Failed to save settings:', err);
      return res.status(500).json({ error: 'Failed to save penalties settings' });
    }
  });

  app.get('/api/circle-tracking-settings', (req: any, res: any) => {
    const rawComplexId = (req.query.complexId || req.headers['x-complex-id'] || '').toString().trim();
    const settings = getCircleTrackingSettings(rawComplexId);
    return res.json({ success: true, data: settings });
  });

  app.post('/api/circle-tracking-settings', express.json({ limit: '50mb' }), (req: any, res: any) => {
    try {
      const headerComplexId = (req.headers['x-complex-id'] || '').toString().trim();
      const payload = saveCircleTrackingSettings(req.body, headerComplexId, io);
      return res.json({ success: true, data: payload });
    } catch (err) {
      console.error('[Circle Tracking Settings] Failed to save:', err);
      return res.status(500).json({ error: 'Failed to save circle tracking settings' });
    }
  });
}
