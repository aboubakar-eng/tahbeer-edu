import React, { useState, useEffect, useMemo, useRef } from "react";
import {
  Users, User, Compass, Calendar, Star, MessageSquare, BarChart, Award,
  ArrowRight, Download, FileText, CheckCircle2, CheckCircle, XCircle,
  PlusCircle, Edit, Trash2, Clock, Timer, UserCheck, UserX, Settings,
  ChevronUp, ChevronDown, Save, MoreHorizontal, X, Share2, BookOpen
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import {
  Student, Teacher, AttendanceRecord, AttendanceStatus, Circle,
  StudentSmartPlan, AcademicCycle, CycleWeek, HolidayEntry,
} from "../types";
import { getHijriParts, resetStudentCurrentMonthRecords } from "../core/engines/calendar";
import {
  calculateStudentWeeklyTarget,
  hasConfiguredSmartPlan,
  resolveStudentSmartPlan,
} from "../core/engines/quran";
import { DetailItem, AttendanceButton } from "./CommonUI";
import { StudentSmartSetup } from "./StudentSmartSetup";
import { StudentTrackingTable } from "./AttendanceView";
import { SmartTrackingSession } from "../features/tracking";
import { StudentEvaluationTab } from "../features/students/components/StudentEvaluationTab";
import { StudentSiblingsSection } from "../features/students/components/SiblingManagement";
import { UnconfiguredCurriculumCard } from "../features/students/components/UnconfiguredCurriculumCard";
import { useCircleSettings } from "../context/CircleSettingsContext";
import { ConfirmDialog } from "../features/shared/modals";
import {
  downloadStudentAttendanceCsv,
  exportDomElementToPdf,
  StudentFollowupSheetView,
} from "../features/reports";
import {
  filterMushafNotesForCycle,
  StudentMushafReview,
} from "../features/mushaf";

export type StudentDetailTab =
  | "info"
  | "curriculum"
  | "followupSheet"
  | "attendance"
  | "tracking"
  | "mushaf"
  | "notes"
  | "evaluation";

interface StudentDetailFullViewProps {
  student: Student;
  students?: Student[];
  records: AttendanceRecord[];
  circles: Circle[];
  teachers: Teacher[];
  markAttendance: (
    date: string,
    id: string,
    status: AttendanceStatus,
    note?: string,
  ) => void;
  onUpdateStudent?: (student: Student) => void;
  onUpdateMultipleStudents?: (students: Student[]) => void;
  onBack: () => void;
  onEdit?: () => void;
  hideEditBtn?: boolean;
  archiveDate?: string;
  initialTab?: StudentDetailTab;
  activeTrackingYear?: number;
  activeTrackingMonth?: number;
  activeUserRole?: string;
  circleName?: string;
  onSelectStudent?: (s: Student) => void;
  activeCycle?: AcademicCycle | null;
  holidays?: HolidayEntry[];
  cycleWeeks?: CycleWeek[];
  isReadOnlyArchive?: boolean;
}

export const StudentDetailFullView: React.FC<StudentDetailFullViewProps> = ({
  student,
  students,
  records,
  circles,
  teachers,
  markAttendance,
  onUpdateStudent,
  onUpdateMultipleStudents,
  onSelectStudent,
  onBack,
  onEdit,
  hideEditBtn,
  archiveDate,
  initialTab = "info",
  activeTrackingYear,
  activeTrackingMonth,
  activeUserRole,
  circleName,
  activeCycle,
  holidays,
  cycleWeeks,
  isReadOnlyArchive = false,
}) => {
  const [activeTab, setActiveTab] = useState<StudentDetailTab>(initialTab);
  const [isMobileMoreOpen, setIsMobileMoreOpen] = useState(false);
  const [isExportingPDF, setIsExportingPDF] = useState(false);
  const [editingRecordId, setEditingRecordId] = useState<string | null>(null);

  // Student-scoped Smart Plan Draft State (prevents cross-student leakage and stays synced with Smart Tracking)
  const [planDraftState, setPlanDraftState] = useState<{
    studentId: string;
    plan: StudentSmartPlan;
  } | null>(null);
  const [creatingPlanForStudentId, setCreatingPlanForStudentId] = useState<string | null>(null);

  useEffect(() => {
    setPlanDraftState(null);
    setCreatingPlanForStudentId(null);
  }, [student.id, student.smartPlan]);

  const isStudentPlanConfigured = hasConfiguredSmartPlan(student);
  const effectiveStudentPlan: StudentSmartPlan =
    planDraftState && planDraftState.studentId === student.id
      ? planDraftState.plan
      : resolveStudentSmartPlan(student);

  // Notes State
  const [isCreatingNote, setIsCreatingNote] = useState(false);
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [newNote, setNewNote] = useState<any>({
    title: "",
    description: "",
    pointsDeducted: 0,
    image: "",
    type: "positive",
    date: new Date().toISOString().split("T")[0],
  });
  const [expandedNoteId, setExpandedNoteId] = useState<string | null>(null);
  const [noteToDelete, setNoteToDelete] = useState<string | null>(null);

  const [isResetMonthModalOpen, setIsResetMonthModalOpen] = useState(false);

  const handleResetCurrentMonthRecords = () => {
    if (isReadOnlyArchive) return;
    const curHijri = getHijriParts(new Date().toISOString());
    const liveYear = activeTrackingYear ?? curHijri.year;
    const liveMonth = activeTrackingMonth ?? curHijri.month;
    const updated = resetStudentCurrentMonthRecords(student, liveYear, liveMonth);
    if (onUpdateStudent) {
      onUpdateStudent(updated);
      setIsSavedToast(true);
      setTimeout(() => setIsSavedToast(false), 3000);
    }
    setIsResetMonthModalOpen(false);
  };

  // Tracking Data States
  const { settings: globalCircleSettings, isSmartMode, getCircleGeneralSettings, getCircleTracks } = useCircleSettings();
  const circleGeneral = student.circleId ? getCircleGeneralSettings(student.circleId) : null;
  const configuredTrackingMode: "smart" | "classic" =
    circleGeneral?.trackingMode || globalCircleSettings.trackingMode || (isSmartMode ? "smart" : "classic");

  const followupCircleSettings = useMemo(
    () =>
      circleGeneral
        ? {
            ...globalCircleSettings,
            workingDaysPerWeek: circleGeneral.workingDaysPerWeek,
            weeklyWorkingDays: circleGeneral.workingDaysPerWeek,
            enableWeeklyConsolidation: circleGeneral.enableWeeklyConsolidation,
            trackingMode: circleGeneral.trackingMode,
          }
        : globalCircleSettings,
    [circleGeneral, globalCircleSettings],
  );

  const followupCustomCircleTracks = useMemo(
    () => (student.circleId ? getCircleTracks(student.circleId) : undefined),
    [student.circleId, getCircleTracks],
  );

  const [trackingData, setTrackingData] = useState<Record<string, string>>(
    student.trackingData || {},
  );
  const [originalTrackingData, setOriginalTrackingData] = useState<
    Record<string, string>
  >(student.trackingData || {});
  const [isSavedToast, setIsSavedToast] = useState(false);

  useEffect(() => {
    setTrackingData(student.trackingData || {});
    setOriginalTrackingData(student.trackingData || {});
  }, [student]);

  const isTrackingDirty =
    JSON.stringify(trackingData) !== JSON.stringify(originalTrackingData);

  const handleSaveTracking = () => {
    if (isReadOnlyArchive) return;
    if (onUpdateStudent) {
      onUpdateStudent({ ...student, trackingData });
    }
    setOriginalTrackingData({ ...trackingData });
    setIsSavedToast(true);
    setTimeout(() => setIsSavedToast(false), 3000);
  };

  const pdfRef = useRef<HTMLDivElement>(null);

  const getFormattedDate = (dateStr: string) => {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return dateStr;
    const hijriDate = new Intl.DateTimeFormat("ar-SA-u-ca-islamic-umalqura", {
      year: "numeric",
      month: "long",
      day: "numeric",
    }).format(d);
    const gregorianDate = new Intl.DateTimeFormat("ar-SA", {
      year: "numeric",
      month: "long",
      day: "numeric",
    }).format(d);
    return `${hijriDate} | ${gregorianDate}م`;
  };

  const handleDownloadSingleNote = (e: React.MouseEvent, note: any) => {
    e.stopPropagation();
    let singleText = `*اسم الطالب:* ${student.fullName}\n\n`;
    singleText += `*عنوان الملاحظة:* ${note.title}\n`;
    singleText += `*التاريخ:* ${note.date ? getFormattedDate(note.date) : "غير محدد"}\n`;
    singleText += `*التفاصيل:*\n\`${note.description || "لا يوجد"}\`\n`;
    singleText += `*نقاط السلوك:* ${note.pointsDeducted !== 0 ? Math.abs(note.pointsDeducted) : 0}\n\n`;
    singleText += `تم الارسال بواسطة النظام\n--`;

    if (navigator.share) {
      navigator
        .share({
          title: `ملاحظة الطالب ${student.fullName}`,
          text: singleText,
        })
        .catch(console.error);
    } else {
      const blob = new Blob([singleText], { type: "text/plain;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `ملاحظة_${student.fullName}_${note.title}.txt`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
  };

  const handleDownloadNotes = () => {
    const positiveNotes =
      student.behaviorNotes?.filter((n) => n.pointsDeducted >= 0) || [];
    const negativeNotes =
      student.behaviorNotes?.filter((n) => n.pointsDeducted < 0) || [];

    let text = `*اسم الطالب:* ${student.fullName}\n\n`;

    if (positiveNotes.length > 0) {
      text += `*الملاحظات الايجابية:*\n`;
      positiveNotes.forEach((note) => {
        text += `*عنوان الملاحظة:* ${note.title}\n`;
        text += `*التاريخ:* ${note.date ? getFormattedDate(note.date) : "غير محدد"}\n`;
        text += `*التفاصيل:*\n\`${note.description || "لا يوجد"}\`\n`;
        text += `*نقاط السلوك:* ${note.pointsDeducted !== 0 ? Math.abs(note.pointsDeducted) : 0}\n\n`;
      });
      text += "------\n\n";
    }

    if (negativeNotes.length > 0) {
      text += `*الملاحظات السلبية:*\n`;
      negativeNotes.forEach((note) => {
        text += `*عنوان الملاحظة:* ${note.title}\n`;
        text += `*التاريخ:* ${note.date ? getFormattedDate(note.date) : "غير محدد"}\n`;
        text += `*التفاصيل:*\n\`${note.description || "لا يوجد"}\`\n`;
        text += `*نقاط السلوك:* ${note.pointsDeducted !== 0 ? Math.abs(note.pointsDeducted) : 0}\n\n`;
      });
      text += "------\n\n";
    }

    text += `*مجموع الملاحظات الايجابية:* ${positiveNotes.length}\n`;
    text += `*مجموع الملاحظات السلبية:* ${negativeNotes.length}\n\n`;
    text += `تم الارسال بواسطة النظام\n--`;

    if (navigator.share) {
      navigator
        .share({
          title: `ملاحظات الطالب ${student.fullName}`,
          text: text,
        })
        .catch(console.error);
    } else {
      const blob = new Blob([text], { type: "text/plain;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `ملاحظات_${student.fullName}.txt`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
  };

  const studentRecords = records
    .filter((r) => r.studentId === student.id)
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  const exportCSV = () => {
    downloadStudentAttendanceCsv(student.fullName, studentRecords);
  };

  const exportPDF = async () => {
    if (!pdfRef.current) return;
    setIsExportingPDF(true);
    try {
      await exportDomElementToPdf(pdfRef.current, {
        filename: `تقرير_انضباط_${student.fullName}.pdf`,
      });
    } catch (err) {
      console.error("PDF Export failed:", err);
      alert("حدث خطأ أثناء تصدير ملف PDF. يرجى المحاولة مرة أخرى.");
    } finally {
      setIsExportingPDF(false);
    }
  };

  const tabsConfig = [
    {
      id: "info" as StudentDetailTab,
      label: "البيانات الأساسية",
      shortLabel: "البيانات",
      icon: <Users size={18} />,
      badge: null,
    },
    {
      id: "curriculum" as StudentDetailTab,
      label: "إعداد المقررات",
      shortLabel: "المقررات",
      icon: <Compass size={18} />,
      badge: student.smartPlan?.assignedTrack ? "محدد" : null,
    },
    {
      id: "attendance" as StudentDetailTab,
      label: "سجل المواظبة",
      shortLabel: "المواظبة",
      icon: <Calendar size={18} />,
      badge: studentRecords.length > 0 ? `${studentRecords.length}` : null,
    },
    {
      id: "tracking" as StudentDetailTab,
      label: "متابعة الطالب",
      shortLabel: "المتابعة",
      icon: <Star size={18} />,
      badge: null,
    },
    {
      id: "mushaf" as StudentDetailTab,
      label: "مصحف الطالب",
      shortLabel: "المصحف",
      icon: <BookOpen size={18} />,
      badge: (() => {
        const count = filterMushafNotesForCycle(student.mushafNotes, activeCycle).length;
        return count > 0 ? `${count}` : null;
      })(),
    },
    {
      id: "notes" as StudentDetailTab,
      label: "الملاحظات والسلوك",
      shortLabel: "الملاحظات",
      icon: <MessageSquare size={18} />,
      badge: student.behaviorNotes && student.behaviorNotes.length > 0 ? `${student.behaviorNotes.length}` : null,
    },
    {
      id: "evaluation" as StudentDetailTab,
      label: "التقييم والمستوى",
      shortLabel: "التقييم",
      icon: <Award size={18} />,
      badge: null,
    },
    {
      id: "followupSheet" as StudentDetailTab,
      label: "كشف الطالب",
      shortLabel: "كشف الطالب",
      icon: <FileText size={18} />,
      badge: null,
    },
  ];

  const primaryMobileTabs = tabsConfig.slice(0, 4);
  const overflowMobileTabs = tabsConfig.slice(4);
  const isCurrentInOverflow = overflowMobileTabs.some((t) => t.id === activeTab);

  const matchedCircleName = circleName || circles.find((c) => c.id === student.circleId)?.name || "الحلقة";

  return (
    <div className="space-y-6 pb-24 lg:pb-8 animate-in fade-in duration-300" dir="rtl">
      {/* Top Breadcrumb & Actions Bar */}
      <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200/80 shadow-2xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5 flex-wrap sm:flex-nowrap">
          <button
            onClick={onBack}
            className="flex items-center gap-2 px-3.5 py-2 bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200/80 rounded-xl text-xs font-black shadow-2xs transition-all cursor-pointer group active:scale-95 shrink-0"
          >
            <ArrowRight size={17} className="text-slate-500 group-hover:text-indigo-600 transition-colors" />
            <span>العودة إلى الحلقة</span>
          </button>

          <div className="h-6 w-[1px] bg-slate-200 hidden sm:block" />

          <div className="flex items-center gap-3">
            <div className="h-11 w-11 rounded-xl bg-gradient-to-tr from-indigo-700 to-indigo-500 text-white font-black text-base flex items-center justify-center shadow-sm shrink-0">
              {(student?.fullName || "ط").charAt(0)}
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-base sm:text-lg font-black text-slate-900 leading-tight">
                  {student.fullName}
                </h2>
                <span className="text-[11px] font-mono text-slate-400 bg-slate-100 px-2 py-0.5 rounded-md font-bold">
                  #{student.id}
                </span>
                <span
                  className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${
                    student.status === "active"
                      ? "bg-emerald-100 text-emerald-800"
                      : "bg-slate-100 text-slate-500"
                  }`}
                >
                  {student.status === "active" ? "نشط" : "غير نشط"}
                </span>
              </div>
              <p className="text-xs text-slate-500 font-bold mt-0.5">
                المستوى: {student.gradeLevel || "غير محدد"} • {student.age ? `${student.age} سنة` : "العمر غير محدد"}
              </p>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
          {activeTab === "tracking" && configuredTrackingMode === "classic" && !isReadOnlyArchive && (
            <button
              onClick={handleSaveTracking}
              disabled={!isTrackingDirty && !isSavedToast}
              className={`px-4 py-2 text-xs font-black rounded-xl transition-all shadow-2xs flex items-center gap-1.5 cursor-pointer ${
                isSavedToast
                  ? "bg-emerald-600 text-white"
                  : isTrackingDirty
                    ? "bg-indigo-600 hover:bg-indigo-700 text-white active:scale-95"
                    : "bg-slate-100 text-slate-400 cursor-not-allowed border border-slate-200"
              }`}
            >
              <Save size={14} />
              <span>{isSavedToast ? "تم حفظ التعديلات" : "حفظ المتابعة"}</span>
            </button>
          )}

          {!hideEditBtn && !isReadOnlyArchive && activeUserRole !== "teacher" && onEdit && (
            <button
              onClick={onEdit}
              className="px-4 py-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200/60 text-xs font-black rounded-xl shadow-2xs transition-all flex items-center gap-1.5 cursor-pointer active:scale-95"
            >
              <Edit size={14} />
              <span>تعديل الملف</span>
            </button>
          )}
        </div>
      </div>

      {/* Main Grid: Desktop Sidebar + Content Area */}
      <div className="flex flex-col lg:flex-row gap-6 items-start">
        {/* Large Screens Side Navigation (القائمة الجانبية للشاشات الكبيرة) */}
        <aside className="hidden lg:flex w-72 shrink-0 flex-col gap-2 bg-white rounded-3xl p-3 border border-slate-200/80 shadow-2xs sticky top-24">
          <div className="px-3 py-2 border-b border-slate-100 mb-1">
            <span className="text-[11px] font-black text-slate-400 uppercase tracking-wider">
              أقسام وتفاصيل الملف
            </span>
          </div>

          {tabsConfig.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`w-full flex items-center justify-between px-3.5 py-3 rounded-2xl font-bold text-xs transition-all cursor-pointer ${
                  isActive
                    ? "bg-indigo-600 text-white shadow-md shadow-indigo-200 scale-[1.01]"
                    : "bg-transparent text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                }`}
              >
                <div className="flex items-center gap-3">
                  <div
                    className={`p-2 rounded-xl transition-colors ${
                      isActive
                        ? "bg-white/20 text-white"
                        : "bg-slate-100 text-slate-500"
                    }`}
                  >
                    {tab.icon}
                  </div>
                  <span>{tab.label}</span>
                </div>

                {tab.badge && (
                  <span
                    className={`text-[10px] font-black px-2 py-0.5 rounded-lg ${
                      isActive
                        ? "bg-white/20 text-white"
                        : "bg-indigo-50 text-indigo-700"
                    }`}
                  >
                    {tab.badge}
                  </span>
                )}
              </button>
            );
          })}
        </aside>

        {/* Content Area */}
        <main className="flex-1 w-full bg-white rounded-3xl p-5 sm:p-7 border border-slate-200/80 shadow-2xs min-h-[550px]">
          {/* Toast Notification */}
          <AnimatePresence>
            {isSavedToast && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="mb-5 p-3 bg-emerald-600 text-white text-xs font-black rounded-2xl flex items-center justify-center gap-2 shadow-md"
              >
                <CheckCircle2 size={16} />
                <span>تم حفظ التغييرات بنجاح</span>
              </motion.div>
            )}
          </AnimatePresence>

          {/* TAB 1: INFO */}
          {activeTab === "info" && (
            <div className="space-y-6 animate-in fade-in duration-200">
              {/* Header Profile */}
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between w-full border-b border-slate-100 pb-5">
                <div className="flex items-center gap-3">
                  <div className="h-14 w-14 flex items-center justify-center rounded-2xl bg-indigo-600 text-white font-black text-xl shadow-sm shrink-0">
                    {(student?.fullName || "ط").charAt(0)}
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-lg sm:text-xl font-black text-slate-900">
                        {student.fullName}
                      </h3>
                      {student.enrollmentStatus === "discontinued" ? (
                        <span className="flex items-center gap-1 bg-rose-50 text-rose-700 px-2.5 py-0.5 rounded-full text-[10px] font-black border border-rose-200 shadow-2xs">
                          <span className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-pulse"></span>
                          منقطع
                        </span>
                      ) : student.enrollmentStatus === "on_leave" ? (
                        <span className="flex items-center gap-1 bg-amber-50 text-amber-700 px-2.5 py-0.5 rounded-full text-[10px] font-black border border-amber-200 shadow-2xs">
                          <span className="w-1.5 h-1.5 rounded-full bg-amber-500"></span>
                          في إجازة
                        </span>
                      ) : (
                        <span className="flex items-center gap-1 bg-emerald-50 text-emerald-700 px-2.5 py-0.5 rounded-full text-[10px] font-black border border-emerald-200 shadow-2xs">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                          منتظم
                        </span>
                      )}
                      {student.isVerified && activeUserRole !== "teacher" && (
                        <span className="flex items-center gap-1 bg-emerald-50 text-emerald-600 px-2.5 py-0.5 rounded-md text-[10px] font-extrabold border border-emerald-100">
                          <CheckCircle2 size={12} />
                          موثق
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-500 font-bold mt-0.5">
                      تاريخ التسجيل: {student.registrationDate ? new Date(student.registrationDate).toLocaleDateString("ar-SA-u-ca-islamic-umalqura") : "غير مسجل"}
                    </p>
                  </div>
                </div>

                {onUpdateStudent && !isReadOnlyArchive && activeUserRole !== "teacher" && (
                  <button
                    onClick={() =>
                      onUpdateStudent({
                        ...student,
                        isVerified: !student.isVerified,
                      })
                    }
                    className={`flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer border ${
                      student.isVerified
                        ? "bg-rose-50 text-rose-600 hover:bg-rose-100 border-rose-100"
                        : "bg-emerald-50 text-emerald-600 hover:bg-emerald-100 border-emerald-100"
                    }`}
                  >
                    {student.isVerified ? <XCircle size={14} /> : <CheckCircle2 size={14} />}
                    {student.isVerified ? "إلغاء التوثيق" : "تأكيد بيانات الطالب"}
                  </button>
                )}
              </div>

              {/* Personal Data Grid */}
              <div>
                <h4 className="font-black text-xs text-indigo-600 uppercase tracking-wider mb-3 flex items-center gap-2">
                  <User size={14} />
                  البيانات الشخصية والأكاديمية
                </h4>
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 bg-slate-50/70 p-4 rounded-2xl border border-slate-100">
                  <DetailItem label="رقم الهوية / الجواز" value={student.idNumber} />
                  <DetailItem label="الجنسية" value={student.nationality || "غير محدد"} />
                  <DetailItem label="العمر" value={student.age ? `${student.age} سنة` : "غير محدد"} />
                  <DetailItem label="السنة الدراسية" value={student.gradeLevel || "غير محدد"} />
                  <DetailItem label="اللغة المفضلة" value={student.language || "العربية"} />
                  <DetailItem label="الحلقة" value={matchedCircleName} />
                  <DetailItem label="تاريخ الانضمام للحلقة" value={student.joinCircleDate || "غير مسجل"} />
                  <DetailItem
                    label="حالة الطالب"
                    value={
                      <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-black border shadow-2xs ${
                        student.enrollmentStatus === 'discontinued'
                          ? 'bg-rose-50 text-rose-700 border-rose-200'
                          : student.enrollmentStatus === 'on_leave'
                          ? 'bg-amber-50 text-amber-700 border-amber-200'
                          : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      }`}>
                        <span className={`w-2 h-2 rounded-full ${
                          student.enrollmentStatus === 'discontinued'
                            ? 'bg-rose-500'
                            : student.enrollmentStatus === 'on_leave'
                            ? 'bg-amber-500'
                            : 'bg-emerald-500'
                        }`}></span>
                        {student.enrollmentStatus === 'discontinued' ? 'منقطع' : student.enrollmentStatus === 'on_leave' ? 'في إجازة' : 'منتظم'}
                      </span>
                    }
                  />
                </div>
              </div>

              {student.circleHistory && student.circleHistory.length > 0 && (
                <div>
                  <h4 className="font-black text-xs text-emerald-800 uppercase tracking-wider mb-3 flex items-center gap-2">
                    <Calendar size={14} />
                    سجل التنقل والانضمام للحلقات
                  </h4>
                  <div className="space-y-2 bg-slate-50/70 p-4 rounded-2xl border border-slate-100">
                    {student.circleHistory.map((entry, idx) => (
                      <div
                        key={entry.id || `${entry.circleId}-${entry.startDate}-${idx}`}
                        className="flex flex-wrap items-center justify-between gap-2 bg-white px-3 py-2 rounded-xl border border-slate-200/70 text-xs"
                      >
                        <span className="font-black text-slate-800">
                          {entry.circleName || circles.find((c) => c.id === entry.circleId)?.name || entry.circleId}
                        </span>
                        <span className="font-mono text-[11px] text-slate-600" dir="ltr">
                          {entry.startDate} — {entry.endDate || 'حتى الآن'}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Contact Data */}
              <div>
                <h4 className="font-black text-xs text-indigo-600 uppercase tracking-wider mb-3 flex items-center gap-2">
                  <Users size={14} />
                  بيانات التواصل وولي الأمر
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 bg-slate-50/70 p-4 rounded-2xl border border-slate-100">
                  <DetailItem label="رقم هاتف الطالب" value={student.phone} copyable />
                  <DetailItem label="اسم ولي الأمر" value={student.guardianName || "غير محدد"} />
                  <DetailItem label="رقم ولي الأمر" value={student.guardianPhone} copyable />
                  <DetailItem label="صلة قرابة ولي الأمر" value={student.guardianRelation || "غير محدد"} />
                  <DetailItem label="رقم الطوارئ" value={student.emergencyPhone} copyable />
                  <DetailItem label="صلة قرابة الطوارئ" value={student.emergencyRelation || "غير محدد"} />
                </div>
              </div>

              {/* Sibling Links & Sibling Editor */}
              {students && (
                <StudentSiblingsSection
                  student={student}
                  students={students}
                  circles={circles}
                  isReadOnly={isReadOnlyArchive || activeUserRole === "teacher"}
                  onUpdateStudent={onUpdateStudent}
                  onUpdateMultipleStudents={onUpdateMultipleStudents}
                  onSelectStudent={onSelectStudent}
                />
              )}
            </div>
          )}

          {/* TAB 2: CURRICULUM */}
          {activeTab === "curriculum" && (
            <div className="space-y-4 animate-in fade-in duration-200">
              {!isStudentPlanConfigured && creatingPlanForStudentId !== student.id ? (
                <UnconfiguredCurriculumCard
                  studentName={student.fullName}
                  isReadOnly={isReadOnlyArchive}
                  onCreate={() => {
                    if (isReadOnlyArchive) return;
                    setCreatingPlanForStudentId(student.id);
                    setPlanDraftState({
                      studentId: student.id,
                      plan: resolveStudentSmartPlan(student),
                    });
                  }}
                />
              ) : (
                <StudentSmartSetup
                  key={student.id}
                  studentId={student.id}
                  plan={effectiveStudentPlan}
                  initialDirty={!isStudentPlanConfigured}
                  hideSaveButton={isReadOnlyArchive}
                  onChange={(updatedPlan) => {
                    if (isReadOnlyArchive) return;
                    setPlanDraftState({ studentId: student.id, plan: updatedPlan });
                  }}
                  circleId={student.circleId}
                  studentName={student.fullName}
                  onSave={(planToSave) => {
                    if (isReadOnlyArchive) return;
                    const finalPlan: StudentSmartPlan = {
                      ...(planToSave || effectiveStudentPlan),
                      isConfigured: true,
                    };
                    setPlanDraftState(null);
                    setCreatingPlanForStudentId(null);
                    if (onUpdateStudent) {
                      onUpdateStudent({
                        ...student,
                        smartPlan: finalPlan,
                      });
                      setIsSavedToast(true);
                      setTimeout(() => setIsSavedToast(false), 3000);
                    }
                  }}
                />
              )}
            </div>
          )}

          {/* TAB 3: ATTENDANCE */}
          {activeTab === "attendance" && (
            <div className="space-y-4 animate-in fade-in duration-200">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 bg-slate-50/80 rounded-2xl border border-slate-100">
                <div>
                  <h3 className="font-black text-slate-800 text-sm">
                    سجل المواظبة والانضباط المدرسي
                  </h3>
                  <p className="text-xs text-slate-500 font-bold mt-0.5">
                    إجمالي السجلات المسجلة: {studentRecords.length} يوم
                  </p>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={exportCSV}
                    className="flex items-center gap-1.5 rounded-xl bg-white border border-slate-200 px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 shadow-2xs transition-all cursor-pointer"
                  >
                    <Download size={14} />
                    <span>تصدير CSV</span>
                  </button>
                  <button
                    onClick={exportPDF}
                    disabled={isExportingPDF}
                    className="flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-indigo-700 shadow-2xs transition-all cursor-pointer disabled:opacity-50"
                  >
                    <FileText size={14} />
                    <span>{isExportingPDF ? "جاري التحميل..." : "تقرير PDF"}</span>
                  </button>
                </div>
              </div>

              {studentRecords.length === 0 ? (
                <div className="py-16 text-center text-xs text-slate-400 border-2 border-dashed border-slate-200 rounded-2xl">
                  <Calendar className="mx-auto mb-2 opacity-30 text-indigo-500" size={36} />
                  لا توجد سجلات حضور مسجلة لهذا الطالب بعد.
                </div>
              ) : (
                <div className="space-y-2.5">
                  {studentRecords.map((record) => (
                    <div
                      key={record.id}
                      className="p-3.5 bg-white rounded-2xl border border-slate-200/70 hover:border-indigo-200 transition-all shadow-2xs"
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div
                            className={`h-9 w-9 flex items-center justify-center rounded-xl text-white shadow-2xs ${
                              record.status === "present"
                                ? "bg-emerald-500"
                                : record.status === "late"
                                  ? "bg-amber-500"
                                  : record.status === "absent"
                                    ? "bg-rose-500"
                                    : "bg-orange-500"
                            }`}
                          >
                            {record.status === "present" ? (
                              <UserCheck size={16} />
                            ) : record.status === "late" ? (
                              <Timer size={16} />
                            ) : record.status === "absent" ? (
                              <UserX size={16} />
                            ) : (
                              <Clock size={16} />
                            )}
                          </div>
                          <div>
                            <p className="font-extrabold text-slate-800 text-xs">
                              {getFormattedDate(record.date)}
                            </p>
                            <span
                              className={`text-[10px] font-black uppercase mt-0.5 inline-block ${
                                record.status === "present"
                                  ? "text-emerald-600"
                                  : record.status === "late"
                                    ? "text-amber-600"
                                    : record.status === "absent"
                                      ? "text-rose-600"
                                      : "text-orange-600"
                              }`}
                            >
                              {record.status === "present"
                                ? "حاضر"
                                : record.status === "late"
                                  ? "متأخر"
                                  : record.status === "absent"
                                    ? "غائب"
                                    : "تم الاعتذار"}
                            </span>
                          </div>
                        </div>

                        {!isReadOnlyArchive && (
                          <button
                            onClick={() =>
                              setEditingRecordId(
                                editingRecordId === record.id ? null : record.id,
                              )
                            }
                            className="p-2 text-slate-400 hover:text-indigo-600 hover:bg-slate-50 rounded-xl transition-all cursor-pointer"
                          >
                            <Settings size={15} />
                          </button>
                        )}
                      </div>

                      <AnimatePresence>
                        {editingRecordId === record.id && (
                          <motion.div
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: "auto", opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            className="overflow-hidden mt-3 pt-3 border-t border-slate-100 space-y-3"
                          >
                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                              <AttendanceButton
                                active={record.status === "present"}
                                onClick={() =>
                                  markAttendance(
                                    record.date,
                                    student.id,
                                    "present",
                                    record.note,
                                  )
                                }
                                icon={<UserCheck size={12} />}
                                label="حاضر"
                                color="emerald"
                              />
                              <AttendanceButton
                                active={record.status === "late"}
                                onClick={() =>
                                  markAttendance(
                                    record.date,
                                    student.id,
                                    "late",
                                    record.note,
                                  )
                                }
                                icon={<Timer size={12} />}
                                label="متأخر"
                                color="amber"
                              />
                              <AttendanceButton
                                active={record.status === "absent"}
                                onClick={() =>
                                  markAttendance(
                                    record.date,
                                    student.id,
                                    "absent",
                                    record.note,
                                  )
                                }
                                icon={<UserX size={12} />}
                                label="غائب"
                                color="rose"
                              />
                              <AttendanceButton
                                active={record.status === "excused"}
                                onClick={() =>
                                  markAttendance(
                                    record.date,
                                    student.id,
                                    "excused",
                                    record.note,
                                  )
                                }
                                icon={<Clock size={12} />}
                                label="بعذر"
                                color="orange"
                              />
                            </div>
                            <textarea
                              placeholder="اكتب العذر أو الملاحظة..."
                              value={record.note || ""}
                              onChange={(e) =>
                                markAttendance(
                                  record.date,
                                  student.id,
                                  record.status,
                                  e.target.value,
                                )
                              }
                              className="w-full text-xs p-3 rounded-xl border border-slate-200 bg-slate-50 outline-none focus:ring-2 focus:ring-indigo-100 transition-all min-h-[60px] resize-none"
                            />
                          </motion.div>
                        )}
                      </AnimatePresence>

                      {record.note && (
                        <div className="mt-2.5 p-2.5 bg-slate-50 rounded-xl border border-slate-100">
                          <p className="text-xs text-slate-600 italic pr-2 border-r-2 border-indigo-300">
                            {record.note}
                          </p>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB 4: TRACKING */}
          {activeTab === "tracking" && (
            <div className="space-y-4 animate-in fade-in duration-200">
              {configuredTrackingMode === "smart" ? (
                <SmartTrackingSession
                  student={student}
                  studentsList={students?.filter((s) => s.circleId === student.circleId) || [student]}
                  onChangeStudent={(s) => {
                    if (onSelectStudent) {
                      onSelectStudent(s);
                    } else if (onUpdateStudent && !isReadOnlyArchive) {
                      onUpdateStudent(s);
                    }
                  }}
                  onUpdateStudent={(s) => {
                    if (onUpdateStudent && !isReadOnlyArchive) {
                      onUpdateStudent(s);
                    }
                  }}
                  onBack={() => setActiveTab("info")}
                  year={activeTrackingYear}
                  month={activeTrackingMonth}
                  activeCycle={activeCycle}
                  holidays={holidays}
                  isReadOnlyArchive={isReadOnlyArchive}
                  onOpenCurriculumSetup={() => setActiveTab("curriculum")}
                />
              ) : (
                <>
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 bg-slate-50/80 rounded-2xl border border-slate-100">
                    <div className="flex items-center gap-3">
                      <div className="h-10 w-10 bg-white rounded-xl flex items-center justify-center text-amber-500 shadow-2xs shrink-0">
                        <Star size={20} />
                      </div>
                      <div>
                        <h3 className="text-sm font-black text-slate-800">
                          جدول متابعة الحفظ والمراجعة
                        </h3>
                        <p className="text-xs text-slate-500 font-bold">
                          سجل درجات وتقييمات الطالب اليومية
                        </p>
                      </div>
                    </div>

                    {!isReadOnlyArchive && (
                      <button
                        onClick={handleSaveTracking}
                        disabled={!isTrackingDirty && !isSavedToast}
                        className={`px-4 py-2 text-xs font-black rounded-xl transition-all shadow-2xs flex items-center justify-center gap-1.5 cursor-pointer ${
                          isSavedToast
                            ? "bg-emerald-600 text-white"
                            : isTrackingDirty
                              ? "bg-indigo-600 hover:bg-indigo-700 text-white active:scale-95"
                              : "bg-slate-100 text-slate-400 cursor-not-allowed border border-slate-200"
                        }`}
                      >
                        <Save size={14} />
                        <span>{isSavedToast ? "تم الحفظ" : "حفظ المتابعة"}</span>
                      </button>
                    )}
                  </div>

                  <StudentTrackingTable
                    data={trackingData}
                    onChange={(k, v) => {
                      if (isReadOnlyArchive) return;
                      setTrackingData((prev) => ({ ...prev, [k]: v }));
                    }}
                    year={activeTrackingYear}
                    month={activeTrackingMonth}
                    cycleWeeks={cycleWeeks}
                    isReadOnly={isReadOnlyArchive}
                  />
                </>
              )}
            </div>
          )}

          {/* TAB 5: NOTES */}
          {activeTab === "notes" && (
            <div className="space-y-4 animate-in fade-in duration-200">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 bg-slate-50/80 rounded-2xl border border-slate-100">
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 bg-white rounded-xl flex items-center justify-center text-indigo-600 shadow-2xs shrink-0">
                    <MessageSquare size={20} />
                  </div>
                  <div>
                    <h3 className="text-sm font-black text-slate-800">
                      سجل السلوك والملاحظات
                    </h3>
                    <p className="text-xs text-slate-500 font-bold">
                      إضافة واستعراض الملاحظات السلوكية والتوجيهية ونقاط التميز
                    </p>
                  </div>
                </div>

                {!isCreatingNote && (
                  <div className="flex items-center gap-2 flex-wrap">
                    {student.behaviorNotes && student.behaviorNotes.length > 0 && (
                      <button
                        onClick={handleDownloadNotes}
                        className="flex items-center gap-1.5 bg-white text-slate-700 border border-slate-200 px-3.5 py-2 rounded-xl text-xs font-bold hover:bg-slate-50 shadow-2xs cursor-pointer"
                      >
                        <Download size={14} />
                        <span>تحميل الملاحظات</span>
                      </button>
                    )}
                    {!isReadOnlyArchive && (
                      <button
                        onClick={() => setIsCreatingNote(true)}
                        className="flex items-center gap-1.5 bg-indigo-600 text-white px-4 py-2 rounded-xl text-xs font-black shadow-2xs hover:bg-indigo-700 active:scale-95 cursor-pointer"
                      >
                        <PlusCircle size={14} />
                        <span>إضافة ملاحظة</span>
                      </button>
                    )}
                  </div>
                )}
              </div>

              {isCreatingNote && (
                <div className="bg-slate-50/70 border-2 border-indigo-100 rounded-2xl p-5 shadow-2xs space-y-4">
                  <h4 className="font-black text-slate-800 text-xs flex items-center gap-2">
                    <MessageSquare size={16} className="text-indigo-600" />
                    {editingNoteId ? "تعديل الملاحظة" : "إضافة ملاحظة جديدة"}
                  </h4>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-500 mb-1">
                        عنوان الملاحظة
                      </label>
                      <input
                        type="text"
                        value={newNote.title}
                        onChange={(e) => setNewNote({ ...newNote, title: e.target.value })}
                        className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 font-bold text-slate-700 text-xs outline-none focus:border-indigo-500 transition-all"
                        placeholder="مثل: تأخر متكرر، إنجاز متميز..."
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-500 mb-1">
                        التاريخ
                      </label>
                      <input
                        type="date"
                        value={newNote.date?.split("T")[0] || new Date().toISOString().split("T")[0]}
                        onChange={(e) => setNewNote({ ...newNote, date: e.target.value })}
                        className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 font-bold text-slate-700 text-xs outline-none focus:border-indigo-500 transition-all"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-500 mb-1">
                        نقاط السلوك (أو خصم)
                      </label>
                      <input
                        type="number"
                        value={newNote.pointsDeducted === 0 ? "" : newNote.pointsDeducted}
                        onChange={(e) => {
                          const val = e.target.value;
                          setNewNote({
                            ...newNote,
                            pointsDeducted: val === "" || val === "-" ? val : parseInt(val) || 0,
                          });
                        }}
                        className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 font-bold text-slate-700 text-xs outline-none focus:border-indigo-500 transition-all text-left"
                        placeholder="0"
                        dir="ltr"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-500 mb-1">
                      التفاصيل والوصف
                    </label>
                    <textarea
                      value={newNote.description}
                      onChange={(e) => setNewNote({ ...newNote, description: e.target.value })}
                      className="w-full h-24 bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-medium text-slate-700 resize-none outline-none focus:border-indigo-500 transition-all"
                      placeholder="اكتب تفاصيل الملاحظة بالتفصيل..."
                    />
                  </div>

                  <div className="flex gap-2 justify-end pt-3 border-t border-slate-200">
                    <button
                      onClick={() => {
                        setIsCreatingNote(false);
                        setEditingNoteId(null);
                        setNewNote({
                          title: "",
                          description: "",
                          pointsDeducted: 0,
                          image: "",
                          type: "positive",
                        });
                      }}
                      className="px-4 py-2 rounded-xl text-slate-600 font-bold hover:bg-slate-200 text-xs cursor-pointer"
                    >
                      إلغاء
                    </button>
                    <button
                      onClick={() => {
                        if (onUpdateStudent && newNote.title) {
                          const numericPoints = parseInt(newNote.pointsDeducted as any) || 0;
                          if (editingNoteId) {
                            onUpdateStudent({
                              ...student,
                              behaviorNotes: student.behaviorNotes?.map((n) =>
                                n.id === editingNoteId
                                  ? { ...n, ...newNote, pointsDeducted: numericPoints }
                                  : n,
                              ),
                            });
                          } else {
                            const note = {
                              id: typeof crypto !== "undefined" && crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).substring(2, 11),
                              ...newNote,
                              pointsDeducted: numericPoints,
                              date: newNote.date || new Date().toISOString(),
                              trackingYear: activeTrackingYear,
                              trackingMonth: activeTrackingMonth,
                            };
                            onUpdateStudent({
                              ...student,
                              behaviorNotes: [note, ...(student.behaviorNotes || [])],
                            });
                          }
                          setIsCreatingNote(false);
                          setEditingNoteId(null);
                          setNewNote({
                            title: "",
                            description: "",
                            pointsDeducted: 0,
                            image: "",
                            type: "positive",
                          });
                        }
                      }}
                      disabled={!newNote.title}
                      className="px-5 py-2 rounded-xl bg-indigo-600 text-white font-black hover:bg-indigo-700 shadow-2xs text-xs flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                    >
                      <Save size={14} />
                      <span>حفظ الملاحظة</span>
                    </button>
                  </div>
                </div>
              )}

              {(!student.behaviorNotes || student.behaviorNotes.length === 0) && !isCreatingNote ? (
                <div className="py-16 text-center text-slate-400 border-2 border-dashed border-slate-200 rounded-2xl">
                  <MessageSquare className="mx-auto mb-2 text-slate-300" size={36} />
                  <p className="font-black text-sm text-slate-600 mb-1">لا توجد ملاحظات مسجلة</p>
                  <p className="text-xs text-slate-400">يمكنك إضافة ملاحظات سلوكية أو توجيهية للطالب بسهولة.</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {student.behaviorNotes?.map((note) => {
                    const isExpanded = expandedNoteId === note.id;
                    const isPositive = note.pointsDeducted >= 0;
                    return (
                      <div
                        key={note.id}
                        className="bg-white border border-slate-200/80 rounded-2xl p-4 shadow-2xs relative overflow-hidden"
                      >
                        <div className={`absolute top-0 right-0 w-1.5 h-full ${isPositive ? "bg-emerald-500" : "bg-rose-500"}`} />

                        <div
                          className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pr-2 cursor-pointer"
                          onClick={() => setExpandedNoteId(isExpanded ? null : note.id)}
                        >
                          <div className="flex-1">
                            <h4 className="font-black text-slate-800 text-sm flex items-center gap-2">
                              {note.title}
                              <span className={`text-[10px] px-2 py-0.5 rounded-md font-black ${isPositive ? "bg-emerald-50 text-emerald-700 border border-emerald-200" : "bg-rose-50 text-rose-700 border border-rose-200"}`}>
                                {isPositive ? "إيجابية" : "سلبية"} {note.pointsDeducted !== 0 ? `(${note.pointsDeducted > 0 ? `+${note.pointsDeducted}` : note.pointsDeducted} نقطة)` : ""}
                              </span>
                            </h4>
                            <p className="text-xs text-slate-400 font-bold mt-1 flex items-center gap-1">
                              <Clock size={12} />
                              {note.date ? getFormattedDate(note.date) : "غير محدد"}
                            </p>
                          </div>

                          <div className="flex items-center gap-1.5 self-end sm:self-auto">
                            <button
                              onClick={(e) => handleDownloadSingleNote(e, note)}
                              className="p-2 text-slate-400 hover:text-slate-700 bg-slate-50 border border-slate-100 rounded-xl cursor-pointer"
                              title="تحميل الملاحظة"
                            >
                              <Download size={14} />
                            </button>
                            {!isReadOnlyArchive && (
                              <>
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setIsCreatingNote(true);
                                    setEditingNoteId(note.id);
                                    setNewNote({ ...note });
                                  }}
                                  className="p-2 text-slate-400 hover:text-indigo-600 bg-slate-50 border border-slate-100 rounded-xl cursor-pointer"
                                  title="تعديل الملاحظة"
                                >
                                  <Edit size={14} />
                                </button>
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setNoteToDelete(note.id);
                                  }}
                                  className="p-2 text-slate-400 hover:text-rose-600 bg-slate-50 border border-slate-100 rounded-xl cursor-pointer"
                                  title="حذف الملاحظة"
                                >
                                  <Trash2 size={14} />
                                </button>
                              </>
                            )}
                            <div className="p-2 text-slate-400 bg-slate-50 rounded-xl">
                              {isExpanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                            </div>
                          </div>
                        </div>

                        {isExpanded && note.description && (
                          <div className="mt-3 pt-3 border-t border-slate-100 pr-2">
                            <p className="text-xs text-slate-700 font-medium whitespace-pre-wrap leading-relaxed">
                              {note.description}
                            </p>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* TAB 6: EVALUATION */}
          {activeTab === "evaluation" && (
            <StudentEvaluationTab
              student={student}
              records={records}
              activeCycle={activeCycle}
              holidays={holidays}
              cycleWeeks={cycleWeeks}
              activeTrackingYear={activeTrackingYear}
              activeTrackingMonth={activeTrackingMonth}
              archiveDate={archiveDate}
              isReadOnlyArchive={isReadOnlyArchive}
            />
          )}

          {/* TAB 7: STUDENT FOLLOW-UP SHEET (كشف الطالب) */}
          {activeTab === "followupSheet" && (
            <StudentFollowupSheetView
              student={student}
              circleName={matchedCircleName}
              attendanceRecords={records}
              activeCycle={activeCycle}
              activeCycleWeeks={cycleWeeks}
              holidays={holidays}
              trackingYear={activeTrackingYear}
              trackingMonth={activeTrackingMonth}
              academicMonthStartDate={archiveDate}
              circleSettings={followupCircleSettings}
              customCircleTracks={followupCustomCircleTracks}
            />
          )}

          {/* TAB 8: STUDENT MUSHAF (مصحف الطالب) */}
          {activeTab === "mushaf" && (
            <StudentMushafReview
              student={student}
              activeCycle={activeCycle}
              isReadOnly={isReadOnlyArchive}
              onDeleteNote={
                !isReadOnlyArchive && onUpdateStudent
                  ? (noteId) => {
                      const nextNotes = (student.mushafNotes || []).filter(
                        (n) => n.id !== noteId,
                      );
                      onUpdateStudent({
                        ...student,
                        mushafNotes: nextNotes,
                        updatedAt: new Date().toISOString(),
                      });
                    }
                  : undefined
              }
            />
          )}
        </main>
      </div>

      {/* MOBILE BOTTOM NAVIGATION BAR (الشريط السفلي المخصص للجوال) */}
      <nav
        style={{ transform: "translate3d(0, 0, 0)" }}
        className="fixed bottom-0 left-0 right-0 z-40 bg-white/95 border-t border-slate-200 backdrop-blur-lg lg:hidden shadow-[0_-8px_30px_rgba(0,0,0,0.06)] select-none pb-safe py-2 pointer-events-auto"
      >
        <div className="flex items-center justify-around w-full px-1">
          {primaryMobileTabs.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => {
                  setActiveTab(tab.id);
                  setIsMobileMoreOpen(false);
                }}
                className={`flex flex-col items-center justify-center gap-1 p-1.5 transition-all shrink-0 active:scale-95 cursor-pointer ${
                  isActive ? "text-indigo-600 font-black" : "text-slate-500 font-medium"
                }`}
              >
                <div
                  className={`p-2 rounded-xl transition-all ${
                    isActive
                      ? "bg-indigo-50 text-indigo-600 border border-indigo-100/80 shadow-2xs"
                      : "bg-slate-50 text-slate-400"
                  }`}
                >
                  {tab.icon}
                </div>
                <span className="text-[10px] whitespace-nowrap leading-tight">
                  {tab.shortLabel}
                </span>
              </button>
            );
          })}

          {/* More button */}
          <button
            onClick={() => setIsMobileMoreOpen((prev) => !prev)}
            className={`flex flex-col items-center justify-center gap-1 p-1.5 transition-all shrink-0 active:scale-95 cursor-pointer ${
              isCurrentInOverflow || isMobileMoreOpen
                ? "text-indigo-600 font-black"
                : "text-slate-500 font-medium"
            }`}
          >
            <div
              className={`p-2 rounded-xl transition-all ${
                isCurrentInOverflow || isMobileMoreOpen
                  ? "bg-indigo-50 text-indigo-600 border border-indigo-100/80 shadow-2xs"
                  : "bg-slate-50 text-slate-400"
              }`}
            >
              <MoreHorizontal size={18} />
            </div>
            <span className="text-[10px] whitespace-nowrap leading-tight">
              {isCurrentInOverflow
                ? overflowMobileTabs.find((t) => t.id === activeTab)?.shortLabel
                : "المزيد"}
            </span>
          </button>
        </div>
      </nav>

      {/* Mobile More Bottom Sheet */}
      <AnimatePresence>
        {isMobileMoreOpen && (
          <div className="fixed inset-0 z-50 lg:hidden">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsMobileMoreOpen(false)}
              className="absolute inset-0 bg-slate-900/40 backdrop-blur-xs"
            />
            <motion.div
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ type: "spring", damping: 25, stiffness: 300 }}
              className="absolute bottom-0 left-0 right-0 bg-white rounded-t-3xl p-5 shadow-2xl border-t border-slate-100 max-h-[75vh] flex flex-col z-10"
              dir="rtl"
            >
              <div className="w-12 h-1.5 bg-slate-200 rounded-full mx-auto mb-4" />

              <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-100">
                <h3 className="font-extrabold text-sm text-slate-800">
                  باقي أقسام ملف الطالب
                </h3>
                <button
                  onClick={() => setIsMobileMoreOpen(false)}
                  className="p-1 rounded-lg text-slate-400 hover:bg-slate-100 cursor-pointer"
                >
                  <X size={18} />
                </button>
              </div>

              <div className="grid grid-cols-2 gap-3 overflow-y-auto py-1">
                {overflowMobileTabs.map((tab) => {
                  const isActive = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      onClick={() => {
                        setActiveTab(tab.id);
                        setIsMobileMoreOpen(false);
                      }}
                      className={`flex items-center gap-3 p-3.5 rounded-2xl transition-all cursor-pointer ${
                        isActive
                          ? "bg-indigo-600 text-white shadow-md shadow-indigo-200"
                          : "bg-slate-50 text-slate-700 border border-slate-100"
                      }`}
                    >
                      <div
                        className={`p-2 rounded-xl ${
                          isActive ? "bg-white/20 text-white" : "bg-white text-indigo-600"
                        }`}
                      >
                        {tab.icon}
                      </div>
                      <span className="text-xs font-bold">{tab.label}</span>
                    </button>
                  );
                })}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Note Delete Dialog */}
      <ConfirmDialog
        isOpen={!!noteToDelete}
        onClose={() => setNoteToDelete(null)}
        onConfirm={() => {
          if (onUpdateStudent && noteToDelete) {
            onUpdateStudent({
              ...student,
              behaviorNotes: student.behaviorNotes?.filter((n) => n.id !== noteToDelete),
            });
          }
          setNoteToDelete(null);
        }}
        title="تأكيد حذف الملاحظة"
        message="هل أنت متأكد من حذف هذه الملاحظة السلوكية أو التوجيهية وتعديلات نقاطها؟"
        confirmText="نعم، احذف الملاحظة"
        type="danger"
      />

      {/* Reset Monthly Records Dialog */}
      <ConfirmDialog
        isOpen={isResetMonthModalOpen}
        onClose={() => setIsResetMonthModalOpen(false)}
        onConfirm={handleResetCurrentMonthRecords}
        title="تأكيد تصفير سجلات الشهر الحالي"
        message={`هل أنت متأكد من تصفير سجلات الحفظ والتراكمي والمراجعة للطالب (${student.fullName}) للشهر الأكاديمي الحالي؟ سيتم مسح بيانات الرصد اليومية للشهر الحالي فقط دون التأثير على أي بيانات مؤرشفة.`}
        confirmText="نعم، قم بتصفير سجلات الشهر"
        type="danger"
      />
    </div>
  );
};
