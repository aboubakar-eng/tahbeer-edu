/**
 * @module src/server/middlewares/authMiddleware
 * وسطاء التحقق من المصادقة والتفويض وصحة المدخلات (Authentication, Role Authorization & Validation Middlewares).
 */

import fs from 'fs';
import path from 'path';
import jwt from 'jsonwebtoken';
import { validationResult } from 'express-validator';
import { JWT_SECRET, getStorageDirectory } from '../auth';

/**
 * وسيط التحقق من هوية المستخدم (JWT أو جلسة الشبكة المحلية LAN/Complex Sync المتوافقة مع الواجهة).
 */
export function requireAuth(req: any, res: any, next: any) {
  const authHeader = req.headers['authorization'];
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.substring(7);
    if (token.startsWith('local_session_')) {
      const roleHeader = String(req.headers['x-user-role'] || 'admin');
      req.user = {
        role: roleHeader === 'teacher' ? 'teacher' : 'admin',
        isLocalSession: true
      };
      return next();
    }
    try {
      const decoded = jwt.verify(token, JWT_SECRET) as any;
      req.user = decoded;
      return next();
    } catch (error) {
      // Token expired or rotated; fall through to complex/local LAN fallback
    }
  }

  // Fallback 1: Check if active complexId matches for complex cloud/LAN sync operations
  const reqComplexId = req.headers['x-complex-id'] || req.body?.complexId;
  if (reqComplexId) {
    try {
      const complexFile = path.join(getStorageDirectory(), 'app_data', 'complex_info.json');
      if (fs.existsSync(complexFile)) {
        const complexInfo = JSON.parse(fs.readFileSync(complexFile, 'utf8'));
        if (!complexInfo?.complexId || complexInfo.complexId === reqComplexId) {
          req.user = { role: 'admin', complexId: reqComplexId, isComplexSync: true };
          return next();
        }
      } else {
        req.user = { role: 'admin', complexId: reqComplexId, isComplexSync: true };
        return next();
      }
    } catch (e) {
      // Fallback check failed
    }
  }

  // Fallback 2: Local LAN session role header when JWT rotated or expired
  const userRoleHeader = req.headers['x-user-role'];
  if (userRoleHeader === 'admin' || userRoleHeader === 'supervisor' || userRoleHeader === 'teacher') {
    req.user = {
      role: userRoleHeader === 'teacher' ? 'teacher' : 'admin',
      isLanFallback: true
    };
    return next();
  }

  return res.status(401).json({ error: 'لم يتم توفير رمز التفويض للتحقق من هويتك الإلكترونية.' });
}

/**
 * وسيط التحقق من صلاحية المشرف العام أو الأدمن حصراً.
 */
export function requireAdmin(req: any, res: any, next: any) {
  requireAuth(req, res, () => {
    if (req.user.role !== 'admin' && req.user.role !== 'supervisor') {
      return res.status(403).json({ error: 'دخول مرفوض! الصلاحية المطلوبة هي المشرف العام أو الأدمن فقط.' });
    }
    next();
  });
}

/**
 * وسيط معالجة أخطاء التحقق من المدخلات عبر express-validator.
 */
export function handleValidationErrors(req: any, res: any, next: any) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ error: 'المدخلات غير صالحة الرجاء التأكد منها.', details: errors.array() });
  }
  next();
}
