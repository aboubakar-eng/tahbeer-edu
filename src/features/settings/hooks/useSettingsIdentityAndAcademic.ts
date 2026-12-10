/**
 * @module src/features/settings/hooks/useSettingsIdentityAndAcademic
 * خطاف مسؤول عن الهوية البصرية (اسم وشعار المجمع)، إعدادات التقويم والدورة الأكاديمية، وإعدادات صفحة الزوار.
 */

import React, { useState, useEffect, useRef, useMemo } from "react";
import { useLandingSettings, LandingSettings } from "../../../hooks/useLandingSettings";
import { validateAndProcessImageFile } from "../../../utils/imageSecurity";
import { saveAcademicSettings } from "../../../services/academicCalendarSync";
import { getComplexId } from "../../../utils/complexManager";
import { getSchoolWeeksFromDate, getCurrentAcademicWeek } from "../../../core/engines/calendar";
import { SettingsAlertCallbacks } from "../types";

export interface UseSettingsIdentityAndAcademicParams {
  setSiteLogo: (logo: string) => void;
  academicMonthStartDate?: string;
  setAcademicMonthStartDate?: (date: string | undefined) => void;
  activeTrackingMonth?: number;
  activeTrackingYear?: number;
  setActiveTrackingMonth?: (m: number) => void;
  setActiveTrackingYear?: (y: number) => void;
  alerts: SettingsAlertCallbacks;
}

export function useSettingsIdentityAndAcademic({
  setSiteLogo,
  academicMonthStartDate,
  setAcademicMonthStartDate,
  activeTrackingMonth,
  activeTrackingYear,
  setActiveTrackingMonth,
  setActiveTrackingYear,
  alerts,
}: UseSettingsIdentityAndAcademicParams) {
  const { settings: landingSettings, saveSettings: saveLandingSettings } = useLandingSettings();
  const [localLandingSettings, setLocalLandingSettings] = useState<LandingSettings>({});
  const [isLandingSettingsOpen, setIsLandingSettingsOpen] = useState(false);

  const [localAcademicStartDate, setLocalAcademicStartDate] = useState<string>(() => {
    return academicMonthStartDate || localStorage.getItem("sms_academic_month_start_date") || "";
  });
  const [localTrackingMonth, setLocalTrackingMonth] = useState<number>(() => {
    return (
      activeTrackingMonth ??
      (localStorage.getItem("sms_active_tracking_month")
        ? Number(localStorage.getItem("sms_active_tracking_month"))
        : 0)
    );
  });
  const [localTrackingYear, setLocalTrackingYear] = useState<number>(() => {
    return (
      activeTrackingYear ??
      (localStorage.getItem("sms_active_tracking_year")
        ? Number(localStorage.getItem("sms_active_tracking_year"))
        : 1447)
    );
  });
  const [isSavingAcademic, setIsSavingAcademic] = useState(false);

  const logoFileInputRef = useRef<HTMLInputElement>(null);
  const [isUploadingLogo, setIsUploadingLogo] = useState(false);

  useEffect(() => {
    if (academicMonthStartDate !== undefined && academicMonthStartDate !== "") {
      setLocalAcademicStartDate(academicMonthStartDate);
    }
  }, [academicMonthStartDate]);

  useEffect(() => {
    if (activeTrackingMonth !== undefined) {
      setLocalTrackingMonth(activeTrackingMonth);
    }
  }, [activeTrackingMonth]);

  useEffect(() => {
    if (activeTrackingYear !== undefined) {
      setLocalTrackingYear(activeTrackingYear);
    }
  }, [activeTrackingYear]);

  useEffect(() => {
    const handleAcademicUpdate = (e: any) => {
      const s = e.detail;
      if (s) {
        if (s.academicMonthStartDate) {
          setLocalAcademicStartDate(s.academicMonthStartDate);
        }
        if (s.activeTrackingMonth !== undefined && s.activeTrackingMonth !== null) {
          setLocalTrackingMonth(Number(s.activeTrackingMonth));
        }
        if (s.activeTrackingYear !== undefined && s.activeTrackingYear !== null) {
          setLocalTrackingYear(Number(s.activeTrackingYear));
        }
      }
    };
    window.addEventListener("sms-academic-settings-updated", handleAcademicUpdate);
    return () => window.removeEventListener("sms-academic-settings-updated", handleAcademicUpdate);
  }, []);

  useEffect(() => {
    if (landingSettings) {
      setLocalLandingSettings(landingSettings);
    }
  }, [landingSettings]);

  const previewWeeks = useMemo(() => {
    if (!localAcademicStartDate || !localAcademicStartDate.trim()) return [];
    try {
      return getSchoolWeeksFromDate(localAcademicStartDate.trim());
    } catch {
      return [];
    }
  }, [localAcademicStartDate]);

  const currentActiveWeekPreview = useMemo(() => {
    if (!localAcademicStartDate || !localAcademicStartDate.trim()) return 1;
    try {
      return getCurrentAcademicWeek(
        localTrackingYear,
        localTrackingMonth,
        localAcademicStartDate.trim()
      );
    } catch {
      return 1;
    }
  }, [localAcademicStartDate, localTrackingYear, localTrackingMonth]);

  const handleSaveAcademicSettings = async () => {
    setIsSavingAcademic(true);
    alerts.clearAlerts();
    try {
      const activeComplexId = getComplexId();
      const cleanStartDate =
        localAcademicStartDate && localAcademicStartDate.trim()
          ? localAcademicStartDate.trim()
          : null;
      const cleanMonth =
        localTrackingMonth !== undefined && localTrackingMonth !== null
          ? Number(localTrackingMonth)
          : 0;
      const cleanYear =
        localTrackingYear !== undefined && localTrackingYear !== null
          ? Number(localTrackingYear)
          : 1447;

      const payload = {
        complexId: activeComplexId || undefined,
        academicMonthStartDate: cleanStartDate,
        activeTrackingMonth: cleanMonth,
        activeTrackingYear: cleanYear,
      };

      await saveAcademicSettings(payload);

      setLocalAcademicStartDate(cleanStartDate || "");
      setLocalTrackingMonth(cleanMonth);
      setLocalTrackingYear(cleanYear);

      if (setAcademicMonthStartDate) {
        setAcademicMonthStartDate(cleanStartDate || undefined);
      }
      if (setActiveTrackingMonth) {
        setActiveTrackingMonth(cleanMonth);
      }
      if (setActiveTrackingYear) {
        setActiveTrackingYear(cleanYear);
      }

      alerts.showSuccess(
        "تم حفظ وتثبيت تاريخ بداية الدورة والشهر الأكاديمي والسنة بنجاح في السيرفر!",
        4000
      );
    } catch (err: any) {
      console.error("Error saving academic settings:", err);
      alerts.showError(err.message || "فشل حفظ تاريخ الدورة والإعدادات الأكاديمية.", 4000);
    } finally {
      setIsSavingAcademic(false);
    }
  };

  const handleSaveLandingSettings = async () => {
    const success = await saveLandingSettings(localLandingSettings);
    if (success) {
      alerts.showSuccess("تم حفظ إعدادات صفحة البداية بنجاح", 3000);
    } else {
      alerts.showError("فشل حفظ إعدادات صفحة البداية", 3000);
    }
  };

  const handleLogoFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploadingLogo(true);
    try {
      const cleanDataUrl = await validateAndProcessImageFile(file);
      setSiteLogo(cleanDataUrl);
      localStorage.setItem("sms_site_logo", cleanDataUrl);
      alerts.showSuccess("تم اختيار الشعار وفحصه أمنياً ورفعه بنجاح!");
    } catch (err: any) {
      alerts.showError(err.message || "فشل رفع صورة الشعار.");
    } finally {
      setIsUploadingLogo(false);
      if (e.target) e.target.value = "";
    }
  };

  const handleDropLogoFile = async (file: File) => {
    setIsUploadingLogo(true);
    try {
      const cleanDataUrl = await validateAndProcessImageFile(file);
      setSiteLogo(cleanDataUrl);
      localStorage.setItem("sms_site_logo", cleanDataUrl);
      alerts.showSuccess("تم إفلات الشعار وفحصه أمنياً ورفعه بنجاح!");
    } catch (err: any) {
      alerts.showError(err.message || "فشل رفع صورة الشعار.");
    } finally {
      setIsUploadingLogo(false);
    }
  };

  const handleRemoveLogo = () => {
    setSiteLogo("");
    localStorage.setItem("sms_site_logo", "");
    alerts.showSuccess("تم حذف الشعار الحالي بنجاح.");
  };

  return {
    localLandingSettings,
    setLocalLandingSettings,
    isLandingSettingsOpen,
    setIsLandingSettingsOpen,
    handleSaveLandingSettings,
    localAcademicStartDate,
    setLocalAcademicStartDate,
    localTrackingMonth,
    setLocalTrackingMonth,
    localTrackingYear,
    setLocalTrackingYear,
    isSavingAcademic,
    handleSaveAcademicSettings,
    previewWeeks,
    currentActiveWeekPreview,
    logoFileInputRef,
    isUploadingLogo,
    handleLogoFileUpload,
    handleDropLogoFile,
    handleRemoveLogo,
  };
}
