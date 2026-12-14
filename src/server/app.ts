/**
 * @module src/server/app
 * مصنع تهيئة تطبيق الخادم المركزي (Express + Socket.IO + Domain Modules Factory).
 * يربط جميع وحدات الخادم (المصادقة، الصلاحيات، الطلاب، الحلقات، الحضور، الرصد، الأرشفة، المزامنة، واتساب، التراخيص، والنسخ الاحتياطي).
 */

import fs from 'fs';
import path from 'path';
import helmet from 'helmet';
import express, { Express } from 'express';
import cors from 'cors';
import { createServer, Server as HttpServer } from 'http';
import { Server as SocketIOServer } from 'socket.io';
import { getDbDir, getBackupsDir } from './storage/fileStore';
import { createWhatsAppManager, WhatsAppManager } from './modules/whatsapp/whatsappEngine';
import { registerAuthRoutes } from './modules/auth/authRoutes';
import { registerWhatsAppRoutes } from './modules/whatsapp/whatsappRoutes';
import { registerParentReportsRoutes } from './modules/parentReports/parentReportsRoutes';
import { registerComplexRoutes } from './modules/complex/complexRoutes';
import { registerTrackingSettingsRoutes } from './modules/tracking/trackingSettingsRoutes';
import { registerCollectionsRoutes } from './modules/data/collectionsRoutes';
import { registerBackupRoutes } from './modules/backup/backupRoutes';
import { registerArchivesRoutes } from './modules/archives/archivesRoutes';
import { registerNotificationsRoutes } from './modules/notifications/notificationsRoutes';
import { registerCyclesRoutes } from './modules/cycles/cyclesRoutes';
import { ensureLegacyArchivesMigratedOnServer } from './modules/cycles/cyclesMigrationService';

export interface TahbeerServerBundle {
  app: Express;
  httpServer: HttpServer;
  io: SocketIOServer;
  waManager: WhatsAppManager;
}

/**
 * ينشئ ويهيئ تطبيق Express وخادم HTTP وSocket.IO ويربط جميع مسارات الوحدات المستقلة.
 */
export function createTahbeerServerApp(): TahbeerServerBundle {
  // Ensure storage folders exist
  getDbDir();
  getBackupsDir();
  try {
    ensureLegacyArchivesMigratedOnServer();
  } catch (migrationErr) {
    console.warn('[Server Startup] Legacy archive migration notice:', migrationErr);
  }

  const app = express();
  const httpServer = createServer(app);
  const io = new SocketIOServer(httpServer, {
    cors: {
      origin: '*',
      methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['*'],
      credentials: false
    }
  });

  app.set('trust proxy', true);

  app.use(
    cors({
      origin: '*',
      methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS', 'PATCH'],
      allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With', 'x-complex-id', 'x-user-role', 'Accept'],
      credentials: false,
      maxAge: 86400
    })
  );

  app.options('*', cors());
  app.use(
    helmet({
      contentSecurityPolicy: false,
      crossOriginEmbedderPolicy: false,
      crossOriginOpenerPolicy: false,
      crossOriginResourcePolicy: false,
      xFrameOptions: false,
    }),
  );
  app.use(express.json({ limit: '100mb' }));
  app.use(express.urlencoded({ limit: '100mb', extended: true }));

  const waManager = createWhatsAppManager(io);

  // Register modular domain routes
  registerComplexRoutes(app, io);
  registerAuthRoutes(app);
  registerWhatsAppRoutes(app, io, waManager);
  registerParentReportsRoutes(app);
  registerTrackingSettingsRoutes(app, io);
  registerCollectionsRoutes(app, io);
  registerBackupRoutes(app, io);
  registerArchivesRoutes(app, io);
  registerNotificationsRoutes(app, io);
  registerCyclesRoutes(app, io);

  // مسار احتياطي موثوق لملف المصحف المحلي (604 صفحات) مع تخزين مؤقت في الذاكرة
  let cachedMushafJsonBuffer: Buffer | null = null;
  app.get('/api/mushaf/pages', (_req, res) => {
    try {
      if (!cachedMushafJsonBuffer) {
        const candidates = [
          path.join(process.cwd(), 'public', 'mushaf', 'mushaf-uthmani-604.json'),
          path.join(process.cwd(), 'dist', 'mushaf', 'mushaf-uthmani-604.json'),
        ];
        const foundPath = candidates.find((p) => fs.existsSync(p));
        if (!foundPath) {
          res.status(404).json({ error: 'ملف المصحف المحلي غير متوفر على الخادم' });
          return;
        }
        cachedMushafJsonBuffer = fs.readFileSync(foundPath);
      }
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.setHeader('Cache-Control', 'public, max-age=86400');
      res.send(cachedMushafJsonBuffer);
    } catch (err) {
      console.error('[Mushaf API] Failed to read local mushaf JSON:', err);
      res.status(500).json({ error: 'تعذر قراءة ملف المصحف المحلي' });
    }
  });

  return { app, httpServer, io, waManager };
}
