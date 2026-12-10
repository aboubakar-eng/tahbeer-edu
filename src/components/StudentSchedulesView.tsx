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
import { DEFAULT_CATEGORIES, VIEWS_INFO } from "../config/navigation";
import { ACADEMIC_MONTHS, getHijriParts, getGregorianFromHijri, getSchoolWeeksInMonth } from "../core/engines/calendar";
import { apiFetch } from "../utils/api";
import { FormField } from "./FormField";
import { PeriodSelect } from "./PeriodSelect";
import { BaraaLogo, BrandBadge } from "./BrandComponents";
import {
  BarChart as RechartsBarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip as RechartsTooltip, Legend, ResponsiveContainer, LineChart, Line,
  PieChart, Pie, Cell
} from "recharts";

export function StudentSchedulesView({
  students,
  teacher,
  onUpdateStudent,
  selectedIds,
  setSelectedIds,
  waStatus,
  waAccount,
  waLoading,
  onSendSchedules,
  senderId,
  setSenderId,
  teachers,
  queue,
  onClearQueue,
}: {
  students: Student[];
  teacher: Teacher | null;
  onUpdateStudent: (student: Student) => void;
  selectedIds: Set<string>;
  setSelectedIds: (ids: Set<string>) => void;
  waStatus: string;
  waAccount: { number: string } | null;
  waLoading: boolean;
  onSendSchedules: () => void;
  senderId: string;
  setSenderId: (id: string) => void;
  teachers: Teacher[];
  queue: any[];
  onClearQueue: () => void;
}) {
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);
  const [searchQuery, setSearchQuery] = useState("");

  const fetchWaStatus = useCallback(() => {
    // Parent handles WA status
  }, []);

  useEffect(() => {
    // Parent handles WA status
  }, []);

  const handleSendAllSchedules = async () => {
    onSendSchedules();
  };

  const filteredStudents = students.filter(
    (s) =>
      s.fullName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.id?.toLowerCase().includes(searchQuery.toLowerCase()),
  );

  if (selectedStudent) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs p-4 sm:p-5">
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSelectedStudent(null)}
              className="p-2.5 bg-slate-50 rounded-xl text-slate-600 hover:text-indigo-600 transition-all border border-slate-200/80 cursor-pointer"
            >
              <ChevronRight size={20} />
            </button>
            <div className="text-right">
              <h3 className="text-base font-extrabold text-slate-800">
                جدول الطالب: {selectedStudent.fullName}
              </h3>
              <p className="text-xs text-slate-500 font-medium mt-0.5">
                الخطة الأسبوعية المخصصة للطالب
              </p>
            </div>
          </div>
        </div>
        <WeeklyScheduleEditor
          student={selectedStudent}
          onSave={(updatedStudent) => {
            onUpdateStudent(updatedStudent);
            setSelectedStudent(updatedStudent);
          }}
        />
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs p-4 sm:p-5">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-5 text-right">
        <div>
          <h3 className="text-base font-extrabold text-slate-800">
            جداول طلاب الحلقة
          </h3>
          <p className="text-xs text-slate-500 font-medium mt-1">
            اختر طالباً لإنشاء أو تعديل جدوله الأسبوعي (من الأحد إلى الخميس)
          </p>
        </div>
        <div className="flex flex-col sm:flex-row items-center gap-3 w-full max-w-3xl">
          <div className="flex-1 flex flex-col gap-1.5 w-full">
            <button
              onClick={handleSendAllSchedules}
              className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl font-bold text-xs transition-all shadow-2xs bg-indigo-600 hover:bg-indigo-700 text-white relative overflow-hidden cursor-pointer"
            >
              <MessageSquare size={16} />
              <span>
                {selectedIds.size > 0
                  ? `إرسال جداول المحددين (${selectedIds.size}) عبر مركز الاتصالات`
                  : "إرسال جميع جداول الحلقة عبر مركز الاتصالات"}
              </span>
            </button>
            <div className="flex items-center justify-between px-1">
              <button
                onClick={() => {
                  if (selectedIds.size === filteredStudents.length) {
                    setSelectedIds(new Set());
                  } else {
                    setSelectedIds(new Set(filteredStudents.map((s) => s.id)));
                  }
                }}
                className="text-[10px] font-bold text-indigo-600 hover:underline cursor-pointer"
              >
                {selectedIds.size === filteredStudents.length
                  ? "إلغاء تحديد الكل"
                  : "تحديد جميع طلاب البحث"}
              </button>
              <span className="text-[10px] text-slate-400 font-medium">
                سيتم نقلك لمركز الاتصالات تلقائياً
              </span>
            </div>
          </div>
          <div className="relative flex-1 w-full">
            <Search
              size={16}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              type="text"
              placeholder="ابحث عن طالب في الحلقة..."
              className="w-full pl-3 pr-9 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs outline-none focus:border-indigo-500 focus:bg-white transition-all font-bold text-slate-800"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 font-sans">
        {filteredStudents.length === 0 ? (
          <div className="col-span-full py-12 text-center text-slate-400 border border-dashed border-slate-200 rounded-xl text-xs font-bold">
            لم يتم العثور على طلاب
          </div>
        ) : (
          filteredStudents.map((student) => (
            <div
              key={`schedule-generator-${student.id}`}
              className="relative group"
            >
              <div className="absolute top-3 left-3 z-10">
                <input
                  type="checkbox"
                  checked={selectedIds.has(student.id)}
                  onChange={(e) => {
                    const next = new Set(selectedIds);
                    if (e.target.checked) next.add(student.id);
                    else next.delete(student.id);
                    setSelectedIds(next);
                  }}
                  className="w-4 h-4 rounded-md border-slate-300 text-indigo-600 focus:ring-indigo-500 transition-all cursor-pointer"
                />
              </div>
              <button
                onClick={() => setSelectedStudent(student)}
                className={`w-full flex items-center gap-3 p-3.5 rounded-xl border transition-all text-right cursor-pointer ${
                  selectedIds.has(student.id)
                    ? "bg-indigo-50/50 border-indigo-200 shadow-2xs"
                    : "bg-white border-slate-200/80 hover:border-indigo-300 hover:shadow-2xs"
                }`}
              >
                <div
                  className={`h-10 w-10 rounded-xl flex items-center justify-center font-bold text-xs shadow-2xs transition-all ${
                    selectedIds.has(student.id)
                      ? "bg-indigo-600 text-white"
                      : "bg-indigo-50 text-indigo-700 group-hover:bg-indigo-600 group-hover:text-white"
                  }`}
                >
                  {(student?.fullName || 'ط').charAt(0)}
                </div>
                <div className="min-w-0 flex-1">
                  <h4
                    className={`font-bold text-xs truncate transition-colors ${
                      selectedIds.has(student.id)
                        ? "text-indigo-900"
                        : "text-slate-800 group-hover:text-indigo-600"
                    }`}
                  >
                    {student.fullName}
                  </h4>
                  <div className="flex items-center gap-1.5 mt-1">
                    <p className="text-[10px] text-slate-400 font-mono">
                      {student.id}
                    </p>
                    {student.weeklySchedule ? (
                      <span className="flex items-center gap-1 text-[9px] font-bold px-1.5 py-0.5 rounded-md border bg-emerald-50 text-emerald-700 border-emerald-200/60">
                        <Calendar size={10} /> الجدول جاهز
                      </span>
                    ) : (
                      <span className="flex items-center gap-1 text-[9px] font-bold px-1.5 py-0.5 rounded-md border bg-rose-50 text-rose-700 border-rose-200/60">
                        <AlertCircle size={10} /> لا يوجد جدول
                      </span>
                    )}
                  </div>
                </div>
              </button>
            </div>
          ))
        )}
      </div>

      {/* طابور الإرسال المجدول والنشط (تحت إطار الحلقة) لتقديم فيدباك فوري ومتابعة الإرسال كما في مركز الاتصالات */}
      {queue && queue.length > 0 && (
        <div
          className="mt-8 border-t border-slate-100 pt-8 text-right"
          dir="rtl"
        >
          <div className="flex justify-between items-center mb-6">
            <div>
              <h4 className="text-lg font-black text-slate-800">
                طابور إرسال رسائل الحلقة الحالي
              </h4>
              <p className="text-xs text-slate-500 font-bold mt-1">
                صف الرسائل المجدولة والنشطة قيد الإرسال آلياً في الخلفية
              </p>
            </div>
            <button
              onClick={onClearQueue}
              className="flex items-center gap-2 text-rose-600 font-bold hover:bg-rose-50 px-3 py-1.5 rounded-xl transition-all text-xs"
            >
              <Trash2 size={14} />
              <span>تفريغ الطابور</span>
            </button>
          </div>

          <div className="grid grid-cols-3 gap-4 mb-6">
            <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100 text-center">
              <div className="text-xl font-black text-indigo-600">
                {queue.filter((i) => i.status === "pending").length}
              </div>
              <div className="text-xs text-slate-500 font-bold">
                قيد الانتظار
              </div>
            </div>
            <div className="bg-emerald-50 p-4 rounded-2xl border border-emerald-100 text-center">
              <div className="text-xl font-black text-emerald-600">
                {queue.filter((i) => i.status === "sent").length}
              </div>
              <div className="text-xs text-slate-500 font-bold">تم الإرسال</div>
            </div>
            <div className="bg-rose-50 p-4 rounded-2xl border border-rose-100 text-center">
              <div className="text-xl font-black text-rose-600">
                {queue.filter((i) => i.status === "failed").length}
              </div>
              <div className="text-xs text-slate-500 font-bold">
                فشل الإرسال
              </div>
            </div>
          </div>

          <div className="space-y-2 max-h-[300px] overflow-y-auto pr-1 no-scrollbar">
            {[...queue]
              .reverse()
              .slice(0, 15)
              .map((item) => (
                <div
                  key={`queue-item-cc-${item.id}`}
                  className="p-3 bg-slate-50 rounded-xl border border-slate-100 flex items-center justify-between text-xs"
                >
                  <div className="flex items-center gap-3">
                    <div
                      className={`w-1.5 h-8 rounded-full ${
                        item.status === "sent"
                          ? "bg-emerald-500"
                          : item.status === "failed"
                            ? "bg-rose-500"
                            : item.status === "sending"
                              ? "bg-amber-500 animate-pulse"
                              : "bg-slate-300"
                      }`}
                    />
                    <div>
                      <div className="font-bold text-slate-800">
                        {item.recipientName}
                      </div>
                      <div
                        className="text-[10px] text-slate-500 font-mono"
                        dir="ltr"
                      >
                        {item.phone}
                      </div>
                    </div>
                  </div>
                  <div className="text-left">
                    <span
                      className={`text-[10px] font-black px-2.5 py-0.5 rounded-full ${
                        item.status === "sent"
                          ? "bg-emerald-100 text-emerald-600"
                          : item.status === "failed"
                            ? "bg-rose-100 text-rose-600"
                            : item.status === "sending"
                              ? "bg-amber-100 text-amber-600"
                              : "bg-slate-200 text-slate-500"
                      }`}
                    >
                      {item.status === "sent"
                        ? "تم الإرسال"
                        : item.status === "failed"
                          ? "فشل"
                          : item.status === "sending"
                            ? "جاري الإرسال"
                            : "انتظار"}
                    </span>
                    {item.error && (
                      <p
                        className="text-[9px] text-rose-500 mt-0.5 max-w-[150px] truncate"
                        title={item.error}
                      >
                        {item.error}
                      </p>
                    )}
                  </div>
                </div>
              ))}
          </div>
        </div>
      )}
    </div>
  );
}

export function WeeklyScheduleEditor({
  student,
  onSave,
}: {
  student: Student;
  onSave: (updatedStudent: Student) => void;
}) {
  const [schedule, setSchedule] = useState<WeeklySchedule>(
    student.weeklySchedule || {
      sunday: { memorization: "", cumulative: "", revision: "" },
      monday: { memorization: "", cumulative: "", revision: "" },
      tuesday: { memorization: "", cumulative: "", revision: "" },
      wednesday: { memorization: "", cumulative: "", revision: "" },
      thursday: { memorization: "", cumulative: "", revision: "" },
    },
  );

  const [activeMobileDay, setActiveMobileDay] =
    useState<keyof WeeklySchedule>("sunday");
  const [touchStart, setTouchStart] = useState<number | null>(null);
  const dayTabRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const [openShortcutDay, setOpenShortcutDay] = useState<string | null>(null);
  const [showSavedFeedback, setShowSavedFeedback] = useState(false);
  const [showClearedFeedback, setShowClearedFeedback] = useState(false);
  const [isConfirmingClear, setIsConfirmingClear] = useState(false);

  useEffect(() => {
    setSchedule(
      student.weeklySchedule || {
        sunday: { memorization: "", cumulative: "", revision: "" },
        monday: { memorization: "", cumulative: "", revision: "" },
        tuesday: { memorization: "", cumulative: "", revision: "" },
        wednesday: { memorization: "", cumulative: "", revision: "" },
        thursday: { memorization: "", cumulative: "", revision: "" },
      },
    );
  }, [student.id]);

  const days: (keyof WeeklySchedule)[] = [
    "sunday",
    "monday",
    "tuesday",
    "wednesday",
    "thursday",
  ];

  useEffect(() => {
    if (dayTabRefs.current[activeMobileDay]) {
      dayTabRefs.current[activeMobileDay]?.scrollIntoView({
        behavior: "smooth",
        block: "nearest",
        inline: "center",
      });
    }
  }, [activeMobileDay]);

  const handleTouchStart = (e: React.TouchEvent) => {
    setTouchStart(e.touches[0].clientX);
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStart === null) return;
    const touchEnd = e.changedTouches[0].clientX;
    const diff = touchStart - touchEnd;
    if (Math.abs(diff) > 40) {
      const currentIndex = days.indexOf(activeMobileDay);
      if (diff > 0 && currentIndex < days.length - 1) {
        setActiveMobileDay(days[currentIndex + 1]);
      } else if (diff < 0 && currentIndex > 0) {
        setActiveMobileDay(days[currentIndex - 1]);
      }
    }
    setTouchStart(null);
  };

  const daysLabels: { [key in keyof WeeklySchedule]: string } = {
    sunday: "الأحد",
    monday: "الاثنين",
    tuesday: "الثلاثاء",
    wednesday: "الأربعاء",
    thursday: "الخميس",
  };

  const isDayFilled = (day: keyof WeeklySchedule) => {
    const d = schedule[day];
    return Boolean(
      d.memorization?.trim() || d.cumulative?.trim() || d.revision?.trim(),
    );
  };

  const handleUpdate = (
    day: keyof WeeklySchedule,
    field: keyof WeeklyScheduleDay,
    value: string,
  ) => {
    setSchedule((prev) => ({
      ...prev,
      [day]: {
        ...prev[day],
        [field]: value,
      },
    }));
  };

  const handleSave = () => {
    onSave({
      ...student,
      weeklySchedule: schedule,
    });
    setShowSavedFeedback(true);
    setTimeout(() => setShowSavedFeedback(false), 3000);
  };

  const handleClear = () => {
    if (!isConfirmingClear) {
      setIsConfirmingClear(true);
      setTimeout(() => setIsConfirmingClear(false), 3000);
      return;
    }

    const emptySchedule: WeeklySchedule = {
      sunday: { memorization: "", cumulative: "", revision: "" },
      monday: { memorization: "", cumulative: "", revision: "" },
      tuesday: { memorization: "", cumulative: "", revision: "" },
      wednesday: { memorization: "", cumulative: "", revision: "" },
      thursday: { memorization: "", cumulative: "", revision: "" },
    };

    setSchedule(emptySchedule);
    setShowClearedFeedback(true);
    setIsConfirmingClear(false);

    // Auto-save the cleared state
    onSave({
      ...student,
      weeklySchedule: emptySchedule,
    });

    setTimeout(() => setShowClearedFeedback(false), 2000);
  };

  const revisionShortcuts = [
    "من الناس إلى الأعلى",
    "من الطارق إلى النبأ",
    "من المرسلات إلى الجن",
    "من نوح إلى الملك",
    "من التحريم إلى المجادلة",
    "من الحديد إلى الرحمن",
    "من القمر إلى الذاريات",
    "من ق إلى الفتح آية 17",
    "من الفتح آية 18 إلى الأحقاف",
  ];

  return (
    <motion.div
      animate={
        showClearedFeedback ? { scale: [1, 0.98, 1], opacity: [1, 0.5, 1] } : {}
      }
      transition={{ duration: 0.3 }}
      className="space-y-4 font-sans text-right"
    >
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-slate-900 to-indigo-950 text-white rounded-xl p-3.5 shadow-2xs flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="h-8 w-8 bg-indigo-500/20 border border-indigo-400/30 rounded-lg flex items-center justify-center text-indigo-300 font-bold shrink-0">
            <Calendar size={16} />
          </div>
          <div>
            <h3 className="text-xs sm:text-sm font-extrabold text-white">
              جدول الطالب: <span className="text-amber-300">{student.fullName}</span>
            </h3>
            <p className="text-[10px] sm:text-[11px] text-slate-300 font-medium mt-0.5">
              تعبئة وتحديث الخطة الأسبوعية للحفظ والمراجعة
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
          <button
            type="button"
            onClick={handleClear}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              isConfirmingClear
                ? "bg-rose-600 text-white animate-pulse"
                : "bg-white/10 hover:bg-rose-500/20 text-rose-300 border border-rose-400/30"
            }`}
          >
            {isConfirmingClear ? "تأكيد التفريغ؟" : "تفريغ الجدول"}
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="flex items-center gap-1.5 px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-xs font-bold transition-all shadow-2xs cursor-pointer"
          >
            <Save size={14} />
            <span>حفظ الجدول</span>
          </button>
        </div>
      </div>

      {/* MOBILE LAYOUT (md:hidden): Day Tabs & Active Day Card */}
      <div className="md:hidden space-y-3">
        {/* Day Switcher Tabs with edge scroll indicators */}
        <div className="relative">
          <div className="absolute right-0 top-0 bottom-0 w-4 bg-gradient-to-l from-slate-100/90 to-transparent pointer-events-none z-10 rounded-r-xl" />
          <div className="absolute left-0 top-0 bottom-0 w-4 bg-gradient-to-r from-slate-100/90 to-transparent pointer-events-none z-10 rounded-l-xl" />
          <div className="flex items-center gap-1.5 overflow-x-auto bg-slate-100/90 p-1.5 rounded-xl border border-slate-200/80 snap-x snap-mandatory scroll-smooth touch-pan-x hide-scrollbar [&::-webkit-scrollbar]:hidden">
            {days.map((day) => {
              const filled = isDayFilled(day);
              const isActive = activeMobileDay === day;
              return (
                <button
                  key={day}
                  type="button"
                  ref={(el) => {
                    dayTabRefs.current[day] = el;
                  }}
                  onClick={() => setActiveMobileDay(day)}
                  className={`shrink-0 snap-center flex-1 min-w-[76px] flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                    isActive
                      ? "bg-white text-indigo-700 shadow-2xs border border-indigo-200/80 font-extrabold"
                      : "text-slate-600 hover:bg-white/50"
                  }`}
                >
                  <span>{daysLabels[day]}</span>
                  <span
                    className={`w-2 h-2 rounded-full transition-colors shrink-0 ${
                      filled ? "bg-emerald-500 shadow-xs" : "bg-slate-300"
                    }`}
                  />
                </button>
              );
            })}
          </div>
        </div>

        {/* Active Day Detail Card with Touch Swipe Support */}
        <div
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
          className="bg-white rounded-xl border border-slate-200/80 p-3.5 shadow-2xs space-y-3"
        >
          <div className="flex items-center justify-between pb-2.5 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={days.indexOf(activeMobileDay) === 0}
                onClick={() => {
                  const idx = days.indexOf(activeMobileDay);
                  if (idx > 0) setActiveMobileDay(days[idx - 1]);
                }}
                className="p-1 rounded bg-slate-100 hover:bg-slate-200 disabled:opacity-30 disabled:pointer-events-none text-slate-700 font-bold text-xs"
                title="اليوم السابق"
              >
                ◀
              </button>
              <h4 className="text-xs sm:text-sm font-extrabold text-slate-800 flex items-center gap-1.5">
                <Calendar className="text-indigo-600" size={15} />
                <span>📅 خطة يوم {daysLabels[activeMobileDay]}</span>
              </h4>
              <button
                type="button"
                disabled={days.indexOf(activeMobileDay) === days.length - 1}
                onClick={() => {
                  const idx = days.indexOf(activeMobileDay);
                  if (idx < days.length - 1) setActiveMobileDay(days[idx + 1]);
                }}
                className="p-1 rounded bg-slate-100 hover:bg-slate-200 disabled:opacity-30 disabled:pointer-events-none text-slate-700 font-bold text-xs"
                title="اليوم التالي"
              >
                ▶
              </button>
            </div>
            <span
              className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${
                isDayFilled(activeMobileDay)
                  ? "bg-emerald-50 text-emerald-700 border border-emerald-200/60"
                  : "bg-slate-100 text-slate-500"
              }`}
            >
              {isDayFilled(activeMobileDay) ? "🟢 مكتمل" : "⚪ فارغ"}
            </span>
          </div>

          <div className="space-y-3">
            {/* Memorization */}
            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                <span>🟢 الحفظ الجديد</span>
              </label>
              <textarea
                value={schedule[activeMobileDay].memorization}
                onChange={(e) =>
                  handleUpdate(activeMobileDay, "memorization", e.target.value)
                }
                rows={2}
                className="w-full p-2 rounded-lg border border-slate-200/80 focus:border-emerald-500 focus:bg-white text-xs font-bold text-slate-800 outline-none bg-slate-50/50 transition-all resize-none"
                placeholder="سورة البقرة 1-5..."
              />
            </div>

            {/* Cumulative */}
            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-amber-500"></span>
                <span>🟡 التراكمي</span>
              </label>
              <textarea
                value={schedule[activeMobileDay].cumulative}
                onChange={(e) =>
                  handleUpdate(activeMobileDay, "cumulative", e.target.value)
                }
                rows={2}
                className="w-full p-2 rounded-lg border border-slate-200/80 focus:border-amber-500 focus:bg-white text-xs font-bold text-slate-800 outline-none bg-slate-50/50 transition-all resize-none"
                placeholder="الأجزاء الـ 5 الأولى..."
              />
            </div>

            {/* Revision */}
            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-orange-500"></span>
                  <span>🟠 المراجعة</span>
                </label>

                <div className="relative">
                  <button
                    type="button"
                    onClick={() =>
                      setOpenShortcutDay(
                        openShortcutDay === activeMobileDay
                          ? null
                          : activeMobileDay,
                      )
                    }
                    className="text-[10px] px-2 py-0.5 rounded bg-amber-50 text-amber-700 border border-amber-200/80 font-bold hover:bg-amber-100 transition-all cursor-pointer"
                  >
                    ⚡ ملء سريعة
                  </button>
                  {openShortcutDay === activeMobileDay && (
                    <div className="absolute left-0 top-full mt-1 w-48 bg-white rounded-xl shadow-xl border border-slate-200 p-1.5 z-50">
                      <div className="max-h-40 overflow-y-auto space-y-1">
                        {revisionShortcuts.map((sc) => (
                          <button
                            key={sc}
                            type="button"
                            onClick={() => {
                              handleUpdate(activeMobileDay, "revision", sc);
                              setOpenShortcutDay(null);
                            }}
                            className="w-full text-right px-2 py-1 text-[10px] font-bold text-slate-700 hover:bg-amber-50 rounded transition-colors"
                          >
                            {sc}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
              <textarea
                value={schedule[activeMobileDay].revision}
                onChange={(e) =>
                  handleUpdate(activeMobileDay, "revision", e.target.value)
                }
                rows={2}
                className="w-full p-2 rounded-lg border border-slate-200/80 focus:border-orange-500 focus:bg-white text-xs font-bold text-slate-800 outline-none bg-slate-50/50 transition-all resize-none"
                placeholder="جزء عم وتبارك..."
              />
            </div>
          </div>
        </div>
      </div>

      {/* DESKTOP LAYOUT (hidden md:block): Grid / Table */}
      <div className="hidden md:block bg-white rounded-xl border border-slate-200/80 shadow-2xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-right border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200/80 text-xs text-slate-700 font-bold">
                <th className="p-3 w-28 text-center border-l border-slate-200/80">اليوم</th>
                <th className="p-3 border-l border-slate-200/80">
                  <div className="flex items-center gap-1.5 text-emerald-700">
                    <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                    <span>🟢 الحفظ الجديد</span>
                  </div>
                </th>
                <th className="p-3 border-l border-slate-200/80">
                  <div className="flex items-center gap-1.5 text-amber-700">
                    <span className="w-2 h-2 rounded-full bg-amber-500"></span>
                    <span>🟡 التراكمي</span>
                  </div>
                </th>
                <th className="p-3">
                  <div className="flex items-center gap-1.5 text-orange-700">
                    <span className="w-2 h-2 rounded-full bg-orange-500"></span>
                    <span>🟠 المراجعة</span>
                  </div>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs font-bold">
              {days.map((day) => {
                const filled = isDayFilled(day);
                return (
                  <tr key={day} className="hover:bg-slate-50/50 transition-colors">
                    {/* Day label with indicator */}
                    <td className="p-3 border-l border-slate-200/80 bg-slate-50/30 text-center">
                      <div className="flex items-center justify-center gap-1.5">
                        <span className="font-extrabold text-slate-800">
                          {daysLabels[day]}
                        </span>
                        <span
                          className={`w-2.5 h-2.5 rounded-full transition-colors ${
                            filled ? "bg-emerald-500 shadow-xs" : "bg-slate-300"
                          }`}
                          title={filled ? "تمت التعبئة" : "فارغ"}
                        />
                      </div>
                    </td>

                    {/* Memorization */}
                    <td className="p-2 border-l border-slate-200/80">
                      <textarea
                        value={schedule[day].memorization}
                        onChange={(e) =>
                          handleUpdate(day, "memorization", e.target.value)
                        }
                        rows={2}
                        className="w-full p-2 rounded-lg border border-slate-200/80 focus:border-emerald-500 focus:bg-white text-xs font-bold text-slate-800 outline-none bg-slate-50/30 transition-all resize-none"
                        placeholder="الحفظ..."
                      />
                    </td>

                    {/* Cumulative */}
                    <td className="p-2 border-l border-slate-200/80">
                      <textarea
                        value={schedule[day].cumulative}
                        onChange={(e) =>
                          handleUpdate(day, "cumulative", e.target.value)
                        }
                        rows={2}
                        className="w-full p-2 rounded-lg border border-slate-200/80 focus:border-amber-500 focus:bg-white text-xs font-bold text-slate-800 outline-none bg-slate-50/30 transition-all resize-none"
                        placeholder="التراكمي..."
                      />
                    </td>

                    {/* Revision */}
                    <td className="p-2 relative">
                      <div className="flex items-center justify-between mb-1">
                        <span />
                        <button
                          type="button"
                          onClick={() =>
                            setOpenShortcutDay(openShortcutDay === day ? null : day)
                          }
                          className="text-[9px] px-1.5 py-0.5 rounded bg-amber-50 text-amber-700 border border-amber-200/60 font-bold hover:bg-amber-100 transition-colors cursor-pointer"
                        >
                          ⚡ اختيار
                        </button>
                        {openShortcutDay === day && (
                          <div className="absolute left-2 top-8 w-44 bg-white rounded-xl shadow-xl border border-slate-200 p-1.5 z-50">
                            <div className="max-h-36 overflow-y-auto space-y-1">
                              {revisionShortcuts.map((sc) => (
                                <button
                                  key={sc}
                                  type="button"
                                  onClick={() => {
                                    handleUpdate(day, "revision", sc);
                                    setOpenShortcutDay(null);
                                  }}
                                  className="w-full text-right px-2 py-1 text-[10px] font-bold text-slate-700 hover:bg-amber-50 rounded transition-colors"
                                >
                                  {sc}
                                </button>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                      <textarea
                        value={schedule[day].revision}
                        onChange={(e) =>
                          handleUpdate(day, "revision", e.target.value)
                        }
                        rows={2}
                        className="w-full p-2 rounded-lg border border-slate-200/80 focus:border-orange-500 focus:bg-white text-xs font-bold text-slate-800 outline-none bg-slate-50/30 transition-all resize-none"
                        placeholder="المراجعة..."
                      />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Floating Notifications */}
      <AnimatePresence>
        {showSavedFeedback && (
          <motion.div
            initial={{ opacity: 0, y: 10, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, scale: 0.9 }}
            className="p-3 bg-emerald-600 text-white rounded-xl text-xs font-bold shadow-md flex items-center justify-center gap-2"
          >
            <CheckCircle size={16} />
            تم حفظ جدول الطالب بنجاح!
          </motion.div>
        )}
        {showClearedFeedback && (
          <motion.div
            initial={{ opacity: 0, y: 10, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, scale: 0.9 }}
            className="p-3 bg-rose-600 text-white rounded-xl text-xs font-bold shadow-md flex items-center justify-center gap-2"
          >
            <AlertCircle size={16} />
            تم تفريغ الجدول بالكامل!
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

