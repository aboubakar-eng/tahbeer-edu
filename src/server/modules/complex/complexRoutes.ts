/**
 * @module src/server/modules/complex/complexRoutes
 * مسارات API للتقويم الهجري، التراخيص وعزل المجمعات، إعدادات الواجهة، والشبكة المحلية (Complex, Time & Network Routes).
 */

import express, { Express } from 'express';
import fs from 'fs';
import path from 'path';
import { Server as SocketIOServer } from 'socket.io';
import { requireAdmin } from '../../middlewares/authMiddleware';
import { getDbDir } from '../../storage/fileStore';
import {
  fetchHijriDate,
  getComplexInfo,
  saveComplexInfo,
  unlinkComplexAndWipeLocalData,
  getLocalNetworkInfo
} from './complexService';

/**
 * يسجل مسارات المجمعات والتراخيص والتقويم الهجري ومعلومات الشبكة المحلية.
 */
export function registerComplexRoutes(app: Express, io: SocketIOServer): void {
  app.get('/api/time/hijri', async (req, res) => {
    try {
      const hijriData = fetchHijriDate();
      res.json({ success: true, data: hijriData });
    } catch (e) {
      res.status(500).json({ success: false, error: 'Failed to fetch Hijri date' });
    }
  });

  app.get('/api/public/landing-settings', (req, res) => {
    const file = path.join(getDbDir(), 'landing_settings.json');
    if (fs.existsSync(file)) {
      try {
        res.json(JSON.parse(fs.readFileSync(file, 'utf8')));
      } catch (e) {
        res.json({});
      }
    } else {
      res.json({});
    }
  });

  app.post('/api/admin/landing-settings', requireAdmin, express.json(), (req, res) => {
    const file = path.join(getDbDir(), 'landing_settings.json');
    try {
      fs.writeFileSync(file, JSON.stringify(req.body, null, 2), 'utf8');
      res.json({ success: true });
    } catch (e) {
      res.status(500).json({ error: 'حدث خطأ أثناء حفظ الإعدادات.' });
    }
  });

  app.get('/api/complex-info', (req, res) => {
    return res.json(getComplexInfo());
  });

  app.post('/api/complex-info', (req, res) => {
    try {
      const result = saveComplexInfo(req.body, io);
      return res.status(result.status).json(result.body);
    } catch (e) {
      console.error('[Complex Info] Error writing complex_info.json:', e);
      return res.status(500).json({ error: 'Failed to persist complex info' });
    }
  });

  app.post('/api/complex/unlink', (req, res) => {
    try {
      unlinkComplexAndWipeLocalData();
      return res.json({ success: true, message: 'Complex unlinked and local data wiped successfully' });
    } catch (e: any) {
      console.error('[Complex Unlink] Error during unlink:', e);
      return res.status(500).json({ error: 'Failed to unlink complex' });
    }
  });

  app.post('/api/complex/reset-local-data', (req, res) => {
    try {
      unlinkComplexAndWipeLocalData();
      return res.json({ success: true, message: 'Local complex collections wiped successfully' });
    } catch (e: any) {
      console.error('[Complex Data] Error wiping local complex collections:', e);
      return res.status(500).json({ error: 'Failed to reset local complex collections' });
    }
  });

  app.get('/api/network-info', (req, res) => {
    try {
      return res.json(getLocalNetworkInfo());
    } catch (e: any) {
      return res.json({
        success: true,
        localUrl: 'http://localhost:3000',
        localHttpsUrl: 'https://localhost:3443',
        lanUrl: 'http://localhost:3000',
        lanHttpsUrl: 'https://localhost:3443',
        domainUrl: 'http://tahbeer.local:3000',
        domainHttpsUrl: 'https://tahbeer.local:3443',
        networkIps: []
      });
    }
  });

  app.get('/api/system/version-check', async (req, res) => {
    try {
      const systemConfigFile = path.join(getDbDir(), 'system_config.json');
      let localConfig: any = {};
      if (fs.existsSync(systemConfigFile)) {
        try {
          localConfig = JSON.parse(fs.readFileSync(systemConfigFile, 'utf8')) || {};
        } catch (e) {}
      }

      return res.json({
        success: true,
        currentVersion: '1.0.0',
        latestVersion: localConfig.latestVersion || '1.0.0',
        minRequiredVersion: localConfig.minRequiredVersion || '1.0.0',
        releaseNotes: localConfig.releaseNotes || '',
        releaseUrl: localConfig.releaseUrl || 'https://github.com/aloosh1s/tahbeer-app/releases/latest',
        timestamp: new Date().toISOString()
      });
    } catch (err: any) {
      return res.json({
        success: true,
        currentVersion: '1.0.0',
        latestVersion: '1.0.0',
        minRequiredVersion: '1.0.0',
        timestamp: new Date().toISOString()
      });
    }
  });
}
