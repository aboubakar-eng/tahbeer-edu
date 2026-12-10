import React from 'react';
import { AlertTriangle } from 'lucide-react';
import { ParentReportView } from '../../features/reports';
import { PortableDispatchPortal } from '../../features/communication/PortableDispatchPortal';
import { TahbeerMasterDashboard } from '../../components/master-portal/TahbeerMasterDashboard';
import { ComplexSuspendedScreen } from '../../components/ComplexSuspendedScreen';
import { ComplexActivationModal } from '../../components/ComplexActivationModal';
import { LandingView } from '../../components/LandingView';
import { LoginView } from '../../components/LoginView';
import {
  isComplexLinked,
  getComplexId,
  getComplexStatus,
  unlinkComplex as doUnlinkComplex,
} from '../../utils/complexManager';
import { ActiveUser } from '../types';

export interface AppAccessGateProps {
  siteName: string;
  complexId: string | null;
  subscriptionStatus?: string;
  subscriptionReason?: string;
  suspensionReason?: string;
  isSubActive: boolean;
  refreshStatus: () => void;
  isMasterDisabled: boolean;
  showMasterDashboard: boolean;
  setShowMasterDashboard: (show: boolean) => void;
  isInitialSyncDone: boolean;
  isComplexActivated: boolean;
  setIsComplexActivated: (activated: boolean) => void;
  showLanding: boolean;
  setShowLanding: (show: boolean) => void;
  activeUser: ActiveUser | null;
  setActiveUser: (user: ActiveUser | null) => void;
}

export function renderAppAccessGate(props: AppAccessGateProps): React.ReactElement | null {
  const {
    siteName,
    complexId,
    subscriptionStatus,
    subscriptionReason,
    suspensionReason,
    isSubActive,
    refreshStatus,
    isMasterDisabled,
    showMasterDashboard,
    setShowMasterDashboard,
    isInitialSyncDone,
    isComplexActivated,
    setIsComplexActivated,
    showLanding,
    setShowLanding,
    activeUser,
    setActiveUser,
  } = props;

  // 1. Public Parent Portal & Portable Dispatch Portal
  const searchParams = typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null;
  const parentReportToken = searchParams ? searchParams.get('report') : null;
  if (parentReportToken) {
    return <ParentReportView token={parentReportToken} />;
  }

  const portableDispatchToken = searchParams ? searchParams.get('dispatch') : null;
  if (portableDispatchToken) {
    return <PortableDispatchPortal token={portableDispatchToken} />;
  }

  // 2. Master Dashboard Portal
  if (showMasterDashboard && !isMasterDisabled) {
    return (
      <TahbeerMasterDashboard
        onExit={() => {
          setShowMasterDashboard(false);
          const url = new URL(window.location.href);
          url.searchParams.delete('mode');
          if (window.location.hash.includes('master')) {
            window.location.hash = '';
          }
          window.history.replaceState({}, '', url.pathname + (url.search ? url.search : ''));
        }}
      />
    );
  }

  // 3. Complex Suspended Screen
  const isSuspendedLocally = subscriptionStatus === 'suspended' || getComplexStatus() === 'suspended';
  if (isInitialSyncDone && isSuspendedLocally) {
    return (
      <ComplexSuspendedScreen
        siteName={siteName}
        complexId={complexId}
        suspensionReason={suspensionReason}
        subscriptionReason={subscriptionReason}
        refreshStatus={refreshStatus}
        onOpenMaster={() => setShowMasterDashboard(true)}
        onUnlink={doUnlinkComplex}
      />
    );
  }

  // 4. Initial Sync Loader
  if (!isInitialSyncDone) {
    return (
      <div
        className="min-h-screen bg-slate-950 flex flex-col items-center justify-center p-4 text-white font-sans select-none"
        dir="rtl"
      >
        <div className="flex flex-col items-center gap-3.5 text-center">
          <div className="w-10 h-10 border-3 border-amber-400 border-t-transparent rounded-full animate-spin" />
          <p className="text-xs font-bold text-slate-400">جاري التحقق من الترخيص وتهيئة المجمع...</p>
        </div>
      </div>
    );
  }

  // 5. Complex Activation Screen
  const isLinked = isComplexLinked() && Boolean(complexId || getComplexId());
  if (isInitialSyncDone && (!isLinked || !isComplexActivated || (subscriptionStatus as string) === 'inactive')) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center p-4">
        <ComplexActivationModal
          isOpen={true}
          siteName={siteName}
          onActivated={() => {
            setIsComplexActivated(true);
            refreshStatus();
          }}
        />
      </div>
    );
  }

  // 6. Subscription Expiration Screen
  const isSubscriptionExpired =
    isLinked &&
    isComplexActivated &&
    !isSubActive &&
    !isSuspendedLocally &&
    subscriptionStatus === 'active' &&
    Boolean(subscriptionReason?.includes('انتهت'));

  if (isInitialSyncDone && isSubscriptionExpired) {
    return (
      <div
        className="fixed inset-0 z-[9999] bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-4 select-none font-sans"
        dir="rtl"
      >
        <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-md w-full shadow-2xl text-center space-y-4 border border-rose-200">
          <div className="w-16 h-16 bg-rose-100 text-rose-600 rounded-3xl flex items-center justify-center mx-auto">
            <AlertTriangle size={32} />
          </div>
          <h3 className="text-lg font-black text-slate-900">انتهت فترة اشتراك مجمعكم</h3>
          <p className="text-xs text-slate-600 font-bold leading-relaxed">
            {subscriptionReason ||
              'يرجى التواصل مع إدارة نظام تحبير لتجديد وتفعيل الاشتراك لمواصلة استخدام كافة الميزات.'}
          </p>
          <div className="pt-2 space-y-2">
            <a
              href={`https://wa.me/966500000000?text=${encodeURIComponent(`السلام عليكم، انتهت فترة اشتراك مجمعنا (${siteName}) وأرغب في التجديد.`)}`}
              target="_blank"
              rel="noreferrer"
              className="w-full py-3 px-4 bg-emerald-600 hover:bg-emerald-700 text-white rounded-2xl text-xs font-black flex items-center justify-center gap-2 shadow-md shadow-emerald-600/20 cursor-pointer"
            >
              <span>تواصل للتجديد عبر الواتساب</span>
            </a>
            <button
              type="button"
              onClick={async () => {
                await doUnlinkComplex();
                window.location.reload();
              }}
              className="w-full py-2.5 px-4 text-slate-500 hover:text-slate-800 text-xs font-bold transition-colors cursor-pointer"
            >
              تبديل المجمع الحالي أو فك الارتباط
            </button>
          </div>
        </div>
      </div>
    );
  }

  // 7. Landing & Login Gates
  if (showLanding) {
    return <LandingView onGoToLogin={() => setShowLanding(false)} />;
  }

  if (!activeUser) {
    return (
      <LoginView
        onSuccessLogin={(user) => {
          setActiveUser(user);
          setShowLanding(false);
        }}
        onLogin={() => {}}
      />
    );
  }

  return null;
}
