/**
 * @module src/server/modules/permissions/permissionsService
 * خدمة التحقق من صلاحيات الوصول للواجهات والعمليات (Role & User-Level View Permissions Service).
 */

import fs from 'fs';
import path from 'path';
import { getDbDir } from '../../storage/fileStore';
import { isProtectedGeneralSupervisor } from '../../../utils/adminPermissionsGuard';

/**
 * يتحقق مما إذا كان المستخدم يملك صلاحية الوصول إلى واجهة أو عملية محددة (مثل `attendance`)
 * بناءً على تخصيص المستخدم الفردي أو تخصيص الدور العام في `permissions.json`.
 */
export function isViewPermittedForUser(user: any, viewId: string): boolean {
  if (!user) return false;
  if (isProtectedGeneralSupervisor(user)) return true;

  try {
    const permFile = path.join(getDbDir(), 'permissions.json');
    if (fs.existsSync(permFile)) {
      const permissions: any[] = JSON.parse(fs.readFileSync(permFile, 'utf8'));
      if (Array.isArray(permissions)) {
        // 1. Check specific user permission override
        const userPerm = permissions.find((p: any) => p && String(p.id) === String(user.id));
        if (userPerm && Array.isArray(userPerm.views)) {
          return userPerm.views.includes(viewId);
        }

        // 2. Check global role permission
        const roleConfigId =
          user.role === 'supervisor' ? 'global_supervisor' : user.role === 'teacher' ? 'global_teacher' : '';
        if (roleConfigId) {
          const rolePerm = permissions.find((p: any) => p && p.id === roleConfigId);
          if (rolePerm && Array.isArray(rolePerm.views)) {
            return rolePerm.views.includes(viewId);
          }
        }
      }
    }
  } catch (e) {
    console.error('Error checking permissions in server:', e);
  }

  return true;
}
