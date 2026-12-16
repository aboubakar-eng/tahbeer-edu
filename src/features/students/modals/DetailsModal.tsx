import React, { useState, useEffect, useRef } from "react";
import {
  Users, PlusCircle, Trash2, Edit, CheckCircle, XCircle, Settings, Calendar, Clock, UserCheck, UserX, Download, FileText, MessageSquare, ChevronRight, ChevronLeft, ChevronUp, ChevronDown, Star, Save, BarChart, Award, User, Timer, CheckCircle2, Table, Compass
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import {
  Student, Teacher, AttendanceStatus, Circle, StudentSmartPlan, CycleWeek, DailyProgressRecord,
} from "../../../types";
import { getHijriParts, getSchoolWeeksInMonth, inferStartDateFromAttendance } from "../../../core/engines/calendar";
import { evaluateStudentUnifiedPeriod } from "../../../core/engines/scoring";
import { StudentSmartSetup } from "../../../components/StudentSmartSetup";
import { DetailItem, AttendanceButton } from "../../../components/CommonUI";
import { StudentTrackingTable } from "../../../components/AttendanceView";
import { downloadStudentAttendanceCsv, exportDomElementToPdf } from "../../reports";
import { ConfirmDialog } from "../../shared/modals/ConfirmDialog";
import { StudentSiblingsSection } from "../components/SiblingManagement";
import { UnconfiguredCurriculumCard } from "../components/UnconfiguredCurriculumCard";
import { hasConfiguredSmartPlan, resolveStudentSmartPlan } from "../../../core/engines/quran";

export function DetailsModal({
  students,
  student,
  records,
  circles,
  teachers,
  markAttendance,
  onUpdateStudent,
  onUpdateMultipleStudents,
  onClose,
  onEdit,
  hideEditBtn,
  archiveDate,
  archiveStartDate,
  initialTab,
  activeTrackingYear,
  activeTrackingMonth,
  activeUserRole,
  cycleWeeks,
  isReadOnly = false,
}: {
  students?: Student[];
  student: Student;
  records: any[];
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
  onClose: () => void;
  onEdit: () => void;
  hideEditBtn?: boolean;
  archiveDate?: string;
  archiveStartDate?: string;
  initialTab?: "info" | "curriculum" | "attendance" | "tracking" | "notes" | "evaluation";
  activeTrackingYear?: number;
  activeTrackingMonth?: number;
  activeUserRole?: string;
  cycleWeeks?: CycleWeek[];
  isReadOnly?: boolean;
}) {
  const [activeTab, setActiveTab] = useState<
    "info" | "curriculum" | "attendance" | "tracking" | "notes" | "evaluation"
  >(initialTab || "info");
  const [isExportingPDF, setIsExportingPDF] = useState(false);
  const [editingRecordId, setEditingRecordId] = useState<string | null>(null);

  // Student-scoped Smart Plan State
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

  // Tracking Data States
  const [trackingData, setTrackingData] = useState<Record<string, string>>(
    student.trackingData || {},
  );
  const [originalTrackingData, setOriginalTrackingData] = useState<
    Record<string, string>
  >(student.trackingData || {});
  const [isSavedToast, setIsSavedToast] = useState(false);

  const [dailyRecordsDraft, setDailyRecordsDraft] = useState<DailyProgressRecord[]>(
    student.dailyProgressRecords || [],
  );
  const [newDailyDate, setNewDailyDate] = useState<string>(() => {
    if (cycleWeeks && cycleWeeks.length > 0) return cycleWeeks[0].startDate;
    return new Date().toISOString().split("T")[0];
  });

  useEffect(() => {
    setTrackingData(student.trackingData || {});
    setOriginalTrackingData(student.trackingData || {});
    setDailyRecordsDraft(student.dailyProgressRecords || []);
  }, [student]);

  const isDailyRecordsDirty =
    JSON.stringify(dailyRecordsDraft) !== JSON.stringify(student.dailyProgressRecords || []);

  const isTrackingDirty =
    JSON.stringify(trackingData) !== JSON.stringify(originalTrackingData) || isDailyRecordsDirty;

  const handleSaveTracking = () => {
    if (isReadOnly) return;
    if (onUpdateStudent) {
      onUpdateStudent({
        ...student,
        trackingData,
        dailyProgressRecords: dailyRecordsDraft,
      });
    }
    setOriginalTrackingData({ ...trackingData });
    setIsSavedToast(true);
    setTimeout(() => setIsSavedToast(false), 3000);
  };

  const pdfRef = React.useRef<HTMLDivElement>(null);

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
    singleText += `تم الارسال بواسطة الارسال الالي\n--`;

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
    text += `تم الارسال بواسطة الارسال الالي\n--`;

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

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
      />
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 15 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 15 }}
        className="relative z-10 w-full max-w-3xl bg-white rounded-2xl shadow-xl border border-slate-100 overflow-hidden max-h-[85vh] flex flex-col"
      >
        {/* PDF Template (Hidden from view, used for export) */}
        <div
          style={{
            position: "fixed",
            left: "-10000px",
            top: "0",
            pointerEvents: "none",
          }}
        >
          <div
            ref={pdfRef}
            style={{
              width: "795px",
              padding: "40px",
              backgroundColor: "#ffffff",
              color: "#000000",
              fontFamily: "Arial, sans-serif",
              direction: "rtl",
              lineHeight: "1.4",
              boxSizing: "border-box",
            }}
          >
            {/* Header section */}
            <div
              style={{
                textAlign: "center",
                marginBottom: "35px",
                paddingBottom: "25px",
                borderBottom: "4px solid #4f46e5",
              }}
            >
              <h1
                style={{
                  fontSize: "28px",
                  fontWeight: "bold",
                  margin: "0 0 8px 0",
                  color: "#1e293b",
                }}
              >
                بيان المواظبة والانضباط المدرسي الرسمي
              </h1>
              <p
                style={{
                  fontSize: "16px",
                  margin: "0",
                  color: "#64748b",
                  fontWeight: "bold",
                }}
              >
                مدرسة التميّز - السجل الأكاديمي الرقمي
              </p>
            </div>

            {/* Student Info Table */}
            <div style={{ marginBottom: "30px" }}>
              <table
                style={{
                  width: "100%",
                  borderCollapse: "collapse",
                  border: "1px solid #000000",
                }}
              >
                <tbody>
                  <tr>
                    <td
                      style={{
                        padding: "12px",
                        border: "1px solid #000000",
                        fontWeight: "bold",
                        backgroundColor: "#f8fafc",
                        width: "120px",
                        textAlign: "right",
                      }}
                    >
                      اسم الطالب:
                    </td>
                    <td
                      style={{
                        padding: "12px",
                        border: "1px solid #000000",
                        fontSize: "18px",
                        fontWeight: "bold",
                        textAlign: "right",
                      }}
                    >
                      {student.fullName}
                    </td>
                    <td
                      style={{
                        padding: "12px",
                        border: "1px solid #000000",
                        fontWeight: "bold",
                        backgroundColor: "#f8fafc",
                        width: "100px",
                        textAlign: "right",
                      }}
                    >
                      رقم الطالب:
                    </td>
                    <td
                      style={{
                        padding: "12px",
                        border: "1px solid #000000",
                        textAlign: "right",
                      }}
                    >
                      {student.id}
                    </td>
                  </tr>
                  <tr>
                    <td
                      style={{
                        padding: "12px",
                        border: "1px solid #000000",
                        fontWeight: "bold",
                        backgroundColor: "#f8fafc",
                        textAlign: "right",
                      }}
                    >
                      رقم الهوية:
                    </td>
                    <td
                      style={{
                        padding: "12px",
                        border: "1px solid #000000",
                        textAlign: "right",
                      }}
                    >
                      {student.idNumber}
                    </td>
                    <td
                      style={{
                        padding: "12px",
                        border: "1px solid #000000",
                        fontWeight: "bold",
                        backgroundColor: "#f8fafc",
                        textAlign: "right",
                      }}
                    >
                      الجنسية:
                    </td>
                    <td
                      style={{
                        padding: "12px",
                        border: "1px solid #000000",
                        textAlign: "right",
                      }}
                    >
                      {student.nationality}
                    </td>
                  </tr>
                  <tr>
                    <td
                      style={{
                        padding: "12px",
                        border: "1px solid #000000",
                        fontWeight: "bold",
                        backgroundColor: "#f8fafc",
                        textAlign: "right",
                      }}
                    >
                      المستوى:
                    </td>
                    <td
                      style={{
                        padding: "12px",
                        border: "1px solid #000000",
                        textAlign: "right",
                      }}
                    >
                      {student.gradeLevel || "غير محدد"}
                    </td>
                    <td
                      style={{
                        padding: "12px",
                        border: "1px solid #000000",
                        fontWeight: "bold",
                        backgroundColor: "#f8fafc",
                        textAlign: "right",
                      }}
                    >
                      تاريخ الصدور:
                    </td>
                    <td
                      style={{
                        padding: "12px",
                        border: "1px solid #000000",
                        textAlign: "right",
                      }}
                    >
                      {new Date().toLocaleDateString(
                        "ar-SA-u-ca-islamic-umalqura",
                      )}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            {/* Statistics Summary - Formal Table Structure */}
            <div style={{ marginBottom: "50px", width: "100%" }}>
              <div
                style={{
                  padding: "10px 20px",
                  backgroundColor: "#1e293b",
                  color: "#ffffff",
                  fontWeight: "bold",
                  borderRadius: "10px 10px 0 0",
                  display: "inline-block",
                  fontSize: "14px",
                }}
              >
                ملخص إحصائيات الانضباط لعام 2024
              </div>
              <table
                style={{
                  width: "100%",
                  borderCollapse: "collapse",
                  border: "2px solid #1e293b",
                  tableLayout: "fixed",
                }}
              >
                <thead>
                  <tr style={{ backgroundColor: "#f1f5f9" }}>
                    <th
                      style={{
                        padding: "15px",
                        border: "1px solid #1e293b",
                        textAlign: "center",
                        fontSize: "14px",
                        width: "25%",
                      }}
                    >
                      عدد أيام المواظبة
                    </th>
                    <th
                      style={{
                        padding: "15px",
                        border: "1px solid #1e293b",
                        textAlign: "center",
                        fontSize: "14px",
                        width: "25%",
                      }}
                    >
                      عدد أيام الغياب
                    </th>
                    <th
                      style={{
                        padding: "15px",
                        border: "1px solid #1e293b",
                        textAlign: "center",
                        fontSize: "14px",
                        width: "25%",
                      }}
                    >
                      غياب بعذر رسمي
                    </th>
                    <th
                      style={{
                        padding: "15px",
                        border: "1px solid #1e293b",
                        textAlign: "center",
                        fontSize: "14px",
                        width: "25%",
                      }}
                    >
                      نسبة المواظبة الكلية
                    </th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td
                      style={{
                        padding: "25px 15px",
                        border: "1px solid #1e293b",
                        textAlign: "center",
                        fontSize: "32px",
                        fontWeight: "900",
                        color: "#059669",
                      }}
                    >
                      {
                        studentRecords.filter(
                          (r) =>
                            r.status === "present" ||
                            r.status === "late" ||
                            r.status === "excused",
                        ).length
                      }
                    </td>
                    <td
                      style={{
                        padding: "25px 15px",
                        border: "1px solid #1e293b",
                        textAlign: "center",
                        fontSize: "32px",
                        fontWeight: "900",
                        color: "#e11d48",
                      }}
                    >
                      {
                        studentRecords.filter((r) => r.status === "absent")
                          .length
                      }
                    </td>
                    <td
                      style={{
                        padding: "25px 15px",
                        border: "1px solid #1e293b",
                        textAlign: "center",
                        fontSize: "32px",
                        fontWeight: "900",
                        color: "#d97706",
                      }}
                    >
                      {
                        studentRecords.filter((r) => r.status === "excused")
                          .length
                      }
                    </td>
                    <td
                      style={{
                        padding: "25px 15px",
                        border: "1px solid #1e293b",
                        textAlign: "center",
                        fontSize: "32px",
                        fontWeight: "900",
                        color: "#4f46e5",
                      }}
                    >
                      {(() => {
                        const targetYear =
                          activeTrackingYear ?? getHijriParts(new Date()).year;
                        const targetMonth =
                          activeTrackingMonth ??
                          getHijriParts(new Date()).month;
                        const currentMonthRecords = studentRecords.filter(
                          (r) => {
                            const hijri = getHijriParts(r.date);
                            return (
                              hijri.year === targetYear &&
                              hijri.month === targetMonth
                            );
                          },
                        );
                        const absentCount = currentMonthRecords.filter(
                          (r) => r.status === "absent",
                        ).length;
                        const lateCount = currentMonthRecords.filter(
                          (r) => r.status === "late",
                        ).length;
                        const pAbsence = parseFloat(
                          localStorage.getItem("sms_penalty_absence") || "5",
                        );
                        const pLate = parseFloat(
                          localStorage.getItem("sms_penalty_late") || "2.5",
                        );
                        return Math.min(
                          100,
                          Math.max(
                            0,
                            Math.round(
                              100 - absentCount * pAbsence - lateCount * pLate,
                            ),
                          ),
                        );
                      })()}
                      %
                    </td>
                  </tr>
                </tbody>
              </table>
              <div
                style={{
                  marginTop: "15px",
                  padding: "15px",
                  border: "1px solid #e2e8f0",
                  borderRadius: "10px",
                  backgroundColor: "#f8fafc",
                }}
              >
                <p
                  style={{
                    margin: "0",
                    fontSize: "13px",
                    color: "#475569",
                    textAlign: "right",
                  }}
                >
                  <strong>ملاحظة:</strong> تم استخراج هذه البيانات بناءً على
                  إجمالي <strong>{studentRecords.length}</strong> سجل رصد معتمد
                  في النظام المدرسي الإلكتروني حتى تاريخ إصدار هذا البيان.
                </p>
              </div>
            </div>

            {/* Footer Certification */}
            <div
              style={{
                marginTop: "30px",
                borderTop: "2px solid #000000",
                paddingTop: "40px",
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <div style={{ flex: 1, textAlign: "center" }}>
                  <p
                    style={{
                      fontSize: "16px",
                      fontWeight: "bold",
                      marginBottom: "50px",
                    }}
                  >
                    ختم الإدارة المدرسية
                  </p>
                  <div
                    style={{
                      width: "120px",
                      height: "120px",
                      border: "2px dashed #94a3b8",
                      borderRadius: "50%",
                      margin: "0 auto",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    <span style={{ fontSize: "12px", color: "#94a3b8" }}>
                      مختم بختم المدرسة
                    </span>
                  </div>
                </div>

                <div
                  style={{ flex: 1, textAlign: "center", alignSelf: "center" }}
                >
                  <p
                    style={{
                      fontSize: "14px",
                      fontWeight: "bold",
                      color: "#1e293b",
                    }}
                  >
                    تم استخراج التقرير آلياً
                  </p>
                  <p style={{ fontSize: "12px", color: "#64748b" }}>
                    بتاريخ:{" "}
                    {new Date().toLocaleDateString(
                      "ar-SA-u-ca-islamic-umalqura",
                    )}
                  </p>
                  <div style={{ marginTop: "10px" }}>
                    <div
                      style={{
                        width: "40px",
                        height: "40px",
                        border: "1px solid #e2e8f0",
                        margin: "0 auto",
                      }}
                    ></div>
                  </div>
                </div>

                <div style={{ flex: 1, textAlign: "center" }}>
                  <p
                    style={{
                      fontSize: "16px",
                      fontWeight: "bold",
                      marginBottom: "70px",
                    }}
                  >
                    توقيع مدير المدرسة
                  </p>
                  <div
                    style={{
                      borderBottom: "2px solid #000000",
                      width: "180px",
                      margin: "0 auto",
                    }}
                  ></div>
                </div>
              </div>
            </div>
          </div>
        </div>
        <div className="sticky top-0 z-10 bg-white/95 backdrop-blur-md px-5 py-3.5 flex justify-between items-center border-b border-slate-100">
          <div>
            <h2 className="font-extrabold text-slate-800 text-base">تفاصيل الطالب</h2>
            <p className="text-[10px] text-slate-400 font-mono tracking-tight">
              #{student.id}
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
          >
            <XCircle size={20} />
          </button>
        </div>

        {/* Tab Switcher with Arrows */}
        <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50/80 px-3.5 py-2">
          <button
            onClick={() => {
              const tabs: (
                "info" | "curriculum" | "attendance" | "tracking" | "notes" | "evaluation"
              )[] = ["info", "curriculum", "attendance", "tracking", "notes", "evaluation"];
              const currentIndex = tabs.indexOf(activeTab);
              const nextIndex = (currentIndex - 1 + tabs.length) % tabs.length;
              setActiveTab(tabs[nextIndex]);
            }}
            className="p-1.5 rounded-lg bg-white border border-slate-200 text-slate-400 hover:text-indigo-600 transition-all shadow-2xs active:scale-95 cursor-pointer"
          >
            <ChevronRight size={18} />
            <span className="sr-only">السابق</span>
          </button>

          <div className="flex-1 flex flex-col items-center">
            <div className="flex items-center gap-1.5 text-indigo-600 font-extrabold text-xs">
              {activeTab === "info" && <Users size={16} />}
              {activeTab === "curriculum" && <Compass size={16} />}
              {activeTab === "attendance" && <Calendar size={16} />}
              {activeTab === "tracking" && <Star size={16} />}
              {activeTab === "notes" && <MessageSquare size={16} />}
              {activeTab === "evaluation" && <BarChart size={16} />}
              <span>
                {activeTab === "info"
                  ? "البيانات الأساسية"
                  : activeTab === "curriculum"
                    ? "إعداد المقررات"
                    : activeTab === "attendance"
                      ? "سجل المواظبة"
                      : activeTab === "tracking"
                        ? "متابعة الطالب"
                        : activeTab === "notes"
                          ? "الملاحظات"
                          : "التقييم والمستوى"}
              </span>
            </div>
            <div className="flex gap-1 mt-1">
              {["info", "curriculum", "attendance", "tracking", "notes", "evaluation"].map(
                (tab) => (
                  <div
                    key={tab}
                    className={`h-1 rounded-full transition-all ${activeTab === tab ? "bg-indigo-600 w-6" : "bg-slate-200 w-2.5"}`}
                  />
                ),
              )}
            </div>
          </div>

          <button
            onClick={() => {
              const tabs: (
                "info" | "curriculum" | "attendance" | "tracking" | "notes" | "evaluation"
              )[] = ["info", "curriculum", "attendance", "tracking", "notes", "evaluation"];
              const currentIndex = tabs.indexOf(activeTab);
              const nextIndex = (currentIndex + 1) % tabs.length;
              setActiveTab(tabs[nextIndex]);
            }}
            className="p-1.5 rounded-lg bg-white border border-slate-200 text-slate-400 hover:text-indigo-600 transition-all shadow-2xs active:scale-95 cursor-pointer"
          >
            <ChevronLeft size={18} />
            <span className="sr-only">التالي</span>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 sm:p-5">
          {/* Toast Notification */}
          <AnimatePresence>
            {isSavedToast && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="mb-4 p-2.5 bg-emerald-600 text-white text-xs font-black rounded-xl flex items-center justify-center gap-2 shadow-md"
              >
                <CheckCircle2 size={16} />
                <span>تم حفظ التغييرات بنجاح</span>
              </motion.div>
            )}
          </AnimatePresence>

          {activeTab === "curriculum" && (
            <div className="space-y-4">
              {!isStudentPlanConfigured && creatingPlanForStudentId !== student.id ? (
                <UnconfiguredCurriculumCard
                  studentName={student.fullName}
                  isReadOnly={isReadOnly}
                  onCreate={() => {
                    if (isReadOnly) return;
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
                  hideSaveButton={isReadOnly}
                  onChange={(updatedPlan) => {
                    if (isReadOnly) return;
                    setPlanDraftState({ studentId: student.id, plan: updatedPlan });
                  }}
                  circleId={student.circleId}
                  studentName={student.fullName}
                  onSave={(planToSave) => {
                    if (isReadOnly) return;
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

          {activeTab === "info" && (
            <div className="space-y-5">
              {/* Header Profile */}
              <div className="flex flex-col gap-2.5 text-center sm:flex-row sm:text-right sm:items-center sm:justify-between w-full border-b border-indigo-100/30 pb-3">
                <div className="flex flex-col items-center gap-2.5 text-center sm:flex-row sm:text-right">
                  <div className="h-12 w-12 flex items-center justify-center rounded-xl bg-indigo-600 text-white font-extrabold text-lg shadow-sm shrink-0">
                    {(student?.fullName || 'ط').charAt(0)}
                  </div>
                  <div>
                    <div className="flex items-center gap-2 justify-center sm:justify-start">
                      <h3 className="text-lg font-extrabold text-slate-900">
                        {student.fullName}
                      </h3>
                      {student.isVerified && activeUserRole !== "teacher" && (
                        <span className="flex items-center gap-1 bg-emerald-50 text-emerald-600 px-2 py-0.5 rounded-md text-[10px] font-extrabold border border-emerald-100">
                          <CheckCircle2 size={12} />
                          موثق
                        </span>
                      )}
                    </div>
                    {activeUserRole !== "teacher" && (
                    <div className="mt-0.5 flex items-center gap-2 justify-center sm:justify-start flex-wrap">
                      <div
                        className={`inline-flex items-center gap-1 rounded-md px-2.5 py-0.5 text-[11px] font-extrabold ${
                          student.status === "active"
                            ? "bg-emerald-100/80 text-emerald-700"
                            : "bg-slate-100 text-slate-500"
                        }`}
                      >
                        {student.status === "active" ? (
                          <CheckCircle size={12} />
                        ) : (
                          <XCircle size={12} />
                        )}
                        {student.status === "active" ? "نشط" : "غير نشط"}
                      </div>
                    </div>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2 mt-2 sm:mt-0">
                  {onUpdateStudent && !isReadOnly && activeUserRole !== "teacher" && (
                    <button
                      onClick={() =>
                        onUpdateStudent({
                          ...student,
                          isVerified: !student.isVerified,
                        })
                      }
                      className={`flex-1 sm:flex-none flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                        student.isVerified
                          ? "bg-rose-50 text-rose-600 hover:bg-rose-100 border border-rose-100"
                          : "bg-emerald-50 text-emerald-600 hover:bg-emerald-100 border border-emerald-100"
                      }`}
                    >
                      {student.isVerified ? (
                        <XCircle size={14} />
                      ) : (
                        <CheckCircle2 size={14} />
                      )}
                      {student.isVerified
                        ? "إلغاء التوثيق"
                        : "تأكيد بيانات الطالب"}
                    </button>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-x-6 gap-y-3.5 sm:grid-cols-3">
                {activeUserRole !== "teacher" && (
                  <>
                    <DetailItem label="الجنسية" value={student.nationality} />
                    <DetailItem label="العمر" value={`${student.age} سنة`} />
                    <DetailItem
                      label="السنة الدراسية"
                      value={student.gradeLevel || "غير محدد"}
                    />
                    <div className="space-y-1">
                      <div className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider">
                        الحلقة
                      </div>
                      <div className="flex items-center gap-2 relative group">
                        <span className="text-xs font-bold text-slate-800">
                          {student.circleId
                            ? circles.find((c) => c.id === student.circleId)
                                ?.name || "غير محدد"
                            : "غير محدد"}
                        </span>
                        {onUpdateStudent && !isReadOnly && (
                          <div className="relative">
                            <button className="text-slate-400 hover:text-indigo-600 transition-colors cursor-pointer p-1 rounded-md hover:bg-slate-100">
                              <Settings size={12} />
                            </button>
                            <div className="absolute right-0 top-full mt-1 w-44 bg-white rounded-xl shadow-lg border border-slate-100 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all z-20 p-2">
                              <div className="text-[11px] font-bold text-slate-500 mb-1.5 px-2">
                                تغيير الحلقة
                              </div>
                              <button
                                onClick={() =>
                                  onUpdateStudent({
                                    ...student,
                                    circleId: undefined,
                                  })
                                }
                                className="w-full text-right px-2 py-1 text-xs font-bold text-slate-700 hover:bg-slate-50 rounded-lg transition-colors cursor-pointer"
                              >
                                غير مسجل بحلقة
                              </button>
                              {circles.map((c) => (
                                <button
                                  key={c.id}
                                  onClick={() =>
                                    onUpdateStudent({ ...student, circleId: c.id })
                                  }
                                  className="w-full text-right px-2 py-1 text-xs font-bold text-slate-700 hover:bg-slate-50 rounded-lg transition-colors cursor-pointer"
                                >
                                  {c.name}
                                </button>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  </>
                )}
                
                {/* Always shown items */}
                <DetailItem label="رقم الطالب" value={student.idNumber} />
                <DetailItem label="اللغة" value={student.language} />
                
                {activeUserRole !== "teacher" && (
                  <DetailItem
                    label="التسجيل"
                    value={new Date(student.registrationDate).toLocaleDateString(
                      "ar-SA-u-ca-islamic-umalqura",
                    )}
                  />
                )}
              </div>

              <div className="rounded-xl bg-slate-50/80 p-4 space-y-4 border border-slate-100">
                <div>
                  <h4 className="font-extrabold text-xs text-indigo-600 mb-2.5 border-b border-indigo-100/60 pb-1.5">
                    بيانات التواصل
                  </h4>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 text-xs">
                    <DetailItem
                      label="رقم هاتف الطالب"
                      value={student.phone}
                      copyable
                    />
                    {activeUserRole !== "teacher" && (
                      <DetailItem
                        label="اسم ولي الأمر"
                        value={student.guardianName}
                      />
                    )}
                    <DetailItem
                      label="رقم ولي الأمر"
                      value={student.guardianPhone}
                      copyable
                    />
                    <DetailItem
                      label="علاقة ولي الأمر"
                      value={student.guardianRelation}
                    />
                  </div>
                </div>

                {activeUserRole !== "teacher" && (
                  <div>
                    <h4 className="font-extrabold text-xs text-rose-600 mb-2.5 border-b border-rose-100/60 pb-1.5">
                      بيانات الطوارئ
                    </h4>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 text-xs">
                      <DetailItem
                        label="رقم الطوارئ"
                        value={student.emergencyPhone}
                        copyable
                      />
                      <DetailItem
                        label="صلة القرابة"
                        value={student.emergencyRelation}
                      />
                    </div>
                  </div>
                )}
                
                {students && (
                  <StudentSiblingsSection
                    student={student}
                    students={students}
                    circles={circles}
                    compact
                    isReadOnly={isReadOnly || activeUserRole === "teacher"}
                    onUpdateStudent={onUpdateStudent}
                    onUpdateMultipleStudents={onUpdateMultipleStudents}
                  />
                )}
              </div>
            </div>
          )}

          {activeTab === "tracking" && (
            <div className="space-y-4">
              <div className="flex items-center gap-3 p-3.5 bg-slate-50/80 rounded-xl border border-slate-100">
                <div className="h-10 w-10 bg-white rounded-lg flex items-center justify-center text-slate-400 shadow-2xs shrink-0">
                  <Star size={20} />
                </div>
                <div>
                  <h3 className="text-sm font-extrabold text-slate-800">
                    متابعة الطالب
                  </h3>
                  <p className="text-xs text-slate-500 font-bold">
                    سجل متابعة الحفظ والمراجعة وتعديل الدرجات المحفوظة
                  </p>
                </div>
              </div>

              {(dailyRecordsDraft.length > 0 || (!isReadOnly && activeUserRole !== "teacher" && onUpdateStudent)) && (
                <div className="bg-white rounded-2xl border border-slate-200/80 p-4 space-y-3" data-testid="daily-records-archive-editor">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h4 className="text-xs font-black text-slate-800">
                      سجلات الرصد اليومي المحفوظة ({dailyRecordsDraft.length})
                    </h4>
                    {!isReadOnly && activeUserRole !== "teacher" && onUpdateStudent && (
                      <div className="flex items-center gap-1.5">
                        <input
                          type="date"
                          value={newDailyDate}
                          onChange={(e) => setNewDailyDate(e.target.value)}
                          className="h-8 px-2 rounded-lg border border-slate-200 text-xs font-mono text-slate-700"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            if (!newDailyDate) return;
                            const exists = dailyRecordsDraft.some((r) => r.date === newDailyDate);
                            if (exists) return;
                            setDailyRecordsDraft((prev) => [
                              ...prev,
                              {
                                date: newDailyDate,
                                surahName: "",
                                fromAyah: 1,
                                toAyah: 1,
                                totalPages: 0,
                                memorizationPages: 0,
                                cumulativePages: 0,
                                reviewPages: 0,
                                mistakesCount: 0,
                                memorizationMistakes: 0,
                                cumulativeMistakes: 0,
                                reviewMistakes: 0,
                                isApproved: true,
                              },
                            ]);
                          }}
                          className="h-8 px-3 rounded-lg bg-emerald-800 hover:bg-emerald-900 text-white text-[11px] font-bold cursor-pointer"
                        >
                          إضافة سجل يومي
                        </button>
                      </div>
                    )}
                  </div>

                  {dailyRecordsDraft.length > 0 ? (
                    <div className="overflow-x-auto">
                      <table className="w-full text-right text-xs border-collapse">
                        <thead>
                          <tr className="bg-slate-50 border-y border-slate-200 text-[11px] font-extrabold text-slate-600">
                            <th className="py-2 px-2">التاريخ</th>
                            <th className="py-2 px-2 text-center">حفظ (أوجه)</th>
                            <th className="py-2 px-2 text-center">تراكمي (أوجه)</th>
                            <th className="py-2 px-2 text-center">مراجعة (أوجه)</th>
                            <th className="py-2 px-2 text-center">أخطاء</th>
                            {!isReadOnly && activeUserRole !== "teacher" && (
                              <th className="py-2 px-2 text-center w-10">حذف</th>
                            )}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {dailyRecordsDraft.map((rec, idx) => {
                            const updateRecField = (field: keyof DailyProgressRecord, rawVal: string) => {
                              const num = Math.max(0, Number(rawVal) || 0);
                              setDailyRecordsDraft((prev) =>
                                prev.map((item, i) => {
                                  if (i !== idx) return item;
                                  const next: DailyProgressRecord = { ...item, [field]: num };
                                  if (field === "memorizationMistakes") {
                                    next.mistakesCount =
                                      num + (Number(item.cumulativeMistakes) || 0) + (Number(item.reviewMistakes) || 0);
                                  }
                                  if (
                                    field === "memorizationPages" ||
                                    field === "cumulativePages" ||
                                    field === "reviewPages"
                                  ) {
                                    next.totalPages =
                                      (Number(next.memorizationPages) || 0) +
                                      (Number(next.cumulativePages) || 0) +
                                      (Number(next.reviewPages) || 0);
                                  }
                                  return next;
                                }),
                              );
                            };
                            return (
                              <tr key={`${rec.date}-${idx}`}>
                                <td className="py-1.5 px-2 font-mono text-[11px] text-slate-700" dir="ltr">
                                  {rec.date}
                                </td>
                                <td className="py-1 px-1 text-center">
                                  <input
                                    type="number"
                                    step="0.5"
                                    min="0"
                                    readOnly={isReadOnly || activeUserRole === "teacher"}
                                    value={rec.memorizationPages ?? 0}
                                    onChange={(e) => updateRecField("memorizationPages", e.target.value)}
                                    className="w-16 h-8 text-center rounded-lg border border-slate-200 font-mono text-xs font-bold"
                                  />
                                </td>
                                <td className="py-1 px-1 text-center">
                                  <input
                                    type="number"
                                    step="0.5"
                                    min="0"
                                    readOnly={isReadOnly || activeUserRole === "teacher"}
                                    value={rec.cumulativePages ?? 0}
                                    onChange={(e) => updateRecField("cumulativePages", e.target.value)}
                                    className="w-16 h-8 text-center rounded-lg border border-slate-200 font-mono text-xs font-bold"
                                  />
                                </td>
                                <td className="py-1 px-1 text-center">
                                  <input
                                    type="number"
                                    step="0.5"
                                    min="0"
                                    readOnly={isReadOnly || activeUserRole === "teacher"}
                                    value={rec.reviewPages ?? 0}
                                    onChange={(e) => updateRecField("reviewPages", e.target.value)}
                                    className="w-16 h-8 text-center rounded-lg border border-slate-200 font-mono text-xs font-bold"
                                  />
                                </td>
                                <td className="py-1 px-1 text-center">
                                  <input
                                    type="number"
                                    min="0"
                                    readOnly={isReadOnly || activeUserRole === "teacher"}
                                    value={rec.memorizationMistakes ?? rec.mistakesCount ?? 0}
                                    onChange={(e) => updateRecField("memorizationMistakes", e.target.value)}
                                    className="w-14 h-8 text-center rounded-lg border border-rose-200 text-rose-700 font-mono text-xs font-bold"
                                  />
                                </td>
                                {!isReadOnly && activeUserRole !== "teacher" && (
                                  <td className="py-1 px-1 text-center">
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setDailyRecordsDraft((prev) => prev.filter((_, i) => i !== idx))
                                      }
                                      className="p-1 text-slate-400 hover:text-rose-600 rounded cursor-pointer"
                                      title="حذف السجل"
                                    >
                                      <Trash2 size={14} />
                                    </button>
                                  </td>
                                )}
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  ) : (
                    <p className="text-[11px] font-bold text-slate-400">
                      لا توجد سجلات رصد يومي محفوظة لهذا الطالب؛ يمكنك إضافة سجل يومي أو تعديل جدول المتابعة أدناه.
                    </p>
                  )}
                </div>
              )}

              <StudentTrackingTable
                data={trackingData}
                onChange={(k, v) => {
                  if (isReadOnly) return;
                  setTrackingData((prev) => ({ ...prev, [k]: v }));
                }}
                year={activeTrackingYear}
                month={activeTrackingMonth}
                cycleWeeks={cycleWeeks}
                isReadOnly={isReadOnly}
              />
            </div>
          )}

          {activeTab === "attendance" && (
            <div className="space-y-3.5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 mb-1">
                <h3 className="font-extrabold text-slate-800 text-sm">
                  تاريخ المواظبة والغياب
                </h3>
                <div className="flex gap-2">
                  <button
                    onClick={exportCSV}
                    className="flex-1 sm:flex-none flex items-center justify-center gap-1.5 rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-200 transition-all border border-slate-200 active:scale-95 cursor-pointer"
                  >
                    <Download size={14} />
                    CSV
                  </button>
                  <button
                    onClick={exportPDF}
                    disabled={isExportingPDF}
                    className="flex-1 sm:flex-none flex items-center justify-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-indigo-700 transition-all shadow-2xs active:scale-95 cursor-pointer disabled:opacity-50"
                  >
                    <FileText size={14} />
                    {isExportingPDF ? "جاري التحميل..." : "PDF"}
                  </button>
                </div>
              </div>

              {studentRecords.length === 0 ? (
                <div className="py-8 text-center text-xs text-slate-400 border-2 border-dashed border-slate-100 rounded-xl">
                  <FileText className="mx-auto mb-2 opacity-20" size={32} />
                  لا يوجد سجلات حضور لهذا الطالب حتى الآن.
                </div>
              ) : (
                <div className="space-y-2.5">
                  {studentRecords.map((record) => (
                    <div
                      key={record.id}
                      className="group relative p-3 bg-white rounded-xl border border-slate-100 hover:border-indigo-200 transition-all shadow-2xs"
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2.5">
                          <div
                            className={`h-8 w-8 flex items-center justify-center rounded-lg text-white shadow-2xs ${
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
                              <UserCheck size={14} />
                            ) : record.status === "late" ? (
                              <Timer size={14} />
                            ) : record.status === "absent" ? (
                              <UserX size={14} />
                            ) : (
                              <Clock size={14} />
                            )}
                          </div>
                          <div>
                            <p className="font-extrabold text-slate-700 text-xs leading-tight">
                              {(() => {
                                const [y, m, d] = (record.date || "").split("-");
                                if (!y || !m || !d) return "تاريخ غير معروف";
                                return new Date(
                                  Number(y),
                                  Number(m) - 1,
                                  Number(d),
                                ).toLocaleDateString(
                                  "ar-SA-u-ca-islamic-umalqura",
                                  {
                                    weekday: "long",
                                    year: "numeric",
                                    month: "long",
                                    day: "numeric",
                                  },
                                );
                              })()}
                            </p>
                            <span
                              className={`text-[10px] font-extrabold uppercase mt-0.5 inline-block ${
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
                        {!isReadOnly && (
                          <button
                            onClick={() =>
                              setEditingRecordId(
                                editingRecordId === record.id ? null : record.id,
                              )
                            }
                            className="p-1.5 text-slate-300 hover:bg-slate-50 hover:text-indigo-600 rounded-lg transition-all cursor-pointer"
                          >
                            <Settings size={14} />
                          </button>
                        )}
                      </div>

                      <AnimatePresence>
                        {editingRecordId === record.id && (
                          <motion.div
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: "auto", opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            className="overflow-hidden"
                          >
                            <div className="mt-4 pt-4 border-t border-slate-50 space-y-3">
                              <div className="grid grid-cols-2 lg:grid-cols-4 gap-2">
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
                                className="w-full text-xs p-3 rounded-xl border border-slate-100 bg-slate-50 outline-none focus:ring-2 focus:ring-indigo-100 transition-all min-h-[60px] resize-none"
                              />
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>

                      {record.note && (
                        <div className="mt-3 p-3 bg-slate-50/80 rounded-xl border border-slate-100/50">
                          <p className="text-xs text-slate-600 leading-relaxed italic pr-2 border-r-2 border-indigo-200">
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

          {activeTab === "notes" && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 bg-slate-50/80 rounded-xl border border-slate-100">
                <div className="flex items-center gap-3">
                  <div className="relative h-10 w-10 bg-white rounded-lg flex items-center justify-center text-slate-400 shadow-2xs shrink-0">
                    <MessageSquare size={20} />
                    {student.behaviorNotes &&
                      student.behaviorNotes.length > 0 && (
                        <div
                          className={`absolute -top-1.5 -right-1.5 font-extrabold text-[10px] px-1.5 py-0.5 rounded-md shadow-2xs border ${
                            student.behaviorNotes.reduce(
                              (sum, count) => sum + count.pointsDeducted,
                              0,
                            ) >= 0
                              ? "bg-emerald-50 text-emerald-600 border-emerald-200"
                              : "bg-rose-50 text-rose-600 border-rose-200"
                          }`}
                        >
                          {student.behaviorNotes.reduce(
                            (sum, count) => sum + count.pointsDeducted,
                            0,
                          ) > 0
                            ? "+"
                            : ""}
                          {student.behaviorNotes.reduce(
                            (sum, count) => sum + count.pointsDeducted,
                            0,
                          )}
                        </div>
                      )}
                  </div>
                  <div>
                    <h3 className="text-sm font-extrabold text-slate-800">
                      سجل السلوك والملاحظات
                    </h3>
                    <p className="text-xs text-slate-500 font-bold">
                      إضافة واستعراض الملاحظات السلوكية والتوجيهية والنقاط
                    </p>
                  </div>
                </div>
                {!isCreatingNote && (
                  <div className="flex items-center gap-2 w-full sm:w-auto shrink-0 flex-wrap sm:flex-nowrap">
                    {student.behaviorNotes &&
                      student.behaviorNotes.length > 0 && (
                        <button
                          onClick={handleDownloadNotes}
                          className="flex-1 sm:flex-none flex items-center justify-center gap-1.5 bg-slate-100 text-slate-700 px-3 py-1.5 rounded-lg text-xs font-bold hover:bg-slate-200 active:scale-95 transition-all cursor-pointer border border-slate-200"
                        >
                          <Download size={14} />
                          تحميل الملاحظات
                        </button>
                      )}
                    {!isReadOnly && (
                      <button
                        onClick={() => setIsCreatingNote(true)}
                        className="flex-1 sm:flex-none flex items-center justify-center gap-1.5 bg-indigo-600 text-white px-3 py-1.5 rounded-lg text-xs font-bold shadow-2xs hover:bg-indigo-700 active:scale-95 transition-all cursor-pointer"
                      >
                        <PlusCircle size={14} />
                        إضافة ملاحظة
                      </button>
                    )}
                  </div>
                )}
              </div>

              {isCreatingNote && (
                <div className="bg-white border-2 border-indigo-100 rounded-xl p-4 shadow-2xs space-y-3.5 relative overflow-hidden">
                  <div className="absolute top-0 right-0 w-1.5 h-full bg-indigo-500" />
                  <h4 className="font-extrabold text-slate-800 text-xs flex items-center gap-1.5">
                    <MessageSquare size={16} className="text-indigo-500" />
                    {editingNoteId ? "تعديل الملاحظة" : "ملاحظة جديدة"}
                  </h4>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    <div className="md:col-span-1">
                      <label className="block text-[11px] font-bold text-slate-500 mb-1">
                        عنوان الملاحظة
                      </label>
                      <input
                        type="text"
                        value={newNote.title}
                        onChange={(e) =>
                          setNewNote({ ...newNote, title: e.target.value })
                        }
                        className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 font-bold text-slate-700 text-xs outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-50 transition-all"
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
                        onChange={(e) =>
                          setNewNote({ ...newNote, date: e.target.value })
                        }
                        className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 font-bold text-slate-700 text-xs outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-50 transition-all"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-500 mb-1">
                        نقاط السلوك (أو خصم)
                      </label>
                      <div className="relative">
                        <input
                          type="number"
                          value={
                            newNote.pointsDeducted === 0
                              ? ""
                              : newNote.pointsDeducted
                          }
                          onChange={(e) => {
                            const val = e.target.value;
                            if (val === "" || val === "-") {
                              setNewNote({ ...newNote, pointsDeducted: val });
                            } else {
                              setNewNote({
                                ...newNote,
                                pointsDeducted: parseInt(val) || 0,
                              });
                            }
                          }}
                          className="w-full bg-slate-50 border border-slate-200 rounded-lg pl-10 pr-3 py-1.5 font-bold text-slate-700 text-xs outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-50 transition-all text-left"
                          placeholder="0"
                          dir="ltr"
                        />
                        <div className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none">
                          <span className="text-[10px] font-bold text-slate-400">
                            نقطة
                          </span>
                        </div>
                      </div>
                      <p className="text-[10px] text-slate-400 mt-1 font-bold">
                        أدخل قيمة سالبة للخصم (مثل -5) أو موجبة للإضافة
                      </p>
                    </div>
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-500 mb-1">
                      التفاصيل / الوصف
                    </label>
                    <textarea
                      value={newNote.description}
                      onChange={(e) =>
                        setNewNote({ ...newNote, description: e.target.value })
                      }
                      className="w-full h-20 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs font-medium text-slate-700 resize-none outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-50 transition-all leading-relaxed"
                      placeholder="وصف الملاحظة بالتفصيل..."
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-500 mb-1">
                      صورة مرفقة (اختياري)
                    </label>
                    <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center">
                      <input
                        type="file"
                        accept="image/*"
                        id="note-image"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) {
                            const reader = new FileReader();
                            reader.onload = (event) => {
                              const img = new Image();
                              img.onload = () => {
                                const canvas = document.createElement("canvas");
                                const MAX_WIDTH = 800;
                                const MAX_HEIGHT = 800;
                                let width = img.width;
                                let height = img.height;

                                if (width > height) {
                                  if (width > MAX_WIDTH) {
                                    height *= MAX_WIDTH / width;
                                    width = MAX_WIDTH;
                                  }
                                } else {
                                  if (height > MAX_HEIGHT) {
                                    width *= MAX_HEIGHT / height;
                                    height = MAX_HEIGHT;
                                  }
                                }

                                canvas.width = width;
                                canvas.height = height;
                                const ctx = canvas.getContext("2d");
                                if (ctx) {
                                  ctx.drawImage(img, 0, 0, width, height);
                                  const dataUrl = canvas.toDataURL(
                                    "image/jpeg",
                                    0.6,
                                  );
                                  setNewNote({ ...newNote, image: dataUrl });
                                }
                              };
                              img.src = event.target?.result as string;
                            };
                            reader.readAsDataURL(file);
                          }
                        }}
                      />
                      <label
                        htmlFor="note-image"
                        className="flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50 text-slate-600 font-bold text-xs cursor-pointer hover:bg-slate-100 hover:text-indigo-600 transition-all border-dashed"
                      >
                        <PlusCircle size={14} />
                        اختيار صورة...
                      </label>
                      {newNote.image && (
                        <div className="relative group rounded-lg overflow-hidden border border-slate-200 w-14 h-14 shrink-0 shadow-2xs">
                          <img
                            src={newNote.image}
                            alt="Preview"
                            className="w-full h-full object-cover"
                          />
                          <button
                            onClick={(e) => {
                              e.preventDefault();
                              setNewNote({ ...newNote, image: "" });
                            }}
                            className="absolute inset-0 bg-black/50 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="flex gap-2 justify-end pt-3 border-t border-slate-100">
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
                      className="px-4 py-1.5 rounded-lg text-slate-500 font-bold hover:bg-slate-100 active:scale-95 transition-all text-xs cursor-pointer"
                    >
                      إلغاء
                    </button>
                    <button
                      onClick={() => {
                        if (onUpdateStudent && newNote.title) {
                          const numericPoints =
                            parseInt(newNote.pointsDeducted as any) || 0;
                          if (editingNoteId) {
                            onUpdateStudent({
                              ...student,
                              behaviorNotes: student.behaviorNotes?.map((n) =>
                                n.id === editingNoteId
                                  ? {
                                      ...n,
                                      ...newNote,
                                      pointsDeducted: numericPoints,
                                      date: newNote.date || n.date,
                                    }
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
                              behaviorNotes: [
                                note,
                                ...(student.behaviorNotes || []),
                              ],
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
                      className="px-5 py-1.5 rounded-lg bg-indigo-600 text-white font-bold disabled:opacity-50 hover:bg-indigo-700 shadow-2xs active:scale-95 transition-all text-xs flex items-center gap-1.5 cursor-pointer"
                    >
                      <Save size={14} />
                      حفظ الملاحظة
                    </button>
                  </div>
                </div>
              )}

              {(!student.behaviorNotes || student.behaviorNotes.length === 0) &&
              !isCreatingNote ? (
                <div className="py-10 text-center text-slate-400 border-2 border-dashed border-slate-200 rounded-xl bg-slate-50/50">
                  <MessageSquare
                    className="mx-auto mb-2 text-slate-300"
                    size={36}
                  />
                  <p className="font-extrabold text-sm text-slate-600 mb-1">
                    لا يوجد ملاحظات مسجلة
                  </p>
                  <p className="text-xs font-medium text-slate-400">
                    يمكنك إضافة ملاحظات سلوكية أو توجيهية للطالب لتسجيل نقاط
                    الخصم أو الإضافة.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {student.behaviorNotes?.map((note) => {
                    const isExpanded = expandedNoteId === note.id;
                    const isPositive = note.pointsDeducted >= 0;
                    return (
                      <div
                        key={note.id}
                        className="bg-white border border-slate-100 rounded-xl p-3.5 shadow-2xs relative overflow-hidden group hover:border-indigo-100 transition-all"
                      >
                        <div
                          className={`absolute top-0 right-0 w-1.5 h-full ${isPositive ? "bg-emerald-500" : "bg-rose-500"}`}
                        />

                        <div
                          className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 pr-2 cursor-pointer"
                          onClick={() =>
                            setExpandedNoteId(isExpanded ? null : note.id)
                          }
                        >
                          <div className="flex-1">
                            <h4 className="font-extrabold text-slate-800 text-sm flex flex-wrap items-center gap-2">
                              {note.title}
                              {!isPositive && (
                                <span className="bg-rose-50 text-rose-600 border border-rose-100 text-[10px] px-2 py-0.5 rounded-md font-bold flex items-center gap-1">
                                  سلبية{" "}
                                  {note.pointsDeducted !== 0
                                    ? `| خصم ${Math.abs(note.pointsDeducted)} نقطة`
                                    : ""}
                                </span>
                              )}
                              {isPositive && (
                                <span className="bg-emerald-50 text-emerald-600 border border-emerald-100 text-[10px] px-2 py-0.5 rounded-md font-bold flex items-center gap-1">
                                  إيجابية{" "}
                                  {note.pointsDeducted !== 0
                                    ? `| إضافة ${Math.abs(note.pointsDeducted)} نقطة`
                                    : ""}
                                </span>
                              )}
                            </h4>
                            <p className="text-xs text-slate-400 font-bold mt-1 flex items-center gap-1">
                              <Clock size={11} />
                              {note.date
                                ? getFormattedDate(note.date)
                                : "غير محدد"}
                            </p>
                          </div>
                          <div className="flex items-center gap-1.5 self-end sm:self-start">
                            <button
                              onClick={(e) => handleDownloadSingleNote(e, note)}
                              className="text-slate-400 hover:text-slate-600 transition-all bg-slate-50 border border-slate-100 p-1.5 rounded-lg group-hover:bg-slate-100 group-hover:border-slate-200 group-hover:text-slate-700 cursor-pointer"
                              title="تحميل الملاحظة"
                            >
                              <Download size={14} />
                            </button>
                            {!isReadOnly && (
                              <>
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setIsCreatingNote(true);
                                    setEditingNoteId(note.id);
                                    setNewNote({ ...note });
                                  }}
                                  className="text-slate-400 hover:text-indigo-600 transition-all bg-slate-50 border border-slate-100 p-1.5 rounded-lg group-hover:bg-indigo-50 group-hover:border-indigo-100 group-hover:text-indigo-600 cursor-pointer"
                                  title="تعديل الملاحظة"
                                >
                                  <Edit size={14} />
                                </button>
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setNoteToDelete(note.id);
                                  }}
                                  className="text-slate-400 hover:text-white hover:bg-rose-500 transition-all bg-slate-50 border border-slate-100 p-1.5 rounded-lg group-hover:bg-rose-50 group-hover:border-rose-100 group-hover:text-rose-500 cursor-pointer"
                                  title="حذف الملاحظة"
                                >
                                  <Trash2 size={14} />
                                </button>
                              </>
                            )}
                            <div className="text-slate-400 bg-slate-50 border border-slate-100 p-1.5 rounded-lg pointer-events-none">
                              {isExpanded ? (
                                <ChevronUp size={14} />
                              ) : (
                                <ChevronDown size={14} />
                              )}
                            </div>
                          </div>
                        </div>

                        {isExpanded && (
                          <div className="mt-3 pt-3 border-t border-slate-100 animate-in fade-in slide-in-from-top-2 duration-200">
                            {note.description && (
                              <div className="pr-2 pl-2 py-0.5">
                                <p className="text-xs text-slate-600 leading-relaxed font-medium whitespace-pre-wrap">
                                  {note.description}
                                </p>
                              </div>
                            )}

                            {note.image && (
                              <div className="mt-3 pr-2">
                                <img
                                  src={note.image}
                                  alt="مرفق الملاحظة"
                                  className="max-h-52 rounded-xl border border-slate-200 shadow-2xs object-cover"
                                />
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {activeTab === "evaluation" && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 bg-slate-50/80 rounded-xl border border-slate-100">
                <div className="flex items-center gap-3">
                  <div className="relative h-10 w-10 bg-white rounded-lg flex items-center justify-center text-slate-400 shadow-2xs shrink-0">
                    <Award size={20} />
                  </div>
                  <div>
                    <h3 className="text-sm font-extrabold text-slate-800">
                      التقييم والمستوى
                    </h3>
                    <p className="text-xs text-slate-500 font-bold">
                      تقرير تفصيلي عن الأداء الأسبوعي والشهري للطالب
                    </p>
                  </div>
                </div>
              </div>

              {(() => {
                const clamp = (val: number) =>
                  Math.max(0, Math.min(100, Math.round(val)));
                const calcScore = (
                  amount: number,
                  total: number,
                  mistakes: number,
                ) => {
                  const p = parseFloat(
                    localStorage.getItem("sms_penalty_mistake") || "5",
                  );
                  const base = (amount / (total || 1)) * 100; // avoid divide by zero
                  if (total === 0)
                    return amount > 0 ? clamp(100 - mistakes * p) : null;
                  return clamp(base - mistakes * p);
                };

                const now = archiveDate ? new Date(archiveDate) : new Date();
                const hijriNow = getHijriParts(now);
                const currentYear =
                  activeTrackingYear !== undefined
                    ? activeTrackingYear
                    : hijriNow.year;
                const currentMonth =
                  activeTrackingMonth !== undefined
                    ? activeTrackingMonth
                    : hijriNow.month;
                const resolvedStart = archiveDate
                  ? archiveStartDate || inferStartDateFromAttendance(records || [])
                  : undefined;
                const unusedDate_ = now; // to keep compiler happy if unused
                const schoolWeeks = getSchoolWeeksInMonth(
                  currentYear,
                  currentMonth,
                  resolvedStart,
                );

                const hasCycleWeeks = Array.isArray(cycleWeeks) && cycleWeeks.length > 0;
                const cycleWeeklyEvaluations = hasCycleWeeks
                  ? cycleWeeks.map((cw) => {
                      const wScore = evaluateStudentUnifiedPeriod(
                        {
                          attendanceRecords: records || [],
                          activeTrackingYear,
                          activeTrackingMonth,
                        },
                        { ...student, trackingData, dailyProgressRecords: dailyRecordsDraft },
                        {
                          period: "week",
                          week: cw.weekNumber,
                          cycle: {
                            id: "details-cycle",
                            name: "الدورة",
                            startDate: cycleWeeks[0].startDate,
                            endDate: cycleWeeks[cycleWeeks.length - 1].endDate,
                            createdAt: archiveDate || cycleWeeks[0].startDate,
                          },
                          cycleWeeks,
                        }
                      );
                      const [sy, sm, sd] = cw.startDate.split("-").map(Number);
                      const [ey, em, ed] = cw.endDate.split("-").map(Number);
                      return {
                        week: cw.weekNumber,
                        start: new Date(sy, (sm || 1) - 1, sd || 1),
                        end: new Date(ey, (em || 1) - 1, ed || 1),
                        academicAverage: wScore.hasData && wScore.academicScore !== null ? Math.round(wScore.academicScore) : null,
                        memScore: wScore.memScore ?? 0,
                        cumScore: wScore.cumScore ?? 0,
                        revScore: wScore.revScore ?? 0,
                        memAmount: wScore.totalMemAmount,
                        memTotal: wScore.totalMemTarget,
                        cumAmount: wScore.totalCumAmount,
                        cumTotal: wScore.totalCumTarget,
                        revAmount: wScore.totalRevAmount,
                        revTotal: wScore.totalRevTarget,
                        mistakes: wScore.totalMistakes,
                        presentDays: wScore.purePresentCount,
                        lateDays: wScore.lateCount,
                        absentDays: wScore.absentCount,
                        excusedDays: wScore.excusedCount,
                        presentCount: wScore.presentCount,
                        validSchoolDays: wScore.eligibleWorkingDays,
                        daysTracked:
                          wScore.purePresentCount + wScore.lateCount + wScore.absentCount + wScore.excusedCount,
                        attendanceScore: wScore.hasData && wScore.attendanceScore !== null ? Math.round(wScore.attendanceScore) : null,
                        totalWeeklyAvg: wScore.hasData && wScore.overall !== null ? Math.round(wScore.overall) : null,
                        hasTrackingData: wScore.hasData,
                      };
                    })
                  : null;

                const weeklyEvaluations = cycleWeeklyEvaluations || schoolWeeks.map((weekObj) => {
                  const week = weekObj.weekNum;
                  const memTotal =
                    Number(trackingData[`${week}-memorization-total`]) || 0;
                  const cumTotal =
                    Number(trackingData[`${week}-cumulative-total`]) || 0;
                  const revTotal =
                    Number(trackingData[`${week}-review-total`]) || 0;

                  let memAmount = 0,
                    memMistakes = 0;
                  let cumAmount = 0,
                    cumMistakes = 0;
                  let revAmount = 0,
                    revMistakes = 0;

                  for (let i = 0; i < 5; i++) {
                    memAmount +=
                      Number(
                        trackingData[`${week}-${i}-memorization-amount`],
                      ) || 0;
                    memMistakes +=
                      Number(
                        trackingData[`${week}-${i}-memorization-mistakes`],
                      ) || 0;
                    cumAmount +=
                      Number(trackingData[`${week}-${i}-cumulative-amount`]) ||
                      0;
                    cumMistakes +=
                      Number(
                        trackingData[`${week}-${i}-cumulative-mistakes`],
                      ) || 0;
                    revAmount +=
                      Number(trackingData[`${week}-${i}-review-amount`]) || 0;
                    revMistakes +=
                      Number(trackingData[`${week}-${i}-review-mistakes`]) || 0;
                  }

                  const totalAcademicAmount = memAmount + cumAmount + revAmount;
                  const totalAcademicTarget = memTotal + cumTotal + revTotal;
                  const totalMistakes = memMistakes + cumMistakes + revMistakes;

                  let academicAverage: number | null = null;
                  if (totalAcademicTarget > 0 || totalAcademicAmount > 0) {
                    // 1. نسبة الإنجاز (الكمية)
                    let achievementPercentage = 0;
                    if (totalAcademicTarget > 0) {
                      achievementPercentage = clamp((totalAcademicAmount / totalAcademicTarget) * 100);
                    } else {
                      achievementPercentage = 100;
                    }

                    // 2. نسبة الإتقان (الجودة والخصم العادل)
                    let masteryPercentage = 100;
                    if (totalAcademicAmount > 0) {
                      const pMistake = parseFloat(localStorage.getItem("sms_penalty_mistake") || "5");
                      const discount = (totalMistakes / totalAcademicAmount) * pMistake;
                      masteryPercentage = clamp(100 - discount);
                    } else if (totalMistakes > 0) {
                      masteryPercentage = 0;
                    }

                    // 3. النسبة الأكاديمية النهائية
                    academicAverage = (achievementPercentage * masteryPercentage) / 100;
                  }

                  const weekRecords = records.filter((r) => {
                    if (r.studentId !== student.id) return false;
                    if (!r || !r.date || typeof r.date !== 'string') return false;
                    const [y, m, day] = r.date.split("-");
                    const recordTime = new Date(
                      Number(y),
                      Number(m) - 1,
                      Number(day),
                    ).getTime();
                    const startTime = new Date(
                      weekObj.start.getFullYear(),
                      weekObj.start.getMonth(),
                      weekObj.start.getDate(),
                    ).getTime();
                    const endTime = new Date(
                      weekObj.end.getFullYear(),
                      weekObj.end.getMonth(),
                      weekObj.end.getDate(),
                    ).getTime();
                    return recordTime >= startTime && recordTime <= endTime;
                  });

                  let presentDays = 0, lateDays = 0, absentDays = 0, excusedDays = 0;
                  weekRecords.forEach(r => {
                    if (r.status === 'present') presentDays++;
                    else if (r.status === 'late') lateDays++;
                    else if (r.status === 'absent') absentDays++;
                    else if (r.status === 'excused') excusedDays++;
                  });

                  const pLate = parseFloat(localStorage.getItem("sms_penalty_late") || "2.5");
                  const partialLateDay = Math.max(0, 1 - (pLate / 100));
                  
                  const pExcused = parseFloat(localStorage.getItem("sms_penalty_excused") || "0");
                  const partialExcusedDay = Math.max(0, 1 - (pExcused / 100));
                  let attendanceScore: number | null = null;
                  const totalExpectedDays = presentDays + lateDays + absentDays + excusedDays;
                  if (totalExpectedDays > 0) {
                    const effectiveAttendanceDays = presentDays + (excusedDays * partialExcusedDay) + (lateDays * partialLateDay);
                    attendanceScore = clamp((effectiveAttendanceDays / totalExpectedDays) * 100);
                  }

                  const weightAcademic = parseFloat(localStorage.getItem("sms_weight_academic") || "60");
                  const weightAttendance = parseFloat(localStorage.getItem("sms_weight_attendance") || "25");
                  const weightBehavior = parseFloat(localStorage.getItem("sms_weight_behavior") || "15");
                  const totalWeight = weightAcademic + weightAttendance + weightBehavior || 100;
                  const wA = weightAcademic / totalWeight;
                  const wAtt = weightAttendance / totalWeight;
                  const wBeh = weightBehavior / totalWeight;

                  let totalWeeklyAvg: number | null = null;
                  if (academicAverage !== null || attendanceScore !== null) {
                    const effAcademic = academicAverage !== null ? academicAverage : 0;
                    const effAttendance = attendanceScore !== null ? attendanceScore : 0;
                    totalWeeklyAvg = Math.round((effAcademic * wA) + (effAttendance * wAtt) + (100 * wBeh));
                    totalWeeklyAvg = clamp(totalWeeklyAvg);
                  }

                  const validSchoolDays = 5;

                                    return {
                    week,
                    start: weekObj.start,
                    end: weekObj.end,
                    academicAverage: academicAverage !== null ? Math.round(academicAverage) : null,
                    memScore: memTotal > 0 ? clamp((memAmount / memTotal) * 100) : 0,
                    cumScore: cumTotal > 0 ? clamp((cumAmount / cumTotal) * 100) : 0,
                    revScore: revTotal > 0 ? clamp((revAmount / revTotal) * 100) : 0,
                    memAmount, memTotal, cumAmount, cumTotal, revAmount, revTotal, mistakes: totalMistakes,
                    presentDays, lateDays, absentDays, excusedDays,
                    presentCount: presentDays + excusedDays + lateDays,
                    validSchoolDays,
                    daysTracked: weekRecords.length,
                    attendanceScore: attendanceScore !== null ? Math.round(attendanceScore) : null,
                    totalWeeklyAvg,
                    hasTrackingData: (totalAcademicTarget > 0 || totalAcademicAmount > 0),
                  };
                });

                                                const totalMemAmount = weeklyEvaluations.reduce((sum, w) => sum + (w.memAmount || 0), 0);
                const totalCumAmount = weeklyEvaluations.reduce((sum, w) => sum + (w.cumAmount || 0), 0);
                const totalRevAmount = weeklyEvaluations.reduce((sum, w) => sum + (w.revAmount || 0), 0);
                const totalMemTarget = weeklyEvaluations.reduce((sum, w) => sum + (w.memTotal || 0), 0);
                const totalCumTarget = weeklyEvaluations.reduce((sum, w) => sum + (w.cumTotal || 0), 0);
                const totalRevTarget = weeklyEvaluations.reduce((sum, w) => sum + (w.revTotal || 0), 0);
                const totalMistakes = weeklyEvaluations.reduce((sum, w) => sum + (w.mistakes || 0), 0);

                let validAcademicWeeks = 0;
                let sumAcademicScore = 0;
                let validAttendanceWeeks = 0;
                let sumAttendanceScore = 0;

                weeklyEvaluations.forEach(w => {
                  if (w.academicAverage !== null) {
                    sumAcademicScore += w.academicAverage;
                    validAcademicWeeks++;
                  }
                  if (w.attendanceScore !== null) {
                    sumAttendanceScore += w.attendanceScore;
                    validAttendanceWeeks++;
                  }
                });

                let monthlyAcademic: number | null = null;
                if (validAcademicWeeks > 0) {
                  monthlyAcademic = sumAcademicScore / validAcademicWeeks;
                }

                const behaviorPoints = student.behaviorNotes
                  ? student.behaviorNotes
                      .filter((n) => {
                        if (hasCycleWeeks && cycleWeeks) {
                          const cycleStart = cycleWeeks[0].startDate;
                          const cycleEnd = cycleWeeks[cycleWeeks.length - 1].endDate;
                          const nDate = (n.date || "").split("T")[0];
                          if (nDate >= cycleStart && nDate <= cycleEnd) return true;
                        }
                        const hijri = n.trackingYear !== undefined && n.trackingMonth !== undefined ? { year: n.trackingYear, month: n.trackingMonth } : getHijriParts(n.date);
                        return (
                          hijri.year === currentYear &&
                          hijri.month === currentMonth
                        );
                      })
                      .reduce((sum, n) => sum + n.pointsDeducted, 0)
                  : 0;

                const behaviorScore = clamp(100 + behaviorPoints);

                const totalPresentDays = weeklyEvaluations.reduce((sum, w) => sum + (w.presentDays || 0), 0);
                const totalExcusedDays = weeklyEvaluations.reduce((sum, w) => sum + (w.excusedDays || 0), 0);
                const totalLateDays = weeklyEvaluations.reduce((sum, w) => sum + (w.lateDays || 0), 0);
                const totalAbsentDays = weeklyEvaluations.reduce((sum, w) => sum + (w.absentDays || 0), 0);

                let monthlyAttendance: number | null = null;
                if (validAttendanceWeeks > 0) {
                  monthlyAttendance = sumAttendanceScore / validAttendanceWeeks;
                }

                const weightAcademic = parseFloat(localStorage.getItem("sms_weight_academic") || "60");
                const weightAttendance = parseFloat(localStorage.getItem("sms_weight_attendance") || "25");
                const weightBehavior = parseFloat(localStorage.getItem("sms_weight_behavior") || "15");
                const totalWeight = weightAcademic + weightAttendance + weightBehavior || 100;
                const wA = weightAcademic / totalWeight;
                const wAtt = weightAttendance / totalWeight;
                const wBeh = weightBehavior / totalWeight;

                let finalMonthlyPercentage: number | null = null;
                if (hasCycleWeeks && cycleWeeks) {
                  const synthRes = evaluateStudentUnifiedPeriod(
                    {
                      attendanceRecords: records || [],
                      activeTrackingYear,
                      activeTrackingMonth,
                    },
                    { ...student, trackingData, dailyProgressRecords: dailyRecordsDraft },
                    {
                      period: "month",
                      cycle: {
                        id: "archive-eval",
                        name: "الدورة",
                        startDate: cycleWeeks[0].startDate,
                        endDate: cycleWeeks[cycleWeeks.length - 1].endDate,
                        createdAt: archiveDate || cycleWeeks[0].startDate,
                      },
                      cycleWeeks,
                    }
                  );
                  if (synthRes.hasData) {
                    monthlyAcademic = synthRes.academicScore;
                    monthlyAttendance = synthRes.attendanceScore;
                    finalMonthlyPercentage = synthRes.overall;
                  }
                } else if (monthlyAcademic !== null || monthlyAttendance !== null || behaviorPoints !== 0) {
                  const effAcademic = monthlyAcademic !== null ? monthlyAcademic : 0;
                  const effAttendance = monthlyAttendance !== null ? monthlyAttendance : 0;
                  finalMonthlyPercentage = Math.round((effAcademic * wA) + (effAttendance * wAtt) + (behaviorScore * wBeh));
                  finalMonthlyPercentage = clamp(finalMonthlyPercentage);
                }
                
                // Set default display values if null
                const displayMonthlyAcademic = monthlyAcademic !== null ? Math.round(monthlyAcademic) : 0;
                const displayMonthlyAttendance = monthlyAttendance !== null ? Math.round(monthlyAttendance) : 0;
                const displayFinalPercentage = finalMonthlyPercentage !== null ? Math.round(finalMonthlyPercentage) : 0;

                return (
                  <div className="space-y-6">
                    <div className="bg-indigo-600 rounded-[2rem] p-6 text-white shadow-xl shadow-indigo-200">
                      <div className="flex flex-col md:flex-row gap-6 items-center justify-between">
                        <div>
                          <h4 className="text-xl font-black mb-1">
                            {hasCycleWeeks ? "النسبة النهائية للدورة" : "النسبة النهائية للشهر"}
                          </h4>
                          <p className="text-indigo-200 text-sm font-bold">
                            متوسط تقييمات الأداء الأكاديمي مع درجة السلوك
                            والمواظبة
                          </p>
                        </div>
                        <div className="text-5xl font-black">
                          {finalMonthlyPercentage !== null ? `${finalMonthlyPercentage}%` : '-'}
                        </div>
                      </div>
                      <div className="mt-6 pt-6 border-t border-indigo-500/30 grid grid-cols-1 sm:grid-cols-3 gap-4">
                        <div className="bg-indigo-700/50 rounded-2xl p-4 text-center">
                          <span className="block text-indigo-200 text-xs font-bold mb-1">
                            الأداء الأكاديمي
                          </span>
                          <span className="text-2xl font-black">
                            {monthlyAcademic !== null ? `${Math.round(monthlyAcademic)}%` : '-'}
                          </span>
                        </div>
                        <div className="bg-indigo-700/50 rounded-2xl p-4 text-center">
                          <span className="block text-indigo-200 text-xs font-bold mb-1">
                            السلوك (
                            {behaviorPoints > 0
                              ? `+${behaviorPoints}`
                              : behaviorPoints}
                            )
                          </span>
                          <span className="text-2xl font-black">
                            {behaviorScore} / 100
                          </span>
                        </div>
                        <div className="bg-indigo-700/50 rounded-2xl p-4 text-center">
                          <span className="block text-indigo-200 text-xs font-bold mb-1">
                            المواظبة
                          </span>
                          <span className="text-2xl font-black">
                            {monthlyAttendance !== null ? `${Math.round(monthlyAttendance)}%` : '-'}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                      {weeklyEvaluations.map((we) => (
                        <div
                          key={we.week}
                          className="bg-white rounded-3xl border border-slate-100 shadow-sm p-5 relative overflow-hidden group hover:shadow-md transition-all"
                        >
                          <div
                            className={`absolute top-0 right-0 w-1.5 h-full ${we.totalWeeklyAvg >= 90 ? "bg-emerald-500" : we.totalWeeklyAvg >= 75 ? "bg-indigo-500" : we.totalWeeklyAvg >= 50 ? "bg-amber-500" : "bg-rose-500"}`}
                          />
                          <div className="flex justify-between items-center mb-4 pr-3">
                            <div>
                              <h4 className="font-black text-slate-800 text-lg">
                                الأسبوع {we.week}
                              </h4>
                              <p className="text-[10px] font-bold text-slate-400 mt-0.5">
                                {we.start.toLocaleDateString(
                                  "ar-SA-u-ca-islamic-umalqura",
                                  { month: "short", day: "numeric" },
                                )}{" "}
                                -{" "}
                                {we.end.toLocaleDateString(
                                  "ar-SA-u-ca-islamic-umalqura",
                                  { month: "short", day: "numeric" },
                                )}
                              </p>
                            </div>
                            <span className="bg-slate-50 text-slate-800 font-black text-xl px-3 py-1 rounded-xl">
                              {we.totalWeeklyAvg}%
                            </span>
                          </div>

                          <div className="space-y-4 pr-3">
                            <div>
                              <div className="flex justify-between text-xs font-bold text-slate-500 mb-1">
                                <span>معدل الحفظ والمراجعة</span>
                                <span>{we.academicAverage}%</span>
                              </div>
                              <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                                <div
                                  className="h-full bg-indigo-500 rounded-full transition-all"
                                  style={{ width: `${we.academicAverage}%` }}
                                />
                              </div>
                              <div className="flex gap-2 mt-2">
                                <span className="text-[10px] font-bold text-slate-400 bg-slate-50 px-2 py-0.5 rounded-md border border-slate-100">
                                  حفظ: {we.memScore}%
                                </span>
                                <span className="text-[10px] font-bold text-slate-400 bg-slate-50 px-2 py-0.5 rounded-md border border-slate-100">
                                  تراكمي: {we.cumScore}%
                                </span>
                                <span className="text-[10px] font-bold text-slate-400 bg-slate-50 px-2 py-0.5 rounded-md border border-slate-100">
                                  مراجعة: {we.revScore}%
                                </span>
                              </div>
                            </div>

                            <div>
                              <div className="flex justify-between text-xs font-bold text-slate-500 mb-1">
                                <span>المواظبة</span>
                                <span
                                  className={
                                    we.presentCount < we.validSchoolDays
                                      ? "text-rose-500"
                                      : "text-emerald-500"
                                  }
                                >
                                  {we.presentCount} / {we.validSchoolDays}
                                </span>
                              </div>
                              <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                                <div
                                  className={`h-full rounded-full transition-all ${we.presentCount < we.validSchoolDays ? "bg-amber-400" : "bg-emerald-500"}`}
                                  style={{ width: `${we.attendanceScore}%` }}
                                />
                              </div>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })()}
            </div>
          )}
        </div>

        <div className="p-3 bg-slate-50/90 flex flex-col sm:flex-row gap-2 justify-end items-center border-t border-slate-200/80">
          {!hideEditBtn && !isReadOnly && activeUserRole !== "teacher" && activeTab === "info" && (
            <button
              onClick={onEdit}
              className="w-full sm:w-auto px-4 py-1.5 text-xs font-extrabold rounded-lg bg-indigo-600 text-white shadow-2xs hover:bg-indigo-700 active:scale-95 transition-all cursor-pointer"
            >
              تعديل البيانات
            </button>
          )}
          {activeTab === "tracking" && !isReadOnly && (
            <button
              onClick={handleSaveTracking}
              disabled={!isTrackingDirty && !isSavedToast}
              className={`w-full sm:w-auto px-4 py-1.5 text-xs font-extrabold rounded-lg transition-all ${
                isSavedToast
                  ? "bg-emerald-600 text-white shadow-2xs"
                  : isTrackingDirty
                    ? "bg-indigo-600 text-white shadow-2xs hover:bg-indigo-700 active:scale-95 cursor-pointer"
                    : "bg-slate-200 text-slate-400 cursor-not-allowed"
              }`}
            >
              <span className="flex items-center justify-center gap-1.5">
                {isSavedToast ? <CheckCircle size={14} /> : <Save size={14} />}
                {isSavedToast ? "تم الحفظ" : "حفظ المتابعة"}
              </span>
            </button>
          )}
          <button
            onClick={onClose}
            className="w-full sm:w-auto px-4 py-1.5 text-xs font-bold rounded-lg text-slate-600 bg-white border border-slate-200 hover:bg-slate-100 active:scale-95 transition-all cursor-pointer"
          >
            إغلاق النافذة
          </button>
        </div>
      </motion.div>

      <ConfirmDialog
        isOpen={!!noteToDelete}
        onClose={() => setNoteToDelete(null)}
        onConfirm={() => {
          if (onUpdateStudent && noteToDelete) {
            onUpdateStudent({
              ...student,
              behaviorNotes: student.behaviorNotes?.filter(
                (n) => n.id !== noteToDelete,
              ),
            });
          }
          setNoteToDelete(null);
        }}
        title="تأكيد حذف الملاحظة"
        message="هل أنت متأكد من حذف هذه الملاحظة السلوكية أو التوجيهية وتعديلات نقاطها؟"
        confirmText="نعم، احذف الملاحظة"
        type="danger"
      />
    </div>
  );
}
