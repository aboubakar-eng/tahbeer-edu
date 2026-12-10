import { formatWhatsAppLink } from '../utils/phone';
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
  WeeklySchedule, WeeklyScheduleDay, TeacherAttendanceRecord, SidebarCategory
} from "../types";
import { ACADEMIC_MONTHS, getHijriParts } from "../core/engines/calendar";
import { ActionButton, StatBadge, AttendanceButton } from "./CommonUI";
import { ConfirmDialog } from "../features/shared/modals";
import { TeacherDetailsModal, TeacherSetupModal, TeacherModal } from "../features/teachers/modals";

export function TeachersListView({
  teachers,
  loading,
  onEdit,
  onDeleteConfirm,
  onShowDetails,
  onSetupAccount,
  onDeleteAccount,
}: {
  teachers: Teacher[];
  loading: boolean;
  onEdit: (t: Teacher) => void;
  onDeleteConfirm: (type: "teacher", id: string, name: string) => void;
  onShowDetails: (t: Teacher) => void;
  onSetupAccount: (t: Teacher) => void;
  onDeleteAccount: (id: string) => void;
}) {
  const totalCount = teachers.length;
  const activeCount = teachers.filter((t) => t.status === "active").length;
  const supervisorCount = teachers.filter((t) => t.role === "supervisor").length;

  return (
    <div className="space-y-4">
      {/* QUICK METRICS BAR */}
      <div className="grid grid-cols-3 gap-2.5 sm:gap-4">
        <div className="bg-white rounded-2xl p-3 sm:p-4 border border-slate-200/80 shadow-2xs flex items-center justify-between">
          <div>
            <span className="text-[11px] sm:text-xs font-extrabold text-slate-500 block">إجمالي المعلمين</span>
            <span className="text-lg sm:text-2xl font-black text-slate-900 mt-0.5 block">{totalCount}</span>
          </div>
          <div className="p-2.5 bg-indigo-50 text-indigo-600 rounded-xl hidden sm:block">
            <UserCheck size={20} />
          </div>
        </div>

        <div className="bg-white rounded-2xl p-3 sm:p-4 border border-slate-200/80 shadow-2xs flex items-center justify-between">
          <div>
            <span className="text-[11px] sm:text-xs font-extrabold text-emerald-600 block">المعلمون النشطون</span>
            <span className="text-lg sm:text-2xl font-black text-emerald-700 mt-0.5 block">{activeCount}</span>
          </div>
          <div className="p-2.5 bg-emerald-50 text-emerald-600 rounded-xl hidden sm:block">
            <CheckCircle2 size={20} />
          </div>
        </div>

        <div className="bg-white rounded-2xl p-3 sm:p-4 border border-slate-200/80 shadow-2xs flex items-center justify-between">
          <div>
            <span className="text-[11px] sm:text-xs font-extrabold text-purple-600 block">مشرفو النظام</span>
            <span className="text-lg sm:text-2xl font-black text-purple-700 mt-0.5 block">{supervisorCount}</span>
          </div>
          <div className="p-2.5 bg-purple-50 text-purple-600 rounded-xl hidden sm:block">
            <ShieldCheck size={20} />
          </div>
        </div>
      </div>

      {/* Desktop view: Table */}
      <div className="hidden lg:block overflow-x-auto rounded-2xl border border-slate-200/80 bg-white shadow-2xs">
        <table className="w-full border-collapse text-right text-xs">
          <thead>
            <tr className="border-b border-slate-200/80 bg-slate-50/90 text-slate-600 font-extrabold">
              <th className="px-5 py-3.5">المعرف</th>
              <th className="px-5 py-3.5">الاسم الكامل</th>
              <th className="px-5 py-3.5">التخصص</th>
              <th className="px-5 py-3.5">رقم الهاتف</th>
              <th className="px-5 py-3.5 text-center">الحالة</th>
              <th className="px-5 py-3.5 text-center">الإجراءات</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading ? (
              <tr>
                <td colSpan={6} className="py-12 text-center text-slate-400 font-bold">
                  جاري تحميل قائمة المعلمين...
                </td>
              </tr>
            ) : teachers.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-16 text-center text-slate-400 font-bold">
                  لا يوجد معلمون مسجلون حتى الآن.
                </td>
              </tr>
            ) : (
              teachers.map((teacher) => (
                <tr
                  key={teacher.id}
                  className="group hover:bg-slate-50/70 transition-colors"
                >
                  <td className="px-5 py-3.5 font-mono text-slate-500 font-bold">
                    {teacher.id}
                  </td>
                  <td className="px-5 py-3.5">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-700 font-extrabold flex items-center justify-center shrink-0">
                        {(teacher?.fullName || 'م').charAt(0)}
                      </div>
                      <div className="flex flex-col">
                        <span className="font-extrabold text-slate-800 text-sm flex items-center gap-2">
                          {teacher.fullName}
                          <span
                            className={`px-2 py-0.5 text-[10px] rounded-md font-extrabold ${
                              teacher.role === "supervisor"
                                ? "bg-purple-100 text-purple-800 border border-purple-200"
                                : "bg-indigo-50 text-indigo-700 border border-indigo-100"
                            }`}
                          >
                            {teacher.role === "supervisor" ? "مشرف نظام" : "معلم حلقة"}
                          </span>
                        </span>
                        {teacher.username && (
                          <span className="text-[11px] text-slate-400 font-mono mt-0.5">
                            اسم المستخدم: @{teacher.username}
                          </span>
                        )}
                      </div>
                    </div>
                  </td>
                  <td className="px-5 py-3.5 text-slate-700 font-bold">
                    {teacher.specialization || "غير محدد"}
                  </td>
                  <td className="px-5 py-3.5 font-extrabold text-slate-700 font-mono" dir="ltr">
                    {teacher.phone || "-"}
                  </td>
                  <td className="px-5 py-3.5 text-center">
                    <span
                      className={`inline-block px-2.5 py-0.5 rounded-full text-[11px] font-extrabold ${
                        teacher.status === "active"
                          ? "bg-emerald-100 text-emerald-800"
                          : "bg-slate-100 text-slate-600"
                      }`}
                    >
                      {teacher.status === "active" ? "نشط" : "غير نشط"}
                    </span>
                  </td>
                  <td className="px-5 py-3.5">
                    <div className="flex items-center justify-center gap-1.5">
                      <ActionButton
                        icon={<Eye size={15} />}
                        color="text-slate-600 hover:bg-slate-100"
                        onClick={() => onShowDetails(teacher)}
                        tooltip="استعراض التفاصيل"
                      />
                      <ActionButton
                        icon={<Edit size={15} />}
                        color="text-indigo-600 hover:bg-indigo-50"
                        onClick={() => onEdit(teacher)}
                        tooltip="تعديل البيانات"
                      />
                      {teacher.phone && (
                        <a
                          href={formatWhatsAppLink(teacher.phone)}
                          target="_blank"
                          rel="noreferrer"
                          className="p-1.5 text-emerald-600 hover:bg-emerald-50 rounded-lg transition-colors cursor-pointer"
                          title="مراسلة عبر واتساب"
                        >
                          <Phone size={15} />
                        </a>
                      )}
                      <ActionButton
                        icon={<Trash2 size={15} />}
                        color="text-rose-600 hover:bg-rose-50"
                        onClick={() =>
                          onDeleteConfirm(
                            "teacher",
                            teacher.id,
                            teacher.fullName,
                          )
                        }
                        tooltip="حذف"
                      />
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Mobile View */}
      <div className="lg:hidden space-y-3">
        {loading ? (
          <div className="p-8 text-center text-slate-400 font-bold bg-white rounded-2xl border border-slate-200">
            جاري تحميل المعلمين...
          </div>
        ) : teachers.length === 0 ? (
          <div className="p-8 text-center text-slate-400 font-bold bg-white rounded-2xl border border-slate-200">
            لا يوجد معلمون مسجلون.
          </div>
        ) : (
          teachers.map((teacher) => (
            <div
              key={teacher.id}
              className="p-4 rounded-2xl border border-slate-200/90 bg-white shadow-2xs space-y-3 transition-all hover:border-slate-300"
            >
              {/* Header Info */}
              <div className="flex justify-between items-start gap-2">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="h-11 w-11 flex items-center justify-center rounded-xl bg-indigo-100 text-indigo-800 font-black text-sm shrink-0">
                    {(teacher?.fullName || 'م').charAt(0)}
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-extrabold text-slate-900 text-sm leading-snug flex items-center gap-1.5 flex-wrap">
                      <span className="truncate">{teacher.fullName}</span>
                      <span
                        className={`px-2 py-0.5 text-[10px] rounded-md font-extrabold shrink-0 ${
                          teacher.role === "supervisor"
                            ? "bg-purple-100 text-purple-800"
                            : "bg-indigo-50 text-indigo-700"
                        }`}
                      >
                        {teacher.role === "supervisor" ? "مشرف" : "معلم"}
                      </span>
                    </h3>
                    <p className="text-[11px] text-slate-500 font-mono mt-0.5">
                      رقم: {teacher.id} {teacher.username && `| @${teacher.username}`}
                    </p>
                  </div>
                </div>

                <span
                  className={`px-2.5 py-0.5 rounded-full text-[10px] font-black shrink-0 ${
                    teacher.status === "active" ? "bg-emerald-100 text-emerald-800" : "bg-slate-100 text-slate-600"
                  }`}
                >
                  {teacher.status === "active" ? "نشط" : "غير نشط"}
                </span>
              </div>

              {/* Data Grid */}
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100">
                  <p className="text-[11px] text-slate-400 font-extrabold mb-0.5">التخصص</p>
                  <p className="font-extrabold text-slate-800 truncate">
                    {teacher.specialization || "غير محدد"}
                  </p>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100">
                  <p className="text-[11px] text-slate-400 font-extrabold mb-0.5">رقم الهاتف</p>
                  <p className="font-extrabold text-slate-800 font-mono" dir="ltr">
                    {teacher.phone || "-"}
                  </p>
                </div>
              </div>

              {/* Mobile Action Buttons */}
              <div className="flex items-center gap-1.5 pt-1 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => onShowDetails(teacher)}
                  className="flex-1 py-2 px-3 text-xs font-extrabold bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl transition-all cursor-pointer text-center"
                >
                  تفاصيل
                </button>

                <button
                  type="button"
                  onClick={() => onEdit(teacher)}
                  className="flex-1 py-2 px-3 text-xs font-extrabold bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-xl transition-all cursor-pointer text-center"
                >
                  تعديل
                </button>

                {teacher.phone && (
                  <a
                    href={formatWhatsAppLink(teacher.phone)}
                    target="_blank"
                    rel="noreferrer"
                    className="p-2 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 rounded-xl transition-all cursor-pointer"
                    title="واتساب"
                  >
                    <Phone size={16} />
                  </a>
                )}

                <button
                  type="button"
                  onClick={() => onDeleteConfirm("teacher", teacher.id, teacher.fullName)}
                  className="p-2 bg-rose-50 text-rose-600 hover:bg-rose-100 rounded-xl transition-all cursor-pointer"
                  title="حذف المعلم"
                >
                  <Trash2 size={16} />
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}


export function TeacherAttendanceView({
  teachers,
  records,
  attendanceDate,
  setAttendanceDate,
  markAttendance,
  bulkMarkAttendance,
  onResetClick,
}: {
  teachers: Teacher[];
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
}) {
  const dayRecords = records.filter((r) => r.date === attendanceDate);
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");

  const activeTeachers = teachers.filter((t) => t.status === "active");

  const filteredTeachers = activeTeachers.filter((t) =>
    t.fullName?.toLowerCase().includes(searchQuery.toLowerCase()),
  );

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

  const unrecordedTeachers = activeTeachers.filter((teacher) => {
    const record = dayRecords.find((r) => r.teacherId === teacher.id);
    return !record || !record.status;
  });

  const unrecordedCount = unrecordedTeachers.length;

  const handleMarkAllUnrecordedAsPresent = () => {
    const unrecordedIds = unrecordedTeachers.map((t) => t.id);
    if (unrecordedIds.length === 0) return;
    if (bulkMarkAttendance) {
      bulkMarkAttendance(attendanceDate, unrecordedIds, "present");
    } else {
      unrecordedIds.forEach((id) => {
        markAttendance(attendanceDate, id, "present");
      });
    }
  };

  const presentCount = dayRecords.filter((r) => r.status === "present" || r.status === "late").length;
  const lateCount = dayRecords.filter((r) => r.status === "late").length;
  const absentCount = dayRecords.filter((r) => r.status === "absent").length;
  const excusedCount = dayRecords.filter((r) => r.status === "excused").length;

  return (
    <div className="space-y-4">
      {/* Top Header Card */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs p-3.5 sm:p-5 space-y-3.5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center justify-between sm:justify-start gap-2">
            <div className="flex items-center gap-2">
              <div className="p-2 bg-indigo-50 text-indigo-700 rounded-xl flex items-center justify-center shrink-0">
                <Calendar size={20} />
              </div>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => handleStepDate(1)}
                  className="p-1.5 hover:bg-slate-100 active:bg-slate-200 rounded-xl text-slate-600 transition-colors cursor-pointer"
                  title="اليوم التالي"
                >
                  <ChevronRight size={18} />
                </button>

                <input
                  type="date"
                  value={attendanceDate}
                  onChange={(e) => setAttendanceDate(e.target.value)}
                  className="font-extrabold text-xs sm:text-sm text-slate-800 outline-none p-1.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-white focus:border-indigo-500 transition-all cursor-pointer font-mono"
                />

                <button
                  type="button"
                  onClick={() => handleStepDate(-1)}
                  className="p-1.5 hover:bg-slate-100 active:bg-slate-200 rounded-xl text-slate-600 transition-colors cursor-pointer"
                  title="اليوم السابق"
                >
                  <ChevronLeft size={18} />
                </button>
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handleSetToday}
                className="px-3 py-1.5 text-xs font-extrabold rounded-xl bg-indigo-50 text-indigo-700 hover:bg-indigo-100 transition-all cursor-pointer border border-indigo-100"
              >
                اليوم
              </button>

              <span className="hidden sm:inline-block text-xs font-extrabold text-slate-600 bg-slate-100 px-2.5 py-1.5 rounded-xl border border-slate-200/60">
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
            </div>
          </div>

          <div className="flex items-center gap-2 w-full md:w-auto">
            <button
              type="button"
              onClick={handleMarkAllUnrecordedAsPresent}
              disabled={unrecordedCount === 0}
              className={`flex-1 md:flex-none flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl text-xs font-extrabold transition-all ${
                unrecordedCount > 0
                  ? "bg-emerald-600 text-white hover:bg-emerald-700 shadow-2xs cursor-pointer active:scale-98"
                  : "bg-slate-100 text-slate-400 cursor-not-allowed"
              }`}
              title="تحضير جميع المعلمين الذين لم يرصد تحضيرهم بعد"
            >
              <UserCheck size={16} />
              <span>تحضير المتبقي ({unrecordedCount})</span>
            </button>

            <button
              type="button"
              onClick={onResetClick}
              className="flex items-center justify-center gap-1 px-3 py-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-600 hover:bg-rose-100 transition-all text-xs font-extrabold cursor-pointer shrink-0"
              title="تصفير بيانات تحضير المعلمين اليوم"
            >
              <Trash2 size={16} />
              <span className="hidden sm:inline">تصفير السجل</span>
            </button>
          </div>
        </div>

        {/* Search & Realtime Stats Bar */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 border-t border-slate-100 pt-3">
          {/* Search Input */}
          <div className="relative flex-1 max-w-xs">
            <Search size={15} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="بحث باسم المعلم..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-3 pr-9 py-1.5 text-xs font-extrabold rounded-xl border border-slate-200 bg-slate-50 outline-none focus:bg-white focus:border-indigo-500 transition-all"
            />
          </div>

          {/* Realtime Stats Badges */}
          <div className="grid grid-cols-5 gap-1 sm:gap-2">
            <StatBadge color="bg-emerald-500" label="حاضر" value={presentCount} />
            <StatBadge color="bg-amber-500" label="تأخر" value={lateCount} />
            <StatBadge color="bg-rose-500" label="غياب" value={absentCount} />
            <StatBadge color="bg-orange-500" label="بعذر" value={excusedCount} />
            <StatBadge color="bg-slate-300" label="متبقي" value={unrecordedCount} />
          </div>
        </div>
      </div>

      {/* Teachers Cards Grid */}
      {filteredTeachers.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
          {filteredTeachers.map((teacher) => {
            const record = dayRecords.find((r) => r.teacherId === teacher.id);
            const status = record?.status;

            return (
              <motion.div
                layout
                key={teacher.id}
                className={`group flex flex-col rounded-2xl border transition-all duration-200 overflow-hidden ${
                  status === "present"
                    ? "bg-emerald-50/40 border-emerald-200/90 shadow-2xs"
                    : status === "late"
                      ? "bg-amber-50/40 border-amber-200/90 shadow-2xs"
                      : status === "absent"
                        ? "bg-rose-50/40 border-rose-200/90 shadow-2xs"
                        : status === "excused"
                          ? "bg-orange-50/40 border-orange-200/90 shadow-2xs"
                          : "bg-white border-slate-200 hover:border-slate-300 shadow-2xs"
                }`}
              >
                <div className="p-3.5 sm:p-4 flex-1 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5 text-right min-w-0">
                      <div
                        className={`h-10 w-10 flex items-center justify-center rounded-xl font-black text-base text-white transition-all shrink-0 ${
                          status === "present"
                            ? "bg-emerald-600"
                            : status === "late"
                              ? "bg-amber-500"
                              : status === "absent"
                                ? "bg-rose-600"
                                : status === "excused"
                                  ? "bg-orange-500"
                                  : "bg-indigo-100 text-indigo-700"
                        }`}
                      >
                        {(teacher?.fullName || 'م').charAt(0)}
                      </div>
                      <div className="min-w-0">
                        <div className="font-extrabold text-sm text-slate-900 truncate">
                          {teacher.fullName}
                        </div>
                        <div className="text-[11px] font-mono text-slate-500 font-bold truncate">
                          {teacher.specialization || "معلم"} {teacher.phone && `• ${teacher.phone}`}
                        </div>
                      </div>
                    </div>

                    {status && (
                      <button
                        type="button"
                        onClick={() =>
                          setEditingNoteId(
                            editingNoteId === teacher.id ? null : teacher.id,
                          )
                        }
                        className={`p-1.5 rounded-xl transition-all cursor-pointer shrink-0 ${
                          record?.note
                            ? "bg-indigo-100 text-indigo-700"
                            : "text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                        }`}
                        title="إضافة ملاحظة"
                      >
                        <MessageSquare size={16} />
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-4 gap-1.5">
                    <AttendanceButton
                      active={status === "present"}
                      onClick={() =>
                        markAttendance(
                          attendanceDate,
                          teacher.id,
                          "present",
                          record?.note,
                        )
                      }
                      icon={<UserCheck size={13} />}
                      label="حاضر"
                      color="emerald"
                    />
                    <AttendanceButton
                      active={status === "late"}
                      onClick={() =>
                        markAttendance(
                          attendanceDate,
                          teacher.id,
                          "late",
                          record?.note,
                        )
                      }
                      icon={<Timer size={13} />}
                      label="متأخر"
                      color="amber"
                    />
                    <AttendanceButton
                      active={status === "absent"}
                      onClick={() =>
                        markAttendance(
                          attendanceDate,
                          teacher.id,
                          "absent",
                          record?.note,
                        )
                      }
                      icon={<UserX size={13} />}
                      label="غائب"
                      color="rose"
                    />
                    <AttendanceButton
                      active={status === "excused"}
                      onClick={() =>
                        markAttendance(
                          attendanceDate,
                          teacher.id,
                          "excused",
                          record?.note,
                        )
                      }
                      icon={<Clock size={13} />}
                      label="بعذر"
                      color="orange"
                    />
                  </div>

                  <AnimatePresence>
                    {(editingNoteId === teacher.id ||
                      (record?.note && !editingNoteId)) && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        className="overflow-hidden"
                      >
                        <div className="pt-2 border-t border-slate-200/60 mt-1">
                          <textarea
                            placeholder="ملاحظات الحضور أو عذر الغياب..."
                            value={record?.note || ""}
                            onChange={(e) =>
                              markAttendance(
                                attendanceDate,
                                teacher.id,
                                status!,
                                e.target.value,
                              )
                            }
                            onBlur={() => setEditingNoteId(null)}
                            className="w-full text-xs font-medium p-2 rounded-xl border border-slate-200 bg-white/80 outline-none focus:ring-2 focus:ring-indigo-100 focus:border-indigo-400 transition-all min-h-[50px] resize-none text-right"
                          />
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </motion.div>
            );
          })}
        </div>
      ) : (
        <div className="text-center py-12 bg-white rounded-2xl border border-slate-200 p-6 space-y-2">
          <UserCheck size={36} className="mx-auto text-slate-300" />
          <h4 className="font-extrabold text-sm text-slate-700">لا يوجد معلمون مطابقون للبحث</h4>
          <p className="text-xs font-bold text-slate-400">تأكد من كتابة الاسم بشكل صحيح أو تفقّد حالة المعلمين النشطة.</p>
        </div>
      )}
    </div>
  );
}

