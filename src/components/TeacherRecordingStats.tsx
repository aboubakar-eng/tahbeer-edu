import React, { useState, useMemo, useEffect } from "react";
import {
  Users, CheckCircle2, XCircle, Search, Filter, BookOpen, Layers,
  Sparkles, Check, ChevronDown, Award, Calendar, AlertCircle, Clock,
  ArrowUpDown, UserCheck, UserX, ChevronRight, ChevronLeft, Target,
  RefreshCw, CheckCircle, Eye, SlidersHorizontal
} from "lucide-react";
import { AcademicCycle, AttendanceRecord, Circle, CycleWeek, MonthArchive, Student, Teacher } from "../types";
import { useCircleSettings } from "../context/CircleSettingsContext";
import { getHijriParts, getSchoolWeeksInMonth, getCurrentAcademicWeek, inferStartDateFromAttendance } from "../core/engines/calendar";
import { getBlockById } from "../data/quranBlocks";
import { isMemorizationOffDay } from "../core/engines/quran";
import { evaluateStudentUnifiedPeriod } from "../core/engines/scoring";

export type StatCategoryType = "approval" | "attendance";

interface TeacherRecordingStatsProps {
  students: Student[];
  circles: Circle[];
  teachers: Teacher[];
  attendanceRecords?: AttendanceRecord[];
  archives?: MonthArchive[];
  selectedYear: number;
  selectedMonth: number;
  selectedWeek: number;
  period: "week" | "month" | "year";
  manualTrackingEnabled?: boolean;
  activeTrackingMonth?: number;
  activeTrackingYear?: number;
  onStudentClick?: (student: Student) => void;
  selectedCycle?: AcademicCycle | null;
  selectedCycleWeeks?: CycleWeek[];
  selectedCycleArchive?: MonthArchive | null;
  calculateStudentStats?: (
    student: Student,
    targetPeriod: "daily" | "week" | "month" | "year",
    options?: { year?: number; month?: number; week?: number; date?: string }
  ) => any;
}

const WEEK_DAYS = [
  { dayIndex: 0, name: "الأحد", shortName: "أحد" },
  { dayIndex: 1, name: "الإثنين", shortName: "إثنين" },
  { dayIndex: 2, name: "الثلاثاء", shortName: "ثلاثاء" },
  { dayIndex: 3, name: "الأربعاء", shortName: "أربعاء" },
  { dayIndex: 4, name: "الخميس", shortName: "خميس" },
];

// Format local Date safely without UTC offset shifting
const formatLocalDate = (d: Date): string => {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
};

export function TeacherRecordingStats({
  students: propStudents,
  circles,
  teachers,
  attendanceRecords: propAttendanceRecords = [],
  archives = [],
  selectedYear,
  selectedMonth,
  selectedWeek: initialSelectedWeek,
  period,
  manualTrackingEnabled,
  activeTrackingMonth,
  activeTrackingYear,
  onStudentClick,
  selectedCycle,
  selectedCycleWeeks,
  selectedCycleArchive,
  calculateStudentStats,
}: TeacherRecordingStatsProps) {
  const { settings: globalCircleSettings, getCircleTracks, getCircleGeneralSettings } = useCircleSettings();

  // Active dates calculation using local time
  const today = useMemo(() => new Date(), []);
  const todayIso = useMemo(() => formatLocalDate(today), [today]);
  const currentHijri = useMemo(() => getHijriParts(today), [today]);

  const isSelectedActiveMonth = useMemo(() => {
    if (selectedCycle) {
      return !selectedCycleArchive;
    }
    const liveYear = activeTrackingYear ?? currentHijri.year;
    const liveMonth = activeTrackingMonth ?? currentHijri.month;
    return Number(selectedYear) === Number(liveYear) && Number(selectedMonth) === Number(liveMonth);
  }, [selectedCycle, selectedCycleArchive, selectedYear, selectedMonth, activeTrackingYear, activeTrackingMonth, currentHijri]);

  const archiveForSelectedMonth = useMemo(() => {
    if (selectedCycle) return selectedCycleArchive || undefined;
    if (isSelectedActiveMonth) return undefined;
    return archives.find((a) => {
      const aYear = a.trackingYear ?? getHijriParts(a.timestamp).year;
      const aMonth = a.trackingMonth ?? getHijriParts(a.timestamp).month;
      return Number(aYear) === Number(selectedYear) && Number(aMonth) === Number(selectedMonth);
    });
  }, [selectedCycle, selectedCycleArchive, archives, selectedYear, selectedMonth, isSelectedActiveMonth]);

  const students = useMemo(() => {
    if (archiveForSelectedMonth && Array.isArray(archiveForSelectedMonth.studentsSnapshot)) {
      return archiveForSelectedMonth.studentsSnapshot;
    }
    return propStudents;
  }, [archiveForSelectedMonth, propStudents]);

  const attendanceRecords = useMemo(() => {
    if (archiveForSelectedMonth && Array.isArray(archiveForSelectedMonth.attendanceSnapshot)) {
      return archiveForSelectedMonth.attendanceSnapshot;
    }
    return isSelectedActiveMonth ? propAttendanceRecords : [];
  }, [archiveForSelectedMonth, isSelectedActiveMonth, propAttendanceRecords]);

  // Current day of week (0 = Sunday, 1 = Monday, ... 6 = Saturday)
  const currentDayOfWeekIndex = useMemo(() => {
    const d = today.getDay(); // 0 is Sunday, 4 is Thursday, 5 is Friday, 6 is Saturday
    return (d >= 0 && d <= 4) ? d : 0;
  }, [today]);

  // 1. Controls State
  const [selectedWeek, setSelectedWeek] = useState<number>(() => initialSelectedWeek || getCurrentAcademicWeek(selectedYear, selectedMonth));
  const [selectedDayIndex, setSelectedDayIndex] = useState<number>(currentDayOfWeekIndex);
  const [statType, setStatType] = useState<StatCategoryType>("approval");
  const [selectedCircleId, setSelectedCircleId] = useState<string>("all");
  const [studentSearchTerm, setStudentSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "recorded" | "unrecorded">("all");
  const [customDate, setCustomDate] = useState<string>(todayIso);

  // Sync week when prop changes
  useEffect(() => {
    if (initialSelectedWeek) {
      setSelectedWeek(initialSelectedWeek);
    }
  }, [initialSelectedWeek]);

  // Calculate target date for the selected week and day based on cycle or academic month start
  const effectiveTargetDate = useMemo(() => {
    try {
      if (selectedCycle && selectedCycleWeeks && selectedCycleWeeks.length > 0) {
        const weekObj = selectedCycleWeeks.find((w) => w.weekNumber === selectedWeek) || selectedCycleWeeks[0];
        if (weekObj && weekObj.dates && weekObj.dates.length > 0) {
          return weekObj.schoolDates?.[selectedDayIndex] || weekObj.dates[selectedDayIndex] || weekObj.startDate;
        }
      }
      const customStart = archiveForSelectedMonth
        ? archiveForSelectedMonth.startDate ||
          inferStartDateFromAttendance(archiveForSelectedMonth.attendanceSnapshot || [])
        : localStorage.getItem("sms_academic_month_start_date") || undefined;
      const weeks = customStart
        ? getSchoolWeeksInMonth(selectedYear, selectedMonth, customStart)
        : getSchoolWeeksInMonth(selectedYear, selectedMonth);

      const weekObj = weeks.find(w => w.weekNum === selectedWeek) || weeks[0];
      if (weekObj && weekObj.start) {
        const weekStartDate = new Date(weekObj.start);
        const target = new Date(weekStartDate);
        target.setDate(weekStartDate.getDate() + selectedDayIndex);
        return formatLocalDate(target);
      }
    } catch (e) {
      console.warn("Error calculating effective date:", e);
    }
    return customDate;
  }, [selectedCycle, selectedCycleWeeks, selectedYear, selectedMonth, selectedWeek, selectedDayIndex, customDate, archiveForSelectedMonth]);

  // Is viewing today
  const isTodaySelected = effectiveTargetDate === todayIso;

  // Active students filter (Excludes discontinued / dropped out students from active metrics)
  const activeStudents = useMemo(() => {
    return students.filter(s => s.status !== "inactive" && s.enrollmentStatus !== "discontinued" && !s.isDeleted);
  }, [students]);

  const targetStudents = useMemo(() => {
    if (selectedCircleId === "all") {
      return activeStudents;
    }
    return activeStudents.filter(s => s.circleId === selectedCircleId);
  }, [activeStudents, selectedCircleId]);

  // 2. Helper to check if student has recording / approval on the selected date/day
  // STRICT ISOLATION: Respects circle's active tracking mode and avoids fallback ghost data
  const checkStudentHasRecord = (student: Student): {
    hasRecord: boolean;
    detail: string;
    statusType: string;
    achievementPct: number;
    trackingModeLabel: string;
    memPages: number;
    targetPages: number;
    mistakes: number;
  } => {
    const circleGen = student.circleId ? getCircleGeneralSettings(student.circleId) : null;
    const trackingMode = circleGen?.trackingMode || 'smart';

    const penalty = parseFloat(localStorage.getItem("sms_penalty_mistake") || "5");

    // Student on leave handling
    if (student.enrollmentStatus === 'on_leave') {
      const record = student.dailyProgressRecords?.find(r => r.date === effectiveTargetDate);
      if (record) {
        return {
          hasRecord: true,
          detail: `تم الرصد (الطالب في إجازة رسمية) - ${record.memorizationDetails?.displayText || 'رصد معتمد'}`,
          statusType: "approved",
          achievementPct: 100,
          trackingModeLabel: trackingMode === 'smart' ? 'رصد ذكي' : 'رصد كلاسيكي',
          memPages: record.memorizationPages || 0,
          targetPages: 1,
          mistakes: record.mistakesCount || 0,
        };
      }
      return {
        hasRecord: false,
        detail: "طالب في إجازة رسمية (لم يُرصد له)",
        statusType: "on_leave",
        achievementPct: 0,
        trackingModeLabel: trackingMode === 'smart' ? 'رصد ذكي' : 'رصد كلاسيكي',
        memPages: 0,
        targetPages: 1,
        mistakes: 0,
      };
    }

    // MODE 1: SMART TRACKING (الرصد الذكي)
    if (trackingMode === 'smart') {
      const record = student.dailyProgressRecords?.find(r => r.date === effectiveTargetDate);
      const attRecord = attendanceRecords.find(r => r.studentId === student.id && r.date === effectiveTargetDate);

      const memPages = record?.memorizationPages || 0;
      const cumPages = record?.cumulativePages || 0;
      const revPages = record?.reviewPages || 0;
      const totalPages = record?.totalPages || (memPages + cumPages + revPages);
      const mistakes = record?.mistakesCount || 0;

      const hasRecitationContent = record && (
        totalPages > 0 ||
        memPages > 0 ||
        cumPages > 0 ||
        revPages > 0 ||
        Boolean(record.isApproved) ||
        Boolean(record.memorizationDetails?.displayText)
      );

      const isExplicitAbsent = Boolean(attRecord && (attRecord.status === 'absent' || attRecord.status === 'excused'));
      const isRecordAbsent = Boolean(record && record.isAbsent);

      // 1) Explicit absent/excused is an automatically logged & approved session
      const isMemOffDayToday = isMemorizationOffDay(effectiveTargetDate, student.circleId, circleGen);
      if (isExplicitAbsent || isRecordAbsent) {
        return {
          hasRecord: true,
          detail: attRecord?.status === 'excused' ? "تم الرصد والاعتماد (غائب بعذر)" : "تم الرصد والاعتماد (غائب - لم يُسمّع اليوم)",
          statusType: "approved",
          achievementPct: 0,
          trackingModeLabel: "رصد ذكي",
          memPages: 0,
          targetPages: isMemOffDayToday ? 0 : Math.max(0.5, (student.smartPlan?.targetLinesPerDay || 15) / 15),
          mistakes: 0,
        };
      }

      // 2) Present or late student MUST have actual recitation content or explicit session approval
      if (record && hasRecitationContent) {
        if (calculateStudentStats) {
          const stats = calculateStudentStats(student, "daily", { date: effectiveTargetDate });
          const rawScore = stats?.overall;
          if (rawScore !== null && rawScore !== undefined && !isNaN(rawScore)) {
            const plan: any = student.smartPlan || {};
            const targetLines = plan.targetLinesPerDay || 15;
            const memTargetPages = isMemOffDayToday ? 0 : (plan.targetPagesDisplay || (targetLines > 0 ? targetLines / 15 : 1));
            return {
              hasRecord: true,
              detail: "تم الرصد والاعتماد",
              statusType: "approved",
              achievementPct: Math.max(0, Math.min(100, Math.round(rawScore))),
              trackingModeLabel: "رصد ذكي",
              memPages,
              targetPages: memTargetPages,
              mistakes,
            };
          }
        }

        // Plan tracks and dynamic weights
        const plan: any = student.smartPlan || {};
        const isMemEnabled = plan.enableMemorization !== false;
        const isCumEnabled = plan.enableCumulative !== false;
        const isRevEnabled = plan.enableReview !== false;

        const wMem = parseFloat(localStorage.getItem('sms_weight_memorization') || '40');
        const wCum = parseFloat(localStorage.getItem('sms_weight_cumulative') || '30');
        const wRev = parseFloat(localStorage.getItem('sms_weight_review') || '30');

        // Targets per track
        const targetLines = plan.targetLinesPerDay || 15;
        const memTargetPages = isMemOffDayToday ? 0 : (plan.targetPagesDisplay || (targetLines > 0 ? targetLines / 15 : 1));
        const cumTargetPages = plan.cumulativeGapDailyPagesDisplay || (plan.cumulativeGapDailyLines ? plan.cumulativeGapDailyLines / 15 : 1);
        let revTargetPages = 0;
        if (plan.currentReviewBlockId) {
          const blk = getBlockById(plan.currentReviewBlockId);
          if (blk?.totalPages) revTargetPages = blk.totalPages;
        }

        const calcTrackScore = (recited: number, target: number, trackMistakes: number) => {
          if (target <= 0) return null;
          // Floating-point safety: if recited is practically full target (e.g. 0.53 vs 8/15)
          const ratio = (recited >= target - 0.04) ? 1 : Math.min(1, recited / target);
          const raw = ratio * 100;
          return Math.max(0, Math.min(100, Math.round(raw - (trackMistakes * penalty))));
        };

        let weightedSum = 0;
        let totalActiveWeight = 0;

        if (isMemEnabled && memTargetPages > 0) {
          const memScore = calcTrackScore(memPages, memTargetPages, mistakes);
          if (memScore !== null) {
            weightedSum += memScore * wMem;
            totalActiveWeight += wMem;
          }
        }

        if (isCumEnabled) {
          const hasCumAssignment = (plan.cumulativeFinished !== true) || cumPages > 0;
          if (hasCumAssignment && cumTargetPages > 0) {
            const cumScore = calcTrackScore(cumPages, cumTargetPages, 0);
            if (cumScore !== null) {
              weightedSum += cumScore * wCum;
              totalActiveWeight += wCum;
            }
          }
        }

        if (isRevEnabled) {
          const hasRevAssignment = Boolean(plan.currentReviewBlockId || (plan.masteredReviewBlocks && plan.masteredReviewBlocks.length > 0) || revPages > 0);
          if (hasRevAssignment && revTargetPages > 0) {
            const revScore = calcTrackScore(revPages, revTargetPages, 0);
            if (revScore !== null) {
              weightedSum += revScore * wRev;
              totalActiveWeight += wRev;
            }
          }
        }

        const achievementPct = totalActiveWeight > 0 ? Math.round(weightedSum / totalActiveWeight) : 100;

        const parts: string[] = [];
        if (record.memorizationDetails?.displayText) {
          parts.push(`حفظ: ${record.memorizationDetails.displayText}`);
        } else if (memPages > 0) {
          parts.push(`حفظ: ${memPages} وجه`);
        }

        if (record.cumulativeDetails?.displayText) {
          parts.push(`تراكمي: ${record.cumulativeDetails.displayText}`);
        } else if (cumPages > 0) {
          parts.push(`تراكمي: ${cumPages} وجه`);
        }

        if (record.reviewDetails?.displayText) {
          parts.push(`مراجعة: ${record.reviewDetails.displayText}`);
        } else if (revPages > 0) {
          parts.push(`مراجعة: ${revPages} وجه`);
        }

        const detail = parts.length > 0
          ? parts.join(" | ")
          : (totalPages > 0 ? `تم الرصد والاعتماد (${totalPages} وجه)` : "تم الرصد والاعتماد (لم يُسمّع اليوم)");

        return {
          hasRecord: true,
          detail: `${detail} (إنجاز: ${achievementPct}%)`,
          statusType: "approved",
          achievementPct,
          trackingModeLabel: "رصد ذكي",
          memPages,
          targetPages: memTargetPages,
          mistakes,
        };
      }

      // In smart mode, if no record for effectiveTargetDate, IT IS NOT RECORDED
      return {
        hasRecord: false,
        detail: "لم يتم رصد واعتماد الجلسة لهذا اليوم بعد",
        statusType: "pending",
        achievementPct: 0,
        trackingModeLabel: "رصد ذكي",
        memPages: 0,
        targetPages: isMemOffDayToday ? 0 : Math.max(0.5, (student.smartPlan?.targetLinesPerDay || 15) / 15),
        mistakes: 0,
      };
    }

    // MODE 2: CLASSIC TRACKING (الرصد الكلاسيكي)
    if (trackingMode === 'classic') {
      const trackingData = student.trackingData || {};
      const d = selectedDayIndex;
      const w = selectedWeek;
      const memAmount = trackingData[`${w}-${d}-memorization-amount`];
      const cumAmount = trackingData[`${w}-${d}-cumulative-amount`];
      const revAmount = trackingData[`${w}-${d}-review-amount`];
      const mistakesCount = Number(trackingData[`${w}-${d}-memorization-mistakes`]) || 0;
      const dayStatus = trackingData[`${w}-${d}-status`];

      const hasMem = memAmount !== undefined && memAmount !== "" && memAmount !== "-";
      const hasCum = cumAmount !== undefined && cumAmount !== "" && cumAmount !== "-";
      const hasRev = revAmount !== undefined && revAmount !== "" && revAmount !== "-";
      const hasExplicitStatus = Boolean(dayStatus && dayStatus !== "pending");

      if (hasMem || hasCum || hasRev || hasExplicitStatus) {
        const memNum = Number(memAmount) || 0;
        const weeklyMemTotal = Number(trackingData[`${w}-memorization-total`]) || 5;
        const dailyTarget = Math.max(0.5, weeklyMemTotal / 5);

        let achievementPct = 0;
        if (memNum > 0) {
          const raw = (memNum / dailyTarget) * 100;
          achievementPct = Math.max(0, Math.min(100, Math.round(raw - (mistakesCount * penalty))));
        } else if (dayStatus === 'unrecited' || dayStatus === 'no_recitation') {
          achievementPct = 0;
        }

        const parts: string[] = [];
        if (hasMem) parts.push(`حفظ: ${memAmount} وجه`);
        if (hasCum) parts.push(`تراكمي: ${cumAmount} وجه`);
        if (hasRev) parts.push(`مراجعة: ${revAmount} وجه`);
        if (dayStatus === 'unrecited' || dayStatus === 'no_recitation') parts.push('لم يُسمّع');

        return {
          hasRecord: true,
          detail: parts.length > 0 ? parts.join(" | ") : "تم الرصد والاعتماد",
          statusType: "approved",
          achievementPct,
          trackingModeLabel: "رصد كلاسيكي",
          memPages: memNum,
          targetPages: dailyTarget,
          mistakes: mistakesCount,
        };
      }

      return {
        hasRecord: false,
        detail: "لم يتم رصد واعتماد الجلسة لهذا اليوم بعد",
        statusType: "pending",
        achievementPct: 0,
        trackingModeLabel: "رصد كلاسيكي",
        memPages: 0,
        targetPages: 1,
        mistakes: 0,
      };
    }

    // MODE 3: MANUAL WEEKLY TRACKING
    if (manualTrackingEnabled) {
      const manualData = student.manualTrackingData || {};
      const actMem = manualData[`${selectedYear}-${selectedMonth}-${selectedWeek}-actual-mem`];
      const actCum = manualData[`${selectedYear}-${selectedMonth}-${selectedWeek}-actual-cum`];
      const actRev = manualData[`${selectedYear}-${selectedMonth}-${selectedWeek}-actual-rev`];
      const hasActMem = Number(actMem) > 0 || (actMem !== undefined && actMem !== "" && actMem !== "0");
      const hasActCum = Number(actCum) > 0 || (actCum !== undefined && actCum !== "" && actCum !== "0");
      const hasActRev = Number(actRev) > 0 || (actRev !== undefined && actRev !== "" && actRev !== "0");

      if (hasActMem || hasActCum || hasActRev) {
        return {
          hasRecord: true,
          detail: `حفظ أسبوعي: ${actMem || 0} | تراكمي: ${actCum || 0} | مراجعة: ${actRev || 0}`,
          statusType: "approved",
          achievementPct: 100,
          trackingModeLabel: "رصد أسبوعي",
          memPages: Number(actMem) || 0,
          targetPages: 5,
          mistakes: 0,
        };
      }
    }

    return {
      hasRecord: false,
      detail: "لم يتم رصد واعتماد الإنجاز لهذا اليوم بعد",
      statusType: "pending",
      achievementPct: 0,
      trackingModeLabel: "غير محدد",
      memPages: 0,
      targetPages: 1,
      mistakes: 0,
    };
  };

  // 3. Helper to check student attendance on the selected date
  const checkStudentAttendance = (student: Student): {
    isPresent: boolean;
    isMarked: boolean;
    status: string;
    statusLabel: string;
    badgeColor: string;
  } => {
    // If student is on approved leave
    if (student.enrollmentStatus === 'on_leave') {
      const record = attendanceRecords.find(r => r.studentId === student.id && r.date === effectiveTargetDate);
      if (record && (record.status === 'present' || record.status === 'late')) {
        return {
          isPresent: true,
          isMarked: true,
          status: record.status,
          statusLabel: record.status === 'late' ? 'متأخر (في إجازة)' : 'حاضر (في إجازة)',
          badgeColor: "bg-emerald-100 text-emerald-800 border-emerald-200"
        };
      }
      return {
        isPresent: false,
        isMarked: true,
        status: "excused",
        statusLabel: "في إجازة رسمية",
        badgeColor: "bg-amber-100 text-amber-800 border-amber-200"
      };
    }

    const record = attendanceRecords.find(r => r.studentId === student.id && r.date === effectiveTargetDate);
    if (!record || !record.status) {
      return {
        isPresent: false,
        isMarked: false,
        status: "unmarked",
        statusLabel: "لم يُسجل تحضيره (فارغ)",
        badgeColor: "bg-slate-100 text-slate-500 border-slate-200"
      };
    }

    if (record.status === "present") {
      return {
        isPresent: true,
        isMarked: true,
        status: "present",
        statusLabel: "حاضر",
        badgeColor: "bg-emerald-100 text-emerald-800 border-emerald-200"
      };
    } else if (record.status === "late") {
      return {
        isPresent: true,
        isMarked: true,
        status: "late",
        statusLabel: "متأخر",
        badgeColor: "bg-amber-100 text-amber-800 border-amber-200"
      };
    } else if (record.status === "excused") {
      return {
        isPresent: false,
        isMarked: true,
        status: "excused",
        statusLabel: "غائب بعذر",
        badgeColor: "bg-blue-100 text-blue-800 border-blue-200"
      };
    } else {
      return {
        isPresent: false,
        isMarked: true,
        status: "absent",
        statusLabel: "غائب",
        badgeColor: "bg-rose-100 text-rose-800 border-rose-200"
      };
    }
  };

  // 4. Aggregated Statistics
  const stats = useMemo(() => {
    let recordedCount = 0;
    let unrecordedCount = 0;
    let totalAchievementSum = 0;
    let presentAchievementSum = 0;
    let presentAttendeesCount = 0;

    let presentCount = 0;
    let lateCount = 0;
    let absentCount = 0;
    let excusedCount = 0;
    let unmarkedAttendanceCount = 0;
    let markedAttendanceCount = 0;

    targetStudents.forEach(student => {
      // Approval check
      const rec = checkStudentHasRecord(student);
      if (rec.hasRecord) {
        recordedCount++;
        totalAchievementSum += rec.achievementPct;
      } else {
        unrecordedCount++;
      }

      // Attendance check
      const att = checkStudentAttendance(student);
      if (att.isMarked) {
        markedAttendanceCount++;
      } else {
        unmarkedAttendanceCount++;
      }

      if (att.status === "present") {
        presentCount++;
        presentAttendeesCount++;
        presentAchievementSum += rec.achievementPct;
      } else if (att.status === "late") {
        lateCount++;
        presentAttendeesCount++;
        presentAchievementSum += rec.achievementPct;
      } else if (att.status === "excused") {
        excusedCount++;
      } else if (att.status === "absent") {
        absentCount++;
      }
    });

    const totalStudents = targetStudents.length;

    // 1) نسبة رصد المعلم للجلسة (هل المعلم اعتمد الجلسة لجميع طلابه؟)
    const teacherRecordingRate = totalStudents > 0 ? Math.round((recordedCount / totalStudents) * 100) : 0;

    // 2) نسبة إنجاز وترتيب الطلبة بحسب المحرك الموحد (Single Source of Truth)
    let allStudentsScoreSum = 0;
    let attendeesScoreSum = 0;
    let evaluatedAttendeesCount = 0;

    targetStudents.forEach((student) => {
      const ev = evaluateStudentUnifiedPeriod(
        {
          attendanceRecords,
          archives,
          holidays: selectedCycle?.holidays,
          globalCircleSettings,
          getCircleTracks,
          getCircleGeneralSettings,
          activeTrackingYear,
          activeTrackingMonth,
          todayIso,
          manualTrackingEnabled,
        },
        student,
        {
          period: "daily",
          date: effectiveTargetDate,
          week: selectedWeek,
          cycle: selectedCycle,
          cycleWeeks: selectedCycleWeeks,
          archive: archiveForSelectedMonth,
        }
      );

      const score = ev.overall ?? 0;
      allStudentsScoreSum += score;
      if (ev.hasData && ev.overall !== null) {
        attendeesScoreSum += ev.overall;
        evaluatedAttendeesCount++;
      }
    });

    const studentsCurriculumRate =
      evaluatedAttendeesCount > 0 ? Math.round(attendeesScoreSum / evaluatedAttendeesCount) : 0;
    const overallStudentsCurriculumRate =
      totalStudents > 0 ? Math.round(allStudentsScoreSum / totalStudents) : 0;

    // 3) نسبة تحضير المعلم للحلقة (هل حضر المعلم جميع الطلاب دون ترك أي طالب فارغ؟)
    const teacherAttendanceCompletionRate = totalStudents > 0 ? Math.round((markedAttendanceCount / totalStudents) * 100) : 0;

    // 4) نسبة حضور الطلاب الفعلية للحلقة
    const actualAttendees = presentCount + lateCount;
    const studentAttendanceRate = totalStudents > 0 ? Math.round((actualAttendees / totalStudents) * 100) : 0;

    return {
      totalStudents,
      recordedCount,
      unrecordedCount,
      teacherRecordingRate,
      studentsCurriculumRate,
      overallStudentsCurriculumRate,
      presentCount: actualAttendees,
      purePresentCount: presentCount,
      lateCount,
      absentCount,
      excusedCount,
      markedAttendanceCount,
      unmarkedAttendanceCount,
      teacherAttendanceCompletionRate,
      studentAttendanceRate,
    };
  }, [
    targetStudents,
    effectiveTargetDate,
    selectedWeek,
    selectedDayIndex,
    attendanceRecords,
    archives,
    selectedCycle,
    selectedCycleWeeks,
    archiveForSelectedMonth,
    globalCircleSettings,
    getCircleTracks,
    getCircleGeneralSettings,
    activeTrackingYear,
    activeTrackingMonth,
    todayIso,
    manualTrackingEnabled,
  ]);

  // 5. Circle Breakdown
  const circlesBreakdown = useMemo(() => {
    return circles.map(circle => {
      const circleTeacher = teachers.find(t => t.id === circle.teacherId);
      const circleStudents = activeStudents.filter(s => s.circleId === circle.id);
      const circleGen = getCircleGeneralSettings(circle.id);
      const trackingMode = circleGen?.trackingMode || 'smart';

      let recorded = 0;
      let unrecorded = 0;
      let totalAchievementSum = 0;
      let presentAchievementSum = 0;
      let presentAttendeesCount = 0;

      let present = 0;
      let absent = 0;
      let excused = 0;
      let markedAttendance = 0;
      let unmarkedAttendance = 0;

      circleStudents.forEach(s => {
        // Record check
        const rec = checkStudentHasRecord(s);
        if (rec.hasRecord) {
          recorded++;
          totalAchievementSum += rec.achievementPct;
        } else {
          unrecorded++;
        }

        // Attendance check
        const att = checkStudentAttendance(s);
        if (att.isMarked) {
          markedAttendance++;
        } else {
          unmarkedAttendance++;
        }

        if (att.isPresent && att.status !== "absent" && att.status !== "excused") {
          present++;
          presentAttendeesCount++;
          presentAchievementSum += rec.achievementPct;
        } else if (att.status === "excused") {
          excused++;
        } else if (att.status === "absent") {
          absent++;
        }
      });

      const total = circleStudents.length;
      // 1) نسبة رصد المعلم للجلسة
      const teacherRecordingRate = total > 0 ? Math.round((recorded / total) * 100) : 0;
      // 2) نسبة إنجاز الطلبة لمقرراتهم (تقسم فقط على عدد الحاضرين في ذلك اليوم دون الغائبين)
      const studentsCurriculumRate = presentAttendeesCount > 0
        ? Math.round(presentAchievementSum / presentAttendeesCount)
        : (recorded > 0 ? Math.round(totalAchievementSum / recorded) : 0);
      // 3) نسبة تحضير المعلم للحلقة
      const teacherAttendanceCompletionRate = total > 0 ? Math.round((markedAttendance / total) * 100) : 0;
      // 4) نسبة حضور الطلاب الفعلية
      const studentAttendanceRate = total > 0 ? Math.round((present / total) * 100) : 0;

      return {
        circle,
        teacher: circleTeacher,
        trackingMode,
        trackingModeLabel: trackingMode === 'smart' ? 'رصد ذكي' : 'رصد كلاسيكي',
        total,
        recorded,
        unrecorded,
        teacherRecordingRate,
        studentsCurriculumRate,
        present,
        absent,
        excused,
        markedAttendance,
        unmarkedAttendance,
        teacherAttendanceCompletionRate,
        studentAttendanceRate,
      };
    });
  }, [circles, teachers, activeStudents, effectiveTargetDate, selectedWeek, selectedDayIndex]);

  // 6. Filtered Students List
  const studentItems = useMemo(() => {
    return targetStudents
      .map(student => {
        const rec = checkStudentHasRecord(student);
        const att = checkStudentAttendance(student);
        const circle = circles.find(c => c.id === student.circleId);
        const circleGen = student.circleId ? getCircleGeneralSettings(student.circleId) : null;
        const trackingMode = circleGen?.trackingMode || 'smart';

        return {
          student,
          circleName: circle ? circle.name : "بدون حلقة",
          trackingMode,
          trackingModeLabel: trackingMode === 'smart' ? 'رصد ذكي' : 'رصد كلاسيكي',
          isRecorded: rec.hasRecord,
          recordDetail: rec.detail,
          achievementPct: rec.achievementPct,
          memPages: rec.memPages,
          targetPages: rec.targetPages,
          mistakes: rec.mistakes,
          attendanceStatus: att.status,
          attendanceLabel: att.statusLabel,
          attendanceBadgeColor: att.badgeColor,
          isPresent: att.isPresent,
          isMarked: att.isMarked,
        };
      })
      .filter(item => {
        // Status filter
        if (statType === "approval") {
          if (statusFilter === "recorded" && !item.isRecorded) return false;
          if (statusFilter === "unrecorded" && item.isRecorded) return false;
        } else {
          if (statusFilter === "recorded" && !item.isPresent) return false;
          if (statusFilter === "unrecorded" && item.isPresent) return false;
        }

        // Search filter
        if (studentSearchTerm.trim()) {
          const q = studentSearchTerm.toLowerCase();
          return item.student.fullName.toLowerCase().includes(q) || item.circleName.toLowerCase().includes(q);
        }
        return true;
      });
  }, [targetStudents, statType, statusFilter, studentSearchTerm, effectiveTargetDate, selectedWeek, selectedDayIndex, circles]);

  return (
    <div className="space-y-6" dir="rtl">
      
      {/* 🌟 MAIN CONTROL PANEL (Week Selector, Day Selector, Circle Filter, Stats Type) */}
      <div className="bg-white rounded-3xl border border-slate-200/90 p-5 sm:p-7 shadow-xs space-y-6">
        
        {/* Header Title with Date Status */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-100">
          <div>
            <h3 className="text-lg sm:text-xl font-black text-slate-900 flex items-center gap-2.5">
              <span className="w-10 h-10 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center shadow-xs">
                <CheckCircle2 size={22} />
              </span>
              <span>متابعة رصد المعلمين للحلقات</span>
            </h3>
            <p className="text-xs sm:text-sm text-slate-500 font-bold mt-1">
              متابعة دقيقة وفورية لحالة رصد المعلمين، نسب حضور الحلقات، واكتمال التحضير والإنجاز اليومي
            </p>
          </div>

          <div className="flex items-center gap-2.5 self-start sm:self-auto flex-wrap">
            <div className="inline-flex items-center gap-2 bg-slate-50 border border-slate-200/80 px-3.5 py-2 rounded-2xl text-xs font-black text-slate-700 shadow-2xs">
              <Calendar size={15} className="text-indigo-600" />
              <span>{effectiveTargetDate}</span>
              <span className="text-slate-300">•</span>
              <span className="text-indigo-700">الأسبوع {selectedWeek}</span>
            </div>

            {isTodaySelected ? (
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-black bg-emerald-50 text-emerald-700 border border-emerald-200/80 shadow-2xs">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                اليوم الحالي
              </span>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setSelectedDayIndex(currentDayOfWeekIndex);
                  setCustomDate(todayIso);
                }}
                className="px-3 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-black rounded-xl border border-indigo-200 transition-all cursor-pointer shadow-2xs active:scale-95"
              >
                الرجوع لليوم الحالي
              </button>
            )}
          </div>
        </div>

        {/* TOP LEVEL: Week Selector Buttons */}
        <div className="space-y-2">
          <label className="text-xs font-black text-slate-700 flex items-center gap-1.5">
            <Clock size={15} className="text-indigo-600" />
            <span>تحديد الأسبوع الدراسي (وفق التقويم الأكاديمي للدورة):</span>
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {(selectedCycleWeeks && selectedCycleWeeks.length > 0
              ? selectedCycleWeeks.map((w) => w.weekNumber)
              : [1, 2, 3, 4]
            ).map((wk) => {
              const isSelected = selectedWeek === wk;
              return (
                <button
                  key={wk}
                  type="button"
                  onClick={() => setSelectedWeek(wk)}
                  className={`py-3 px-4 rounded-2xl text-xs sm:text-sm font-black transition-all cursor-pointer border flex items-center justify-center gap-2 ${
                    isSelected
                      ? "bg-indigo-600 text-white border-indigo-600 shadow-md shadow-indigo-200 scale-[1.01]"
                      : "bg-slate-50/80 hover:bg-slate-100 text-slate-700 border-slate-200/80 hover:border-slate-300"
                  }`}
                >
                  <Award size={16} className={isSelected ? "text-indigo-200" : "text-slate-400"} />
                  <span>الأسبوع {wk}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* DAY SELECTOR PILLS */}
        <div className="space-y-2 pt-1">
          <label className="text-xs font-black text-slate-700 flex items-center gap-1.5">
            <Calendar size={15} className="text-indigo-600" />
            <span>تحديد يوم الجلسة:</span>
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
            {WEEK_DAYS.map((day) => {
              const isSelected = selectedDayIndex === day.dayIndex;
              const isActualToday = currentDayOfWeekIndex === day.dayIndex;
              return (
                <button
                  key={day.dayIndex}
                  type="button"
                  onClick={() => setSelectedDayIndex(day.dayIndex)}
                  className={`py-2.5 px-3 rounded-2xl text-xs font-black transition-all cursor-pointer border flex flex-col items-center justify-center gap-1 ${
                    isSelected
                      ? "bg-slate-900 text-white border-slate-900 shadow-md shadow-slate-900/10 scale-[1.01]"
                      : "bg-white hover:bg-slate-50 text-slate-700 border-slate-200/90"
                  }`}
                >
                  <span className="text-xs sm:text-sm font-black">{day.name}</span>
                  {isActualToday && (
                    <span className={`text-[9px] px-1.5 py-0.2 rounded-full font-bold ${
                      isSelected ? "bg-white/20 text-white" : "bg-emerald-100 text-emerald-800"
                    }`}>
                      اليوم
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* SECOND ROW: Stat Category Type + Circle Filter */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-slate-100">
          
          {/* Stat Category Type Toggle */}
          <div>
            <label className="block text-xs font-black text-slate-700 mb-1.5">
              نوع الإحصاء:
            </label>
            <div className="grid grid-cols-2 gap-2 bg-slate-100/80 p-1.5 rounded-2xl border border-slate-200/80">
              <button
                type="button"
                onClick={() => setStatType("approval")}
                className={`py-2.5 px-3 rounded-xl text-xs font-black transition-all cursor-pointer flex items-center justify-center gap-2 ${
                  statType === "approval"
                    ? "bg-white text-indigo-900 shadow-sm border border-slate-200/60"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <CheckCircle2 size={15} className={statType === "approval" ? "text-indigo-600" : "text-slate-400"} />
                <span>الاعتماد والرصد اليومي</span>
              </button>

              <button
                type="button"
                onClick={() => setStatType("attendance")}
                className={`py-2.5 px-3 rounded-xl text-xs font-black transition-all cursor-pointer flex items-center justify-center gap-2 ${
                  statType === "attendance"
                    ? "bg-white text-indigo-900 shadow-sm border border-slate-200/60"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <UserCheck size={15} className={statType === "attendance" ? "text-indigo-600" : "text-slate-400"} />
                <span>التحقق من الحضور والتحضير</span>
              </button>
            </div>
          </div>

          {/* Circle Selector */}
          <div>
            <label className="block text-xs font-black text-slate-700 mb-1.5">
              تحديد الحلقة (تصفية حسب الحلقات):
            </label>
            <div className="relative">
              <select
                value={selectedCircleId}
                onChange={(e) => setSelectedCircleId(e.target.value)}
                className="w-full bg-slate-50/90 hover:bg-slate-100/90 border border-slate-200/90 rounded-2xl px-4 py-3 text-xs sm:text-sm font-black text-slate-800 outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 transition-all cursor-pointer shadow-2xs appearance-none"
              >
                <option value="all">جميع الحلقات ({circles.length} حلقة)</option>
                {circles.map((c) => {
                  const teacher = teachers.find((t) => t.id === c.teacherId);
                  const circleGen = getCircleGeneralSettings(c.id);
                  const modeText = circleGen?.trackingMode === "classic" ? "كلاسيكي" : "ذكي";
                  return (
                    <option key={c.id} value={c.id}>
                      {c.name} {teacher ? `(المعلم: ${teacher.fullName})` : ""} [{modeText}]
                    </option>
                  );
                })}
              </select>
              <div className="absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none text-slate-400">
                <ChevronDown size={18} />
              </div>
            </div>
          </div>

        </div>

      </div>

      {/* 📊 MAIN METRIC SUMMARY CARDS (4 Detailed Cards) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        
        {statType === "approval" ? (
          <>
            {/* 1. Recorded & Approved Students */}
            <div className="bg-emerald-50/70 border border-emerald-200/90 rounded-3xl p-5 shadow-xs flex flex-col justify-between">
              <div className="flex items-center justify-between">
                <span className="text-xs font-black text-emerald-800">
                  معتمد ومُرصود اليوم:
                </span>
                <div className="w-10 h-10 rounded-2xl bg-white border border-emerald-200 text-emerald-600 flex items-center justify-center shadow-xs">
                  <CheckCircle2 size={20} />
                </div>
              </div>
              <div className="mt-2">
                <div className="text-3xl font-black text-emerald-950 font-mono">
                  {stats.recordedCount}
                  <span className="text-xs font-bold text-emerald-700 mr-1.5 font-sans">طالب</span>
                </div>
                <p className="text-[11px] text-emerald-700 font-bold mt-1">
                  من إجمالي {stats.totalStudents} طلاب مسجلين
                </p>
              </div>
            </div>

            {/* 2. Unrecorded / Pending Students */}
            <div className="bg-amber-50/70 border border-amber-200/90 rounded-3xl p-5 shadow-xs flex flex-col justify-between">
              <div className="flex items-center justify-between">
                <span className="text-xs font-black text-amber-800">
                  لم يتم اعتماد جلستهم:
                </span>
                <div className="w-10 h-10 rounded-2xl bg-white border border-amber-200 text-amber-600 flex items-center justify-center shadow-xs">
                  <Clock size={20} />
                </div>
              </div>
              <div className="mt-2">
                <div className="text-3xl font-black text-amber-950 font-mono">
                  {stats.unrecordedCount}
                  <span className="text-xs font-bold text-amber-700 mr-1.5 font-sans">طالب</span>
                </div>
                <p className="text-[11px] text-amber-700 font-bold mt-1">
                  بانتظار اعتماد ورصد المعلم
                </p>
              </div>
            </div>

            {/* 3. Teacher Recording Rate (اكتمال رصد المعلم) */}
            <div className="bg-indigo-50/70 border border-indigo-200/90 rounded-3xl p-5 shadow-xs flex flex-col justify-between">
              <div className="flex items-center justify-between">
                <span className="text-xs font-black text-indigo-800">
                  نسبة رصد المعلم للجلسة:
                </span>
                <div className="w-10 h-10 rounded-2xl bg-white border border-indigo-200 text-indigo-600 flex items-center justify-center shadow-xs">
                  <Target size={20} />
                </div>
              </div>
              <div className="mt-2">
                <div className="text-3xl font-black text-indigo-950 font-mono">
                  {stats.teacherRecordingRate}%
                </div>
                <p className="text-[11px] text-indigo-700 font-bold mt-1">
                  {stats.recordedCount} من {stats.totalStudents} تم اعتمادهم
                </p>
              </div>
              <div className="w-full bg-indigo-200/70 rounded-full h-2 mt-2.5 overflow-hidden">
                <div
                  className="bg-indigo-600 h-full rounded-full transition-all duration-500"
                  style={{ width: `${stats.teacherRecordingRate}%` }}
                />
              </div>
            </div>

            {/* 4. Students Curriculum Achievement Rate (نسبة إنجاز الطلاب للمقرر) */}
            <div className="bg-purple-50/70 border border-purple-200/90 rounded-3xl p-5 shadow-xs flex flex-col justify-between">
              <div className="flex items-center justify-between">
                <span className="text-xs font-black text-purple-800">
                  نسبة إنجاز الطلبة لمقررهم:
                </span>
                <div className="w-10 h-10 rounded-2xl bg-white border border-purple-200 text-purple-600 flex items-center justify-center shadow-xs">
                  <Award size={20} />
                </div>
              </div>
              <div className="mt-2">
                <div className="text-3xl font-black text-purple-950 font-mono">
                  {stats.studentsCurriculumRate}%
                </div>
                <p className="text-[11px] text-purple-700 font-bold mt-1">
                  متوسط الأداء الفعلي للطلاب المرصودين
                </p>
              </div>
              <div className="w-full bg-purple-200/70 rounded-full h-2 mt-2.5 overflow-hidden">
                <div
                  className="bg-purple-600 h-full rounded-full transition-all duration-500"
                  style={{ width: `${stats.studentsCurriculumRate}%` }}
                />
              </div>
            </div>
          </>
        ) : (
          <>
            {/* 1. Present Students */}
            <div className="bg-emerald-50/70 border border-emerald-200/90 rounded-3xl p-5 shadow-xs flex flex-col justify-between">
              <div className="flex items-center justify-between">
                <span className="text-xs font-black text-emerald-800">
                  عدد الطلاب الحاضرين اليوم:
                </span>
                <div className="w-10 h-10 rounded-2xl bg-white border border-emerald-200 text-emerald-600 flex items-center justify-center shadow-xs">
                  <UserCheck size={20} />
                </div>
              </div>
              <div className="mt-2">
                <div className="text-3xl font-black text-emerald-950 font-mono">
                  {stats.presentCount}
                  <span className="text-xs font-bold text-emerald-700 mr-1.5 font-sans">طالب</span>
                </div>
                <p className="text-[11px] text-emerald-700 font-bold mt-1">
                  حاضر: {stats.purePresentCount} | متأخر: {stats.lateCount}
                </p>
              </div>
            </div>

            {/* 2. Absent / Excused */}
            <div className="bg-rose-50/70 border border-rose-200/90 rounded-3xl p-5 shadow-xs flex flex-col justify-between">
              <div className="flex items-center justify-between">
                <span className="text-xs font-black text-rose-800">
                  الغياب والاعتذار:
                </span>
                <div className="w-10 h-10 rounded-2xl bg-white border border-rose-200 text-rose-600 flex items-center justify-center shadow-xs">
                  <UserX size={20} />
                </div>
              </div>
              <div className="mt-2">
                <div className="text-3xl font-black text-rose-950 font-mono">
                  {stats.absentCount + stats.excusedCount}
                  <span className="text-xs font-bold text-rose-700 mr-1.5 font-sans">طالب</span>
                </div>
                <p className="text-[11px] text-rose-700 font-bold mt-1">
                  غياب: {stats.absentCount} | عذر: {stats.excusedCount}
                </p>
              </div>
            </div>

            {/* 3. Teacher Attendance Completion Rate (هل حضر المعلم طلابه جميعاً؟) */}
            <div className="bg-amber-50/70 border border-amber-200/90 rounded-3xl p-5 shadow-xs flex flex-col justify-between">
              <div className="flex items-center justify-between">
                <span className="text-xs font-black text-amber-800">
                  نسبة تحضير المعلم للحلقة:
                </span>
                <div className="w-10 h-10 rounded-2xl bg-white border border-amber-200 text-amber-600 flex items-center justify-center shadow-xs">
                  <CheckCircle size={20} />
                </div>
              </div>
              <div className="mt-2">
                <div className="text-3xl font-black text-amber-950 font-mono">
                  {stats.teacherAttendanceCompletionRate}%
                </div>
                <p className="text-[11px] text-amber-700 font-bold mt-1">
                  {stats.unmarkedAttendanceCount === 0 ? "اكتمل التحضير (لم يُترك أي طالب)" : `متبقي ${stats.unmarkedAttendanceCount} طلاب بدون تحضير`}
                </p>
              </div>
              <div className="w-full bg-amber-200/70 rounded-full h-2 mt-2.5 overflow-hidden">
                <div
                  className="bg-amber-600 h-full rounded-full transition-all duration-500"
                  style={{ width: `${stats.teacherAttendanceCompletionRate}%` }}
                />
              </div>
            </div>

            {/* 4. Student Attendance Rate (نسبة حضور الطلاب الفعلية) */}
            <div className="bg-blue-50/70 border border-blue-200/90 rounded-3xl p-5 shadow-xs flex flex-col justify-between">
              <div className="flex items-center justify-between">
                <span className="text-xs font-black text-blue-800">
                  نسبة حضور الحلقة الفعلية:
                </span>
                <div className="w-10 h-10 rounded-2xl bg-white border border-blue-200 text-blue-600 flex items-center justify-center shadow-xs">
                  <Users size={20} />
                </div>
              </div>
              <div className="mt-2">
                <div className="text-3xl font-black text-blue-950 font-mono">
                  {stats.studentAttendanceRate}%
                </div>
                <p className="text-[11px] text-blue-700 font-bold mt-1">
                  {stats.presentCount} حاضرين من أصل {stats.totalStudents}
                </p>
              </div>
              <div className="w-full bg-blue-200/70 rounded-full h-2 mt-2.5 overflow-hidden">
                <div
                  className="bg-blue-600 h-full rounded-full transition-all duration-500"
                  style={{ width: `${stats.studentAttendanceRate}%` }}
                />
              </div>
            </div>
          </>
        )}

      </div>

      {/* 🏢 CIRCLES PROGRESS BREAKDOWN (When viewing all circles) */}
      {selectedCircleId === "all" && circlesBreakdown.length > 0 && (
        <div className="bg-white rounded-3xl border border-slate-200/90 p-5 sm:p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <h4 className="text-sm sm:text-base font-black text-slate-800 flex items-center gap-2">
              <Layers size={18} className="text-indigo-600" />
              <span>معدل إنجاز الرصد والتحضير حسب الحلقات</span>
            </h4>
            <span className="text-xs font-bold text-slate-400">
              {circlesBreakdown.length} حلقات مسجلة
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {circlesBreakdown.map((item) => {
              return (
                <div
                  key={item.circle.id}
                  onClick={() => setSelectedCircleId(item.circle.id)}
                  className="p-4 rounded-2xl border border-slate-200/80 hover:border-indigo-300 hover:bg-indigo-50/30 transition-all cursor-pointer shadow-2xs space-y-3 group"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-1.5">
                        <h5 className="font-extrabold text-sm text-slate-900 group-hover:text-indigo-600 transition-colors">
                          {item.circle.name}
                        </h5>
                        <span className="text-[10px] font-black px-1.5 py-0.5 rounded-md bg-slate-100 text-slate-600 border border-slate-200">
                          {item.trackingModeLabel}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500 font-bold mt-0.5">
                        المعلم: {item.teacher ? item.teacher.fullName : "غير محدد"}
                      </p>
                    </div>

                    <div className="text-left">
                      <span className="text-xs font-black font-mono px-2 py-1 bg-slate-100 text-slate-800 rounded-xl group-hover:bg-indigo-600 group-hover:text-white transition-colors">
                        {statType === "approval" ? `${item.teacherRecordingRate}%` : `${item.studentAttendanceRate}%`}
                      </span>
                      <p className="text-[10px] text-slate-400 font-medium mt-0.5">
                        {statType === "approval" ? "رصد المعلم" : "حضور الحلقة"}
                      </p>
                    </div>
                  </div>

                  {/* Dual Percentages Row */}
                  <div className="grid grid-cols-2 gap-2 bg-slate-50/80 p-2 rounded-xl border border-slate-100 text-[11px] font-bold">
                    {statType === "approval" ? (
                      <>
                        <div>
                          <span className="text-slate-400 block text-[10px]">رصد المعلم للجلسة</span>
                          <span className="text-indigo-950 font-black font-mono">{item.teacherRecordingRate}%</span>
                        </div>
                        <div>
                          <span className="text-slate-400 block text-[10px]">إنجاز الطلاب للمقرر</span>
                          <span className="text-purple-700 font-black font-mono">{item.studentsCurriculumRate}%</span>
                        </div>
                      </>
                    ) : (
                      <>
                        <div>
                          <span className="text-slate-400 block text-[10px]">تحضير المعلم (اكتمال)</span>
                          <span className="text-amber-800 font-black font-mono">{item.teacherAttendanceCompletionRate}%</span>
                        </div>
                        <div>
                          <span className="text-slate-400 block text-[10px]">حضور الطلاب الفعلي</span>
                          <span className="text-emerald-700 font-black font-mono">{item.studentAttendanceRate}%</span>
                        </div>
                      </>
                    )}
                  </div>

                  {/* Summary Counters */}
                  <div className="flex items-center justify-between text-[11px] font-bold text-slate-500 pt-1 border-t border-slate-100">
                    <span>
                      {statType === "approval" ? `معتمد: ${item.recorded}` : `حاضر: ${item.present}`}
                    </span>
                    <span>
                      {statType === "approval" ? `باقي: ${item.unrecorded}` : `غائب: ${item.absent}`}
                    </span>
                    <span className="text-slate-400">إجمالي {item.total}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 📋 DETAILED STUDENTS LIST & STATUS */}
      <div className="bg-white rounded-3xl border border-slate-200/90 p-5 sm:p-7 shadow-xs space-y-5">
        
        {/* Filter & Search Bar */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
          
          {/* Status Filter Tabs */}
          <div className="flex items-center gap-1.5 bg-slate-100/90 p-1 rounded-2xl border border-slate-200/80 overflow-x-auto">
            <button
              type="button"
              onClick={() => setStatusFilter("all")}
              className={`px-3 py-1.5 rounded-xl text-xs font-black transition-all cursor-pointer shrink-0 ${
                statusFilter === "all"
                  ? "bg-white text-slate-900 shadow-xs border border-slate-200/60"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              الكل ({targetStudents.length})
            </button>

            <button
              type="button"
              onClick={() => setStatusFilter("recorded")}
              className={`px-3 py-1.5 rounded-xl text-xs font-black transition-all cursor-pointer shrink-0 flex items-center gap-1.5 ${
                statusFilter === "recorded"
                  ? "bg-emerald-600 text-white shadow-xs"
                  : "text-emerald-800 hover:bg-emerald-50"
              }`}
            >
              <Check size={14} />
              <span>{statType === "approval" ? "تم الاعتماد والرصد" : "الحاضرون"} ({statType === "approval" ? stats.recordedCount : stats.presentCount})</span>
            </button>

            <button
              type="button"
              onClick={() => setStatusFilter("unrecorded")}
              className={`px-3 py-1.5 rounded-xl text-xs font-black transition-all cursor-pointer shrink-0 flex items-center gap-1.5 ${
                statusFilter === "unrecorded"
                  ? "bg-amber-600 text-white shadow-xs"
                  : "text-amber-800 hover:bg-amber-50"
              }`}
            >
              <Clock size={14} />
              <span>{statType === "approval" ? "بانتظار الاعتماد" : "الغياب والمتبقي"} ({statType === "approval" ? stats.unrecordedCount : (stats.absentCount + stats.excusedCount + stats.unmarkedAttendanceCount)})</span>
            </button>
          </div>

          {/* Search Box */}
          <div className="relative min-w-[240px]">
            <Search size={16} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={studentSearchTerm}
              onChange={(e) => setStudentSearchTerm(e.target.value)}
              placeholder="ابحث باسم الطالب أو الحلقة..."
              className="w-full bg-slate-50 border border-slate-200/90 rounded-2xl pr-10 pl-3 py-2 text-xs font-bold text-slate-800 outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 transition-all shadow-inner"
            />
          </div>

        </div>

        {/* Students Table / Cards Grid */}
        {studentItems.length === 0 ? (
          <div className="text-center py-16 bg-slate-50/50 rounded-2xl border border-dashed border-slate-200 p-6 space-y-2">
            <Users className="mx-auto text-slate-300" size={40} />
            <h5 className="font-extrabold text-slate-700 text-sm">لا توجد نتائج مطابقة</h5>
            <p className="text-xs text-slate-400 font-bold">جرّب تغيير فلاتر البحث أو تحديد حلقة أخرى</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {studentItems.map((item) => {
              const isRecorded = item.isRecorded;
              const isPresent = item.isPresent;

              return (
                <div
                  key={item.student.id}
                  onClick={() => onStudentClick && onStudentClick(item.student)}
                  className={`p-4 rounded-2xl border transition-all cursor-pointer space-y-2.5 shadow-2xs hover:shadow-md ${
                    statType === "approval"
                      ? (isRecorded ? "bg-white border-emerald-200/80 hover:border-emerald-300" : "bg-white border-slate-200/80 hover:border-amber-300")
                      : (isPresent ? "bg-white border-emerald-200/80 hover:border-emerald-300" : "bg-white border-slate-200/80 hover:border-rose-300")
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className={`w-9 h-9 rounded-xl flex items-center justify-center font-extrabold text-sm shrink-0 shadow-2xs ${
                        statType === "approval"
                          ? (isRecorded ? "bg-emerald-100 text-emerald-800" : "bg-slate-100 text-slate-600")
                          : (isPresent ? "bg-emerald-100 text-emerald-800" : "bg-rose-100 text-rose-800")
                      }`}>
                        {item.student.fullName.charAt(0)}
                      </div>
                      <div>
                        <div className="flex items-center gap-1.5">
                          <h4 className="font-extrabold text-xs sm:text-sm text-slate-900 leading-snug">
                            {item.student.fullName}
                          </h4>
                          <span className="text-[10px] font-black px-1.5 py-0.5 rounded-md bg-slate-100 text-slate-500 border border-slate-200/70">
                            {item.trackingModeLabel}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-400 font-bold mt-0.5">
                          {item.circleName}
                        </p>
                      </div>
                    </div>

                    {/* Badge & Achievement Rate */}
                    <div className="flex flex-col items-end gap-1">
                      {statType === "approval" ? (
                        <>
                          <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-xl text-[11px] font-black border shadow-2xs ${
                            isRecorded
                              ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                              : "bg-amber-50 text-amber-800 border-amber-200"
                          }`}>
                            {isRecorded ? <CheckCircle2 size={13} /> : <Clock size={13} />}
                            <span>{isRecorded ? "تم الاعتماد" : "بانتظار الرصد"}</span>
                          </span>
                          {isRecorded && (
                            <span className="text-[10px] font-black font-mono text-purple-700 bg-purple-50 px-1.5 py-0.5 rounded-md border border-purple-100">
                              إنجاز المقرر: {item.achievementPct}%
                            </span>
                          )}
                        </>
                      ) : (
                        <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-xl text-[11px] font-black border shadow-2xs ${item.attendanceBadgeColor}`}>
                          {isPresent ? <CheckCircle2 size={13} /> : <AlertCircle size={13} />}
                          <span>{item.attendanceLabel}</span>
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Detail Text */}
                  <div className="pt-2 border-t border-slate-100 text-xs font-bold text-slate-600 flex items-center justify-between">
                    <span className="truncate max-w-[80%] text-[11px] text-slate-600">
                      {statType === "approval" ? item.recordDetail : `حالة التحضير: ${item.attendanceLabel}`}
                    </span>
                    <span className="text-indigo-600 hover:text-indigo-800 text-[10px] font-black shrink-0 flex items-center gap-0.5">
                      <span>فتح الكشف</span>
                      <ChevronLeft size={13} />
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}

      </div>

    </div>
  );
}
