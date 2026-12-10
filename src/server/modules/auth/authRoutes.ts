/**
 * @module src/server/modules/auth/authRoutes
 * مسارات API للمصادقة وإدارة الحسابات واستعادة كلمة المرور (Authentication & Admin Users Routes).
 */

import { Express } from 'express';
import { body } from 'express-validator';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import { userAccounts, saveUserAccounts } from '../../auth';
import { sendOtpEmail, sendPasswordChangedEmail } from '../../email';
import { requireAuth, requireAdmin, handleValidationErrors } from '../../middlewares/authMiddleware';
import { createRateLimiter } from '../../middlewares/rateLimiter';
import { executeAdaptiveLogin, executeOtpVerification, findUserAccount } from './authService';
import {
  listAdminUsers,
  unfreezeUserAccount,
  createUserAccountDirectly,
  initiateAdminAccountSetup,
  confirmAdminAccountSetup,
  updateAdminUserAccount,
  deleteAdminUserAccount,
  importUserAccountsFromSync
} from './authAdminService';

/**
 * يسجل جميع مسارات المصادقة (`/api/auth/*`) ومسارات إدارة المستخدمين (`/api/admin/users*`).
 */
export function registerAuthRoutes(app: Express): void {
  // 1. REGISTER API Endpoint (Teacher Registration Disabled)
  app.post('/api/auth/register', (req, res) => {
    return res
      .status(403)
      .json({ error: 'التسجيل الذاتي معطل تماماً. يجب إعداد وتفعيل حسابك من قبل مشرف النظام حصراً.' });
  });

  // 2. ADAPTIVE LOGIN API Endpoint
  app.post(
    '/api/auth/login',
    createRateLimiter(
      60000,
      5,
      'لقد تجاوزت عدد محاولات الدخول المسموح بها في الدقيقة (5 محاولات). يرجى الانتظار 60 ثانية.'
    ),
    [
      body('username').trim().notEmpty().withMessage('اسم المستخدم أو البريد الإلكتروني مطلوب'),
      body('password').trim().notEmpty().withMessage('كلمة المرور مطلوبة')
    ],
    handleValidationErrors,
    async (req: any, res: any) => {
      try {
        const { username, password, rememberMe } = req.body;
        if (!username || !password) {
          return res
            .status(400)
            .json({ error: 'يرجى تقديم اسم المستخدم أو البريد الإلكتروني وكلمة المرور لتسجيل الدخول.' });
        }
        const userIp = ((req.headers['x-forwarded-for'] as string) || req.ip || '127.0.0.1').split(',')[0].trim();
        const userAgentStr = req.headers['user-agent'] || '';
        const result = await executeAdaptiveLogin({ username, password, rememberMe, userIp, userAgentStr });
        return res.status(result.status).json(result.body);
      } catch (loginErr: any) {
        console.error('[Auth Login Fatal Error]:', loginErr);
        return res.status(500).json({ error: 'حدث خطأ غير متوقع في الخادم أثناء تسجيل الدخول.' });
      }
    }
  );

  // 3. OTP VERIFICATION API Endpoint
  app.post(
    '/api/auth/verify-otp',
    createRateLimiter(
      60000,
      5,
      'لقد تجاوزت عدد محاولات التحقق المسموح بها في الدقيقة (5 محاولات). يرجى الانتظار 60 ثانية.'
    ),
    async (req: any, res: any) => {
      const { username, otpCode, rememberMe } = req.body;
      if (!username || !otpCode) {
        return res.status(400).json({ error: 'يرجى تزويد اسم المستخدم ورمز التحقق OTP.' });
      }
      const userIp = ((req.headers['x-forwarded-for'] as string) || req.ip || '127.0.0.1').split(',')[0].trim();
      const userAgentStr = req.headers['user-agent'] || '';
      const result = await executeOtpVerification({ username, otpCode, rememberMe, userIp, userAgentStr });
      return res.status(result.status).json(result.body);
    }
  );

  // 4. ADMIN ONLY: GET USER ACCOUNTS LIST
  app.get('/api/admin/users', requireAdmin, (req, res) => {
    return res.json({ success: true, users: listAdminUsers() });
  });

  // 5. ADMIN ONLY: UNFREEZE TEACHER ACCOUNT
  app.post('/api/admin/users/unfreeze', requireAdmin, (req, res) => {
    const { teacherId } = req.body;
    if (!teacherId) {
      return res.status(400).json({ error: 'الرجاء تزويد معرف المعلم teacherId لإجراء التنشيط.' });
    }
    const result = unfreezeUserAccount(teacherId);
    return res.status(result.status).json(result.body);
  });

  // 5.5. ADMIN ONLY: CREATE USER ACCOUNT DIRECTLY
  app.post('/api/admin/users/create', requireAdmin, (req, res) => {
    const { teacherId, username, email, password, role } = req.body;
    if (!teacherId || !username || !email || !password || !role) {
      return res.status(400).json({ error: 'الرجاء توفير جميع الحقول المطلوبة لإنشاء الحساب للزميل المعلم.' });
    }
    const result = createUserAccountDirectly({ teacherId, username, email, password, role });
    return res.status(result.status).json(result.body);
  });

  // 6. ADMIN ONLY: INIT SETUP ACCOUNT & SEND OTP
  app.post('/api/admin/users/setup-account', requireAdmin, async (req, res) => {
    const { teacherId, username, email, password, role } = req.body;
    if (!teacherId || !username || !email || !password) {
      return res
        .status(400)
        .json({ error: 'الرجاء توفير جميع الحقول: معرف المعلم، اسم المستخدم، البريد الإلكتروني، كلمة المرور.' });
    }
    const result = await initiateAdminAccountSetup({ teacherId, username, email, password, role });
    return res.status(result.status).json(result.body);
  });

  // 7. ADMIN ONLY: CONFIRM SETUP AND ACTIVATE ACCOUNT
  app.post('/api/admin/users/confirm-setup', requireAdmin, async (req, res) => {
    const { teacherId, otpCode } = req.body;
    if (!teacherId || !otpCode) {
      return res.status(400).json({ error: 'يرجى تقديم معرف المعلم وكود الـ OTP المدخل.' });
    }
    const result = await confirmAdminAccountSetup(teacherId, otpCode);
    return res.status(result.status).json(result.body);
  });

  // 7.5. ADMIN ONLY: UPDATE USER ACCOUNT
  app.post('/api/admin/users/update', requireAdmin, (req, res) => {
    const { teacherId, role, username, email, password } = req.body;
    if (!teacherId) {
      return res.status(400).json({ error: 'يرجى توفير معلم teacherId لتحديثه.' });
    }
    const result = updateAdminUserAccount({ teacherId, role, username, email, password });
    return res.status(result.status).json(result.body);
  });

  // 8. ADMIN ONLY: DELETE USER ACCOUNT
  app.post('/api/admin/users/delete', requireAdmin, (req, res) => {
    const { teacherId } = req.body;
    if (!teacherId) {
      return res.status(400).json({ error: 'يرجى تقديم teacherId لحذف هذا المعرف.' });
    }
    const result = deleteAdminUserAccount(teacherId);
    return res.status(result.status).json(result.body);
  });

  // 8.1. ADMIN / SYNC ONLY: EXPORT USER ACCOUNTS FOR CLOUD SYNC
  app.get('/api/admin/users/export-for-sync', requireAdmin, (req, res) => {
    const accounts = Array.from(userAccounts.values()).map((acc) => ({
      teacherId: acc.teacherId,
      username: acc.username || '',
      email: acc.email || '',
      passwordHash: acc.passwordHash,
      role: acc.role,
      isFrozen: !!acc.isFrozen,
      isEmailVerified: !!acc.isEmailVerified,
      lastLogin: acc.lastLogin || null,
      trustedDevices: acc.trustedDevices || [],
      updatedAt: acc.updatedAt || new Date().toISOString()
    }));
    return res.json({ success: true, accounts });
  });

  // 8.2. ADMIN / SYNC ONLY: IMPORT USER ACCOUNTS FROM CLOUD SYNC
  app.post('/api/admin/users/import-from-sync', requireAdmin, (req, res) => {
    const { accounts = [], forceReplace = false } = req.body;
    if (!Array.isArray(accounts)) {
      return res.status(400).json({ error: 'صيغة البيانات غير صالحة. المطلوب مصفوفة حسابات.' });
    }
    const importedCount = importUserAccountsFromSync(accounts, forceReplace);
    return res.json({ success: true, count: importedCount });
  });

  // 9. CHANGE PASSWORD REQUEST (AUTHENTICATED)
  app.post('/api/auth/change-password-request', requireAuth, async (req: any, res: any) => {
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword) {
      return res.status(400).json({ error: 'يرجى تقديم كلمة المرور الحالية والجديدة.' });
    }

    const username = req.user.username?.toLowerCase();
    const user = userAccounts.get(username);
    if (!user) {
      return res.status(404).json({ error: 'المستخدم غير موجود في النظام.' });
    }

    const isCorrect = bcrypt.compareSync(currentPassword, user.passwordHash);
    if (!isCorrect) {
      return res.status(401).json({ error: 'كلمة المرور الحالية غير صحيحة.' });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({ error: 'يجب أن لا تقل كلمة المرور الجديدة عن 6 خانات.' });
    }

    const otpCode = crypto.randomInt(100000, 1000000).toString();
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000).toISOString();

    (user as any).pendingPasswordChange = {
      newPasswordHash: bcrypt.hashSync(newPassword, 10),
      otpCode,
      expiresAt
    };
    saveUserAccounts();

    await sendOtpEmail(user.email, user.username, otpCode).catch((err) => {
      console.error('[Email Dispatcher] Failed to send password change OTP:', err);
    });

    return res.json({
      success: true,
      message: 'تم إرسال كود التحقق لبريدك الإلكتروني، يرجى إدخاله لإتمام تغيير كلمة المرور.'
    });
  });

  // 10. CHANGE PASSWORD VERIFY (AUTHENTICATED)
  app.post('/api/auth/change-password-verify', requireAuth, (req: any, res: any) => {
    const { otpCode } = req.body;
    const username = req.user.username?.toLowerCase();
    const user = userAccounts.get(username);
    if (!user || !(user as any).pendingPasswordChange) {
      return res.status(400).json({ error: 'طلب غير صالح أو انتهت صلاحية الجلسة.' });
    }

    const pending = (user as any).pendingPasswordChange;
    if (pending.otpCode !== otpCode || new Date() > new Date(pending.expiresAt)) {
      return res.status(400).json({ error: 'كود التحقق غير صحيح أو منتهي الصلاحية.' });
    }

    user.passwordHash = pending.newPasswordHash;
    (user as any).pendingPasswordChange = null;
    saveUserAccounts();

    sendPasswordChangedEmail(user.email, user.username).catch((err) => {
      console.error('[Email Dispatcher] Failed to send password changed notification:', err);
    });

    return res.json({ success: true, message: 'تم تغيير كلمة المرور بنجاح.' });
  });

  // 11. UPDATE EMAIL (AUTHENTICATED)
  app.post('/api/auth/update-email', requireAuth, (req: any, res: any) => {
    const { newEmail } = req.body;
    if (!newEmail || !newEmail.includes('@')) {
      return res.status(400).json({ error: 'يرجى تزويد بريد إلكتروني صالح.' });
    }

    const username = req.user.username?.toLowerCase();
    const user = userAccounts.get(username);
    if (!user) {
      return res.status(404).json({ error: 'المستخدم غير موجود في النظام.' });
    }

    user.email = newEmail.trim();
    user.isEmailVerified = false;
    if (user.username === 'admin') {
      (user as any).isDefaultDisabled = true;
    }
    saveUserAccounts();

    return res.json({
      success: true,
      message: 'تم تحديث البريد الإلكتروني بنجاح، وتحويل الحساب الثنائي إلى غير نشط بانتظار تفعيل البريد الجديد.',
      email: user.email
    });
  });

  // 12. GET CURRENT USER PROFILE (AUTHENTICATED)
  app.get('/api/auth/me', requireAuth, (req: any, res: any) => {
    const username = req.user.username?.toLowerCase();
    const user = userAccounts.get(username);
    if (!user) {
      return res.status(404).json({ error: 'المستخدم غير موجود' });
    }
    return res.json({
      success: true,
      user: {
        id: user.teacherId,
        username: user.username,
        role: user.role,
        fullName: user.username === 'admin' ? 'المشرف العام' : user.username,
        email: user.email,
        isEmailVerified: !!user.isEmailVerified
      }
    });
  });

  // 13. ENABLE 2FA
  app.post('/api/auth/enable-2fa', requireAuth, (req: any, res: any) => {
    const { email } = req.body;
    const username = req.user.username?.toLowerCase();
    const user = userAccounts.get(username);
    if (!user) {
      return res.status(404).json({ error: 'المستخدم غير موجود.' });
    }

    if (email && email.includes('@')) {
      user.email = email.trim();
    }

    const otpCode = crypto.randomInt(100000, 1000000).toString();
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000).toISOString();

    user.otp = { code: otpCode, expiresAt };
    saveUserAccounts();

    sendOtpEmail(user.email, user.username, otpCode).catch((err) => {
      console.error('[Email Dispatcher 2FA] Failed to send HTML email:', err);
    });

    return res.json({
      success: true,
      message: 'تم توليد وقيد المزامنة لرمز الـ OTP بنجاح ثنائياً.'
    });
  });

  // 14. VERIFY ENABLE 2FA
  app.post('/api/auth/verify-enable-2fa', requireAuth, (req: any, res: any) => {
    const { otpCode } = req.body;
    if (!otpCode) {
      return res.status(400).json({ error: 'يرجى تقديم رمز الـ OTP للتأكيد.' });
    }

    const username = req.user.username?.toLowerCase();
    const user = userAccounts.get(username);
    if (!user) {
      return res.status(404).json({ error: 'المستخدم غير موجود.' });
    }

    if (!user.otp) {
      return res.status(400).json({ error: 'لم يتم رصد إرسال رمز OTP صالح لتفعيل الحماية.' });
    }

    const isExpired = new Date().getTime() > new Date(user.otp.expiresAt).getTime();
    if (isExpired) {
      user.otp = null;
      saveUserAccounts();
      return res.status(400).json({ error: 'انتهت صلاحية رمز التحقق (5 دقائق). يرجى المحاولة ثانيةً.' });
    }

    if (user.otp.code !== otpCode.trim()) {
      return res.status(400).json({ error: 'رمز التحقق OTP المدخل غير صحيح. يرجى إعادة المحاولة.' });
    }

    user.isEmailVerified = true;
    user.otp = null;
    saveUserAccounts();

    return res.json({
      success: true,
      message: 'تم تفعيل الحماية والتحقق بخطوتين (2FA) بنجاح لحسابك.'
    });
  });

  // 15. FORGOT PASSWORD REQUEST
  app.post(
    '/api/auth/forgot-password-request',
    createRateLimiter(
      300000,
      3,
      'لقد تجاوزت الحد الأقصى لطلبات استعادة كلمة المرور المسموح بها (3 طلبات كل 5 دقائق). يرجى الانتظار.'
    ),
    async (req: any, res: any) => {
      const { usernameOrEmail } = req.body;
      if (!usernameOrEmail) {
        return res.status(400).json({ error: 'يرجى تقديم اسم المستخدم أو البريد الإلكتروني.' });
      }

      const user = findUserAccount(usernameOrEmail);
      if (!user) {
        return res.json({ success: true, message: 'إذا كان البريد/المستخدم موجوداً، تم إرسال كود التحقق.' });
      }

      const otpCode = crypto.randomInt(100000, 1000000).toString();
      const expiresAt = new Date(Date.now() + 5 * 60 * 1000).toISOString();

      user.otp = { code: otpCode, expiresAt };
      saveUserAccounts();

      await sendOtpEmail(user.email, user.username, otpCode).catch((err) => {
        console.error('[Email Dispatcher] Failed to send forgot-password OTP:', err);
      });

      return res.json({ success: true, message: 'تم إرسال كود التحقق لبريدك الإلكتروني، يرجى إدخاله.' });
    }
  );

  // 16. FORGOT PASSWORD VERIFY
  app.post(
    '/api/auth/forgot-password-verify',
    createRateLimiter(
      60000,
      5,
      'لقد تجاوزت عدد محاولات التحقق المسموح بها في الدقيقة (5 محاولات). يرجى الانتظار 60 ثانية.'
    ),
    async (req: any, res: any) => {
      const { usernameOrEmail, otpCode, newPassword } = req.body;
      if (!usernameOrEmail || !otpCode || !newPassword) {
        return res.status(400).json({ error: 'البيانات غير مكتملة.' });
      }

      const user = findUserAccount(usernameOrEmail);
      if (!user || !user.otp) {
        return res.status(400).json({ error: 'طلب غير صالح.' });
      }

      if (user.otp.code !== otpCode || new Date() > new Date(user.otp.expiresAt)) {
        return res.status(400).json({ error: 'كود التحقق غير صحيح أو منتهي الصلاحية.' });
      }

      if (newPassword.length < 6) {
        return res.status(400).json({ error: 'يجب أن لا تقل كلمة المرور الجديدة عن 6 خانات.' });
      }

      user.passwordHash = bcrypt.hashSync(newPassword, 10);
      user.otp = null;
      saveUserAccounts();

      sendPasswordChangedEmail(user.email, user.username).catch((err) => {
        console.error('[Email Dispatcher] Failed to send password changed notification:', err);
      });

      return res.json({ success: true, message: 'تم تغيير كلمة المرور بنجاح.' });
    }
  );
}
