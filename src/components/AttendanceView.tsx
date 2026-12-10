import React, { useState, useEffect, useCallback, useRef } from "react";
import {
  Users, UserPlus, PlusCircle, Search, MoreVertical, Trash2, Edit, Eye,
  CheckCircle, XCircle, LayoutDashboard, Settings, AlertCircle, Calendar,
  Clock, UserCheck, X, RefreshCw, UserX, Download, FileText, MessageSquare,
  Loader2, ChevronRight, ChevronLeft, ChevronUp, ChevronDown, Star, Save,
  Plus, BarChart, Activity, Award, Archive, Library, Edit2, Hash, Send,
  LogOut, User, ShieldCheck, Share2, Target, ArrowRightLeft, Settings2,
  Timer, Menu, Banknote, Filter, CheckCircle2, Check, UserMinus, Sparkles,
  LayoutGrid, Table, Phone, BookOpen, Layers, SlidersHorizontal
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import {
  Student, Teacher, AttendanceRecord, AttendanceStatus, Circle, MonthArchive,
  WeeklySchedule, WeeklyScheduleDay, TeacherAttendanceRecord, SidebarCategory,
  AcademicCycle, HolidayEntry, CycleWeek
} from "../types";
import { DEFAULT_CATEGORIES, VIEWS_INFO } from "../config/navigation";
import {
  ACADEMIC_MONTHS,
  getHijriParts,
  getGregorianFromHijri,
  getSchoolWeeksInMonth,
  getDayOffReason,
  resolveCycleWeekForDate,
} from "../core/engines/calendar";
import { apiFetch } from "../utils/api";
import { FormField } from "./FormField";
import { PeriodSelect } from "./PeriodSelect";
import { BaraaLogo, BrandBadge } from "./BrandComponents";
import {
  BarChart as RechartsBarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip as RechartsTooltip, Legend, ResponsiveContainer, LineChart, Line,
  PieChart, Pie, Cell
} from "recharts";

import { AttendanceButton, StatBadge } from "./CommonUI";
import { ConfirmDialog } from "../features/shared/modals";
import { ResetAttendanceModal } from "../features/attendance/modals";
import { DetailsModal } from "../features/students/modals";
import { CloseMonthModal } from "./CloseMonthModal";
import { getRecordsForDateO1 } from "../core/engines/data";

export function AttendanceView({
  students,
  records,
  attendanceDate,
  setAttendanceDate,
  markAttendance,
  bulkMarkAttendance,
  onResetClick,
  hideReset,
  circles,
  activeCycle,
  holidays,
  isReadOnly = false,
}: {
  students: Student[];
  records: any[];
  attendanceDate: string;
  setAttendanceDate: (d: string) => void;
  markAttendance: (
    date: string,
    id: string,
    status: AttendanceStatus,
    note?: string,
  ) => void;
  bulkMarkAttendance?: (
    date: string,
    ids: string[],
    status: AttendanceStatus,
    note?: string,
  ) => void;
  onResetClick: () => void;
  hideReset?: boolean;
  circles?: Circle[];
  activeCycle?: AcademicCycle | null;
  holidays?: HolidayEntry[];
  isReadOnly?: boolean;
}) {
  const dayRecords = React.useMemo(
    () => getRecordsForDateO1(records, attendanceDate),
    [records, attendanceDate]
  );

  const recordByStudentId = React.useMemo(() => {
    const map = new Map<string, any>();
    for (let i = 0; i < dayRecords.length; i++) {
      const r = dayRecords[i];
      if (r && r.studentId) map.set(r.studentId, r);
    }
    return map;
  }, [dayRecords]);

  const circleNameById = React.useMemo(() => {
    const map = new Map<string, string>();
    if (circles) {
      for (let i = 0; i < circles.length; i++) {
        map.set(circles[i].id, circles[i].name);
      }
    }
    return map;
  }, [circles]);

  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCircleId, setSelectedCircleId] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [viewMode, setViewMode] = useState<"cards" | "table">("cards");

  const activeStudents = React.useMemo(
    () => students.filter((s) => s.status === "active"),
    [students]
  );

  const filteredStudents = React.useMemo(() => {
    const q = searchQuery.toLowerCase();
    return activeStudents.filter((s) => {
      const matchesSearch = !q || s.fullName?.toLowerCase().includes(q) || false;
      if (!matchesSearch) return false;
      const matchesCircle = selectedCircleId === "all" || s.circleId === selectedCircleId;
      if (!matchesCircle) return false;

      if (statusFilter === "all") return true;
      const record = recordByStudentId.get(s.id);
      const status = record?.status;

      if (statusFilter === "unrecorded") return !status;
      return status === statusFilter;
    });
  }, [activeStudents, searchQuery, selectedCircleId, statusFilter, recordByStudentId]);

  // Date Navigation Helpers
  const handleStepDate = (days: number) => {
    const [y, m, d] = attendanceDate.split("-").map(Number);
    const dateObj = new Date(y, m - 1, d);
    dateObj.setDate(dateObj.getDate() + days);
    const newY = dateObj.getFullYear();
    const newM = String(dateObj.getMonth() + 1).padStart(2, "0");
    const newD = String(dateObj.getDate()).padStart(2, "0");
    setAttendanceDate(`${newY}-${newM}-${newD}`);
  };

  const handleSetToday = () => {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, "0");
    const d = String(now.getDate()).padStart(2, "0");
    setAttendanceDate(`${y}-${m}-${d}`);
  };

  const handleSetYesterday = () => {
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const y = yesterday.getFullYear();
    const m = String(yesterday.getMonth() + 1).padStart(2, "0");
    const d = String(yesterday.getDate()).padStart(2, "0");
    setAttendanceDate(`${y}-${m}-${d}`);
  };

  // Bulk Actions & Unrecorded Tracking
  const targetStudentsForBulk = React.useMemo(
    () =>
      selectedCircleId === "all"
        ? activeStudents
        : activeStudents.filter((s) => s.circleId === selectedCircleId),
    [activeStudents, selectedCircleId]
  );

  const {
    unrecordedStudents,
    unrecordedCount,
    presentCount,
    lateCount,
    absentCount,
    excusedCount,
  } = React.useMemo(() => {
    const unrec: Student[] = [];
    let pres = 0;
    let late = 0;
    let abs = 0;
    let exc = 0;

    for (let i = 0; i < targetStudentsForBulk.length; i++) {
      const st = targetStudentsForBulk[i];
      const rec = recordByStudentId.get(st.id);
      const stStatus = rec?.status;
      if (!stStatus) {
        unrec.push(st);
      } else if (stStatus === "present") {
        pres++;
      } else if (stStatus === "late") {
        pres++;
        late++;
      } else if (stStatus === "absent") {
        abs++;
      } else if (stStatus === "excused") {
        exc++;
      }
    }

    return {
      unrecordedStudents: unrec,
      unrecordedCount: unrec.length,
      presentCount: pres,
      lateCount: late,
      absentCount: abs,
      excusedCount: exc,
    };
  }, [targetStudentsForBulk, recordByStudentId]);

  const safeMarkAttendance = React.useCallback(
    (date: string, id: string, status: AttendanceStatus, note?: string) => {
      if (isReadOnly) return;
      markAttendance(date, id, status, note);
    },
    [isReadOnly, markAttendance]
  );

  const handleMarkAllUnrecordedAsPresent = () => {
    if (isReadOnly) return;
    const unrecordedIds = unrecordedStudents.map((s) => s.id);
    if (unrecordedIds.length === 0) return;
    if (bulkMarkAttendance) {
      bulkMarkAttendance(attendanceDate, unrecordedIds, "present");
    } else {
      unrecordedIds.forEach((id) => {
        markAttendance(attendanceDate, id, "present");
      });
    }
  };

  const activeScopeCircleId = selectedCircleId === "all" ? undefined : selectedCircleId;
  const dateCycleContext = React.useMemo(
    () =>
      activeCycle
        ? resolveCycleWeekForDate(attendanceDate, activeCycle, holidays || [], activeScopeCircleId)
        : null,
    [activeCycle, attendanceDate, holidays, activeScopeCircleId]
  );
  const dayOffInfo = React.useMemo(
    () => getDayOffReason(attendanceDate, holidays || [], activeScopeCircleId),
    [attendanceDate, holidays, activeScopeCircleId]
  );

  const currentWeekNum = React.useMemo(() => {
    if (dateCycleContext?.cycleWeekNum) {
      return dateCycleContext.cycleWeekNum;
    }
    const [yyyy, mm, dd] = attendanceDate.split("-");
    const selectedDateObj = new Date(Number(yyyy), Number(mm) - 1, Number(dd));
    const schoolWeeks = getSchoolWeeksInMonth(
      selectedDateObj.getFullYear(),
      selectedDateObj.getMonth(),
    );
    const targetTime = selectedDateObj.getTime();
    for (const week of schoolWeeks) {
      if (
        targetTime >= week.start.getTime() &&
        targetTime <= week.end.getTime()
      ) {
        return week.weekNum;
      }
    }
    return null;
  }, [attendanceDate, dateCycleContext]);

  const presetNotes = [
    "عذر صحي",
    "استئذان مسبق",
    "ظروف عائلية",
    "تأخر الحافلة",
    "سفر",
  ];

  return (
    <div className="space-y-3 sm:space-y-4">
      {/* Top Header Card: Date picker, Shortcuts & Realtime Stats */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs p-3 sm:p-4 space-y-3">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          {/* Date Picker & Navigation */}
          <div className="flex flex-wrap items-center justify-between sm:justify-start gap-2">
            <div className="flex items-center gap-2">
              <div className="p-1.5 sm:p-2 bg-indigo-50 rounded-xl flex items-center justify-center shrink-0">
                <Calendar className="text-indigo-600" size={18} />
              </div>

              <div className="flex items-center gap-1">
                <button
                  onClick={() => handleStepDate(1)}
                  className="p-1.5 hover:bg-slate-100 active:bg-slate-200 rounded-lg text-slate-600 transition-colors cursor-pointer"
                  title="اليوم التالي"
                >
                  <ChevronRight size={16} />
                </button>

                <input
                  type="date"
                  value={attendanceDate}
                  onChange={(e) => setAttendanceDate(e.target.value)}
                  className="font-extrabold text-xs text-slate-800 outline-none p-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-white focus:border-indigo-500 transition-all cursor-pointer"
                />

                <button
                  onClick={() => handleStepDate(-1)}
                  className="p-1.5 hover:bg-slate-100 active:bg-slate-200 rounded-lg text-slate-600 transition-colors cursor-pointer"
                  title="اليوم السابق"
                >
                  <ChevronLeft size={16} />
                </button>
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                onClick={handleSetToday}
                className="px-2.5 py-1 text-xs font-extrabold rounded-lg bg-indigo-50 text-indigo-700 hover:bg-indigo-100 transition-all cursor-pointer"
              >
                اليوم
              </button>

              <span className="hidden sm:inline-block text-xs font-extrabold text-slate-600 bg-slate-100 px-2 py-1 rounded-lg">
                {(() => {
                  const [y, m, d] = attendanceDate.split("-");
                  return new Date(
                    Number(y),
                    Number(m) - 1,
                    Number(d),
                  ).toLocaleDateString("ar-SA-u-ca-islamic-umalqura", {
                    year: "numeric",
                    month: "short",
                    day: "numeric",
                  });
                })()}
              </span>

              {currentWeekNum && (
                <span className="text-[11px] font-extrabold text-indigo-800 bg-indigo-100/80 px-2 py-0.5 rounded-lg border border-indigo-200/50 tabular-nums">
                  أسبوع {currentWeekNum}
                </span>
              )}

              {dayOffInfo.isOff && (
                <span className="text-[11px] font-extrabold text-amber-800 bg-amber-50 px-2 py-0.5 rounded-lg border border-amber-200">
                  {dayOffInfo.label || "يوم إجازة"}
                </span>
              )}
            </div>
          </div>

          {/* Action Buttons: Bulk & Reset */}
          <div className="flex items-center gap-2 w-full md:w-auto">
            <button
              onClick={handleMarkAllUnrecordedAsPresent}
              disabled={isReadOnly || unrecordedCount === 0}
              className={`flex-1 md:flex-none flex items-center justify-center gap-1.5 px-3 py-2 sm:py-1.5 rounded-xl text-xs font-extrabold transition-all ${
                !isReadOnly && unrecordedCount > 0
                  ? "bg-emerald-600 text-white hover:bg-emerald-700 shadow-2xs cursor-pointer active:scale-95"
                  : "bg-slate-100 text-slate-400 cursor-not-allowed"
              }`}
              title="تحضير جميع الطلاب الذين لم يرصد تحضيرهم بعد"
            >
              <UserCheck size={16} />
              <span>تحضير المتبقي ({unrecordedCount})</span>
            </button>

            {!hideReset && !isReadOnly && (
              <button
                onClick={onResetClick}
                className="flex items-center justify-center gap-1 px-2.5 py-2 sm:py-1.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-600 hover:bg-rose-100 transition-all text-xs font-bold cursor-pointer shrink-0"
                title="تصفير بيانات تحضير اليوم"
              >
                <Trash2 size={15} />
                <span className="hidden sm:inline">تصفير السجل</span>
              </button>
            )}
          </div>
        </div>

        {/* Realtime Stats Grid for Mobile */}
        <div className="grid grid-cols-5 gap-1 sm:gap-2 border-t border-slate-100 pt-2.5">
          <StatBadge color="bg-emerald-500" label="حاضر" value={presentCount} />
          <StatBadge color="bg-amber-500" label="تأخر" value={lateCount} />
          <StatBadge color="bg-rose-500" label="غياب" value={absentCount} />
          <StatBadge color="bg-orange-500" label="بعذر" value={excusedCount} />
          <StatBadge color="bg-slate-300" label="متبقي" value={unrecordedCount} />
        </div>
      </div>

      {/* Search, Circle Filter, Status Filter & View Mode Switcher */}
      <div className="bg-white rounded-xl p-3 border border-slate-200/80 shadow-2xs space-y-3">
        <div className="flex flex-col md:flex-row items-center justify-between gap-3">
          {/* Search */}
          <div className="relative flex-1 w-full">
            <Search
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
              size={16}
            />
            <input
              type="text"
              placeholder="البحث عن طالب باسمه أو رقمه..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200/80 rounded-xl pr-9 pl-3 py-1.5 text-xs font-bold text-slate-700 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white transition-all outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2 w-full md:w-auto justify-between md:justify-end">
            {/* Circle Filter */}
            {circles && circles.length > 0 && (
              <select
                value={selectedCircleId}
                onChange={(e) => setSelectedCircleId(e.target.value)}
                className="bg-slate-50 border border-slate-200/80 rounded-xl px-3 py-1.5 text-xs font-bold text-slate-700 focus:border-indigo-500 transition-all outline-none cursor-pointer"
              >
                <option value="all">جميع الحلقات</option>
                {circles.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            )}

            {/* Attendance Status Filter */}
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="bg-slate-50 border border-slate-200/80 rounded-xl px-3 py-1.5 text-xs font-bold text-slate-700 focus:border-indigo-500 transition-all outline-none cursor-pointer"
            >
              <option value="all">تصفية بحسب حالة الحضور (الكل)</option>
              <option value="present">🟢 حاضر</option>
              <option value="absent">🔴 غائب</option>
              <option value="excused">🟡 غائب بعذر</option>
              <option value="late">🟠 متأخر</option>
              <option value="unrecorded">⚪ لم يتم رصده</option>
            </select>

            {/* View Toggle */}
            <div className="flex items-center bg-slate-100 p-0.5 rounded-lg border border-slate-200">
              <button
                onClick={() => setViewMode("cards")}
                className={`flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-bold transition-all cursor-pointer ${
                  viewMode === "cards"
                    ? "bg-white text-indigo-600 shadow-2xs font-extrabold"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <LayoutGrid size={13} />
                <span>بطاقات</span>
              </button>
              <button
                onClick={() => setViewMode("table")}
                className={`flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-bold transition-all cursor-pointer ${
                  viewMode === "table"
                    ? "bg-white text-indigo-600 shadow-2xs font-extrabold"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <Table size={13} />
                <span>جدول سريع</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content Area */}
      {filteredStudents.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200/80 p-10 text-center text-slate-400">
          <AlertCircle className="mx-auto mb-2 opacity-30 text-indigo-500" size={36} />
          <p className="font-extrabold text-sm text-slate-600">لا يوجد طلاب يطابقون شروط التصفية</p>
          <p className="text-xs text-slate-400 mt-1">تأكد من اختيار الحلقة أو تغيير حالة البحث فوق.</p>
        </div>
      ) : viewMode === "cards" ? (
        /* CARDS VIEW */
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {filteredStudents.map((student) => {
            const record = recordByStudentId.get(student.id);
            const status = record?.status;
            const circleName = (student.circleId && circleNameById.get(student.circleId)) || "";

            return (
              <div
                key={`attendance-student-${student.id}`}
                className={`group flex flex-col rounded-xl border transition-colors duration-150 overflow-hidden ${
                  status === "present"
                    ? "bg-emerald-50/50 border-emerald-200/80 shadow-2xs"
                    : status === "late"
                      ? "bg-amber-50/50 border-amber-200/80 shadow-2xs"
                      : status === "absent"
                        ? "bg-rose-50/50 border-rose-200/80 shadow-2xs"
                        : status === "excused"
                          ? "bg-orange-50/50 border-orange-200/80 shadow-2xs"
                          : "bg-white border-slate-200/80 hover:border-indigo-300 shadow-2xs"
                }`}
              >
                <div className="p-3 flex-1 space-y-3">
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div
                        className={`h-8 w-8 flex items-center justify-center rounded-lg font-bold text-xs text-white transition-all shadow-2xs shrink-0 ${
                          status === "present"
                            ? "bg-emerald-500"
                            : status === "late"
                              ? "bg-amber-500"
                              : status === "absent"
                                ? "bg-rose-500"
                                : status === "excused"
                                  ? "bg-orange-500"
                                  : "bg-slate-300 text-slate-600"
                        }`}
                      >
                        {(student?.fullName || 'ط').charAt(0)}
                      </div>
                      <div className="min-w-0">
                        <div className="font-bold text-slate-800 text-xs leading-tight group-hover:text-indigo-600 transition-colors truncate">
                          {student.fullName}
                        </div>
                        <div className="flex items-center gap-2 text-[10px] text-slate-400 font-mono mt-0.5">
                          <span>#{student.id}</span>
                          {circleName && (
                            <span className="font-sans font-bold text-indigo-600 bg-indigo-50 px-1.5 py-0.2 rounded border border-indigo-100/60">
                              {circleName}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    {!isReadOnly && (
                      <button
                        onClick={() =>
                          setEditingNoteId(
                            editingNoteId === student.id ? null : student.id,
                          )
                        }
                        className={`p-1.5 rounded-lg transition-all cursor-pointer ${
                          record?.note
                            ? "bg-indigo-100 text-indigo-700 font-bold"
                            : "text-slate-300 hover:bg-slate-100 hover:text-slate-500"
                        }`}
                        title="إضافة ملاحظة أو عذر"
                      >
                        <MessageSquare size={15} />
                      </button>
                    )}
                  </div>

                  {/* Attendance Buttons */}
                  <div className={`grid grid-cols-2 lg:grid-cols-4 gap-1.5 ${isReadOnly ? "opacity-75 pointer-events-none" : ""}`}>
                    <AttendanceButton
                      active={status === "present"}
                      onClick={() =>
                        safeMarkAttendance(
                          attendanceDate,
                          student.id,
                          "present",
                          record?.note,
                        )
                      }
                      icon={<UserCheck size={14} />}
                      label="حاضر"
                      color="emerald"
                    />
                    <AttendanceButton
                      active={status === "late"}
                      onClick={() =>
                        safeMarkAttendance(
                          attendanceDate,
                          student.id,
                          "late",
                          record?.note,
                        )
                      }
                      icon={<Timer size={14} />}
                      label="متأخر"
                      color="amber"
                    />
                    <AttendanceButton
                      active={status === "absent"}
                      onClick={() =>
                        safeMarkAttendance(
                          attendanceDate,
                          student.id,
                          "absent",
                          record?.note,
                        )
                      }
                      icon={<UserX size={14} />}
                      label="غائب"
                      color="rose"
                    />
                    <AttendanceButton
                      active={status === "excused"}
                      onClick={() =>
                        safeMarkAttendance(
                          attendanceDate,
                          student.id,
                          "excused",
                          record?.note,
                        )
                      }
                      icon={<Clock size={14} />}
                      label="بعذر"
                      color="orange"
                    />
                  </div>

                  {/* Note Drawer & Presets */}
                  <AnimatePresence>
                    {(editingNoteId === student.id ||
                      (record?.note && !editingNoteId)) && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        className="overflow-hidden"
                      >
                        <div className="pt-2 border-t border-slate-100/80 mt-2 space-y-1.5">
                          {/* Quick Preset Tags */}
                          {!isReadOnly && (
                            <div className="flex flex-wrap gap-1">
                              {presetNotes.map((preset) => (
                                <button
                                  key={preset}
                                  type="button"
                                  onClick={() =>
                                    safeMarkAttendance(
                                      attendanceDate,
                                      student.id,
                                      status || "excused",
                                      preset,
                                    )
                                  }
                                  className="text-[10px] font-bold bg-slate-100 hover:bg-indigo-50 hover:text-indigo-600 text-slate-600 px-2 py-0.5 rounded-md transition-colors cursor-pointer"
                                >
                                  + {preset}
                                </button>
                              ))}
                            </div>
                          )}

                          <textarea
                            placeholder="اكتب العذر أو ملاحظة هنا..."
                            value={record?.note || ""}
                            readOnly={isReadOnly}
                            onChange={(e) =>
                              safeMarkAttendance(
                                attendanceDate,
                                student.id,
                                status || "present",
                                e.target.value,
                              )
                            }
                            onBlur={() => setEditingNoteId(null)}
                            className="w-full text-xs p-2 rounded-xl border border-slate-200 bg-white outline-none focus:ring-2 focus:ring-indigo-100 focus:border-indigo-300 transition-all min-h-[50px] resize-none"
                          />
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* FAST BULK TABLE VIEW */
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs overflow-hidden">
          {/* MOBILE QUICK LIST (Visible on mobile screens) */}
          <div className="block sm:hidden divide-y divide-slate-100">
            {filteredStudents.map((student, idx) => {
              const record = recordByStudentId.get(student.id);
              const status = record?.status;
              const circleName = (student.circleId && circleNameById.get(student.circleId)) || "غير محدد";

              return (
                <div
                  key={`mobile-row-${student.id}`}
                  className={`p-3 space-y-2.5 transition-colors ${
                    status === "present"
                      ? "bg-emerald-50/40"
                      : status === "late"
                        ? "bg-amber-50/40"
                        : status === "absent"
                          ? "bg-rose-50/40"
                          : status === "excused"
                            ? "bg-orange-50/40"
                            : "hover:bg-slate-50/50"
                  }`}
                >
                  {/* Student Name & Circle Header */}
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="w-5 h-5 flex items-center justify-center rounded-md bg-slate-100 text-[11px] font-mono font-bold text-slate-500 shrink-0">
                        {idx + 1}
                      </span>
                      <span className="font-extrabold text-xs text-slate-800 truncate">
                        {student.fullName}
                      </span>
                    </div>
                    {circleName && (
                      <span className="text-[10px] font-extrabold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded-lg border border-indigo-100/80 shrink-0">
                        {circleName}
                      </span>
                    )}
                  </div>

                  {/* 4 Status Buttons Grid */}
                  <div className={`grid grid-cols-4 gap-1.5 ${isReadOnly ? "opacity-75 pointer-events-none" : ""}`}>
                    <button
                      type="button"
                      disabled={isReadOnly}
                      onClick={() => safeMarkAttendance(attendanceDate, student.id, "present", record?.note)}
                      className={`py-2 rounded-xl text-xs font-extrabold transition-all cursor-pointer flex items-center justify-center active:scale-95 ${
                        status === "present"
                          ? "bg-emerald-600 text-white shadow-2xs"
                          : "bg-slate-100 text-emerald-800 hover:bg-emerald-50"
                      }`}
                    >
                      حاضر
                    </button>
                    <button
                      type="button"
                      disabled={isReadOnly}
                      onClick={() => safeMarkAttendance(attendanceDate, student.id, "late", record?.note)}
                      className={`py-2 rounded-xl text-xs font-extrabold transition-all cursor-pointer flex items-center justify-center active:scale-95 ${
                        status === "late"
                          ? "bg-amber-500 text-white shadow-2xs"
                          : "bg-slate-100 text-amber-800 hover:bg-amber-50"
                      }`}
                    >
                      متأخر
                    </button>
                    <button
                      type="button"
                      disabled={isReadOnly}
                      onClick={() => safeMarkAttendance(attendanceDate, student.id, "absent", record?.note)}
                      className={`py-2 rounded-xl text-xs font-extrabold transition-all cursor-pointer flex items-center justify-center active:scale-95 ${
                        status === "absent"
                          ? "bg-rose-600 text-white shadow-2xs"
                          : "bg-slate-100 text-rose-800 hover:bg-rose-50"
                      }`}
                    >
                      غائب
                    </button>
                    <button
                      type="button"
                      disabled={isReadOnly}
                      onClick={() => safeMarkAttendance(attendanceDate, student.id, "excused", record?.note)}
                      className={`py-2 rounded-xl text-xs font-extrabold transition-all cursor-pointer flex items-center justify-center active:scale-95 ${
                        status === "excused"
                          ? "bg-orange-500 text-white shadow-2xs"
                          : "bg-slate-100 text-orange-800 hover:bg-orange-50"
                      }`}
                    >
                      بعذر
                    </button>
                  </div>

                  {/* Note Input */}
                  <input
                    type="text"
                    readOnly={isReadOnly}
                    placeholder="إضافة ملاحظة أو عذر..."
                    value={record?.note || ""}
                    onChange={(e) =>
                      safeMarkAttendance(
                        attendanceDate,
                        student.id,
                        status || "present",
                        e.target.value,
                      )
                    }
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-xs font-medium text-slate-700 outline-none focus:border-indigo-400 focus:bg-white transition-all placeholder:text-slate-400"
                  />
                </div>
              );
            })}
          </div>

          {/* DESKTOP TABLE VIEW (Visible on sm and larger) */}
          <div className="hidden sm:block overflow-x-auto">
            <table className="w-full text-right text-xs">
              <thead>
                <tr className="bg-slate-100/80 border-b border-slate-200 font-extrabold text-slate-700">
                  <th className="px-3 py-2.5 w-12 text-center">#</th>
                  <th className="px-3 py-2.5">اسم الطالب</th>
                  <th className="px-3 py-2.5">الحلقة</th>
                  <th className="px-3 py-2.5 text-center w-72">الحالة</th>
                  <th className="px-3 py-2.5">الملاحظة / العذر</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredStudents.map((student, idx) => {
                  const record = recordByStudentId.get(student.id);
                  const status = record?.status;
                  const circleName = (student.circleId && circleNameById.get(student.circleId)) || "غير محدد";

                  return (
                    <tr key={`table-row-${student.id}`} className="hover:bg-slate-50/70 transition-colors">
                      <td className="px-3 py-2 text-center font-mono text-slate-400 font-bold">{idx + 1}</td>
                      <td className="px-3 py-2 font-extrabold text-slate-800">
                        {student.fullName}
                      </td>
                      <td className="px-3 py-2 text-slate-500 font-bold">{circleName}</td>
                      <td className="px-2 py-1.5 text-center">
                        <div className={`grid grid-cols-4 gap-1 ${isReadOnly ? "opacity-75 pointer-events-none" : ""}`}>
                          <button
                            disabled={isReadOnly}
                            onClick={() => safeMarkAttendance(attendanceDate, student.id, "present", record?.note)}
                            className={`py-1 rounded-md text-[10px] font-extrabold transition-all cursor-pointer ${
                              status === "present"
                                ? "bg-emerald-600 text-white shadow-2xs"
                                : "bg-slate-100 text-emerald-700 hover:bg-emerald-50"
                            }`}
                          >
                            حاضر
                          </button>
                          <button
                            disabled={isReadOnly}
                            onClick={() => safeMarkAttendance(attendanceDate, student.id, "late", record?.note)}
                            className={`py-1 rounded-md text-[10px] font-extrabold transition-all cursor-pointer ${
                              status === "late"
                                ? "bg-amber-500 text-white shadow-2xs"
                                : "bg-slate-100 text-amber-700 hover:bg-amber-50"
                            }`}
                          >
                            متأخر
                          </button>
                          <button
                            disabled={isReadOnly}
                            onClick={() => safeMarkAttendance(attendanceDate, student.id, "absent", record?.note)}
                            className={`py-1 rounded-md text-[10px] font-extrabold transition-all cursor-pointer ${
                              status === "absent"
                                ? "bg-rose-600 text-white shadow-2xs"
                                : "bg-slate-100 text-rose-700 hover:bg-rose-50"
                            }`}
                          >
                            غائب
                          </button>
                          <button
                            disabled={isReadOnly}
                            onClick={() => safeMarkAttendance(attendanceDate, student.id, "excused", record?.note)}
                            className={`py-1 rounded-md text-[10px] font-extrabold transition-all cursor-pointer ${
                              status === "excused"
                                ? "bg-orange-500 text-white shadow-2xs"
                                : "bg-slate-100 text-orange-700 hover:bg-orange-50"
                            }`}
                          >
                            بعذر
                          </button>
                        </div>
                      </td>
                      <td className="px-3 py-1.5">
                        <input
                          type="text"
                          readOnly={isReadOnly}
                          placeholder="ملاحظة..."
                          value={record?.note || ""}
                          onChange={(e) =>
                            safeMarkAttendance(
                              attendanceDate,
                              student.id,
                              status || "present",
                              e.target.value,
                            )
                          }
                          className="w-full bg-slate-50 border border-slate-200 rounded-md px-2 py-1 text-xs outline-none focus:border-indigo-400 focus:bg-white transition-all"
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}


export function StudentTrackingTable({
  data,
  onChange,
  year,
  month,
  cycleWeeks,
  isReadOnly = false,
}: {
  data: Record<string, string>;
  onChange: (key: string, value: string) => void;
  year?: number;
  month?: number;
  cycleWeeks?: CycleWeek[];
  isReadOnly?: boolean;
}) {
  const targetYear = year !== undefined ? year : getHijriParts(new Date()).year;
  const targetMonth =
    month !== undefined ? month : getHijriParts(new Date()).month;
  const currentSchoolWeeks = getSchoolWeeksInMonth(targetYear, targetMonth);
  const WEEKS =
    cycleWeeks && cycleWeeks.length > 0
      ? cycleWeeks.map((w) => w.weekNumber)
      : currentSchoolWeeks.length > 0
        ? currentSchoolWeeks.map((w) => w.weekNum)
        : [1, 2, 3, 4];
  const DAYS = ["الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس"];

  const safeChange = (key: string, value: string) => {
    if (isReadOnly) return;
    onChange(key, value);
  };

  const CATEGORIES = [
    { id: "memorization", name: "الحفظ", color: "slate" },
    { id: "cumulative", name: "التراكمي", color: "indigo" },
    { id: "review", name: "المراجعة", color: "slate" },
  ];

  const [activeWeek, setActiveWeek] = useState(() => {
    const now = new Date();
    const todayIso = now.toISOString().split("T")[0];
    if (cycleWeeks && cycleWeeks.length > 0) {
      const matched = cycleWeeks.find((w) => todayIso >= w.startDate && todayIso <= w.endDate);
      if (matched) return matched.weekNumber;
      return cycleWeeks[0].weekNumber;
    }
    const hijriNow = getHijriParts(now);
    const isCurrentMonth =
      targetYear === hijriNow.year && targetMonth === hijriNow.month;
    if (isCurrentMonth) {
      const currentWeekObj = currentSchoolWeeks.find((w) => {
        const endPadding = new Date(w.end);
        endPadding.setDate(endPadding.getDate() + 2); // Pad to Saturday
        return now >= w.start && now <= endPadding;
      });
      if (currentWeekObj) return currentWeekObj.weekNum;
      if (
        currentSchoolWeeks.length > 0 &&
        now > currentSchoolWeeks[currentSchoolWeeks.length - 1].end
      )
        return WEEKS[WEEKS.length - 1] || 4;
    }
    return 1;
  });

  useEffect(() => {
    const now = new Date();
    const todayIso = now.toISOString().split("T")[0];
    if (cycleWeeks && cycleWeeks.length > 0) {
      const matched = cycleWeeks.find((w) => todayIso >= w.startDate && todayIso <= w.endDate);
      if (matched) {
        setActiveWeek(matched.weekNumber);
        return;
      }
      setActiveWeek(cycleWeeks[0].weekNumber);
      return;
    }
    const hijriNow = getHijriParts(now);
    const isCurrentMonth =
      targetYear === hijriNow.year && targetMonth === hijriNow.month;
    if (isCurrentMonth) {
      const currentWeekObj = currentSchoolWeeks.find((w) => {
        const endPadding = new Date(w.end);
        endPadding.setDate(endPadding.getDate() + 2);
        return now >= w.start && now <= endPadding;
      });
      if (currentWeekObj) {
        setActiveWeek(currentWeekObj.weekNum);
        return;
      }
    }
    setActiveWeek(1);
  }, [targetYear, targetMonth, cycleWeeks]);

  const [activeDayIdx, setActiveDayIdx] = useState(() => {
    const day = new Date().getDay();
    if (day >= 0 && day <= 4) return day;
    if (day === 5 || day === 6) return 4; // default to Thursday (4) on weekends
    return 0;
  });

  const [activeCatIdx, setActiveCatIdx] = useState(0);

  const prevWeek = () => setActiveWeek((prev) => Math.max(WEEKS[0] || 1, prev - 1));
  const nextWeek = () =>
    setActiveWeek((prev) => Math.min(WEEKS[WEEKS.length - 1] || WEEKS.length, prev + 1));

  const prevDay = () => setActiveDayIdx((prev) => Math.max(0, prev - 1));
  const nextDay = () =>
    setActiveDayIdx((prev) => Math.min(DAYS.length - 1, prev + 1));

  const prevCat = () => setActiveCatIdx((prev) => Math.max(0, prev - 1));
  const nextCat = () =>
    setActiveCatIdx((prev) => Math.min(CATEGORIES.length - 1, prev + 1));

  return (
    <div className="space-y-8">
      {/* Desktop View */}
      <div className="hidden sm:block space-y-8">
        {WEEKS.map((week) => (
          <div
            key={week}
            className="bg-white rounded-[2rem] border border-slate-100 shadow-sm p-4 sm:p-6 overflow-hidden"
          >
            <h4 className="text-lg font-black text-slate-800 mb-4 bg-slate-50 inline-block px-4 py-1.5 rounded-xl border border-slate-100">
              الأسبوع {week}
            </h4>
            <div className="overflow-x-auto pb-2">
              <table className="w-full text-right text-sm border-collapse min-w-[600px]">
                <thead>
                  <tr className="bg-slate-50 text-slate-600 font-bold border-y border-slate-200 divide-x divide-x-reverse divide-slate-200">
                    <th className="p-3 w-28 text-center border-r border-slate-200">
                      اليوم
                    </th>
                    <th colSpan={2} className="p-3 text-center">
                      الحفظ
                    </th>
                    <th colSpan={2} className="p-3 text-center bg-indigo-50/30">
                      التراكمي
                    </th>
                    <th colSpan={2} className="p-3 text-center">
                      المراجعة
                    </th>
                  </tr>
                  <tr className="bg-slate-50/50 text-xs text-slate-500 font-bold border-b border-slate-200 divide-x divide-x-reverse divide-slate-200">
                    <th className="p-2 border-r border-slate-200"></th>
                    <th className="p-2 text-center w-24">المقدار</th>
                    <th className="p-2 text-center w-24 text-rose-500 bg-rose-50/30">
                      الأخطاء
                    </th>
                    <th className="p-2 text-center w-24 bg-indigo-50/30">
                      المقدار
                    </th>
                    <th className="p-2 text-center w-24 text-rose-500 bg-rose-50/30">
                      الأخطاء
                    </th>
                    <th className="p-2 text-center w-24">المقدار</th>
                    <th className="p-2 text-center w-24 text-rose-500 bg-rose-50/30">
                      الأخطاء
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {DAYS.map((day, dIdx) => (
                    <tr
                      key={day}
                      className="hover:bg-slate-50/50 transition-colors divide-x divide-x-reverse divide-slate-100"
                    >
                      <td className="p-3 font-bold text-slate-700 bg-slate-50/30 text-center border-r border-slate-100">
                        {day}
                      </td>
                      <td className="p-1">
                        <input
                          type="number"
                          step="0.5"
                          min="0"
                          readOnly={isReadOnly}
                          placeholder="-"
                          className="w-full h-10 text-center font-bold text-slate-700 bg-transparent outline-none focus:bg-white focus:ring-2 focus:ring-indigo-100 rounded-lg transition-all [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none placeholder:text-slate-300"
                          value={
                            data[`${week}-${dIdx}-memorization-amount`] || ""
                          }
                          onChange={(e) =>
                            safeChange(
                              `${week}-${dIdx}-memorization-amount`,
                              e.target.value,
                            )
                          }
                        />
                      </td>
                      <td className="p-1 bg-rose-50/10">
                        <input
                          type="number"
                          min="0"
                          readOnly={isReadOnly}
                          placeholder="-"
                          className="w-full h-10 text-center font-bold text-rose-600 bg-transparent outline-none focus:bg-white focus:ring-2 focus:ring-rose-100 rounded-lg transition-all [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none placeholder:text-rose-300"
                          value={
                            data[`${week}-${dIdx}-memorization-mistakes`] || ""
                          }
                          onChange={(e) =>
                            safeChange(
                              `${week}-${dIdx}-memorization-mistakes`,
                              e.target.value,
                            )
                          }
                        />
                      </td>
                      <td className="p-1 bg-indigo-50/10">
                        <input
                          type="number"
                          step="0.5"
                          min="0"
                          readOnly={isReadOnly}
                          placeholder="-"
                          className="w-full h-10 text-center font-bold text-slate-700 bg-transparent outline-none focus:bg-white focus:ring-2 focus:ring-indigo-100 rounded-lg transition-all [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none placeholder:text-slate-300"
                          value={
                            data[`${week}-${dIdx}-cumulative-amount`] || ""
                          }
                          onChange={(e) =>
                            safeChange(
                              `${week}-${dIdx}-cumulative-amount`,
                              e.target.value,
                            )
                          }
                        />
                      </td>
                      <td className="p-1 bg-rose-50/10">
                        <input
                          type="number"
                          min="0"
                          readOnly={isReadOnly}
                          placeholder="-"
                          className="w-full h-10 text-center font-bold text-rose-600 bg-transparent outline-none focus:bg-white focus:ring-2 focus:ring-rose-100 rounded-lg transition-all [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none placeholder:text-rose-300"
                          value={
                            data[`${week}-${dIdx}-cumulative-mistakes`] || ""
                          }
                          onChange={(e) =>
                            safeChange(
                              `${week}-${dIdx}-cumulative-mistakes`,
                              e.target.value,
                            )
                          }
                        />
                      </td>
                      <td className="p-1">
                        <input
                          type="number"
                          step="0.5"
                          min="0"
                          readOnly={isReadOnly}
                          placeholder="-"
                          className="w-full h-10 text-center font-bold text-slate-700 bg-transparent outline-none focus:bg-white focus:ring-2 focus:ring-indigo-100 rounded-lg transition-all [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none placeholder:text-slate-300"
                          value={data[`${week}-${dIdx}-review-amount`] || ""}
                          onChange={(e) =>
                            safeChange(
                              `${week}-${dIdx}-review-amount`,
                              e.target.value,
                            )
                          }
                        />
                      </td>
                      <td className="p-1 bg-rose-50/10">
                        <input
                          type="number"
                          min="0"
                          readOnly={isReadOnly}
                          placeholder="-"
                          className="w-full h-10 text-center font-bold text-rose-600 bg-transparent outline-none focus:bg-white focus:ring-2 focus:ring-rose-100 rounded-lg transition-all [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none placeholder:text-rose-300"
                          value={data[`${week}-${dIdx}-review-mistakes`] || ""}
                          onChange={(e) =>
                            safeChange(
                              `${week}-${dIdx}-review-mistakes`,
                              e.target.value,
                            )
                          }
                        />
                      </td>
                    </tr>
                  ))}
                  {/* Expected Total Row */}
                  <tr className="bg-indigo-50/30 font-bold text-indigo-700 divide-x divide-x-reverse divide-slate-200 border-t border-indigo-100">
                    <td className="p-3 text-center border-r border-slate-200">
                      الإجمالي المتوقع
                    </td>
                    <td className="p-1">
                      <input
                        type="number"
                        step="0.5"
                        min="0"
                        readOnly={isReadOnly}
                        placeholder="-"
                        className="w-full h-10 text-center font-black text-indigo-700 bg-transparent outline-none focus:bg-white focus:ring-2 focus:ring-indigo-200 rounded-lg transition-all [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none placeholder:text-indigo-300"
                        value={data[`${week}-memorization-total`] || ""}
                        onChange={(e) =>
                          safeChange(`${week}-memorization-total`, e.target.value)
                        }
                      />
                    </td>
                    <td className="p-1 bg-rose-50/10"></td>
                    <td className="p-1 bg-indigo-50/10">
                      <input
                        type="number"
                        step="0.5"
                        min="0"
                        readOnly={isReadOnly}
                        placeholder="-"
                        className="w-full h-10 text-center font-black text-indigo-700 bg-transparent outline-none focus:bg-white focus:ring-2 focus:ring-indigo-200 rounded-lg transition-all [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none placeholder:text-indigo-300"
                        value={data[`${week}-cumulative-total`] || ""}
                        onChange={(e) =>
                          safeChange(`${week}-cumulative-total`, e.target.value)
                        }
                      />
                    </td>
                    <td className="p-1 bg-rose-50/10"></td>
                    <td className="p-1">
                      <input
                        type="number"
                        step="0.5"
                        min="0"
                        readOnly={isReadOnly}
                        placeholder="-"
                        className="w-full h-10 text-center font-black text-indigo-700 bg-transparent outline-none focus:bg-white focus:ring-2 focus:ring-indigo-200 rounded-lg transition-all [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none placeholder:text-indigo-300"
                        value={data[`${week}-review-total`] || ""}
                        onChange={(e) =>
                          safeChange(`${week}-review-total`, e.target.value)
                        }
                      />
                    </td>
                    <td className="p-1 bg-rose-50/10"></td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        ))}
      </div>

      {/* Mobile View */}
      <div className="block sm:hidden space-y-4">
        {/* Week Selector */}
        <div className="flex items-center justify-between bg-indigo-50 rounded-2xl p-2 border border-indigo-100">
          <button
            onClick={prevWeek}
            disabled={activeWeek === 1}
            className="p-3 bg-white rounded-xl shadow-sm text-indigo-400 hover:text-indigo-600 active:scale-95 disabled:opacity-50 disabled:active:scale-100 transition-all"
          >
            <ChevronRight size={20} />
          </button>
          <span className="font-black text-lg text-indigo-700">
            الأسبوع {activeWeek}
          </span>
          <button
            onClick={nextWeek}
            disabled={activeWeek === WEEKS.length}
            className="p-3 bg-white rounded-xl shadow-sm text-indigo-400 hover:text-indigo-600 active:scale-95 disabled:opacity-50 disabled:active:scale-100 transition-all"
          >
            <ChevronLeft size={20} />
          </button>
        </div>

        {/* Active Week Container */}
        <div className="bg-white rounded-[2rem] border border-slate-100 shadow-sm p-5 overflow-hidden text-center">
          {/* Day Selector */}
          <div className="flex items-center justify-between bg-slate-50 rounded-2xl p-2 mb-4 border border-slate-100">
            <button
              onClick={prevDay}
              disabled={activeDayIdx === 0}
              className="p-3 bg-white rounded-xl shadow-sm text-slate-400 hover:text-indigo-600 active:scale-95 disabled:opacity-50 disabled:active:scale-100 transition-all"
            >
              <ChevronRight size={20} />
            </button>
            <span className="font-black text-lg text-slate-700">
              {DAYS[activeDayIdx]}
            </span>
            <button
              onClick={nextDay}
              disabled={activeDayIdx === DAYS.length - 1}
              className="p-3 bg-white rounded-xl shadow-sm text-slate-400 hover:text-indigo-600 active:scale-95 disabled:opacity-50 disabled:active:scale-100 transition-all"
            >
              <ChevronLeft size={20} />
            </button>
          </div>

          {/* Category Selector */}
          <div
            className={`flex items-center justify-between rounded-2xl p-2 mb-6 border ${
              CATEGORIES[activeCatIdx].color === "indigo"
                ? "bg-indigo-50/50 border-indigo-100/50"
                : "bg-slate-50 border-slate-100"
            }`}
          >
            <button
              onClick={prevCat}
              disabled={activeCatIdx === 0}
              className={`p-3 bg-white rounded-xl shadow-sm active:scale-95 disabled:opacity-50 disabled:active:scale-100 transition-all ${
                CATEGORIES[activeCatIdx].color === "indigo"
                  ? "text-indigo-400 hover:text-indigo-600"
                  : "text-slate-400 hover:text-indigo-600"
              }`}
            >
              <ChevronRight size={20} />
            </button>
            <span
              className={`font-black text-lg ${
                CATEGORIES[activeCatIdx].color === "indigo"
                  ? "text-indigo-700"
                  : "text-slate-700"
              }`}
            >
              {CATEGORIES[activeCatIdx].name}
            </span>
            <button
              onClick={nextCat}
              disabled={activeCatIdx === CATEGORIES.length - 1}
              className={`p-3 bg-white rounded-xl shadow-sm active:scale-95 disabled:opacity-50 disabled:active:scale-100 transition-all ${
                CATEGORIES[activeCatIdx].color === "indigo"
                  ? "text-indigo-400 hover:text-indigo-600"
                  : "text-slate-400 hover:text-indigo-600"
              }`}
            >
              <ChevronLeft size={20} />
            </button>
          </div>

          {/* Inputs for selected category */}
          <div className="grid grid-cols-2 gap-4 mb-4">
            <div className="bg-slate-50 rounded-2xl p-4 border border-slate-100">
              <label className="block text-xs font-bold text-slate-500 mb-3">
                المقدار (أوجه)
              </label>
              <input
                type="number"
                step="0.5"
                min="0"
                readOnly={isReadOnly}
                placeholder="0"
                className="w-full text-center text-3xl font-black text-indigo-600 bg-white border border-transparent outline-none focus:border-indigo-200 focus:ring-4 focus:ring-indigo-50 rounded-xl py-2 transition-all [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                value={
                  data[
                    `${activeWeek}-${activeDayIdx}-${CATEGORIES[activeCatIdx].id}-amount`
                  ] || ""
                }
                onChange={(e) =>
                  safeChange(
                    `${activeWeek}-${activeDayIdx}-${CATEGORIES[activeCatIdx].id}-amount`,
                    e.target.value,
                  )
                }
              />
            </div>
            <div className="bg-rose-50/50 rounded-2xl p-4 border border-rose-100">
              <label className="block text-xs font-bold text-rose-500 mb-3">
                الأخطاء
              </label>
              <input
                type="number"
                min="0"
                readOnly={isReadOnly}
                placeholder="0"
                className="w-full text-center text-3xl font-black text-rose-600 bg-white border border-transparent outline-none focus:border-rose-200 focus:ring-4 focus:ring-rose-50 rounded-xl py-2 transition-all [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                value={
                  data[
                    `${activeWeek}-${activeDayIdx}-${CATEGORIES[activeCatIdx].id}-mistakes`
                  ] || ""
                }
                onChange={(e) =>
                  safeChange(
                    `${activeWeek}-${activeDayIdx}-${CATEGORIES[activeCatIdx].id}-mistakes`,
                    e.target.value,
                  )
                }
              />
            </div>
          </div>

          {/* Mobile Expected Total Row */}
          <div className="bg-indigo-50/30 rounded-2xl p-4 border border-indigo-100 flex items-center justify-between text-right">
            <div>
              <p className="text-xs font-bold text-indigo-500">
                الإجمالي المتوقع
              </p>
              <p className="text-[10px] font-bold text-indigo-400 opacity-80 mt-0.5">
                في نهاية الأسبوع
              </p>
            </div>
            <div className="w-24">
              <input
                type="number"
                step="0.5"
                min="0"
                readOnly={isReadOnly}
                placeholder="0"
                className="w-full text-center text-xl font-black text-indigo-700 bg-white border border-indigo-100 outline-none focus:border-indigo-300 focus:ring-4 focus:ring-indigo-50 rounded-xl py-1.5 transition-all [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                value={
                  data[`${activeWeek}-${CATEGORIES[activeCatIdx].id}-total`] ||
                  ""
                }
                onChange={(e) =>
                  safeChange(
                    `${activeWeek}-${CATEGORIES[activeCatIdx].id}-total`,
                    e.target.value,
                  )
                }
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// Complete Details Modal Component
export function StudentTrackingDetailView({
  student,
  studentsList = [],
  onChangeStudent,
  onUpdateStudent,
  onBack,
  year,
  month,
  cycleWeeks,
  isReadOnly = false,
}: {
  student: Student;
  studentsList?: Student[];
  onChangeStudent?: (s: Student) => void;
  onUpdateStudent: (s: Student) => void;
  onBack: () => void;
  year?: number;
  month?: number;
  cycleWeeks?: CycleWeek[];
  isReadOnly?: boolean;
}) {
  const currentIndex = studentsList.findIndex((s) => s.id === student.id);
  const [trackingData, setTrackingData] = useState<Record<string, string>>(student.trackingData || {});
  const [isDirty, setIsDirty] = useState(false);
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'saved'>('idle');

  // Initialize data when student changes
  useEffect(() => {
    if (student) {
      setTrackingData(student.trackingData || {});
      setIsDirty(false);
      setSaveStatus('idle');
    }
  }, [student]);

  const handleChange = (key: string, value: string) => {
    if (isReadOnly) return;
    setTrackingData((prev) => ({ ...prev, [key]: value }));
    setIsDirty(true);
    setSaveStatus('idle');
  };

  const handleSave = () => {
    if (isReadOnly) return;
    setSaveStatus('saving');
    // Simulate quick save animation
    setTimeout(() => {
      onUpdateStudent({ ...student, trackingData });
      setSaveStatus('saved');
      setIsDirty(false);
      setTimeout(() => {
        setSaveStatus('idle');
      }, 1500); // hide success message after 1.5s
    }, 400);
  };

  const navigateTo = (direction: 'prev' | 'next') => {
    if (!studentsList || studentsList.length === 0 || !onChangeStudent) return;
    if (isDirty && !isReadOnly) {
      // Auto-save on navigation
      onUpdateStudent({ ...student, trackingData });
    }
    const nextIndex = direction === 'next' ? currentIndex + 1 : currentIndex - 1;
    if (nextIndex >= 0 && nextIndex < studentsList.length) {
      onChangeStudent(studentsList[nextIndex]);
    }
  };

  // Touch swipe support
  const [touchStart, setTouchStart] = useState<number | null>(null);
  const onTouchStart = (e: React.TouchEvent) => {
    setTouchStart(e.targetTouches[0].clientX);
  };
  const onTouchEnd = (e: React.TouchEvent) => {
    if (!touchStart || !studentsList || studentsList.length === 0) return;
    const touchEnd = e.changedTouches[0].clientX;
    const distance = touchStart - touchEnd;
    const isLeftSwipe = distance > 50;
    const isRightSwipe = distance < -50;
    
    // In RTL: Swipe Right = want left = next, Swipe Left = want right = prev
    if (isRightSwipe && currentIndex < studentsList.length - 1) {
      navigateTo('next');
    } else if (isLeftSwipe && currentIndex > 0) {
      navigateTo('prev');
    }
    setTouchStart(null);
  };

  return (
    <div className="fixed inset-0 z-[9999] flex flex-col bg-slate-50/95 backdrop-blur-md" dir="rtl">
      {/* Overlay to block out bottom nav/etc completely */}
      <div className="absolute inset-0 bg-slate-100 z-[-1]" />
      
      {/* Top Header */}
      <div className="flex items-center justify-between px-4 py-3 bg-white border-b border-slate-200/80 shadow-xs z-10 shrink-0">
        <div className="flex items-center gap-2">
          <button 
            onClick={onBack} 
            className="w-9 h-9 flex items-center justify-center rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors cursor-pointer text-sm font-bold"
          >
            ✕
          </button>
        </div>
        {studentsList && studentsList.length > 0 && (
          <div className="text-xs font-bold text-slate-500 bg-slate-100 px-3 py-1.5 rounded-lg border border-slate-200">
            طالب {currentIndex + 1} من {studentsList.length}
          </div>
        )}
        <div className="w-9" /> {/* Spacer for balance */}
      </div>

      {/* Main Content Area (Swipeable) */}
      <div 
        className="flex-1 overflow-y-auto w-full max-w-4xl mx-auto p-4 sm:p-6 pb-28"
        onTouchStart={onTouchStart}
        onTouchEnd={onTouchEnd}
      >
        {/* Student Card with Navigation Arrows */}
        <div className="flex items-center justify-between bg-white rounded-2xl p-4 sm:p-6 shadow-sm border border-slate-200 mb-6">
          <button
            onClick={() => navigateTo('prev')}
            disabled={!studentsList || studentsList.length === 0 || currentIndex === 0}
            className="w-10 h-10 flex items-center justify-center rounded-full bg-slate-50 hover:bg-slate-100 disabled:opacity-30 disabled:cursor-not-allowed border border-slate-200 text-slate-700 transition-colors cursor-pointer shrink-0"
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m9 18 6-6-6-6"/></svg>
          </button>

          <div className="flex-1 flex flex-col items-center justify-center text-center px-4">
            <div className="w-12 h-12 rounded-2xl bg-indigo-600 text-white flex items-center justify-center font-black text-xl shadow-sm mb-3">
              {(student.fullName || 'ط').charAt(0)}
            </div>
            <h2 className="text-lg sm:text-xl font-black text-slate-800">{student.fullName}</h2>
            <p className="text-xs sm:text-sm text-slate-500 font-bold mt-1">
              متابعة الحفظ والمراجعة
            </p>
          </div>

          <button
            onClick={() => navigateTo('next')}
            disabled={!studentsList || studentsList.length === 0 || currentIndex === studentsList.length - 1}
            className="w-10 h-10 flex items-center justify-center rounded-full bg-slate-50 hover:bg-slate-100 disabled:opacity-30 disabled:cursor-not-allowed border border-slate-200 text-slate-700 transition-colors cursor-pointer shrink-0"
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m15 18-6-6 6-6"/></svg>
          </button>
        </div>

        <div className="bg-white p-3 sm:p-5 rounded-2xl border border-slate-200 shadow-sm">
          <StudentTrackingTable
            data={trackingData}
            onChange={handleChange}
            year={year}
            month={month}
            cycleWeeks={cycleWeeks}
            isReadOnly={isReadOnly}
          />
        </div>
      </div>

      {/* Floating Save Button */}
      <AnimatePresence>
        {!isReadOnly && (isDirty || saveStatus !== 'idle') && (
          <motion.div 
            initial={{ opacity: 0, y: 50 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 50 }}
            className="fixed bottom-6 left-0 right-0 flex justify-center z-50 pointer-events-none px-4"
          >
            <div className="bg-slate-900 text-white rounded-2xl shadow-xl p-2 pointer-events-auto flex items-center justify-between w-full max-w-sm">
              <div className="px-3 py-1 flex items-center gap-2">
                {saveStatus === 'saved' ? (
                  <CheckCircle2 size={18} className="text-emerald-400" />
                ) : (
                  <AlertCircle size={18} className="text-amber-400" />
                )}
                <span className="text-sm font-bold">
                  {saveStatus === 'saved' ? 'تم الحفظ بنجاح' : 'توجد تغييرات معلقة'}
                </span>
              </div>
              {saveStatus !== 'saved' && (
                <button
                  onClick={handleSave}
                  disabled={saveStatus === 'saving'}
                  className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 active:bg-indigo-700 disabled:bg-indigo-800 text-white text-sm font-extrabold rounded-xl transition-colors flex items-center gap-2 cursor-pointer"
                >
                  {saveStatus === 'saving' ? (
                    <span className="flex items-center gap-1.5">
                      <svg className="animate-spin h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>
                      جاري الحفظ...
                    </span>
                  ) : (
                    <>
                      <Save size={16} />
                      <span>حفظ التعديلات</span>
                    </>
                  )}
                </button>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

