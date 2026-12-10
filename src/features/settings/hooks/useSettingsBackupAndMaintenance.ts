/**
 * @module src/features/settings/hooks/useSettingsBackupAndMaintenance
 * خطاف مسؤول عن النسخ الاحتياطي، الاستعادة، التصدير (JSON/HTML/CSV)، تصفير سجلات التسميع، والمسح الشامل للبيانات.
 */

import React, { useState, useEffect, useRef } from "react";
import { apiFetch } from "../../../utils/api";
import { pushSettings } from "../../../services/cloudSync";
import { getStoredPeriods } from "../../../components/PeriodSelect";
import { useCircles } from "../../../hooks/useCircles";
import { useStudents } from "../../../hooks/useStudents";
import { Student } from "../../../types";
import { DataPayload, DataSnapshot, SettingsAlertCallbacks } from "../types";
import {
  safeSetLocalStorage,
  readLocalCollection,
  clearPendingSyncForCollections,
  extractOrSynthesizeArchivesFromPayload,
  getActiveDatabaseStats,
  gatherClientLocalStorageSettings,
} from "../utils/backupStorageUtils";

export function useSettingsBackupAndMaintenance(
  students: Student[],
  alerts: SettingsAlertCallbacks
) {
  const { circles } = useCircles();
  const { resetTrackingDataForCircles } = useStudents();

  const [snapshots, setSnapshots] = useState<DataSnapshot[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const [importedData, setImportedData] = useState<DataPayload | null>(null);
  const [importedFilename, setImportedFilename] = useState<string>("");
  const [pastedJson, setPastedJson] = useState("");
  const [isPasting, setIsPasting] = useState(false);
  const [customBackupName, setCustomBackupName] = useState("");
  const [isCreatingManual, setIsCreatingManual] = useState(false);
  const [editingSnapshotId, setEditingSnapshotId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState("");
  const [snapshotPeriodFilter, setSnapshotPeriodFilter] = useState<string>("all");
  const [showConfirmModal, setShowConfirmModal] = useState<boolean>(false);
  const [confirmAction, setConfirmAction] = useState<{
    type: "restore" | "delete" | "restore_snapshot";
    id?: string;
    name?: string;
  } | null>(null);
  const [isApplying, setIsApplying] = useState(false);
  const [restoreConfirmText, setRestoreConfirmText] = useState("");
  const [showExportPeriodModal, setShowExportPeriodModal] = useState(false);
  const [selectedExportPeriods, setSelectedExportPeriods] = useState<string[]>(["all"]);
  const [selectedRestorePeriods, setSelectedRestorePeriods] = useState<string[]>(["all"]);
  const [restoreArchivesOnly, setRestoreArchivesOnly] = useState<boolean>(false);

  const [showResetPointsModal, setShowResetPointsModal] = useState(false);
  const [pointsResetScope, setPointsResetScope] = useState<"all" | "selected_circles" | "selected_students">("all");
  const [selectedCircleIdsForReset, setSelectedCircleIdsForReset] = useState<string[]>([]);
  const [selectedStudentIdsForReset, setSelectedStudentIdsForReset] = useState<string[]>([]);
  const [studentResetCircleFilter, setStudentResetCircleFilter] = useState<string>("all");
  const [studentResetSearchQuery, setStudentResetSearchQuery] = useState<string>("");
  const [clearBehaviorNotesToo, setClearBehaviorNotesToo] = useState(false);
  const [isResettingPoints, setIsResettingPoints] = useState(false);
  const [pointsResetConfirmText, setPointsResetConfirmText] = useState("");

  const [showWipeSiteModal, setShowWipeSiteModal] = useState(false);
  const [wipeScope, setWipeScope] = useState<"all" | "selected_periods">("all");
  const [selectedWipePeriods, setSelectedWipePeriods] = useState<string[]>([]);
  const [saveAutoBackupBeforeWipe, setSaveAutoBackupBeforeWipe] = useState(true);
  const [isWipingSite, setIsWipingSite] = useState(false);
  const [wipeConfirmText, setWipeConfirmText] = useState("");

  const fileInputRef = useRef<HTMLInputElement>(null);

  const showSuccess = (msg: string) => alerts.showSuccess(msg, 5000);
  const showError = (msg: string) => alerts.showError(msg, 5000);
  const setSuccessMessage = (msg: string | null) => {
    if (msg) alerts.showSuccess(msg, 5000);
    else alerts.clearAlerts();
  };
  const setErrorMessage = (msg: string | null) => {
    if (msg) alerts.showError(msg, 5000);
    else alerts.clearAlerts();
  };

  // Load snapshots from Central Server Disk + fallback local storage on mount
  const fetchSnapshotsList = async () => {
    try {
      const token = localStorage.getItem('sms_auth_token');
      const res = await apiFetch('/api/admin/system/snapshots', {
        headers: { ...(token ? { 'Authorization': `Bearer ${token}` } : {}) }
      });
      if (res.ok) {
        const serverSnaps = await res.json();
        if (Array.isArray(serverSnaps)) {
          const mapped: DataSnapshot[] = serverSnaps.map((s: any) => ({
            id: s.id,
            name: s.name || s.id,
            timestamp: s.timestamp,
            exportedPeriods: s.exportedPeriods || 'all',
            counts: s.counts || { students: 0, teachers: 0, circles: 0, archives: 0 },
            isServerSnapshot: true
          }));
          setSnapshots(mapped);
          // Clear old truncated 10-item localStorage snapshots if server snapshots are active
          try { localStorage.removeItem('sms_data_snapshots'); } catch (e) {}
          return;
        }
      }
    } catch (e) {
      console.warn('[Snapshots] Could not load server snapshots, falling back to localStorage:', e);
    }

    const saved = localStorage.getItem('sms_data_snapshots');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          // Filter out broken 10-item truncated preview snapshots from legacy bug
          const valid = parsed.filter((s: any) => {
            const isLegacyTruncated =
              s?.data?.students?.length === 10 &&
              s?.data?.teachers?.length === 10 &&
              s?.data?.circles?.length === 10 &&
              !s?.counts;
            return !isLegacyTruncated;
          });
          setSnapshots(valid);
        }
      } catch (e) {
        console.error('Failed to parse snapshots from localStorage', e);
      }
    }
  };

  useEffect(() => {
    fetchSnapshotsList();
  }, []);


  const saveSnapshots = (updated: DataSnapshot[]) => {
    setSnapshots(updated);
    const localOnly = updated.filter(s => !s.isServerSnapshot).slice(0, 1);
    if (localOnly.length > 0) {
      safeSetLocalStorage('sms_data_snapshots', JSON.stringify(localOnly));
    }
  };

  const activeStats = getActiveDatabaseStats(students, circles);

  // Helper to fetch all master data for exports/snapshots
  const gatherAllStorage = async () => {
    const token = localStorage.getItem('sms_auth_token');
    const headers = { ...(token ? { 'Authorization': `Bearer ${token}` } : {}) };

    // 1. Try central server backup endpoint first (includes all collections + userAccounts + settings)
    try {
      const res = await apiFetch('/api/admin/system/backup', { headers });
      if (res.ok) {
        const backupJson = await res.json();
        if (backupJson && backupJson.data) {
          const serverArchives = Array.isArray(backupJson.data.archives) ? backupJson.data.archives : [];
          const localArchives = readLocalCollection('archives', 'sms_archives_data');
          const archiveMap = new Map<string, any>();
          localArchives.forEach((a: any) => {
            if (a && a.id) archiveMap.set(String(a.id), a);
          });
          serverArchives.forEach((a: any) => {
            if (a && a.id) archiveMap.set(String(a.id), a);
          });
          const fullData = {
            ...backupJson.data,
            archives: Array.from(archiveMap.values()),
            clientSettings: gatherClientLocalStorageSettings()
          };
          return fullData;
        }
      }
    } catch (e) {
      console.warn('[gatherAllStorage] Central backup endpoint unavailable, falling back to collection endpoints:', e);
    }

    // 2. Fallback to individual collection endpoints + localStorage
    const payload: any = {
      clientSettings: gatherClientLocalStorageSettings()
    };

    const collections = [
      'students',
      'teachers',
      'circles',
      'attendance',
      'teacher_attendance',
      'archives',
      'expenses',
      'challenges',
      'programs',
      'program_participants',
      'program_records',
      'program_criteria',
      'permissions',
      'academic_settings',
      'penalties_settings',
      'landing_settings',
      'complex_info',
      'circle_tracking_settings'
    ];

    for (const col of collections) {
      try {
        const res = await apiFetch(`/api/data/${col}`, { headers });
        if (res.ok) {
          payload[col] = await res.json() || [];
        } else {
          payload[col] = readLocalCollection(col, `sms_${col}_data`);
        }
      } catch (e) {
        payload[col] = readLocalCollection(col, `sms_${col}_data`);
      }
    }

    try {
      const res = await apiFetch('/api/admin/parent-reports/all', { headers });
      if (res.ok) {
        payload.parentLinks = await res.json();
        payload.parent_reports = payload.parentLinks;
      }
    } catch (e) {}

    // Always merge any locally cached archives so no archive is ever missed in JSON export
    const localArchivesFallback = readLocalCollection('archives', 'sms_archives_data');
    if (localArchivesFallback.length > 0) {
      const archiveMap = new Map<string, any>();
      localArchivesFallback.forEach((a: any) => {
        if (a && a.id) archiveMap.set(String(a.id), a);
      });
      (Array.isArray(payload.archives) ? payload.archives : []).forEach((a: any) => {
        if (a && a.id) archiveMap.set(String(a.id), a);
      });
      payload.archives = Array.from(archiveMap.values());
    }

    return payload;
  };

  const handleExportHTML = async () => {
    try {
      const payload: any = await gatherAllStorage();

      payload.students = payload.students || [];
      payload.teachers = payload.teachers || [];
      payload.circles = payload.circles || [];
      payload.studentAttendance = payload.attendance || [];
      payload.teacherAttendance = payload.teacher_attendance || [];
      payload.archives = payload.archives || [];
      payload.exportId = new Date().getTime().toString();

      const htmlContent = document.documentElement.outerHTML;
      const parser = new DOMParser();
      const doc = parser.parseFromString(htmlContent, 'text/html');

      const rootDiv = doc.getElementById('root');
      if (rootDiv) {
        rootDiv.innerHTML = '';
      }

      let dataScript = doc.getElementById('injected-app-data') as HTMLScriptElement;
      if (!dataScript) {
        dataScript = doc.createElement('script');
        dataScript.id = 'injected-app-data';
        dataScript.type = 'application/json';
        doc.head.appendChild(dataScript);
      }
      dataScript.textContent = JSON.stringify(payload);

      const finalHtmlString = `<!DOCTYPE html>\n<html lang="ar" dir="rtl">\n${doc.documentElement.innerHTML}\n</html>`;
      const file = new File([finalHtmlString], "index_updated.html", { type: "text/html" });

      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          files: [file],
          title: 'تطبيق الإدارة المدمج بالبيانات',
          text: 'تم تصدير نسخة التحديث للتطبيق مع كافة البيانات.'
        });
        showSuccess('تم تجهيز الملف وفتح نافذة المشاركة بنجاح!');
      } else {
        const blob = new Blob([finalHtmlString], { type: 'text/html' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = "index_updated.html";
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        showSuccess('تم تحميل الملف (جهازك لا يدعم المشاركة المباشرة).');
      }
    } catch (e) {
      showError('فشل تصدير التطبيق كملف HTML. ' + (e as any).message);
    }
  };

  // Helper: Filter a full backup payload down to specific period(s) accurately
  const filterPayloadByPeriods = (rawPayload: any, targetPeriods: string[]) => {
    const payload = JSON.parse(JSON.stringify(rawPayload));
    const periodSet = new Set(targetPeriods.map(p => p.trim()).filter(Boolean));

    const allCircles: any[] = Array.isArray(payload.circles) ? payload.circles : [];
    const circlePeriodMap = new Map<string, string>();
    allCircles.forEach(c => {
      if (c && c.id && c.period) circlePeriodMap.set(c.id, c.period);
    });

    // 1. Filter circles in selected period(s)
    payload.circles = allCircles.filter(c => c && periodSet.has(c.period));
    const circleIdsInPeriod = new Set<string>(payload.circles.map((c: any) => String(c.id)));

    // 2. Filter students in selected period(s) (by student.period OR student.circleId)
    if (Array.isArray(payload.students)) {
      payload.students = payload.students
        .filter((s: any) => {
          if (!s) return false;
          const sPeriod = s.period || circlePeriodMap.get(s.circleId);
          return (sPeriod && periodSet.has(sPeriod)) || circleIdsInPeriod.has(s.circleId);
        })
        .map((s: any) => ({
          ...s,
          period: s.period || circlePeriodMap.get(s.circleId) || targetPeriods[0]
        }));
    }

    // 3. Filter teachers in selected period(s) (by teacher.period OR assigned to a circle in selected period(s))
    const assignedTeacherIds = new Set<string>();
    payload.circles.forEach((c: any) => {
      if (c.teacherId) assignedTeacherIds.add(c.teacherId);
      if (Array.isArray(c.teacherIds)) c.teacherIds.forEach((tid: string) => assignedTeacherIds.add(tid));
    });

    if (Array.isArray(payload.teachers)) {
      payload.teachers = payload.teachers.filter((t: any) => {
        if (!t) return false;
        return periodSet.has(t.period) || assignedTeacherIds.has(t.id);
      });
    }

    const studentIds = new Set((payload.students || []).map((s: any) => s.id));
    const teacherIds = new Set((payload.teachers || []).map((t: any) => t.id));

    // 4. Filter teacher login accounts (userAccounts)
    if (payload.userAccounts && typeof payload.userAccounts === 'object') {
      const filteredAccounts: Record<string, any> = {};
      Object.entries(payload.userAccounts).forEach(([uname, acc]: [string, any]) => {
        if (acc && teacherIds.has(acc.teacherId)) {
          filteredAccounts[uname] = acc;
        }
      });
      payload.userAccounts = filteredAccounts;
    }

    // 5. Filter attendance & teacher_attendance
    if (Array.isArray(payload.attendance)) {
      payload.attendance = payload.attendance.filter((a: any) => studentIds.has(a.studentId));
    }
    if (Array.isArray(payload.studentAttendance)) {
      payload.studentAttendance = payload.studentAttendance.filter((a: any) => studentIds.has(a.studentId));
    }
    if (Array.isArray(payload.teacher_attendance)) {
      payload.teacher_attendance = payload.teacher_attendance.filter((a: any) => teacherIds.has(a.teacherId));
    }
    if (Array.isArray(payload.teacherAttendance)) {
      payload.teacherAttendance = payload.teacherAttendance.filter((a: any) => teacherIds.has(a.teacherId));
    }

    // 6. Filter archives (preserve archives if students inside archive had no explicit period mismatch)
    if (Array.isArray(payload.archives)) {
      payload.archives = payload.archives
        .map((archive: any) => {
          const rawSnap = Array.isArray(archive.studentsSnapshot) ? archive.studentsSnapshot : [];
          const filteredSnap = rawSnap.filter((s: any) => {
            const sp = s.period || circlePeriodMap.get(s.circleId);
            return (sp && periodSet.has(sp)) || studentIds.has(s.id) || !sp;
          });
          const studentsSnapshot = filteredSnap.length > 0 ? filteredSnap : rawSnap;
          const archiveStudentIds = new Set(studentsSnapshot.map((s: any) => s.id));
          const attendanceSnapshot = (archive.attendanceSnapshot || []).filter((a: any) =>
            archiveStudentIds.has(a.studentId)
          );
          return {
            ...archive,
            studentsSnapshot,
            attendanceSnapshot,
            exportedPeriods: targetPeriods
          };
        })
        .filter((a: any) => a && a.id);
    }

    // 7. Filter expenses & challenges
    if (Array.isArray(payload.expenses)) {
      payload.expenses = payload.expenses.filter((e: any) => periodSet.has(e.period));
    }
    if (Array.isArray(payload.challenges)) {
      payload.challenges = payload.challenges.filter((c: any) => periodSet.has(c.period));
    }

    // 8. Filter circle_tracking_settings for selected circles
    if (payload.circle_tracking_settings && typeof payload.circle_tracking_settings === 'object') {
      const filteredGeneral: Record<string, any> = {};
      const filteredTracks: Record<string, any> = {};
      for (const cid of circleIdsInPeriod) {
        if (payload.circle_tracking_settings.circleGeneralSettings?.[cid]) {
          filteredGeneral[cid] = payload.circle_tracking_settings.circleGeneralSettings[cid];
        }
        if (payload.circle_tracking_settings.circleTracks?.[cid]) {
          filteredTracks[cid] = payload.circle_tracking_settings.circleTracks[cid];
        }
      }
      payload.circle_tracking_settings = {
        ...payload.circle_tracking_settings,
        circleGeneralSettings: filteredGeneral,
        circleTracks: filteredTracks
      };
    }

    return payload;
  };

  // Download logic for active database (supports 'all' or multiple specific periods)
  const executeExportActive = async (periodsInput: string[] | string) => {
    try {
      const normalizedPeriods = Array.isArray(periodsInput)
        ? periodsInput.filter(p => p && p !== 'all')
        : periodsInput === 'all'
          ? []
          : [periodsInput];
      const isAllPeriods = normalizedPeriods.length === 0 || (Array.isArray(periodsInput) && periodsInput.includes('all'));

      const fullData = await gatherAllStorage();
      const finalPayload = isAllPeriods
        ? fullData
        : filterPayloadByPeriods(fullData, normalizedPeriods);

      finalPayload.studentAttendance = finalPayload.attendance || [];
      finalPayload.teacherAttendance = finalPayload.teacher_attendance || [];

      const exportedPeriodsValue = isAllPeriods ? 'all' : normalizedPeriods;
      const exportedPeriodLabel = isAllPeriods ? 'all' : normalizedPeriods.join('، ');

      const wrapPayload = {
        version: "2.1",
        timestamp: new Date().toISOString(),
        exportedPeriod: exportedPeriodLabel,
        exportedPeriods: exportedPeriodsValue,
        source: "central_server",
        counts: {
          students: (finalPayload.students || []).length,
          teachers: (finalPayload.teachers || []).length,
          circles: (finalPayload.circles || []).length,
          archives: (finalPayload.archives || []).length,
          userAccounts: finalPayload.userAccounts ? Object.keys(finalPayload.userAccounts).length : 0
        },
        data: finalPayload
      };

      const blob = new Blob([JSON.stringify(wrapPayload, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      const dateFormatted = new Date().toISOString().split('T')[0];
      const periodSlug = isAllPeriods ? 'full' : normalizedPeriods.join('_');
      a.href = url;
      a.download = `sms_backup_${periodSlug}_${dateFormatted}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      const totalStudents = finalPayload?.students?.length || 0;
      const totalCircles = finalPayload?.circles?.length || 0;
      const totalTeachers = finalPayload?.teachers?.length || 0;
      const totalArchives = finalPayload?.archives?.length || 0;
      const scopeMsg = isAllPeriods ? 'كاملة لجميع الفترات' : `لفترة (${exportedPeriodLabel})`;
      showSuccess(
        `تم تصدير نسخة احتياطية ${scopeMsg} بنجاح (${totalStudents} طالب، ${totalCircles} حلقة، ${totalTeachers} معلم، ${totalArchives} أرشيف)!`
      );
    } catch (e: any) {
      showError('فشل تصدير البيانات: ' + (e?.message || 'حدث خطأ أثناء التجميع.'));
    }
  };

  const handleExportStudentsCSV = () => {
    const header = "اسم الطالب,الرقم المسلسل\n";
    const rows = students.map(s => `"${s.fullName}","${s.id}"`).join('\n');
    const csvContent = header + rows;

    const blob = new Blob([new Uint8Array([0xEF, 0xBB, 0xBF]), csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `students_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    showSuccess('تم تحميل قائمة الطلاب بنجاح!');
  };

  // Backup current active database to central server snapshots list (100% full data, never truncated)
  const createAutoSnapshot = async (nameOverride?: string, customData?: any): Promise<string> => {
    try {
      const snapName = nameOverride || `نسخة تلقائية قبل التعديل - ${new Date().toLocaleString('ar-SA')}`;
      const token = localStorage.getItem('sms_auth_token');

      // 1. Save full snapshot on server disk
      try {
        let res = await apiFetch('/api/admin/system/snapshots', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...(token ? { 'Authorization': `Bearer ${token}` } : {})
          },
          body: JSON.stringify({
            name: snapName,
            customData: customData || undefined
          })
        });
        if (!res.ok && customData) {
          res = await apiFetch('/api/admin/system/snapshots', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              ...(token ? { 'Authorization': `Bearer ${token}` } : {})
            },
            body: JSON.stringify({ name: snapName })
          });
        }
        if (res.ok) {
          const json = await res.json();
          await fetchSnapshotsList();
          return json.snapshot?.id || 'SNAP-SERVER';
        }
      } catch (srvErr) {
        console.warn('[Snapshot] Server snapshot save failed, falling back to local:', srvErr);
      }

      // 2. Fallback if server snapshot endpoint unreachable
      const payload: any = customData || await gatherAllStorage();
      payload.students = payload.students || [];
      payload.teachers = payload.teachers || [];
      payload.circles = payload.circles || [];
      payload.studentAttendance = payload.attendance || [];
      payload.teacherAttendance = payload.teacher_attendance || [];
      payload.archives = payload.archives || [];
      delete payload['sms_data_snapshots'];

      const timestamp = Date.now().toString(36).toUpperCase();
      const randomStr = typeof crypto !== "undefined" && crypto.randomUUID ? crypto.randomUUID().split("-")[0].toUpperCase() : Math.random().toString(36).substring(2, 10).toUpperCase();
      const newId = `SNAP-${timestamp}-${randomStr}`;
      const newSnapshot: DataSnapshot = {
        id: newId,
        name: snapName,
        timestamp: new Date().toISOString(),
        counts: {
          students: payload.students.length,
          teachers: payload.teachers.length,
          circles: payload.circles.length,
          archives: payload.archives.length
        },
        data: payload
      };

      const updated = [newSnapshot, ...snapshots];
      saveSnapshots(updated);
      return newId;
    } catch (e) {
      console.error('Failed to create snapshot', e);
      return '';
    }
  };

  // Parse and validate imported payload + detect periods
  const handleVerifyPayload = (rawText: string, sourceName: string) => {
    try {
      const parsed = JSON.parse(rawText);
      let payload: DataPayload;

      if (parsed.version && parsed.data) {
        payload = parsed.data;
      } else {
        payload = parsed;
      }

      // Support legacy localStorage dump keys
      if (!payload.students && Array.isArray(payload.sms_students_data)) {
        payload.students = payload.sms_students_data;
      }
      if (!payload.teachers && Array.isArray(payload.sms_teachers_data)) {
        payload.teachers = payload.sms_teachers_data;
      }
      if (!payload.circles && Array.isArray(payload.sms_circles_data)) {
        payload.circles = payload.sms_circles_data;
      }
      if (!payload.attendance && Array.isArray(payload.studentAttendance)) {
        payload.attendance = payload.studentAttendance;
      }
      if (!payload.archives && Array.isArray((payload as any).sms_archives_data)) {
        payload.archives = (payload as any).sms_archives_data;
      }

      // Extract or synthesize archives if the backup has month data
      const resolvedArchives = extractOrSynthesizeArchivesFromPayload(payload, parsed.timestamp);
      if (resolvedArchives.length > 0) {
        payload.archives = resolvedArchives;
      }

      if (
        Array.isArray(payload.students) ||
        Array.isArray(payload.teachers) ||
        Array.isArray(payload.circles) ||
        Array.isArray(payload.archives)
      ) {
        let warning = null;
        if (parsed.timestamp) {
          const fileDate = new Date(parsed.timestamp).getTime();
          const now = new Date().getTime();
          if (now - fileDate > 5 * 24 * 60 * 60 * 1000) {
            const formattedDate = new Date(parsed.timestamp).toLocaleDateString('ar-SA');
            warning = `تنبيه: ملف البيانات المرفوع قديم نسبياً (تاريخه: ${formattedDate}). هل أنت متأكد من رغبتك في استعادة هذه البيانات؟`;
          }
        }

        // Discover all distinct periods present inside the file
        const discoveredPeriods = new Set<string>();
        (payload.circles || []).forEach((c: any) => {
          if (c?.period && typeof c.period === 'string') discoveredPeriods.add(c.period.trim());
        });
        (payload.students || []).forEach((s: any) => {
          if (s?.period && typeof s.period === 'string') discoveredPeriods.add(s.period.trim());
        });

        // Determine explicit exportedPeriods from header
        const rawExportedPeriods = parsed.exportedPeriods ?? (payload as any).exportedPeriods ?? parsed.exportedPeriod ?? (payload as any).exportedPeriod;
        let explicitPeriods: string[] = [];
        if (Array.isArray(rawExportedPeriods)) {
          explicitPeriods = rawExportedPeriods.map(p => String(p).trim()).filter(p => p && p !== 'all' && p !== 'multiple');
        } else if (typeof rawExportedPeriods === 'string') {
          const trimmed = rawExportedPeriods.trim();
          if (trimmed && trimmed !== 'all' && trimmed !== 'multiple') {
            explicitPeriods = trimmed.split(/[,،]/).map(p => p.trim()).filter(Boolean);
          }
        }

        explicitPeriods.forEach(p => discoveredPeriods.add(p));
        const availablePeriodsList = Array.from(discoveredPeriods);

        // If the file was exported for specific period(s), pre-select ONLY those period(s) for non-destructive restore!
        // Also if the file only contains 1 period (e.g. only 'مغرب' circles/students) while the site has multiple periods, pre-select that period!
        const sitePeriods = getStoredPeriods();
        let defaultRestorePeriods: string[] = ['all'];
        if (explicitPeriods.length > 0) {
          defaultRestorePeriods = explicitPeriods;
        } else if (availablePeriodsList.length > 0 && availablePeriodsList.length < sitePeriods.length) {
          defaultRestorePeriods = availablePeriodsList;
        }

        setSelectedRestorePeriods(defaultRestorePeriods);
        setRestoreArchivesOnly(false);
        setImportedData({
          ...payload,
          exportedPeriod: explicitPeriods.length > 0 ? explicitPeriods.join('، ') : 'all',
          exportedPeriods: explicitPeriods.length > 0 ? explicitPeriods : 'all',
          availablePeriods: availablePeriodsList
        });
        setImportedFilename(sourceName);
        if (warning) {
          setErrorMessage(warning);
        } else {
          setErrorMessage(null);
        }
      } else {
        showError('صيغة ملف النسخ الاحتياطي غير متوافقة أو مفقودة للأقسام الأساسية (الطلاب أو المعلمين أو الحلقات).');
      }
    } catch (e) {
      showError('خطأ في قراءة وتحليل البيانات. يرجى التأكد من أن الملف بصيغة JSON صحيحة.');
    }
  };

  // DRAG & DROP
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files[0];
    if (file && (file.type === 'application/json' || file.name.endsWith('.json'))) {
      const reader = new FileReader();
      reader.onload = (event) => {
        if (event.target?.result as string) {
          handleVerifyPayload(event.target.result as string, file.name);
        }
      };
      reader.readAsText(file);
    } else {
      showError('يرجى سحب وإسقاط ملفات من نوع JSON فقط.');
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        if (event.target?.result as string) {
          handleVerifyPayload(event.target.result as string, file.name);
        }
      };
      reader.readAsText(file);
    }
  };

  // Submit Pasted JSON
  const handlePasteSubmit = () => {
    if (!pastedJson.trim()) {
      showError('يرجى لصق كود البيانات أولاً.');
      return;
    }
    handleVerifyPayload(pastedJson, 'نص ملصق');
  };

  // Confirmation actions
  const confirmRestoreImported = () => {
    setConfirmAction({ type: 'restore' });
    setRestoreConfirmText('');
    setShowConfirmModal(true);
  };

  const confirmRestoreSnapshot = (snap: DataSnapshot) => {
    setRestoreArchivesOnly(false);
    setConfirmAction({ type: 'restore_snapshot', id: snap.id, name: snap.name });
    setRestoreConfirmText('');
    setShowConfirmModal(true);
  };

  const confirmDeleteSnapshot = (snap: DataSnapshot) => {
    setConfirmAction({ type: 'delete', id: snap.id, name: snap.name });
    setShowConfirmModal(true);
  };

  const validateReferentialIntegrity = (payload?: DataPayload) => {
    if (!payload) return null;
    const studentsList = payload.students || [];
    const circlesList = payload.circles || [];
    const teachersList = payload.teachers || [];

    const teacherIds = new Set(teachersList.map((t: any) => t.id));
    for (let i = 0; i < circlesList.length; i++) {
      if (circlesList[i].teacherId && !teacherIds.has(circlesList[i].teacherId)) {
        circlesList[i].teacherId = '';
      }
    }

    const circleIds = new Set(circlesList.map((c: any) => c.id));
    for (let i = 0; i < studentsList.length; i++) {
      if (studentsList[i].circleId && !circleIds.has(studentsList[i].circleId)) {
        studentsList[i].circleId = '';
      }
    }

    return null;
  };

  // Helper to hydrate localStorage caches from final restored/merged collections
  const hydrateLocalCachesFromMergedData = (merged: Record<string, any>, isFullRestore: boolean, clientSettings?: Record<string, any>) => {
    clearPendingSyncForCollections();
    const saveColCache = (col: string, legacyKey: string, items: any[]) => {
      const jsonStr = JSON.stringify(items);
      safeSetLocalStorage(`sms_cache_col_${col}`, jsonStr);
      safeSetLocalStorage(`sms_cache_data_${col}`, jsonStr);
      safeSetLocalStorage(legacyKey, jsonStr);
    };

    if (Array.isArray(merged.students)) {
      saveColCache('students', 'sms_students_data', merged.students);
    }
    if (Array.isArray(merged.teachers)) {
      saveColCache('teachers', 'sms_teachers_data', merged.teachers);
    }
    if (Array.isArray(merged.circles)) {
      saveColCache('circles', 'sms_circles_data', merged.circles);
    }
    const att = merged.attendance || merged.studentAttendance;
    if (Array.isArray(att)) {
      saveColCache('attendance', 'sms_attendance_data', att);
    }
    const tatt = merged.teacher_attendance || merged.teacherAttendance;
    if (Array.isArray(tatt)) {
      saveColCache('teacher_attendance', 'sms_teacher_attendance_data', tatt);
    }
    if (Array.isArray(merged.archives)) {
      saveColCache('archives', 'sms_archives_data', merged.archives);
    }
    if (Array.isArray(merged.expenses)) {
      saveColCache('expenses', 'sms_expenses_data', merged.expenses);
    }
    if (Array.isArray(merged.challenges)) {
      saveColCache('challenges', 'sms_challenges_data', merged.challenges);
    }

    // Restore client-side localStorage settings if full restore
    if (isFullRestore && clientSettings && typeof clientSettings === 'object') {
      Object.entries(clientSettings).forEach(([k, v]) => {
        if (k.startsWith('sms_') && k !== 'sms_auth_token') {
          safeSetLocalStorage(k, typeof v === 'object' ? JSON.stringify(v) : String(v));
        }
      });
    }
  };

  // Client-side fallback merge in case server endpoint is unreachable
  const performClientFallbackMerge = (incomingPayload: any, targetPeriods: string[]) => {
    const periodSet = new Set(targetPeriods);
    const filteredInc = filterPayloadByPeriods(incomingPayload, targetPeriods);

    const currentCircles = readLocalCollection('circles', 'sms_circles_data');
    const currentStudents = readLocalCollection('students', 'sms_students_data');
    const currentTeachers = readLocalCollection('teachers', 'sms_teachers_data');
    const currentAttendance = readLocalCollection('attendance', 'sms_attendance_data');
    const currentTAttendance = readLocalCollection('teacher_attendance', 'sms_teacher_attendance_data');
    const currentArchives = readLocalCollection('archives', 'sms_archives_data');
    const currentExpenses = readLocalCollection('expenses', 'sms_expenses_data');
    const currentChallenges = readLocalCollection('challenges', 'sms_challenges_data');

    const existingCirclePeriodMap = new Map<string, string>();
    currentCircles.forEach((c: any) => {
      if (c?.id && c?.period) existingCirclePeriodMap.set(c.id, c.period);
    });

    const incCircleIds = new Set((filteredInc.circles || []).map((c: any) => c.id));
    const existingCircleIdsInPeriod = new Set(
      currentCircles.filter((c: any) => periodSet.has(c?.period)).map((c: any) => c.id)
    );

    const keptCircles = currentCircles.filter(
      (c: any) => !periodSet.has(c?.period) && !incCircleIds.has(c?.id)
    );
    const mergedCircles = [...keptCircles, ...(filteredInc.circles || [])];

    const incStudentIds = new Set((filteredInc.students || []).map((s: any) => s.id));
    const existingStudentIdsInPeriod = new Set(
      currentStudents
        .filter((s: any) => {
          const sp = s?.period || existingCirclePeriodMap.get(s?.circleId);
          return (sp && periodSet.has(sp)) || existingCircleIdsInPeriod.has(s?.circleId);
        })
        .map((s: any) => s.id)
    );
    const keptStudents = currentStudents.filter(
      (s: any) => !existingStudentIdsInPeriod.has(s?.id) && !incStudentIds.has(s?.id)
    );
    const mergedStudents = [...keptStudents, ...(filteredInc.students || [])];

    const incTeacherIds = new Set((filteredInc.teachers || []).map((t: any) => t.id));
    const teacherIdsInOtherCircles = new Set<string>();
    keptCircles.forEach((c: any) => {
      if (c?.teacherId) teacherIdsInOtherCircles.add(c.teacherId);
      if (Array.isArray(c?.teacherIds)) c.teacherIds.forEach((tid: string) => teacherIdsInOtherCircles.add(tid));
    });
    const keptTeachers = currentTeachers.filter(
      (t: any) => !incTeacherIds.has(t?.id) && (!periodSet.has(t?.period) || teacherIdsInOtherCircles.has(t?.id))
    );
    const mergedTeachers = [...keptTeachers, ...(filteredInc.teachers || [])];

    const affectedStudentIds = new Set([...existingStudentIdsInPeriod, ...incStudentIds]);
    const mergedAttendance = [
      ...currentAttendance.filter((a: any) => !affectedStudentIds.has(a?.studentId)),
      ...(filteredInc.attendance || filteredInc.studentAttendance || [])
    ];

    const mergedTAttendance = [
      ...currentTAttendance.filter((a: any) => !incTeacherIds.has(a?.teacherId)),
      ...(filteredInc.teacher_attendance || filteredInc.teacherAttendance || [])
    ];

    const mergedExpenses = [
      ...currentExpenses.filter((e: any) => !periodSet.has(e?.period)),
      ...(filteredInc.expenses || [])
    ];
    const mergedChallenges = [
      ...currentChallenges.filter((c: any) => !periodSet.has(c?.period)),
      ...(filteredInc.challenges || [])
    ];

    return {
      circles: mergedCircles,
      students: mergedStudents,
      teachers: mergedTeachers,
      attendance: mergedAttendance,
      teacher_attendance: mergedTAttendance,
      archives: currentArchives,
      expenses: mergedExpenses,
      challenges: mergedChallenges
    };
  };

  // Helper to push restored data directly to the central server
  const pushRestoredDataToApi = async (dataMap: Record<string, any[]>) => {
    const token = localStorage.getItem('sms_auth_token');
    const headers = {
      'Content-Type': 'application/json',
      ...(token ? { 'Authorization': `Bearer ${token}` } : {})
    };

    const promises = Object.entries(dataMap).map(([collection, data]) => {
      return apiFetch(`/api/data/${collection}`, {
        method: 'POST',
        headers,
        body: JSON.stringify(data)
      });
    });

    try {
      await Promise.all(promises);
    } catch (err) {
      console.error('Failed to push restored data to central server', err);
    }
  };

  // Apply restore logic (supports both Full Restore and Period-Scoped Non-Destructive Merge)
  const executeRestore = async () => {
    if (!importedData) return;

    const validationError = validateReferentialIntegrity(importedData);
    if (validationError) {
      showError(validationError);
      setShowConfirmModal(false);
      return;
    }

    setIsApplying(true);

    try {
      const timeStr = new Date().toLocaleTimeString('ar-SA', { hour: '2-digit', minute: '2-digit' });
      const dateStr = new Date().toLocaleDateString('ar-SA');

      const rawPayload: any = (importedData as any).data || importedData;
      const activeTargetPeriods = selectedRestorePeriods.filter(p => p && p !== 'all');
      const isPartialPeriodRestore = activeTargetPeriods.length > 0 && !selectedRestorePeriods.includes('all');

      let serverStats: Record<string, number> = {};
      let mergedDataFromServer: Record<string, any> | null = null;
      let serverSaved = false;

      try {
        const token = localStorage.getItem('sms_auth_token');
        const res = await apiFetch('/api/admin/system/restore', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...(token ? { 'Authorization': `Bearer ${token}` } : {})
          },
          body: JSON.stringify({
            ...importedData,
            targetPeriods: restoreArchivesOnly ? 'all' : (isPartialPeriodRestore ? activeTargetPeriods : 'all'),
            restoreArchivesOnly
          })
        });

        if (res.ok) {
          const json = await res.json();
          serverStats = json.stats || {};
          mergedDataFromServer = json.mergedData || null;
          serverSaved = true;
          console.info('[Restore] Successfully committed to central server files:', json);
        } else {
          console.warn('[Restore] Server restore endpoint returned non-ok, falling back to client merge');
        }
      } catch (serverErr) {
        console.warn('[Restore] Failed to reach central restore endpoint:', serverErr);
      }

      if (restoreArchivesOnly) {
        clearPendingSyncForCollections(['archives', 'attendance']);
        const incomingArchives = extractOrSynthesizeArchivesFromPayload(rawPayload, (importedData as any).timestamp);
        const currentArchives = readLocalCollection('archives', 'sms_archives_data');
        const archiveMap = new Map<string, any>();
        currentArchives.forEach((a: any) => {
          if (a && a.id && !a.isDeleted) archiveMap.set(String(a.id), { ...a, isDeleted: false });
        });
        incomingArchives.forEach((a: any) => {
          if (a && a.id) archiveMap.set(String(a.id), { ...a, isDeleted: false });
        });
        const finalArchives = serverSaved && Array.isArray(mergedDataFromServer?.archives) && mergedDataFromServer.archives.length > 0
          ? mergedDataFromServer.archives
          : Array.from(archiveMap.values());

        // Also merge historical attendance records into local attendance cache without overwriting current attendance
        const currentAttendance = readLocalCollection('attendance', 'sms_attendance_data');
        const attMap = new Map<string, any>();
        currentAttendance.forEach((r: any) => {
          if (r && r.date && r.studentId) {
            const d = String(r.date).split('T')[0];
            attMap.set(`${d}_${r.studentId}`, r);
          }
        });
        finalArchives.forEach((arch: any) => {
          (arch.attendanceSnapshot || []).forEach((r: any) => {
            if (r && r.date && r.studentId && !r.isDeleted) {
              const d = String(r.date).split('T')[0];
              const k = `${d}_${r.studentId}`;
              if (!attMap.has(k)) {
                attMap.set(k, { ...r, id: r.id || `att_${k}`, date: d, isDeleted: false });
              }
            }
          });
        });
        const rawIncAtt = Array.isArray(rawPayload.attendance) ? rawPayload.attendance : Array.isArray(rawPayload.studentAttendance) ? rawPayload.studentAttendance : [];
        rawIncAtt.forEach((r: any) => {
          if (r && r.date && r.studentId && !r.isDeleted) {
            const d = String(r.date).split('T')[0];
            const k = `${d}_${r.studentId}`;
            if (!attMap.has(k)) {
              attMap.set(k, { ...r, id: r.id || `att_${k}`, date: d, isDeleted: false });
            }
          }
        });
        const finalAttendance = serverSaved && Array.isArray(mergedDataFromServer?.attendance) && mergedDataFromServer.attendance.length > 0
          ? mergedDataFromServer.attendance
          : Array.from(attMap.values());

        if (!serverSaved) {
          await pushRestoredDataToApi({ archives: finalArchives, attendance: finalAttendance });
        }

        const archivesJson = JSON.stringify(finalArchives);
        safeSetLocalStorage('sms_cache_col_archives', archivesJson);
        safeSetLocalStorage('sms_cache_data_archives', archivesJson);
        safeSetLocalStorage('sms_archives_data', archivesJson);

        const attendanceJson = JSON.stringify(finalAttendance);
        safeSetLocalStorage('sms_cache_col_attendance', attendanceJson);
        safeSetLocalStorage('sms_cache_data_attendance', attendanceJson);
        safeSetLocalStorage('sms_attendance_data', attendanceJson);

        await createAutoSnapshot(
          `استعادة الأرشيف فقط: ${importedFilename.replace('.json', '')} (${dateStr} - ${timeStr})`
        );

        showSuccess(
          `تم استعادة ودمج سجل الأرشيف فقط (${finalArchives.length} أرشيف) وسجلات حضورها بنجاح دون المساس بأي بيانات أخرى! يجري تحديث الموقع...`
        );
        setShowConfirmModal(false);
        setImportedData(null);
        setPastedJson('');
        setIsPasting(false);
        setRestoreArchivesOnly(false);

        setTimeout(() => {
          window.location.reload();
        }, 1800);
        return;
      }

      // Determine final data to hydrate into localStorage
      let finalHydrationData: Record<string, any>;
      if (serverSaved && mergedDataFromServer) {
        finalHydrationData = mergedDataFromServer;
      } else if (isPartialPeriodRestore) {
        finalHydrationData = performClientFallbackMerge(rawPayload, activeTargetPeriods);
        await pushRestoredDataToApi(finalHydrationData);
      } else {
        finalHydrationData = {
          students: rawPayload.students || [],
          teachers: rawPayload.teachers || [],
          circles: rawPayload.circles || [],
          attendance: rawPayload.attendance || rawPayload.studentAttendance || [],
          teacher_attendance: rawPayload.teacher_attendance || rawPayload.teacherAttendance || [],
          archives: rawPayload.archives || [],
          expenses: rawPayload.expenses || [],
          challenges: rawPayload.challenges || []
        };
        await pushRestoredDataToApi(finalHydrationData);
      }

      // Hydrate LocalStorage with the properly merged data (preserving all other periods!)
      hydrateLocalCachesFromMergedData(finalHydrationData, !isPartialPeriodRestore, rawPayload.clientSettings);

      // Save a full snapshot on the server for the imported file (no 10-item truncation!)
      const periodSuffix = isPartialPeriodRestore ? ` [فترة: ${activeTargetPeriods.join('، ')}]` : ' [كامل]';
      await createAutoSnapshot(
        `النسخة المستوردة: ${importedFilename.replace('.json', '')}${periodSuffix} (${dateStr} - ${timeStr})`,
        finalHydrationData
      );

      const studentCount = serverStats.students ?? finalHydrationData.students?.length ?? 0;
      const teacherCount = serverStats.teachers ?? finalHydrationData.teachers?.length ?? 0;
      const circlesCount = serverStats.circles ?? finalHydrationData.circles?.length ?? 0;

      const successText = isPartialPeriodRestore
        ? `تم تحديث واستعادة بيانات الفترة المحددة (${activeTargetPeriods.join('، ')}) فقط بنجاح دون المساس بباقي الفترات! (إجمالي قاعدة البيانات الآن: ${studentCount} طالب، ${circlesCount} حلقة، ${teacherCount} معلم). يجري تحديث الموقع...`
        : `تمت استعادة وحفظ كافة البيانات بنجاح في الخادم المركزي! (${studentCount} طالب، ${teacherCount} معلم، ${circlesCount} حلقة). يجري تحديث الموقع...`;

      showSuccess(successText);
      setShowConfirmModal(false);
      setImportedData(null);
      setPastedJson('');
      setIsPasting(false);
      setRestoreArchivesOnly(false);

      setTimeout(() => {
        window.location.reload();
      }, 2200);
    } catch (err: any) {
      console.error('[Restore Error]:', err);
      showError('حدث خطأ أثناء استعادة البيانات: ' + (err?.message || err));
      setIsApplying(false);
      setShowConfirmModal(false);
    }
  };

  // Restore snapshot from history (supports full, period-filtered, or archives-only restore)
  const executeRestoreSnapshot = async (id: string) => {
    const snap = snapshots.find(s => s.id === id);
    if (!snap) return;

    setIsApplying(true);

    try {
      const targetPeriod = snapshotPeriodFilter;
      const isPartial = Boolean(targetPeriod && targetPeriod !== 'all');
      const token = localStorage.getItem('sms_auth_token');

      const applyArchivesOnlyLocalHydration = (mergedData: any, fallbackPayload?: any) => {
        clearPendingSyncForCollections(['archives', 'attendance']);
        let finalArchives = Array.isArray(mergedData?.archives) ? mergedData.archives : [];
        if (finalArchives.length === 0 && fallbackPayload) {
          finalArchives = extractOrSynthesizeArchivesFromPayload(fallbackPayload, snap.timestamp);
        }
        if (finalArchives.length > 0) {
          const archStr = JSON.stringify(finalArchives);
          safeSetLocalStorage('sms_cache_col_archives', archStr);
          safeSetLocalStorage('sms_cache_data_archives', archStr);
          safeSetLocalStorage('sms_archives_data', archStr);
        }
        if (Array.isArray(mergedData?.attendance) && mergedData.attendance.length > 0) {
          const attStr = JSON.stringify(mergedData.attendance);
          safeSetLocalStorage('sms_cache_col_attendance', attStr);
          safeSetLocalStorage('sms_cache_data_attendance', attStr);
          safeSetLocalStorage('sms_attendance_data', attStr);
        }
      };

      if (snap.isServerSnapshot || !snap.data) {
        const res = await apiFetch(`/api/admin/system/snapshots/${id}/restore`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...(token ? { 'Authorization': `Bearer ${token}` } : {})
          },
          body: JSON.stringify({
            targetPeriods: restoreArchivesOnly ? 'all' : (isPartial ? [targetPeriod] : 'all'),
            restoreArchivesOnly
          })
        });

        if (!res.ok) {
          throw new Error('تعذر استعادة النسخة الاحتياطية من الخادم');
        }
        const json = await res.json();
        if (json.mergedData) {
          if (restoreArchivesOnly) {
            applyArchivesOnlyLocalHydration(json.mergedData);
          } else {
            hydrateLocalCachesFromMergedData(json.mergedData, !isPartial);
          }
        }
      } else if (snap.data) {
        const synthesized = extractOrSynthesizeArchivesFromPayload(snap.data, snap.timestamp);
        const enrichedData = {
          ...snap.data,
          archives: synthesized.length > 0 ? synthesized : (snap.data.archives || [])
        };
        const res = await apiFetch('/api/admin/system/restore', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...(token ? { 'Authorization': `Bearer ${token}` } : {})
          },
          body: JSON.stringify({
            data: enrichedData,
            targetPeriods: restoreArchivesOnly ? 'all' : (isPartial ? [targetPeriod] : 'all'),
            restoreArchivesOnly
          })
        });
        if (res.ok) {
          const json = await res.json();
          if (json.mergedData) {
            if (restoreArchivesOnly) {
              applyArchivesOnlyLocalHydration(json.mergedData, enrichedData);
            } else {
              hydrateLocalCachesFromMergedData(json.mergedData, !isPartial, snap.data.clientSettings);
            }
          }
        } else if (restoreArchivesOnly) {
          applyArchivesOnlyLocalHydration({ archives: enrichedData.archives }, enrichedData);
        }
      }

      const scopeLabel = restoreArchivesOnly
        ? 'لـ (سجل الأرشيف فقط دون المساس بأي بيانات أخرى)'
        : isPartial
          ? `لفترة (${targetPeriod}) فقط`
          : 'لكافة الفترات';
      showSuccess(`تم بنجاح تنشيط وتفعيل النسخة [${snap.name}] ${scopeLabel}! يجري إعادة تشغيل الموقع...`);
      setShowConfirmModal(false);
      setRestoreArchivesOnly(false);

      setTimeout(() => {
        window.location.reload();
      }, 1800);
    } catch (e: any) {
      showError('فشل تنشيط النسخة الاحتياطية: ' + (e?.message || e));
      setIsApplying(false);
      setShowConfirmModal(false);
    }
  };

  // Delete snapshot
  const executeDeleteSnapshot = async (id: string) => {
    try {
      const token = localStorage.getItem('sms_auth_token');
      await apiFetch(`/api/admin/system/snapshots/${id}`, {
        method: 'DELETE',
        headers: { ...(token ? { 'Authorization': `Bearer ${token}` } : {}) }
      });
    } catch (e) {}
    const updated = snapshots.filter(s => s.id !== id);
    saveSnapshots(updated);
    showSuccess('تم حذف هذه النسخة الاحتياطية نهائياً من السجل.');
    setShowConfirmModal(false);
  };

  // Create Manual snapshot from UI
  const handleCreateManualSnapshot = async () => {
    const trimmed = customBackupName.trim();
    const finalName = trimmed || `نسخة احتياطية يدوية - ${new Date().toLocaleString('ar-SA')}`;
    const id = await createAutoSnapshot(finalName);
    if (id) {
      showSuccess(`تم إنشاء النسخة الاحتياطية الكاملة [${finalName}] وحفظها بنجاح!`);
      setCustomBackupName('');
      setIsCreatingManual(false);
    } else {
      showError('فشل إنشاء النسخة الاحتياطية.');
    }
  };

  // Save renamed snapshot
  const handleSaveRenameSnapshot = async (id: string) => {
    if (!editingName.trim()) return;
    const newName = editingName.trim();
    try {
      const token = localStorage.getItem('sms_auth_token');
      await apiFetch(`/api/admin/system/snapshots/${id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { 'Authorization': `Bearer ${token}` } : {})
        },
        body: JSON.stringify({ name: newName })
      });
    } catch (e) {}
    const updated = snapshots.map(s => s.id === id ? { ...s, name: newName } : s);
    saveSnapshots(updated);
    setEditingSnapshotId(null);
    setEditingName('');
    showSuccess('تم تعديل المسمى التعريفي للنسخة بنجاح.');
  };

  // Download a single snapshot in JSON format (fetches full snapshot from server if needed)
  const handleDownloadSnapshot = async (snap: DataSnapshot) => {
    try {
      let wrapPayload: any = null;
      if (snap.isServerSnapshot || !snap.data) {
        const token = localStorage.getItem('sms_auth_token');
        const res = await apiFetch(`/api/admin/system/snapshots/${snap.id}`, {
          headers: { ...(token ? { 'Authorization': `Bearer ${token}` } : {}) }
        });
        if (res.ok) {
          const fullSnap = await res.json();
          wrapPayload = {
            version: "2.1",
            timestamp: fullSnap.timestamp || snap.timestamp,
            name: fullSnap.name || snap.name,
            exportedPeriods: fullSnap.exportedPeriods || 'all',
            counts: fullSnap.counts,
            data: fullSnap.data || fullSnap
          };
        }
      }

      if (!wrapPayload) {
        wrapPayload = {
          version: "2.1",
          timestamp: snap.timestamp,
          name: snap.name,
          exportedPeriods: snap.exportedPeriods || 'all',
          counts: snap.counts,
          data: snap.data
        };
      }

      const blob = new Blob([JSON.stringify(wrapPayload, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${snap.name.replace(/[^\w\u0600-\u06FF_-]+/g, '_')}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      showSuccess('تم تحميل ملف النسخة الاحتياطية الكاملة بنجاح!');
    } catch (e) {
      showError('فشل تحميل النسخة الاحتياطية.');
    }
  };

  // Execute Points & Recitation Tracking Reset
  const handleExecutePointsReset = async () => {
    if (pointsResetScope === 'selected_circles' && selectedCircleIdsForReset.length === 0) {
      setErrorMessage('يرجى اختيار حلقة واحدة على الأقل لإجراء التصفير.');
      setTimeout(() => setErrorMessage(''), 4000);
      return;
    }
    if (pointsResetScope === 'selected_students' && selectedStudentIdsForReset.length === 0) {
      setErrorMessage('يرجى اختيار طالب واحد على الأقل لإجراء التصفير.');
      setTimeout(() => setErrorMessage(''), 4000);
      return;
    }

    setIsResettingPoints(true);
    try {
      // 1. Auto snapshot before resetting points to prevent accidental data loss
      const timeStr = new Date().toLocaleTimeString('ar-SA', { hour: '2-digit', minute: '2-digit' });
      await createAutoSnapshot(`تلقائي - قبل تصفير سجلات الحفظ والتسميع (${timeStr})`);

      // 2. Perform reset
      resetTrackingDataForCircles(
        pointsResetScope === 'selected_circles' ? selectedCircleIdsForReset : 'all',
        {
          clearBehaviorNotes: clearBehaviorNotesToo,
          studentIds: pointsResetScope === 'selected_students' ? selectedStudentIdsForReset : undefined,
        }
      );

      const targetLabel =
        pointsResetScope === 'all'
          ? 'لكافة حلقات وطلاب المجمع بالكامل'
          : pointsResetScope === 'selected_circles'
          ? `لـ (${selectedCircleIdsForReset.length}) حلقة مختارة`
          : `لـ (${selectedStudentIdsForReset.length}) طالب محدد`;

      setSuccessMessage(`تم بنجاح تصفير سجلات الحفظ والتسميع للشهر الحالي ${targetLabel}.`);
      setShowResetPointsModal(false);
      setSelectedCircleIdsForReset([]);
      setSelectedStudentIdsForReset([]);
      setPointsResetConfirmText('');
      setTimeout(() => setSuccessMessage(''), 5000);
    } catch (err: any) {
      setErrorMessage('تعذر إتمام عملية التصفير. يرجى إعادة المحاولة.');
      setTimeout(() => setErrorMessage(''), 4000);
    } finally {
      setIsResettingPoints(false);
    }
  };

  // 🚨 Execute Comprehensive Data Wipe (Full Site or Selected Periods)
  const handleExecuteSiteWipe = async () => {
    if (wipeScope === 'selected_periods' && selectedWipePeriods.length === 0) {
      setErrorMessage('يرجى تحديد فترة واحدة على الأقل للمسح، أو اختيار المسح الشامل لكافة الفترات.');
      setTimeout(() => setErrorMessage(''), 4000);
      return;
    }

    setIsWipingSite(true);
    try {
      const token = localStorage.getItem('sms_auth_token');
      const isPartial = wipeScope === 'selected_periods' && selectedWipePeriods.length > 0;

      const res = await apiFetch('/api/admin/system/wipe', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { 'Authorization': `Bearer ${token}` } : {})
        },
        body: JSON.stringify({
          targetPeriods: isPartial ? selectedWipePeriods : 'all',
          saveBackupBeforeWipe: saveAutoBackupBeforeWipe
        })
      });

      if (res.ok) {
        const json = await res.json();
        if (json.mergedData) {
          hydrateLocalCachesFromMergedData(json.mergedData, !isPartial);
        }
      } else {
        // Fallback client-side wipe if endpoint unreachable
        if (isPartial) {
          const fallbackMerged = performClientFallbackMerge(
            { circles: [], students: [], teachers: [], attendance: [], teacher_attendance: [], expenses: [], challenges: [] },
            selectedWipePeriods
          );
          await pushRestoredDataToApi(fallbackMerged);
          hydrateLocalCachesFromMergedData(fallbackMerged, false);
        } else {
          const emptyCollections = {
            students: [],
            teachers: [],
            circles: [],
            attendance: [],
            teacher_attendance: [],
            archives: [],
            expenses: [],
            challenges: []
          };
          await pushRestoredDataToApi(emptyCollections);
          hydrateLocalCachesFromMergedData(emptyCollections, true);
        }
      }

      if (!isPartial) {
        // Also clear auxiliary localStorage data caches while keeping auth token & complex link
        const keysToClear = [
          'sms_students_data',
          'sms_cache_data_students',
          'sms_teachers_data',
          'sms_cache_data_teachers',
          'sms_circles_data',
          'sms_cache_data_circles',
          'sms_attendance_data',
          'sms_cache_data_attendance',
          'sms_teacher_attendance_data',
          'sms_cache_data_teacher_attendance',
          'sms_archives_data',
          'sms_cache_data_archives',
          'sms_expenses_data',
          'sms_cache_data_expenses',
          'sms_challenges_data',
          'sms_cache_data_challenges',
          'sms_programs_data',
          'sms_cache_data_programs',
          'sms_parent_reports',
          'sms_circle_general_settings',
          'sms_circle_tracks'
        ];
        keysToClear.forEach(k => {
          try {
            if (k.includes('_data') || k.includes('sms_cache_data_')) {
              safeSetLocalStorage(k, '[]');
            } else {
              safeSetLocalStorage(k, '{}');
            }
          } catch (e) {}
        });
      }

      const msg = isPartial
        ? `تم مسح كافة بيانات الفترة (${selectedWipePeriods.join('، ')}) بنجاح دون التأثير على باقي الفترات! يجري تحديث الموقع...`
        : 'تم المسح الشامل لجميع بيانات الموقع بنجاح وإعادة ضبط النظام بالكامل! يجري تحديث الموقع...';

      showSuccess(msg);
      setShowWipeSiteModal(false);
      setWipeConfirmText('');

      setTimeout(() => {
        window.location.reload();
      }, 1800);
    } catch (err: any) {
      console.error('[Site Wipe Error]:', err);
      showError('حدث خطأ أثناء تنفيذ المسح الشامل للبيانات: ' + (err?.message || err));
      setIsWipingSite(false);
    }
  };

  return {
    circles,
    students,
    activeStats,
    snapshots,
    isDragging,
    importedData,
    setImportedData,
    importedFilename,
    pastedJson,
    setPastedJson,
    isPasting,
    setIsPasting,
    customBackupName,
    setCustomBackupName,
    isCreatingManual,
    setIsCreatingManual,
    editingSnapshotId,
    setEditingSnapshotId,
    editingName,
    setEditingName,
    snapshotPeriodFilter,
    setSnapshotPeriodFilter,
    showConfirmModal,
    setShowConfirmModal,
    confirmAction,
    setConfirmAction,
    isApplying,
    restoreConfirmText,
    setRestoreConfirmText,
    showExportPeriodModal,
    setShowExportPeriodModal,
    selectedExportPeriods,
    setSelectedExportPeriods,
    selectedRestorePeriods,
    setSelectedRestorePeriods,
    restoreArchivesOnly,
    setRestoreArchivesOnly,
    fileInputRef,
    filterPayloadByPeriods,
    handleExportHTML,
    executeExportActive,
    handleExportStudentsCSV,
    handleDragOver,
    handleDragLeave,
    handleDrop,
    handleFileChange,
    handlePasteSubmit,
    confirmRestoreImported,
    confirmRestoreSnapshot,
    confirmDeleteSnapshot,
    executeRestore,
    executeRestoreSnapshot,
    executeDeleteSnapshot,
    handleCreateManualSnapshot,
    handleSaveRenameSnapshot,
    handleDownloadSnapshot,
    // Maintenance & danger zone
    showResetPointsModal,
    setShowResetPointsModal,
    pointsResetScope,
    setPointsResetScope,
    selectedCircleIdsForReset,
    setSelectedCircleIdsForReset,
    selectedStudentIdsForReset,
    setSelectedStudentIdsForReset,
    studentResetCircleFilter,
    setStudentResetCircleFilter,
    studentResetSearchQuery,
    setStudentResetSearchQuery,
    clearBehaviorNotesToo,
    setClearBehaviorNotesToo,
    isResettingPoints,
    pointsResetConfirmText,
    setPointsResetConfirmText,
    handleExecutePointsReset,
    showWipeSiteModal,
    setShowWipeSiteModal,
    wipeScope,
    setWipeScope,
    selectedWipePeriods,
    setSelectedWipePeriods,
    saveAutoBackupBeforeWipe,
    setSaveAutoBackupBeforeWipe,
    isWipingSite,
    wipeConfirmText,
    setWipeConfirmText,
    handleExecuteSiteWipe,
  };
}
