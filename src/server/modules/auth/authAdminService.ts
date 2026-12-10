/**
 * @module src/server/modules/auth/authAdminService
 * خدمات إدارة حسابات المعلمين والمشرفين ومزامنة الحسابات السحابية (Admin User Accounts & Cloud Sync Service).
 */

import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import { userAccounts, adminPendingSetup, saveUserAccounts, UserAccount } from '../../auth';
import { sendOtpEmail, sendWelcomeEmail } from '../../email';
import { FOUNDER_ID } from './authService';

/**
 * يعيد قائمة جميع حسابات المستخدمين المسجلة في النظام مع إخفاء تجزئة كلمة المرور.
 */
export function listAdminUsers() {
  return Array.from(userAccounts.values()).map((acc) => ({
    teacherId: acc.teacherId,
    username: acc.username || '',
    email: acc.email || '',
    role: acc.role,
    isFrozen: !!acc.isFrozen,
    loginAttempts: acc.loginAttempts || 0,
    lastLogin: acc.lastLogin,
    isEmailVerified: !!acc.isEmailVerified,
    isFounder: acc.teacherId === FOUNDER_ID
  }));
}

/**
 * يفك تجميد حساب معلم أو مشرف ويصفر عداد المحاولات الخاطئة.
 */
export function unfreezeUserAccount(teacherId: string) {
  let foundUser: UserAccount | null = null;
  for (const acc of userAccounts.values()) {
    if (acc.teacherId === teacherId) {
      foundUser = acc;
      break;
    }
  }
  if (!foundUser) {
    return { status: 404, body: { error: 'عذراً، لم يتم العثور على الحساب المطلوب.' } };
  }

  foundUser.isFrozen = false;
  foundUser.loginAttempts = 0;
  saveUserAccounts();

  return {
    status: 200,
    body: {
      success: true,
      message: `تم رفع التجميد بنجاح وتصفير مؤشر المحاولات للحساب التابع لـ ${foundUser.username || foundUser.teacherId}`
    }
  };
}

/**
 * ينشئ حساب معلم أو مشرف مباشرة من قبل المشرف العام.
 */
export function createUserAccountDirectly(params: {
  teacherId: string;
  username: string;
  email: string;
  password: string;
  role: 'admin' | 'teacher';
}) {
  const cleanUsername = params.username.trim().toLowerCase();
  const cleanEmail = params.email.trim();
  const cleanTeacherId = params.teacherId.trim();

  if (userAccounts.has(cleanUsername)) {
    const existing = userAccounts.get(cleanUsername);
    if (existing && existing.teacherId !== cleanTeacherId) {
      return { status: 400, body: { error: 'اسم المستخدم مأخوذ ومسجل مسبقاً لمستخدم آخر.' } };
    }
  }

  for (const [, acc] of userAccounts.entries()) {
    if (acc.email?.trim().toLowerCase() === cleanEmail.toLowerCase() && acc.teacherId !== cleanTeacherId) {
      return { status: 400, body: { error: 'هذا البريد الإلكتروني مستخدم لحساب آخر في النظام.' } };
    }
  }

  for (const [key, acc] of userAccounts.entries()) {
    if (acc.teacherId === cleanTeacherId) {
      userAccounts.delete(key);
    }
  }

  const newAcc: UserAccount = {
    teacherId: cleanTeacherId,
    username: cleanUsername,
    email: cleanEmail,
    passwordHash: bcrypt.hashSync(params.password, 10),
    role: params.role || 'teacher',
    isFrozen: false,
    loginAttempts: 0,
    lastLogin: null,
    isEmailVerified: true,
    trustedDevices: [],
    updatedAt: new Date().toISOString()
  };

  userAccounts.set(cleanUsername, newAcc);
  saveUserAccounts();

  return {
    status: 200,
    body: { success: true, message: 'تم تفعيل وإنشاء حساب الدخول الآمن للمعلم أو المشرف بنجاح تام.' }
  };
}

/**
 * يبدأ إعداد حساب معلم مع إرسال رمز OTP للتأكيد.
 */
export async function initiateAdminAccountSetup(params: {
  teacherId: string;
  username: string;
  email: string;
  password: string;
  role?: string;
}) {
  const cleanUsername = params.username.trim().toLowerCase();
  const cleanEmail = params.email.trim();
  const cleanTeacherId = params.teacherId.trim();

  if (userAccounts.has(cleanUsername)) {
    const existing = userAccounts.get(cleanUsername);
    if (existing && existing.teacherId !== cleanTeacherId) {
      return { status: 400, body: { error: 'اسم المستخدم مأخوذ ومسجل مسبقاً لمستخدم آخر.' } };
    }
  }

  for (const [, acc] of userAccounts.entries()) {
    if (acc.email?.trim().toLowerCase() === cleanEmail.toLowerCase() && acc.teacherId !== cleanTeacherId) {
      return { status: 400, body: { error: 'هذا البريد الإلكتروني مستخدم لحساب آخر في النظام.' } };
    }
  }

  const otpCode = crypto.randomInt(100000, 1000000).toString();
  const expiresAt = new Date(Date.now() + 5 * 60 * 1000).toISOString();

  adminPendingSetup.set(cleanTeacherId, {
    username: cleanUsername,
    email: cleanEmail,
    passwordHash: bcrypt.hashSync(params.password, 10),
    passwordPlain: params.password,
    otpCode,
    expiresAt,
    role: params.role || 'teacher'
  });

  try {
    await sendOtpEmail(cleanEmail, cleanUsername, otpCode);
  } catch (mailErr) {
    console.error('[Admin Account Setup] Failed to dispatch real OTP email:', mailErr);
  }

  return {
    status: 200,
    body: {
      success: true,
      requiresOtp: true,
      message: 'تم توليد حساب مؤقت وبث الرمز الثنائي (OTP) بنجاح للإيميل الذي تم إدخاله.'
    }
  };
}

/**
 * يؤكد إعداد حساب المعلم عبر رمز OTP ويرسل بريد الترحيب.
 */
export async function confirmAdminAccountSetup(teacherId: string, otpCode: string) {
  const cleanTeacherId = teacherId.trim();
  const setupData = adminPendingSetup.get(cleanTeacherId);

  if (!setupData) {
    return { status: 400, body: { error: 'لا توجد جلسة إعداد حساب معلقة لهذا المعلم أو انتهت الجلسة.' } };
  }

  const isExpired = new Date().getTime() > new Date(setupData.expiresAt).getTime();
  if (isExpired) {
    adminPendingSetup.delete(cleanTeacherId);
    return { status: 400, body: { error: 'انتهت صلاحية رمز التحقق (5 دقائق). يرجى البدء من جديد.' } };
  }

  if (setupData.otpCode !== otpCode.trim()) {
    return { status: 400, body: { error: 'رمز التحقق OTP المدخل غير مطابق.' } };
  }

  for (const [key, acc] of userAccounts.entries()) {
    if (acc.teacherId === cleanTeacherId) {
      userAccounts.delete(key);
    }
  }

  const newAcc: UserAccount = {
    teacherId: cleanTeacherId,
    username: setupData.username,
    email: setupData.email,
    passwordHash: setupData.passwordHash,
    role: setupData.role === 'admin' || setupData.role === 'supervisor' ? 'admin' : 'teacher',
    isFrozen: false,
    loginAttempts: 0,
    lastLogin: null,
    isEmailVerified: true,
    trustedDevices: [],
    updatedAt: new Date().toISOString()
  };

  userAccounts.set(setupData.username, newAcc);
  saveUserAccounts();
  adminPendingSetup.delete(cleanTeacherId);

  try {
    await sendWelcomeEmail(setupData.email, setupData.username, setupData.username, setupData.passwordPlain, newAcc.role);
  } catch (mailErr) {
    console.error('[Admin Account Setup Confirm] Welcoming email failed:', mailErr);
  }

  return {
    status: 200,
    body: {
      success: true,
      message: 'تهانينا! تم ربط وتفعيل حساب المعلم بنجاح تام، وبث بريد الترحيب ببيانات الولوج المعتمدة.'
    }
  };
}

/**
 * يحدّث بيانات حساب مستخدم موجود (اسم المستخدم، البريد، كلمة المرور، الدور).
 */
export function updateAdminUserAccount(params: {
  teacherId: string;
  role?: string;
  username?: string;
  email?: string;
  password?: string;
}) {
  const { teacherId, role, username, email, password } = params;
  if (teacherId === FOUNDER_ID) {
    return { status: 403, body: { error: 'صلاحية مرفوضة: لا يمكن تعديل أو حذف حساب المؤسس للنظام!' } };
  }

  let foundKey: string | null = null;
  let foundUser: UserAccount | null = null;
  for (const [key, acc] of userAccounts.entries()) {
    if (acc.teacherId === teacherId) {
      foundKey = key;
      foundUser = acc;
      break;
    }
  }

  if (!foundUser || !foundKey) {
    return { status: 404, body: { error: 'لم يتم العثور على الحساب المطلوب للتحديث.' } };
  }

  if (username && username.trim()) {
    const cleanUsername = username.trim().toLowerCase();
    if (cleanUsername !== foundUser.username.toLowerCase()) {
      if (userAccounts.has(cleanUsername)) {
        return { status: 400, body: { error: 'اسم المستخدم الجديد مستخدم بالفعل لحساب آخر.' } };
      }
      userAccounts.delete(foundKey);
      foundUser.username = cleanUsername;
      userAccounts.set(cleanUsername, foundUser);
      foundKey = cleanUsername;
    }
  }

  if (email && email.trim()) {
    foundUser.email = email.trim().toLowerCase();
  }

  if (password && typeof password === 'string' && password.trim()) {
    if (password.trim().length < 4) {
      return { status: 400, body: { error: 'كلمة المرور يجب أن تتكون من 4 خانات على الأقل.' } };
    }
    foundUser.passwordHash = bcrypt.hashSync(password.trim(), 10);
    foundUser.isFrozen = false;
    foundUser.loginAttempts = 0;
  }

  if (role) {
    foundUser.role = role === 'admin' ? 'admin' : 'teacher';
  }

  foundUser.updatedAt = new Date().toISOString();
  saveUserAccounts();

  return {
    status: 200,
    body: {
      success: true,
      message: 'تم تحديث بيانات الحساب وكلمة المرور بنجاح.',
      user: {
        username: foundUser.username,
        email: foundUser.email,
        role: foundUser.role,
        teacherId: foundUser.teacherId
      }
    }
  };
}

/**
 * يحذف حساب مستخدم مع حماية حساب المؤسس وحساب المشرف العام الرئيسي.
 */
export function deleteAdminUserAccount(teacherId: string) {
  if (teacherId === FOUNDER_ID) {
    return { status: 403, body: { error: 'صلاحية مرفوضة: لا يمكن تعديل أو حذف حساب المؤسس للنظام!' } };
  }
  if (teacherId === 'admin') {
    return { status: 400, body: { error: 'لا يمكن حذف حساب المشرف العام الرئيسي.' } };
  }

  let keyToDelete: string | null = null;
  for (const [key, acc] of userAccounts.entries()) {
    if (acc.teacherId === teacherId) {
      keyToDelete = key;
      break;
    }
  }

  if (!keyToDelete) {
    return { status: 404, body: { error: 'المستخدم غير متوفر.' } };
  }

  userAccounts.delete(keyToDelete);
  saveUserAccounts();
  return { status: 200, body: { success: true, message: 'تم حذف حساب ومعرف هذا المعلم بنجاح تام.' } };
}

/**
 * يستورد ويدمج حسابات المستخدمين من المزامنة السحابية.
 */
export function importUserAccountsFromSync(accounts: any[], forceReplace = false): number {
  let importedCount = 0;
  for (const remoteAcc of accounts) {
    if (!remoteAcc || !remoteAcc.username) continue;
    const cleanUsername = String(remoteAcc.username).trim().toLowerCase();

    let finalPasswordHash = remoteAcc.passwordHash;
    if (!finalPasswordHash) {
      const existingLocal = userAccounts.get(cleanUsername);
      if (existingLocal && existingLocal.passwordHash) {
        finalPasswordHash = existingLocal.passwordHash;
      } else {
        finalPasswordHash = bcrypt.hashSync('123456', 10);
      }
    }

    if (remoteAcc.teacherId === FOUNDER_ID) continue;

    const localAcc = userAccounts.get(cleanUsername);
    if (localAcc && !forceReplace && localAcc.updatedAt && remoteAcc.updatedAt) {
      const localTime = new Date(localAcc.updatedAt).getTime();
      const remoteTime = new Date(remoteAcc.updatedAt).getTime();
      if (localTime > remoteTime) {
        continue;
      }
    }

    const mergedAcc: UserAccount = {
      teacherId: remoteAcc.teacherId || (cleanUsername === 'admin' ? 'admin' : `TCH-${Date.now()}`),
      username: cleanUsername,
      email: remoteAcc.email || '',
      passwordHash: finalPasswordHash,
      role: remoteAcc.role === 'admin' ? 'admin' : 'teacher',
      isFrozen: !!remoteAcc.isFrozen,
      loginAttempts: 0,
      lastLogin: remoteAcc.lastLogin || null,
      isEmailVerified: remoteAcc.isEmailVerified !== undefined ? !!remoteAcc.isEmailVerified : true,
      trustedDevices: Array.isArray(remoteAcc.trustedDevices) ? remoteAcc.trustedDevices : [],
      updatedAt: remoteAcc.updatedAt || new Date().toISOString()
    };

    if (mergedAcc.teacherId && mergedAcc.teacherId !== 'admin') {
      for (const [existingUsername, existingAccount] of userAccounts.entries()) {
        if (existingAccount.teacherId === mergedAcc.teacherId && existingUsername !== cleanUsername) {
          userAccounts.delete(existingUsername);
        }
      }
    }

    userAccounts.set(cleanUsername, mergedAcc);
    importedCount++;
  }

  saveUserAccounts();
  return importedCount;
}
