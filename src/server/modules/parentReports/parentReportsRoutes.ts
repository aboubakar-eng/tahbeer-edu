/**
 * @module src/server/modules/parentReports/parentReportsRoutes
 * خدمة ومسارات API لبوابة تقارير أولياء الأمور الرقمية ومزامنة الروابط الآمنة (Parent Reports Portal Service & Routes).
 */

import { Express } from 'express';
import fs from 'fs';
import path from 'path';
import { requireAuth } from '../../middlewares/authMiddleware';
import { getDbDir } from '../../storage/fileStore';

function getParentReportsFile(): string {
  return path.join(getDbDir(), 'parent_reports.json');
}

export function loadParentReports(): any[] {
  const file = getParentReportsFile();
  if (fs.existsSync(file)) {
    try {
      return JSON.parse(fs.readFileSync(file, 'utf8')) || [];
    } catch (e) {
      console.error('Failed to parse parent_reports.json:', e);
      return [];
    }
  }
  return [];
}

export function saveParentReports(reports: any[]): void {
  try {
    fs.writeFileSync(getParentReportsFile(), JSON.stringify(reports, null, 2), 'utf8');
  } catch (e) {
    console.error('Failed to save parent_reports.json:', e);
  }
}

/**
 * يسجل مسارات بوابة أولياء الأمور العامة ومسارات الإدارة والمزامنة (`/api/public/parent-report*`, `/api/admin/parent-reports/*`).
 */
export function registerParentReportsRoutes(app: Express): void {
  app.post('/api/admin/parent-reports/sync', requireAuth, (req, res) => {
    const incomingReports = req.body;
    if (!Array.isArray(incomingReports)) {
      return res.status(400).json({ error: 'Expected an array of reports.' });
    }
    const allReports = loadParentReports();
    const reportsMap = new Map(allReports.map((r) => [r.token, r]));

    incomingReports.forEach((incoming) => {
      if (!incoming.token) return;
      if (reportsMap.has(incoming.token)) {
        const existing = reportsMap.get(incoming.token);
        reportsMap.set(incoming.token, {
          ...existing,
          ...incoming,
          clickCount: Math.max(existing.clickCount || 0, incoming.clickCount || 0)
        });
      } else {
        reportsMap.set(incoming.token, incoming);
      }
    });

    const mergedReports = Array.from(reportsMap.values());
    saveParentReports(mergedReports);
    res.json({ success: true, count: mergedReports.length });
  });

  app.get('/api/public/parent-report', (req, res) => {
    const { token } = req.query;
    if (!token || typeof token !== 'string') {
      return res.status(400).json({ error: 'الرمز غير صالح أو مفقود.' });
    }

    const reports = loadParentReports();
    const linkIndex = reports.findIndex((r) => r.token === token);

    if (linkIndex === -1) {
      return res.status(404).json({ error: 'عذراً، هذا الرابط غير موجود أو تم حذفه.' });
    }

    const link = reports[linkIndex];
    if (link.status === 'inactive') {
      return res
        .status(403)
        .json({ error: 'عذراً، هذا الرابط معطل حالياً من قِبل إدارة المجمع. لا يمكن استعراض البيانات.' });
    }

    if (link.expiryDate && new Date(link.expiryDate) < new Date()) {
      return res.status(403).json({ error: 'عذراً، انتهت صلاحية هذا الرابط. يرجى مراجعة إدارة المجمع للتجديد.' });
    }

    link.clickCount = (link.clickCount || 0) + 1;
    link.lastOpenedAt = new Date().toISOString();
    reports[linkIndex] = link;
    saveParentReports(reports);

    res.json(link);
  });

  app.post('/api/public/parent-report/track-open', (req, res) => {
    const { token } = req.body;
    if (!token || typeof token !== 'string') {
      return res.status(400).json({ error: 'الرمز مطلوب' });
    }

    const reports = loadParentReports();
    const linkIndex = reports.findIndex((r) => r.token === token);

    if (linkIndex !== -1) {
      const link = reports[linkIndex];
      link.clickCount = (link.clickCount || 0) + 1;
      link.lastOpenedAt = new Date().toISOString();
      reports[linkIndex] = link;
      saveParentReports(reports);
    }

    res.json({ success: true });
  });

  app.get('/api/admin/parent-reports/all', requireAuth, (req, res) => {
    res.json(loadParentReports());
  });

  app.post('/api/admin/parent-reports/create', requireAuth, (req, res) => {
    const { token, parentName, studentIds, expiryDate, status, reports: reportSnapshots } = req.body;

    if (!token || !parentName || !studentIds || !Array.isArray(studentIds)) {
      return res.status(400).json({ error: 'البيانات المدخلة غير مكتملة.' });
    }

    const allReports = loadParentReports();
    const existingIndex = allReports.findIndex((r) => r.token === token);

    const newLink: any = {
      token,
      parentName,
      studentIds,
      expiryDate: expiryDate || new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
      status: status || 'active',
      clickCount: req.body.clickCount || 0,
      lastOpenedAt: req.body.lastOpenedAt || undefined,
      reports: reportSnapshots || []
    };

    if (existingIndex !== -1) {
      const prev = allReports[existingIndex];
      allReports[existingIndex] = {
        ...prev,
        ...newLink,
        clickCount: prev.clickCount || newLink.clickCount || 0,
        lastOpenedAt: prev.lastOpenedAt || newLink.lastOpenedAt
      };
    } else {
      allReports.push(newLink);
    }

    saveParentReports(allReports);
    res.json({ success: true, link: newLink });
  });

  app.post('/api/admin/parent-reports/update', requireAuth, (req, res) => {
    const { token, parentName, expiryDate, status, studentIds, reports: reportSnapshots } = req.body;

    if (!token) {
      return res.status(400).json({ error: 'الرمز مطلوب لتحديث الرابط.' });
    }

    const allReports = loadParentReports();
    const index = allReports.findIndex((r) => r.token === token);

    if (index === -1) {
      return res.status(404).json({ error: 'الرابط غير موجود.' });
    }

    allReports[index] = {
      ...allReports[index],
      ...(parentName && { parentName }),
      ...(expiryDate && { expiryDate }),
      ...(status && { status }),
      ...(studentIds && { studentIds }),
      ...(reportSnapshots && { reports: reportSnapshots })
    };

    saveParentReports(allReports);
    res.json({ success: true, link: allReports[index] });
  });

  app.post('/api/admin/parent-reports/delete', requireAuth, (req, res) => {
    const { token } = req.body;
    if (!token) {
      return res.status(400).json({ error: 'الرمز مطلوب لحذف الرابط.' });
    }

    const allReports = loadParentReports();
    const filtered = allReports.filter((r) => r.token !== token);

    saveParentReports(filtered);
    res.json({ success: true });
  });
}
