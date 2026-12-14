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
import { io as socketIO } from "socket.io-client";
import {
  Student, Teacher, AttendanceRecord, AttendanceStatus, Circle, MonthArchive,
  WeeklySchedule, WeeklyScheduleDay, TeacherAttendanceRecord, SidebarCategory,
  AcademicCycle, HolidayEntry,
} from "../types";
import { ACADEMIC_MONTHS } from "../core/engines/calendar";
import { hasConfiguredSmartPlan } from "../core/engines/quran";
import { apiFetch } from "../utils/api";
import { StudentTrackingTable, AttendanceView } from "./AttendanceView";
import { StudentSchedulesView } from "./StudentSchedulesView";
import { ConfirmDialog } from "../features/shared/modals";
import { CircleModal, ManageCircleModal } from "../features/circles/modals";
import { CircleTracksManager } from "./CircleTracksManager";

export function CircleDetailView({
  circle,
  teacher,
  teachers,
  students,
  onBack,
  onManageCircle,
  onAddStudent,
  attendanceRecords,
  attendanceDate,
  setAttendanceDate,
  markAttendance,
  bulkMarkAttendance,
  onStudentClick,
  updateStudent,
  onSendSchedulesShortcut,
  activeTab: propActiveTab,
  setActiveTab: propSetActiveTab,
  activeUserRole,
  canViewAttendance = true,
  canViewTracks = true,
  canViewTracking = true,
  canViewStudents = true,
  activeCycle,
  holidays,
  isReadOnlyArchive = false,
  onOpenCurriculumSetup,
}: {
  circle: Circle;
  teacher: Teacher | null;
  teachers: Teacher[];
  students: Student[];
  onBack: () => void;
  onManageCircle: () => void;
  onAddStudent: () => void;
  attendanceRecords: any[];
  attendanceDate: string;
  setAttendanceDate: (date: string) => void;
  markAttendance: (
    date: string,
    studentId: string,
    status: AttendanceStatus,
    note?: string,
  ) => void;
  bulkMarkAttendance?: (
    date: string,
    studentIds: string[],
    status: AttendanceStatus,
    note?: string,
  ) => void;
  onStudentClick: (
    student: Student,
    actionType?: "details" | "tracking",
  ) => void;
  onOpenCurriculumSetup?: (student: Student) => void;
  updateStudent: (student: Student) => void;
  onSendSchedulesShortcut: (
    tab:
      "instances" | "absences" | "reports" | "schedules" | "queue" | "settings",
    teacherId: string,
    circleId: string,
    selectedStudentIds: string[],
  ) => void;
  activeTab?: "students" | "attendance" | "schedules" | "tracking" | "tracks";
  setActiveTab?: (
    tab: "students" | "attendance" | "schedules" | "tracking" | "tracks",
  ) => void;
  activeUserRole?: "teacher" | "supervisor";
  canViewAttendance?: boolean;
  canViewTracks?: boolean;
  canViewTracking?: boolean;
  canViewStudents?: boolean;
  activeCycle?: AcademicCycle | null;
  holidays?: HolidayEntry[];
  isReadOnlyArchive?: boolean;
}) {
  const [localActiveTab, setLocalActiveTab] = useState<
    "students" | "attendance" | "schedules" | "tracking" | "tracks"
  >("students");
  const activeTab = propActiveTab || localActiveTab;
  const setActiveTab = propSetActiveTab || setLocalActiveTab;
  const [studentSearch, setStudentSearch] = useState("");
  const [waLoading, setWaLoading] = useState(false);
  const [waStatus, setWaStatus] = useState<string>("unknown");
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [waAccount, setWaAccount] = useState<{ number: string } | null>(null);
  const [senderId, setSenderId] = useState<string>(
    teacher?.waEnabled ? teacher.id : "admin_instance",
  );
  const [queue, setQueue] = useState<any[]>([]);

  const circleStudents = React.useMemo(
    () => students.filter((s) => s.circleId === circle.id),
    [students, circle.id]
  );

  useEffect(() => {
    if (canViewAttendance === false && activeTab === "attendance") {
      setActiveTab("students");
    }
    if (canViewTracks === false && activeTab === "tracks") {
      setActiveTab("students");
    }
    if (canViewTracking === false && activeTab === "tracking") {
      setActiveTab("students");
    }
  }, [canViewAttendance, canViewTracks, canViewTracking, activeTab, setActiveTab]);

  // Sync senderId and clear selected students when circle or teacher focus changes
  useEffect(() => {
    setSenderId(teacher?.waEnabled ? teacher.id : "admin_instance");
    setSelectedIds(new Set());
  }, [circle.id, teacher?.id, teacher?.waEnabled]);

  const fetchWaStatus = useCallback(() => {
    const token = localStorage.getItem("sms_auth_token");
    apiFetch("/api/whatsapp/instances", {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    })
      .then((res) => res.json())
      .then((data) => {
        if (data[senderId]) {
          setWaStatus(data[senderId].status);
          setWaAccount(data[senderId].account || null);
        } else {
          setWaStatus("none");
          setWaAccount(null);
        }
      })
      .catch((err) => console.error("Failed to fetch WA status", err));
  }, [senderId]);

  useEffect(() => {
    fetchWaStatus();
    const interval = setInterval(fetchWaStatus, 5000);
    return () => clearInterval(interval);
  }, [fetchWaStatus]);

  // Initial fetch and real-time Socket.IO listening for active queue updates for selected senderId
  useEffect(() => {
    if (!senderId) return;

    const token = localStorage.getItem("sms_auth_token");
    apiFetch(`/api/queue/${senderId}`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    })
      .then((res) => res.json())
      .then((data) => {
        setQueue(data.queue || []);
      })
      .catch((err) => console.error("Failed to fetch initial queue", err));

    const socket = socketIO();

    socket.on("queue-update", (data: { teacherId: string; queue: any[] }) => {
      if (data.teacherId === senderId) {
        setQueue(data.queue);
      }
    });

    socket.on(
      "whatsapp-status-update",
      (data: {
        teacherId: string;
        status: string;
        qr?: string;
        message?: string;
        account?: any;
      }) => {
        if (data.teacherId === senderId) {
          setWaStatus(data.status);
          setWaAccount(data.account || null);
        }
      },
    );

    return () => {
      socket.disconnect();
    };
  }, [senderId]);

  const handleClearQueue = async () => {
    if (isReadOnlyArchive || !senderId) return;
    if (
      confirm("هل أنت متأكد من تفريغ طابور الإرسال للواتساب تحت هذا الحساب؟")
    ) {
      try {
        const token = localStorage.getItem("sms_auth_token");
        await apiFetch("/api/queue/clear", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
          body: JSON.stringify({ teacherId: senderId }),
        });
        setQueue([]);
      } catch (err) {
        console.error("Failed to clear queue", err);
      }
    }
  };

  const [scheduleTemplate, setScheduleTemplate] = useState(
    "السلام عليكم\nإليك جدول الطالب/ة {name} للأسبوع الحالي:\n{schedule}",
  );

  useEffect(() => {
    const token = localStorage.getItem("sms_auth_token");
    apiFetch("/api/settings", {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    })
      .then((res) => res.json())
      .then((data) => {
        if (data?.templates?.schedule) {
          setScheduleTemplate(data.templates.schedule);
        }
      })
      .catch((err) => console.error("Failed to fetch settings", err));
  }, []);

  const handleQuickSendSchedules = () => {
    onSendSchedulesShortcut(
      "schedules",
      senderId || teacher?.id || "admin_instance",
      circle.id,
      Array.from(selectedIds),
    );
    setSelectedIds(new Set());
  };

  const filteredStudents = React.useMemo(() => {
    const q = studentSearch.toLowerCase();
    if (!q) return circleStudents;
    return circleStudents.filter(
      (s) =>
        s.fullName?.toLowerCase().includes(q) ||
        s.id?.toLowerCase().includes(q),
    );
  }, [circleStudents, studentSearch]);

  const hasType = Boolean(circle.type?.trim());
  const hasAge = Boolean(circle.ageGroup?.trim());
  const typeAgeStr = [circle.type?.trim(), circle.ageGroup?.trim()].filter(Boolean).join(" - ");

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 lg:gap-4 mb-4">
        {/* Top Row: Title, Navigation, Actions */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          {/* Right: Back to Main Page Button */}
          <div className="flex items-center gap-3 w-full lg:w-auto">
            <button
              onClick={onBack}
              className="flex items-center gap-2 px-3.5 py-2 sm:py-2.5 bg-white hover:bg-slate-50 text-slate-700 hover:text-indigo-600 rounded-xl font-bold text-xs sm:text-sm border border-slate-200/80 shadow-2xs hover:shadow-xs transition-all cursor-pointer active:scale-95 group w-fit"
              title="الرجوع للصفحة الرئيسية"
            >
              <div className="w-6 h-6 rounded-lg bg-slate-100 group-hover:bg-indigo-50 group-hover:text-indigo-600 flex items-center justify-center transition-colors">
                <ChevronRight size={16} />
              </div>
              <span>الرجوع للصفحة الرئيسية</span>
            </button>
          </div>

          {/* Center: Tabs (Desktop Only) */}
          <div className="hidden lg:flex items-center justify-center flex-1 mx-4">
             <div className="flex items-center bg-white border border-slate-200/80 rounded-xl p-1 shadow-2xs gap-0.5">
               {canViewStudents !== false && (
                 <button
                   onClick={() => setActiveTab("students")}
                   className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                     activeTab === "students"
                       ? "bg-slate-100 text-[#1e293b] shadow-2xs"
                       : "text-slate-500 hover:text-[#1e293b] hover:bg-slate-50"
                   }`}
                 >
                   <Users size={14} />
                   <span>الطلاب</span>
                 </button>
               )}
               {canViewAttendance !== false && (
                 <button
                   onClick={() => setActiveTab("attendance")}
                   className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                     activeTab === "attendance"
                       ? "bg-slate-100 text-[#1e293b] shadow-2xs"
                       : "text-slate-500 hover:text-[#1e293b] hover:bg-slate-50"
                   }`}
                 >
                   <Calendar size={14} />
                   <span>تحضير الحلقة</span>
                 </button>
               )}
               {canViewTracking !== false && (
                 <button
                   onClick={() => setActiveTab("tracking")}
                   className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                     activeTab === "tracking"
                       ? "bg-slate-100 text-[#1e293b] shadow-2xs"
                       : "text-slate-500 hover:text-[#1e293b] hover:bg-slate-50"
                   }`}
                 >
                   <Activity size={14} />
                   <span>متابعة الطلبة</span>
                 </button>
               )}
               {canViewTracks !== false && (
                 <button
                   onClick={() => setActiveTab("tracks")}
                   className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                     activeTab === "tracks"
                       ? "bg-indigo-600 text-white shadow-2xs"
                       : "text-slate-500 hover:text-[#1e293b] hover:bg-slate-50"
                   }`}
                 >
                   <Target size={14} />
                   <span>مسارات الأهداف</span>
                   <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                 </button>
               )}
               <button
                 onClick={() => setActiveTab("schedules")}
                 className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                   activeTab === "schedules"
                     ? "bg-slate-100 text-[#1e293b] shadow-2xs"
                     : "text-slate-500 hover:text-[#1e293b] hover:bg-slate-50"
                 }`}
               >
                 <Library size={14} />
                 <span>جداول الطلبة</span>
               </button>
             </div>
          </div>

          {/* Left: Actions */}
          <div className="flex items-center gap-2 w-full lg:w-auto">
            {activeUserRole !== "teacher" && !isReadOnlyArchive && (
              <button
                onClick={onAddStudent}
                className="flex-1 lg:flex-none flex items-center justify-center gap-1.5 px-4 py-2 sm:py-2.5 bg-[#1e293b] text-white hover:bg-slate-800 rounded-xl text-xs sm:text-sm font-bold transition-all shadow-md cursor-pointer"
              >
                <UserPlus size={16} />
                <span>إضافة طالب</span>
              </button>
            )}
            {activeUserRole !== "teacher" && !isReadOnlyArchive && (
                <button
                  onClick={onManageCircle}
                  className="shrink-0 flex items-center justify-center gap-1.5 px-3 sm:px-4 py-2 sm:py-2.5 bg-white text-[#1e293b] border border-slate-200 hover:bg-slate-50 rounded-xl text-xs sm:text-sm font-bold transition-all shadow-2xs cursor-pointer"
                  title="إدارة الحلقة"
                >
                  <Settings size={16} className="sm:mr-0" />
                  <span className="hidden sm:inline">إدارة</span>
                </button>
             )}
          </div>
        </div>
      </div>

      {activeTab === "tracks" ? (
        <CircleTracksManager
          circle={circle}
          students={students}
          onUpdateStudent={isReadOnlyArchive ? () => {} : updateStudent}
        />
      ) : activeTab === "students" || activeTab === "tracking" ? (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs p-4 sm:p-5">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-5 text-right">
            <div>
              <h3 className="text-base font-extrabold text-slate-800">
                {activeTab === "tracking"
                  ? "متابعة طلاب الحلقة"
                  : "سجل طلاب الحلقة"}
              </h3>
              <p className="text-xs text-slate-500 font-medium mt-1">
                {activeTab === "tracking"
                  ? "اختر طالباً للبدء بمتابعته وتسجيل الإنجاز"
                  : "البحث والفلترة السريعة في طلاب الحلقة"}
              </p>
            </div>
            <div className="relative w-full max-w-xs">
              <Search
                size={16}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                type="text"
                placeholder="ابحث في طلاب الحلقة..."
                className="w-full pl-3 pr-9 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs outline-none focus:border-indigo-500 focus:bg-white transition-all font-bold text-slate-800"
                value={studentSearch}
                onChange={(e) => setStudentSearch(e.target.value)}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 font-sans text-right">
            {filteredStudents.length === 0 ? (
              <div
                className="col-span-full py-16 text-center bg-slate-50 rounded-2xl border border-dashed border-slate-200"
              >
                <Users size={48} className="mx-auto text-slate-300 mb-3" />
                <p className="text-slate-600 font-extrabold text-sm">
                  لا يوجد طلاب متطابقين
                </p>
                <p className="text-xs text-slate-400 mt-1">
                  تأكد من كتابة الاسم بشكل صحيح أو ربط طلاب جدد
                </p>
              </div>
            ) : (
              filteredStudents.map((student) => {
                const isUnconfiguredInTracking =
                  activeTab === "tracking" && !hasConfiguredSmartPlan(student);
                return (
                <div
                  key={`students-management-${student.id}`}
                  className="relative overflow-hidden rounded-xl border border-slate-200/80 bg-white p-3.5 shadow-2xs hover:shadow-xs active:scale-[0.99] transition-all cursor-pointer hover:border-indigo-300"
                  onClick={() => {
                    if (isUnconfiguredInTracking && onOpenCurriculumSetup) {
                      onOpenCurriculumSetup(student);
                    } else {
                      onStudentClick(
                        student,
                        activeTab === "tracking" ? "tracking" : "details",
                      );
                    }
                  }}
                >
                    <div className="flex items-start justify-between mb-2.5">
                      <div className="flex items-center gap-2.5">
                        <div className="h-8 w-8 flex items-center justify-center rounded-lg text-white font-bold text-xs bg-indigo-600 shadow-2xs">
                          {(student?.fullName || 'ط').charAt(0)}
                        </div>
                        <div className="min-w-0">
                          <h3 className="font-bold text-slate-800 text-xs leading-tight truncate">
                            {student.fullName}
                          </h3>
                          <span className="text-[10px] font-mono text-slate-400">
                            {student.id}
                          </span>
                        </div>
                      </div>
                      <span
                        className={`rounded-md px-1.5 py-0.5 text-[9px] font-bold ${
                          student.status === "active"
                            ? "bg-emerald-100 text-emerald-700"
                            : "bg-slate-100 text-slate-500"
                        }`}
                      >
                        {student.status === "active" ? "نشط" : "غير نشط"}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-xs pt-2.5 border-t border-slate-100 mt-2">
                      <div>
                        <p className="text-[10px] text-slate-400 font-medium">المستوى</p>
                        <p className="font-bold text-slate-700 text-xs">
                          {student.gradeLevel || "---"}
                        </p>
                      </div>
                      <div>
                        <p className="text-[10px] text-slate-400 font-medium">رقم التواصل</p>
                        <p className="font-bold text-slate-700 text-xs" dir="ltr">
                          {student.phone || "---"}
                        </p>
                      </div>
                    </div>

                    {isUnconfiguredInTracking && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          if (onOpenCurriculumSetup) {
                            onOpenCurriculumSetup(student);
                          } else {
                            onStudentClick(student, "tracking");
                          }
                        }}
                        className="mt-2.5 w-full flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300/90 text-[11px] font-black transition-colors cursor-pointer"
                      >
                        <BookOpen size={12} className="text-amber-700 shrink-0" />
                        <span>لا يوجد مقرر • انقر لإنشاء مقرر</span>
                      </button>
                    )}
                  </div>
                );
              })
              )}
          </div>
        </div>
      ) : activeTab === "attendance" && canViewAttendance !== false ? (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs p-4 sm:p-5">
          <AttendanceView
            students={circleStudents}
            records={attendanceRecords}
            attendanceDate={attendanceDate}
            setAttendanceDate={setAttendanceDate}
            markAttendance={isReadOnlyArchive ? () => {} : markAttendance}
            bulkMarkAttendance={isReadOnlyArchive ? undefined : bulkMarkAttendance}
            onResetClick={() => {}}
            hideReset={true}
            activeCycle={activeCycle}
            holidays={holidays}
            isReadOnly={isReadOnlyArchive}
          />
        </div>
      ) : (
        <StudentSchedulesView
          students={circleStudents}
          teacher={teacher}
          teachers={teachers}
          onUpdateStudent={isReadOnlyArchive ? () => {} : updateStudent}
          selectedIds={selectedIds}
          setSelectedIds={setSelectedIds}
          waStatus={waStatus}
          waAccount={waAccount}
          waLoading={waLoading}
          onSendSchedules={handleQuickSendSchedules}
          senderId={senderId}
          setSenderId={setSenderId}
          queue={queue}
          onClearQueue={handleClearQueue}
        />
      )}
    </div>
  );
}


export function CircleCard({
  circle,
  teacherName,
  studentCount,
  onEdit,
  onManage,
  onDelete,
  onClick,
  onReports,
}: {
  circle: Circle;
  teacherName: string;
  studentCount: number;
  onEdit?: () => void;
  onManage?: () => void;
  onDelete?: () => void;
  onClick: () => void;
  onReports: () => void;
  key?: any;
}): React.JSX.Element {
  return (
    <motion.div
      layout
      onClick={onClick}
      className="group bg-white rounded-2xl border border-slate-200/80 p-4 shadow-2xs hover:shadow-md hover:border-indigo-300 transition-all duration-200 flex flex-col justify-between min-h-0 relative overflow-hidden cursor-pointer"
    >
      {/* Background corner circular particle shape as shown in the picture */}
      <div className="absolute top-0 right-0 w-32 h-32 bg-[#f6ebd9]/80 rounded-bl-[100px] pointer-events-none transition-transform duration-300 group-hover:scale-110 -z-0" />

      <div className="relative z-10">
        <div className="flex justify-between items-start mb-3">
          <div className="flex gap-0.5 text-right">
            {onDelete && (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onDelete();
                }}
                className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-all cursor-pointer"
                title="حذف الحلقة"
              >
                <Trash2 size={16} />
              </button>
            )}
            {onManage && (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onManage();
                }}
                className="p-1.5 text-slate-400 hover:text-emerald-600 hover:bg-slate-100 rounded-lg transition-all cursor-pointer"
                title="ربط المعلمين والطلاب"
              >
                <Users size={16} />
              </button>
            )}
            {onEdit && (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onEdit();
                }}
                className="p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-slate-100 rounded-lg transition-all cursor-pointer"
                title="تعديل تفاصيل الحلقة"
              >
                <Edit size={16} />
              </button>
            )}
            <button
              onClick={(e) => {
                e.stopPropagation();
                onReports();
              }}
              className="p-1.5 text-slate-400 hover:text-amber-600 hover:bg-slate-100 rounded-lg transition-all cursor-pointer"
              title="تقارير الحلقة"
            >
              <FileText size={16} />
            </button>
          </div>

          <div className="h-11 w-11 bg-[#2c4766] rounded-2xl flex items-center justify-center text-white shadow-xs">
            <LayoutDashboard size={20} />
          </div>
        </div>

        <div className="text-right mt-1">
          <h4 className="text-base font-extrabold text-[#1f3044] leading-snug mb-1.5">
            {circle.name}
          </h4>
          {(Boolean(circle.type?.trim()) || Boolean(circle.ageGroup?.trim())) && (
            <div className="flex flex-wrap gap-1.5 mb-3 justify-start">
              {circle.type?.trim() && (
                <span className="px-2 py-0.5 bg-amber-50 text-amber-800 text-[10px] font-bold rounded-md uppercase">
                  {circle.type}
                </span>
              )}
              {circle.ageGroup?.trim() && (
                <span className="px-2 py-0.5 bg-slate-100 text-slate-600 text-[10px] font-bold rounded-md uppercase">
                  {circle.ageGroup}
                </span>
              )}
              {circle.period?.trim() && (
                <span className="px-2 py-0.5 bg-indigo-50 text-indigo-700 text-[10px] font-bold rounded-md uppercase">
                  {circle.period}
                </span>
              )}
            </div>
          )}
        </div>
      </div>

      <div className="relative z-10 border-t border-slate-100 pt-3 mt-1 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="h-7 w-7 bg-[#f6ebd9] rounded-lg flex items-center justify-center text-[#2c4766]">
            <UserCheck size={13} />
          </div>
          <div className="text-[10px] sm:text-xs text-right">
            <p className="text-slate-400 font-medium leading-none mb-0.5">المعلم</p>
            <p className="text-slate-800 font-bold truncate max-w-[100px]">
              {teacherName}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div className="h-7 w-7 bg-[#f6ebd9] rounded-lg flex items-center justify-center text-[#2c4766]">
            <Users size={13} />
          </div>
          <div className="text-[10px] sm:text-xs text-left">
            <p className="text-slate-400 font-medium leading-none mb-0.5">الطلاب</p>
            <p className="text-[#2c4766] font-bold">{studentCount}</p>
          </div>
        </div>
      </div>
    </motion.div>
  );
}

