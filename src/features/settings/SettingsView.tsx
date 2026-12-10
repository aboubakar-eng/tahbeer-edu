/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * @module src/features/settings/SettingsView
 * الشاشة الرئيسية لإعدادات النظام مقسّمة إلى تبويبات ومكونات مستقلة وفق مبدأ المسؤولية الواحدة.
 */

import React, { useState, useEffect, useCallback, useMemo } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  AlertTriangle,
  CheckCircle,
  Edit,
  ShieldCheck,
  Database,
  Cloud,
  Trash2,
  Layers,
} from "lucide-react";
import {
  getComplexId,
  isComplexActive,
  unlinkComplex,
  getComplexStatus,
} from "../../utils/complexManager";
import { PermissionsSettingsView } from "../../components/PermissionsSettingsView";
import { AccessCodesModal } from "../../components/AccessCodesModal";
import { ConfirmDialog } from "../shared/modals";
import { SettingsTabId, SettingsViewProps } from "./types";
import { useSettingsIdentityAndAcademic } from "./hooks/useSettingsIdentityAndAcademic";
import { useSettingsCloudSync } from "./hooks/useSettingsCloudSync";
import { useSettingsBackupAndMaintenance } from "./hooks/useSettingsBackupAndMaintenance";
import { GeneralIdentityTab } from "./tabs/GeneralIdentityTab";
import { ComplexSecurityTab } from "./tabs/ComplexSecurityTab";
import { BackupRestoreTab } from "./tabs/BackupRestoreTab";
import { CloudSyncTab } from "./tabs/CloudSyncTab";
import { DangerZoneTab } from "./tabs/DangerZoneTab";
import { BackupRestoreModals } from "./modals/BackupRestoreModals";
import { MaintenanceModals } from "./modals/MaintenanceModals";

const SETTINGS_TABS: { id: SettingsTabId; label: string; icon: React.ReactNode }[] = [
  { id: "general", label: "الهوية والتقويم", icon: <Edit size={15} /> },
  { id: "complex", label: "المجمع والصلاحيات", icon: <ShieldCheck size={15} /> },
  { id: "backup", label: "النسخ والاستعادة", icon: <Database size={15} /> },
  { id: "cloud", label: "المزامنة السحابية", icon: <Cloud size={15} /> },
  { id: "danger", label: "الصيانة والتصفير", icon: <Trash2 size={15} /> },
  { id: "all", label: "عرض الكل", icon: <Layers size={15} /> },
];

export default function SettingsView({
  siteName,
  setSiteName,
  siteLogo,
  setSiteLogo,
  academicMonthStartDate,
  setAcademicMonthStartDate,
  activeTrackingMonth,
  activeTrackingYear,
  setActiveTrackingMonth,
  setActiveTrackingYear,
  students,
  initialTab = "general",
  activeCycle,
  activeCycleWeeks,
  holidays,
  onCreateCycle,
  onUpdateCycle,
  onOpenCyclesManagement,
}: SettingsViewProps) {
  const [activeTab, setActiveTab] = useState<SettingsTabId>(initialTab);
  const [complexId, setComplexId] = useState<string>(() => getComplexId() || "");
  const [isActivated, setIsActivated] = useState<boolean>(
    () => isComplexActive() && getComplexStatus() === "active"
  );
  const [complexCopied, setComplexCopied] = useState(false);
  const [showPermissions, setShowPermissions] = useState(false);
  const [showUnlinkModal, setShowUnlinkModal] = useState(false);
  const [showAccessCodesModal, setShowAccessCodesModal] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const showSuccess = useCallback((msg: string, durationMs = 5000) => {
    setSuccessMessage(msg);
    setTimeout(() => setSuccessMessage(null), durationMs);
  }, []);

  const showError = useCallback((msg: string, durationMs = 5000) => {
    setErrorMessage(msg);
    setTimeout(() => setErrorMessage(null), durationMs);
  }, []);

  const clearAlerts = useCallback(() => {
    setErrorMessage(null);
    setSuccessMessage(null);
  }, []);

  const alerts = useMemo(
    () => ({ showSuccess, showError, clearAlerts }),
    [showSuccess, showError, clearAlerts]
  );

  const identity = useSettingsIdentityAndAcademic({
    setSiteLogo,
    academicMonthStartDate,
    setAcademicMonthStartDate,
    activeTrackingMonth,
    activeTrackingYear,
    setActiveTrackingMonth,
    setActiveTrackingYear,
    alerts,
  });

  const cloud = useSettingsCloudSync(alerts);
  const backup = useSettingsBackupAndMaintenance(students, alerts);

  useEffect(() => {
    const handleActivated = (e: any) => {
      if (e.detail?.complexId) {
        setComplexId(e.detail.complexId);
        setIsActivated(true);
      }
    };
    window.addEventListener("sms-complex-activated", handleActivated);
    return () => window.removeEventListener("sms-complex-activated", handleActivated);
  }, []);

  const handleCopyComplexCode = () => {
    if (!complexId) return;
    navigator.clipboard.writeText(complexId);
    setComplexCopied(true);
    setTimeout(() => setComplexCopied(false), 2000);
  };

  if (showPermissions) {
    return <PermissionsSettingsView onBack={() => setShowPermissions(false)} />;
  }

  return (
    <div
      className="mx-auto max-w-7xl px-3 sm:px-4 py-4 space-y-4 sm:space-y-6 pb-24"
      dir="rtl"
    >
      {/* Fixed Alerts Container */}
      <div className="fixed top-24 left-1/2 -translate-x-1/2 z-[9999] w-full max-w-2xl px-4 pointer-events-none flex flex-col gap-2">
        <AnimatePresence>
          {successMessage && (
            <motion.div
              initial={{ opacity: 0, y: -20, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -20, scale: 0.95 }}
              className="flex items-center gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-5 py-4 text-emerald-800 shadow-xl font-sans font-bold pointer-events-auto w-full"
            >
              <CheckCircle className="text-emerald-600 shrink-0" size={24} />
              <span className="text-sm leading-relaxed">{successMessage}</span>
            </motion.div>
          )}

          {errorMessage && (
            <motion.div
              initial={{ opacity: 0, y: -20, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -20, scale: 0.95 }}
              className="flex items-center gap-3 rounded-xl border border-rose-200 bg-rose-50 px-5 py-4 text-rose-800 shadow-xl font-sans font-bold pointer-events-auto w-full"
            >
              <AlertTriangle className="text-rose-500 shrink-0" size={24} />
              <span className="text-sm leading-relaxed">{errorMessage}</span>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Settings Navigation Tabs */}
      <div
        role="tablist"
        aria-label="أقسام الإعدادات"
        className="bg-white border border-slate-200/90 rounded-2xl p-2 shadow-2xs flex items-center gap-1.5 overflow-x-auto"
      >
        {SETTINGS_TABS.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              data-settings-tab={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl text-xs font-extrabold whitespace-nowrap transition-all cursor-pointer ${
                isActive
                  ? tab.id === "danger"
                    ? "bg-rose-600 text-white shadow-sm"
                    : "bg-[#064E3B] text-white shadow-sm"
                  : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
              }`}
            >
              {tab.icon}
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {(activeTab === "complex" || activeTab === "all") && (
        <ComplexSecurityTab
          complexId={complexId}
          isActivated={isActivated}
          complexCopied={complexCopied}
          handleCopyComplexCode={handleCopyComplexCode}
          setShowPermissions={setShowPermissions}
          setShowUnlinkModal={setShowUnlinkModal}
          setShowAccessCodesModal={setShowAccessCodesModal}
        />
      )}

      {(activeTab === "general" || activeTab === "all") && (
        <GeneralIdentityTab
          siteName={siteName}
          setSiteName={setSiteName}
          siteLogo={siteLogo}
          setSiteLogo={setSiteLogo}
          identity={identity}
          showSuccess={showSuccess}
          showError={showError}
          activeCycle={activeCycle}
          activeCycleWeeks={activeCycleWeeks}
          holidays={holidays}
          onCreateCycle={onCreateCycle}
          onUpdateCycle={onUpdateCycle}
          onOpenCyclesManagement={onOpenCyclesManagement}
        />
      )}

      {(activeTab === "backup" || activeTab === "all") && (
        <BackupRestoreTab backup={backup} />
      )}

      {(activeTab === "cloud" || activeTab === "all") && (
        <CloudSyncTab cloud={cloud} />
      )}

      {(activeTab === "danger" || activeTab === "all") && (
        <DangerZoneTab backup={backup} />
      )}

      <BackupRestoreModals backup={backup} />
      <MaintenanceModals backup={backup} />

      <ConfirmDialog
        isOpen={showUnlinkModal}
        onClose={() => setShowUnlinkModal(false)}
        onConfirm={async () => {
          setShowUnlinkModal(false);
          await unlinkComplex();
          window.location.reload();
        }}
        title="فك ارتباط هذا الجهاز بالمجمع"
        message={`هل ترغب في فك ارتباط هذا الجهاز بالمجمع الحالي (${siteName})؟\n\n📌 توضيح هام:\nفك الارتباط يفصل هذا المتصفح فقط عن المجمع ليسمح لك بربط الجهاز بمجمع آخر أو إنشاء مجمع جديد.\nكافة بيانات مجمعكم والطلاب والحلقات تظل محفوظة في السحابة بأمان دون أي حذف.`}
      />

      <AccessCodesModal
        isOpen={showAccessCodesModal}
        onClose={() => setShowAccessCodesModal(false)}
        siteName={siteName}
      />
    </div>
  );
}
