/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { createContext, useContext, useState, useEffect, useMemo } from 'react';
import { ComplexFeatures, ComplexPlanTier, ComplexInfo } from '../types';
import {
  getComplexId,
  getComplexStatus,
  getComplexPlan,
  getComplexFeatures,
  getSubscriptionExpiresAt,
  isSubscriptionActive,
  listenToComplexStatus,
  unlinkComplex as doUnlinkComplex,
  getComplexSuspensionReason,
  syncComplexInfoFromServer,
  DEFAULT_PLAN_FEATURES
} from '../utils/complexManager';

interface FeatureFlagsContextValue {
  complexId: string | null;
  plan: ComplexPlanTier;
  features: ComplexFeatures;
  hasFeature: (key: keyof ComplexFeatures) => boolean;
  isSubscriptionActive: boolean;
  subscriptionStatus: 'active' | 'inactive' | 'pending_approval' | 'suspended';
  subscriptionReason?: string;
  suspensionReason?: string | null;
  daysRemaining?: number;
  subscriptionExpiresAt: string | null;
  isTrial: boolean;
  refreshStatus: () => void;
  unlinkComplex: () => Promise<void>;
}

const FeatureFlagsContext = createContext<FeatureFlagsContextValue | null>(null);

export const FeatureFlagsProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [complexId, setComplexId] = useState<string | null>(getComplexId());
  const [plan, setPlan] = useState<ComplexPlanTier>(getComplexPlan());
  const [features, setFeatures] = useState<ComplexFeatures>(getComplexFeatures());
  const [status, setStatus] = useState<'active' | 'inactive' | 'pending_approval' | 'suspended'>(getComplexStatus());
  const [expiresAt, setExpiresAt] = useState<string | null>(getSubscriptionExpiresAt());
  const [suspensionReason, setSuspensionReason] = useState<string | null>(getComplexSuspensionReason());
  const [isTrial, setIsTrial] = useState<boolean>(() => {
    return localStorage.getItem('sms_is_trial') === 'true';
  });

  const [version, setVersion] = useState(0);

  const refreshStatus = () => {
    setComplexId(getComplexId());
    setPlan(getComplexPlan());
    setFeatures(getComplexFeatures());
    setStatus(getComplexStatus());
    setExpiresAt(getSubscriptionExpiresAt());
    setSuspensionReason(getComplexSuspensionReason());
    setIsTrial(localStorage.getItem('sms_is_trial') === 'true');
    setVersion((v) => v + 1);
  };

  // Sync complex info from local server immediately on initial bootstrap (e.g. for Cloudflare / LAN clients)
  useEffect(() => {
    syncComplexInfoFromServer().then(() => {
      refreshStatus();
    }).catch(() => {});
  }, []);

  // Real-time listener for current complex doc in Firestore
  useEffect(() => {
    if (!complexId) return;

    const unsubscribe = listenToComplexStatus(complexId, (updated: ComplexInfo) => {
      if (updated.status) setStatus(updated.status);
      if (updated.plan) setPlan(updated.plan);
      if (updated.features) setFeatures(updated.features);
      if (updated.subscriptionExpiresAt) setExpiresAt(updated.subscriptionExpiresAt);
      if (updated.isTrial !== undefined) setIsTrial(updated.isTrial);
      if (updated.status === 'active') {
        setSuspensionReason(null);
      } else if (updated.suspensionReason !== undefined) {
        setSuspensionReason(updated.suspensionReason || null);
      }
    });

    const handleActivated = () => refreshStatus();
    const handleUnlinked = () => refreshStatus();

    window.addEventListener('sms-complex-activated', handleActivated);
    window.addEventListener('sms-complex-unlinked', handleUnlinked);
    window.addEventListener('sms-complex-status-changed', handleActivated);

    return () => {
      unsubscribe();
      window.removeEventListener('sms-complex-activated', handleActivated);
      window.removeEventListener('sms-complex-unlinked', handleUnlinked);
      window.removeEventListener('sms-complex-status-changed', handleActivated);
    };
  }, [complexId]);

  // Compute offline subscription validity
  const subCheck = useMemo(() => {
    return isSubscriptionActive();
  }, [status, expiresAt, version]);

  const hasFeature = (key: keyof ComplexFeatures): boolean => {
    if (!subCheck.active) return false;
    return Boolean(features[key]);
  };

  const handleUnlink = async () => {
    await doUnlinkComplex();
    refreshStatus();
  };

  const value: FeatureFlagsContextValue = {
    complexId,
    plan,
    features,
    hasFeature,
    isSubscriptionActive: subCheck.active,
    subscriptionStatus: status,
    subscriptionReason: subCheck.reason,
    suspensionReason,
    daysRemaining: subCheck.daysRemaining,
    subscriptionExpiresAt: expiresAt,
    isTrial,
    refreshStatus,
    unlinkComplex: handleUnlink,
  };

  return (
    <FeatureFlagsContext.Provider value={value}>
      {children}
    </FeatureFlagsContext.Provider>
  );
};

export function useFeatureFlags(): FeatureFlagsContextValue {
  const context = useContext(FeatureFlagsContext);
  if (!context) {
    // Fallback if rendered outside provider
    const sub = isSubscriptionActive();
    const feat = getComplexFeatures();
    return {
      complexId: getComplexId(),
      plan: getComplexPlan(),
      features: feat,
      hasFeature: (k) => Boolean(sub.active && feat[k]),
      isSubscriptionActive: sub.active,
      subscriptionStatus: getComplexStatus(),
      subscriptionReason: sub.reason,
      daysRemaining: sub.daysRemaining,
      subscriptionExpiresAt: getSubscriptionExpiresAt(),
      isTrial: false,
      refreshStatus: () => {},
      unlinkComplex: async () => {},
    };
  }
  return context;
}
