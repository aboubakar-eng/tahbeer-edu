import React, { useState, useMemo, useRef, useEffect } from "react";
import {
  FileText, Calendar, Filter, Download, Copy, Share2, Check,
  X, CheckCircle2, ChevronRight, BarChart2, Users,
  BookOpen, Sparkles, AlertCircle, Printer, Layers, ArrowRight, Target
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import {
  AcademicCycle,
  Circle,
  Student,
  Teacher,
  AttendanceRecord,
  TeacherAttendanceRecord,
  MonthArchive,
  HolidayEntry,
} from "../../../types";
import { ACADEMIC_MONTHS, getHijriParts, getSchoolWeeksInMonth, inferStartDateFromAttendance } from "../../../core/engines/calendar";
import { useCircleSettings } from "../../../context/CircleSettingsContext";
import { getBlockById } from "../../../data/quranBlocks";
import {
  evaluateStudentUnifiedPeriod,
  getStudentAttendanceForDateFast,
  getProgressRecordForDateFast,
} from "../../../core/engines/scoring";
import { CustomStudentsReportSection } from "./CustomStudentsReportSection";

interface StatisticalReportModalProps {
  isOpen: boolean;
  onClose: () => void;
  circles: Circle[];
  students: Student[];
  teachers: Teacher[];
  attendanceRecords: AttendanceRecord[];
  teacherRecords?: TeacherAttendanceRecord[];
  archives?: MonthArchive[];
  cycles?: AcademicCycle[];
  activeCycle?: AcademicCycle | null;
  holidays?: HolidayEntry[];
  activeTrackingYear?: number;
  activeTrackingMonth?: number;
  calculateStudentStats?: (
    student: Student,
    targetPeriod: "daily" | "week" | "month" | "year",
    options?: { year?: number; month?: number; week?: number; date?: string }
  ) => any;
}

type ReportType = "attendance" | "teacherRecording" | "customStudents";
type TimeMode = "dateRange" | "weeks";
type Step = "selectType" | "configure";

// Format local Date safely without UTC offset shifting (prevents 1-day date loss bug)
const formatLocalDate = (d: Date): string => {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
};

export function StatisticalReportModal({
  isOpen,
  onClose,
  circles,
  students: propStudents,
  teachers,
  attendanceRecords: propAttendanceRecords,
  teacherRecords = [],
  archives = [],
  cycles = [],
  activeCycle = null,
  holidays = [],
  activeTrackingYear,
  activeTrackingMonth,
  calculateStudentStats,
}: StatisticalReportModalProps) {
  const printContainerRef = useRef<HTMLDivElement>(null);
  const { settings: globalCircleSettings, getCircleTracks, getCircleGeneralSettings } = useCircleSettings();
  
  // Step state: selectType -> configure
  const [currentStep, setCurrentStep] = useState<Step>("selectType");
  const [reportType, setReportType] = useState<ReportType>("attendance");
  const [timeMode, setTimeMode] = useState<TimeMode>("weeks"); // Default to academic weeks

  // Reset to step 1 when modal opens
  useEffect(() => {
    if (isOpen) {
      setCurrentStep("selectType");
    }
  }, [isOpen]);

  // Current Local Date
  const today = useMemo(() => new Date(), []);
  const todayIso = useMemo(() => formatLocalDate(today), [today]);
  
  const firstOfCurrentMonthIso = useMemo(() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-01`;
  }, []);

  const [startDate, setStartDate] = useState<string>(firstOfCurrentMonthIso);
  const [endDate, setEndDate] = useState<string>(todayIso);

  // Academic Weeks selection state
  const currentHijri = useMemo(() => getHijriParts(new Date()), []);
  const [selectedYear, setSelectedYear] = useState<number>(activeTrackingYear ?? currentHijri.year);
  const [selectedMonth, setSelectedMonth] = useState<number>(activeTrackingMonth ?? currentHijri.month);
  const [selectedWeeks, setSelectedWeeks] = useState<number[]>([1, 2, 3, 4]); // Default all 4 weeks of month

  useEffect(() => {
    if (activeTrackingYear !== undefined) setSelectedYear(activeTrackingYear);
    if (activeTrackingMonth !== undefined) setSelectedMonth(activeTrackingMonth);
  }, [activeTrackingYear, activeTrackingMonth]);

  const isSelectedActiveMonth = useMemo(() => {
    const liveYear = activeTrackingYear ?? currentHijri.year;
    const liveMonth = activeTrackingMonth ?? currentHijri.month;
    return Number(selectedYear) === Number(liveYear) && Number(selectedMonth) === Number(liveMonth);
  }, [selectedYear, selectedMonth, activeTrackingYear, activeTrackingMonth, currentHijri]);

  const archiveForSelectedMonth = useMemo(() => {
    if (timeMode !== "weeks" || isSelectedActiveMonth) return undefined;
    return archives.find((a) => {
      const aYear = a.trackingYear ?? getHijriParts(a.timestamp).year;
      const aMonth = a.trackingMonth ?? getHijriParts(a.timestamp).month;
      return Number(aYear) === Number(selectedYear) && Number(aMonth) === Number(selectedMonth);
    });
  }, [archives, timeMode, isSelectedActiveMonth, selectedYear, selectedMonth]);

  const students = useMemo(() => {
    if (timeMode === "weeks" && archiveForSelectedMonth && Array.isArray(archiveForSelectedMonth.studentsSnapshot)) {
      return archiveForSelectedMonth.studentsSnapshot;
    }
    return propStudents;
  }, [timeMode, archiveForSelectedMonth, propStudents]);

  const attendanceRecords = useMemo(() => {
    if (timeMode === "weeks" && archiveForSelectedMonth && Array.isArray(archiveForSelectedMonth.attendanceSnapshot)) {
      return archiveForSelectedMonth.attendanceSnapshot;
    }
    return propAttendanceRecords;
  }, [timeMode, archiveForSelectedMonth, propAttendanceRecords]);

  // Circle selection state
  const [circleSelectionMode, setCircleSelectionMode] = useState<"all" | "custom">("all");
  const [selectedCircleIds, setSelectedCircleIds] = useState<string[]>(circles.map((c) => c.id));
  const [calcMode, setCalcMode] = useState<"all_students" | "attendees">("all_students");

  // Sync selected circles if circles prop changes
  useEffect(() => {
    if (circleSelectionMode === "all") {
      setSelectedCircleIds(circles.map((c) => c.id));
    }
  }, [circles, circleSelectionMode]);

  // Export UI states
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);
  const [pdfErrorMsg, setPdfErrorMsg] = useState<string | null>(null);
  const [copiedText, setCopiedText] = useState(false);
  const [previewTab, setPreviewTab] = useState<"table" | "text">("table");

  // Years option
  const yearsOptions = Array.from({ length: 10 }, (_, i) => 1443 + i);

  // Read saved academic course start date or infer from attendance
  const effectiveAcademicStartDate = useMemo(() => {
    if (archiveForSelectedMonth) {
      return (
        archiveForSelectedMonth.startDate ||
        inferStartDateFromAttendance(archiveForSelectedMonth.attendanceSnapshot || [])
      );
    }
    if (typeof localStorage !== "undefined") {
      const saved = localStorage.getItem("sms_academic_month_start_date");
      if (saved && saved.trim()) return saved.trim();
    }
    return inferStartDateFromAttendance(attendanceRecords);
  }, [archiveForSelectedMonth, attendanceRecords]);

  // Effective Date Range Computation
  const effectiveDateRange = useMemo(() => {
    if (timeMode === "dateRange") {
      const s = startDate || todayIso;
      const e = endDate || todayIso;
      return {
        start: s,
        end: e,
        label: `من ${s} إلى ${e}`,
      };
    } else {
      // Calculate from selected weeks using configured academic course start date
      const weeksData = getSchoolWeeksInMonth(selectedYear, selectedMonth, effectiveAcademicStartDate);
      if (!weeksData || weeksData.length === 0) {
        return { start: todayIso, end: todayIso, label: `شهر ${ACADEMIC_MONTHS[selectedMonth]} ${selectedYear} هـ` };
      }

      const activeWeeks = weeksData.filter((w) => selectedWeeks.includes(w.weekNum));
      if (activeWeeks.length === 0) {
        const w1 = weeksData[0];
        const sIso = formatLocalDate(new Date(w1.start));
        const eIso = formatLocalDate(new Date(w1.end));
        return { start: sIso, end: eIso, label: `الأسبوع 1 - ${ACADEMIC_MONTHS[selectedMonth]} ${selectedYear} هـ` };
      }

      const minStart = new Date(Math.min(...activeWeeks.map((w) => new Date(w.start).getTime())));
      const maxEnd = new Date(Math.max(...activeWeeks.map((w) => new Date(w.end).getTime())));

      const sIso = formatLocalDate(minStart);
      const eIso = formatLocalDate(maxEnd);
      const sortedWeeks = [...selectedWeeks].sort((a, b) => a - b);
      const weeksStr = sortedWeeks.length === 4 ? "جميع أسابيع الشهر (1-4)" : sortedWeeks.map(w => `الأسبوع ${w}`).join(" و ");

      return {
        start: sIso,
        end: eIso,
        label: `${weeksStr} - شهر ${ACADEMIC_MONTHS[selectedMonth]} ${selectedYear} هـ (${sIso} إلى ${eIso})`,
      };
    }
  }, [timeMode, startDate, endDate, selectedYear, selectedMonth, selectedWeeks, todayIso, effectiveAcademicStartDate]);

  // Group Circles by Period
  const groupedCirclesByPeriod = useMemo(() => {
    const activeCircles = circles.filter((c) =>
      circleSelectionMode === "all" ? true : selectedCircleIds.includes(c.id)
    );

    const map = new Map<string, Circle[]>();

    activeCircles.forEach((c) => {
      const periodName = c.period ? `فترة ${c.period}` : "الفترة العامة";
      if (!map.has(periodName)) map.set(periodName, []);
      map.get(periodName)!.push(c);
    });

    return Array.from(map.entries()).map(([periodName, list]) => ({
      periodName,
      circles: list,
    }));
  }, [circles, circleSelectionMode, selectedCircleIds]);

  // Pre-index teachers and students by circle for O(1) lookup
  const teachersMap = useMemo(() => {
    const map = new Map<string, Teacher>();
    for (let i = 0; i < teachers.length; i++) {
      map.set(teachers[i].id, teachers[i]);
    }
    return map;
  }, [teachers]);

  const activeStudentsByCircleMap = useMemo(() => {
    const map = new Map<string, Student[]>();
    for (let i = 0; i < students.length; i++) {
      const s = students[i];
      if (!s || !s.circleId || s.status === "inactive" || s.enrollmentStatus === "discontinued" || s.isDeleted) continue;
      let arr = map.get(s.circleId);
      if (!arr) {
        arr = [];
        map.set(s.circleId, arr);
      }
      arr.push(s);
    }
    return map;
  }, [students]);

  const unifiedEvalCtx = useMemo(
    () => ({
      attendanceRecords,
      archives,
      holidays,
      globalCircleSettings,
      getCircleTracks,
      getCircleGeneralSettings,
      activeTrackingYear,
      activeTrackingMonth,
      todayIso,
    }),
    [
      attendanceRecords,
      archives,
      holidays,
      globalCircleSettings,
      getCircleTracks,
      getCircleGeneralSettings,
      activeTrackingYear,
      activeTrackingMonth,
      todayIso,
    ]
  );

  // Pre-compute all 4 weeks of (selectedYear, selectedMonth) once when modal is open in 'weeks' mode.
  // Toggling selectedWeeks (Week 1, 2, 3, 4) or calcMode then aggregates in < 0.2ms!
  const precomputedWeeksByCircle = useMemo(() => {
    if (!isOpen || timeMode !== "weeks") return null;

    const weeksData = getSchoolWeeksInMonth(selectedYear, selectedMonth, effectiveAcademicStartDate) || [];
    const circleWeekStats = new Map<
      string,
      Map<
        number,
        {
          presentCount: number;
          absentCount: number;
          recordedDaysSet: Set<string>;
          dailyLoggingPctsSum: number;
          studentWeekScores: { score: number; hasData: boolean }[];
        }
      >
    >();

    // Collect all circles across periods
    const allCircles: Circle[] = [];
    for (let g = 0; g < groupedCirclesByPeriod.length; g++) {
      const list = groupedCirclesByPeriod[g].circles;
      for (let c = 0; c < list.length; c++) {
        allCircles.push(list[c]);
      }
    }

    for (let cIdx = 0; cIdx < allCircles.length; cIdx++) {
      const circle = allCircles[cIdx];
      const circleStudents = activeStudentsByCircleMap.get(circle.id) || [];
      const weekMap = new Map<
        number,
        {
          presentCount: number;
          absentCount: number;
          recordedDaysSet: Set<string>;
          dailyLoggingPctsSum: number;
          studentWeekScores: { score: number; hasData: boolean }[];
        }
      >();

      for (let wIdx = 0; wIdx < weeksData.length; wIdx++) {
        const w = weeksData[wIdx];
        const wNum = w.weekNum;
        let presentCount = 0;
        let absentCount = 0;
        const recordedDaysSet = new Set<string>();
        let dailyLoggingPctsSum = 0;

        // 5 school days (Sunday to Thursday) for this week
        const weekDates: string[] = [];
        const cur = new Date(w.start);
        const end = new Date(w.end);
        while (cur <= end) {
          const dayIdx = cur.getDay();
          if (dayIdx >= 0 && dayIdx <= 4) {
            weekDates.push(formatLocalDate(cur));
          }
          cur.setDate(cur.getDate() + 1);
        }

        for (let dIdx = 0; dIdx < weekDates.length; dIdx++) {
          const dStr = weekDates[dIdx];
          let studentsRecordedOnDay = 0;

          for (let sIdx = 0; sIdx < circleStudents.length; sIdx++) {
            const s = circleStudents[sIdx];
            const att = getStudentAttendanceForDateFast(attendanceRecords, s.id, dStr);
            if (att) {
              recordedDaysSet.add(dStr);
              if (att.status === "present" || att.status === "late") presentCount++;
              else if (att.status === "absent" || att.status === "excused") absentCount++;
            }

            const prog = getProgressRecordForDateFast(s.dailyProgressRecords, dStr);
            const isExplicitAbsent = Boolean(att && (att.status === "absent" || att.status === "excused"));
            const hasProgContent = Boolean(
              prog &&
                ((prog.totalPages && prog.totalPages > 0) ||
                  (prog.memorizationPages && prog.memorizationPages > 0) ||
                  (prog.cumulativePages && prog.cumulativePages > 0) ||
                  (prog.reviewPages && prog.reviewPages > 0) ||
                  Boolean(prog.isApproved) ||
                  Boolean(prog.memorizationDetails?.displayText) ||
                  Boolean(prog.isAbsent))
            );

            if (isExplicitAbsent || hasProgContent) {
              studentsRecordedOnDay++;
            }
          }

          const dayLoggingPct =
            circleStudents.length > 0 ? Math.round((studentsRecordedOnDay / circleStudents.length) * 100) : 0;
          dailyLoggingPctsSum += dayLoggingPct;
        }

        const studentWeekScores: { score: number; hasData: boolean }[] = [];
        for (let sIdx = 0; sIdx < circleStudents.length; sIdx++) {
          const student = circleStudents[sIdx];
          const wRes = evaluateStudentUnifiedPeriod(unifiedEvalCtx, student, {
            period: "week",
            year: selectedYear,
            month: selectedMonth,
            week: wNum,
            archiveStartDate: effectiveAcademicStartDate,
            archive: archiveForSelectedMonth,
            holidays,
          });
          studentWeekScores.push({
            score: wRes.overall ?? 0,
            hasData: Boolean(wRes.hasData && wRes.overall !== null),
          });
        }

        weekMap.set(wNum, {
          presentCount,
          absentCount,
          recordedDaysSet,
          dailyLoggingPctsSum,
          studentWeekScores,
        });
      }

      circleWeekStats.set(circle.id, weekMap);
    }

    return circleWeekStats;
  }, [
    isOpen,
    timeMode,
    selectedYear,
    selectedMonth,
    effectiveAcademicStartDate,
    groupedCirclesByPeriod,
    activeStudentsByCircleMap,
    attendanceRecords,
    unifiedEvalCtx,
    archiveForSelectedMonth,
    holidays,
  ]);

  // Data Processing Engine - UNIFIED 1:1 WITH DAILY APPROVAL & RECORDING TAB
  const reportData = useMemo(() => {
    if (!isOpen) {
      return {
        dateRangeLabel: "",
        periodsData: [],
        grandTotals: {
          grandPresentCount: 0,
          grandAbsentCount: 0,
          grandAttendancePct: 0,
          grandAvgTeacherPrep: 0,
          grandAvgRecording: 0,
          grandAvgCompletion: 0,
          totalCircles: 0,
        },
      };
    }

    const { start: startIso, end: endIso } = effectiveDateRange;
    const activeWeekNums = selectedWeeks.length > 0 ? selectedWeeks : [1];

    // Identify all school weekdays (Sunday to Thursday) in effective period (used for dateRange mode)
    const activeDatesList: string[] = [];
    if (timeMode === "dateRange") {
      const curDateObj = new Date(startIso);
      const endDateObj = new Date(endIso);
      while (curDateObj <= endDateObj) {
        const dayIdx = curDateObj.getDay();
        if (dayIdx >= 0 && dayIdx <= 4) {
          activeDatesList.push(formatLocalDate(curDateObj));
        }
        curDateObj.setDate(curDateObj.getDate() + 1);
      }
    }
    const activeDates = activeDatesList.length > 0 ? activeDatesList : [startIso];

    const periodDaysCount =
      timeMode === "weeks" ? Math.max(1, activeWeekNums.length * 5) : Math.max(1, activeDatesList.length);

    let grandPresentCount = 0;
    let grandAbsentCount = 0;
    let grandTeacherPrepSum = 0;
    let grandRecordingSum = 0;
    let grandCompletionSum = 0;
    let totalCircleCount = 0;

    const periodsData = groupedCirclesByPeriod.map((group) => {
      let periodPresentCount = 0;
      let periodAbsentCount = 0;
      let periodTeacherPrepSum = 0;
      let periodRecordingSum = 0;
      let periodCompletionSum = 0;

      const circleRows = group.circles.map((circle) => {
        totalCircleCount++;
        const circleStudents = activeStudentsByCircleMap.get(circle.id) || [];
        const circleTeacher = circle.teacherId ? teachersMap.get(circle.teacherId) : undefined;

        let presentCount = 0;
        let absentCount = 0;
        let circleRecordedDays = 0;
        let dailyCircleLoggingPctsSum = 0;
        let circleScoresSum = 0;
        let circleEvaluatedCount = 0;

        if (timeMode === "weeks" && precomputedWeeksByCircle) {
          const weekMap = precomputedWeeksByCircle.get(circle.id);
          const unionRecordedDays = new Set<string>();

          if (weekMap) {
            for (let i = 0; i < activeWeekNums.length; i++) {
              const wStats = weekMap.get(activeWeekNums[i]);
              if (!wStats) continue;
              presentCount += wStats.presentCount;
              absentCount += wStats.absentCount;
              dailyCircleLoggingPctsSum += wStats.dailyLoggingPctsSum;
              wStats.recordedDaysSet.forEach((d) => unionRecordedDays.add(d));
            }
            circleRecordedDays = unionRecordedDays.size;

            for (let sIdx = 0; sIdx < circleStudents.length; sIdx++) {
              let sumW = 0;
              let activeW = 0;
              for (let i = 0; i < activeWeekNums.length; i++) {
                const wStats = weekMap.get(activeWeekNums[i]);
                const stScore = wStats?.studentWeekScores[sIdx];
                if (stScore && (activeWeekNums.length === 1 || stScore.hasData)) {
                  sumW += stScore.score;
                  if (stScore.hasData) activeW++;
                }
              }
              const studentScore =
                activeWeekNums.length === 1
                  ? sumW
                  : activeW > 0
                    ? Math.round(sumW / activeW)
                    : 0;
              const hasStudentData = activeW > 0;

              if (calcMode === "all_students") {
                circleScoresSum += studentScore;
                circleEvaluatedCount++;
              } else if (hasStudentData) {
                circleScoresSum += studentScore;
                circleEvaluatedCount++;
              }
            }
          }
        } else {
          // Date Range mode with O(1) lookups
          const recordedDaysSet = new Set<string>();

          for (let dIdx = 0; dIdx < activeDates.length; dIdx++) {
            const dStr = activeDates[dIdx];
            let studentsRecordedOnDay = 0;

            for (let sIdx = 0; sIdx < circleStudents.length; sIdx++) {
              const s = circleStudents[sIdx];
              const att = getStudentAttendanceForDateFast(attendanceRecords, s.id, dStr);
              if (att) {
                recordedDaysSet.add(dStr);
                if (att.status === "present" || att.status === "late") presentCount++;
                else if (att.status === "absent" || att.status === "excused") absentCount++;
              }

              const prog = getProgressRecordForDateFast(s.dailyProgressRecords, dStr);
              const isExplicitAbsent = Boolean(att && (att.status === "absent" || att.status === "excused"));
              const hasProgContent = Boolean(
                prog &&
                  ((prog.totalPages && prog.totalPages > 0) ||
                    (prog.memorizationPages && prog.memorizationPages > 0) ||
                    (prog.cumulativePages && prog.cumulativePages > 0) ||
                    (prog.reviewPages && prog.reviewPages > 0) ||
                    Boolean(prog.isApproved) ||
                    Boolean(prog.memorizationDetails?.displayText) ||
                    Boolean(prog.isAbsent))
              );

              if (isExplicitAbsent || hasProgContent) {
                studentsRecordedOnDay++;
              }
            }

            const dayLoggingPct =
              circleStudents.length > 0 ? Math.round((studentsRecordedOnDay / circleStudents.length) * 100) : 0;
            dailyCircleLoggingPctsSum += dayLoggingPct;
          }

          circleRecordedDays = recordedDaysSet.size;

          for (let sIdx = 0; sIdx < circleStudents.length; sIdx++) {
            const student = circleStudents[sIdx];
            const rangeEval = evaluateStudentUnifiedPeriod(unifiedEvalCtx, student, {
              period: "custom_dates",
              customDates: activeDates,
              cycles,
              holidays,
            });
            const studentScore = rangeEval.overall ?? 0;
            const hasStudentData = Boolean(rangeEval.hasData && rangeEval.overall !== null);

            if (calcMode === "all_students") {
              circleScoresSum += studentScore;
              circleEvaluatedCount++;
            } else if (hasStudentData) {
              circleScoresSum += studentScore;
              circleEvaluatedCount++;
            }
          }
        }

        const totalRecordings = presentCount + absentCount;
        const attendancePct = totalRecordings > 0 ? Math.round((presentCount / totalRecordings) * 100) : 0;
        const teacherPrepPct = Math.min(100, Math.round((circleRecordedDays / periodDaysCount) * 100));
        const teacherRecordingPct = Math.min(100, Math.round(dailyCircleLoggingPctsSum / periodDaysCount));
        const curriculumCompletionPct =
          circleEvaluatedCount > 0 ? Math.min(100, Math.round(circleScoresSum / circleEvaluatedCount)) : 0;

        // Accumulate period subtotals
        periodPresentCount += presentCount;
        periodAbsentCount += absentCount;
        periodTeacherPrepSum += teacherPrepPct;
        periodRecordingSum += teacherRecordingPct;
        periodCompletionSum += curriculumCompletionPct;

        return {
          circle,
          teacherName: circleTeacher ? circleTeacher.fullName || circleTeacher.name || "غير محدد" : "غير محدد",
          studentsCount: circleStudents.length,
          presentCount,
          absentCount,
          attendancePct,
          teacherPrepPct,
          teacherRecordingPct,
          curriculumCompletionPct,
        };
      });

      const circlesInPeriodCount = Math.max(1, group.circles.length);
      const periodTotalRecordings = periodPresentCount + periodAbsentCount;
      const periodAttendancePct =
        periodTotalRecordings > 0 ? Math.round((periodPresentCount / periodTotalRecordings) * 100) : 0;

      const periodAvgTeacherPrep = Math.round(periodTeacherPrepSum / circlesInPeriodCount);
      const periodAvgRecording = Math.round(periodRecordingSum / circlesInPeriodCount);
      const periodAvgCompletion =
        circlesInPeriodCount > 0 ? Math.round(periodCompletionSum / circlesInPeriodCount) : 0;

      // Accumulate grand totals
      grandPresentCount += periodPresentCount;
      grandAbsentCount += periodAbsentCount;
      grandTeacherPrepSum += periodTeacherPrepSum;
      grandRecordingSum += periodRecordingSum;
      grandCompletionSum += periodCompletionSum;

      return {
        periodName: group.periodName,
        circles: circleRows,
        periodPresentCount,
        periodAbsentCount,
        periodAttendancePct,
        periodAvgTeacherPrep,
        periodAvgRecording,
        periodAvgCompletion,
      };
    });

    const safeTotalCircles = Math.max(1, totalCircleCount);
    const grandTotalRecordings = grandPresentCount + grandAbsentCount;
    const grandAttendancePct =
      grandTotalRecordings > 0 ? Math.round((grandPresentCount / grandTotalRecordings) * 100) : 0;

    const grandAvgTeacherPrep = Math.round(grandTeacherPrepSum / safeTotalCircles);
    const grandAvgRecording = Math.round(grandRecordingSum / safeTotalCircles);
    const grandAvgCompletion = safeTotalCircles > 0 ? Math.round(grandCompletionSum / safeTotalCircles) : 0;

    return {
      dateRangeLabel: effectiveDateRange.label,
      periodsData,
      grandTotals: {
        grandPresentCount,
        grandAbsentCount,
        grandAttendancePct,
        grandAvgTeacherPrep,
        grandAvgRecording,
        grandAvgCompletion,
        totalCircles: totalCircleCount,
      },
    };
  }, [
    isOpen,
    effectiveDateRange,
    attendanceRecords,
    groupedCirclesByPeriod,
    activeStudentsByCircleMap,
    teachersMap,
    precomputedWeeksByCircle,
    timeMode,
    selectedWeeks,
    calcMode,
    todayIso,
    unifiedEvalCtx,
    cycles,
    holidays,
  ]);

  // Formatted Text Report Generator
  const formattedTextReport = useMemo(() => {
    if (!isOpen) return "";
    const isAttendance = reportType === "attendance";
    let text = `📊 *${isAttendance ? "تقرير الحضور والغياب الإحصائي" : "تقرير رصد المعلمين وإنجاز الحلقات"}*\n`;
    text += `📅 *المدة الزمنية:* ${reportData.dateRangeLabel}\n`;
    text += `🏛️ *مجمع تحفيظ القرآن الكريم*\n`;
    text += `────────────────────\n\n`;

    reportData.periodsData.forEach((pGroup) => {
      text += `📍 *[${pGroup.periodName}]*\n`;

      pGroup.circles.forEach((row) => {
        text += `• *حلقة ${row.circle.name}* (المعلم: ${row.teacherName}):\n`;
        if (isAttendance) {
          text += `  - الحضور: ${row.presentCount} | الغياب: ${row.absentCount}\n`;
          text += `  - نسبة الحضور: ${row.attendancePct}%\n`;
          text += `  - تحضير المعلم: ${row.teacherPrepPct}%\n`;
        } else {
          text += `  - نسبة رصد الجلسات: ${row.teacherRecordingPct}%\n`;
          text += `  - نسبة إنجاز الطلاب للمقررات: ${row.curriculumCompletionPct}%\n`;
        }
      });

      text += `\n──────────────\n`;
      text += `📌 *إجمالي ومعدل ${pGroup.periodName}:*\n`;
      if (isAttendance) {
        text += `- مجموع الحضور: ${pGroup.periodPresentCount} | مجموع الغياب: ${pGroup.periodAbsentCount}\n`;
        text += `- نسبة الحضور العامة للفترة: ${pGroup.periodAttendancePct}%\n`;
        text += `- معدل تحضير المعلمين: ${pGroup.periodAvgTeacherPrep}%\n`;
      } else {
        text += `- معدل رصد الجلسات للفترة: ${pGroup.periodAvgRecording}%\n`;
        text += `- معدل إنجاز المقررات للفترة: ${pGroup.periodAvgCompletion}%\n`;
      }
      text += `\n\n`;
    });

    text += `⭐ *الإجمالي العام لجميع الحلقات:*\n`;
    if (isAttendance) {
      text += `• إجمالي أعداد الحضور: ${reportData.grandTotals.grandPresentCount}\n`;
      text += `• إجمالي أعداد الغياب: ${reportData.grandTotals.grandAbsentCount}\n`;
      text += `• نسبة الحضور الإجمالية: ${reportData.grandTotals.grandAttendancePct}%\n`;
      text += `• نسبة تحضير المعلمين الإجمالية: ${reportData.grandTotals.grandAvgTeacherPrep}%\n`;
    } else {
      text += `• نسبة رصد الجلسات الإجمالية: ${reportData.grandTotals.grandAvgRecording}%\n`;
      text += `• نسبة إنجاز الطلاب الإجمالية: ${reportData.grandTotals.grandAvgCompletion}%\n`;
    }

    return text;
  }, [isOpen, reportType, reportData]);

  // Select Report Type and Proceed to Step 2
  const handleSelectReportType = (type: ReportType) => {
    setReportType(type);
    setCurrentStep("configure");
    setPdfErrorMsg(null);
  };

  // Toggle Single Circle Selection
  const toggleCircleId = (id: string) => {
    if (selectedCircleIds.includes(id)) {
      if (selectedCircleIds.length > 1) {
        setSelectedCircleIds(selectedCircleIds.filter((cId) => cId !== id));
      }
    } else {
      setSelectedCircleIds([...selectedCircleIds, id]);
    }
  };

  // Select All / Deselect All Circles
  const toggleSelectAllCircles = () => {
    if (selectedCircleIds.length === circles.length) {
      setSelectedCircleIds([circles[0]?.id || ""]);
    } else {
      setSelectedCircleIds(circles.map((c) => c.id));
    }
  };

  // Open Dedicated HTML Page for Printing / Ctrl+P
  const handleOpenPrintHtmlPage = () => {
    if (!printContainerRef.current) return;

    const printContent = printContainerRef.current.innerHTML;
    const printWindow = window.open("", "_blank");

    if (!printWindow) {
      window.print();
      return;
    }

    const reportTitle = reportType === "attendance" ? "تقرير الحضور والغياب الإحصائي" : "تقرير رصد الجلسات وإنجاز الحلقات";

    printWindow.document.write(`
      <!DOCTYPE html>
      <html dir="rtl" lang="ar">
        <head>
          <meta charset="UTF-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>${reportTitle}_${todayIso}</title>
          <script src="https://cdn.tailwindcss.com"></script>
          <link href="https://fonts.googleapis.com/css2?family=Cairo:wght@400;600;700;800&display=swap" rel="stylesheet">
          <style>
            body {
              font-family: 'Cairo', system-ui, -apple-system, sans-serif;
              background-color: #ffffff;
              color: #111827;
              direction: rtl;
              text-align: right;
              padding: 24px;
              margin: 0;
            }

            .no-print-bar {
              position: sticky;
              top: 0;
              z-index: 9999;
              background: #1e3a5f;
              color: #ffffff;
              padding: 14px 24px;
              border-radius: 12px;
              margin-bottom: 24px;
              box-shadow: 0 10px 25px -5px rgba(30, 58, 95, 0.3);
              display: flex;
              align-items: center;
              justify-content: space-between;
              gap: 16px;
              font-family: 'Cairo', sans-serif;
            }

            .btn-print {
              background: #f3eee3;
              color: #1e3a5f;
              border: 1px solid #d4c5a9;
              padding: 10px 22px;
              border-radius: 8px;
              font-family: 'Cairo', sans-serif;
              font-size: 13px;
              font-weight: 700;
              cursor: pointer;
              transition: all 0.2s ease;
            }

            .btn-print:hover {
              background: #e6dfd1;
            }

            .report-paper {
              background: #ffffff;
              width: 100%;
              max-width: 100%;
              margin: 0 auto;
              padding: 20px;
              box-sizing: border-box;
            }

            table {
              width: 100%;
              border-collapse: collapse;
              text-align: center;
              font-size: 13px;
            }

            th, td {
              border: 1px solid #d4c5a9;
              padding: 10px 12px;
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
              gap: 10px;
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
              .no-print {
                display: none !important;
              }

              html, body {
                width: 100% !important;
                background: #ffffff !important;
                padding: 0 !important;
                margin: 0 !important;
              }

              .report-paper {
                border: none !important;
                box-shadow: none !important;
                padding: 0 !important;
                margin: 0 !important;
                width: 100% !important;
                max-width: 100% !important;
                box-sizing: border-box !important;
              }

              * {
                -webkit-print-color-adjust: exact !important;
                print-color-adjust: exact !important;
              }
            }
          </style>
        </head>
        <body>
          <!-- Top Instruction Bar -->
          <div class="no-print-bar no-print">
            <div class="flex items-center gap-2 text-xs sm:text-sm font-bold">
              <span class="text-lg">📄</span>
              <span>صفحة التقرير جاهزة للطباعة أو الحفظ كملف PDF. يمكنك الضغط على (Ctrl + P) أو الزر المقابل:</span>
            </div>
            <button class="btn-print" onclick="window.print()">
              🖨️ طباعة / حفظ كملف PDF (Ctrl + P)
            </button>
          </div>

          <!-- Paper Content -->
          <div class="report-paper">
            ${printContent}
          </div>

          <script>
            window.addEventListener('load', function() {
              setTimeout(function() {
                window.print();
              }, 400);
            });
          </script>
        </body>
      </html>
    `);

    printWindow.document.close();
  };

  // PDF Export Handler - Calls HTML Print Page
  const handleExportPDF = () => {
    handleOpenPrintHtmlPage();
  };

  // Direct Print Handler - Calls HTML Print Page
  const handlePrintDirectly = () => {
    handleOpenPrintHtmlPage();
  };

  // Copy Text Handler
  const handleCopyText = () => {
    navigator.clipboard.writeText(formattedTextReport);
    setCopiedText(true);
    setTimeout(() => setCopiedText(false), 2500);
  };

  // Share via WhatsApp
  const handleShareWhatsApp = () => {
    const encoded = encodeURIComponent(formattedTextReport);
    window.open(`https://wa.me/?text=${encoded}`, "_blank");
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 overflow-x-hidden overflow-y-auto dir-rtl">
        {/* Backdrop */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 bg-slate-900/75 backdrop-blur-sm"
        />

        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 15 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 15 }}
          className="relative w-full max-w-5xl bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[92vh] z-10"
        >
          {/* Modal Main Header */}
          <div className="bg-slate-900 text-white p-4 sm:p-5 flex items-center justify-between shrink-0">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-indigo-500/20 border border-indigo-400/30 rounded-2xl text-indigo-300">
                <FileText size={22} />
              </div>
              <div>
                <h2 className="text-base sm:text-lg font-black text-white flex items-center gap-2">
                  تحميل تقرير إحصائي
                  <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-indigo-500/30 text-indigo-200 border border-indigo-400/20">
                    رسمي
                  </span>
                </h2>
                <p className="text-xs text-slate-300 mt-0.5 font-medium">
                  {currentStep === "selectType"
                    ? "اختر نوع التقرير المطلوب من القائمة للانتقال إلى خيارات الإعداد والتنزيل"
                    : "تحديد المدة الزمنية والحلقات المشمولة واستخراج ملفات PDF والتقرير النصي"}
                </p>
              </div>
            </div>

            <button
              onClick={onClose}
              className="p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-xl transition-all cursor-pointer"
              title="إغلاق"
            >
              <X size={20} />
            </button>
          </div>

          {/* STEP 1: SELECT REPORT TYPE SCREEN */}
          {currentStep === "selectType" ? (
            <div className="p-6 sm:p-8 bg-slate-50/60 overflow-y-auto space-y-6">
              <div className="text-center max-w-xl mx-auto space-y-2">
                <h3 className="text-lg font-black text-slate-900">اختر نوع التقرير الإحصائي المطلوب</h3>
                <p className="text-xs text-slate-600 font-bold leading-relaxed">
                  يمكنك استخراج تقارير رسمية تفصيلية ومجمعة حسب الفترات على شكل ملف PDF بطباعة أنيقة أو رسائل نصية قابلة للمشاركة.
                </p>
              </div>

              {/* Cards Grid */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-5 max-w-5xl mx-auto pt-2">
                {/* Option 1: Attendance Report */}
                <div
                  onClick={() => handleSelectReportType("attendance")}
                  className="group bg-white rounded-3xl p-6 border-2 border-slate-200 hover:border-indigo-600 hover:shadow-xl transition-all cursor-pointer flex flex-col justify-between relative overflow-hidden"
                >
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <div className="p-3.5 bg-indigo-50 text-indigo-600 group-hover:bg-indigo-600 group-hover:text-white rounded-2xl transition-colors">
                        <Users size={28} />
                      </div>
                      <span className="text-[11px] font-black text-indigo-700 bg-indigo-50 px-2.5 py-1 rounded-full border border-indigo-100">
                        التقرير الأول
                      </span>
                    </div>

                    <div>
                      <h4 className="text-base font-black text-slate-900 group-hover:text-indigo-600 transition-colors">
                        تقرير الحضور والغياب الإحصائي
                      </h4>
                      <p className="text-xs text-slate-500 font-semibold mt-1.5 leading-relaxed">
                        يتضمن أعداد ونسب الحضور والغياب الإجمالية لكل حلقة، بالإضافة إلى نسبة تحضير المعلم والإجماليات العامة مفصلة حسب الفترات.
                      </p>
                    </div>

                    {/* Features checklist */}
                    <div className="space-y-1.5 pt-2 border-t border-slate-100 text-xs font-bold text-slate-700">
                      <div className="flex items-center gap-2">
                        <CheckCircle2 size={14} className="text-emerald-600 shrink-0" />
                        <span>عدد الحضور والغياب الإجمالي لكل حلقة</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <CheckCircle2 size={14} className="text-emerald-600 shrink-0" />
                        <span>نسبة الحضور والغياب الإجمالية للمدة</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <CheckCircle2 size={14} className="text-emerald-600 shrink-0" />
                        <span>نسبة تحضير المعلم للحلقة</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <CheckCircle2 size={14} className="text-emerald-600 shrink-0" />
                        <span>إجماليات مجمعة ومعدلات شاملة لكل الفترات</span>
                      </div>
                    </div>
                  </div>

                  <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between text-xs font-black text-indigo-600 group-hover:text-indigo-700">
                    <span>انتقل إلى إعداد وتنزيل هذا التقرير</span>
                    <ArrowRight size={16} className="rotate-180 group-hover:-translate-x-1 transition-transform" />
                  </div>
                </div>

                {/* Option 2: Teacher Recording Report */}
                <div
                  onClick={() => handleSelectReportType("teacherRecording")}
                  className="group bg-white rounded-3xl p-6 border-2 border-slate-200 hover:border-indigo-600 hover:shadow-xl transition-all cursor-pointer flex flex-col justify-between relative overflow-hidden"
                >
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <div className="p-3.5 bg-amber-50 text-amber-600 group-hover:bg-amber-600 group-hover:text-white rounded-2xl transition-colors">
                        <BarChart2 size={28} />
                      </div>
                      <span className="text-[11px] font-black text-amber-800 bg-amber-50 px-2.5 py-1 rounded-full border border-amber-100">
                        التقرير الثاني
                      </span>
                    </div>

                    <div>
                      <h4 className="text-base font-black text-slate-900 group-hover:text-indigo-600 transition-colors">
                        تقرير رصد المعلمين والجلسات
                      </h4>
                      <p className="text-xs text-slate-500 font-semibold mt-1.5 leading-relaxed">
                        يتضمن نسبة انتظام المعلم في رصد الجلسات اليومية للحلقة ونسبة إنجاز الطلاب لمقرراتهم القرآنية خلال المدة المحددة.
                      </p>
                    </div>

                    {/* Features checklist */}
                    <div className="space-y-1.5 pt-2 border-t border-slate-100 text-xs font-bold text-slate-700">
                      <div className="flex items-center gap-2">
                        <CheckCircle2 size={14} className="text-emerald-600 shrink-0" />
                        <span>نسبة رصد المعلم للجلسات اليومية</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <CheckCircle2 size={14} className="text-emerald-600 shrink-0" />
                        <span>نسبة إنجاز الطلاب لمقرراتهم القرآنية</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <CheckCircle2 size={14} className="text-emerald-600 shrink-0" />
                        <span>فصل وتجميع الحلقات لكل فترة</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <CheckCircle2 size={14} className="text-emerald-600 shrink-0" />
                        <span>تصدير ملف PDF احترافي أو نص للواتساب</span>
                      </div>
                    </div>
                  </div>

                  <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between text-xs font-black text-indigo-600 group-hover:text-indigo-700">
                    <span>انتقل إلى إعداد وتنزيل هذا التقرير</span>
                    <ArrowRight size={16} className="rotate-180 group-hover:-translate-x-1 transition-transform" />
                  </div>
                </div>

                {/* Option 3: Custom Student Performance & Evaluation Report */}
                <div
                  onClick={() => handleSelectReportType("customStudents")}
                  className="group bg-white rounded-3xl p-6 border-2 border-slate-200 hover:border-[#064E3B] hover:shadow-xl transition-all cursor-pointer flex flex-col justify-between relative overflow-hidden"
                >
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <div className="p-3.5 bg-emerald-50 text-[#064E3B] group-hover:bg-[#064E3B] group-hover:text-white rounded-2xl transition-colors">
                        <BookOpen size={28} />
                      </div>
                      <span className="text-[11px] font-black text-[#064E3B] bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200">
                        التقرير الثالث
                      </span>
                    </div>

                    <div>
                      <h4 className="text-base font-black text-slate-900 group-hover:text-[#064E3B] transition-colors">
                        تقرير أداء وتقييم الطلاب المخصص
                      </h4>
                      <p className="text-xs text-slate-500 font-semibold mt-1.5 leading-relaxed">
                        تقرير شامل وقابل للتخصيص الكامل للطلاب (الأداء الأكاديمي، الحفظ، التراكمي، المراجعة، الأوجه، المواظبة، والسلوك) عبر عدة دورات وأسابيع أو تاريخ محدد.
                      </p>
                    </div>

                    {/* Features checklist */}
                    <div className="space-y-1.5 pt-2 border-t border-slate-100 text-xs font-bold text-slate-700">
                      <div className="flex items-center gap-2">
                        <CheckCircle2 size={14} className="text-emerald-600 shrink-0" />
                        <span>تخصيص شامل (أكاديمي، مواظبة، سلوك، أو مسار محدد)</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <CheckCircle2 size={14} className="text-emerald-600 shrink-0" />
                        <span>إظهار درجات المسارات وإجمالي الأوجه من كل نوع</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <CheckCircle2 size={14} className="text-emerald-600 shrink-0" />
                        <span>تحديد دورة أو عدة دورات مع أسابيع مخصصة أو تاريخ</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <CheckCircle2 size={14} className="text-emerald-600 shrink-0" />
                        <span>حساب موحد من الدالة المركزية المعتمدة بالنظام</span>
                      </div>
                    </div>
                  </div>

                  <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between text-xs font-black text-[#064E3B] group-hover:text-[#053D2E]">
                    <span>انتقل إلى إعداد وتنزيل هذا التقرير</span>
                    <ArrowRight size={16} className="rotate-180 group-hover:-translate-x-1 transition-transform" />
                  </div>
                </div>
              </div>
            </div>
          ) : (
            /* STEP 2: CONFIGURE & DOWNLOAD SCREEN */
            <div className="flex-1 overflow-y-auto flex flex-col bg-slate-50/50">
              {/* Back & Active Report Bar */}
              <div className="bg-white border-b border-slate-200 px-4 py-3 flex items-center justify-between gap-3 shrink-0">
                <button
                  type="button"
                  onClick={() => setCurrentStep("selectType")}
                  className="flex items-center gap-1.5 text-xs font-extrabold text-slate-700 hover:text-indigo-700 bg-slate-100 hover:bg-slate-200 px-3 py-1.5 rounded-xl transition-all cursor-pointer"
                >
                  <ArrowRight size={16} />
                  <span>تغيير نوع التقرير</span>
                </button>

                <div className="flex items-center gap-2 bg-indigo-50 border border-indigo-200/80 px-3 py-1 rounded-xl text-indigo-950 font-black text-xs">
                  {reportType === "attendance" ? (
                    <Users size={16} className="text-indigo-600" />
                  ) : reportType === "teacherRecording" ? (
                    <BarChart2 size={16} className="text-amber-600" />
                  ) : (
                    <BookOpen size={16} className="text-[#064E3B]" />
                  )}
                  <span>
                    التقرير المحدد:{" "}
                    {reportType === "attendance"
                      ? "تقرير الحضور والغياب الإحصائي"
                      : reportType === "teacherRecording"
                        ? "تقرير رصد المعلمين والجلسات"
                        : "تقرير أداء وتقييم الطلاب المخصص"}
                  </span>
                </div>
              </div>

              {reportType === "customStudents" ? (
                <CustomStudentsReportSection
                  circles={circles}
                  students={propStudents}
                  teachers={teachers}
                  attendanceRecords={propAttendanceRecords}
                  archives={archives}
                  cycles={cycles}
                  activeCycle={activeCycle}
                  holidays={holidays}
                  activeTrackingYear={activeTrackingYear}
                  activeTrackingMonth={activeTrackingMonth}
                />
              ) : (
                /* Grid split into Controls & Preview */
              <div className="p-4 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 flex-1">
                {/* Left Controls Column (5 cols) */}
                <div className="lg:col-span-5 space-y-5">
                  {/* Step 1: Time Range Filter */}
                  <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-2xs space-y-3">
                    <label className="text-xs font-black text-slate-800 flex items-center gap-1.5">
                      <Calendar size={16} className="text-indigo-600" />
                      1. تحديد المدة الزمنية:
                    </label>

                    {/* Mode Selector */}
                    <div className="flex bg-slate-100 p-1 rounded-xl gap-1">
                      <button
                        type="button"
                        onClick={() => setTimeMode("weeks")}
                        className={`flex-1 py-1.5 text-xs font-extrabold rounded-lg transition-all cursor-pointer ${
                          timeMode === "weeks" ? "bg-white text-indigo-700 shadow-xs" : "text-slate-600 hover:text-slate-900"
                        }`}
                      >
                        اختيار الأسابيع (الأكاديمية)
                      </button>
                      <button
                        type="button"
                        onClick={() => setTimeMode("dateRange")}
                        className={`flex-1 py-1.5 text-xs font-extrabold rounded-lg transition-all cursor-pointer ${
                          timeMode === "dateRange" ? "bg-white text-indigo-700 shadow-xs" : "text-slate-600 hover:text-slate-900"
                        }`}
                      >
                        من - إلى (تاريخ)
                      </button>
                    </div>

                    {/* Date Range Inputs */}
                    {timeMode === "dateRange" ? (
                      <div className="grid grid-cols-2 gap-2 pt-1">
                        <div>
                          <span className="text-[11px] font-bold text-slate-600 block mb-1">من تاريخ:</span>
                          <input
                            type="date"
                            value={startDate}
                            onChange={(e) => setStartDate(e.target.value)}
                            className="w-full h-9 bg-slate-50 border border-slate-200 rounded-xl px-2.5 text-xs font-extrabold text-slate-800 outline-none focus:border-indigo-500 transition-all cursor-pointer"
                          />
                        </div>
                        <div>
                          <span className="text-[11px] font-bold text-slate-600 block mb-1">إلى تاريخ:</span>
                          <input
                            type="date"
                            value={endDate}
                            onChange={(e) => setEndDate(e.target.value)}
                            className="w-full h-9 bg-slate-50 border border-slate-200 rounded-xl px-2.5 text-xs font-extrabold text-slate-800 outline-none focus:border-indigo-500 transition-all cursor-pointer"
                          />
                        </div>
                      </div>
                    ) : (
                      /* Weeks Selector Inputs */
                      <div className="space-y-2.5 pt-1">
                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <span className="text-[11px] font-bold text-slate-600 block mb-1">الشهر الهجري:</span>
                            <select
                              value={selectedMonth}
                              onChange={(e) => setSelectedMonth(Number(e.target.value))}
                              className="w-full h-9 bg-slate-50 border border-slate-200 rounded-xl px-2 text-xs font-extrabold text-slate-800 outline-none focus:border-indigo-500 cursor-pointer"
                            >
                              {ACADEMIC_MONTHS.map((m, idx) => (
                                <option key={idx} value={idx}>
                                  {m}
                                </option>
                              ))}
                            </select>
                          </div>

                          <div>
                            <span className="text-[11px] font-bold text-slate-600 block mb-1">السنة الهجرية:</span>
                            <select
                              value={selectedYear}
                              onChange={(e) => setSelectedYear(Number(e.target.value))}
                              className="w-full h-9 bg-slate-50 border border-slate-200 rounded-xl px-2 text-xs font-extrabold text-slate-800 outline-none focus:border-indigo-500 cursor-pointer"
                            >
                              {yearsOptions.map((y) => (
                                <option key={y} value={y}>
                                  {y} هـ
                                </option>
                              ))}
                            </select>
                          </div>
                        </div>

                        <div>
                          <div className="flex items-center justify-between mb-1.5">
                            <span className="text-[11px] font-bold text-slate-600">حدد الأسابيع المطلوبة:</span>
                            <button
                              type="button"
                              onClick={() => {
                                if (selectedWeeks.length === 4) setSelectedWeeks([1]);
                                else setSelectedWeeks([1, 2, 3, 4]);
                              }}
                              className="text-[10px] font-bold text-indigo-600 hover:text-indigo-800"
                            >
                              {selectedWeeks.length === 4 ? "تحديد الأسبوع 1 فقط" : "تحديد جميع الأسابيع"}
                            </button>
                          </div>

                          <div className="grid grid-cols-4 gap-1.5">
                            {[1, 2, 3, 4].map((wNum) => {
                              const isSelected = selectedWeeks.includes(wNum);
                              return (
                                <button
                                  key={wNum}
                                  type="button"
                                  onClick={() => {
                                    if (isSelected) {
                                      if (selectedWeeks.length > 1) {
                                        setSelectedWeeks(selectedWeeks.filter((w) => w !== wNum));
                                      }
                                    } else {
                                      setSelectedWeeks([...selectedWeeks, wNum]);
                                    }
                                  }}
                                  className={`py-2 text-xs font-extrabold rounded-xl border transition-all cursor-pointer ${
                                    isSelected
                                      ? "bg-indigo-600 text-white border-indigo-600 shadow-2xs"
                                      : "bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100"
                                  }`}
                                >
                                  الأسبوع {wNum}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Step 2: Circles Selector */}
                  <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-2xs space-y-3">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-black text-slate-800 flex items-center gap-1.5">
                        <Filter size={16} className="text-indigo-600" />
                        2. الحلقات المشمولة بالتقرير:
                      </label>

                      <button
                        type="button"
                        onClick={toggleSelectAllCircles}
                        className="text-[11px] font-bold text-indigo-600 hover:text-indigo-800 cursor-pointer"
                      >
                        {selectedCircleIds.length === circles.length ? "إلغاء الكل" : "تحديد كل الحلقات"}
                      </button>
                    </div>

                    <div className="flex bg-slate-100 p-1 rounded-xl gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          setCircleSelectionMode("all");
                          setSelectedCircleIds(circles.map((c) => c.id));
                        }}
                        className={`flex-1 py-1 text-xs font-extrabold rounded-lg transition-all cursor-pointer ${
                          circleSelectionMode === "all" ? "bg-white text-indigo-700 shadow-xs" : "text-slate-600 hover:text-slate-900"
                        }`}
                      >
                        كل الحلقات ({circles.length})
                      </button>
                      <button
                        type="button"
                        onClick={() => setCircleSelectionMode("custom")}
                        className={`flex-1 py-1 text-xs font-extrabold rounded-lg transition-all cursor-pointer ${
                          circleSelectionMode === "custom" ? "bg-white text-indigo-700 shadow-xs" : "text-slate-600 hover:text-slate-900"
                        }`}
                      >
                        تحديد حلقات معينة ({selectedCircleIds.length})
                      </button>
                    </div>

                    {circleSelectionMode === "custom" && (
                      <div className="max-h-40 overflow-y-auto border border-slate-200 rounded-xl p-2 bg-slate-50 space-y-1 scrollbar-thin">
                        {circles.map((c) => {
                          const isChecked = selectedCircleIds.includes(c.id);
                          return (
                            <label
                              key={c.id}
                              className="flex items-center gap-2 p-1.5 rounded-lg hover:bg-white text-xs font-bold text-slate-800 cursor-pointer transition-colors"
                            >
                              <input
                                type="checkbox"
                                checked={isChecked}
                                onChange={() => toggleCircleId(c.id)}
                                className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                              />
                              <span className="truncate">{c.name}</span>
                              <span className="text-[10px] text-slate-400 font-normal mr-auto">
                                {c.period ? `فترة ${c.period}` : ""}
                              </span>
                            </label>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* Step 3: Calculation Mode Toggle (Matching GraphicalCharts) */}
                  {reportType === "teacherRecording" && (
                    <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-2xs space-y-2">
                      <label className="text-xs font-black text-slate-800 flex items-center gap-1.5">
                        <Target size={16} className="text-indigo-600" />
                        3. آلية احتساب نسبة إنجاز الحلقة:
                      </label>
                      <div className="flex bg-slate-100 p-1 rounded-xl gap-1">
                        <button
                          type="button"
                          onClick={() => setCalcMode("all_students")}
                          className={`flex-1 py-1.5 text-[11px] font-extrabold rounded-lg transition-all cursor-pointer ${
                            calcMode === "all_students" ? "bg-white text-indigo-700 shadow-xs" : "text-slate-600 hover:text-slate-900"
                          }`}
                        >
                          حساب النسبة الإجمالية لكل الحلقة
                        </button>
                        <button
                          type="button"
                          onClick={() => setCalcMode("attendees")}
                          className={`flex-1 py-1.5 text-[11px] font-extrabold rounded-lg transition-all cursor-pointer ${
                            calcMode === "attendees" ? "bg-white text-indigo-700 shadow-xs" : "text-slate-600 hover:text-slate-900"
                          }`}
                        >
                          حساب النسبة للحضور فقط
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                {/* Right Preview & Export Column (7 cols) */}
                <div className="lg:col-span-7 flex flex-col space-y-4">
                  {/* Top View Selector Bar */}
                  <div className="bg-white rounded-2xl p-2 border border-slate-200 shadow-2xs flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => setPreviewTab("table")}
                        className={`px-3 py-1.5 text-xs font-black rounded-xl transition-all flex items-center gap-1.5 cursor-pointer ${
                          previewTab === "table" ? "bg-slate-900 text-white shadow-xs" : "text-slate-600 hover:bg-slate-100"
                        }`}
                      >
                        <FileText size={14} />
                        جدول التقرير المرتب
                      </button>

                      <button
                        type="button"
                        onClick={() => setPreviewTab("text")}
                        className={`px-3 py-1.5 text-xs font-black rounded-xl transition-all flex items-center gap-1.5 cursor-pointer ${
                          previewTab === "text" ? "bg-slate-900 text-white shadow-xs" : "text-slate-600 hover:bg-slate-100"
                        }`}
                      >
                        <Copy size={14} />
                        معاينة التقرير النصي
                      </button>
                    </div>

                    <div className="text-[11px] font-bold text-slate-500 truncate max-w-[220px]">
                      {reportData.dateRangeLabel}
                    </div>
                  </div>

                  {pdfErrorMsg && (
                    <div className="bg-amber-50 border border-amber-200 text-amber-900 p-3 rounded-xl text-xs font-bold flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <AlertCircle size={16} className="text-amber-600 shrink-0" />
                        <span>{pdfErrorMsg}</span>
                      </div>
                      <button
                        type="button"
                        onClick={handlePrintDirectly}
                        className="bg-amber-600 hover:bg-amber-700 text-white px-2.5 py-1 rounded-lg text-[11px] font-black shrink-0 cursor-pointer"
                      >
                        طباعة مباشرة
                      </button>
                    </div>
                  )}

                  {/* Printable Table Preview */}
                  {previewTab === "table" ? (
                    <div className="flex-1 bg-white border border-slate-200 rounded-2xl p-4 sm:p-6 overflow-y-auto max-h-[500px] shadow-2xs">
                      {/* Container designed for PDF printing */}
                      <div ref={printContainerRef} className="p-4 sm:p-6 bg-white text-[#111827] font-['Cairo',sans-serif] space-y-6 dir-rtl">
                        {/* Header Banner */}
                        <div className="border-b-2 border-[#1e3a5f] pb-3.5 flex items-start justify-between">
                          <div>
                            <h1 className="text-xl font-bold text-[#111827] mb-1">
                              {reportType === "attendance" ? "تقرير الحضور والغياب الإحصائي" : "تقرير رصد الجلسات وإنجاز الحلقات"}
                            </h1>
                            <p className="text-xs font-semibold text-[#374151]">
                              المدة الزمنية: <span className="font-bold text-[#1e3a5f]">{reportData.dateRangeLabel}</span>
                            </p>
                            <p className="text-xs font-semibold text-[#374151] mt-0.5">
                              تاريخ التقرير: <span>{todayIso}</span>
                            </p>
                          </div>

                          <div className="text-left text-sm font-bold text-[#1e3a5f] leading-snug">
                            <div>مجمع تحفيظ<br />القرآن الكريم</div>
                          </div>
                        </div>

                        {/* Report Periods & Circles Data Tables */}
                        {reportData.periodsData.map((pGroup, pIdx) => (
                          <div key={pIdx} className="mt-6 space-y-3">
                            {/* Period Title Bar */}
                            <div className="bg-[#f3eee3] border-r-4 border-[#1e3a5f] px-3.5 py-2.5 flex items-center justify-between font-bold text-sm text-[#1e3a5f]">
                              <span>{pGroup.periodName}</span>
                              <span className="text-xs font-semibold text-[#4b5563]">
                                عدد الحلقات: {pGroup.circles.length}
                              </span>
                            </div>

                            {/* Period Table */}
                            <div className="overflow-x-auto">
                              <table className="w-full text-xs text-center border-collapse border border-[#d4c5a9]">
                                <thead>
                                  <tr className="bg-[#f3eee3] text-[#1e3a5f] font-bold border-b border-[#d4c5a9]">
                                    <th className="p-2.5 border border-[#d4c5a9] text-right font-bold">الحلقة</th>
                                    {reportType === "attendance" ? (
                                      <>
                                        <th className="p-2.5 border border-[#d4c5a9] text-center font-bold">الحضور</th>
                                        <th className="p-2.5 border border-[#d4c5a9] text-center font-bold">الغياب</th>
                                        <th className="p-2.5 border border-[#d4c5a9] text-center font-bold">نسبة الحضور</th>
                                        <th className="p-2.5 border border-[#d4c5a9] text-center font-bold">تحضير المعلم</th>
                                      </>
                                    ) : (
                                      <>
                                        <th className="p-2.5 border border-[#d4c5a9] text-center font-bold">نسبة رصد الجلسات</th>
                                        <th className="p-2.5 border border-[#d4c5a9] text-center font-bold">نسبة إنجاز الطلاب</th>
                                      </>
                                    )}
                                  </tr>
                                </thead>
                                <tbody>
                                  {pGroup.circles.map((row, rIdx) => (
                                    <tr key={rIdx} className="border-b border-[#d4c5a9] hover:bg-[#faf6ef]">
                                      <td className="p-2.5 border border-[#d4c5a9] font-bold text-[#1f2937] text-right">{row.circle.name}</td>
                                      {reportType === "attendance" ? (
                                        <>
                                          <td className="p-2.5 border border-[#d4c5a9] text-center font-semibold text-[#1f2937]">{row.presentCount}</td>
                                          <td className="p-2.5 border border-[#d4c5a9] text-center font-semibold text-[#1f2937]">{row.absentCount}</td>
                                          <td className="p-2.5 border border-[#d4c5a9] text-center font-semibold text-[#1f2937]">{row.attendancePct}%</td>
                                          <td className="p-2.5 border border-[#d4c5a9] text-center font-semibold text-[#1f2937]">{row.teacherPrepPct}%</td>
                                        </>
                                      ) : (
                                        <>
                                          <td className="p-2.5 border border-[#d4c5a9] text-center font-semibold text-[#1f2937]">{row.teacherRecordingPct}%</td>
                                          <td className="p-2.5 border border-[#d4c5a9] text-center font-semibold text-[#1f2937]">{row.curriculumCompletionPct}%</td>
                                        </>
                                      )}
                                    </tr>
                                  ))}

                                  {/* Period Subtotal Row */}
                                  <tr className="bg-[#f3eee3] font-bold text-[#1e3a5f] border-t-2 border-[#d4c5a9]">
                                    <td colSpan={1} className="p-2.5 border border-[#d4c5a9] text-right font-bold">
                                      إجمالي ومعدل {pGroup.periodName}
                                    </td>
                                    {reportType === "attendance" ? (
                                      <>
                                        <td className="p-2.5 border border-[#d4c5a9] text-center font-bold">{pGroup.periodPresentCount}</td>
                                        <td className="p-2.5 border border-[#d4c5a9] text-center font-bold">{pGroup.periodAbsentCount}</td>
                                        <td className="p-2.5 border border-[#d4c5a9] text-center font-bold">{pGroup.periodAttendancePct}%</td>
                                        <td className="p-2.5 border border-[#d4c5a9] text-center font-bold">{pGroup.periodAvgTeacherPrep}%</td>
                                      </>
                                    ) : (
                                      <>
                                        <td className="p-2.5 border border-[#d4c5a9] text-center font-bold">{pGroup.periodAvgRecording}%</td>
                                        <td className="p-2.5 border border-[#d4c5a9] text-center font-bold">{pGroup.periodAvgCompletion}%</td>
                                      </>
                                    )}
                                  </tr>
                                </tbody>
                              </table>
                            </div>
                          </div>
                        ))}

                        {/* Grand Overall Totals Table / Box */}
                        <div className="mt-8 border-t-2 border-[#1e3a5f] pt-5">
                          <h3 className="text-sm font-bold text-[#1e3a5f] mb-3">
                            الإجمالي العام الإحصائي لجميع الحلقات
                          </h3>

                          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-center">
                            {reportType === "attendance" ? (
                              <>
                                <div className="border border-[#d4c5a9] bg-[#f3eee3] p-3 text-center rounded">
                                  <div className="text-xs text-[#4b5563] mb-1 font-semibold">إجمالي الحضور</div>
                                  <div className="text-lg font-bold text-[#1e3a5f]">{reportData.grandTotals.grandPresentCount}</div>
                                </div>
                                <div className="border border-[#d4c5a9] bg-[#f3eee3] p-3 text-center rounded">
                                  <div className="text-xs text-[#4b5563] mb-1 font-semibold">إجمالي الغياب</div>
                                  <div className="text-lg font-bold text-[#1e3a5f]">{reportData.grandTotals.grandAbsentCount}</div>
                                </div>
                                <div className="border border-[#d4c5a9] bg-[#f3eee3] p-3 text-center rounded">
                                  <div className="text-xs text-[#4b5563] mb-1 font-semibold">نسبة الحضور العامة</div>
                                  <div className="text-lg font-bold text-[#1e3a5f]">{reportData.grandTotals.grandAttendancePct}%</div>
                                </div>
                                <div className="border border-[#d4c5a9] bg-[#f3eee3] p-3 text-center rounded">
                                  <div className="text-xs text-[#4b5563] mb-1 font-semibold">نسبة تحضير المعلمين</div>
                                  <div className="text-lg font-bold text-[#1e3a5f]">{reportData.grandTotals.grandAvgTeacherPrep}%</div>
                                </div>
                              </>
                            ) : (
                              <>
                                <div className="border border-[#d4c5a9] bg-[#f3eee3] p-3 text-center rounded col-span-2 sm:col-span-2">
                                  <div className="text-xs text-[#4b5563] mb-1 font-semibold">نسبة رصد الجلسات العامة</div>
                                  <div className="text-lg font-bold text-[#1e3a5f]">{reportData.grandTotals.grandAvgRecording}%</div>
                                </div>
                                <div className="border border-[#d4c5a9] bg-[#f3eee3] p-3 text-center rounded col-span-2 sm:col-span-2">
                                  <div className="text-xs text-[#4b5563] mb-1 font-semibold">نسبة إنجاز الطلاب العامة</div>
                                  <div className="text-lg font-bold text-[#1e3a5f]">{reportData.grandTotals.grandAvgCompletion}%</div>
                                </div>
                              </>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  ) : (
                    /* Formatted Text Preview */
                    <div className="flex-1 bg-white border border-slate-200 rounded-2xl p-4 overflow-y-auto max-h-[500px] shadow-2xs">
                      <pre className="text-xs font-mono whitespace-pre-wrap text-slate-800 bg-slate-50 p-4 rounded-xl border border-slate-200 leading-relaxed dir-rtl">
                        {formattedTextReport}
                      </pre>
                    </div>
                  )}

                  {/* Action Export Buttons */}
                  <div className="bg-white rounded-2xl p-3 border border-slate-200 shadow-2xs flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      {/* Download PDF Button */}
                      <button
                        type="button"
                        onClick={handleExportPDF}
                        disabled={isGeneratingPdf}
                        className="flex items-center gap-1.5 bg-indigo-600 hover:bg-indigo-700 active:bg-indigo-800 text-white px-4 py-2.5 rounded-xl text-xs font-black transition-all shadow-xs cursor-pointer disabled:opacity-50"
                      >
                        <Download size={16} />
                        <span>{isGeneratingPdf ? "جاري إنشاء PDF..." : "تحميل التقرير PDF (جدول)"}</span>
                      </button>

                      {/* Direct Print Button */}
                      <button
                        type="button"
                        onClick={handlePrintDirectly}
                        className="flex items-center gap-1.5 bg-slate-800 hover:bg-slate-900 text-white px-3 py-2.5 rounded-xl text-xs font-extrabold transition-all cursor-pointer"
                        title="طباعة مباشرة"
                      >
                        <Printer size={16} />
                        <span>طباعة</span>
                      </button>

                      {/* Copy Text Button */}
                      <button
                        type="button"
                        onClick={handleCopyText}
                        className="flex items-center gap-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 px-3.5 py-2.5 rounded-xl text-xs font-extrabold transition-all cursor-pointer"
                      >
                        {copiedText ? <Check size={16} className="text-emerald-600" /> : <Copy size={16} />}
                        <span>{copiedText ? "تم النسخ!" : "نسخ التقرير نصاً"}</span>
                      </button>
                    </div>

                    {/* WhatsApp Direct Button */}
                    <button
                      type="button"
                      onClick={handleShareWhatsApp}
                      className="flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white px-3.5 py-2.5 rounded-xl text-xs font-extrabold transition-all shadow-xs cursor-pointer mr-auto"
                    >
                      <Share2 size={16} />
                      <span>إرسال عبر الواتساب</span>
                    </button>
                  </div>
                </div>
              </div>
              )}
            </div>
          )}
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
