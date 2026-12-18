import { useState, useEffect, useCallback } from 'react';
import { ActiveUser } from '../types';
import { isComplexLinked, syncComplexInfoFromServer } from '../../utils/complexManager';
import { verifyAppVersionAndHeartbeat, VersionCheckResult } from '../../utils/versionManager';
import { isProtectedGeneralSupervisor } from '../../utils/adminPermissionsGuard';

export interface UseAppAuthAndGatesOptions {
  onLogoutResetView?: () => void;
}

export function useAppAuthAndGates({ onLogoutResetView }: UseAppAuthAndGatesOptions = {}) {
  const [siteName, setSiteName] = useState(
    () => localStorage.getItem('sms_site_name') || 'مجمع حلقات البراء القرآني',
  );
  const [siteLogo, setSiteLogo] = useState(() => localStorage.getItem('sms_site_logo') || '');

  const [showLanding, setShowLanding] = useState(() => !localStorage.getItem('sms_logged_in_user'));
  const [activeUser, setActiveUser] = useState<ActiveUser | null>(() => {
    const saved = localStorage.getItem('sms_logged_in_user');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (parsed && isProtectedGeneralSupervisor(parsed) && !parsed.isSuperAdmin) {
          const upgraded = { ...parsed, isSuperAdmin: true };
          localStorage.setItem('sms_logged_in_user', JSON.stringify(upgraded));
          return upgraded;
        }
        return parsed;
      } catch (e) {
        console.error('Failed to parse active user', e);
      }
    }
    return null;
  });

  const isMasterDisabled = import.meta.env.VITE_EXCLUDE_MASTER === 'true';

  const [showMasterDashboard, setShowMasterDashboard] = useState<boolean>(() => {
    if (typeof window === 'undefined' || isMasterDisabled) return false;
    return (
      window.location.search.includes('mode=master') ||
      window.location.pathname.includes('/master-admin') ||
      window.location.hash.includes('master')
    );
  });

  const [isComplexActivated, setIsComplexActivated] = useState<boolean>(() => isComplexLinked());
  const [isInitialSyncDone, setIsInitialSyncDone] = useState<boolean>(() => isComplexLinked());
  const [versionGateResult, setVersionGateResult] = useState<VersionCheckResult | null>(null);
  const [serverSaveErrorModal, setServerSaveErrorModal] = useState<{
    show: boolean;
    message: string;
  } | null>(null);

  const runVersionCheck = useCallback(async () => {
    try {
      const res = await verifyAppVersionAndHeartbeat();
      if (res && (res.status === 'update_required' || res.status === 'heartbeat_expired')) {
        setVersionGateResult(res);
      } else {
        setVersionGateResult(null);
      }
    } catch (err) {
      console.warn('[Version Gate] Error checking version:', err);
    }
  }, []);

  useEffect(() => {
    runVersionCheck();

    const handleOnline = () => {
      runVersionCheck();
    };

    const interval = setInterval(runVersionCheck, 30 * 60 * 1000);
    window.addEventListener('online', handleOnline);
    window.addEventListener('sms-trigger-version-check', runVersionCheck);

    return () => {
      clearInterval(interval);
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('sms-trigger-version-check', runVersionCheck);
    };
  }, [runVersionCheck]);

  useEffect(() => {
    syncComplexInfoFromServer().then(() => {
      setIsComplexActivated(isComplexLinked());
      setIsInitialSyncDone(true);
    });
    const handleActivated = () => {
      setIsComplexActivated(true);
      setIsInitialSyncDone(true);
    };
    const handleUnlinked = () => {
      setIsComplexActivated(false);
      setIsInitialSyncDone(true);
    };
    const handleStatusChanged = () => {
      setIsComplexActivated(isComplexLinked());
    };

    const handleOpenMaster = () => setShowMasterDashboard(true);
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.altKey && (e.key === 'm' || e.key === 'M' || e.key === 'ة')) {
        e.preventDefault();
        setShowMasterDashboard((prev) => !prev);
      }
    };

    window.addEventListener('sms-complex-activated', handleActivated);
    window.addEventListener('sms-complex-unlinked', handleUnlinked);
    window.addEventListener('sms-complex-status-changed', handleStatusChanged);
    window.addEventListener('sms-open-master', handleOpenMaster);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('sms-complex-activated', handleActivated);
      window.removeEventListener('sms-complex-unlinked', handleUnlinked);
      window.removeEventListener('sms-complex-status-changed', handleStatusChanged);
      window.removeEventListener('sms-open-master', handleOpenMaster);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const handleLogout = useCallback(() => {
    localStorage.removeItem('sms_logged_in_user');
    localStorage.removeItem('sms_user_role');
    localStorage.removeItem('sms_auth_token');
    sessionStorage.clear();
    try {
      const cookies = document.cookie.split(';');
      for (let i = 0; i < cookies.length; i++) {
        const cookie = cookies[i];
        const eqPos = cookie.indexOf('=');
        const name = eqPos > -1 ? cookie.substring(0, eqPos) : cookie;
        document.cookie = name.trim() + '=;expires=Thu, 01 Jan 1970 00:00:00 GMT;path=/';
      }
    } catch (e) {}
    setActiveUser(null);
    onLogoutResetView?.();
  }, [onLogoutResetView]);

  useEffect(() => {
    const handleAuthRevocation = () => {
      handleLogout();
    };
    const handleServerSaveError = (e: any) => {
      const detailMsg = e?.detail?.message || 'تعذر حفظ البيانات في الخادم المركزي.';
      const fullWarning = `⚠️ خطأ في حفظ البيانات بالخادم المركزي!\n(${detailMsg})\nسيتم تسجيل الخروج الآن تلقائياً للحفاظ على سلامة البيانات، يرجى إعادة تسجيل الدخول والمحاولة مرة أخرى.`;
      localStorage.setItem(
        'sms_logout_save_error_reason',
        '⚠️ تعذر حفظ آخر عملية في الخادم المركزي! تم تسجيل الخروج تلقائياً لحماية البيانات، يرجى إعادة تسجيل الدخول والمحاولة مرة أخرى.',
      );
      setServerSaveErrorModal({
        show: true,
        message: fullWarning,
      });
      setTimeout(() => {
        setServerSaveErrorModal(null);
        handleLogout();
      }, 2800);
    };

    window.addEventListener('sms-unauthorized-auth', handleAuthRevocation);
    window.addEventListener('sms-server-save-error', handleServerSaveError);
    return () => {
      window.removeEventListener('sms-unauthorized-auth', handleAuthRevocation);
      window.removeEventListener('sms-server-save-error', handleServerSaveError);
    };
  }, [handleLogout]);

  return {
    siteName,
    setSiteName,
    siteLogo,
    setSiteLogo,
    showLanding,
    setShowLanding,
    activeUser,
    setActiveUser,
    isMasterDisabled,
    showMasterDashboard,
    setShowMasterDashboard,
    isComplexActivated,
    setIsComplexActivated,
    isInitialSyncDone,
    versionGateResult,
    runVersionCheck,
    serverSaveErrorModal,
    setServerSaveErrorModal,
    handleLogout,
  };
}
