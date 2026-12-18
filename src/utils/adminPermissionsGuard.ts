/**
 * @module src/utils/adminPermissionsGuard
 * حارس صلاحيات المشرف العام (admin): يضمن أن حساب المشرف العام الرئيسي
 * يمتلك صلاحية مطلقة على كامل النظام، ولا يمكن تعديل أو تقييد صلاحياته،
 * ويعيد تنظيف أي تقييد محفوظ سابقاً تلقائياً في الواجهة والخادم والسحابة.
 */

export interface GuardedUserLike {
  id?: string | null;
  teacherId?: string | null;
  username?: string | null;
  role?: string | null;
  isSuperAdmin?: boolean | null;
  isFounder?: boolean | null;
}

export interface PermissionEntryLike {
  id: string;
  views: string[];
  [key: string]: any;
}

const PROTECTED_ADMIN_IDS = new Set(['admin', 'admin_local', 'founder_admin']);
const PROTECTED_ADMIN_USERNAMES = new Set(['admin', 'المشرف', 'المشرف العام']);

function normalizeToken(value?: string | null): string {
  return String(value ?? '').trim().toLowerCase();
}

/**
 * يتحقق مما إذا كان المعرف يخص حساب المشرف العام المحمي.
 */
export function isProtectedGeneralSupervisorId(id?: string | null): boolean {
  const normalized = normalizeToken(id);
  return normalized !== '' && PROTECTED_ADMIN_IDS.has(normalized);
}

/**
 * يتحقق مما إذا كان الحساب يخص المشرف العام الرئيسي (`admin`) أو المالك/الأدمن الأعلى،
 * دون أن يعمم ذلك على المشرفين الفرعيين المضافين من قائمة المستخدمين.
 */
export function isProtectedGeneralSupervisor(user?: GuardedUserLike | null): boolean {
  if (!user) return false;
  if (user.isSuperAdmin === true || user.isFounder === true) return true;
  if (normalizeToken(user.role) === 'admin') return true;
  if (isProtectedGeneralSupervisorId(user.id) || isProtectedGeneralSupervisorId(user.teacherId)) {
    return true;
  }
  const normalizedUsername = normalizeToken(user.username);
  if (normalizedUsername && PROTECTED_ADMIN_USERNAMES.has(normalizedUsername)) {
    return true;
  }
  return false;
}

/**
 * ينقّي مصفوفة الصلاحيات من أي تخصيص فردي يستهدف حساب المشرف العام المحمي
 * بحيث يستعيد كامل صلاحياته تلقائياً ولا يمكن تقييده مستقبلاً.
 */
export function sanitizePermissionsForGeneralSupervisor<T extends PermissionEntryLike>(
  permissions: T[],
  knownUsers: GuardedUserLike[] = [],
): { sanitized: T[]; changed: boolean; removedIds: string[] } {
  if (!Array.isArray(permissions)) {
    return { sanitized: [], changed: false, removedIds: [] };
  }

  const protectedIds = new Set<string>(PROTECTED_ADMIN_IDS);
  for (const user of knownUsers) {
    if (isProtectedGeneralSupervisor(user)) {
      const uid = normalizeToken(user.id);
      const tid = normalizeToken(user.teacherId);
      if (uid) protectedIds.add(uid);
      if (tid) protectedIds.add(tid);
    }
  }

  const removedIds: string[] = [];
  const sanitized: T[] = [];

  for (const entry of permissions) {
    if (!entry || typeof entry !== 'object') continue;
    const normalizedId = normalizeToken(entry.id);
    if (normalizedId && protectedIds.has(normalizedId)) {
      removedIds.push(String(entry.id));
      continue;
    }
    sanitized.push(entry);
  }

  return {
    sanitized,
    changed: removedIds.length > 0,
    removedIds,
  };
}
