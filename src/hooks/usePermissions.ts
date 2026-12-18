import { useEffect, useCallback } from 'react';
import { doc, deleteDoc } from 'firebase/firestore';
import { db } from '../firebase';
import { getComplexId, isComplexActive } from '../utils/complexManager';
import { sanitizePermissionsForGeneralSupervisor } from '../utils/adminPermissionsGuard';
import { useSharedDB } from './useSharedDB';

export interface PermissionsConfig {
  id: string; // 'global' or user ID
  views: string[];
}

export const usePermissions = () => {
  const { data: permissions, setData: setRawPermissions, loading } = useSharedDB<PermissionsConfig>('permissions', [
    { id: 'global_teacher', views: ['dashboard', 'students', 'studentTracking', 'circleTracks', 'manualTracking', 'attendance', 'absences', 'statistics', 'profile', 'challenges', 'programs', 'quickStats'] },
    { id: 'global_supervisor', views: ['dashboard', 'students', 'studentTracking', 'circleTracks', 'manualTracking', 'attendance', 'absences', 'statistics', 'profile', 'challenges', 'programs', 'teachers', 'teacherAttendance', 'archives', 'communications', 'dataCorrection', 'penalties', 'fees', 'expenses', 'settings', 'recycleBin', 'quickStats'] }
  ]);

  // Wrapped setter that always strips any accidental restriction targeting the General Supervisor (admin)
  const setPermissions = useCallback(
    (next: PermissionsConfig[] | ((prev: PermissionsConfig[]) => PermissionsConfig[])) => {
      if (typeof next === 'function') {
        return setRawPermissions((prev) => sanitizePermissionsForGeneralSupervisor(next(prev)).sanitized);
      }
      return setRawPermissions(sanitizePermissionsForGeneralSupervisor(next).sanitized);
    },
    [setRawPermissions],
  );

  // Automatic self-healing: If any restriction was previously saved for the General Supervisor (admin),
  // immediately wipe it from local state, server, and Firestore so absolute access is restored automatically.
  useEffect(() => {
    if (loading || !permissions || permissions.length === 0) return;

    const { sanitized, changed, removedIds } = sanitizePermissionsForGeneralSupervisor(permissions);
    if (changed) {
      setRawPermissions(sanitized);

      const complexId = getComplexId();
      if (complexId && isComplexActive() && typeof navigator !== 'undefined' && navigator.onLine) {
        for (const removedId of removedIds) {
          deleteDoc(doc(db, `complexes/${complexId}/permissions`, removedId)).catch((err) => {
            console.warn('[Permissions Self-Heal] Failed to delete protected admin doc from Firestore:', err);
          });
        }
      }
    }
  }, [loading, permissions, setRawPermissions]);

  // Backward-compatibility migration: Ensure existing stored roles reflect circleTracks & quickStats by default unless modified
  useEffect(() => {
    if (!loading && permissions && permissions.length > 0) {
      const migratedKey = 'sms_permissions_circletracks_migrated_v1';
      if (!localStorage.getItem(migratedKey)) {
        let hasChanges = false;
        const updated = permissions.map(p => {
          let views = [...p.views];
          if ((p.id === 'global_teacher' || p.id === 'global_supervisor') && !views.includes('circleTracks')) {
            hasChanges = true;
            views.push('circleTracks');
          }
          if ((p.id === 'global_teacher' || p.id === 'global_supervisor') && !views.includes('quickStats')) {
            hasChanges = true;
            views.push('quickStats');
          }
          return { ...p, views };
        });
        if (hasChanges) {
          setPermissions(updated);
        }
        localStorage.setItem(migratedKey, 'true');
      }
    }
  }, [loading, permissions, setPermissions]);

  return { permissions, setPermissions, loading };
};
