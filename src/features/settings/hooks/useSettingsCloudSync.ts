/**
 * @module src/features/settings/hooks/useSettingsCloudSync
 * خطاف مسؤول عن المزامنة السحابية (الرفع الشامل، السحب الآمن، الطوارئ، وتنظيف شواهد الحذف المؤقت).
 */

import { useState, useEffect } from "react";
import {
  pullFromCloud,
  forceUploadAllToFirebase,
  countTombstonesToCleanup,
  cleanupTombstones,
} from "../../../services/cloudSync";
import { SettingsAlertCallbacks } from "../types";

export function useSettingsCloudSync(alerts: SettingsAlertCallbacks) {
  const [isEmergencyPulling, setIsEmergencyPulling] = useState(false);
  const [showEmergencyConfirm, setShowEmergencyConfirm] = useState(false);

  const [isSafeSyncing, setIsSafeSyncing] = useState(false);
  const [showSafeSyncConfirm, setShowSafeSyncConfirm] = useState(false);

  const [isForceUploading, setIsForceUploading] = useState(false);
  const [showForceUploadConfirm, setShowForceUploadConfirm] = useState(false);

  const [tombstoneDays, setTombstoneDays] = useState(90);
  const [isCountingTombstones, setIsCountingTombstones] = useState(false);
  const [tombstoneCountInfo, setTombstoneCountInfo] = useState<{
    count: number;
    breakdown: Record<string, number>;
  } | null>(null);
  const [showCleanupTombstonesModal, setShowCleanupTombstonesModal] = useState(false);
  const [isCleaningTombstones, setIsCleaningTombstones] = useState(false);
  const [tombstoneCleanupResult, setTombstoneCleanupResult] = useState<string | null>(null);

  const [autoSyncEnabled, setAutoSyncEnabled] = useState<boolean>(() => {
    return localStorage.getItem("sms_auto_sync_enabled") !== "false";
  });
  const [isOnline, setIsOnline] = useState<boolean>(
    typeof navigator !== "undefined" ? navigator.onLine : true
  );
  const [syncingNow, setSyncingNow] = useState<boolean>(false);

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  const handleToggleAutoSync = () => {
    const newVal = !autoSyncEnabled;
    setAutoSyncEnabled(newVal);
    localStorage.setItem("sms_auto_sync_enabled", String(newVal));
    if (newVal) {
      alerts.showSuccess("تم تفعيل المزامنة التلقائية مع السحابة عند توفر الإنترنت بنجاح.", 3000);
    } else {
      alerts.showSuccess("تم تعطيل المزامنة التلقائية مع السحابة.", 3000);
    }
  };

  const handleManualTriggerSync = async () => {
    if (!isOnline) {
      alerts.showError("أنت حالياً غير متصل بالإنترنت. يرجى الاتصال أولاً لإجراء المزامنة السحابية.", 3000);
      return;
    }
    setSyncingNow(true);
    try {
      const { uploadReportToFirestore } = await import("../../../firebase");
      const token = localStorage.getItem("sms_auth_token");
      const res = await fetch("/api/admin/parent-reports/all", {
        headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      });
      let syncedCount = 0;
      if (res.ok) {
        const localLinks = await res.json();
        if (Array.isArray(localLinks)) {
          for (const link of localLinks) {
            await uploadReportToFirestore(link);
            syncedCount++;
          }
        }
      }
      alerts.showSuccess(
        `تمت المزامنة السحابية المباشرة بنجاح لـ ${syncedCount} تقرير مع Firebase Firestore!`,
        4000
      );
    } catch (err: any) {
      console.error("Manual sync error:", err);
      alerts.showError("حدث خطأ أثناء المزامنة: " + (err.message || err), 4000);
    } finally {
      setSyncingNow(false);
    }
  };

  const handleForceUploadAllToFirebase = async () => {
    setIsForceUploading(true);
    alerts.clearAlerts();
    try {
      const result = await forceUploadAllToFirebase();
      alerts.showSuccess(
        `تم رفع كافة البيانات الحالية إلى الفايربيس بنجاح بالكامل! 🎉 (تم رفع ${result.totalUploaded} سجل عبر ${result.collectionsCount} قائمة، مع رفع الإعدادات والحسابات)`,
        7000
      );
    } catch (err: any) {
      alerts.showError(
        err.message ||
          "تعذر رفع البيانات إلى الفايربيس. يرجى التأكد من الاتصال بالإنترنت وتفعيل رمز المجمع."
      );
    } finally {
      setIsForceUploading(false);
      setShowForceUploadConfirm(false);
    }
  };

  const handleSafeSync = async () => {
    setIsSafeSyncing(true);
    alerts.clearAlerts();
    try {
      await pullFromCloud(false, true);
      alerts.showSuccess(
        "تمت استعادة البيانات الناقصة من السحابة بنجاح! سيتم إعادة تحميل الصفحة..."
      );
      setTimeout(() => {
        window.location.reload();
      }, 2000);
    } catch (err: any) {
      alerts.showError(err.message || "تعذر استعادة البيانات من السحابة.");
    } finally {
      setIsSafeSyncing(false);
      setShowSafeSyncConfirm(false);
    }
  };

  const handleEmergencyPull = async () => {
    setIsEmergencyPulling(true);
    alerts.clearAlerts();
    try {
      await pullFromCloud(true);
      alerts.showSuccess("تمت استعادة البيانات من السحابة بنجاح! سيتم إعادة تحميل الصفحة...");
      setTimeout(() => {
        window.location.reload();
      }, 2000);
    } catch (err: any) {
      alerts.showError(err.message || "تعذر استعادة البيانات من السحابة.");
    } finally {
      setIsEmergencyPulling(false);
      setShowEmergencyConfirm(false);
    }
  };

  const handleCheckTombstones = async () => {
    setIsCountingTombstones(true);
    setTombstoneCleanupResult(null);
    try {
      const res = await countTombstonesToCleanup(tombstoneDays);
      setTombstoneCountInfo(res);
      setShowCleanupTombstonesModal(true);
    } catch (err: any) {
      alerts.showError(err.message || "تعذر فحص سجلات الحذف المؤقت.");
    } finally {
      setIsCountingTombstones(false);
    }
  };

  const handleExecuteTombstoneCleanup = async () => {
    setIsCleaningTombstones(true);
    try {
      const res = await cleanupTombstones(tombstoneDays);
      setTombstoneCleanupResult(
        `تم تنظيف ${res.deletedCount} سجل حذف مؤقت (Tombstone) نهائياً من السحابة بنجاح.`
      );
      setTombstoneCountInfo(null);
    } catch (err: any) {
      alerts.showError(err.message || "حدث خطأ أثناء تنظيف السجلات من السحابة.");
    } finally {
      setIsCleaningTombstones(false);
      setShowCleanupTombstonesModal(false);
    }
  };

  return {
    isEmergencyPulling,
    showEmergencyConfirm,
    setShowEmergencyConfirm,
    isSafeSyncing,
    showSafeSyncConfirm,
    setShowSafeSyncConfirm,
    isForceUploading,
    showForceUploadConfirm,
    setShowForceUploadConfirm,
    tombstoneDays,
    setTombstoneDays,
    isCountingTombstones,
    tombstoneCountInfo,
    showCleanupTombstonesModal,
    setShowCleanupTombstonesModal,
    isCleaningTombstones,
    tombstoneCleanupResult,
    autoSyncEnabled,
    isOnline,
    syncingNow,
    handleToggleAutoSync,
    handleManualTriggerSync,
    handleForceUploadAllToFirebase,
    handleSafeSync,
    handleEmergencyPull,
    handleCheckTombstones,
    handleExecuteTombstoneCleanup,
  };
}
