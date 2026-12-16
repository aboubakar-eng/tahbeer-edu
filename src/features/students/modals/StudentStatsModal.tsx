import React, { useState, useMemo } from "react";
import {
  XCircle, AlertCircle, Calendar, Clock, UserX, CheckCircle2, Check, BookOpen
} from "lucide-react";
import { motion } from "motion/react";
import {
  Student, AttendanceRecord, Circle, MonthArchive
} from "../../../types";
import { ACADEMIC_MONTHS, getHijriParts, getSchoolWeeksInMonth, inferStartDateFromAttendance } from "../../../core/engines/calendar";
import { evaluateStudentUnifiedPeriod } from "../../../core/engines/scoring";
import {
  Bar
} from "recharts";
import { ProgressLine } from "../../../components/CommonUI";

export function StudentStatsModal({
  students,
  student,
  circles,
  attendanceRecords = [],
  archives = [],
  period = "month",
  initialTab = "recitation",
  onClose,
  activeTrackingYear,
  activeTrackingMonth,
  activeUserRole,
}: {
  students?: Student[];
  student: Student;
  circles: Circle[];
  attendanceRecords: AttendanceRecord[];
  archives: MonthArchive[];
  period?: "week" | "month" | "year";
  initialTab?: "recitation" | "attendance";
  onClose: () => void;
  activeTrackingYear?: number;
  activeTrackingMonth?: number;
  activeUserRole?: string;
}) {
  const [activeTab, setActiveTab] = useState<"recitation" | "attendance">(initialTab);
  const [scopeMode, setScopeMode] = useState<"month" | "week">("month");

  const [selectedYear, setSelectedYear] = useState(
    activeTrackingYear ?? getHijriParts(new Date()).year,
  );
  const [selectedMonth, setSelectedMonth] = useState(
    activeTrackingMonth ?? getHijriParts(new Date()).month,
  );
  const [selectedWeekNum, setSelectedWeekNum] = useState<number>(1);

  const years = Array.from({ length: 13 }, (_, i) => 1443 + i);
  const months = ACADEMIC_MONTHS;

  const isSelectedActiveMonth = useMemo(() => {
    const nowHijri = getHijriParts(new Date());
    const liveYear = activeTrackingYear ?? nowHijri.year;
    const liveMonth = activeTrackingMonth ?? nowHijri.month;
    return Number(selectedYear) === Number(liveYear) && Number(selectedMonth) === Number(liveMonth);
  }, [selectedYear, selectedMonth, activeTrackingYear, activeTrackingMonth]);

  const activeArchive = useMemo(() => {
    if (isSelectedActiveMonth) return undefined;
    return archives.find((a) => {
      const hijri = {
        year: a.trackingYear ?? getHijriParts(a.timestamp).year,
        month: a.trackingMonth ?? getHijriParts(a.timestamp).month,
      };
      return Number(hijri.year) === Number(selectedYear) && Number(hijri.month) === Number(selectedMonth);
    });
  }, [archives, selectedYear, selectedMonth, isSelectedActiveMonth]);

  const archiveStartDate = useMemo(() => {
    if (!activeArchive) return undefined;
    return activeArchive.startDate || inferStartDateFromAttendance(activeArchive.attendanceSnapshot || []);
  }, [activeArchive]);

  const targetStudent = useMemo(() => {
    if (activeArchive) {
      return activeArchive.studentsSnapshot?.find((s) => s.id === student.id) || student;
    }
    return student;
  }, [activeArchive, student]);

  const targetAttendance = useMemo(() => {
    if (activeArchive && Array.isArray(activeArchive.attendanceSnapshot)) {
      return activeArchive.attendanceSnapshot;
    }
    return isSelectedActiveMonth ? attendanceRecords : [];
  }, [activeArchive, isSelectedActiveMonth, attendanceRecords]);

  const weeks = useMemo(
    () => getSchoolWeeksInMonth(selectedYear, selectedMonth, archiveStartDate),
    [selectedYear, selectedMonth, archiveStartDate]
  );

  const currentMonthData = targetStudent.trackingData || {};

  // Helper to format local date YYYY-MM-DD
  const formatDateString = (d: Date): string => {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  };

  // ----------------------------------------------------
  // ATTENDANCE STATS CALCULATION
  // ----------------------------------------------------
  const selectedWeekObj = weeks.find((w) => w.weekNum === selectedWeekNum) || weeks[0];

  const filteredAttendance = useMemo(() => {
    return targetAttendance.filter((att) => {
      if (att.studentId !== student.id) return false;
      const attDate = new Date(`${att.date}T00:00:00`);
      if (scopeMode === "week" && selectedWeekObj) {
        const wStart = new Date(
          selectedWeekObj.start.getFullYear(),
          selectedWeekObj.start.getMonth(),
          selectedWeekObj.start.getDate()
        );
        const wEnd = new Date(
          selectedWeekObj.end.getFullYear(),
          selectedWeekObj.end.getMonth(),
          selectedWeekObj.end.getDate(),
          23,
          59,
          59,
          999
        );
        return attDate >= wStart && attDate <= wEnd;
      } else {
        if (activeArchive) {
          // Every record in archive.attendanceSnapshot belongs to this archived month
          return true;
        }
        if (
          att.trackingYear !== undefined &&
          att.trackingMonth !== undefined &&
          Number(att.trackingYear) === Number(selectedYear) &&
          Number(att.trackingMonth) === Number(selectedMonth)
        ) {
          return true;
        }
        if (weeks.length > 0) {
          const mStart = new Date(
            weeks[0].start.getFullYear(),
            weeks[0].start.getMonth(),
            weeks[0].start.getDate()
          );
          const mEnd = new Date(
            weeks[weeks.length - 1].end.getFullYear(),
            weeks[weeks.length - 1].end.getMonth(),
            weeks[weeks.length - 1].end.getDate(),
            23,
            59,
            59,
            999
          );
          return attDate >= mStart && attDate <= mEnd;
        }
        return true;
      }
    });
  }, [targetAttendance, student.id, scopeMode, selectedWeekObj, weeks, activeArchive, selectedYear, selectedMonth]);

  const attCounts = useMemo(() => {
    let present = 0, late = 0, absent = 0, excused = 0;
    filteredAttendance.forEach((att) => {
      if (att.status === "present") present++;
      else if (att.status === "late") late++;
      else if (att.status === "absent") absent++;
      else if (att.status === "excused") excused++;
    });
    const total = present + late + absent + excused;
    const presentPct = total > 0 ? Math.round((present / total) * 100) : 0;
    const latePct = total > 0 ? Math.round((late / total) * 100) : 0;
    const absentPct = total > 0 ? Math.round((absent / total) * 100) : 0;
    const excusedPct = total > 0 ? Math.round((excused / total) * 100) : 0;

    return { total, present, late, absent, excused, presentPct, latePct, absentPct, excusedPct };
  }, [filteredAttendance]);

  // ----------------------------------------------------
  // DAILY BREAKDOWN FOR SELECTED WEEK (Sunday..Thursday)
  // ----------------------------------------------------
  const weekDaysData = useMemo(() => {
    if (!selectedWeekObj) return [];
    const dayNames = ["الأحد", "الإثنين", "الثلاثاء", "الأربعاء", "الخميس"];

    return dayNames.map((name, dayIndex) => {
      const d = new Date(selectedWeekObj.start);
      d.setDate(d.getDate() + dayIndex);
      const isoDate = formatDateString(d);

      // Check dailyProgressRecords
      const dailyRecord = targetStudent.dailyProgressRecords?.find((r) => r.date === isoDate);

      // Check legacy trackingData
      const memAmount = Number(currentMonthData[`${selectedWeekNum}-${dayIndex}-memorization-amount`]) || 0;
      const cumAmount = Number(currentMonthData[`${selectedWeekNum}-${dayIndex}-cumulative-amount`]) || 0;
      const revAmount = Number(currentMonthData[`${selectedWeekNum}-${dayIndex}-review-amount`]) || 0;
      const mistakes = Number(currentMonthData[`${selectedWeekNum}-${dayIndex}-memorization-mistakes`]) || 0;
      const legacyStatus = currentMonthData[`${selectedWeekNum}-${dayIndex}-status`];

      // Check attendance record
      const attRecord = targetAttendance.find((a) => a.studentId === student.id && a.date === isoDate);

      const memPages = dailyRecord?.memorizationPages ?? memAmount;
      const cumPages = dailyRecord?.cumulativePages ?? cumAmount;
      const revPages = dailyRecord?.reviewPages ?? revAmount;
      const totalPages = dailyRecord?.totalPages ?? (memPages + cumPages + revPages);
      const totalMistakes = dailyRecord?.mistakesCount ?? mistakes;

      let statusBadge = { label: "غير مرصود", color: "bg-slate-100 text-slate-600 border-slate-200" };
      if (totalPages > 0) {
        statusBadge = { label: "تم الاعتماد والتسميع", color: "bg-emerald-50 text-emerald-800 border-emerald-200" };
      } else if (dailyRecord || legacyStatus === "unrecited") {
        statusBadge = { label: "لم يُسمّع اليوم", color: "bg-amber-50 text-amber-800 border-amber-200" };
      } else if (attRecord?.status === "absent") {
        statusBadge = { label: "غائب (معتمد)", color: "bg-rose-50 text-rose-800 border-rose-200" };
      } else if (attRecord?.status === "excused") {
        statusBadge = { label: "غائب بعذر (معتمد)", color: "bg-orange-50 text-orange-800 border-orange-200" };
      }

      return {
        dayIndex,
        dayName: name,
        isoDate,
        dateFormatted: `${d.getDate()}/${d.getMonth() + 1}/${d.getFullYear()}`,
        dailyRecord,
        memPages,
        cumPages,
        revPages,
        totalPages,
        totalMistakes,
        statusBadge,
        attRecord,
        memDetailsText: dailyRecord?.memorizationDetails?.displayText || (memPages > 0 ? `${memPages} وجه` : 'لم يُسمّع'),
        cumDetailsText: dailyRecord?.cumulativeDetails?.displayText || (cumPages > 0 ? `${cumPages} وجه` : 'لم يُسمّع'),
        revDetailsText: dailyRecord?.reviewDetails?.displayText || (revPages > 0 ? `${revPages} وجه` : 'لم يُسمّع'),
      };
    });
  }, [selectedWeekObj, selectedWeekNum, targetStudent, student.id, currentMonthData, targetAttendance]);

  return (
    <div className="fixed inset-0 z-[120] flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-sm">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-4xl bg-white rounded-[2rem] sm:rounded-[2.5rem] shadow-2xl flex flex-col max-h-[92vh] overflow-hidden"
      >
        {/* Header */}
        <div className="p-5 sm:p-7 border-b border-slate-100 flex flex-wrap items-center justify-between gap-4 shrink-0 bg-slate-50/50">
          <div className="flex items-center gap-3.5">
            <div className="h-12 w-12 sm:h-14 sm:w-14 rounded-2xl bg-indigo-600 flex items-center justify-center text-white text-lg sm:text-xl font-black shadow-lg shadow-indigo-100">
              {(student?.fullName || 'ط').charAt(0)}
            </div>
            <div>
              <h3 className="text-lg sm:text-2xl font-black text-slate-800">
                {student.fullName}
              </h3>
              <p className="text-slate-400 text-xs sm:text-sm font-bold">
                {circles.find((c) => c.id === student.circleId)?.name || "بدون حلقة"}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Tab Switcher: Recitation vs Attendance */}
            <div className="flex items-center p-1 bg-slate-200/70 rounded-2xl border border-slate-300/60 shadow-inner">
              <button
                type="button"
                onClick={() => setActiveTab("recitation")}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-black transition-all cursor-pointer flex items-center gap-1.5 ${
                  activeTab === "recitation"
                    ? "bg-white text-indigo-700 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <BookOpen size={14} />
                <span>الإنجاز والاعتماد</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("attendance")}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-black transition-all cursor-pointer flex items-center gap-1.5 ${
                  activeTab === "attendance"
                    ? "bg-white text-emerald-700 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <Calendar size={14} />
                <span>التحضير والحضور</span>
              </button>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="p-2.5 bg-slate-100 hover:bg-slate-200 text-slate-500 hover:text-slate-800 rounded-2xl transition-all cursor-pointer"
            >
              <XCircle size={22} />
            </button>
          </div>
        </div>

        {/* Controls Bar: Scope (شهري / أسبوعي) + Filters */}
        <div className="p-4 sm:p-6 border-b border-slate-100 bg-white shrink-0 flex flex-wrap items-center justify-between gap-3">
          {/* Scope Toggle: [شهري] [أسبوعي] */}
          <div className="flex items-center p-1 bg-slate-100 rounded-xl border border-slate-200 shrink-0">
            <button
              type="button"
              onClick={() => setScopeMode("month")}
              className={`px-3 py-1 rounded-lg text-xs font-black transition-all cursor-pointer ${
                scopeMode === "month"
                  ? "bg-indigo-600 text-white shadow-2xs"
                  : "text-slate-600 hover:bg-slate-200/60"
              }`}
            >
              شهري (الأسرع)
            </button>
            <button
              type="button"
              onClick={() => setScopeMode("week")}
              className={`px-3 py-1 rounded-lg text-xs font-black transition-all cursor-pointer ${
                scopeMode === "week"
                  ? "bg-indigo-600 text-white shadow-2xs"
                  : "text-slate-600 hover:bg-slate-200/60"
              }`}
            >
              أسبوعي (تفاصيل يومية)
            </button>
          </div>

          {/* Select Dropdowns */}
          <div className="flex flex-wrap items-center gap-2.5">
            {/* Year Select */}
            <div className="flex items-center gap-1.5">
              <label className="text-xs font-extrabold text-slate-500">السنة:</label>
              <select
                value={selectedYear}
                onChange={(e) => setSelectedYear(Number(e.target.value))}
                className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-xs font-bold text-slate-800 outline-none focus:ring-2 focus:ring-indigo-500/20"
              >
                {years.map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>
            </div>

            {/* Month Select */}
            <div className="flex items-center gap-1.5">
              <label className="text-xs font-extrabold text-slate-500">الشهر:</label>
              <select
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(Number(e.target.value))}
                className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-xs font-bold text-slate-800 outline-none focus:ring-2 focus:ring-indigo-500/20"
              >
                {months.map((m, i) => (
                  <option key={i} value={i}>
                    {m}
                  </option>
                ))}
              </select>
            </div>

            {/* Week Select (if Week mode selected) */}
            {scopeMode === "week" && (
              <div className="flex items-center gap-1.5">
                <label className="text-xs font-extrabold text-slate-500">الأسبوع:</label>
                <select
                  value={selectedWeekNum}
                  onChange={(e) => setSelectedWeekNum(Number(e.target.value))}
                  className="bg-indigo-50 border border-indigo-200 text-indigo-900 rounded-xl px-3 py-1.5 text-xs font-black outline-none focus:ring-2 focus:ring-indigo-500/20"
                >
                  <option value={1}>الأسبوع الأول (1)</option>
                  <option value={2}>الأسبوع الثاني (2)</option>
                  <option value={3}>الأسبوع الثالث (3)</option>
                  <option value={4}>الأسبوع الرابع (4)</option>
                </select>
              </div>
            )}
          </div>
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6">
          {activeTab === "recitation" ? (
            /* TAB 1: RECITATION / ACHIEVEMENT & APPROVAL */
            scopeMode === "month" ? (
              /* MONTHLY VIEW: 4 WEEKS PROGRESS LINES */
              <div className="space-y-4">
                {weeks.map((weekObj) => {
                  const week = weekObj.weekNum;
                  const wScore = evaluateStudentUnifiedPeriod(
                    {
                      attendanceRecords: targetAttendance,
                      archives,
                      activeTrackingYear,
                      activeTrackingMonth,
                    },
                    targetStudent,
                    {
                      period: "week",
                      year: selectedYear,
                      month: selectedMonth,
                      week,
                      archiveStartDate,
                      archive: activeArchive,
                    }
                  );
                  const memTotal = Number(currentMonthData[`${week}-memorization-total`]) || wScore.totalMemTarget || 0;
                  const cumTotal = Number(currentMonthData[`${week}-cumulative-total`]) || wScore.totalCumTarget || 0;
                  const revTotal = Number(currentMonthData[`${week}-review-total`]) || wScore.totalRevTarget || 0;

                  let memAmount = 0;
                  let cumAmount = 0;
                  let revAmount = 0;

                  for (let i = 0; i < 5; i++) {
                    memAmount += Number(currentMonthData[`${week}-${i}-memorization-amount`]) || 0;
                    cumAmount += Number(currentMonthData[`${week}-${i}-cumulative-amount`]) || 0;
                    revAmount += Number(currentMonthData[`${week}-${i}-review-amount`]) || 0;
                  }
                  if (memAmount === 0 && cumAmount === 0 && revAmount === 0) {
                    memAmount = wScore.totalMemAmount;
                    cumAmount = wScore.totalCumAmount;
                    revAmount = wScore.totalRevAmount;
                  }

                  let weekMistakes = 0;
                  for (let i = 0; i < 5; i++) {
                    weekMistakes += Number(currentMonthData[`${week}-${i}-memorization-mistakes`] || 0);
                    weekMistakes += Number(currentMonthData[`${week}-${i}-cumulative-mistakes`] || 0);
                    weekMistakes += Number(currentMonthData[`${week}-${i}-review-mistakes`] || 0);
                  }
                  if (weekMistakes === 0) {
                    weekMistakes = wScore.totalMistakes;
                  }

                  return (
                    <div
                      key={week}
                      className="bg-slate-50/70 rounded-3xl p-5 border border-slate-200/80 space-y-4 shadow-2xs hover:shadow-xs transition-all"
                    >
                      <div className="flex items-center justify-between border-b border-slate-200/60 pb-3">
                        <h4 className="font-black text-slate-800 text-sm sm:text-base flex items-center gap-2">
                          <Calendar size={18} className="text-indigo-600" />
                          الأسبوع {week} - الإنجاز الفعلي مقابل المتوقع
                        </h4>
                        <div className="flex items-center gap-1.5 px-3 py-1 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl text-xs font-black">
                          <AlertCircle size={13} />
                          <span>{weekMistakes} خطأ المجموع</span>
                        </div>
                      </div>
                      <div className="space-y-4">
                        <ProgressLine
                          label="الحفظ الجديد"
                          actual={memAmount}
                          target={memTotal}
                          unit="وجه"
                          color="bg-indigo-600"
                        />
                        <ProgressLine
                          label="المراجعة القريبة"
                          actual={cumAmount}
                          target={cumTotal}
                          unit="وجه"
                          color="bg-emerald-600"
                        />
                        <ProgressLine
                          label="المراجعة البعيدة"
                          actual={revAmount}
                          target={revTotal}
                          unit="وجه"
                          color="bg-amber-600"
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              /* WEEKLY VIEW: DAILY BREAKDOWN (Sun..Thu) */
              <div className="space-y-5">
                <div className="bg-gradient-to-r from-indigo-900 via-indigo-800 to-slate-900 text-white rounded-3xl p-5 shadow-sm text-right flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h4 className="font-black text-base sm:text-lg">
                      تفاصيل الأسبوع {selectedWeekNum} - شهر {months[selectedMonth]} {selectedYear}هـ
                    </h4>
                    <p className="text-xs text-indigo-200 font-bold mt-0.5">
                      نتيجة الإنجاز والتسميع الفعلي والاعتماد لكل يوم من أيام الأسبوع
                    </p>
                  </div>
                  <div className="flex items-center gap-2 bg-white/10 px-3.5 py-1.5 rounded-xl border border-white/15 text-xs font-black">
                    <span>
                      إجمالي أخطاء الأسبوع: {weekDaysData.reduce((sum, d) => sum + d.totalMistakes, 0)} أخطاء
                    </span>
                  </div>
                </div>

                {/* 5 Days Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                  {weekDaysData.map((day) => (
                    <div
                      key={day.dayIndex}
                      className="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-2xs space-y-3 hover:border-indigo-300 transition-all text-right"
                    >
                      <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                        <div className="flex items-center gap-2">
                          <span className="w-8 h-8 rounded-xl bg-indigo-50 text-indigo-800 flex items-center justify-center font-black text-xs">
                            {day.dayName.charAt(0)}
                          </span>
                          <div>
                            <div className="font-black text-xs sm:text-sm text-slate-900">
                              يوم {day.dayName}
                            </div>
                            <div className="text-[11px] text-slate-400 font-bold">
                              {day.dateFormatted}
                            </div>
                          </div>
                        </div>

                        <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-xl text-[11px] font-black border shadow-2xs ${day.statusBadge.color}`}>
                          <span>{day.statusBadge.label}</span>
                        </span>
                      </div>

                      {/* Day Tasks Breakdown */}
                      <div className="space-y-2 text-xs font-bold text-slate-700">
                        <div className="flex items-center justify-between bg-slate-50 p-2 rounded-xl">
                          <span className="text-slate-500 font-extrabold">الحفظ الجديد:</span>
                          <span className="font-black text-slate-900">{day.memDetailsText}</span>
                        </div>
                        <div className="flex items-center justify-between bg-slate-50 p-2 rounded-xl">
                          <span className="text-slate-500 font-extrabold">التراكمي:</span>
                          <span className="font-black text-slate-900">{day.cumDetailsText}</span>
                        </div>
                        <div className="flex items-center justify-between bg-slate-50 p-2 rounded-xl">
                          <span className="text-slate-500 font-extrabold">المراجعة:</span>
                          <span className="font-black text-slate-900">{day.revDetailsText}</span>
                        </div>
                      </div>

                      <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500 font-bold">
                        <span>إجمالي التسميع: {day.totalPages} أوجه</span>
                        <span className="text-rose-600 font-black">
                          {day.totalMistakes} أخطاء
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )
          ) : (
            /* TAB 2: ATTENDANCE & GRAPHICAL CHART STATS */
            <div className="space-y-6">
              {/* 4 Summary Cards */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="bg-emerald-50/80 border border-emerald-200/80 rounded-2xl p-3.5 text-right space-y-1 shadow-2xs">
                  <div className="text-xs font-extrabold text-emerald-800 flex items-center justify-between">
                    <span>حضور</span>
                    <CheckCircle2 size={16} className="text-emerald-600" />
                  </div>
                  <div className="text-lg sm:text-xl font-black text-emerald-950">
                    {attCounts.present} <span className="text-xs font-bold text-emerald-700">يوم ({attCounts.presentPct}%)</span>
                  </div>
                </div>

                <div className="bg-amber-50/80 border border-amber-200/80 rounded-2xl p-3.5 text-right space-y-1 shadow-2xs">
                  <div className="text-xs font-extrabold text-amber-800 flex items-center justify-between">
                    <span>تأخير</span>
                    <Clock size={16} className="text-amber-600" />
                  </div>
                  <div className="text-lg sm:text-xl font-black text-amber-950">
                    {attCounts.late} <span className="text-xs font-bold text-amber-700">يوم ({attCounts.latePct}%)</span>
                  </div>
                </div>

                <div className="bg-rose-50/80 border border-rose-200/80 rounded-2xl p-3.5 text-right space-y-1 shadow-2xs">
                  <div className="text-xs font-extrabold text-rose-800 flex items-center justify-between">
                    <span>غياب</span>
                    <UserX size={16} className="text-rose-600" />
                  </div>
                  <div className="text-lg sm:text-xl font-black text-rose-950">
                    {attCounts.absent} <span className="text-xs font-bold text-rose-700">يوم ({attCounts.absentPct}%)</span>
                  </div>
                </div>

                <div className="bg-orange-50/80 border border-orange-200/80 rounded-2xl p-3.5 text-right space-y-1 shadow-2xs">
                  <div className="text-xs font-extrabold text-orange-800 flex items-center justify-between">
                    <span>بعذر</span>
                    <AlertCircle size={16} className="text-orange-600" />
                  </div>
                  <div className="text-lg sm:text-xl font-black text-orange-950">
                    {attCounts.excused} <span className="text-xs font-bold text-orange-700">يوم ({attCounts.excusedPct}%)</span>
                  </div>
                </div>
              </div>

              {/* Visual Distribution Progress Bar Chart */}
              <div className="bg-slate-50 border border-slate-200/80 rounded-2xl p-4 sm:p-5 text-right space-y-3">
                <div className="flex items-center justify-between text-xs sm:text-sm font-black text-slate-800">
                  <span>مخطط توزيع الحضور والانضباط للفترة المحددة</span>
                  <span>المجموع: {attCounts.total} تسجيلات</span>
                </div>

                <div className="h-4 bg-slate-200 rounded-full overflow-hidden flex shadow-inner">
                  {attCounts.presentPct > 0 && (
                    <div style={{ width: `${attCounts.presentPct}%` }} className="bg-emerald-500 h-full" title={`حضور: ${attCounts.presentPct}%`} />
                  )}
                  {attCounts.latePct > 0 && (
                    <div style={{ width: `${attCounts.latePct}%` }} className="bg-amber-500 h-full" title={`تأخير: ${attCounts.latePct}%`} />
                  )}
                  {attCounts.absentPct > 0 && (
                    <div style={{ width: `${attCounts.absentPct}%` }} className="bg-rose-500 h-full" title={`غياب: ${attCounts.absentPct}%`} />
                  )}
                  {attCounts.excusedPct > 0 && (
                    <div style={{ width: `${attCounts.excusedPct}%` }} className="bg-orange-500 h-full" title={`بعذر: ${attCounts.excusedPct}%`} />
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-4 text-[11px] font-bold text-slate-600 pt-1">
                  <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-emerald-500" /> حضور ({attCounts.presentPct}%)</span>
                  <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-amber-500" /> تأخير ({attCounts.latePct}%)</span>
                  <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-rose-500" /> غياب ({attCounts.absentPct}%)</span>
                  <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-orange-500" /> بعذر ({attCounts.excusedPct}%)</span>
                </div>
              </div>

              {/* Attendance Log List */}
              <div className="space-y-3">
                <h4 className="font-black text-sm text-slate-800 text-right flex items-center gap-2">
                  <Calendar size={16} className="text-emerald-600" />
                  <span>سجل الأيام المفصلة في هذه الفترة ({filteredAttendance.length} أيام)</span>
                </h4>

                {filteredAttendance.length === 0 ? (
                  <div className="text-center py-10 bg-slate-50 rounded-2xl border border-dashed border-slate-200">
                    <Calendar className="mx-auto text-slate-300" size={32} />
                    <p className="text-xs font-bold text-slate-400 mt-2">لا توجد سجلات تحضير مسجلة في هذه الفترة المحددة</p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {filteredAttendance.map((att) => {
                      let badge = { label: "حاضر", color: "bg-emerald-50 text-emerald-800 border-emerald-200" };
                      if (att.status === "late") badge = { label: "متأخر", color: "bg-amber-50 text-amber-800 border-amber-200" };
                      else if (att.status === "absent") badge = { label: "غائب", color: "bg-rose-50 text-rose-800 border-rose-200" };
                      else if (att.status === "excused") badge = { label: "غائب بعذر", color: "bg-orange-50 text-orange-800 border-orange-200" };

                      return (
                        <div
                          key={att.id}
                          className="p-3 bg-white rounded-2xl border border-slate-200/80 flex items-center justify-between text-right shadow-2xs"
                        >
                          <div>
                            <div className="text-xs font-black text-slate-900">
                              تاريخ: {att.date}
                            </div>
                            {att.note && (
                              <div className="text-[11px] text-slate-500 font-bold mt-0.5">
                                ملاحظة: {att.note}
                              </div>
                            )}
                          </div>
                          <span className={`px-2.5 py-1 rounded-xl text-xs font-black border ${badge.color}`}>
                            {badge.label}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
}
