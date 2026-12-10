import { useEffect } from 'react';
import { useSharedDB } from './useSharedDB';

export interface PermissionsConfig {
  id: string; // 'global' or user ID
  views: string[];
}

export const usePermissions = () => {
  const { data: permissions, setData: setPermissions, loading } = useSharedDB<PermissionsConfig>('permissions', [
    { id: 'global_teacher', views: ['dashboard', 'students', 'studentTracking', 'circleTracks', 'manualTracking', 'attendance', 'absences', 'statistics', 'profile', 'challenges', 'programs', 'quickStats'] },
    { id: 'global_supervisor', views: ['dashboard', 'students', 'studentTracking', 'circleTracks', 'manualTracking', 'attendance', 'absences', 'statistics', 'profile', 'challenges', 'programs', 'teachers', 'teacherAttendance', 'archives', 'communications', 'dataCorrection', 'penalties', 'fees', 'expenses', 'settings', 'recycleBin', 'quickStats'] }
  ]);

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
