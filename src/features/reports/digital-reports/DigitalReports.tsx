import { apiFetch } from "../../../utils/api";
import { ConfirmDialog } from "../../../AppComponents";
import React, { useState, useEffect } from 'react';
import ParentReportView from "../parent-portal/ParentReportView";
import { 
  Send, 
  Copy, 
  Check, 
  Trash2, 
  Calendar, 
  User, 
  Plus, 
  Clock, 
  AlertCircle, 
  FileText, 
  Search, 
  RefreshCw,
  Eye,
  CheckCircle,
  XCircle,
  Link,
  PlusCircle,
  UserCheck,
  UserX,
  Sparkles,
  Info,
  Loader2,
  Edit,
  Cloud,
  CloudUpload,
  ExternalLink,
  X,
  MoreVertical,
  CheckSquare,
  Square,
  FileSpreadsheet,
  Download
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Student, Circle, ParentLink, ParentReportSnapshot } from '../../../types';
import { getSchoolWeeksInMonth, getHijriParts, inferStartDateFromAttendance, getCurrentAcademicWeek } from "../../../core/engines/calendar";
import { useCircleSettings } from '../../../context/CircleSettingsContext';
import { 
  uploadReportToFirestore, 
  getAllParentReportsFromFirestore,
  subscribeAllParentReportsFromFirestore,
  updateReportStatusInFirestore,
  updateReportExpiryInFirestore,
  deleteReportFromFirestore
} from '../../../firebase';

interface DigitalReportsProps {
  students: Student[];
  circles: Circle[];
  attendanceRecords?: any[];
  archives?: any[];
  onSend: (items: any[]) => void;
  
  activeTrackingYear?: number;
  activeTrackingMonth?: number;
  calculateStudentStats: (student: Student, period: "daily" | "week" | "month" | "year", options?: { year?: number; month?: number; week?: number; date?: string }) => any;
  manualTrackingEnabled?: boolean;
  weeklyTemplate: string;
  monthlyTemplate?: string;
  monthlyMessageExcellent?: string;
  monthlyMessageGood?: string;
  monthlyMessageWeak?: string;
  digitalReportTemplate?: string;
}

export default function DigitalReports({ 
  students,
  attendanceRecords,
  archives, 
  circles, 
  onSend, 
   
  activeTrackingYear, 
  activeTrackingMonth, 
  calculateStudentStats,
  manualTrackingEnabled,
  weeklyTemplate,
  monthlyTemplate,
  monthlyMessageExcellent,
  monthlyMessageGood,
  monthlyMessageWeak,
  digitalReportTemplate = ''
}: DigitalReportsProps) {
  const { getCircleGeneralSettings } = useCircleSettings();
  const [subTab, setSubTab] = useState<'generate' | 'manage'>('generate');
  const [selectedCircleId, setSelectedCircleId] = useState<string>('all');
  const [reportType, setReportType] = useState<'weekly' | 'monthly'>('weekly');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [selectedMonth, setSelectedMonth] = useState<number>(activeTrackingMonth ?? 0);
  const [selectedWeek, setSelectedWeek] = useState<number>(() => getCurrentAcademicWeek(activeTrackingYear, activeTrackingMonth));
  const [selectedYear, setSelectedYear] = useState<number>(activeTrackingYear ?? 1447);
  const [isGenerating, setIsGenerating] = useState(false);

  // Management State
  const [parentLinks, setParentLinks] = useState<ParentLink[]>([]);
  const [loadingLinks, setLoadingLinks] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [copiedToken, setCopiedToken] = useState<string | null>(null);
  const [showInAppPreviewModal, setShowInAppPreviewModal] = useState(false);
  const [selectedTokens, setSelectedTokens] = useState<string[]>([]);
  const [openMenuToken, setOpenMenuToken] = useState<string | null>(null);

  // Cloud Sync State (Firebase Firestore)
  const [syncingToken, setSyncingToken] = useState<string | null>(null);
  const [bulkSyncing, setBulkSyncing] = useState<boolean>(false);
  const [syncToast, setSyncToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [isOnline, setIsOnline] = useState<boolean>(typeof navigator !== 'undefined' ? navigator.onLine : true);
  const [autoSyncEnabled, setAutoSyncEnabled] = useState<boolean>(() => localStorage.getItem('sms_auto_sync_enabled') !== 'false');

  useEffect(() => {
    const handleSyncStatusCheck = () => {
      setIsOnline(typeof navigator !== 'undefined' ? navigator.onLine : true);
      setAutoSyncEnabled(localStorage.getItem('sms_auto_sync_enabled') !== 'false');
    };

    window.addEventListener('online', handleSyncStatusCheck);
    window.addEventListener('offline', handleSyncStatusCheck);
    window.addEventListener('network-status-changed', handleSyncStatusCheck);

    return () => {
      window.removeEventListener('online', handleSyncStatusCheck);
      window.removeEventListener('offline', handleSyncStatusCheck);
      window.removeEventListener('network-status-changed', handleSyncStatusCheck);
    };
  }, []);

  // Helper to recompile report snapshots with live student data before sync
  const recompileLinkReports = (link: ParentLink): ParentLink => {
    if (!link) return link;
    const freshSnapshots: ParentReportSnapshot[] = [];

    if (link.reports && link.reports.length > 0) {
      link.reports.forEach(existingRep => {
        const student = students.find(s => s.id === existingRep.studentId);
        if (student) {
          try {
            const snap = compileReportSnapshot(student, {
              reportType: existingRep.reportType,
              weekNumber: existingRep.weekNumber
            });
            freshSnapshots.push(snap);
          } catch (e) {
            console.warn('Failed to recompile snapshot for student:', existingRep.studentId, e);
          }
        }
      });
    } else if (link.studentIds && link.studentIds.length > 0) {
      link.studentIds.forEach(id => {
        const student = students.find(s => s.id === id);
        if (student) {
          try {
            const snap = compileReportSnapshot(student);
            freshSnapshots.push(snap);
          } catch (e) {
            console.warn('Failed to recompile snapshot for student:', id, e);
          }
        }
      });
    }

    if (freshSnapshots.length > 0) {
      return {
        ...link,
        reports: freshSnapshots
      };
    }
    return link;
  };

  // Cloud Sync Handlers
  const handleSyncLinkToFirestore = async (link: ParentLink | any) => {
    try {
      setSyncingToken(link.token);
      
      // Re-compile report snapshot with latest student attendance & stats
      const freshLink = recompileLinkReports(link);

      // Update local server storage
      const token = localStorage.getItem('sms_auth_token');
      await apiFetch('/api/admin/parent-reports/update', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { 'Authorization': `Bearer ${token}` } : {})
        },
        body: JSON.stringify(freshLink)
      }).catch(e => console.warn('Server storage update bypassed:', e));

      // Push updated report to Firebase Firestore in real-time
      await uploadReportToFirestore(freshLink);
      
      setParentLinks(prev => prev.map(l => l.token === freshLink.token ? freshLink : l));
      setSyncToast({ type: 'success', message: `تم تحديث وتثبيت التقرير التفاعلي بالسحابة لـ "${freshLink.parentName}"` });
    } catch (err: any) {
      console.error('Firebase Sync Error:', err);
      setSyncToast({ type: 'error', message: `فشل النشر للسحابة: ${err.message || err}` });
    } finally {
      setSyncingToken(null);
      setTimeout(() => setSyncToast(null), 5000);
    }
  };

  const handleBulkSyncToFirestore = async () => {
    if (parentLinks.length === 0) {
      alert('لا توجد تقارير متاحة للمزامنة السحابية.');
      return;
    }
    try {
      setBulkSyncing(true);
      let successCount = 0;
      const updatedLinks: ParentLink[] = [];
      const token = localStorage.getItem('sms_auth_token');

      for (const link of parentLinks) {
        try {
          const freshLink = recompileLinkReports(link);
          await apiFetch('/api/admin/parent-reports/update', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              ...(token ? { 'Authorization': `Bearer ${token}` } : {})
            },
            body: JSON.stringify(freshLink)
          }).catch(e => console.warn('Server storage update bypassed:', e));

          await uploadReportToFirestore(freshLink);
          updatedLinks.push(freshLink);
          successCount++;
        } catch (e) {
          console.error(`Error syncing link ${link.token}:`, e);
          updatedLinks.push(link);
        }
      }
      setParentLinks(updatedLinks);
      setSyncToast({ type: 'success', message: `تم تحديث وإعادة بناء بيانات وإرسال ${successCount} من أصل ${parentLinks.length} تقارير مباشرة على Firebase Firestore!` });
    } catch (err: any) {
      setSyncToast({ type: 'error', message: `فشل في إكمال المزامنة الجماعية: ${err.message || err}` });
    } finally {
      setBulkSyncing(false);
      setTimeout(() => setSyncToast(null), 5000);
    }
  };

  // Bulk Selection Handlers for Parent Links Table
  const handleToggleSelectToken = (token: string) => {
    setSelectedTokens(prev => 
      prev.includes(token) ? prev.filter(t => t !== token) : [...prev, token]
    );
  };

  const handleSelectAllTokens = (searchedList: ParentLink[]) => {
    if (selectedTokens.length === searchedList.length && searchedList.length > 0) {
      setSelectedTokens([]);
    } else {
      setSelectedTokens(searchedList.map(l => l.token));
    }
  };

  const handleBulkSendWaSelected = () => {
    const selectedLinks = parentLinks.filter(l => selectedTokens.includes(l.token));
    if (selectedLinks.length === 0) return;
    
    const allItems: any[] = [];
    const mNames = ['محرم', 'صفر', 'ربيع الأول', 'ربيع الآخر', 'جمادى الأولى', 'جمادى الآخرة', 'رجب', 'شعبان', 'رمضان', 'شوال', 'ذو القعدة', 'ذو الحجة'];
    const monthName = mNames[selectedMonth] || '';

    selectedLinks.forEach(link => {
      const linkUrl = `${getPortalBaseUrl()}/?report=${link.token}`;
      link.reports.forEach(rep => {
        const student = students.find(s => s.id === rep.studentId);
        if (!student) return;
        const messageText = (digitalReportTemplate || '')
          .replace(/{name}/g, student.fullName)
          .replace(/{month_name}/g, monthName)
          .replace(/{link}/g, linkUrl);

        if (student.phone && student.receiveMessages) {
          allItems.push({ phone: student.phone, message: messageText, recipientName: student.fullName, type: 'report_link' });
        }
        if (student.guardianPhone && student.guardianReceiveMessages) {
          allItems.push({ phone: student.guardianPhone, message: messageText, recipientName: `ولي أمر ${student.fullName}`, type: 'report_link' });
        }
      });
    });

    if (allItems.length > 0) {
      onSend(allItems);
      alert(`تم بنجاح إدراج ${allItems.length} رسالة بروابط التقارير لـ ${selectedLinks.length} من أولياء الأمور في طابور الواتساب.`);
    } else {
      alert('لم يتم العثور على أرقام هواتف مفعلة لاستقبال الرسائل للمحددين.');
    }
  };

  const handleBulkSyncSelectedToFirestore = async () => {
    const selectedLinks = parentLinks.filter(l => selectedTokens.includes(l.token));
    if (selectedLinks.length === 0) return;

    try {
      setBulkSyncing(true);
      let successCount = 0;
      const token = localStorage.getItem('sms_auth_token');
      const updatedLinks = [...parentLinks];

      for (const link of selectedLinks) {
        try {
          const freshLink = recompileLinkReports(link);
          await apiFetch('/api/admin/parent-reports/update', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              ...(token ? { 'Authorization': `Bearer ${token}` } : {})
            },
            body: JSON.stringify(freshLink)
          }).catch(e => console.warn('Server storage update bypassed:', e));

          await uploadReportToFirestore(freshLink);
          const idx = updatedLinks.findIndex(l => l.token === link.token);
          if (idx !== -1) updatedLinks[idx] = freshLink;
          successCount++;
        } catch (e) {
          console.error(`Error syncing link ${link.token}:`, e);
        }
      }

      setParentLinks(updatedLinks);
      setSyncToast({ type: 'success', message: `تم نشر وتحديث ${successCount} من أصل ${selectedLinks.length} تقارير مباشرة على Firebase Firestore!` });
    } catch (err: any) {
      setSyncToast({ type: 'error', message: `فشل في المزامنة الجماعية للمحددين: ${err.message || err}` });
    } finally {
      setBulkSyncing(false);
      setTimeout(() => setSyncToast(null), 5000);
    }
  };

  const handleBulkExtendSelectedExpiry = async () => {
    const selectedLinks = parentLinks.filter(l => selectedTokens.includes(l.token));
    if (selectedLinks.length === 0) return;

    const token = localStorage.getItem('sms_auth_token');
    let successCount = 0;
    const updatedLinks = [...parentLinks];

    for (const link of selectedLinks) {
      const newExpiry = new Date(new Date(link.expiryDate).getTime() + 30 * 24 * 60 * 60 * 1000).toISOString();
      try {
        const res = await apiFetch('/api/admin/parent-reports/update', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...(token ? { 'Authorization': `Bearer ${token}` } : {})
          },
          body: JSON.stringify({ token: link.token, expiryDate: newExpiry })
        });
        if (res.ok) {
          const idx = updatedLinks.findIndex(l => l.token === link.token);
          if (idx !== -1) updatedLinks[idx] = { ...updatedLinks[idx], expiryDate: newExpiry };
          successCount++;
        }
      } catch (e) {
        console.error(e);
      }
    }

    setParentLinks(updatedLinks);
    alert(`تم تمديد صلاحية ${successCount} رابطاً لمدة 30 يوماً إضافية.`);
  };

  // Manual Creation State
  const [showAddModal, setShowAddModal] = useState(false);
  const [deleteTokenConfirm, setDeleteTokenConfirm] = useState<string | null>(null);
  const [editingLink, setEditingLink] = useState<ParentLink | null>(null);
  const [manualParentName, setManualParentName] = useState('');
  const [manualSelectedStudentIds, setManualSelectedStudentIds] = useState<string[]>([]);
  const [manualDurationDays, setManualDurationDays] = useState(30);
  const [modalStudentSearchQuery, setModalStudentSearchQuery] = useState('');

  // Helper to format relative time in Arabic (e.g. منذ 5 دقائق، منذ ساعتين)
  const getRelativeTimeString = (dateStr?: string) => {
    if (!dateStr) return 'لم يفتح بعد';
    const now = new Date();
    const date = new Date(dateStr);
    const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);
    if (diffInSeconds < 0 || isNaN(diffInSeconds)) return 'لم يفتح بعد';
    if (diffInSeconds < 60) return 'منذ لحظات';
    const diffInMinutes = Math.floor(diffInSeconds / 60);
    if (diffInMinutes < 60) return `منذ ${diffInMinutes} دقيقة`;
    const diffInHours = Math.floor(diffInMinutes / 60);
    if (diffInHours < 24) {
      if (diffInHours === 1) return 'منذ ساعة';
      if (diffInHours === 2) return 'منذ ساعتين';
      if (diffInHours >= 3 && diffInHours <= 10) return `منذ ${diffInHours} ساعات`;
      return `منذ ${diffInHours} ساعة`;
    }
    const diffInDays = Math.floor(diffInHours / 24);
    if (diffInDays === 1) return 'منذ يوم';
    if (diffInDays === 2) return 'منذ يومين';
    if (diffInDays >= 3 && diffInDays <= 10) return `منذ ${diffInDays} أيام`;
    if (diffInDays < 30) return `منذ ${diffInDays} يوماً`;
    const diffInMonths = Math.floor(diffInDays / 30);
    if (diffInMonths === 1) return 'منذ شهر';
    if (diffInMonths === 2) return 'منذ شهرين';
    return `منذ ${diffInMonths} أشهر`;
  };

  // Custom template for the WhatsApp message containing the link
  
  const filteredStudents = selectedCircleId === 'all' 
    ? students 
    : students.filter(s => s.circleId === selectedCircleId);

  // Fetch all existing links
  const fetchParentLinks = async () => {
    try {
      setLoadingLinks(true);
      const token = localStorage.getItem('sms_auth_token');
      const res = await apiFetch('/api/admin/parent-reports/all', {
        headers: {
          ...(token ? { 'Authorization': `Bearer ${token}` } : {})
        }
      });
      let localLinks: ParentLink[] = [];
      if (res.ok) {
        localLinks = (await res.json()) || [];
      }

      // Fetch from Firestore to merge remote view counts, activity, status & expiry
      const fsMap = await getAllParentReportsFromFirestore();
      
      const mergedMap = new Map<string, ParentLink>();
      
      // 1. Add all local links merged with Firestore data
      localLinks.forEach(link => {
        const fsData = fsMap[link.token];
        if (fsData) {
          const fsClickCount = typeof fsData.clickCount === 'number' ? fsData.clickCount : 0;
          const localClickCount = typeof link.clickCount === 'number' ? link.clickCount : 0;
          const fsLastOpened = fsData.lastOpenedAt;
          const localLastOpened = link.lastOpenedAt;

          mergedMap.set(link.token, {
            ...link,
            status: fsData.status || link.status,
            expiryDate: fsData.expiryDate || link.expiryDate,
            clickCount: Math.max(localClickCount, fsClickCount),
            lastOpenedAt: (fsLastOpened && (!localLastOpened || new Date(fsLastOpened) > new Date(localLastOpened)))
              ? fsLastOpened
              : localLastOpened
          });
        } else {
          mergedMap.set(link.token, link);
        }
      });

      // 2. Add any Firestore links that are missing from local server
      Object.keys(fsMap).forEach(tokenKey => {
        if (!mergedMap.has(tokenKey)) {
          const fsData = fsMap[tokenKey];
          if (fsData && fsData.reports) {
            mergedMap.set(tokenKey, fsData as ParentLink);
          }
        }
      });

      setParentLinks(Array.from(mergedMap.values()));
    } catch (e) {
      console.error('Failed to fetch parent links:', e);
    } finally {
      setLoadingLinks(false);
    }
  };

  // Background auto-sync is completely disabled to protect Firebase quotas.
  // Pushing to Firestore occurs ONLY via manual user action.
  const triggerBackgroundAutoSync = async (_linksToSync: ParentLink[]) => {
    // Disabled to prevent phantom background write quotas
  };

  useEffect(() => {
    fetchParentLinks();

    const handleOnlineEvent = () => {
      fetchParentLinks();
    };

    window.addEventListener('online', handleOnlineEvent);

    return () => {
      window.removeEventListener('online', handleOnlineEvent);
    };
  }, [subTab]);

  const handleSelectAll = () => {
    if (selectedIds.length === filteredStudents.length) setSelectedIds([]);
    else setSelectedIds(filteredStudents.map(s => s.id));
  };


  // Compile student data into a report snapshot
  const getDayStats = (student: any, year: number, month: number, weekNum: number, dayIndex: number) => {
    const td = student.trackingData || {};
    const md = student.manualTrackingData || {};
    const circleGen = student?.circleId ? getCircleGeneralSettings(student.circleId) : null;
    const workingDays = circleGen?.workingDaysPerWeek || 5;
    const enableConsolidation = Boolean(circleGen?.enableWeeklyConsolidation);
    const otherWorkingDays = enableConsolidation && workingDays < 5 ? 5 : workingDays;
    const isMemOffDay = enableConsolidation && workingDays < 5 && dayIndex >= workingDays && dayIndex <= 4;
    
    let memTotal = 0, cumTotal = 0, revTotal = 0;
    let memAmount = 0, memMistakes = 0, cumAmount = 0, cumMistakes = 0, revAmount = 0, revMistakes = 0;
    if (manualTrackingEnabled) {
       memTotal = isMemOffDay ? 0 : (Number(md[`${year}-${month}-${weekNum}-expected-mem`]) || 0);
       cumTotal = Number(md[`${year}-${month}-${weekNum}-expected-cum`]) || 0;
       revTotal = Number(md[`${year}-${month}-${weekNum}-expected-rev`]) || 0;
       memAmount = isMemOffDay ? 0 : ((Number(md[`${year}-${month}-${weekNum}-actual-mem`]) || 0) / workingDays);
       cumAmount = (Number(md[`${year}-${month}-${weekNum}-actual-cum`]) || 0) / otherWorkingDays;
       revAmount = (Number(md[`${year}-${month}-${weekNum}-actual-rev`]) || 0) / otherWorkingDays;
    } else {
       memTotal = isMemOffDay ? 0 : (Number(td[`${weekNum}-memorization-total`]) || 0);
       cumTotal = Number(td[`${weekNum}-cumulative-total`]) || 0;
       revTotal = Number(td[`${weekNum}-review-total`]) || 0;
       memAmount = Number(td[`${weekNum}-${dayIndex}-memorization-amount`]) || 0;
       memMistakes = Number(td[`${weekNum}-${dayIndex}-memorization-mistakes`]) || 0;
       cumAmount = Number(td[`${weekNum}-${dayIndex}-cumulative-amount`]) || 0;
       cumMistakes = Number(td[`${weekNum}-${dayIndex}-cumulative-mistakes`]) || 0;
       revAmount = Number(td[`${weekNum}-${dayIndex}-review-amount`]) || 0;
       revMistakes = Number(td[`${weekNum}-${dayIndex}-review-mistakes`]) || 0;
    }
    const penalty = parseFloat(localStorage.getItem("sms_penalty_mistake") || "5");
    const calc = (amount: number, weeklyTotal: number, mistakes: number, daysDivisor: number) => {
        const dailyTarget = daysDivisor > 0 ? weeklyTotal / daysDivisor : 0;
        if (dailyTarget === 0) {
            if (amount === 0) return null;
            return Math.max(0, 100 - mistakes * penalty);
        }
        const base = (amount / dailyTarget) * 100;
        return Math.max(0, Math.min(100, Math.round(base - mistakes * penalty)));
    };
    const memScore = calc(memAmount, memTotal, memMistakes, workingDays);
    const cumScore = calc(cumAmount, cumTotal, cumMistakes, otherWorkingDays);
    const revScore = calc(revAmount, revTotal, revMistakes, otherWorkingDays);
    const scores = [memScore, cumScore, revScore].filter(s => s !== null) as number[];
    const overall = scores.length === 0 ? null : scores.reduce((a,b)=>a+b, 0) / scores.length;
    return {
       overall, memAmount, memMistakes, cumAmount, cumMistakes, revAmount, revMistakes,
       mistakes: memMistakes + cumMistakes + revMistakes,
       memExpected: memTotal / workingDays, cumExpected: cumTotal / otherWorkingDays, revExpected: revTotal / otherWorkingDays
    };
  };

  const compileReportSnapshot = (
    student: Student,
    overrideOptions?: {
      reportType?: 'weekly' | 'monthly';
      weekNumber?: number | null;
      month?: number;
      year?: number;
    }
  ): ParentReportSnapshot => {
    const effReportType = overrideOptions?.reportType || reportType;
    const effWeek = overrideOptions?.weekNumber !== undefined && overrideOptions?.weekNumber !== null ? overrideOptions.weekNumber : selectedWeek;
    const effMonth = overrideOptions?.month !== undefined ? overrideOptions.month : selectedMonth;
    const effYear = overrideOptions?.year !== undefined ? overrideOptions.year : selectedYear;

    const stats = calculateStudentStats(student, effReportType === 'monthly' ? 'month' : 'week', {
      year: effYear,
      month: effMonth,
      week: effWeek
    });

    const completionPercentage = stats.overall;
    const memTotal = stats.totalMemAmount || 0;
    const revTotal = stats.totalRevAmount || 0;
    const cumTotal = stats.totalCumAmount || 0;
    const memTargetTotal = stats.totalMemTarget || 0;
    const revTargetTotal = stats.totalRevTarget || 0;
    const cumTargetTotal = stats.totalCumTarget || 0;
    const positiveNotes = stats.positiveNotes || 0;
    const negativeNotes = stats.negativeNotes || 0;
    const absencesCount = stats.absentCount || 0;

    let circleRank = 1;
    let totalCircleStudents = 1;
    let periodRank = 1;
    let totalPeriodStudents = 1;
    let periodName = 'العصر';
    let globalRank = 1;
    let totalGlobalStudents = 1;

    const getStudentPeriod = (st: Student) => {
      const c = circles.find(circ => circ.id === st.circleId);
      return st.period || c?.period || 'عصر';
    };

    const studentPeriod = getStudentPeriod(student);
    periodName = studentPeriod === 'عصر' ? 'العصر' : (studentPeriod === 'مغرب' ? 'المغرب' : studentPeriod);

    if (effReportType === 'monthly' && students && students.length > 0) {
      const allStudentStats = students.map(st => {
        const sStats = calculateStudentStats(st, 'month', {
          year: effYear,
          month: effMonth,
          week: effWeek
        });
        return {
          studentId: st.id,
          circleId: st.circleId,
          period: getStudentPeriod(st),
          completionPercentage: sStats.overall || 0
        };
      });

      const sortedGlobal = [...allStudentStats].sort((a, b) => b.completionPercentage - a.completionPercentage);
      const targetGlobalStudent = sortedGlobal.find(s => s.studentId === student.id);
      if (targetGlobalStudent) {
        // Tied percentages get the same rank via findIndex
        globalRank = sortedGlobal.findIndex(s => s.completionPercentage === targetGlobalStudent.completionPercentage) + 1;
        totalGlobalStudents = sortedGlobal.length;

        const periodStudents = sortedGlobal.filter(s => s.period === studentPeriod);
        periodRank = periodStudents.findIndex(s => s.completionPercentage === targetGlobalStudent.completionPercentage) + 1;
        totalPeriodStudents = periodStudents.length;

        const circleStudents = sortedGlobal.filter(s => s.circleId === student.circleId);
        circleRank = circleStudents.findIndex(s => s.completionPercentage === targetGlobalStudent.completionPercentage) + 1;
        totalCircleStudents = circleStudents.length;
      }
    }

    let monthlyMessage = '';
    if (completionPercentage >= 90) {
       monthlyMessage = (monthlyMessageExcellent || '').replace(/{name}/g, student.fullName);
    } else if (completionPercentage >= 50) {
       monthlyMessage = (monthlyMessageGood || '').replace(/{name}/g, student.fullName);
    } else {
       monthlyMessage = (monthlyMessageWeak || '').replace(/{name}/g, student.fullName);
    }

    const mNames = ['محرم', 'صفر', 'ربيع الأول', 'ربيع الآخر', 'جمادى الأولى', 'جمادى الآخرة', 'رجب', 'شعبان', 'رمضان', 'شوال', 'ذو القعدة', 'ذو الحجة'];
    const monthName = mNames[effMonth] || '';
    const period = effReportType === 'weekly' ? 'هذا الأسبوع' : 'هذا الشهر';

    const defaultContent = `حفظ ${memTotal} أوجه، وتراكمي ${cumTotal} أوجه، ومراجعة ${revTotal} أوجه.` + 
      (positiveNotes > 0 || negativeNotes > 0 ? `\nالملاحظات الإيجابية خلال الفترة: ${positiveNotes}، والسلبية: ${negativeNotes}` : '');
    
    const activeTemplate = (effReportType === 'weekly' ? (weeklyTemplate || '') : (monthlyTemplate || weeklyTemplate || '')).toString();
    const compiledText = activeTemplate
      .replace(/{name}/g, student.fullName)
      .replace(/{period}/g, period)
      .replace(/{content}/g, defaultContent)
      .replace(/{month_name}/g, monthName)
      .replace(/{target_memorization}/g, String(memTargetTotal))
      .replace(/{target_revision}/g, String(revTargetTotal))
      .replace(/{target_cumulative}/g, String(cumTargetTotal))
      .replace(/{actual_memorization}/g, String(memTotal))
      .replace(/{actual_revision}/g, String(revTotal))
      .replace(/{actual_cumulative}/g, String(cumTotal))
      .replace(/{memorization}/g, String(memTotal))
      .replace(/{revision}/g, String(revTotal))
      .replace(/{cumulative}/g, String(cumTotal))
      .replace(/{positive_notes}/g, String(positiveNotes))
      .replace(/{negative_notes}/g, String(negativeNotes))
      .replace(/{absences_count}/g, String(absencesCount))
      .replace(/{present_count}/g, String(stats.presentCount || 0))
      .replace(/{late_count}/g, String(stats.lateCount || 0))
      .replace(/{completion_percentage}/g, String(completionPercentage))
      .replace(/{circle_rank}/g, String(circleRank))
      .replace(/{total_circle_students}/g, String(totalCircleStudents))
      .replace(/{period_rank}/g, String(periodRank))
      .replace(/{total_period_students}/g, String(totalPeriodStudents))
      .replace(/{period_name}/g, periodName)
      .replace(/{global_rank}/g, String(globalRank))
      .replace(/{total_global_students}/g, String(totalGlobalStudents))
      .replace(/{monthly_message}/g, monthlyMessage);

    const circleObj = circles.find(c => c.id === student.circleId);
    
    let activeStudent = student;
    let archiveStartDate: string | undefined = undefined;
    let activeAttendance = attendanceRecords || [];
    
    if (effYear !== activeTrackingYear || effMonth !== activeTrackingMonth) {
      const relevantArchives = (archives || []).filter((a) => {
        const timestamp = a.timestamp || new Date().toISOString();
        const y = a.trackingYear ?? getHijriParts(timestamp).year;
        const m = a.trackingMonth ?? getHijriParts(timestamp).month;
        return y === effYear && m === effMonth;
      }).sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

      if (relevantArchives.length > 0) {
        const relevantArchive = relevantArchives[0];
        activeStudent = relevantArchive.studentsSnapshot?.find((s: any) => s.id === student.id) || student;
        archiveStartDate = inferStartDateFromAttendance(relevantArchive.attendanceSnapshot || []);
      }
    }

    const trendData: any = {
      academic: [],
      attendance: []
    };

    if (effReportType === 'monthly') {
      const weeks = getSchoolWeeksInMonth(effYear, effMonth, archiveStartDate);
      weeks.forEach((w: any) => {
        let totalScore = 0;
        let count = 0;
        let dMem = 0, dCum = 0, dRev = 0, dMistakes = 0, dMemExp = 0, dCumExp = 0, dRevExp = 0;
        for (let d = 0; d < 5; d++) {
          const stats = getDayStats(activeStudent, effYear, effMonth, w.weekNum, d);
          if (stats.overall !== null) { totalScore += stats.overall; count++; }
          dMem += stats.memAmount; dCum += stats.cumAmount; dRev += stats.revAmount;
          dMistakes += stats.mistakes; dMemExp += stats.memExpected; dCumExp += stats.cumExpected; dRevExp += stats.revExpected;
        }
        trendData.academic.push({ 
          name: `الأسبوع ${w.weekNum}`, 
          score: count > 0 ? Math.round(totalScore / count) : null,
          memAmount: dMem, cumAmount: dCum, revAmount: dRev,
          memExpected: dMemExp, cumExpected: dCumExp, revExpected: dRevExp,
          mistakes: dMistakes
        });
      });
    } else {
      const daysOfWeek = ["الأحد", "الإثنين", "الثلاثاء", "الأربعاء", "الخميس"];
      const td = activeStudent.trackingData || {};
      const weeks = getSchoolWeeksInMonth(effYear, effMonth, archiveStartDate);
      const currentWeek = weeks.find((w: any) => w.weekNum === effWeek);
      const studentCircleGen = activeStudent?.circleId ? getCircleGeneralSettings(activeStudent.circleId) : null;
      const recDays = studentCircleGen?.workingDaysPerWeek || 5;
      const enableConsolidation = Boolean(studentCircleGen?.enableWeeklyConsolidation);
      const otherRecDays = enableConsolidation && recDays < 5 ? 5 : recDays;
      
      if (currentWeek) {
        for (let i = 0; i < otherRecDays; i++) {
          const isMemOffDay = enableConsolidation && recDays < 5 && i >= recDays && i <= 4;
          let memAmount = 0, cumAmount = 0, revAmount = 0;
          let memTarget = 0, cumTarget = 0, revTarget = 0;
          let mistakes = 0;

          if (manualTrackingEnabled) {
             const md = activeStudent.manualTrackingData || {};
             memTarget = isMemOffDay ? 0 : (Number(md[`${effYear}-${effMonth}-${effWeek}-expected-mem`]) || 0);
             cumTarget = Number(md[`${effYear}-${effMonth}-${effWeek}-expected-cum`]) || 0;
             revTarget = Number(md[`${effYear}-${effMonth}-${effWeek}-expected-rev`]) || 0;
             
             memAmount = isMemOffDay ? 0 : ((Number(md[`${effYear}-${effMonth}-${effWeek}-actual-mem`]) || 0) / recDays);
             cumAmount = (Number(md[`${effYear}-${effMonth}-${effWeek}-actual-cum`]) || 0) / otherRecDays;
             revAmount = (Number(md[`${effYear}-${effMonth}-${effWeek}-actual-rev`]) || 0) / otherRecDays;
          } else {
             memAmount = Number(td[`${effWeek}-${i}-memorization-amount`]) || 0;
             cumAmount = Number(td[`${effWeek}-${i}-cumulative-amount`]) || 0;
             revAmount = Number(td[`${effWeek}-${i}-review-amount`]) || 0;
             memTarget = isMemOffDay ? 0 : (Number(td[`${effWeek}-memorization-total`]) || 0);
             cumTarget = Number(td[`${effWeek}-cumulative-total`]) || 0;
             revTarget = Number(td[`${effWeek}-review-total`]) || 0;
             
             mistakes = (Number(td[`${effWeek}-${i}-memorization-mistakes`]) || 0) + 
                        (Number(td[`${effWeek}-${i}-cumulative-mistakes`]) || 0) + 
                        (Number(td[`${effWeek}-${i}-review-mistakes`]) || 0);
          }

          let dailyScore: number | null = null;
          const memDailyExp = isMemOffDay ? 0 : (memTarget / recDays);
          const cumDailyExp = cumTarget / otherRecDays;
          const revDailyExp = revTarget / otherRecDays;
          let amount = memAmount + cumAmount + revAmount;
          let target = memDailyExp + cumDailyExp + revDailyExp;
          if (target > 0) {
            dailyScore = Math.max(0, Math.min(100, Math.round(((amount / target) * 100) - (mistakes * 5))));
          } else if (amount > 0) {
            dailyScore = Math.max(0, 100 - (mistakes * 5));
          } else if (target === 0 && amount === 0 && mistakes > 0) {
            dailyScore = Math.max(0, 100 - (mistakes * 5));
          }
          
          trendData.academic.push({ 
            name: daysOfWeek[i], 
            score: dailyScore,
            memAmount,
            cumAmount,
            revAmount,
            memExpected: memDailyExp,
            cumExpected: cumDailyExp,
            revExpected: revDailyExp,
            mistakes 
          });
        }
      }
    }

    // Build Attendance Trend Data with Streaks
    let currentStreak = 0;
    const sortedAttendance = [...activeAttendance]
      .filter(r => r.studentId === student.id)
      .sort((a, b) => (a.date || '').localeCompare(b.date || ''));

    const weeks = getSchoolWeeksInMonth(effYear, effMonth, archiveStartDate);
    const currentWeek = weeks.find(w => w.weekNum === effWeek);

    const relevantAttendance = sortedAttendance.filter(r => {
      if (!r || !r.date || typeof r.date !== "string") return false;
      const hijri = r.trackingYear !== undefined && r.trackingMonth !== undefined 
          ? { year: r.trackingYear, month: r.trackingMonth }
          : getHijriParts(r.date);
          
      const rYear = hijri.year;
      const rMonth = hijri.month;

      if (effReportType === "monthly") {
        return rYear === effYear && rMonth === effMonth;
      } else {
        if (rYear !== effYear || rMonth !== effMonth) return false;
        if (!currentWeek) return false;
        const recordDate = new Date(`${r.date}T00:00:00`).getTime();
        return recordDate >= currentWeek.start.getTime() && recordDate <= currentWeek.end.getTime() + 86400000;
      }
    });

    relevantAttendance.forEach(r => {
      let pointColor = "#10b981";
      if (r.status === 'absent') {
        currentStreak = Math.max(0, currentStreak - 1);
        pointColor = "#f43f5e";
      } else if (r.status === 'late') {
        currentStreak += 0.5;
        pointColor = "#f59e0b";
      } else if (r.status === 'excused') {
        pointColor = "#3b82f6";
      } else if (r.status === 'present') {
        currentStreak += 1;
        pointColor = "#10b981";
      }
      trendData.attendance.push({
        name: r.date.substring(5), // MM-DD
        score: currentStreak,
        pointColor,
        streak: currentStreak
      });
    });

    return {
      studentId: student.id,
      studentName: student.fullName,
      circleName: circleObj ? circleObj.name : 'الحلقة العامة',
      reportType: effReportType,
      monthName,
      month: effReportType === 'monthly' ? 'current' : undefined,
      weekNumber: effReportType === 'weekly' ? effWeek : null,
      reportText: compiledText,
      stats: {
        completionPercentage,
        memTotal,
        memTargetTotal,
        revTotal,
        revTargetTotal,
        cumTotal,
        cumTargetTotal,
        positiveNotes,
        negativeNotes,
        absencesCount,
        presentCount: stats.presentCount || 0,
        lateCount: stats.lateCount || 0,
        excusedCount: stats.excusedCount || 0,
        purePresentCount: stats.purePresentCount || 0,
        circleRank,
        totalCircleStudents,
        periodRank,
        totalPeriodStudents,
        periodName,
        globalRank,
        totalGlobalStudents
      },
      weeklySchedule: activeStudent.weeklySchedule,
      trendData
    };
  };

  // Export Student Reports as CSV (One row per student)
  const handleExportToCsv = () => {
    const exportList = selectedIds.length > 0 
      ? students.filter(s => selectedIds.includes(s.id)) 
      : filteredStudents;

    if (exportList.length === 0) {
      alert('لا يوجد طلاب متاحين لتصدير تقاريرهم.');
      return;
    }

    const mNames = ['محرم', 'صفر', 'ربيع الأول', 'ربيع الآخر', 'جمادى الأولى', 'جمادى الآخرة', 'رجب', 'شعبان', 'رمضان', 'شوال', 'ذو القعدة', 'ذو الحجة'];
    const monthName = mNames[selectedMonth] || '';
    const effReportType = reportType;

    const headers = [
      'اسم الطالب',
      'الحلقة',
      'الفترة',
      'رقم هاتف الطالب',
      'رقم هاتف ولي الأمر',
      'نوع التقرير',
      'السنة',
      'الشهر القرآني',
      'نسبة الإنجاز %',
      'أوجه الحفظ الفعلي',
      'مستهدف الحفظ',
      'أوجه التراكمي الفعلي',
      'مستهدف التراكمي',
      'أوجه المراجعة الفعلي',
      'مستهدف المراجعة',
      'أيام الحضور',
      'أيام الغياب',
      'أيام التأخير',
      'أيام العذر',
      'الملاحظات الإيجابية',
      'الملاحظات السلبية',
      'ترتيب الحلقة',
      'الترتيب العام'
    ];

    const escapeCsv = (val: any) => {
      if (val === null || val === undefined) return '""';
      const str = String(val).replace(/"/g, '""');
      return `"${str}"`;
    };

    const csvRows: string[] = [headers.map(escapeCsv).join(',')];

    exportList.forEach(s => {
      try {
        const snap = compileReportSnapshot(s, {
          reportType: effReportType,
          month: selectedMonth,
          year: selectedYear,
          weekNumber: selectedWeek
        });

        const circleObj = circles.find(c => c.id === s.circleId);
        const circleName = circleObj ? circleObj.name : 'الحلقة العامة';

        const row = [
          s.fullName,
          circleName,
          s.period || 'غير محدد',
          s.phone || '',
          s.guardianPhone || '',
          effReportType === 'weekly' ? 'أسبوعي' : 'شهري',
          selectedYear,
          monthName,
          snap.stats.completionPercentage,
          snap.stats.memTotal,
          snap.stats.memTargetTotal,
          snap.stats.cumTotal,
          snap.stats.cumTargetTotal,
          snap.stats.revTotal,
          snap.stats.revTargetTotal,
          snap.stats.presentCount,
          snap.stats.absencesCount,
          snap.stats.lateCount,
          snap.stats.excusedCount,
          snap.stats.positiveNotes,
          snap.stats.negativeNotes,
          snap.stats.circleRank,
          snap.stats.globalRank
        ];

        csvRows.push(row.map(escapeCsv).join(','));
      } catch (e) {
        console.warn('Error formatting CSV row for student:', s.fullName, e);
      }
    });

    const csvContent = '\uFEFF' + csvRows.join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `تقرير_الطلاب_${effReportType}_${monthName}_${selectedYear}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  // Export Generated Links as CSV
  const handleExportLinksToCsv = () => {
    if (parentLinks.length === 0) {
      alert('لا توجد تقارير متاحة للتصدير.');
      return;
    }
    const headers = [
      'رمز التقرير',
      'اسم ولي الأمر / المجموعة',
      'عدد الطلاب',
      'أسماء الطلاب',
      'تاريخ الانتهاء',
      'الحالة',
      'عدد الزيارات',
      'رابط التقرير'
    ];
    const escapeCsv = (val: any) => `"${String(val || '').replace(/"/g, '""')}"`;
    const csvRows: string[] = [headers.map(escapeCsv).join(',')];
    parentLinks.forEach(link => {
      const studentNames = (link.reports || []).map(r => r.studentName).join(' - ');
      const linkUrl = `${getPortalBaseUrl()}/?report=${link.token}`;
      const row = [
        link.token,
        link.parentName,
        link.studentIds?.length || link.reports?.length || 1,
        studentNames,
        link.expiryDate ? new Date(link.expiryDate).toLocaleDateString('ar-SA') : '',
        link.status === 'active' ? 'نشط' : 'معطل',
        link.clickCount || 0,
        linkUrl
      ];
      csvRows.push(row.map(escapeCsv).join(','));
    });
    const csvContent = '\uFEFF' + csvRows.join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `روابط_التقارير_الرقمية.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  // Generate Reports & Save on Server
  const handleGenerateDigitalReports = async () => {
    if (isGenerating) return;
    setIsGenerating(true);
    try {
      // Use students array instead of filteredStudents to make sure we include all selected students
      const targets = students.filter(s => selectedIds.includes(s.id));
      if (targets.length === 0) {
        alert('الرجاء اختيار طالب واحد على الأقل من القائمة لتوليد التقرير.');
        return;
      }

      const token = localStorage.getItem('sms_auth_token');
      
      // Group targets into family/sibling portals:
      // - Students with the same siblingGroupId or matching non-empty guardianPhone/phone go in the same group.
      // - Also auto-includes linked siblings from the students list into the family portal link.
      const processedStudentIds = new Set<string>();
      const groups: { name: string; studentIds: string[]; students: Student[] }[] = [];

      targets.forEach(student => {
        if (processedStudentIds.has(student.id)) return;

        const familyStudents: Student[] = [];

        students.forEach(s => {
          if (processedStudentIds.has(s.id)) return;

          const isSameSiblingGroup = !!(student.siblingGroupId && s.siblingGroupId && student.siblingGroupId === s.siblingGroupId);
          
          const studGuardian = student.guardianPhone?.trim();
          const sGuardian = s.guardianPhone?.trim();
          const isSameGuardian = !!(studGuardian && sGuardian && studGuardian.length >= 6 && studGuardian === sGuardian);

          const studPhone = student.phone?.trim();
          const sPhone = s.phone?.trim();
          const isSamePhone = !!(!studGuardian && !sGuardian && studPhone && sPhone && studPhone.length >= 6 && studPhone === sPhone);

          if (s.id === student.id || isSameSiblingGroup || isSameGuardian || isSamePhone) {
            familyStudents.push(s);
            processedStudentIds.add(s.id);
          }
        });

        if (familyStudents.length > 0) {
          let groupName = '';
          if (familyStudents.length > 1) {
            const names = familyStudents.map(s => s.fullName).join("، ");
            groupName = `ولي أمر الطلاب (${names})`;
          } else {
            groupName = `ولي أمر الطالب ${familyStudents[0].fullName}`;
          }

          groups.push({
            name: groupName,
            studentIds: familyStudents.map(s => s.id),
            students: familyStudents
          });
        }
      });

      let generatedCount = 0;

      for (const group of groups) {
        // Generate random cryptographically secure token for this family/group (36-char UUID)
        const uuid = typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : (Math.random().toString(36).substring(2) + Date.now().toString(36));
        const parentToken = 'rep_' + uuid;
        
        // Compile snapshots for all students in the group
        const compiledSnapshots: ParentReportSnapshot[] = [];

        for (const s of group.students) {
          try {
            const snapshot = compileReportSnapshot(s);
            compiledSnapshots.push(snapshot);
          } catch (e: any) {
            console.error(`Error compiling snapshot for student ${s.fullName}:`, e);
            throw new Error(`فشل في إعداد بيانات التقرير للطالب "${s.fullName}": ${e.message || e}`);
          }
        }

        if (compiledSnapshots.length === 0) continue;

        // Push group/family ParentLink to server
        const payload = {
          token: parentToken,
          parentName: group.name,
          studentIds: group.studentIds,
          expiryDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(), // 30 days
          status: 'active',
          clickCount: 0,
          reports: compiledSnapshots
        };

        const res = await apiFetch('/api/admin/parent-reports/create', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...(token ? { 'Authorization': `Bearer ${token}` } : {})
          },
          body: JSON.stringify(payload)
        });

        if (res.ok) {
          generatedCount += compiledSnapshots.length;
          // Auto-sync snapshot to Firebase Firestore
          try {
            await uploadReportToFirestore(payload);
          } catch (fsErr) {
            console.warn('Auto Firestore sync warning (bypassed smoothly):', fsErr);
          }
        } else {
          const errorData = await res.json().catch(() => ({}));
          const serverMsg = errorData.error || 'خطأ غير معروف في السيرفر';
          throw new Error(`فشل السيرفر في حفظ التقرير للمجموعة "${group.name}": ${serverMsg}`);
        }
      }

      alert(`تم بنجاح توليد وحفظ التقارير الرقمية لـ ${generatedCount} طالب ضمن بوابات رقمية موحدة للآباء.`);
      setSelectedIds([]);
      await fetchParentLinks();
      setSubTab('manage');
    } catch (globalError: any) {
      console.error('Failed to generate digital reports:', globalError);
      alert(`حدث خطأ أثناء توليد التقارير: ${globalError.message || globalError}`);
    } finally {
      setIsGenerating(false);
    }
  };

  // Base URL for generated parent report links
  const getPortalBaseUrl = () => {
    const configuredUrl = (import.meta as any).env?.VITE_PARENT_PORTAL_URL;
    if (configuredUrl && typeof configuredUrl === 'string' && configuredUrl.trim() !== '') {
      return configuredUrl.trim().replace(/\/+$/, '');
    }
    return `${window.location.protocol}//${window.location.host}`;
  };

  // Preview button handler (Opens dummy mock report view in new tab for design preview)
  const handleOpenPreview = () => {
    const previewUrl = `${getPortalBaseUrl()}/?report=demo`;
    window.open(previewUrl, '_blank');
  };

  // Copy link helper
  const handleCopyLink = (token: string) => {
    const linkUrl = `${getPortalBaseUrl()}/?report=${token}`;
    navigator.clipboard.writeText(linkUrl);
    setCopiedToken(token);
    setTimeout(() => setCopiedToken(null), 2000);
  };

  // Send Link to WhatsApp queue
  const handleSendLinkToWaQueue = (link: ParentLink) => {
    const items: any[] = [];
    const linkUrl = `${getPortalBaseUrl()}/?report=${link.token}`;

    link.reports.forEach(rep => {
      // Find original student
      const student = students.find(s => s.id === rep.studentId);
      if (!student) return;

      const mNames = ['محرم', 'صفر', 'ربيع الأول', 'ربيع الآخر', 'جمادى الأولى', 'جمادى الآخرة', 'رجب', 'شعبان', 'رمضان', 'شوال', 'ذو القعدة', 'ذو الحجة'];
      const monthName = mNames[selectedMonth] || '';

      const messageText = (digitalReportTemplate || '')
        .replace(/{name}/g, student.fullName)
        .replace(/{month_name}/g, monthName)
        .replace(/{link}/g, linkUrl);

      // Push to WhatsApp queue (student and/or guardian)
      if (student.phone && student.receiveMessages) {
        items.push({ phone: student.phone, message: messageText, recipientName: student.fullName, type: 'report_link' });
      }
      if (student.guardianPhone && student.guardianReceiveMessages) {
        items.push({ phone: student.guardianPhone, message: messageText, recipientName: `ولي أمر ${student.fullName}`, type: 'report_link' });
      }
    });

    if (items.length > 0) {
      onSend(items);
      alert(`تم بنجاح إدراج ${items.length} رسالة برابط التقرير الرقمي في طابور الواتساب.`);
    } else {
      alert('لم يتم العثور على أرقام هواتف مفعلة لاستقبال الرسائل لهؤلاء الطلاب.');
    }
  };

  // Toggle active/inactive
  const handleToggleStatus = async (link: ParentLink) => {
    const token = localStorage.getItem('sms_auth_token');
    const newStatus = link.status === 'active' ? 'inactive' : 'active';
    const updatedLink = { ...link, status: newStatus };
    try {
      const res = await apiFetch('/api/admin/parent-reports/update', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { 'Authorization': `Bearer ${token}` } : {})
        },
        body: JSON.stringify({ token: link.token, status: newStatus })
      });
      if (res.ok) {
        setParentLinks(prev => prev.map(l => l.token === link.token ? updatedLink : l));
      }
    } catch (e) {
      console.error(e);
    }
    // Upload full updated payload to Firestore so complete report snapshot & new status exist in Firestore
    uploadReportToFirestore(updatedLink).catch(e => console.warn('Firestore status sync warning:', e));
  };

  // Extend 30 days
  const handleExtendExpiry = async (link: ParentLink) => {
    const token = localStorage.getItem('sms_auth_token');
    const newExpiry = new Date(new Date(link.expiryDate).getTime() + 30 * 24 * 60 * 60 * 1000).toISOString();
    const updatedLink = { ...link, expiryDate: newExpiry };
    try {
      const res = await apiFetch('/api/admin/parent-reports/update', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { 'Authorization': `Bearer ${token}` } : {})
        },
        body: JSON.stringify({ token: link.token, expiryDate: newExpiry })
      });
      if (res.ok) {
        setParentLinks(prev => prev.map(l => l.token === link.token ? updatedLink : l));
        alert('تم بنجاح تمديد صلاحية الرابط لمدة 30 يوماً إضافية.');
      }
    } catch (e) {
      console.error(e);
    }
    // Upload full updated payload to Firestore so complete report snapshot & new expiry exist in Firestore
    uploadReportToFirestore(updatedLink).catch(e => console.warn('Firestore expiry sync warning:', e));
  };

  // Delete Link
  const handleDeleteLink = (linkToken: string) => {
    setDeleteTokenConfirm(linkToken);
  };

  const confirmDeleteLink = async () => {
    if (!deleteTokenConfirm) return;
    const linkToken = deleteTokenConfirm;
    setDeleteTokenConfirm(null);
    const token = localStorage.getItem("sms_auth_token");
    try {
      const res = await apiFetch("/api/admin/parent-reports/delete", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { "Authorization": `Bearer ${token}` } : {})
        },
        body: JSON.stringify({ token: linkToken })
      });
      if (res.ok) {
        setParentLinks(prev => prev.filter(l => l.token !== linkToken));
      }
    } catch (e) {
      console.error(e);
    }
    // Also delete document directly from Firestore
    deleteReportFromFirestore(linkToken).catch(e => console.warn(e));
  };

  // Save Link template in LocalStorage
  
  // Open edit modal for a link
  const handleOpenEditModal = (link: ParentLink) => {
    setEditingLink(link);
    setManualParentName(link.parentName);
    setManualSelectedStudentIds(link.studentIds || link.reports.map(r => r.studentId));
    const daysLeft = Math.max(1, Math.ceil((new Date(link.expiryDate).getTime() - Date.now()) / (24 * 60 * 60 * 1000)));
    setManualDurationDays(daysLeft);
    setModalStudentSearchQuery('');
    setShowAddModal(true);
  };

  // Close and reset modal state
  const handleCloseModal = () => {
    setShowAddModal(false);
    setEditingLink(null);
    setManualParentName('');
    setManualSelectedStudentIds([]);
    setManualDurationDays(30);
    setModalStudentSearchQuery('');
  };

  // Manual creation or editing of linked sibling portal
  const handleCreateManualLink = async () => {
    if (!manualParentName.trim() || manualSelectedStudentIds.length === 0) {
      alert('الرجاء إدخال اسم ولي الأمر واختيار طالب واحد على الأقل.');
      return;
    }

    const token = localStorage.getItem('sms_auth_token');
    const manualUuid = typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : (Math.random().toString(36).substring(2) + Date.now().toString(36));
    const parentToken = editingLink ? editingLink.token : ('rep_sib_' + manualUuid);
    const compiledSnapshots: ParentReportSnapshot[] = [];

    manualSelectedStudentIds.forEach(studentId => {
      const studentObj = students.find(s => s.id === studentId);
      if (studentObj) {
        compiledSnapshots.push(compileReportSnapshot(studentObj));
      }
    });

    try {
      const payload = {
        token: parentToken,
        parentName: manualParentName.trim(),
        studentIds: manualSelectedStudentIds,
        expiryDate: new Date(Date.now() + manualDurationDays * 24 * 60 * 60 * 1000).toISOString(),
        status: editingLink ? editingLink.status : 'active',
        clickCount: editingLink?.clickCount || 0,
        lastOpenedAt: editingLink?.lastOpenedAt,
        reports: compiledSnapshots
      };

      const endpoint = editingLink ? '/api/admin/parent-reports/update' : '/api/admin/parent-reports/create';

      const res = await apiFetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { 'Authorization': `Bearer ${token}` } : {})
        },
        body: JSON.stringify(payload)
      });

      if (res.ok) {
        // Auto-sync manual link to Firestore
        try {
          await uploadReportToFirestore(payload);
        } catch (fsErr) {
          console.warn('Auto Firestore sync warning:', fsErr);
        }

        if (editingLink) {
          alert('تم بنجاح تعديل وتحديث بيانات البوابة الرقمية ونشرها سحابياً.');
        } else {
          alert('تم بنجاح ربط الأبناء وإنشاء بوابة رقمية موحدة ونشرها سحابياً.');
        }
        setShowAddModal(false);
        setEditingLink(null);
        setManualParentName('');
        setManualSelectedStudentIds([]);
        fetchParentLinks();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const searchedLinks = parentLinks.filter(link => {
    const nameMatch = link.parentName?.toLowerCase().includes(searchQuery.toLowerCase()) || false;
    const tokenMatch = link.token?.toLowerCase().includes(searchQuery.toLowerCase()) || false;
    const studentMatch = link.reports?.some(r => r.studentName?.toLowerCase().includes(searchQuery.toLowerCase())) || false;
    return nameMatch || tokenMatch || studentMatch;
  });

  return (
    <div className="space-y-6 text-right relative" dir="rtl">
      {/* Toast Notification Banner for Firebase Sync */}
      <AnimatePresence>
        {syncToast && (
          <motion.div
            initial={{ opacity: 0, y: -20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -20, scale: 0.95 }}
            className={`fixed top-6 left-1/2 -translate-x-1/2 z-[100] px-6 py-3.5 rounded-2xl shadow-2xl font-black text-xs flex items-center gap-2.5 border ${
              syncToast.type === 'success' 
                ? 'bg-emerald-600 text-white border-emerald-400 shadow-emerald-200/50' 
                : 'bg-rose-600 text-white border-rose-400 shadow-rose-200/50'
            }`}
          >
            <Cloud size={18} className="animate-pulse" />
            <span>{syncToast.message}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Dynamic Sub-tab switcher and header action controls */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5 bg-slate-100/90 p-1.5 rounded-xl border border-slate-200/80 w-full">
        {/* Navigation Tabs */}
        <div className="flex items-center gap-1 bg-slate-200/60 p-1 rounded-lg w-full sm:w-auto">
          <button 
            onClick={() => setSubTab('generate')}
            className={`flex-1 sm:flex-initial px-3 py-1.5 rounded-md font-extrabold text-xs transition-all flex items-center justify-center gap-1.5 cursor-pointer ${subTab === 'generate' ? 'bg-white text-indigo-700 shadow-2xs' : 'text-slate-600 hover:text-slate-900'}`}
          >
            <Sparkles size={14} />
            <span>توليد التقارير الرقمية</span>
          </button>
          <button 
            onClick={() => setSubTab('manage')}
            className={`flex-1 sm:flex-initial px-3 py-1.5 rounded-md font-extrabold text-xs transition-all flex items-center justify-center gap-1.5 cursor-pointer ${subTab === 'manage' ? 'bg-white text-indigo-700 shadow-2xs' : 'text-slate-600 hover:text-slate-900'}`}
          >
            <Link size={14} />
            <span>إدارة الروابط والمدد</span>
          </button>
        </div>

        {/* Action Controls */}
        <div className="flex items-center justify-between sm:justify-end gap-2 w-full sm:w-auto">
          {/* Cloud Sync Status Icon */}
          <div 
            className={`p-1.5 rounded-lg border flex items-center justify-center transition-all shadow-2xs shrink-0 ${
              autoSyncEnabled && isOnline 
                ? 'bg-emerald-50 border-emerald-200 text-emerald-600 hover:bg-emerald-100' 
                : 'bg-rose-50 border-rose-200 text-rose-600 hover:bg-rose-100'
            }`}
            title={
              autoSyncEnabled && isOnline 
                ? 'المزامنة السحابية التلقائية مفعلة ومتصلة' 
                : !isOnline 
                ? 'غير متصل بالإنترنت - المزامنة متوقفة مؤقتاً' 
                : 'المزامنة السحابية التلقائية معطلة'
            }
          >
            <div className="relative flex items-center justify-center">
              <Cloud 
                size={16} 
                className={autoSyncEnabled && isOnline ? "text-emerald-500 animate-pulse" : "text-rose-500"} 
              />
              {(!autoSyncEnabled || !isOnline) && (
                <span className="absolute -top-1.5 -right-1.5 bg-rose-600 text-white rounded-full p-0.5 border border-white flex items-center justify-center shadow-xs">
                  <X size={9} strokeWidth={3} />
                </span>
              )}
            </div>
          </div>

          <button 
            onClick={() => setShowInAppPreviewModal(true)}
            className="flex-1 sm:flex-initial px-3 py-1.5 rounded-lg font-extrabold text-xs transition-all flex items-center justify-center gap-1.5 bg-amber-500 hover:bg-amber-600 text-white shadow-2xs active:scale-95 cursor-pointer whitespace-nowrap"
            title="معاينة شكل التقرير التفاعلي لولي الأمر ببيانات تجريبية داخل التطبيق"
          >
            <Eye size={14} />
            <span>معاينة التقرير</span>
          </button>

          <button 
            onClick={handleOpenPreview}
            className="p-1.5 rounded-lg font-bold text-xs transition-all bg-slate-200 hover:bg-slate-300 text-slate-700 shadow-2xs active:scale-95 cursor-pointer shrink-0"
            title="فتح المعاينة في تبويب جديد"
          >
            <ExternalLink size={14} />
          </button>
        </div>
      </div>

      <AnimatePresence mode="wait">
        {subTab === 'generate' ? (
          <motion.div 
            key="generate-view"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="bg-white rounded-xl border border-slate-200/80 shadow-2xs p-4 sm:p-5 space-y-4"
          >
            {/* Template Header */}
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 pb-3 border-b border-slate-100">
              <div>
                <h2 className="text-sm sm:text-base font-extrabold text-slate-800 flex items-center gap-1.5">
                  <Sparkles className="text-amber-500 shrink-0" size={18} />
                  <span>بوابة التقارير الرقمية التفاعلية</span>
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">توليد روابط تفاعلية لرسومات بيانية وتقارير ملونة لأولياء الأمور بدلاً من النصوص التقليدية.</p>
              </div>
              <div className="flex bg-slate-100/90 p-1 rounded-lg w-full sm:w-auto shrink-0">
                <button 
                  onClick={() => setReportType('weekly')}
                  className={`flex-1 sm:flex-initial px-3 py-1 rounded-md font-bold text-xs transition-all cursor-pointer ${reportType === 'weekly' ? 'bg-white text-indigo-700 shadow-2xs' : 'text-slate-600'}`}
                >تقرير أسبوعي</button>
                <button 
                  onClick={() => setReportType('monthly')}
                  className={`flex-1 sm:flex-initial px-3 py-1 rounded-md font-bold text-xs transition-all cursor-pointer ${reportType === 'monthly' ? 'bg-white text-indigo-700 shadow-2xs' : 'text-slate-600'}`}
                >تقرير شهري</button>
              </div>
            </div>

            {/* Filter and settings Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-600 block">اختيار الحلقة</label>
                <select 
                  value={selectedCircleId}
                  onChange={(e) => setSelectedCircleId(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200/80 px-3 py-2 rounded-lg font-bold focus:ring-2 focus:ring-indigo-500 transition-all outline-none text-xs"
                >
                  <option value="all">كل الحلقات</option>
                  {circles.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
              {reportType === 'weekly' && (
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-600 block">اختيار الأسبوع</label>
                  <select 
                    value={selectedWeek}
                    onChange={(e) => setSelectedWeek(Number(e.target.value))}
                    className="w-full bg-slate-50 border border-slate-200/80 px-3 py-2 rounded-lg font-bold focus:ring-2 focus:ring-indigo-500 transition-all outline-none text-xs"
                  >
                    <option value={1}>الأسبوع 1</option>
                    <option value={2}>الأسبوع 2</option>
                    <option value={3}>الأسبوع 3</option>
                    <option value={4}>الأسبوع 4</option>
                  </select>
                </div>
              )}
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-600 block">اختيار السنة</label>
                <select 
                  value={selectedYear}
                  onChange={(e) => setSelectedYear(Number(e.target.value))}
                  className="w-full bg-slate-50 border border-slate-200/80 px-3 py-2 rounded-lg font-bold focus:ring-2 focus:ring-indigo-500 transition-all outline-none text-xs"
                >
                  {Array.from({length: 5}).map((_, i) => {
                    const y = (activeTrackingYear ?? 1447) - i;
                    return <option key={y} value={y}>{y}</option>;
                  })}
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-600 block">اختيار الشهر القرآني</label>
                <select 
                  value={selectedMonth}
                  onChange={(e) => setSelectedMonth(Number(e.target.value))}
                  className="w-full bg-slate-50 border border-slate-200/80 px-3 py-2 rounded-lg font-bold focus:ring-2 focus:ring-indigo-500 transition-all outline-none text-xs"
                >
                  {['محرم', 'صفر', 'ربيع الأول', 'ربيع الآخر', 'جمادى الأولى', 'جمادى الآخرة', 'رجب', 'شعبان', 'رمضان', 'شوال', 'ذو القعدة', 'ذو الحجة'].map((m, i) => (
                    <option key={i} value={i}>{m}</option>
                  ))}
                </select>
              </div>
            </div>

            {/* Student selection */}
            <div className="border-t border-slate-100 pt-3">
              <div className="flex justify-between items-center mb-3">
                <div>
                  <h3 className="font-extrabold text-slate-800 text-xs">تحديد الطلاب المستهدفين للتقارير الرقمية ({selectedIds.length})</h3>
                  <p className="text-[11px] text-slate-400 font-medium">اختر الطلاب الذين ترغب في توليد وحفظ تقاريرهم على السيرفر كروابط.</p>
                </div>
                <button onClick={handleSelectAll} className="text-xs font-bold text-indigo-600 px-2.5 py-1 bg-indigo-50 hover:bg-indigo-100 rounded-md transition-all cursor-pointer">تحديد/إلغاء الكل</button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 max-h-[260px] overflow-y-auto p-1.5 border border-dashed border-slate-200/80 rounded-xl bg-slate-50/20">
                {filteredStudents.map(s => (
                  <div 
                    key={s.id}
                    onClick={() => setSelectedIds(prev => prev.includes(s.id) ? prev.filter(i => i !== s.id) : [...prev, s.id])}
                    className={`p-2.5 rounded-lg border transition-all cursor-pointer flex items-center gap-2.5 ${
                      selectedIds.includes(s.id) ? 'border-indigo-600 bg-indigo-50/70' : 'border-slate-200/70 hover:border-slate-300 bg-white'
                    }`}
                  >
                    <div className={`w-7 h-7 rounded-md flex items-center justify-center text-xs font-bold shrink-0 ${
                      selectedIds.includes(s.id) ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-600'
                    }`}>
                      {(s?.fullName || 'ط').charAt(0)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="text-xs font-extrabold text-slate-800 truncate">{s.fullName}</div>
                      <div className="text-[10px] text-slate-500 truncate">{s.period || 'غير محدد'}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-center gap-2.5 pt-1">
              <button
                disabled={selectedIds.length === 0 || isGenerating}
                onClick={handleGenerateDigitalReports}
                className={`flex-1 w-full py-2.5 rounded-lg font-extrabold text-xs flex items-center justify-center gap-2 transition-all ${
                  selectedIds.length > 0 && !isGenerating
                    ? 'bg-indigo-600 text-white hover:bg-indigo-700 shadow-2xs cursor-pointer' 
                    : 'bg-slate-100 text-slate-400 cursor-not-allowed opacity-80'
                }`}
              >
                {isGenerating ? (
                  <>
                    <Loader2 size={16} className="animate-spin text-indigo-600" />
                    <span>جاري توليد وحفظ التقارير الرقمية...</span>
                  </>
                ) : (
                  <>
                    <Sparkles size={16} />
                    <span>توليد وحفظ التقارير الرقمية للطلاب المحددين ({selectedIds.length})</span>
                  </>
                )}
              </button>

              <button
                onClick={handleExportToCsv}
                className="w-full sm:w-auto px-4 py-2.5 rounded-lg font-extrabold text-xs flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white transition-all shadow-2xs cursor-pointer whitespace-nowrap active:scale-95"
                title="تصدير بيانات تقارير الطلاب المحددين أو جميع طلاب القائمة بملف CSV بفواصل لكل طالب"
              >
                <FileSpreadsheet size={16} />
                <span>تحميل كـ CSV (سطر لكل طالب)</span>
              </button>
            </div>
          </motion.div>
        ) : (
          <motion.div 
            key="manage-view"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="space-y-4"
          >
            {/* Search, manual link, and cloud sync bar */}
            <div className="bg-white rounded-xl border border-slate-200/80 shadow-2xs p-3 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
              <div className="relative flex-1 w-full">
                <Search className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={15} />
                <input 
                  type="text"
                  placeholder="ابحث باسم ولي الأمر، الطالب، أو الرمز..."
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200/80 pr-10 pl-3 py-2 rounded-lg font-bold text-xs outline-none focus:bg-white focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 transition-all placeholder:text-slate-400"
                />
              </div>
              
              <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
                <button
                  onClick={handleExportLinksToCsv}
                  disabled={parentLinks.length === 0}
                  className="flex-1 sm:flex-initial px-3 py-2 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white rounded-lg text-xs font-extrabold transition-all shadow-2xs flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
                  title="تصدير قائمة روابط تقارير أولياء الأمور إلى ملف CSV"
                >
                  <FileSpreadsheet size={15} />
                  <span>تصدير CSV</span>
                </button>

                <button 
                  onClick={handleBulkSyncToFirestore}
                  disabled={bulkSyncing || loadingLinks || parentLinks.length === 0}
                  className="flex-1 sm:flex-initial px-3 py-2 bg-sky-600 hover:bg-sky-700 disabled:opacity-50 text-white rounded-lg text-xs font-extrabold transition-all shadow-2xs flex items-center justify-center gap-1.5 cursor-pointer"
                  title="نشر ومزامنة كافة التقارير مع قاعدة بيانات Firebase"
                >
                  <CloudUpload size={15} className={bulkSyncing ? "animate-bounce" : ""} />
                  <span className="whitespace-nowrap">{bulkSyncing ? "جاري المزامنة..." : "☁️ نشر الكل للسحابة"}</span>
                </button>

                <button 
                  onClick={fetchParentLinks}
                  className="p-2 bg-slate-50 hover:bg-slate-100 text-slate-600 rounded-lg border border-slate-200/80 transition-all flex items-center justify-center shrink-0 cursor-pointer"
                  title="تحديث القائمة"
                >
                  <RefreshCw size={15} className={loadingLinks ? "animate-spin" : ""} />
                </button>

                <button 
                  onClick={() => setShowAddModal(true)}
                  className="w-full sm:w-auto px-3 py-2 bg-amber-500 hover:bg-amber-600 text-white rounded-lg text-xs font-extrabold transition-all shadow-2xs flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <PlusCircle size={15} />
                  <span>ربط إخوة وبوابة جديدة</span>
                </button>
              </div>
            </div>

            {/* Links Data Table View */}
            {loadingLinks ? (
              <div className="bg-white rounded-xl border border-slate-200/80 shadow-2xs p-8 text-center">
                <Loader2 className="animate-spin text-indigo-600 mx-auto mb-3" size={32} />
                <p className="text-xs text-slate-500 font-bold">جاري تحميل وتحديث روابط أولياء الأمور من السيرفر...</p>
              </div>
            ) : searchedLinks.length === 0 ? (
              <div className="bg-white rounded-xl border border-slate-200/80 shadow-2xs p-8 text-center">
                <Info className="text-slate-300 mx-auto mb-3" size={36} />
                <h3 className="text-sm font-bold text-slate-800 mb-1">لا توجد روابط رقمية نشطة</h3>
                <p className="text-xs text-slate-400 font-semibold max-w-sm mx-auto leading-relaxed">
                  لم يتم العثور على أي روابط مولدة توافق المعايير. اذهب لتبويب "توليد التقارير" لإنشاء روابط جديدة لطلابك فوراً بلمح البصر.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {/* Data Table Container */}
                <div className="bg-white rounded-xl border border-slate-200/80 shadow-2xs overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full text-right text-xs">
                      <thead>
                        <tr className="border-b border-slate-100 bg-slate-50/90 font-extrabold text-slate-600 select-none">
                          <th className="px-3 py-2.5 w-8 text-center">
                            <input 
                              type="checkbox"
                              checked={selectedTokens.length === searchedLinks.length && searchedLinks.length > 0}
                              onChange={() => handleSelectAllTokens(searchedLinks)}
                              className="rounded text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                            />
                          </th>
                          <th className="px-3 py-2.5">اسم ولي الأمر</th>
                          <th className="px-3 py-2.5">الأبناء المرتبطون</th>
                          <th className="px-3 py-2.5">الحالة</th>
                          <th className="px-3 py-2.5">تاريخ الانتهاء</th>
                          <th className="px-3 py-2.5">المشاهدات والنشاط</th>
                          <th className="px-3 py-2.5 text-center">الإجراءات</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {searchedLinks.map(link => {
                          const isExpired = new Date(link.expiryDate) < new Date();
                          const isInactive = link.status === 'inactive';
                          const isSelected = selectedTokens.includes(link.token);

                          return (
                            <tr 
                              key={link.token}
                              className={`group transition-colors ${
                                isSelected ? 'bg-indigo-50/40' : 'hover:bg-slate-50/60'
                              }`}
                            >
                              {/* Selection Checkbox */}
                              <td className="px-3 py-2 text-center">
                                <input 
                                  type="checkbox"
                                  checked={isSelected}
                                  onChange={() => handleToggleSelectToken(link.token)}
                                  className="rounded text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                                />
                              </td>

                              {/* Parent Name & Token badge */}
                              <td className="px-3 py-2">
                                <div className="font-extrabold text-slate-800 text-xs">
                                  {link.parentName}
                                </div>
                                <div className="text-[9px] text-slate-400 font-mono mt-0.5">
                                  {link.token.substring(0, 16)}...
                                </div>
                              </td>

                              {/* Associated Students */}
                              <td className="px-3 py-2">
                                <div className="flex flex-wrap items-center gap-1 max-w-[200px]">
                                  {link.reports.slice(0, 2).map(r => (
                                    <span 
                                      key={r.studentId}
                                      className="bg-indigo-50 text-indigo-700 px-2 py-0.5 rounded-md text-[11px] font-bold border border-indigo-100/60 truncate max-w-[100px]"
                                      title={r.studentName}
                                    >
                                      {r.studentName}
                                    </span>
                                  ))}
                                  {link.reports.length > 2 && (
                                    <span 
                                      className="bg-amber-50 text-amber-800 border border-amber-200/80 px-1.5 py-0.5 rounded-md text-[10px] font-bold"
                                      title={link.reports.map(r => r.studentName).join("، ")}
                                    >
                                      +{link.reports.length - 2} ({link.reports.length})
                                    </span>
                                  )}
                                </div>
                              </td>

                              {/* Status Pill */}
                              <td className="px-3 py-2">
                                <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold inline-flex items-center gap-1 ${
                                  isInactive ? 'bg-slate-100 text-slate-500 border border-slate-200' :
                                  isExpired ? 'bg-rose-50 text-rose-600 border border-rose-100' : 'bg-emerald-50 text-emerald-700 border border-emerald-100'
                                }`}>
                                  <span className={`w-1.5 h-1.5 rounded-full ${
                                    isInactive ? 'bg-slate-400' : isExpired ? 'bg-rose-500' : 'bg-emerald-500'
                                  }`} />
                                  {isInactive ? 'معطل' : isExpired ? 'منتهي' : 'نشط'}
                                </span>
                              </td>

                              {/* Expiry Date */}
                              <td className="px-3 py-2 text-xs font-bold">
                                <div className="flex items-center gap-1 text-slate-600">
                                  <Clock size={12} className="text-slate-400 shrink-0" />
                                  <span className={isExpired ? "text-rose-600 font-extrabold" : ""}>
                                    {new Date(link.expiryDate).toLocaleDateString('ar-SA')}
                                  </span>
                                </div>
                              </td>

                              {/* Click Count & Activity Stats */}
                              <td className="px-3 py-2 text-xs">
                                <div className="space-y-0.5">
                                  <div className="flex items-center gap-1 text-indigo-700 font-bold" title="عدد مرات تصفح ولي الأمر للرابط">
                                    <Eye size={12} className="text-indigo-500 shrink-0" />
                                    <span>{link.clickCount || 0} زيارة</span>
                                  </div>
                                  <div className="flex items-center gap-1 text-[10px] font-semibold text-slate-400" title="آخر تاريخ ووقت لفتح الرابط">
                                    <Clock size={11} className="text-slate-400 shrink-0" />
                                    <span>{getRelativeTimeString(link.lastOpenedAt)}</span>
                                  </div>
                                </div>
                              </td>

                              {/* Action Buttons: Primary WhatsApp + Copy Link + Floating Dropdown Menu */}
                              <td className="px-3 py-2 relative">
                                <div className="flex items-center justify-center gap-1.5">
                                  {/* Primary WhatsApp Action */}
                                  <button 
                                    disabled={false}
                                    onClick={() => handleSendLinkToWaQueue(link)}
                                    className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-md text-[11px] font-bold transition-all shadow-2xs flex items-center gap-1 disabled:opacity-40 shrink-0 cursor-pointer"
                                    title="إرسال رابط التقرير عبر الواتساب"
                                  >
                                    <Send size={12} />
                                    <span>إرسال</span>
                                  </button>

                                  {/* Secondary Copy Link Action */}
                                  <button 
                                    onClick={() => handleCopyLink(link.token)}
                                    className={`px-2.5 py-1 rounded-md text-[11px] font-bold transition-all flex items-center gap-1 shrink-0 cursor-pointer ${
                                      copiedToken === link.token
                                        ? 'bg-emerald-500 text-white'
                                        : 'bg-indigo-50 text-indigo-700 hover:bg-indigo-100 border border-indigo-100'
                                    }`}
                                    title="نسخ رابط التقرير"
                                  >
                                    {copiedToken === link.token ? (
                                      <>
                                        <Check size={12} />
                                        <span>تم النسخ!</span>
                                      </>
                                    ) : (
                                      <>
                                        <Copy size={12} />
                                        <span>نسخ</span>
                                      </>
                                    )}
                                  </button>

                                  {/* More Options Trigger Button (3 vertical dots) */}
                                  <button 
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setOpenMenuToken(openMenuToken === link.token ? null : link.token);
                                    }}
                                    className={`p-1 rounded-md transition-all cursor-pointer ${
                                      openMenuToken === link.token
                                        ? 'bg-indigo-100 text-indigo-700 shadow-2xs'
                                        : 'text-slate-500 hover:text-slate-800 hover:bg-slate-100'
                                    }`}
                                    title="خيارات إضافية"
                                  >
                                    <MoreVertical size={15} />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Centered Modal for Options Menu */}
                <AnimatePresence>
                  {openMenuToken && (() => {
                    const activeLink = parentLinks.find(l => l.token === openMenuToken);
                    if (!activeLink) return null;
                    const isInactive = activeLink.status === 'inactive';

                    return (
                      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                        {/* Dim Backdrop */}
                        <motion.div 
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          exit={{ opacity: 0 }}
                          onClick={() => setOpenMenuToken(null)}
                          className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs"
                        />

                        {/* Centered Content Card */}
                        <motion.div 
                          initial={{ opacity: 0, scale: 0.95, y: 10 }}
                          animate={{ opacity: 1, scale: 1, y: 0 }}
                          exit={{ opacity: 0, scale: 0.95, y: 10 }}
                          transition={{ duration: 0.15, ease: "easeOut" }}
                          className="relative w-full max-w-sm bg-white rounded-3xl shadow-2xl border border-slate-100 overflow-hidden z-10 text-right p-5"
                        >
                          {/* Modal Header */}
                          <div className="border-b border-slate-100 pb-3 mb-4">
                            <div className="flex items-center justify-between">
                              <div>
                                <div className="text-[11px] font-bold text-indigo-600 mb-0.5">خيارات إضافية للتقرير</div>
                                <h3 className="text-sm font-black text-slate-800">{activeLink.parentName}</h3>
                              </div>
                              <button 
                                onClick={() => setOpenMenuToken(null)}
                                className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-xl transition-all"
                              >
                                <X size={18} />
                              </button>
                            </div>
                            
                            {/* Stats Badge Banner */}
                            <div className="mt-2.5 pt-2 border-t border-slate-100 flex items-center justify-between text-[11px] font-bold text-slate-600 bg-slate-50 px-3 py-1.5 rounded-xl">
                              <div className="flex items-center gap-1.5 text-indigo-700 font-black">
                                <Eye size={13} className="text-indigo-500" />
                                <span>{activeLink.clickCount || 0} زيارة</span>
                              </div>
                              <div className="flex items-center gap-1.5 text-slate-500">
                                <Clock size={12} className="text-slate-400" />
                                <span>آخر فتح: {getRelativeTimeString(activeLink.lastOpenedAt)}</span>
                              </div>
                            </div>
                          </div>

                          {/* Action Items List */}
                          <div className="space-y-2">
                            <a 
                              href={`${getPortalBaseUrl()}/?report=${activeLink.token}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              onClick={() => setOpenMenuToken(null)}
                              className="w-full px-3.5 py-2.5 text-xs font-bold text-slate-700 hover:bg-indigo-50 hover:text-indigo-700 rounded-2xl transition-all flex items-center justify-between group border border-slate-100 hover:border-indigo-100"
                            >
                              <span className="flex items-center gap-2.5">
                                <Eye size={16} className="text-indigo-600" />
                                <span>معاينة التقرير الرقمي</span>
                              </span>
                              <ExternalLink size={14} className="text-slate-400 group-hover:text-indigo-600" />
                            </a>

                            <button 
                              onClick={() => {
                                setOpenMenuToken(null);
                                handleOpenEditModal(activeLink);
                              }}
                              className="w-full px-3.5 py-2.5 text-xs font-bold text-slate-700 hover:bg-indigo-50 hover:text-indigo-700 rounded-2xl transition-all flex items-center justify-between group border border-slate-100 hover:border-indigo-100"
                            >
                              <span className="flex items-center gap-2.5">
                                <Edit size={16} className="text-indigo-600" />
                                <span>تعديل البيانات والأبناء المرتبطين</span>
                              </span>
                            </button>

                            <button 
                              onClick={() => {
                                setOpenMenuToken(null);
                                handleExtendExpiry(activeLink);
                              }}
                              className="w-full px-3.5 py-2.5 text-xs font-bold text-slate-700 hover:bg-amber-50 hover:text-amber-800 rounded-2xl transition-all flex items-center justify-between group border border-slate-100 hover:border-amber-100"
                            >
                              <span className="flex items-center gap-2.5">
                                <Calendar size={16} className="text-amber-500" />
                                <span>تمديد الصلاحية 30 يوماً</span>
                              </span>
                            </button>

                            <button 
                              disabled={syncingToken === activeLink.token}
                              onClick={() => {
                                setOpenMenuToken(null);
                                handleSyncLinkToFirestore(activeLink);
                              }}
                              className="w-full px-3.5 py-2.5 text-xs font-bold text-slate-700 hover:bg-sky-50 hover:text-sky-700 rounded-2xl transition-all flex items-center justify-between group border border-slate-100 hover:border-sky-100"
                            >
                              <span className="flex items-center gap-2.5">
                                <CloudUpload size={16} className="text-sky-500" />
                                <span>نشر للسحابة (Firebase Firestore)</span>
                              </span>
                            </button>

                            <button 
                              onClick={() => {
                                setOpenMenuToken(null);
                                handleToggleStatus(activeLink);
                              }}
                              className="w-full px-3.5 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-100 rounded-2xl transition-all flex items-center justify-between border border-slate-100"
                            >
                              <span className="flex items-center gap-2.5">
                                {isInactive ? <UserCheck size={16} className="text-emerald-600" /> : <UserX size={16} className="text-rose-600" />}
                                <span>{isInactive ? "تفعيل رابط التقرير" : "تعطيل رابط التقرير"}</span>
                              </span>
                            </button>

                            <div className="pt-2 border-t border-slate-100">
                              <button 
                                onClick={() => {
                                  setOpenMenuToken(null);
                                  handleDeleteLink(activeLink.token);
                                }}
                                className="w-full px-3.5 py-2.5 text-xs font-bold text-rose-600 hover:bg-rose-50 rounded-2xl transition-all flex items-center justify-between border border-rose-100"
                              >
                                <span className="flex items-center gap-2.5">
                                  <Trash2 size={16} className="text-rose-500" />
                                  <span>حذف الرابط نهائياً</span>
                                </span>
                              </button>
                            </div>
                          </div>
                        </motion.div>
                      </div>
                    );
                  })()}
                </AnimatePresence>

                {/* Sticky Bulk Action Toolbar when items are selected */}
                <AnimatePresence>
                  {selectedTokens.length > 0 && (
                    <motion.div 
                      initial={{ opacity: 0, y: 20, scale: 0.98 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 20, scale: 0.98 }}
                      className="sticky bottom-6 z-40 bg-slate-900/95 text-white backdrop-blur-md px-6 py-3.5 rounded-2xl shadow-2xl border border-slate-700/80 flex flex-wrap items-center justify-between gap-4"
                    >
                      <div className="flex items-center gap-3">
                        <span className="bg-indigo-500/30 text-indigo-200 border border-indigo-500/40 text-xs font-bold px-3 py-1 rounded-xl">
                          تم تحديد {selectedTokens.length} من أصل {searchedLinks.length}
                        </span>
                        <button 
                          onClick={() => setSelectedTokens([])}
                          className="text-xs font-bold text-slate-400 hover:text-white transition-colors underline decoration-slate-600 underline-offset-4"
                        >
                          إلغاء التحديد
                        </button>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <button 
                          disabled={false}
                          onClick={handleBulkSendWaSelected}
                          className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition-all shadow-sm flex items-center gap-1.5 disabled:opacity-50"
                        >
                          <Send size={14} />
                          <span>إرسال واتساب للمحددين</span>
                        </button>

                        <button 
                          disabled={bulkSyncing}
                          onClick={handleBulkSyncSelectedToFirestore}
                          className="px-3.5 py-2 bg-sky-600 hover:bg-sky-700 text-white rounded-xl text-xs font-bold transition-all shadow-sm flex items-center gap-1.5 disabled:opacity-50"
                        >
                          <CloudUpload size={14} className={bulkSyncing ? "animate-bounce" : ""} />
                          <span>☁️ نشر المحددين للسحابة</span>
                        </button>

                        <button 
                          onClick={handleBulkExtendSelectedExpiry}
                          className="px-3.5 py-2 bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-amber-200 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5"
                        >
                          <Calendar size={14} />
                          <span>تمديد 30 يوماً للمحددين</span>
                        </button>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Manual Linked Sibling Modal */}
      <AnimatePresence>
        {showAddModal && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center px-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={handleCloseModal}
              className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 15 }}
              className="relative w-full max-w-lg bg-white rounded-[2.5rem] shadow-2xl overflow-hidden border border-slate-100 text-right p-8"
            >
              <h3 className="text-xl font-black text-slate-800 mb-2">
                {editingLink ? 'تعديل البوابة الرقمية الموحدة لولي الأمر' : 'ربط الأبناء وإنشاء بوابة موحدة'}
              </h3>
              <p className="text-xs text-slate-400 font-semibold mb-6">
                {editingLink ? 'يمكنك تعديل اسم ولي الأمر، وتمديد الصلاحية، وإضافة أو إزالة الأبناء المرتبطين بهذه البوابة.' : 'يفيد هذا في ربط الإخوة معاً في رابط رقمي تفاعلي واحد لتسهيل المتابعة على ولي الأمر.'}
              </p>
              
              <div className="space-y-4 mb-8">
                <div className="space-y-2">
                  <label className="text-xs font-black text-slate-500 block">اسم ولي الأمر</label>
                  <input 
                    type="text"
                    placeholder="مثال: أبو أحمد محمد"
                    value={manualParentName}
                    onChange={e => setManualParentName(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 px-4 py-3 rounded-2xl font-bold text-sm outline-none focus:bg-white focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100 transition-all"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-black text-slate-500 block">مدة صلاحية الرابط (أيام متبقية/إجمالية)</label>
                  <input 
                    type="number"
                    value={manualDurationDays}
                    onChange={e => setManualDurationDays(Number(e.target.value))}
                    className="w-full bg-slate-50 border border-slate-200 px-4 py-3 rounded-2xl font-bold text-sm outline-none focus:bg-white focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100 transition-all text-center"
                  />
                </div>

                <div className="space-y-2">
                  {(() => {
                    const filteredModalStudents = students.filter(s => {
                      if (!modalStudentSearchQuery.trim()) return true;
                      const q = modalStudentSearchQuery.toLowerCase().trim();
                      const circleName = circles.find(c => c.id === s.circleId)?.name || '';
                      return s.fullName.toLowerCase().includes(q) || circleName.toLowerCase().includes(q);
                    });

                    return (
                      <>
                        <div className="flex items-center justify-between">
                          <label className="text-xs font-black text-slate-500">تحديد الطلاب المراد ربطهم ({manualSelectedStudentIds.length} محدد)</label>
                          {filteredModalStudents.length > 0 && (
                            <div className="flex items-center gap-2 text-[11px] font-bold">
                              <button 
                                type="button"
                                onClick={() => {
                                  const visibleIds = filteredModalStudents.map(s => s.id);
                                  setManualSelectedStudentIds(prev => Array.from(new Set([...prev, ...visibleIds])));
                                }}
                                className="text-indigo-600 hover:text-indigo-800 transition-colors"
                              >
                                تحديد الكل ({filteredModalStudents.length})
                              </button>
                              <span className="text-slate-300">|</span>
                              <button 
                                type="button"
                                onClick={() => setManualSelectedStudentIds([])}
                                className="text-slate-400 hover:text-slate-600 transition-colors"
                              >
                                إلغاء التحديد
                              </button>
                            </div>
                          )}
                        </div>

                        {/* Search Bar inside Modal */}
                        <div className="relative">
                          <Search size={14} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                          <input 
                            type="text"
                            placeholder="ابحث باسم الطالب أو اسم الحلقة..."
                            value={modalStudentSearchQuery}
                            onChange={e => setModalStudentSearchQuery(e.target.value)}
                            className="w-full bg-slate-50 border border-slate-200 pr-9 pl-8 py-2 rounded-xl text-xs font-bold outline-none focus:bg-white focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 transition-all placeholder:font-normal"
                          />
                          {modalStudentSearchQuery && (
                            <button 
                              type="button"
                              onClick={() => setModalStudentSearchQuery('')}
                              className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-0.5 rounded-lg"
                            >
                              <X size={13} />
                            </button>
                          )}
                        </div>

                        {/* Student List Checklist */}
                        <div className="border border-slate-200 rounded-2xl max-h-[170px] overflow-y-auto p-2 bg-slate-50 space-y-1.5">
                          {filteredModalStudents.length === 0 ? (
                            <div className="text-center py-6 text-xs text-slate-400 font-semibold">
                              لا توجد نتائج تطابق "{modalStudentSearchQuery}"
                            </div>
                          ) : (
                            filteredModalStudents.map(s => {
                              const circleName = circles.find(c => c.id === s.circleId)?.name;
                              const isChecked = manualSelectedStudentIds.includes(s.id);
                              return (
                                <label 
                                  key={s.id} 
                                  className={`flex items-center justify-between p-2 rounded-xl border cursor-pointer transition-all ${
                                    isChecked 
                                      ? 'bg-indigo-50/70 border-indigo-200 text-indigo-900 font-bold' 
                                      : 'bg-white border-slate-100 hover:bg-slate-100/60 text-slate-700'
                                  }`}
                                >
                                  <div className="flex items-center gap-2.5">
                                    <input 
                                      type="checkbox"
                                      checked={isChecked}
                                      onChange={e => {
                                        if (e.target.checked) setManualSelectedStudentIds(prev => [...prev, s.id]);
                                        else setManualSelectedStudentIds(prev => prev.filter(id => id !== s.id));
                                      }}
                                      className="rounded text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                                    />
                                    <span className="text-xs font-bold">{s.fullName}</span>
                                  </div>
                                  {circleName && (
                                    <span className="text-[10px] bg-slate-100 text-slate-500 px-2 py-0.5 rounded-md font-medium shrink-0">
                                      {circleName}
                                    </span>
                                  )}
                                </label>
                              );
                            })
                          )}
                        </div>
                      </>
                    );
                  })()}
                </div>
              </div>

              <div className="flex gap-2">
                <button 
                  onClick={handleCreateManualLink}
                  className="flex-1 py-3.5 bg-indigo-600 hover:bg-indigo-700 active:bg-indigo-800 text-white rounded-2xl text-xs font-black transition-all shadow-md"
                >
                  {editingLink ? 'حفظ وتحديث التغييرات' : 'تأكيد الربط والتوليد'}
                </button>
                <button 
                  onClick={handleCloseModal}
                  className="flex-1 py-3.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-2xl text-xs font-black transition-all border border-slate-200"
                >
                  إلغاء
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
      <ConfirmDialog
        isOpen={!!deleteTokenConfirm}
        onClose={() => setDeleteTokenConfirm(null)}
        onConfirm={confirmDeleteLink}
        title="تأكيد الحذف"
        message="هل أنت متأكد من حذف هذا الرابط التقريري الرقمي نهائياً من السيرفر؟"
        confirmText="نعم، احذفه"
      />

      {/* Fullscreen In-App Preview Modal */}
      <AnimatePresence>
        {showInAppPreviewModal && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[999] bg-slate-900/90 backdrop-blur-md overflow-y-auto"
            dir="rtl"
          >
            {/* Sticky Close Header */}
            <div className="sticky top-0 z-50 bg-slate-900/95 border-b border-slate-800 px-6 py-4 flex items-center justify-between shadow-lg text-white">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-amber-500/20 border border-amber-500/30 flex items-center justify-center">
                  <Eye className="text-amber-400" size={20} />
                </div>
                <div>
                  <h3 className="font-black text-sm text-white">معاينة تجريبية لشاشة ولي الأمر</h3>
                  <p className="text-xs text-slate-400">تستعرض هذه الشاشة التصميم الفعلي لـ ParentReportView.tsx ببيانات افتراضية بدون تعديل القاعدة</p>
                </div>
              </div>
              <button 
                onClick={() => setShowInAppPreviewModal(false)}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-700 active:bg-rose-800 text-white rounded-xl text-xs font-black transition-all flex items-center gap-2 shadow-sm"
              >
                <X size={16} />
                <span>إغلاق المعاينة</span>
              </button>
            </div>

            {/* Embedded Parent Portal Component */}
            <div className="min-h-screen bg-[#f8fafc]">
              <ParentReportView token="demo" />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
