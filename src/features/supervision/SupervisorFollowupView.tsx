/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * @module src/features/supervision/SupervisorFollowupView
 * شاشة "متابعة المشرف" بتجربتين مخصصتين:
 * - الكمبيوتر (>= 768px): شريط تحكم نحيف + شريط مؤشرات مسطّح من 4 أعمدة + تبويبات سطرية + جداول سريعة المسح + لوحة تفاصيل جانبية (Side Drawer).
 * - الجوال (< 768px): شريط علوي مدمج لتقليب التاريخ وزر الفلاتر السفلية + شريط مؤشرات أفقي قابل للسحب + قوائم لمسية من سطرين + نافذة تفاصيل سفلية (Bottom Sheet).
 * جميع الأرقام والنسب تأتي مباشرة من المحرك الموحد عبر useSupervisorFollowupData دون أي محرك حسابي جديد.
 */

import React, { useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  ClipboardCopy,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import type {
  AcademicCycle,
  AttendanceRecord,
  Circle,
  CycleWeek,
  HolidayEntry,
  Student,
  Teacher,
  TeacherAttendanceRecord,
} from '../../types';
import { formatLocalDate } from '../../core/engines/calendar';
import { useCircleSettings } from '../../context/CircleSettingsContext';
import { useSupervisorFollowupData } from './hooks/useSupervisorFollowupData';
import { useIsDesktopViewport } from './hooks/useIsDesktopViewport';
import { SupervisorCirclesTab } from './components/SupervisorCirclesTab';
import { SupervisorProgressTab } from './components/SupervisorProgressTab';
import { SupervisorStrugglingTab } from './components/SupervisorStrugglingTab';
import { SupervisorNotesTab } from './components/SupervisorNotesTab';
import { MobileFilterSheet } from './components/MobileFilterSheet';
import {
  SupervisorDetailOverlay,
  type SupervisorDetailTarget,
} from './components/SupervisorDetailOverlay';
import type {
  DeficitDisplayUnit,
  SupervisionScope,
  SupervisionTab,
  SupervisorCircleRow,
  SupervisorNoteItem,
  SupervisorStudentRow,
} from './types';

export interface SupervisorReturnSnapshot {
  scope: SupervisionScope;
  selectedDate: string;
  selectedCircleId: string;
  activeTab: SupervisionTab;
  unit: DeficitDisplayUnit;
  searchQuery: string;
  scrollY: number;
}

export interface SupervisorFollowupViewProps {
  students: Student[];
  circles: Circle[];
  teachers: Teacher[];
  attendanceRecords: AttendanceRecord[];
  teacherRecords: TeacherAttendanceRecord[];
  activeCycle?: AcademicCycle | null;
  activeCycleWeeks?: CycleWeek[];
  holidays?: HolidayEntry[];
  trackingYear?: number;
  trackingMonth?: number;
  academicMonthStartDate?: string;
  manualTrackingEnabled?: boolean;
  onOpenStudentProfile: (student: Student) => void;
  onOpenStudentSheet: (student: Student) => void;
  onOpenStudentNotes?: (student: Student) => void;
  onUpdateStudent?: (student: Student) => void;
  initialReturnSnapshot?: SupervisorReturnSnapshot | null;
  onSaveReturnSnapshot?: (snapshot: SupervisorReturnSnapshot) => void;
  onConsumeReturnSnapshot?: () => void;
}

type DetailSelection =
  | { type: 'circle'; id: string }
  | { type: 'student'; id: string }
  | null;

function shiftIsoDate(isoDate: string, deltaDays: number): string {
  const parts = isoDate.split('-').map(Number);
  if (parts.length !== 3 || parts.some((n) => Number.isNaN(n))) return isoDate;
  const d = new Date(parts[0], parts[1] - 1, parts[2]);
  d.setDate(d.getDate() + deltaDays);
  return formatLocalDate(d);
}

function formatArabicShortDate(isoDate: string, todayIso: string): string {
  if (isoDate === todayIso) return 'اليوم';
  const yesterdayIso = shiftIsoDate(todayIso, -1);
  if (isoDate === yesterdayIso) return 'أمس';
  const parts = isoDate.split('-').map(Number);
  if (parts.length !== 3 || parts.some((n) => Number.isNaN(n))) return isoDate;
  const d = new Date(parts[0], parts[1] - 1, parts[2]);
  return d.toLocaleDateString('ar-SA', { weekday: 'short', day: 'numeric', month: 'short' });
}

export const SupervisorFollowupView: React.FC<SupervisorFollowupViewProps> = ({
  students,
  circles,
  teachers,
  attendanceRecords,
  teacherRecords,
  activeCycle,
  activeCycleWeeks,
  holidays = [],
  trackingYear,
  trackingMonth,
  academicMonthStartDate,
  manualTrackingEnabled,
  onOpenStudentProfile,
  onOpenStudentSheet,
  onOpenStudentNotes,
  onUpdateStudent,
  initialReturnSnapshot,
  onSaveReturnSnapshot,
  onConsumeReturnSnapshot,
}) => {
  const isDesktop = useIsDesktopViewport();
  const {
    settings: globalCircleSettings,
    getCircleTracks,
    getCircleGeneralSettings,
  } = useCircleSettings();

  const todayIso = useMemo(() => formatLocalDate(new Date()), []);

  const [scope, setScope] = useState<SupervisionScope>(
    () => initialReturnSnapshot?.scope ?? 'daily',
  );
  const [selectedDate, setSelectedDate] = useState<string>(
    () => initialReturnSnapshot?.selectedDate ?? todayIso,
  );
  const [selectedCircleId, setSelectedCircleId] = useState<string>(
    () => initialReturnSnapshot?.selectedCircleId ?? 'all',
  );
  const [activeTab, setActiveTab] = useState<SupervisionTab>(
    () => initialReturnSnapshot?.activeTab ?? 'circles',
  );
  const [unit, setUnit] = useState<DeficitDisplayUnit>(
    () => initialReturnSnapshot?.unit ?? 'both',
  );
  const [searchQuery, setSearchQuery] = useState<string>(
    () => initialReturnSnapshot?.searchQuery ?? '',
  );
  const deferredSearch = useDeferredValue(searchQuery);
  const [copiedReport, setCopiedReport] = useState<boolean>(false);
  const [isMobileFilterOpen, setIsMobileFilterOpen] = useState<boolean>(false);
  const [detailSelection, setDetailSelection] = useState<DetailSelection>(null);

  const restoredScrollRef = useRef(false);
  useEffect(() => {
    if (!initialReturnSnapshot || restoredScrollRef.current) return;
    restoredScrollRef.current = true;
    const targetY = initialReturnSnapshot.scrollY || 0;
    onConsumeReturnSnapshot?.();
    if (targetY > 0 && typeof window !== 'undefined') {
      const rafId = window.requestAnimationFrame(() => {
        window.scrollTo({ top: targetY, behavior: 'auto' });
      });
      return () => window.cancelAnimationFrame(rafId);
    }
  }, [initialReturnSnapshot, onConsumeReturnSnapshot]);

  const {
    circleRows,
    allCircles,
    studentRows,
    strugglingRows,
    notes,
    summary,
    noteWindow,
  } = useSupervisorFollowupData({
    students,
    circles,
    teachers,
    attendanceRecords,
    teacherRecords,
    activeCycle,
    activeCycleWeeks,
    holidays,
    trackingYear,
    trackingMonth,
    academicMonthStartDate,
    globalCircleSettings,
    getCircleTracks,
    getCircleGeneralSettings,
    manualTrackingEnabled,
    scope,
    selectedDate,
    selectedCircleId,
  });

  const q = deferredSearch.trim().toLowerCase();

  const filteredCircleRows = useMemo(() => {
    if (!q) return circleRows;
    return circleRows.filter(
      (c) =>
        (c.circle.name || '').toLowerCase().includes(q) ||
        (c.teacher?.fullName || '').toLowerCase().includes(q),
    );
  }, [circleRows, q]);

  const filteredStudentRows = useMemo(() => {
    if (!q) return studentRows;
    return studentRows.filter(
      (r) =>
        (r.student.fullName || '').toLowerCase().includes(q) ||
        (r.circleName || '').toLowerCase().includes(q) ||
        (r.teacherName || '').toLowerCase().includes(q),
    );
  }, [studentRows, q]);

  const filteredStrugglingRows = useMemo(() => {
    if (!q) return strugglingRows;
    return strugglingRows.filter(
      (r) =>
        (r.student.fullName || '').toLowerCase().includes(q) ||
        (r.circleName || '').toLowerCase().includes(q) ||
        (r.teacherName || '').toLowerCase().includes(q),
    );
  }, [strugglingRows, q]);

  const filteredNotes = useMemo(() => {
    if (!q) return notes;
    return notes.filter(
      (n) =>
        (n.student.fullName || '').toLowerCase().includes(q) ||
        (n.circleName || '').toLowerCase().includes(q) ||
        (n.teacherName || '').toLowerCase().includes(q) ||
        (n.title || '').toLowerCase().includes(q) ||
        (n.body || '').toLowerCase().includes(q),
    );
  }, [notes, q]);

  // ربط لوحة التفاصيل بالبيانات الحية لمنع أي بيانات قديمة عند تغيير التاريخ
  const detailTarget: SupervisorDetailTarget = useMemo(() => {
    if (!detailSelection) return null;
    if (detailSelection.type === 'circle') {
      const found = circleRows.find((c) => c.circle.id === detailSelection.id);
      return found ? { type: 'circle', data: found } : null;
    }
    const found = studentRows.find((s) => s.student.id === detailSelection.id);
    return found ? { type: 'student', data: found } : null;
  }, [detailSelection, circleRows, studentRows]);

  const handleInspectCircle = useCallback((row: SupervisorCircleRow) => {
    setDetailSelection({ type: 'circle', id: row.circle.id });
  }, []);

  const handleInspectStudent = useCallback((row: SupervisorStudentRow) => {
    setDetailSelection({ type: 'student', id: row.student.id });
  }, []);

  const handleFilterByCircle = useCallback((circleId: string) => {
    setSelectedCircleId(circleId);
    setActiveTab('progress');
  }, []);

  const handleSelectTab = useCallback((nextTab: SupervisionTab) => {
    if (nextTab === 'circles') {
      setSelectedCircleId('all');
    }
    setActiveTab(nextTab);
  }, []);

  const captureReturnSnapshot = useCallback(() => {
    onSaveReturnSnapshot?.({
      scope,
      selectedDate,
      selectedCircleId,
      activeTab,
      unit,
      searchQuery,
      scrollY: typeof window !== 'undefined' ? window.scrollY : 0,
    });
  }, [
    onSaveReturnSnapshot,
    scope,
    selectedDate,
    selectedCircleId,
    activeTab,
    unit,
    searchQuery,
  ]);

  const handleOpenStudentProfileWithReturn = useCallback(
    (student: Student) => {
      captureReturnSnapshot();
      onOpenStudentProfile(student);
    },
    [captureReturnSnapshot, onOpenStudentProfile],
  );

  const handleOpenStudentSheetWithReturn = useCallback(
    (student: Student) => {
      captureReturnSnapshot();
      onOpenStudentSheet(student);
    },
    [captureReturnSnapshot, onOpenStudentSheet],
  );

  const handleOpenStudentNotesWithReturn = useCallback(
    (student: Student) => {
      captureReturnSnapshot();
      if (onOpenStudentNotes) {
        onOpenStudentNotes(student);
      } else {
        onOpenStudentProfile(student);
      }
    },
    [captureReturnSnapshot, onOpenStudentNotes, onOpenStudentProfile],
  );

  const handleMarkNoteHandled = useCallback(
    (note: SupervisorNoteItem) => {
      if (!onUpdateStudent || !note.rawNoteId) return;
      const targetStudent = students.find((s) => s.id === note.student.id) || note.student;
      const nowIso = new Date().toISOString();

      if (note.source === 'behavior') {
        const updatedNotes = (targetStudent.behaviorNotes || []).map((b) =>
          b.id === note.rawNoteId ? { ...b, handled: true, handledAt: nowIso } : b,
        );
        onUpdateStudent({ ...targetStudent, behaviorNotes: updatedNotes });
      } else if (note.source === 'mushaf') {
        const updatedMushafNotes = (targetStudent.mushafNotes || []).map((m) =>
          m.id === note.rawNoteId ? { ...m, handled: true, handledAt: nowIso } : m,
        );
        onUpdateStudent({ ...targetStudent, mushafNotes: updatedMushafNotes });
      }
    },
    [onUpdateStudent, students],
  );

  const handleResetFilters = useCallback(() => {
    setScope('daily');
    setSelectedDate(todayIso);
    setSelectedCircleId('all');
    setSearchQuery('');
    setUnit('both');
  }, [todayIso]);

  const handleCopySummary = useCallback(async () => {
    const scopeLabel =
      scope === 'daily'
        ? `تاريخ ${selectedDate}`
        : scope === 'week'
          ? `الأسبوع (${noteWindow.startDate} إلى ${noteWindow.endDate})`
          : activeCycle?.name || 'الدورة الحالية';
    const circleLabel =
      selectedCircleId === 'all'
        ? 'جميع الحلقات'
        : allCircles.find((c) => c.id === selectedCircleId)?.name || 'حلقة محددة';

    const lines: string[] = [
      `ملخص متابعة المشرف — ${scopeLabel}`,
      `الحلقة: ${circleLabel}`,
      ``,
      `المعلمون: حضور ${summary.teachersPresent} · تأخر ${summary.teachersLate} · غياب ${summary.teachersAbsent} · غير محضّر ${summary.teachersUnrecorded}`,
      `رصد الحضور: ${summary.attendanceRecordingPct}% (${summary.attendanceRecordedCount}/${summary.totalStudents})`,
      `حاضر ${summary.presentCount} · متأخر ${summary.lateCount} · غائب ${summary.absentCount} · بعذر ${summary.excusedCount}`,
      `رصد المقرر: ${summary.recitationRecordingPct}% (${summary.recitationRecordedCount}/${summary.recitationEligibleCount || summary.totalStudents})`,
      ``,
      `الأوجه المنجزة مقابل المتوقعة:`,
      `- الحفظ: ${summary.memCompletedPages} من ${summary.memExpectedPages} وجه`,
      `- التراكمي: ${summary.cumCompletedPages} من ${summary.cumExpectedPages} وجه`,
      `- المراجعة: ${summary.revCompletedPages} من ${summary.revExpectedPages} وجه`,
      ``,
      `المتعثرون: ${summary.strugglingStudentsCount} طالب (إجمالي العجز: ${summary.totalDeficitPages} وجه / ${summary.totalDeficitLines} سطر)`,
      `ملاحظات المعلمين: ${summary.totalNotesCount} ملاحظة`,
    ];

    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      setCopiedReport(true);
      setTimeout(() => setCopiedReport(false), 2500);
    } catch {
      // ignore clipboard errors
    }
  }, [
    scope,
    selectedDate,
    noteWindow,
    activeCycle,
    selectedCircleId,
    allCircles,
    summary,
  ]);

  const activeFiltersCount =
    (selectedCircleId !== 'all' ? 1 : 0) +
    (searchQuery.trim() ? 1 : 0) +
    (scope !== 'daily' ? 1 : 0) +
    (unit !== 'both' ? 1 : 0);

  const selectedCircleName =
    selectedCircleId !== 'all'
      ? allCircles.find((c) => c.id === selectedCircleId)?.name
      : undefined;

  const periodCaption =
    scope === 'daily'
      ? formatArabicShortDate(selectedDate, todayIso)
      : scope === 'week'
        ? 'هذا الأسبوع'
        : activeCycle?.name || 'الدورة الحالية';

  const kpiItems: Array<{
    id: string;
    label: string;
    value: string;
    sub: string;
    tone: string;
    targetTab: SupervisionTab;
  }> = [
    {
      id: 'teachers',
      label: 'تحضير المعلمين',
      value: `${summary.teachersPresent + summary.teachersLate} / ${summary.totalTeachers}`,
      sub: `غائب ${summary.teachersAbsent} · غير محضّر ${summary.teachersUnrecorded}`,
      tone: 'text-slate-900',
      targetTab: 'circles',
    },
    {
      id: 'attendance',
      label: 'رصد الحضور',
      value: `${summary.attendanceRecordingPct}%`,
      sub: `حاضر ${summary.presentCount} · متأخر ${summary.lateCount} · غائب ${summary.absentCount}`,
      tone: 'text-[#064E3B]',
      targetTab: 'circles',
    },
    {
      id: 'recitation',
      label: 'رصد المقرر',
      value: `${summary.recitationRecordingPct}%`,
      sub:
        summary.presentNoRecitationCount > 0
          ? `${summary.presentNoRecitationCount} حاضر بلا تسميع`
          : `رُصد ${summary.recitationRecordedCount} طالب`,
      tone: 'text-[#064E3B]',
      targetTab: 'progress',
    },
    {
      id: 'struggling',
      label: 'المتعثرون',
      value: `${summary.strugglingStudentsCount}`,
      sub:
        unit === 'lines'
          ? `عجز ${summary.totalDeficitLines} سطر`
          : `عجز ${summary.totalDeficitPages} وجه`,
      tone: summary.strugglingStudentsCount > 0 ? 'text-rose-700' : 'text-[#064E3B]',
      targetTab: 'struggling',
    },
  ];

  const tabs: Array<{
    id: SupervisionTab;
    desktopLabel: string;
    mobileLabel: string;
    count: number;
  }> = [
    {
      id: 'circles',
      desktopLabel: 'الحلقات',
      mobileLabel: 'الحلقات',
      count:
        selectedCircleId !== 'all' && activeTab !== 'circles'
          ? allCircles.length
          : filteredCircleRows.length,
    },
    {
      id: 'progress',
      desktopLabel: 'متابعة التقدم',
      mobileLabel: 'التقدم',
      count: filteredStudentRows.length,
    },
    {
      id: 'struggling',
      desktopLabel: 'المتعثرون',
      mobileLabel: 'المتعثرون',
      count: filteredStrugglingRows.length,
    },
    {
      id: 'notes',
      desktopLabel: 'ملاحظات المعلمين',
      mobileLabel: 'الملاحظات',
      count: filteredNotes.length,
    },
  ];

  return (
    <div className="space-y-4 animate-in fade-in duration-200" dir="rtl">
      {/* 1. الرأس وأدوات التحكم — تجربة مختلفة كلياً للكمبيوتر عن الجوال */}
      {isDesktop ? (
        <header className="bg-white rounded-2xl border border-slate-200/90 px-4 py-3.5 space-y-3">
          {/* الصف العلوي: العنوان + النطاق + تقليب التاريخ + نسخ الملخص */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-baseline gap-2.5 min-w-0">
              <h2 className="text-lg font-black text-slate-900">متابعة المشرف</h2>
              <span className="text-xs font-mono font-bold text-slate-500">
                {scope === 'daily'
                  ? selectedDate
                  : scope === 'week'
                    ? `${noteWindow.startDate} ← ${noteWindow.endDate}`
                    : activeCycle?.name || 'الدورة الحالية'}
              </span>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              {/* اختيار النطاق */}
              <div className="inline-flex items-center rounded-xl bg-slate-100 p-0.5 border border-slate-200/70">
                {(
                  [
                    { id: 'daily', label: 'يومي' },
                    { id: 'week', label: 'أسبوعي' },
                    { id: 'cycle', label: 'الدورة' },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setScope(item.id)}
                    className={`h-8 px-3 rounded-lg text-xs font-black transition-colors cursor-pointer ${
                      scope === item.id
                        ? 'bg-white text-[#064E3B] shadow-2xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>

              {/* مقلّب التاريخ */}
              {scope !== 'cycle' && (
                <div className="inline-flex items-center rounded-xl border border-slate-200 bg-[#FAF9F6] h-9 px-1 gap-0.5">
                  <button
                    type="button"
                    onClick={() => setSelectedDate((prev) => shiftIsoDate(prev, -1))}
                    aria-label="اليوم السابق"
                    className="w-7 h-7 rounded-lg text-slate-600 hover:bg-white hover:text-[#064E3B] flex items-center justify-center cursor-pointer transition-colors"
                  >
                    <ChevronRight size={15} />
                  </button>
                  <input
                    type="date"
                    value={selectedDate}
                    onChange={(e) => {
                      if (e.target.value) setSelectedDate(e.target.value);
                    }}
                    aria-label="تاريخ المتابعة"
                    className="bg-transparent text-xs font-mono font-bold text-slate-800 outline-none px-1 cursor-pointer"
                  />
                  <button
                    type="button"
                    onClick={() => setSelectedDate((prev) => shiftIsoDate(prev, 1))}
                    aria-label="اليوم التالي"
                    className="w-7 h-7 rounded-lg text-slate-600 hover:bg-white hover:text-[#064E3B] flex items-center justify-center cursor-pointer transition-colors"
                  >
                    <ChevronLeft size={15} />
                  </button>
                  {selectedDate !== todayIso && (
                    <button
                      type="button"
                      onClick={() => setSelectedDate(todayIso)}
                      className="text-[11px] font-black text-[#064E3B] hover:underline px-2 cursor-pointer"
                    >
                      اليوم
                    </button>
                  )}
                </div>
              )}

              {/* نسخ الملخص */}
              <button
                type="button"
                onClick={handleCopySummary}
                className="h-9 px-3.5 rounded-xl bg-[#064E3B] hover:bg-emerald-900 text-white text-xs font-black inline-flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                {copiedReport ? <Check size={14} /> : <ClipboardCopy size={14} />}
                <span>{copiedReport ? 'تم النسخ' : 'نسخ الملخص'}</span>
              </button>
            </div>
          </div>

          {/* الصف الثاني: بحث + حلقة + وحدة العرض */}
          <div className="flex items-center gap-2.5 pt-2.5 border-t border-slate-100">
            <div className="relative flex-1 max-w-sm">
              <Search
                size={15}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="بحث بالطالب أو المعلم أو الحلقة..."
                className="w-full h-9 pr-9 pl-8 rounded-xl bg-[#FAF9F6] border border-slate-200 text-xs font-medium text-slate-900 outline-none focus:border-[#064E3B] focus:bg-white transition-colors"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="مسح البحث"
                  className="absolute left-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                >
                  <X size={14} />
                </button>
              )}
            </div>

            <select
              value={selectedCircleId}
              onChange={(e) => setSelectedCircleId(e.target.value)}
              aria-label="تصفية حسب الحلقة"
              className="h-9 px-3 rounded-xl bg-[#FAF9F6] border border-slate-200 text-xs font-bold text-slate-800 outline-none focus:border-[#064E3B] cursor-pointer max-w-[220px]"
            >
              <option value="all">جميع الحلقات ({allCircles.length})</option>
              {allCircles.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>

            <div className="ms-auto inline-flex items-center rounded-xl bg-slate-100 p-0.5 border border-slate-200/70">
              {(
                [
                  { id: 'both', label: 'أوجه وأسطر' },
                  { id: 'pages', label: 'أوجه' },
                  { id: 'lines', label: 'أسطر' },
                ] as const
              ).map((u) => (
                <button
                  key={u.id}
                  type="button"
                  onClick={() => setUnit(u.id)}
                  className={`h-7 px-2.5 rounded-lg text-[11px] font-bold transition-colors cursor-pointer ${
                    unit === u.id
                      ? 'bg-white text-[#064E3B] shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {u.label}
                </button>
              ))}
            </div>
          </div>
        </header>
      ) : (
        /* رأس الجوال المدمج: صف واحد فقط لتوفير الشاشة وتقليب التاريخ بيد واحدة */
        <header className="space-y-2">
          <div className="bg-white rounded-2xl border border-slate-200/90 p-1.5 flex items-center justify-between gap-1.5">
            {scope !== 'cycle' ? (
              <div className="flex items-center gap-0.5 flex-1 min-w-0">
                <button
                  type="button"
                  onClick={() => setSelectedDate((prev) => shiftIsoDate(prev, -1))}
                  aria-label="اليوم السابق"
                  className="min-w-[44px] min-h-[44px] rounded-xl text-slate-600 active:bg-slate-100 flex items-center justify-center cursor-pointer shrink-0"
                >
                  <ChevronRight size={18} />
                </button>
                <button
                  type="button"
                  onClick={() => setIsMobileFilterOpen(true)}
                  className="flex-1 min-w-0 min-h-[44px] px-2 rounded-xl active:bg-slate-50 text-center cursor-pointer"
                >
                  <div className="text-sm font-black text-slate-900 truncate">
                    {periodCaption}
                  </div>
                  <div className="text-[11px] font-mono text-slate-500 truncate">
                    {scope === 'daily'
                      ? selectedDate
                      : `${noteWindow.startDate} ← ${noteWindow.endDate}`}
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedDate((prev) => shiftIsoDate(prev, 1))}
                  aria-label="اليوم التالي"
                  className="min-w-[44px] min-h-[44px] rounded-xl text-slate-600 active:bg-slate-100 flex items-center justify-center cursor-pointer shrink-0"
                >
                  <ChevronLeft size={18} />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setIsMobileFilterOpen(true)}
                className="flex-1 min-w-0 min-h-[44px] px-3 text-start cursor-pointer"
              >
                <div className="text-sm font-black text-slate-900 truncate">
                  {activeCycle?.name || 'الدورة الحالية'}
                </div>
                <div className="text-[11px] font-medium text-slate-500">نطاق الدورة الكاملة</div>
              </button>
            )}

            <button
              type="button"
              onClick={() => setIsMobileFilterOpen(true)}
              aria-label="خيارات التصفية"
              className={`min-w-[44px] min-h-[44px] px-3 rounded-xl border text-xs font-black inline-flex items-center justify-center gap-1.5 shrink-0 cursor-pointer transition-colors ${
                activeFiltersCount > 0
                  ? 'border-[#064E3B] bg-emerald-50/70 text-[#064E3B]'
                  : 'border-slate-200 bg-[#FAF9F6] text-slate-700'
              }`}
            >
              <SlidersHorizontal size={16} />
              {activeFiltersCount > 0 && (
                <span className="font-mono text-[11px]">{activeFiltersCount}</span>
              )}
            </button>

            <button
              type="button"
              onClick={handleCopySummary}
              aria-label="نسخ ملخص المتابعة"
              className="min-w-[44px] min-h-[44px] rounded-xl bg-[#064E3B] active:bg-emerald-900 text-white flex items-center justify-center shrink-0 cursor-pointer"
            >
              {copiedReport ? <Check size={17} /> : <ClipboardCopy size={17} />}
            </button>
          </div>

          {/* سطر سياق خفيف يظهر فقط عند تفعيل فلتر حلقة أو بحث */}
          {(selectedCircleName || searchQuery.trim()) && (
            <div className="flex items-center justify-between gap-2 px-1 text-xs text-slate-600">
              <div className="truncate">
                {selectedCircleName && <span className="font-bold">{selectedCircleName}</span>}
                {selectedCircleName && searchQuery.trim() && <span aria-hidden="true"> · </span>}
                {searchQuery.trim() && <span>بحث: «{searchQuery.trim()}»</span>}
              </div>
              <button
                type="button"
                onClick={handleResetFilters}
                className="text-rose-700 font-bold shrink-0 cursor-pointer"
              >
                مسح
              </button>
            </div>
          )}
        </header>
      )}

      {/* 2. شريط المؤشرات المسطّح (4 أرقام واضحة دون بطاقات مكدسة، قابل للنقر للانتقال للقسم) */}
      <section
        aria-label="ملخص المتابعة"
        className={`bg-white rounded-2xl border border-slate-200/90 tabular-nums overflow-hidden ${
          isDesktop
            ? 'grid grid-cols-4 divide-x divide-x-reverse divide-slate-200'
            : 'flex overflow-x-auto divide-x divide-x-reverse divide-slate-200 no-scrollbar'
        }`}
      >
        {kpiItems.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => handleSelectTab(item.targetTab)}
            className={`text-start transition-colors hover:bg-[#FAF9F6] active:bg-slate-50 cursor-pointer ${
              isDesktop ? 'px-4 py-3.5' : 'px-4 py-3 min-w-[152px] shrink-0'
            }`}
          >
            <div className="text-[11px] font-bold text-slate-500">{item.label}</div>
            <div className={`text-xl font-mono font-black mt-0.5 ${item.tone}`}>
              {item.value}
            </div>
            <div className="text-[11px] font-medium text-slate-500 mt-0.5 truncate">
              {item.sub}
            </div>
          </button>
        ))}
      </section>

      {/* 3. التبويبات السطرية النظيفة */}
      <nav
        aria-label="أقسام المتابعة"
        className="border-b border-slate-200 flex items-center gap-1 sm:gap-4 overflow-x-auto no-scrollbar"
      >
        {tabs.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => handleSelectTab(tab.id)}
              className={`relative shrink-0 min-h-[44px] px-2.5 sm:px-2 py-2.5 text-xs sm:text-sm font-black whitespace-nowrap inline-flex items-center gap-1.5 transition-colors cursor-pointer tabular-nums ${
                isActive ? 'text-[#064E3B]' : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <span>{isDesktop ? tab.desktopLabel : tab.mobileLabel}</span>
              <span
                className={`font-mono text-[11px] font-bold ${
                  isActive ? 'text-[#064E3B]' : 'text-slate-400'
                }`}
              >
                {tab.count}
              </span>
              {isActive && (
                <span className="absolute inset-x-0 bottom-0 h-0.5 bg-[#064E3B] rounded-full" />
              )}
            </button>
          );
        })}
      </nav>

      {/* 4. محتوى التبويب النشط */}
      {activeTab === 'circles' && (
        <SupervisorCirclesTab
          rows={filteredCircleRows}
          scope={scope}
          isDesktop={isDesktop}
          onInspectCircle={handleInspectCircle}
        />
      )}

      {activeTab === 'progress' && (
        <SupervisorProgressTab
          rows={filteredStudentRows}
          summary={summary}
          scope={scope}
          unit={unit}
          isDesktop={isDesktop}
          onInspectStudent={handleInspectStudent}
        />
      )}

      {activeTab === 'struggling' && (
        <SupervisorStrugglingTab
          rows={filteredStrugglingRows}
          scope={scope}
          unit={unit}
          isDesktop={isDesktop}
          onInspectStudent={handleInspectStudent}
        />
      )}

      {activeTab === 'notes' && (
        <SupervisorNotesTab
          notes={filteredNotes}
          isDesktop={isDesktop}
          onOpenStudentNotes={handleOpenStudentNotesWithReturn}
          onMarkNoteHandled={onUpdateStudent ? handleMarkNoteHandled : undefined}
        />
      )}

      {/* نافذة الفلاتر السفلية للجوال */}
      {!isDesktop && (
        <MobileFilterSheet
          isOpen={isMobileFilterOpen}
          onClose={() => setIsMobileFilterOpen(false)}
          scope={scope}
          onChangeScope={setScope}
          selectedDate={selectedDate}
          onChangeDate={setSelectedDate}
          selectedCircleId={selectedCircleId}
          onChangeCircleId={setSelectedCircleId}
          circles={allCircles}
          searchQuery={searchQuery}
          onChangeSearchQuery={setSearchQuery}
          unit={unit}
          onChangeUnit={setUnit}
          onReset={handleResetFilters}
        />
      )}

      {/* لوحة التفاصيل الكاملة (Side Drawer على الكمبيوتر و Bottom Sheet على الجوال) */}
      <SupervisorDetailOverlay
        target={detailTarget}
        isDesktop={isDesktop}
        scope={scope}
        unit={unit}
        onClose={() => setDetailSelection(null)}
        onFilterByCircle={handleFilterByCircle}
        onOpenStudentProfile={handleOpenStudentProfileWithReturn}
        onOpenStudentSheet={handleOpenStudentSheetWithReturn}
      />
    </div>
  );
};
