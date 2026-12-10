/**
 * @module server
 * نقطة الدخول الرئيسية لخادم تحبير 2.0 (Tahbeer 2.0 Server Entrypoint).
 * يهيئ بيئة التشغيل، يستدعي مصنع الوحدات المستقلة (`createTahbeerServerApp`)، ويربط خادم التطوير Vite أو ملفات الإنتاج الثابتة.
 */

import express from 'express';
import path from 'path';
import fs from 'fs';
import os from 'os';
import dotenv from 'dotenv';
import dns from 'dns';
import { createTahbeerServerApp } from './src/server/app';
import { requireAuth, requireAdmin } from './src/server/middlewares/authMiddleware';
import { createRateLimiter } from './src/server/middlewares/rateLimiter';
import { sendPasswordChangedEmail } from './src/server/email';

dotenv.config({ quiet: true } as any);
if (!process.env.SMTP_USER) {
  dotenv.config({ path: '.env.example', quiet: true } as any);
}
process.setMaxListeners(0);

if (process.platform !== 'win32') {
  process.on('SIGTSTP', () => {
    console.log(
      '\n[Server Protection] Ctrl+Z (Suspend) is disabled so the server stays online. Press Ctrl+C if you want to stop the server.'
    );
  });
}

dns.setDefaultResultOrder('ipv4first');

let activeHttpServer: any = null;

export async function startServer() {
  const { app, httpServer, waManager } = createTahbeerServerApp();

  if (process.env.NODE_ENV !== 'production') {
    app.get(['/dev-sw.js', '/sw.js'], (_req, res) => {
      res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
      res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
      res.send(
        "self.addEventListener('install',()=>self.skipWaiting());self.addEventListener('activate',e=>e.waitUntil((async()=>{try{const k=await caches.keys();await Promise.all(k.map(x=>caches.delete(x)));await self.registration.unregister();}catch(_){}})()));"
      );
    });
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({ server: { middlewareMode: true, hmr: false }, appType: 'spa' });
    app.use(vite.middlewares);
  } else {
    const distPath = fs.existsSync(path.join(process.cwd(), 'dist', 'index.html'))
      ? path.join(process.cwd(), 'dist')
      : fs.existsSync(path.join(__dirname, 'index.html'))
      ? __dirname
      : path.join(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*all', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const PORT = 3000;
  if (activeHttpServer) {
    return activeHttpServer;
  }

  httpServer.keepAliveTimeout = 65000;
  httpServer.headersTimeout = 66000;

  activeHttpServer = httpServer.listen(PORT, '0.0.0.0', async () => {
    const networkInterfaces = os.networkInterfaces();
    const networkAddresses: Array<{ name: string; address: string }> = [];
    for (const name of Object.keys(networkInterfaces)) {
      const ifaceList = networkInterfaces[name] || [];
      for (const net of ifaceList) {
        const isIPv4 = net.family === 'IPv4' || (net.family as any) === 4;
        if (isIPv4 && !net.internal && net.address) {
          networkAddresses.push({ name, address: net.address });
        }
      }
    }

    console.log('');
    console.log('==============================================================');
    console.log('          TAHBEER QURANIC SYSTEM - LOCAL SERVER READY         ');
    console.log('==============================================================');
    console.log('  STATUS   : ONLINE (Listening on all interfaces 0.0.0.0:3000)');
    console.log(
      `  MODE     : ${process.env.NODE_ENV === 'production' ? 'PRODUCTION (Fast Static Build)' : 'DEVELOPMENT'}`
    );
    console.log('--------------------------------------------------------------');
    console.log('  CONNECT FROM THIS COMPUTER:');
    console.log(`    -> http://localhost:${PORT}`);
    console.log('');
    console.log('  CONNECT FROM PHONES / TABLETS / OTHER PCS ON SAME WI-FI:');
    if (networkAddresses.length > 0) {
      for (const item of networkAddresses) {
        console.log(`    -> http://${item.address}:${PORT}   (Interface: ${item.name} - Direct Port)`);
        console.log(`    -> http://${item.address}        (Interface: ${item.name} - Standard Port 80)`);
      }
    } else {
      console.log('    -> [!] No external LAN IPv4 detected yet. Check Wi-Fi/LAN connection.');
    }
    console.log(`    -> http://tahbeer.local:${PORT}   (Local Hostname)`);
    console.log('--------------------------------------------------------------');
    console.log('  PROTECTION: Ctrl+Z freeze is disabled. Press Ctrl+C to stop.');
    console.log('==============================================================\n');

    waManager.bootRecoveryCheck();
  });

  return activeHttpServer;
}

export function stopServerInstance(): Promise<void> {
  return new Promise((resolve) => {
    if (activeHttpServer) {
      try {
        if (typeof activeHttpServer.closeAllConnections === 'function') {
          activeHttpServer.closeAllConnections();
        }
      } catch (e) {}

      activeHttpServer.close((err: any) => {
        if (err) console.warn('[Server Stop] notice:', err?.message);
        activeHttpServer = null;
        resolve();
      });
      setTimeout(() => {
        activeHttpServer = null;
        resolve();
      }, 300);
    } else {
      resolve();
    }
  });
}

if (typeof globalThis !== 'undefined') {
  (globalThis as any).__tahbeerStartServer = startServer;
  (globalThis as any).__tahbeerStopServer = stopServerInstance;
}

export { requireAuth, requireAdmin, createRateLimiter, sendPasswordChangedEmail, createTahbeerServerApp };

if (process.env.TAHBEER_SKIP_AUTO_LISTEN !== 'true') {
  startServer().catch(() => {});
}
