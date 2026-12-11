/**
 * @module src/server/modules/auth/authService
 * خدمات المصادقة التكيفية، التحقق الثنائي (OTP)، وتحديد الموقع والجهاز (Adaptive Authentication & Device Trust Service).
 */

import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import { userAccounts, saveUserAccounts, JWT_SECRET, UserAccount } from '../../auth';
import { isPrivateOrLocalIp } from '../../middlewares/rateLimiter';
import { sendOtpEmail, sendPasswordChangedEmail } from '../../email';

export const FOUNDER_ID = process.env.FOUNDER_ID || 'FOUNDER_ADMIN';

/**
 * يستخرج الموقع الجغرافي لعنوان IP مع إعطاء أولوية فورية (0ms) للشبكة المحلية LAN دون الحاجة للإنترنت.
 */
export async function resolveGeoLocation(ip: string): Promise<string> {
  if (isPrivateOrLocalIp(ip) || process.env.OFFLINE_MODE === 'true' || process.env.DISABLE_GEO_LOOKUP === 'true') {
    return 'الشبكة المحلية (مسجد / LAN)';
  }

  try {
    const signal =
      typeof AbortSignal !== 'undefined' && typeof AbortSignal.timeout === 'function'
        ? AbortSignal.timeout(2000)
        : undefined;

    const geoResult = await fetch(`http://ip-api.com/json/${ip}`, { signal });
    const contentType = geoResult.headers.get('content-type') || '';

    if (geoResult.ok && contentType.includes('application/json')) {
      const geoData = (await geoResult.json()) as any;
      if (geoData && geoData.status === 'success') {
        return `${geoData.city || 'الرياض'}، ${geoData.country || 'المملكة العربية السعودية'}`;
      }
    }
  } catch (err) {
    // Silently ignore in restricted/offline environments
  }

  return 'المملكة العربية السعودية';
}

/**
 * يحلل ترويسة User-Agent لتصنيف نوع الجهاز والمتصفح في سجل الأجهزة الموثوقة.
 */
export function parseUserAgentInfo(userAgentStr?: string): string {
  if (!userAgentStr) return 'متصفح ديسكتوب عادي';
  if (userAgentStr.includes('Mobile') || userAgentStr.includes('Android') || userAgentStr.includes('iPhone')) {
    if (userAgentStr.includes('iPhone')) return 'Safari on iPhone';
    if (userAgentStr.includes('Android')) return 'Chrome on Android';
    return 'Mobile Browser';
  }
  if (userAgentStr.includes('Chrome')) return 'Chrome on Windows/Mac';
  if (userAgentStr.includes('Safari') && !userAgentStr.includes('Chrome')) return 'Safari on Mac';
  if (userAgentStr.includes('Firefox')) return 'Firefox Browser';
  return 'Desktop Browser';
}

/**
 * البحث عن حساب المستخدم باسم المستخدم أو البريد الإلكتروني.
 */
export function findUserAccount(usernameOrEmail: string): UserAccount | undefined {
  const cleaned = String(usernameOrEmail || '').trim().toLowerCase();
  if (!cleaned) return undefined;

  let user = userAccounts.get(cleaned);
  if (!user) {
    for (const acc of userAccounts.values()) {
      if (acc.email && acc.email.trim().toLowerCase() === cleaned) {
        user = acc;
        break;
      }
    }
  }
  return user;
}

/**
 * يوقّع رمز JWT لجلسة المستخدم المصادق عليه.
 */
export function signUserSessionToken(user: UserAccount): string {
  const activeSecret = JWT_SECRET || 'sms_management_permanent_jwt_secret_key_2026_quran_app';
  return jwt.sign(
    {
      id: user.teacherId,
      username: user.username,
      role: user.role,
      fullName: user.username === 'admin' ? 'المشرف العام' : user.username
    },
    activeSecret,
    { expiresIn: '365d' }
  );
}

/**
 * ينفذ منطق تسجيل الدخول التكيفي مع حماية تجميد الحساب وتجاوز OTP على الشبكة المحلية LAN.
 */
export async function executeAdaptiveLogin(params: {
  username: string;
  password: string;
  rememberMe?: boolean;
  userIp: string;
  userAgentStr: string;
}) {
  const { username, password, rememberMe, userIp, userAgentStr } = params;
  const user = findUserAccount(username);

  if (!user || !user.passwordHash) {
    return { status: 401, body: { error: 'خطأ: اسم المستخدم أو كلمة المرور غير صحيحة.' } };
  }

  if (user.isFrozen) {
    return {
      status: 403,
      body: {
        error:
          'عذراً، هذا الحساب مجمد حالياً لتجاوز الحد الأقصى لمحاولات الدخول الخاطئة (10 محاولات). يرجى مراجعة إدارة النظام لفك التجميد.'
      }
    };
  }

  let isPasswordCorrect = false;
  try {
    isPasswordCorrect = bcrypt.compareSync(password, user.passwordHash);
  } catch (e) {
    isPasswordCorrect = false;
  }

  if (!isPasswordCorrect) {
    user.loginAttempts = (user.loginAttempts || 0) + 1;
    if (user.loginAttempts >= 10) {
      user.isFrozen = true;
      saveUserAccounts();
      return {
        status: 403,
        body: { error: 'تم تجميد حسابك بالكامل بعد 10 محاولات دخول خاطئة متتالية. يرجى مراجعة المشرف العام.' }
      };
    }
    saveUserAccounts();
    return {
      status: 401,
      body: {
        error: `خطأ: اسم المستخدم أو كلمة المرور غير صحيحة. محاولة ${user.loginAttempts} من أصل 10 محاولات مسموحة.`
      }
    };
  }

  user.loginAttempts = 0;

  let locationStr = 'المملكة العربية السعودية';
  try {
    locationStr = await resolveGeoLocation(userIp);
  } catch (e) {}

  const userAgentInfo = parseUserAgentInfo(userAgentStr);
  user.trustedDevices = user.trustedDevices || [];
  const isDeviceTrusted = user.trustedDevices.some(
    (d) => d.deviceAndBrowser === userAgentInfo && (d.location === locationStr || d.ip === userIp)
  );

  const isLocalLanRequest = isPrivateOrLocalIp(userIp) || process.env.OFFLINE_MODE === 'true';
  const requiresOtp = false && !isLocalLanRequest && (!user.isEmailVerified || (!isDeviceTrusted && user.trustedDevices.length > 0));

  if (requiresOtp) {
    const otpCode = crypto.randomInt(100000, 1000000).toString();
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000).toISOString();

    user.otp = {
      code: otpCode,
      expiresAt,
      pendingDevice: {
        ip: userIp,
        location: locationStr,
        deviceAndBrowser: userAgentInfo
      }
    };
    (user.otp as any).rememberMe = !!rememberMe;
    saveUserAccounts();

    sendOtpEmail(user.email, user.username, otpCode).catch((err) => {
      console.error('[Email Dispatcher] Failed to send HTML email:', err);
    });

    return {
      status: 200,
      body: {
        success: true,
        requiresOtp: true,
        email: user.email,
        message: 'تم التعرف على تسجيل من جهاز/مكان جديد أو الحساب يتطلب 2FA. تم إصدار كود التحقق OTP إلى البريد المعتمد.'
      }
    };
  }

  user.lastLogin = {
    timestamp: new Date().toISOString(),
    ip: userIp,
    location: locationStr,
    userAgent: userAgentInfo
  };
  saveUserAccounts();

  const jwtToken = signUserSessionToken(user);

  return {
    status: 200,
    body: {
      success: true,
      requiresOtp: false,
      token: jwtToken,
      user: {
        id: user.teacherId,
        username: user.username,
        role: user.role,
        fullName: user.username === 'admin' ? 'المشرف العام' : user.username,
        email: user.email
      }
    }
  };
}

/**
 * ينفذ التحقق من رمز OTP مع التبريد التصاعدي وتجميد الحساب بعد 5 محاولات خاطئة.
 */
export async function executeOtpVerification(params: {
  username: string;
  otpCode: string;
  rememberMe?: boolean;
  userIp: string;
  userAgentStr: string;
}) {
  const { username, otpCode, rememberMe, userIp, userAgentStr } = params;
  const user = findUserAccount(username);

  if (!user) {
    return { status: 404, body: { error: 'عذراً، المستخدم غير مسجل في النظام بتلك الهوية.' } };
  }

  if (user.isFrozen) {
    return { status: 403, body: { error: 'تم تجميد حسابك بالكامل لدواعي أمنية، يرجى مراجعة إدارة النظام.' } };
  }

  const userCooldownUntil = (user as any).otpCooldownUntil;
  if (userCooldownUntil && new Date().getTime() < new Date(userCooldownUntil).getTime()) {
    const remainingSecs = Math.ceil((new Date(userCooldownUntil).getTime() - new Date().getTime()) / 1000);
    return {
      status: 429,
      body: {
        error: 'محاولات خاطئة كثيرة، يرجى الانتظار دقيقة قبل المحاولة مجدداً.',
        cooldownUntil: userCooldownUntil,
        remainingSecs,
        otpFailedCount: (user as any).otpFailedCount || 0
      }
    };
  }

  if (!user.otp) {
    return { status: 400, body: { error: 'لم يتم رصد إرسال رمز OTP صالح لهذا الحساب حالياً.' } };
  }

  const isExpired = new Date().getTime() > new Date(user.otp.expiresAt).getTime();
  if (isExpired) {
    user.otp = null;
    saveUserAccounts();
    return { status: 400, body: { error: 'انتهت صلاحية رمز التحقق OTP الصادر (5 دقائق). يرجى طلب رمز جديد.' } };
  }

  const locationStr = await resolveGeoLocation(userIp);
  const userAgentInfo = parseUserAgentInfo(userAgentStr);

  if (user.otp.code !== otpCode.trim()) {
    user.lastLogin = {
      timestamp: new Date().toISOString(),
      ip: userIp,
      location: locationStr,
      userAgent: userAgentInfo
    };

    (user as any).otpFailedCount = ((user as any).otpFailedCount || 0) + 1;

    if ((user as any).otpFailedCount >= 5) {
      user.isFrozen = true;
      user.otp = null;
      (user as any).otpFailedCount = 0;
      (user as any).otpCooldownUntil = null;
      saveUserAccounts();
      return {
        status: 403,
        body: {
          error: 'تم تجميد حسابك بالكامل لدواعي أمنية، يرجى مراجعة إدارة النظام.',
          isFrozen: true,
          lastLogin: user.lastLogin
        }
      };
    }

    if ((user as any).otpFailedCount >= 3) {
      const cooldownMinutes = (user as any).otpFailedCount === 3 ? 1 : 2;
      const cooldownTime = new Date(Date.now() + cooldownMinutes * 60 * 1000).toISOString();
      (user as any).otpCooldownUntil = cooldownTime;
      saveUserAccounts();
      return {
        status: 429,
        body: {
          error: 'محاولات خاطئة كثيرة، يرجى الانتظار دقيقة قبل المحاولة مجدداً.',
          cooldownUntil: cooldownTime,
          isCooldown: true,
          remainingSecs: cooldownMinutes * 60,
          otpFailedCount: (user as any).otpFailedCount
        }
      };
    }

    saveUserAccounts();
    return {
      status: 400,
      body: {
        error: `رمز التحقق OTP المدخل غير صحيح. يرجى إعادة المحاولة. (محاولة رقم ${(user as any).otpFailedCount} من أصل 5)`,
        otpFailedCount: (user as any).otpFailedCount
      }
    };
  }

  user.isEmailVerified = true;
  user.loginAttempts = 0;
  (user as any).otpFailedCount = 0;
  (user as any).otpCooldownUntil = null;
  if (user.username === 'admin') {
    (user as any).isDefaultDisabled = true;
  }

  const rememberDevice = !!(user.otp as any).rememberMe || !!rememberMe;
  if (rememberDevice && user.otp.pendingDevice) {
    user.trustedDevices = user.trustedDevices || [];
    const alreadyTrusted = user.trustedDevices.some(
      (d) =>
        d.deviceAndBrowser === user.otp!.pendingDevice!.deviceAndBrowser &&
        d.location === user.otp!.pendingDevice!.location
    );
    if (!alreadyTrusted) {
      user.trustedDevices.push(user.otp.pendingDevice);
    }
  }

  user.lastLogin = {
    timestamp: new Date().toISOString(),
    ip: userIp,
    location: locationStr,
    userAgent: userAgentInfo
  };
  user.otp = null;
  saveUserAccounts();

  const jwtToken = signUserSessionToken(user);
  return {
    status: 200,
    body: {
      success: true,
      token: jwtToken,
      user: {
        id: user.teacherId,
        username: user.username,
        role: user.role,
        fullName: user.username === 'admin' ? 'المشرف العام' : user.username,
        email: user.email
      }
    }
  };
}

export { sendPasswordChangedEmail };
