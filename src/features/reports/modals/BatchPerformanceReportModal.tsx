import React, { useState, useRef } from "react";
import {
  FileText,
  X,
  BarChart,
  SlidersHorizontal,
  User,
  CheckCircle2,
  Printer,
  Copy,
  Calendar,
  Check,
  AlertCircle,
  FileSpreadsheet,
  FileType,
  Download,
  Share2
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { Student, Circle, Teacher, AttendanceRecord } from "../../../types";
import { ACADEMIC_MONTHS, getCurrentAcademicWeek, getHijriParts } from "../../../core/engines/calendar";
import {
  calculateStudentWeeklyTarget,
  formatQuranSegmentText,
  calculateTargetSegment,
  calculateCumulativeSegment,
  linesToPages,
  isMemorizationOffDay
} from "../../../core/engines/quran";
import { getBlockById, getQuranBlocksByTrack, resolveCumulativeReviewStatus } from "../../../data/quranBlocks";
import { getSurahByNumber } from "../../../data/quranMetadata";
import { BaraaLogo } from "../../../components/BrandComponents";
import { evaluateStudentUnifiedPeriod } from "../../../core/engines/scoring";
import { useCircleSettings } from "../../../context/CircleSettingsContext";
import { getRecordsForDateO1 } from "../../../core/engines/data";

import { getStudentReportMetrics } from "../metrics/studentReportMetrics";
export { getStudentReportMetrics };

export interface BatchPerformanceReportModalProps {
  isOpen: boolean;
  onClose: () => void;
  selectedStudents: Student[];
  circles: Circle[];
  teachers: Teacher[];
  attendanceRecords: AttendanceRecord[];
  activeTrackingYear?: number;
  activeTrackingMonth?: number;
  siteName?: string;
  siteLogo?: string;
  calculateStudentStats?: (
    student: Student,
    period: "daily" | "week" | "month" | "year",
    options?: { year?: number; month?: number; week?: number; date?: string }
  ) => any;
}

export function BatchPerformanceReportModal({
  isOpen,
  onClose,
  selectedStudents,
  circles,
  teachers,
  attendanceRecords,
  activeTrackingYear = 1447,
  activeTrackingMonth = 0,
  siteName = "مجمع تحبير القرآنية",
  siteLogo,
  calculateStudentStats
}: BatchPerformanceReportModalProps) {
  const { settings: globalCircleSettings, getCircleTracks, getCircleGeneralSettings } = useCircleSettings();
  const [activeTab, setActiveTab] = useState<"preview" | "options">("preview");
  const [reportType, setReportType] = useState<"daily" | "weekly" | "monthly" | "annual">("daily");
  
  // Date State
  const todayStr = new Date().toISOString().split("T")[0];
  const [selectedDate, setSelectedDate] = useState<string>(todayStr);
  const [selectedWeek, setSelectedWeek] = useState<number>(() => getCurrentAcademicWeek(activeTrackingYear, activeTrackingMonth));
  const [selectedMonth, setSelectedMonth] = useState<number>(activeTrackingMonth);
  const [selectedYear, setSelectedYear] = useState<number>(activeTrackingYear);

  const resolveStudentCircleSettings = (circleId?: string) => {
    const circleTracks = circleId ? getCircleTracks(circleId) : undefined;
    const circleGen = circleId ? getCircleGeneralSettings(circleId) : null;
    const effSettings = {
      ...globalCircleSettings,
      workingDaysPerWeek: circleGen?.workingDaysPerWeek || globalCircleSettings.workingDaysPerWeek || 5,
      weeklyWorkingDays: circleGen?.workingDaysPerWeek || globalCircleSettings.weeklyWorkingDays || 5,
      enableWeeklyConsolidation: Boolean(circleGen?.enableWeeklyConsolidation),
    };
    return { effSettings, circleTracks };
  };

  const dayAttByStudentId = React.useMemo(() => {
    const dayRecs = getRecordsForDateO1(attendanceRecords, selectedDate);
    const map = new Map<string, AttendanceRecord>();
    for (let i = 0; i < dayRecs.length; i++) {
      map.set(dayRecs[i].studentId, dayRecs[i]);
    }
    return map;
  }, [attendanceRecords, selectedDate]);

  const handleDateChange = (newDateStr: string) => {
    setSelectedDate(newDateStr);
    if (newDateStr) {
      const h = getHijriParts(newDateStr);
      setSelectedYear(h.year);
      setSelectedMonth(h.month);
      setSelectedWeek(getCurrentAcademicWeek(h.year, h.month));
    }
  };

  // Field Display Checkboxes (Options State)
  const [showSurahAyahMem, setShowSurahAyahMem] = useState(true);
  const [showSurahAyahCum, setShowSurahAyahCum] = useState(true);
  const [showSurahAyahRev, setShowSurahAyahRev] = useState(true);

  const [showPagesMemVersusTarget, setShowPagesMemVersusTarget] = useState(true);
  const [showPagesCumVersusTarget, setShowPagesCumVersusTarget] = useState(true);
  const [showPagesRevVersusTarget, setShowPagesRevVersusTarget] = useState(true);

  const [showOverallScore, setShowOverallScore] = useState(true);
  const [showDailyAttendance, setShowDailyAttendance] = useState(true);

  const [showPresentDaysCount, setShowPresentDaysCount] = useState(true);
  const [showAbsentDaysCount, setShowAbsentDaysCount] = useState(true);
  const [showLateDaysCount, setShowLateDaysCount] = useState(true);
  const [showExcusedDaysCount, setShowExcusedDaysCount] = useState(true);

  const [showCircleName, setShowCircleName] = useState(true);
  const [showTeacherName, setShowTeacherName] = useState(true);
  const [showMistakesCount, setShowMistakesCount] = useState(true);

  // Circle Percentage Calculation Mode: all_students vs attendees_only
  const [circleCalcMode, setCircleCalcMode] = useState<"all_students" | "attendees_only">("all_students");

  // Format Selection Modal State (3 options: PDF, CSV, Text)
  const [isFormatChoiceModalOpen, setIsFormatChoiceModalOpen] = useState(false);

  // UI feedback state
  const [copiedText, setCopiedText] = useState(false);

  const reportRef = useRef<HTMLDivElement>(null);

  if (!isOpen) return null;

  // Helper to accurately calculate student's report performance score via Unified Evaluation Engine
  const calcStudentReportScore = (
    student: Student,
    targetPeriodType: "daily" | "week" | "month" | "year",
    stats: any,
    _metrics: any,
    _attRecord: AttendanceRecord | undefined,
    _hasRecitation: boolean
  ): number => {
    if (student.enrollmentStatus === "on_leave") return 100;

    if (stats?.overall !== null && stats?.overall !== undefined && !isNaN(stats.overall)) {
      return Math.max(0, Math.min(100, Math.round(stats.overall)));
    }

    const unified = evaluateStudentUnifiedPeriod(
      {
        attendanceRecords,
        globalCircleSettings,
        getCircleTracks,
        getCircleGeneralSettings,
        activeTrackingYear,
        activeTrackingMonth,
      },
      student,
      {
        period: targetPeriodType,
        date: selectedDate,
        year: selectedYear,
        month: selectedMonth,
        week: selectedWeek,
      }
    );

    if (unified.overall !== null && unified.overall !== undefined && !isNaN(unified.overall)) {
      return Math.max(0, Math.min(100, Math.round(unified.overall)));
    }

    return 0;
  };

  // Helper to format date string nicely
  const getPeriodLabel = () => {
    if (reportType === "daily") return `يومي بتاريخ ${selectedDate}`;
    if (reportType === "weekly") return `أسبوعي (الأسبوع ${selectedWeek} - ${ACADEMIC_MONTHS[selectedMonth]} ${selectedYear}هـ)`;
    if (reportType === "monthly") return `شهري (شهر ${ACADEMIC_MONTHS[selectedMonth]} ${selectedYear}هـ)`;
    return `سنوي (عام ${selectedYear}هـ)`;
  };

  // 1. Export Option: Standalone HTML Report Page
  const handleOpenPrintHtmlPage = () => {
    setIsFormatChoiceModalOpen(false);

    // Group selected students by circle
    const circlesMap = new Map<string, Student[]>();
    selectedStudents.forEach((student) => {
      const cId = student.circleId || "no_circle";
      if (!circlesMap.has(cId)) circlesMap.set(cId, []);
      circlesMap.get(cId)!.push(student);
    });

    let overallScoresSum = 0;
    let totalPresentCount = 0;
    let totalMistakesCount = 0;
    let studentCountWithStats = 0;
    let overallAttendeesCount = 0;
    let overallAttendeesScoreSum = 0;

    let tablesHtml = "";

    circlesMap.forEach((cStudents, circleId) => {
      const circle = circles.find((c) => c.id === circleId);
      const teacher = teachers.find((t) => t.id === circle?.teacherId);

      tablesHtml += `
        <div class="section-bar">
          <span>${circle ? circle.name : "بدون حلقة"} (${circle?.period || "العصر"}) ${teacher ? ` - المعلم: ${teacher.fullName}` : ''}</span>
          <span class="count">عدد الطلاب: ${cStudents.length}</span>
        </div>
        <table>
          <thead>
            <tr>
              <th style="width: 35px;">#</th>
              <th style="text-align: right;">اسم الطالب</th>
              ${showCircleName ? '<th>الحلقة</th>' : ''}
              ${showTeacherName ? '<th>المعلم</th>' : ''}
              ${reportType === "daily" && showDailyAttendance ? '<th>حالة الحضور</th>' : ''}
              ${reportType !== "daily" && showPresentDaysCount ? '<th>حضور</th>' : ''}
              ${reportType !== "daily" && showAbsentDaysCount ? '<th>غياب</th>' : ''}
              ${reportType !== "daily" && showLateDaysCount ? '<th>تأخير</th>' : ''}
              ${reportType !== "daily" && showExcusedDaysCount ? '<th>عذر</th>' : ''}
              ${showOverallScore ? '<th>النسبة العامة</th>' : ''}
              ${showSurahAyahMem ? '<th>تسميع الحفظ</th>' : ''}
              ${showPagesMemVersusTarget ? '<th>أوجه الحفظ</th>' : ''}
              ${showSurahAyahCum ? '<th>تسميع التراكمي</th>' : ''}
              ${showPagesCumVersusTarget ? '<th>أوجه التراكمي</th>' : ''}
              ${showSurahAyahRev ? '<th>تسميع المراجعة</th>' : ''}
              ${showPagesRevVersusTarget ? '<th>أوجه المراجعة</th>' : ''}
              ${showMistakesCount ? '<th>الأخطاء</th>' : ''}
            </tr>
          </thead>
          <tbody>
      `;

      let circleScoresSum = 0;
      let circlePresentSum = 0;
      let circleAbsentSum = 0;
      let circleLateSum = 0;
      let circleExcusedSum = 0;
      let circleMemActualSum = 0;
      let circleMemTargetSum = 0;
      let circleHasMemTrack = false;
      let circleCumActualSum = 0;
      let circleCumTargetSum = 0;
      let circleRevActualSum = 0;
      let circleRevTargetSum = 0;
      let circleMistakesSum = 0;
      let circleAttendeesCount = 0;
      let circleAttendeesScoreSum = 0;

      const { effSettings, circleTracks } = resolveStudentCircleSettings(circleId);

      cStudents.forEach((student, idx) => {
        const attRecord = dayAttByStudentId.get(student.id);
        const prog = student.dailyProgressRecords?.find((pr) => pr.date === selectedDate);
        const hasRecitation = Boolean(
          prog && (
            (prog.totalPages && prog.totalPages > 0) ||
            (prog.memorizationPages && prog.memorizationPages > 0) ||
            (prog.cumulativePages && prog.cumulativePages > 0) ||
            (prog.reviewPages && prog.reviewPages > 0) ||
            Boolean(prog.isApproved) ||
            Boolean(prog.memorizationDetails?.displayText)
          )
        );

        const targetPeriodType = reportType === "daily" ? "daily" : reportType === "weekly" ? "week" : reportType === "annual" ? "year" : "month";
        const stats = calculateStudentStats
          ? calculateStudentStats(
              student,
              targetPeriodType,
              { date: selectedDate, year: selectedYear, month: selectedMonth, week: selectedWeek }
            )
          : null;

        const metrics = getStudentReportMetrics(student, selectedDate, selectedWeek, reportType, stats, effSettings, circleTracks);
        const overallScore = calcStudentReportScore(student, targetPeriodType, stats, metrics, attRecord, hasRecitation);
        overallScoresSum += overallScore;
        studentCountWithStats++;

        const isAttendingToday = attRecord
          ? (attRecord.status === "present" || attRecord.status === "late")
          : hasRecitation;

        if (isAttendingToday) {
          circleAttendeesCount++;
          circleAttendeesScoreSum += overallScore;
          overallAttendeesCount++;
          overallAttendeesScoreSum += overallScore;
        }

        totalMistakesCount += metrics.mistakesCount;
        circleMistakesSum += metrics.mistakesCount;

        const presDays = stats?.presentCount ?? (attRecord?.status === "present" || hasRecitation ? 1 : 0);
        const absDays = stats?.absentCount ?? (attRecord?.status === "absent" ? 1 : 0);
        const lateDays = stats?.lateCount ?? (attRecord?.status === "late" ? 1 : 0);
        const excDays = stats?.excusedCount ?? (attRecord?.status === "excused" ? 1 : 0);

        circlePresentSum += presDays;
        circleAbsentSum += absDays;
        circleLateSum += lateDays;
        circleExcusedSum += excDays;

        if (metrics.memPagesVsTarget !== "لا يوجد مقرر") {
          circleHasMemTrack = true;
          circleMemActualSum += metrics.memActual;
          circleMemTargetSum += metrics.memTarget;
        }
        if (metrics.cumPagesVsTarget !== "لا يوجد مقرر") {
          circleCumActualSum += metrics.cumActual;
          circleCumTargetSum += metrics.cumTarget;
        }
        if (metrics.revPagesVsTarget !== "لا يوجد مقرر") {
          circleRevActualSum += metrics.revActual;
          circleRevTargetSum += metrics.revTarget;
        }

        totalPresentCount += presDays;
        circleScoresSum += overallScore;

        let attStatusText = "غير مسجل";
        if (attRecord?.status === "present") attStatusText = "حاضر";
        else if (attRecord?.status === "late") attStatusText = "متأخر";
        else if (attRecord?.status === "excused") attStatusText = "بعذر";
        else if (attRecord?.status === "absent") attStatusText = "غائب";
        else if (hasRecitation) attStatusText = "حاضر";

        tablesHtml += `
          <tr>
            <td>${idx + 1}</td>
            <td style="font-weight: 700; text-align: right;">${student.fullName}</td>
            ${showCircleName ? `<td>${circle?.name || "بدون حلقة"}</td>` : ''}
            ${showTeacherName ? `<td>${teacher?.fullName || "غير محدد"}</td>` : ''}
            ${reportType === "daily" && showDailyAttendance ? `<td>${attStatusText}</td>` : ''}
            ${reportType !== "daily" && showPresentDaysCount ? `<td>${stats?.presentCount ?? 0}</td>` : ''}
            ${reportType !== "daily" && showAbsentDaysCount ? `<td>${stats?.absentCount ?? 0}</td>` : ''}
            ${reportType !== "daily" && showLateDaysCount ? `<td>${stats?.lateCount ?? 0}</td>` : ''}
            ${reportType !== "daily" && showExcusedDaysCount ? `<td>${stats?.excusedCount ?? 0}</td>` : ''}
            ${showOverallScore ? `<td style="font-weight: 700; color: #1e3a5f;">${overallScore}%</td>` : ''}
            ${showSurahAyahMem ? `<td style="font-size: 11px;">${metrics.memText}</td>` : ''}
            ${showPagesMemVersusTarget ? `<td>${metrics.memPagesVsTarget}</td>` : ''}
            ${showSurahAyahCum ? `<td style="font-size: 11px;">${metrics.cumText}</td>` : ''}
            ${showPagesCumVersusTarget ? `<td>${metrics.cumPagesVsTarget}</td>` : ''}
            ${showSurahAyahRev ? `<td style="font-size: 11px;">${metrics.revText}</td>` : ''}
            ${showPagesRevVersusTarget ? `<td>${metrics.revPagesVsTarget}</td>` : ''}
            ${showMistakesCount ? `<td>${metrics.mistakesCount}</td>` : ''}
          </tr>
        `;
      });

      const circleAvgScore = circleCalcMode === "attendees_only"
        ? (circleAttendeesCount > 0 ? Math.round(circleAttendeesScoreSum / circleAttendeesCount) : 0)
        : (cStudents.length > 0 ? Math.round(circleScoresSum / cStudents.length) : 0);

      const fmtSumVsTarget = (act: number, tgt: number, forceZeroTarget = false) =>
        tgt > 0 || forceZeroTarget ? `${Number(act.toFixed(1))} من ${Number(tgt.toFixed(1))}` : "-";

      tablesHtml += `
          <tr class="total-row">
            <td colspan="${2 + (showCircleName ? 1 : 0) + (showTeacherName ? 1 : 0)}">إجمالي ومعدل ${circle ? circle.name : "الحلقة"}</td>
            ${reportType === "daily" && showDailyAttendance ? `<td>-</td>` : ''}
            ${reportType !== "daily" && showPresentDaysCount ? `<td>${circlePresentSum}</td>` : ''}
            ${reportType !== "daily" && showAbsentDaysCount ? `<td>${circleAbsentSum}</td>` : ''}
            ${reportType !== "daily" && showLateDaysCount ? `<td>${circleLateSum}</td>` : ''}
            ${reportType !== "daily" && showExcusedDaysCount ? `<td>${circleExcusedSum}</td>` : ''}
            ${showOverallScore ? `<td>${circleAvgScore}%</td>` : ''}
            ${showSurahAyahMem ? `<td>-</td>` : ''}
            ${showPagesMemVersusTarget ? `<td>${fmtSumVsTarget(circleMemActualSum, circleMemTargetSum, circleHasMemTrack)}</td>` : ''}
            ${showSurahAyahCum ? `<td>-</td>` : ''}
            ${showPagesCumVersusTarget ? `<td>${fmtSumVsTarget(circleCumActualSum, circleCumTargetSum)}</td>` : ''}
            ${showSurahAyahRev ? `<td>-</td>` : ''}
            ${showPagesRevVersusTarget ? `<td>${fmtSumVsTarget(circleRevActualSum, circleRevTargetSum)}</td>` : ''}
            ${showMistakesCount ? `<td>${circleMistakesSum}</td>` : ''}
          </tr>
        </tbody>
      </table>
      `;
    });

    const overallAvgScore = circleCalcMode === "attendees_only"
      ? (overallAttendeesCount > 0 ? Math.round(overallAttendeesScoreSum / overallAttendeesCount) : 0)
      : (studentCountWithStats > 0 ? Math.round(overallScoresSum / studentCountWithStats) : 100);

    const printWindow = window.open("", "_blank");
    if (!printWindow) return;

    printWindow.document.write(`
      <!DOCTYPE html>
      <html lang="ar" dir="rtl">
      <head>
          <meta charset="UTF-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>تقرير أداء الطلاب الإحصائي - ${siteName}</title>
          <link href="https://fonts.googleapis.com/css2?family=Cairo:wght@400;600;700;800&display=swap" rel="stylesheet">
          <style>
              body {
                  font-family: 'Cairo', sans-serif;
                  background-color: #ffffff;
                  color: #111827;
                  margin: 0;
                  padding: 20px;
                  direction: rtl;
              }

              .container {
                  max-width: 1050px;
                  margin: 0 auto;
                  background: #ffffff;
                  padding: 20px;
              }

              .print-btn {
                  background-color: #1e3a5f;
                  color: white;
                  padding: 10px 22px;
                  border: none;
                  border-radius: 6px;
                  font-family: 'Cairo', sans-serif;
                  font-weight: 700;
                  font-size: 14px;
                  cursor: pointer;
                  margin-bottom: 20px;
                  display: inline-flex;
                  align-items: center;
                  gap: 8px;
                  box-shadow: 0 2px 5px rgba(0,0,0,0.15);
              }

              .print-btn:hover {
                  background-color: #152843;
              }

              .header-section {
                  display: flex;
                  justify-content: space-between;
                  align-items: flex-start;
                  border-bottom: 2px solid #1e3a5f;
                  padding-bottom: 15px;
                  margin-bottom: 25px;
              }

              .header-title h2 {
                  margin: 0 0 8px 0;
                  font-size: 22px;
                  color: #111827;
                  font-weight: 700;
              }

              .header-title p {
                  margin: 3px 0;
                  font-size: 13px;
                  color: #374151;
                  font-weight: 600;
              }

              .header-logo {
                  text-align: left;
                  font-weight: 700;
                  color: #1e3a5f;
                  font-size: 14px;
                  line-height: 1.4;
              }

              .section-bar {
                  display: flex;
                  justify-content: space-between;
                  align-items: center;
                  background-color: #f3eee3;
                  border-right: 4px solid #1e3a5f;
                  padding: 10px 15px;
                  margin-top: 25px;
                  margin-bottom: 12px;
                  font-size: 14px;
                  font-weight: 700;
                  color: #1e3a5f;
              }

              .section-bar .count {
                  font-weight: 600;
                  font-size: 13px;
                  color: #4b5563;
              }

              table {
                  width: 100%;
                  border-collapse: collapse;
                  text-align: center;
                  font-size: 13px;
                  margin-bottom: 20px;
              }

              th, td {
                  border: 1px solid #d4c5a9;
                  padding: 8px 10px;
              }

              th {
                  background-color: #f3eee3;
                  color: #1e3a5f;
                  font-weight: 700;
              }

              td {
                  color: #1f2937;
                  font-weight: 600;
              }

              .total-row {
                  background-color: #f3eee3;
                  font-weight: 700;
                  color: #1e3a5f;
              }

              .general-summary {
                  margin-top: 35px;
                  border-top: 2px solid #1e3a5f;
                  padding-top: 20px;
              }

              .general-summary h3 {
                  font-size: 15px;
                  color: #1e3a5f;
                  margin-bottom: 15px;
                  font-weight: 700;
              }

              .summary-grid {
                  display: grid;
                  grid-template-columns: repeat(4, 1fr);
                  gap: 12px;
              }

              .summary-box-item {
                  border: 1px solid #d4c5a9;
                  background-color: #f3eee3;
                  padding: 12px;
                  text-align: center;
                  border-radius: 4px;
              }

              .summary-box-item .label {
                  font-size: 12px;
                  color: #4b5563;
                  margin-bottom: 5px;
                  font-weight: 600;
              }

              .summary-box-item .val {
                  font-size: 18px;
                  font-weight: 700;
                  color: #1e3a5f;
              }

              @page {
                  margin: 10mm;
              }

              @media print {
                  .print-btn { display: none !important; }
                  html, body {
                      width: 100% !important;
                      margin: 0 !important;
                      padding: 0 !important;
                      background: #ffffff !important;
                  }
                  .container {
                      width: 100% !important;
                      max-width: 100% !important;
                      padding: 0 !important;
                      margin: 0 !important;
                      box-sizing: border-box !important;
                  }
                  * {
                      -webkit-print-color-adjust: exact !important;
                      print-color-adjust: exact !important;
                  }
              }

              @media (max-width: 600px) {
                  .summary-grid {
                      grid-template-columns: repeat(2, 1fr);
                  }
              }
          </style>
      </head>
      <body>

      <div class="container">
          <button onclick="window.print()" class="print-btn">
              🖨️ طباعة التقرير / حفظ PDF
          </button>

          <div class="header-section">
              <div class="header-title">
                  <h2>تقرير أداء الطلاب الإحصائي</h2>
                  <p><strong>المدة الزمنية:</strong> تقرير ${getPeriodLabel()}</p>
                  <p><strong>تاريخ التصدير:</strong> ${selectedDate} | عدد الطلاب: ${selectedStudents.length}</p>
              </div>
              <div class="header-logo">
                  ${siteName}<br>نظام المتابعة القرآنية
              </div>
          </div>

          ${tablesHtml}

          <div class="general-summary">
              <h3>الملخص الإجمالي لأداء الطلاب</h3>
              <div class="summary-grid">
                  <div class="summary-box-item">
                      <div class="label">إجمالي الطلاب المحددين</div>
                      <div class="val">${selectedStudents.length}</div>
                  </div>
                  <div class="summary-box-item">
                      <div class="label">متوسط نسبة الأداء العام</div>
                      <div class="val">${overallAvgScore}%</div>
                  </div>
                  <div class="summary-box-item">
                      <div class="label">إجمالي أيام/حالات الحضور</div>
                      <div class="val">${totalPresentCount}</div>
                  </div>
                  <div class="summary-box-item">
                      <div class="label">إجمالي أخطاء التسميع</div>
                      <div class="val">${totalMistakesCount}</div>
                  </div>
              </div>
          </div>
      </div>

      </body>
      </html>
    `);

    printWindow.document.close();
  };

  const handleExportPdf = () => {
    handleOpenPrintHtmlPage();
  };

  // 2. Export Option: CSV File (Comma separated, one row per student)
  const handleExportCsv = () => {
    setIsFormatChoiceModalOpen(false);

    const headers: string[] = ["#", "اسم الطالب"];
    if (showCircleName) headers.push("الحلقة");
    if (showTeacherName) headers.push("المعلم");
    if (reportType === "daily" && showDailyAttendance) headers.push("حالة الحضور");
    if (reportType !== "daily") {
      if (showPresentDaysCount) headers.push("أيام الحضور");
      if (showAbsentDaysCount) headers.push("أيام الغياب");
      if (showLateDaysCount) headers.push("أيام التأخير");
      if (showExcusedDaysCount) headers.push("أيام الغياب بعذر");
    }
    if (showOverallScore) headers.push("النسبة العامة (%)");
    if (showSurahAyahMem) headers.push("تسميع الحفظ");
    if (showPagesMemVersusTarget) headers.push("أوجه الحفظ (المحتسب/المستهدف)");
    if (showSurahAyahCum) headers.push("تسميع التراكمي");
    if (showPagesCumVersusTarget) headers.push("أوجه التراكمي (المحتسب/المستهدف)");
    if (showSurahAyahRev) headers.push("تسميع المراجعة القديمة");
    if (showPagesRevVersusTarget) headers.push("أوجه المراجعة (المحتسب/المستهدف)");
    if (showMistakesCount) headers.push("أخطاء التسميع");

    const rows = selectedStudents.map((student, idx) => {
      const circle = circles.find((c) => c.id === student.circleId);
      const teacher = teachers.find((t) => t.id === circle?.teacherId);
      const attRecord = attendanceRecords.find((r) => r.studentId === student.id && r.date === selectedDate);
      const targetPeriodType = reportType === "daily" ? "daily" : reportType === "weekly" ? "week" : reportType === "annual" ? "year" : "month";
      const stats = calculateStudentStats
        ? calculateStudentStats(
            student,
            targetPeriodType,
            { date: selectedDate, year: selectedYear, month: selectedMonth, week: selectedWeek }
          )
        : null;

      const prog = student.dailyProgressRecords?.find((pr) => pr.date === selectedDate);
      const hasRecitation = Boolean(
        prog && (
          (prog.totalPages && prog.totalPages > 0) ||
          (prog.memorizationPages && prog.memorizationPages > 0) ||
          (prog.cumulativePages && prog.cumulativePages > 0) ||
          (prog.reviewPages && prog.reviewPages > 0) ||
          Boolean(prog.isApproved) ||
          Boolean(prog.memorizationDetails?.displayText)
        )
      );
      const { effSettings, circleTracks } = resolveStudentCircleSettings(student.circleId);
      const metrics = getStudentReportMetrics(student, selectedDate, selectedWeek, reportType, stats, effSettings, circleTracks);
      const overallScore = calcStudentReportScore(student, targetPeriodType, stats, metrics, attRecord, hasRecitation);

      const row: (string | number)[] = [idx + 1, `"${student.fullName.replace(/"/g, '""')}"`];
      if (showCircleName) row.push(`"${(circle?.name || "بدون حلقة").replace(/"/g, '""')}"`);
      if (showTeacherName) row.push(`"${(teacher?.fullName || "غير محدد").replace(/"/g, '""')}"`);
      if (reportType === "daily" && showDailyAttendance) {
        let attLabel = "غير مسجل";
        if (attRecord?.status === "present") attLabel = "حاضر";
        else if (attRecord?.status === "late") attLabel = "متأخر";
        else if (attRecord?.status === "excused") attLabel = "بعذر";
        else if (attRecord?.status === "absent") attLabel = "غائب";
        else {
          const prog = student.dailyProgressRecords?.find((pr) => pr.date === selectedDate);
          if (prog && ((prog.totalPages && prog.totalPages > 0) || prog.isApproved)) {
            attLabel = "حاضر";
          }
        }
        row.push(`"${attLabel}"`);
      }
      if (reportType !== "daily") {
        if (showPresentDaysCount) row.push(stats?.presentCount ?? 0);
        if (showAbsentDaysCount) row.push(stats?.absentCount ?? 0);
        if (showLateDaysCount) row.push(stats?.lateCount ?? 0);
        if (showExcusedDaysCount) row.push(stats?.excusedCount ?? 0);
      }
      if (showOverallScore) row.push(`"${overallScore}%"`);
      if (showSurahAyahMem) row.push(`"${metrics.memText.replace(/"/g, '""')}"`);
      if (showPagesMemVersusTarget) row.push(`"${metrics.memPagesVsTarget}"`);
      if (showSurahAyahCum) row.push(`"${metrics.cumText.replace(/"/g, '""')}"`);
      if (showPagesCumVersusTarget) row.push(`"${metrics.cumPagesVsTarget}"`);
      if (showSurahAyahRev) row.push(`"${metrics.revText.replace(/"/g, '""')}"`);
      if (showPagesRevVersusTarget) row.push(`"${metrics.revPagesVsTarget}"`);
      if (showMistakesCount) row.push(metrics.mistakesCount);

      return row.join(",");
    });

    const csvContent = "\uFEFF" + [headers.join(","), ...rows].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `تقرير_أداء_الطلاب_${reportType}_${selectedDate}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // 3. Export Option: Text (Formatted text for WhatsApp or text file download)
  const generateFormattedText = () => {
    let text = `*${siteName}*\n`;
    text += `📋 *تقرير أداء الطلاب (${getPeriodLabel()})*\n`;
    text += `👥 *عدد الطلاب:* ${selectedStudents.length}\n\n`;

    selectedStudents.forEach((student, index) => {
      const circle = circles.find((c) => c.id === student.circleId);
      const teacher = teachers.find((t) => t.id === circle?.teacherId);
      const attRecord = attendanceRecords.find((r) => r.studentId === student.id && r.date === selectedDate);
      
      const targetPeriodType = reportType === "daily" ? "daily" : reportType === "weekly" ? "week" : reportType === "annual" ? "year" : "month";
      const stats = calculateStudentStats
        ? calculateStudentStats(
            student,
            targetPeriodType,
            { date: selectedDate, year: selectedYear, month: selectedMonth, week: selectedWeek }
          )
        : null;

      const prog = student.dailyProgressRecords?.find((pr) => pr.date === selectedDate);
      const hasRecitation = Boolean(
        prog && (
          (prog.totalPages && prog.totalPages > 0) ||
          (prog.memorizationPages && prog.memorizationPages > 0) ||
          (prog.cumulativePages && prog.cumulativePages > 0) ||
          (prog.reviewPages && prog.reviewPages > 0) ||
          Boolean(prog.isApproved) ||
          Boolean(prog.memorizationDetails?.displayText)
        )
      );
      const { effSettings, circleTracks } = resolveStudentCircleSettings(student.circleId);
      const metrics = getStudentReportMetrics(student, selectedDate, selectedWeek, reportType, stats, effSettings, circleTracks);
      const overallScore = calcStudentReportScore(student, targetPeriodType, stats, metrics, attRecord, hasRecitation);

      text += `${index + 1}. *${student.fullName}*\n`;
      if (showCircleName && circle) text += `   🕋 *الحلقة:* ${circle.name} (${circle.period || "العصر"})\n`;
      if (showTeacherName && teacher) text += `   👤 *المعلم:* ${teacher.fullName}\n`;

      if (reportType === "daily" && showDailyAttendance && attRecord) {
        const attLabel = attRecord.status === "present" ? "حاضر 🟢" : attRecord.status === "late" ? "متأخر 🟡" : attRecord.status === "excused" ? "بعذر 🔵" : "غائب 🔴";
        text += `   📍 *حالة الحضور:* ${attLabel}\n`;
      }

      if (reportType !== "daily") {
        if (showPresentDaysCount) text += `   ✅ *أيام الحضور:* ${stats?.presentCount ?? 0}\n`;
        if (showAbsentDaysCount) text += `   🔴 *أيام الغياب:* ${stats?.absentCount ?? 0}\n`;
        if (showLateDaysCount) text += `   ⏰ *أيام التأخير:* ${stats?.lateCount ?? 0}\n`;
        if (showExcusedDaysCount) text += `   📘 *أيام الغياب بعذر:* ${stats?.excusedCount ?? 0}\n`;
      }

      if (showOverallScore) text += `   📊 *النسبة العامة للفترة:* ${overallScore}%\n`;

      if (showSurahAyahMem) text += `   📖 *تسميع الحفظ:* ${metrics.memText}\n`;
      if (showPagesMemVersusTarget) text += `   🎯 *أوجه الحفظ:* ${metrics.memPagesVsTarget}\n`;

      if (showSurahAyahCum) text += `   📚 *تسميع التراكمي:* ${metrics.cumText}\n`;
      if (showPagesCumVersusTarget) text += `   🎯 *أوجه التراكمي:* ${metrics.cumPagesVsTarget}\n`;

      if (showSurahAyahRev) text += `   🔄 *تسميع المراجعة القديمة:* ${metrics.revText}\n`;
      if (showPagesRevVersusTarget) text += `   🎯 *أوجه المراجعة:* ${metrics.revPagesVsTarget}\n`;

      if (showMistakesCount) text += `   ⚠️ *أخطاء التسميع:* ${metrics.mistakesCount}\n`;

      text += `------------------------------\n`;
    });

    return text;
  };

  const handleExportText = () => {
    setIsFormatChoiceModalOpen(false);
    const text = generateFormattedText();

    // Copy to clipboard
    navigator.clipboard.writeText(text);
    setCopiedText(true);
    setTimeout(() => setCopiedText(false), 3000);

    // Also download as .txt file
    const blob = new Blob([text], { type: "text/plain;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `تقرير_أداء_الطلاب_${reportType}_${selectedDate}.txt`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="fixed inset-0 z-[120] flex items-center justify-center p-3 sm:p-5 bg-slate-900/65 backdrop-blur-sm select-none" dir="rtl">
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 15 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 15 }}
        className="w-full max-w-4xl bg-white rounded-2xl sm:rounded-3xl shadow-2xl border border-slate-200/90 flex flex-col max-h-[92vh] overflow-hidden relative"
      >
        {/* Top Header Bar */}
        <div className="bg-slate-900 text-white p-4 sm:p-5 flex items-center justify-between gap-3 shrink-0 shadow-md">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-slate-800 rounded-xl flex items-center justify-center text-amber-400 shrink-0 border border-slate-700/80 shadow-2xs">
              <FileText size={22} />
            </div>
            <div>
              <h3 className="text-sm sm:text-base font-black text-white flex items-center gap-2">
                <span>إنشاء تقرير أداء للطلاب المحددين</span>
                <span className="bg-amber-500/20 text-amber-300 border border-amber-400/30 px-2 py-0.5 rounded-full text-xs font-black">
                  ({selectedStudents.length})
                </span>
              </h3>
              <p className="text-[11px] text-slate-400 font-medium mt-0.5">
                خصص بيانات التقرير والتاريخ والحقول المطلوبة
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-xl transition-all cursor-pointer shrink-0"
            title="إغلاق"
          >
            <X size={20} />
          </button>
        </div>

        {/* Tab Navigation Header */}
        <div className="bg-slate-50 border-b border-slate-200/80 px-4 pt-2.5 flex items-center justify-center sm:justify-start gap-2 shrink-0">
          <button
            onClick={() => setActiveTab("preview")}
            className={`px-4 py-2 rounded-t-xl text-xs font-black transition-all flex items-center gap-2 border-t border-x cursor-pointer ${
              activeTab === "preview"
                ? "bg-white border-slate-200/90 text-indigo-700 shadow-2xs -mb-px z-10"
                : "border-transparent text-slate-500 hover:text-slate-800 bg-slate-100/60"
            }`}
          >
            <BarChart size={15} />
            <span>معاينة التقرير المباشرة</span>
          </button>

          <button
            onClick={() => setActiveTab("options")}
            className={`px-4 py-2 rounded-t-xl text-xs font-black transition-all flex items-center gap-2 border-t border-x cursor-pointer ${
              activeTab === "options"
                ? "bg-white border-slate-200/90 text-indigo-700 shadow-2xs -mb-px z-10"
                : "border-transparent text-slate-500 hover:text-slate-800 bg-slate-100/60"
            }`}
          >
            <SlidersHorizontal size={15} />
            <span>خيارات وإعدادات التقرير</span>
          </button>
        </div>

        {/* Main Content Area */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 custom-scrollbar space-y-5 bg-slate-100/40">
          {activeTab === "preview" ? (
            <div ref={reportRef} className="space-y-5 font-['Cairo']">
              {/* Header Box inside Report */}
              <div className="bg-white border-b-2 border-[#1e3a5f] p-5 shadow-xs relative overflow-hidden flex flex-col sm:flex-row items-center justify-between gap-4">
                <div className="text-right space-y-2">
                  <h2 className="text-lg sm:text-xl font-bold text-[#111827]">
                    تقرير أداء الطلاب الإحصائي
                  </h2>
                  <p className="text-xs font-semibold text-[#374151]">
                    <strong>المدة الزمنية:</strong> تقرير {getPeriodLabel()} | <strong>عدد الطلاب:</strong> {selectedStudents.length} طلاب
                  </p>
                  <p className="text-[11px] font-semibold text-slate-500">
                    تاريخ المعاينة: {selectedDate}
                  </p>
                  {/* Calculation mode selector */}
                  <div className="flex flex-wrap items-center gap-1.5 pt-1">
                    <span className="text-[11px] font-bold text-slate-600">احتساب معدل الحلقة:</span>
                    <div className="inline-flex rounded-lg p-0.5 bg-slate-100 border border-slate-300 text-[11px] font-bold">
                      <button
                        type="button"
                        onClick={() => setCircleCalcMode("all_students")}
                        className={`px-2.5 py-0.5 rounded-md transition-all cursor-pointer ${
                          circleCalcMode === "all_students"
                            ? "bg-[#1e3a5f] text-white shadow-xs font-black"
                            : "text-slate-600 hover:text-slate-900"
                        }`}
                      >
                        حساب النسبة الإجمالية لكل الحلقة
                      </button>
                      <button
                        type="button"
                        onClick={() => setCircleCalcMode("attendees_only")}
                        className={`px-2.5 py-0.5 rounded-md transition-all cursor-pointer ${
                          circleCalcMode === "attendees_only"
                            ? "bg-[#1e3a5f] text-white shadow-xs font-black"
                            : "text-slate-600 hover:text-slate-900"
                        }`}
                      >
                        حساب النسبة للحضور بذلك اليوم
                      </button>
                    </div>
                  </div>
                </div>

                <div className="flex flex-col items-end gap-2 shrink-0">
                  <div className="text-left font-bold text-[#1e3a5f] text-xs leading-snug">
                    {siteName}<br />نظام المتابعة القرآنية
                  </div>
                  <button
                    onClick={handleOpenPrintHtmlPage}
                    className="mt-1 px-3.5 py-1.5 bg-[#1e3a5f] hover:bg-[#152843] text-white rounded-lg text-xs font-bold transition-all shadow-xs flex items-center gap-1.5 cursor-pointer"
                  >
                    <Printer size={14} />
                    <span>فتح كصفحة HTML مستقلة (طباعة)</span>
                  </button>
                </div>
              </div>

              {/* Grouped Data Tables by Circle */}
              {(() => {
                const circlesMap = new Map<string, Student[]>();
                selectedStudents.forEach((student) => {
                  const cId = student.circleId || "no_circle";
                  if (!circlesMap.has(cId)) circlesMap.set(cId, []);
                  circlesMap.get(cId)!.push(student);
                });

                return Array.from(circlesMap.entries()).map(([circleId, cStudents]) => {
                  const circle = circles.find((c) => c.id === circleId);
                  const teacher = teachers.find((t) => t.id === circle?.teacherId);

                  let circleScoresSum = 0;
                  let circlePresentSum = 0;
                  let circleAbsentSum = 0;
                  let circleLateSum = 0;
                  let circleExcusedSum = 0;
                  let circleMemActualSum = 0;
                  let circleMemTargetSum = 0;
                  let circleHasMemTrack = false;
                  let circleCumActualSum = 0;
                  let circleCumTargetSum = 0;
                  let circleRevActualSum = 0;
                  let circleRevTargetSum = 0;
                  let circleMistakesSum = 0;
                  let circleAttendeesCount = 0;
                  let circleAttendeesScoreSum = 0;

                  const { effSettings, circleTracks } = resolveStudentCircleSettings(circleId);

                  return (
                    <div key={circleId} className="space-y-2">
                      {/* Section Bar */}
                      <div className="bg-[#f3eee3] border-r-4 border-[#1e3a5f] p-2.5 px-4 flex justify-between items-center text-[#1e3a5f] font-bold text-xs sm:text-sm">
                        <span>
                          {circle ? circle.name : "بدون حلقة"} ({circle?.period || "العصر"})
                          {teacher ? ` - المعلم: ${teacher.fullName}` : ""}
                        </span>
                        <span className="text-xs font-semibold text-slate-600">
                          عدد الطلاب: {cStudents.length}
                        </span>
                      </div>

                      {/* Data Table */}
                      <div className="overflow-x-auto">
                        <table className="w-full border-collapse text-center text-xs border border-[#d4c5a9]">
                          <thead>
                            <tr className="bg-[#f3eee3] text-[#1e3a5f] font-bold">
                              <th className="border border-[#d4c5a9] p-2 w-8">#</th>
                              <th className="border border-[#d4c5a9] p-2 text-right">اسم الطالب</th>
                              {showCircleName && <th className="border border-[#d4c5a9] p-2">الحلقة</th>}
                              {showTeacherName && <th className="border border-[#d4c5a9] p-2">المعلم</th>}
                              {reportType === "daily" && showDailyAttendance && <th className="border border-[#d4c5a9] p-2">حالة الحضور</th>}
                              {reportType !== "daily" && showPresentDaysCount && <th className="border border-[#d4c5a9] p-2">حضور</th>}
                              {reportType !== "daily" && showAbsentDaysCount && <th className="border border-[#d4c5a9] p-2">غياب</th>}
                              {reportType !== "daily" && showLateDaysCount && <th className="border border-[#d4c5a9] p-2">تأخير</th>}
                              {reportType !== "daily" && showExcusedDaysCount && <th className="border border-[#d4c5a9] p-2">عذر</th>}
                              {showOverallScore && <th className="border border-[#d4c5a9] p-2">النسبة العامة</th>}
                              {showSurahAyahMem && <th className="border border-[#d4c5a9] p-2">تسميع الحفظ</th>}
                              {showPagesMemVersusTarget && <th className="border border-[#d4c5a9] p-2">أوجه الحفظ</th>}
                              {showSurahAyahCum && <th className="border border-[#d4c5a9] p-2">تسميع التراكمي</th>}
                              {showPagesCumVersusTarget && <th className="border border-[#d4c5a9] p-2">أوجه التراكمي</th>}
                              {showSurahAyahRev && <th className="border border-[#d4c5a9] p-2">تسميع المراجعة</th>}
                              {showPagesRevVersusTarget && <th className="border border-[#d4c5a9] p-2">أوجه المراجعة</th>}
                              {showMistakesCount && <th className="border border-[#d4c5a9] p-2">الأخطاء</th>}
                            </tr>
                          </thead>
                          <tbody>
                            {cStudents.map((student, idx) => {
                              const attRecord = dayAttByStudentId.get(student.id);
                              const prog = student.dailyProgressRecords?.find((pr) => pr.date === selectedDate);
                              const hasRecitation = Boolean(
                                prog && (
                                  (prog.totalPages && prog.totalPages > 0) ||
                                  (prog.memorizationPages && prog.memorizationPages > 0) ||
                                  (prog.cumulativePages && prog.cumulativePages > 0) ||
                                  (prog.reviewPages && prog.reviewPages > 0) ||
                                  Boolean(prog.isApproved) ||
                                  Boolean(prog.memorizationDetails?.displayText)
                                )
                              );

                              const targetPeriodType = reportType === "daily" ? "daily" : reportType === "weekly" ? "week" : reportType === "annual" ? "year" : "month";
                              const stats = calculateStudentStats
                                ? calculateStudentStats(
                                    student,
                                    targetPeriodType,
                                    { date: selectedDate, year: selectedYear, month: selectedMonth, week: selectedWeek }
                                  )
                                : null;

                              const metrics = getStudentReportMetrics(student, selectedDate, selectedWeek, reportType, stats, effSettings, circleTracks);
                              const overallScore = calcStudentReportScore(student, targetPeriodType, stats, metrics, attRecord, hasRecitation);
                              circleScoresSum += overallScore;

                              const isAttendingToday = attRecord
                                ? (attRecord.status === "present" || attRecord.status === "late")
                                : hasRecitation;

                              if (isAttendingToday) {
                                circleAttendeesCount++;
                                circleAttendeesScoreSum += overallScore;
                              }

                              const presDays = stats?.presentCount ?? (attRecord?.status === "present" || hasRecitation ? 1 : 0);
                              const absDays = stats?.absentCount ?? (attRecord?.status === "absent" ? 1 : 0);
                              const lateDays = stats?.lateCount ?? (attRecord?.status === "late" ? 1 : 0);
                              const excDays = stats?.excusedCount ?? (attRecord?.status === "excused" ? 1 : 0);

                              circlePresentSum += presDays;
                              circleAbsentSum += absDays;
                              circleLateSum += lateDays;
                              circleExcusedSum += excDays;
                              circleMistakesSum += metrics.mistakesCount;

                              if (metrics.memPagesVsTarget !== "لا يوجد مقرر") {
                                circleHasMemTrack = true;
                                circleMemActualSum += metrics.memActual;
                                circleMemTargetSum += metrics.memTarget;
                              }
                              if (metrics.cumPagesVsTarget !== "لا يوجد مقرر") {
                                circleCumActualSum += metrics.cumActual;
                                circleCumTargetSum += metrics.cumTarget;
                              }
                              if (metrics.revPagesVsTarget !== "لا يوجد مقرر") {
                                circleRevActualSum += metrics.revActual;
                                circleRevTargetSum += metrics.revTarget;
                              }

                              let attStatusText = "غير مسجل";
                              if (attRecord?.status === "present") attStatusText = "حاضر";
                              else if (attRecord?.status === "late") attStatusText = "متأخر";
                              else if (attRecord?.status === "excused") attStatusText = "بعذر";
                              else if (attRecord?.status === "absent") attStatusText = "غائب";
                              else if (hasRecitation) attStatusText = "حاضر";

                              return (
                                <tr key={student.id} className="hover:bg-amber-50/30 transition-colors">
                                  <td className="border border-[#d4c5a9] p-2 text-slate-600 font-bold">{idx + 1}</td>
                                  <td className="border border-[#d4c5a9] p-2 text-right font-bold text-slate-900">{student.fullName}</td>
                                  {showCircleName && <td className="border border-[#d4c5a9] p-2 text-slate-700">{circle?.name || "بدون حلقة"}</td>}
                                  {showTeacherName && <td className="border border-[#d4c5a9] p-2 text-slate-700">{teacher?.fullName || "غير محدد"}</td>}
                                  {reportType === "daily" && showDailyAttendance && <td className="border border-[#d4c5a9] p-2 font-bold">{attStatusText}</td>}
                                  {reportType !== "daily" && showPresentDaysCount && <td className="border border-[#d4c5a9] p-2 text-emerald-700 font-bold">{stats?.presentCount ?? 0}</td>}
                                  {reportType !== "daily" && showAbsentDaysCount && <td className="border border-[#d4c5a9] p-2 text-rose-700 font-bold">{stats?.absentCount ?? 0}</td>}
                                  {reportType !== "daily" && showLateDaysCount && <td className="border border-[#d4c5a9] p-2 text-amber-700 font-bold">{stats?.lateCount ?? 0}</td>}
                                  {reportType !== "daily" && showExcusedDaysCount && <td className="border border-[#d4c5a9] p-2 text-sky-700 font-bold">{stats?.excusedCount ?? 0}</td>}
                                  {showOverallScore && <td className="border border-[#d4c5a9] p-2 font-bold text-[#1e3a5f]">{overallScore}%</td>}
                                  {showSurahAyahMem && <td className="border border-[#d4c5a9] p-2 text-[11px] text-slate-700">{metrics.memText}</td>}
                                  {showPagesMemVersusTarget && <td className="border border-[#d4c5a9] p-2">{metrics.memPagesVsTarget}</td>}
                                  {showSurahAyahCum && <td className="border border-[#d4c5a9] p-2 text-[11px] text-slate-700">{metrics.cumText}</td>}
                                  {showPagesCumVersusTarget && <td className="border border-[#d4c5a9] p-2">{metrics.cumPagesVsTarget}</td>}
                                  {showSurahAyahRev && <td className="border border-[#d4c5a9] p-2 text-[11px] text-slate-700">{metrics.revText}</td>}
                                  {showPagesRevVersusTarget && <td className="border border-[#d4c5a9] p-2">{metrics.revPagesVsTarget}</td>}
                                  {showMistakesCount && <td className="border border-[#d4c5a9] p-2 text-amber-800 font-bold">{metrics.mistakesCount}</td>}
                                </tr>
                              );
                            })}

                            <tr className="bg-[#f3eee3] text-[#1e3a5f] font-bold border border-[#d4c5a9]">
                              <td colSpan={2 + (showCircleName ? 1 : 0) + (showTeacherName ? 1 : 0)} className="border border-[#d4c5a9] p-2 text-right">
                                إجمالي ومعدل {circle ? circle.name : "الحلقة"}
                              </td>
                              {reportType === "daily" && showDailyAttendance && <td className="border border-[#d4c5a9] p-2">-</td>}
                              {reportType !== "daily" && showPresentDaysCount && <td className="border border-[#d4c5a9] p-2">{circlePresentSum}</td>}
                              {reportType !== "daily" && showAbsentDaysCount && <td className="border border-[#d4c5a9] p-2">{circleAbsentSum}</td>}
                              {reportType !== "daily" && showLateDaysCount && <td className="border border-[#d4c5a9] p-2">{circleLateSum}</td>}
                              {reportType !== "daily" && showExcusedDaysCount && <td className="border border-[#d4c5a9] p-2">{circleExcusedSum}</td>}
                              {showOverallScore && (
                                <td className="border border-[#d4c5a9] p-2">
                                  {circleCalcMode === "attendees_only"
                                    ? (circleAttendeesCount > 0 ? Math.round(circleAttendeesScoreSum / circleAttendeesCount) : 0)
                                    : (cStudents.length > 0 ? Math.round(circleScoresSum / cStudents.length) : 0)}%
                                </td>
                              )}
                              {showSurahAyahMem && <td className="border border-[#d4c5a9] p-2">-</td>}
                              {showPagesMemVersusTarget && (
                                <td className="border border-[#d4c5a9] p-2">
                                  {circleMemTargetSum > 0 || circleHasMemTrack ? `${Number(circleMemActualSum.toFixed(1))} من ${Number(circleMemTargetSum.toFixed(1))}` : "-"}
                                </td>
                              )}
                              {showSurahAyahCum && <td className="border border-[#d4c5a9] p-2">-</td>}
                              {showPagesCumVersusTarget && (
                                <td className="border border-[#d4c5a9] p-2">
                                  {circleCumTargetSum > 0 ? `${Number(circleCumActualSum.toFixed(1))} من ${Number(circleCumTargetSum.toFixed(1))}` : "-"}
                                </td>
                              )}
                              {showSurahAyahRev && <td className="border border-[#d4c5a9] p-2">-</td>}
                              {showPagesRevVersusTarget && (
                                <td className="border border-[#d4c5a9] p-2">
                                  {circleRevTargetSum > 0 ? `${Number(circleRevActualSum.toFixed(1))} من ${Number(circleRevTargetSum.toFixed(1))}` : "-"}
                                </td>
                              )}
                              {showMistakesCount && <td className="border border-[#d4c5a9] p-2">{circleMistakesSum}</td>}
                            </tr>
                          </tbody>
                        </table>
                      </div>
                    </div>
                  );
                });
              })()}
            </div>
          ) : (
            /* Options & Settings Tab */
            <div className="bg-white border border-slate-200/90 rounded-2xl p-5 space-y-6 shadow-xs">
              {/* Group 1: Report Type & Date Selector */}
              <div className="space-y-3">
                <h4 className="text-xs font-black text-slate-800 uppercase tracking-wider border-b border-slate-100 pb-2 flex items-center gap-1.5">
                  <Calendar size={16} className="text-indigo-600" />
                  <span>نوع التقرير ونطاق التاريخ</span>
                </h4>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-600 block">نوع التقرير</label>
                    <select
                      value={reportType}
                      onChange={(e) => setReportType(e.target.value as any)}
                      className="w-full bg-slate-50 border border-slate-200/80 rounded-xl px-3 py-2 text-xs font-bold text-slate-800 outline-none focus:ring-2 focus:ring-indigo-500"
                    >
                      <option value="daily">يومي (Daily)</option>
                      <option value="weekly">أسبوعي (Weekly)</option>
                      <option value="monthly">شهري (Monthly)</option>
                      <option value="annual">سنوي (Annual)</option>
                    </select>
                  </div>

                  {reportType === "daily" && (
                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-600 block">التاريخ اليومي (التقويم)</label>
                      <input
                        type="date"
                        value={selectedDate}
                        onChange={(e) => handleDateChange(e.target.value)}
                        className="w-full bg-slate-50 border border-slate-200/80 rounded-xl px-3 py-2 text-xs font-bold text-slate-800 outline-none focus:ring-2 focus:ring-indigo-500"
                      />
                    </div>
                  )}

                  {reportType === "weekly" && (
                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-600 block">رقم الأسبوع</label>
                      <select
                        value={selectedWeek}
                        onChange={(e) => setSelectedWeek(Number(e.target.value))}
                        className="w-full bg-slate-50 border border-slate-200/80 rounded-xl px-3 py-2 text-xs font-bold text-slate-800 outline-none focus:ring-2 focus:ring-indigo-500"
                      >
                        <option value={1}>الأسبوع 1</option>
                        <option value={2}>الأسبوع 2</option>
                        <option value={3}>الأسبوع 3</option>
                        <option value={4}>الأسبوع 4</option>
                      </select>
                    </div>
                  )}

                  {(reportType === "weekly" || reportType === "monthly") && (
                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-600 block">الشهر القرآني</label>
                      <select
                        value={selectedMonth}
                        onChange={(e) => setSelectedMonth(Number(e.target.value))}
                        className="w-full bg-slate-50 border border-slate-200/80 rounded-xl px-3 py-2 text-xs font-bold text-slate-800 outline-none focus:ring-2 focus:ring-indigo-500"
                      >
                        {ACADEMIC_MONTHS.map((m, idx) => (
                          <option key={idx} value={idx}>
                            {m}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-600 block">السنة الهجرية</label>
                    <select
                      value={selectedYear}
                      onChange={(e) => setSelectedYear(Number(e.target.value))}
                      className="w-full bg-slate-50 border border-slate-200/80 rounded-xl px-3 py-2 text-xs font-bold text-slate-800 outline-none focus:ring-2 focus:ring-indigo-500"
                    >
                      {Array.from({ length: 13 }, (_, i) => 1443 + i).map((y) => (
                        <option key={y} value={y}>
                          {y} هـ
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              {/* Group 2: Checkable Report Fields */}
              <div className="space-y-3 pt-2">
                <h4 className="text-xs font-black text-slate-800 uppercase tracking-wider border-b border-slate-100 pb-2 flex items-center gap-1.5">
                  <SlidersHorizontal size={16} className="text-indigo-600" />
                  <span>بيانات ومحتويات التقرير (ضع صح أمام البيانات المطلوبة)</span>
                </h4>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                  <label className="flex items-center gap-2.5 p-3 rounded-xl border border-slate-200/80 bg-slate-50/50 cursor-pointer hover:bg-slate-100/50 transition-all">
                    <input
                      type="checkbox"
                      checked={showSurahAyahMem}
                      onChange={(e) => setShowSurahAyahMem(e.target.checked)}
                      className="w-4 h-4 text-indigo-600 rounded border-slate-300 focus:ring-indigo-500 cursor-pointer"
                    />
                    <span className="text-xs font-extrabold text-slate-700">تسميع الحفظ (من سورة/آية)</span>
                  </label>

                  <label className="flex items-center gap-2.5 p-3 rounded-xl border border-slate-200/80 bg-slate-50/50 cursor-pointer hover:bg-slate-100/50 transition-all">
                    <input
                      type="checkbox"
                      checked={showPagesMemVersusTarget}
                      onChange={(e) => setShowPagesMemVersusTarget(e.target.checked)}
                      className="w-4 h-4 text-indigo-600 rounded border-slate-300 focus:ring-indigo-500 cursor-pointer"
                    />
                    <span className="text-xs font-extrabold text-slate-700">أوجه الحفظ ضد المستهدف</span>
                  </label>

                  <label className="flex items-center gap-2.5 p-3 rounded-xl border border-slate-200/80 bg-slate-50/50 cursor-pointer hover:bg-slate-100/50 transition-all">
                    <input
                      type="checkbox"
                      checked={showSurahAyahCum}
                      onChange={(e) => setShowSurahAyahCum(e.target.checked)}
                      className="w-4 h-4 text-indigo-600 rounded border-slate-300 focus:ring-indigo-500 cursor-pointer"
                    />
                    <span className="text-xs font-extrabold text-slate-700">تسميع التراكمي (من سورة/آية)</span>
                  </label>

                  <label className="flex items-center gap-2.5 p-3 rounded-xl border border-slate-200/80 bg-slate-50/50 cursor-pointer hover:bg-slate-100/50 transition-all">
                    <input
                      type="checkbox"
                      checked={showPagesCumVersusTarget}
                      onChange={(e) => setShowPagesCumVersusTarget(e.target.checked)}
                      className="w-4 h-4 text-indigo-600 rounded border-slate-300 focus:ring-indigo-500 cursor-pointer"
                    />
                    <span className="text-xs font-extrabold text-slate-700">أوجه التراكمي ضد المستهدف</span>
                  </label>

                  <label className="flex items-center gap-2.5 p-3 rounded-xl border border-slate-200/80 bg-slate-50/50 cursor-pointer hover:bg-slate-100/50 transition-all">
                    <input
                      type="checkbox"
                      checked={showSurahAyahRev}
                      onChange={(e) => setShowSurahAyahRev(e.target.checked)}
                      className="w-4 h-4 text-indigo-600 rounded border-slate-300 focus:ring-indigo-500 cursor-pointer"
                    />
                    <span className="text-xs font-extrabold text-slate-700">تسميع المراجعة (المقطع)</span>
                  </label>

                  <label className="flex items-center gap-2.5 p-3 rounded-xl border border-slate-200/80 bg-slate-50/50 cursor-pointer hover:bg-slate-100/50 transition-all">
                    <input
                      type="checkbox"
                      checked={showPagesRevVersusTarget}
                      onChange={(e) => setShowPagesRevVersusTarget(e.target.checked)}
                      className="w-4 h-4 text-indigo-600 rounded border-slate-300 focus:ring-indigo-500 cursor-pointer"
                    />
                    <span className="text-xs font-extrabold text-slate-700">أوجه المراجعة ضد المستهدف</span>
                  </label>

                  <label className="flex items-center gap-2.5 p-3 rounded-xl border border-slate-200/80 bg-slate-50/50 cursor-pointer hover:bg-slate-100/50 transition-all">
                    <input
                      type="checkbox"
                      checked={showOverallScore}
                      onChange={(e) => setShowOverallScore(e.target.checked)}
                      className="w-4 h-4 text-indigo-600 rounded border-slate-300 focus:ring-indigo-500 cursor-pointer"
                    />
                    <span className="text-xs font-extrabold text-slate-700">نسبة الطالب العامة (%)</span>
                  </label>

                  {reportType === "daily" ? (
                    <label className="flex items-center gap-2.5 p-3 rounded-xl border border-emerald-200/80 bg-emerald-50/50 cursor-pointer hover:bg-emerald-100/50 transition-all">
                      <input
                        type="checkbox"
                        checked={showDailyAttendance}
                        onChange={(e) => setShowDailyAttendance(e.target.checked)}
                        className="w-4 h-4 text-emerald-600 rounded border-slate-300 focus:ring-emerald-500 cursor-pointer"
                      />
                      <span className="text-xs font-extrabold text-emerald-900">حالة حضور اليوم</span>
                    </label>
                  ) : (
                    <>
                      <label className="flex items-center gap-2.5 p-3 rounded-xl border border-slate-200/80 bg-slate-50/50 cursor-pointer hover:bg-slate-100/50 transition-all">
                        <input
                          type="checkbox"
                          checked={showPresentDaysCount}
                          onChange={(e) => setShowPresentDaysCount(e.target.checked)}
                          className="w-4 h-4 text-indigo-600 rounded border-slate-300 focus:ring-indigo-500 cursor-pointer"
                        />
                        <span className="text-xs font-extrabold text-slate-700">عدد أيام الحضور</span>
                      </label>

                      <label className="flex items-center gap-2.5 p-3 rounded-xl border border-slate-200/80 bg-slate-50/50 cursor-pointer hover:bg-slate-100/50 transition-all">
                        <input
                          type="checkbox"
                          checked={showAbsentDaysCount}
                          onChange={(e) => setShowAbsentDaysCount(e.target.checked)}
                          className="w-4 h-4 text-indigo-600 rounded border-slate-300 focus:ring-indigo-500 cursor-pointer"
                        />
                        <span className="text-xs font-extrabold text-slate-700">عدد أيام الغياب</span>
                      </label>

                      <label className="flex items-center gap-2.5 p-3 rounded-xl border border-slate-200/80 bg-slate-50/50 cursor-pointer hover:bg-slate-100/50 transition-all">
                        <input
                          type="checkbox"
                          checked={showLateDaysCount}
                          onChange={(e) => setShowLateDaysCount(e.target.checked)}
                          className="w-4 h-4 text-indigo-600 rounded border-slate-300 focus:ring-indigo-500 cursor-pointer"
                        />
                        <span className="text-xs font-extrabold text-slate-700">عدد أيام التأخير</span>
                      </label>

                      <label className="flex items-center gap-2.5 p-3 rounded-xl border border-slate-200/80 bg-slate-50/50 cursor-pointer hover:bg-slate-100/50 transition-all">
                        <input
                          type="checkbox"
                          checked={showExcusedDaysCount}
                          onChange={(e) => setShowExcusedDaysCount(e.target.checked)}
                          className="w-4 h-4 text-indigo-600 rounded border-slate-300 focus:ring-indigo-500 cursor-pointer"
                        />
                        <span className="text-xs font-extrabold text-slate-700">عدد أيام الغياب بعذر</span>
                      </label>
                    </>
                  )}

                  <label className="flex items-center gap-2.5 p-3 rounded-xl border border-slate-200/80 bg-slate-50/50 cursor-pointer hover:bg-slate-100/50 transition-all">
                    <input
                      type="checkbox"
                      checked={showCircleName}
                      onChange={(e) => setShowCircleName(e.target.checked)}
                      className="w-4 h-4 text-indigo-600 rounded border-slate-300 focus:ring-indigo-500 cursor-pointer"
                    />
                    <span className="text-xs font-extrabold text-slate-700">اسم الحلقة</span>
                  </label>

                  <label className="flex items-center gap-2.5 p-3 rounded-xl border border-slate-200/80 bg-slate-50/50 cursor-pointer hover:bg-slate-100/50 transition-all">
                    <input
                      type="checkbox"
                      checked={showTeacherName}
                      onChange={(e) => setShowTeacherName(e.target.checked)}
                      className="w-4 h-4 text-indigo-600 rounded border-slate-300 focus:ring-indigo-500 cursor-pointer"
                    />
                    <span className="text-xs font-extrabold text-slate-700">اسم المعلم</span>
                  </label>

                  <label className="flex items-center gap-2.5 p-3 rounded-xl border border-slate-200/80 bg-slate-50/50 cursor-pointer hover:bg-slate-100/50 transition-all">
                    <input
                      type="checkbox"
                      checked={showMistakesCount}
                      onChange={(e) => setShowMistakesCount(e.target.checked)}
                      className="w-4 h-4 text-indigo-600 rounded border-slate-300 focus:ring-indigo-500 cursor-pointer"
                    />
                    <span className="text-xs font-extrabold text-slate-700">أخطاء التسميع</span>
                  </label>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer Action Bar */}
        <div className="border-t border-slate-200/90 bg-slate-50 p-3.5 sm:p-4 flex flex-col sm:flex-row items-center justify-between gap-3 shrink-0">
          <div className="text-xs font-bold text-slate-600 text-center sm:text-right">
            تم تحديد <span className="font-black text-indigo-700">{selectedStudents.length}</span> طالب | النوع:{" "}
            <span className="font-black text-slate-800">
              {reportType === "daily" ? "يومي" : reportType === "weekly" ? "أسبوعي" : reportType === "monthly" ? "شهري" : "سنوي"}
            </span>
          </div>

          <div className="flex flex-wrap items-center justify-center sm:justify-end gap-2 w-full sm:w-auto">
            {activeTab === "preview" ? (
              <>
                <button
                  onClick={() => setActiveTab("options")}
                  className="px-3.5 py-2 bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 rounded-xl text-xs font-black transition-all shadow-2xs cursor-pointer"
                >
                  تعديل الخيارات
                </button>

                <button
                  onClick={() => setIsFormatChoiceModalOpen(true)}
                  className="px-4 py-2.5 bg-gradient-to-r from-amber-500 to-indigo-600 hover:from-amber-600 hover:to-indigo-700 text-white rounded-xl text-xs font-black transition-all shadow-md flex items-center gap-2 cursor-pointer"
                >
                  <Share2 size={16} />
                  <span>حفظ ورصد وإنشاء التقرير</span>
                </button>
              </>
            ) : (
              <button
                onClick={() => setActiveTab("preview")}
                className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-black transition-all shadow-2xs flex items-center gap-1.5 cursor-pointer"
              >
                <CheckCircle2 size={15} />
                <span>حفظ وتطبيق الخيارات</span>
              </button>
            )}
          </div>
        </div>

        {/* FORMAT CHOICE MODAL (3 Options: PDF, CSV, Text) */}
        <AnimatePresence>
          {isFormatChoiceModalOpen && (
            <div className="fixed inset-0 z-[130] flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-md">
              <motion.div
                initial={{ opacity: 0, scale: 0.9, y: 10 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.9, y: 10 }}
                className="bg-white rounded-2xl sm:rounded-3xl p-6 max-w-lg w-full border border-slate-200 shadow-2xl space-y-5 dir-rtl"
              >
                <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                  <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-xl bg-amber-50 border border-amber-200 text-amber-600 flex items-center justify-center font-black">
                      <Download size={20} />
                    </div>
                    <div>
                      <h3 className="text-sm sm:text-base font-black text-slate-900">
                        اختر صيغة حفظ وتصدير التقرير
                      </h3>
                      <p className="text-[11px] text-slate-500 font-medium">
                        حدد الطريقة المناسبة لاستخراج التقرير للطلاب ({selectedStudents.length})
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={() => setIsFormatChoiceModalOpen(false)}
                    className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg"
                  >
                    <X size={18} />
                  </button>
                </div>

                {/* 3 Options Cards */}
                <div className="grid grid-cols-1 gap-3">
                  {/* Option 1: HTML Page / Tables */}
                  <button
                    onClick={handleExportPdf}
                    className="p-4 rounded-2xl border-2 border-slate-200/90 hover:border-indigo-600 bg-white hover:bg-indigo-50/40 text-right transition-all group flex items-start gap-3.5 cursor-pointer"
                  >
                    <div className="w-11 h-11 rounded-xl bg-indigo-50 text-indigo-700 border border-indigo-200 flex items-center justify-center shrink-0 font-black group-hover:scale-105 transition-transform">
                      <Printer size={22} />
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center justify-between">
                        <span className="text-xs sm:text-sm font-black text-slate-900 group-hover:text-indigo-700">
                          1. صفحة HTML / جداول طباعة رسمية (HTML Report)
                        </span>
                        <span className="bg-indigo-100 text-indigo-800 text-[10px] font-black px-2 py-0.5 rounded-full">
                          جداول بيانات
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500 font-medium mt-1 leading-relaxed">
                        استخراج تقرير أداء الطلاب كصفحة HTML تفاعلية بجداول بيانات رسمية جاهزة للطباعة والتحفيظ وفق ثيم Cairo.
                      </p>
                    </div>
                  </button>

                  {/* Option 2: CSV */}
                  <button
                    onClick={handleExportCsv}
                    className="p-4 rounded-2xl border-2 border-slate-200/90 hover:border-emerald-600 bg-white hover:bg-emerald-50/40 text-right transition-all group flex items-start gap-3.5 cursor-pointer"
                  >
                    <div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-600 border border-emerald-200 flex items-center justify-center shrink-0 font-black group-hover:scale-105 transition-transform">
                      <FileSpreadsheet size={22} />
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center justify-between">
                        <span className="text-xs sm:text-sm font-black text-slate-900 group-hover:text-emerald-700">
                          2. جدول إكسل بفواصل (CSV)
                        </span>
                        <span className="bg-emerald-100 text-emerald-700 text-[10px] font-black px-2 py-0.5 rounded-full">
                          سطر لكل طالب
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500 font-medium mt-1 leading-relaxed">
                        تحميل ملف CSV منظم يحتوي على كامل بيانات ورصد أداء الطلاب مع الفواصل.
                      </p>
                    </div>
                  </button>

                  {/* Option 3: Text */}
                  <button
                    onClick={handleExportText}
                    className="p-4 rounded-2xl border-2 border-slate-200/90 hover:border-amber-600 bg-white hover:bg-amber-50/40 text-right transition-all group flex items-start gap-3.5 cursor-pointer"
                  >
                    <div className="w-11 h-11 rounded-xl bg-amber-50 text-amber-600 border border-amber-200 flex items-center justify-center shrink-0 font-black group-hover:scale-105 transition-transform">
                      <Copy size={22} />
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center justify-between">
                        <span className="text-xs sm:text-sm font-black text-slate-900 group-hover:text-amber-700">
                          3. نص عادي للمشاركة (Text / الواتساب)
                        </span>
                        <span className="bg-amber-100 text-amber-700 text-[10px] font-black px-2 py-0.5 rounded-full">
                          نسخ ومشاركة
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500 font-medium mt-1 leading-relaxed">
                        نسخ التقرير مباشرة كنص للواتساب وتنزيل ملف نصي (.txt) مرقّم.
                      </p>
                    </div>
                  </button>
                </div>

                <div className="pt-2 flex items-center justify-end">
                  <button
                    onClick={() => setIsFormatChoiceModalOpen(false)}
                    className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-black transition-all cursor-pointer"
                  >
                    إلغاء
                  </button>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  );
}
