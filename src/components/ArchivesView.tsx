import React, { useState, useEffect, useCallback, useMemo, useRef } from "react";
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
import {
  getArchiveActualYear,
  getHijriParts,
  migrateLegacyArchivesAndCycles,
  sortArchivesOldestFirst,
} from "../core/engines/calendar";
import { calculateUnifiedMonthCohortSummary } from "../core/engines/scoring";
import { DetailsModal } from "../features/students/modals";
import { ConfirmDialog } from "../features/shared/modals";
import { ArchiveCycleFollowupSheetsBrowser } from "../features/reports";
import { StudentModal } from "./StudentModal";

export function ArchivesView({
  archives,
  onRename,
  onDelete,
  onUpdateArchive,
  onBack,
  circles,
  teachers,
  activeUserRole,
  onEnterArchiveMode,
  isArchiveMode = false,
  activeArchiveId = null,
}: {
  archives: MonthArchive[];
  onRename: (id: string, newName: string) => void;
  onDelete: (id: string, name: string) => void;
  onUpdateArchive?: (archive: MonthArchive) => void;
  onBack?: () => void;
  circles: Circle[];
  teachers: Teacher[];
  activeUserRole?: string;
  onEnterArchiveMode?: (archive: MonthArchive) => void;
  isArchiveMode?: boolean;
  activeArchiveId?: string | null;
}) {
  const [selectedArchiveId, setSelectedArchiveId] = useState<string | null>(
    null,
  );
  const [selectedArchiveSubView, setSelectedArchiveSubView] = useState<
    "chooser" | "classic" | "sheets"
  >("chooser");
  const [editingArchiveId, setEditingArchiveId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [viewStudentId, setViewStudentId] = useState<string | null>(null);
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);
  const [isAddingStudent, setIsAddingStudent] = useState(false);
  const [studentToDeleteFromArchive, setStudentToDeleteFromArchive] = useState<Student | null>(null);

  const openArchiveHub = (archiveId: string, subView: "chooser" | "classic" | "sheets" = "chooser") => {
    setSelectedArchiveId(archiveId);
    setSelectedArchiveSubView(subView);
  };

  const normalizedArchives = useMemo(
    () => migrateLegacyArchivesAndCycles({ archives: archives || [], cycles: [] }).archives,
    [archives],
  );

  if (selectedArchiveId) {
    const archive = normalizedArchives.find((a) => a.id === selectedArchiveId);
    if (!archive) {
      setSelectedArchiveId(null);
      return null;
    }

    const filteredStudents = archive.studentsSnapshot.filter(
      (s) =>
        s.fullName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        s.idNumber?.toLowerCase().includes(searchQuery.toLowerCase()),
    );

    const allowedCircleIds =
      activeUserRole === "teacher" ? new Set(circles.map((c) => c.id)) : null;
    const archiveHijri = {
      year: archive.trackingYear ?? getHijriParts(archive.timestamp).year,
      month: archive.trackingMonth ?? getHijriParts(archive.timestamp).month,
    };
    const cohortSummary = calculateUnifiedMonthCohortSummary({
      year: archiveHijri.year,
      month: archiveHijri.month,
      archive,
      allowedCircleIds,
    });
    const studentToView = viewStudentId
      ? archive.studentsSnapshot.find((s) => s.id === viewStudentId)
      : null;

    const allowedCircleStudentIds = allowedCircleIds
      ? new Set(
          archive.studentsSnapshot
            .filter((s) => !s.isDeleted && s.circleId && allowedCircleIds.has(s.circleId))
            .map((s) => s.id),
        )
      : null;
    const filteredAttSnapshot = (archive.attendanceSnapshot || []).filter((r) =>
      allowedCircleStudentIds ? allowedCircleStudentIds.has(r.studentId) : true,
    );
    const presentCount = filteredAttSnapshot.filter((r) => r.status === "present").length;
    const lateCount = filteredAttSnapshot.filter((r) => r.status === "late").length;
    const absentCount = filteredAttSnapshot.filter((r) => r.status === "absent").length;
    const excusedCount = filteredAttSnapshot.filter((r) => r.status === "excused").length;

    const isArchiveEditLocked = isArchiveMode || activeUserRole === "teacher";

    const handleUpdateArchiveStudent = (updatedStudent: Student) => {
      if (isArchiveEditLocked || !onUpdateArchive) return;
      const exists = archive.studentsSnapshot.some((s) => s.id === updatedStudent.id);
      let updatedStudents: Student[];
      if (exists) {
        updatedStudents = archive.studentsSnapshot.map((s) =>
          s.id === updatedStudent.id ? updatedStudent : s
        );
      } else {
        updatedStudents = [...archive.studentsSnapshot, updatedStudent];
      }
      onUpdateArchive({
        ...archive,
        studentsSnapshot: updatedStudents,
      });
    };

    const handleMarkArchiveAttendance = (
      date: string,
      studentId: string,
      status: AttendanceStatus,
      note?: string
    ) => {
      if (isArchiveEditLocked || !onUpdateArchive) return;
      const currentRecords = archive.attendanceSnapshot || [];
      const existingIndex = currentRecords.findIndex(
        (r) => r.studentId === studentId && r.date === date
      );
      let updatedAttendance: AttendanceRecord[];

      if (existingIndex >= 0) {
        const existing = currentRecords[existingIndex];
        if (existing.status === status) {
          if (note !== undefined && note !== existing.note) {
            updatedAttendance = currentRecords.map((r, idx) =>
              idx === existingIndex ? { ...r, note } : r
            );
          } else {
            // Toggle off!
            updatedAttendance = currentRecords.filter((_, idx) => idx !== existingIndex);
          }
        } else {
          updatedAttendance = currentRecords.map((r, idx) =>
            idx === existingIndex ? { ...r, status, note } : r
          );
        }
      } else {
        const newRecord: AttendanceRecord = {
          id: typeof crypto !== "undefined" && crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).substring(2, 11),
          studentId,
          date,
          status,
          note,
        };
        updatedAttendance = [...currentRecords, newRecord];
      }

      onUpdateArchive({
        ...archive,
        attendanceSnapshot: updatedAttendance,
      });
    };

    const handleDeleteStudentFromArchive = (studentId: string) => {
      if (isArchiveEditLocked || !onUpdateArchive) return;
      const updatedStudents = archive.studentsSnapshot.filter((s) => s.id !== studentId);
      const updatedAttendance = (archive.attendanceSnapshot || []).filter(
        (r) => r.studentId !== studentId
      );
      onUpdateArchive({
        ...archive,
        studentsSnapshot: updatedStudents,
        attendanceSnapshot: updatedAttendance,
      });
      setStudentToDeleteFromArchive(null);
    };

    if (selectedArchiveSubView === "sheets") {
      return (
        <ArchiveCycleFollowupSheetsBrowser
          archive={archive}
          circles={circles}
          allowedCircleIds={allowedCircleIds}
          onBack={() => setSelectedArchiveSubView("chooser")}
        />
      );
    }

    if (selectedArchiveSubView === "chooser") {
      return (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-6"
          dir="rtl"
        >
          {/* بطاقة الدورة الرئيسية وبداخلها الخياران (الأرشيف الحالي + كشوف الطلاب للدورة) */}
          <div className="bg-white rounded-3xl p-5 sm:p-7 border border-slate-200/90 shadow-sm space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-100">
              <div className="flex items-center gap-3.5">
                <button
                  type="button"
                  onClick={() => setSelectedArchiveId(null)}
                  className="p-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl transition-all cursor-pointer"
                  title="العودة لقائمة الدورات المؤرشفة"
                >
                  <ChevronRight size={22} />
                </button>
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h2 className="text-lg sm:text-xl font-black text-slate-900">
                      أرشيف دورة: {archive.name}
                    </h2>
                    <span className="px-2.5 py-0.5 rounded-lg text-xs font-black bg-emerald-50 text-[#064E3B] border border-emerald-200">
                      {archive.studentsSnapshot.length} طالب
                    </span>
                  </div>
                  {archive.startDate && archive.endDate && (
                    <p className="text-xs font-bold text-slate-400 mt-1" dir="ltr">
                      {archive.startDate} — {archive.endDate}
                    </p>
                  )}
                </div>
              </div>

              {onEnterArchiveMode && activeArchiveId !== archive.id && (
                <button
                  type="button"
                  data-testid={`enter-archive-mode-detail-${archive.id}`}
                  onClick={() => onEnterArchiveMode(archive)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white text-xs font-black shadow-2xs transition-colors cursor-pointer"
                >
                  <Eye size={15} />
                  <span>استعراض الدورة في النظام</span>
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
              {/* البطاقة الأولى: الأرشيف الحالي للدورة بدون تغيير */}
              <button
                type="button"
                onClick={() => setSelectedArchiveSubView("classic")}
                className="group text-right bg-slate-50/70 hover:bg-indigo-50/50 border-2 border-slate-200/90 hover:border-indigo-400 rounded-2xl sm:rounded-3xl p-5 sm:p-6 transition-all cursor-pointer flex flex-col justify-between gap-4 shadow-2xs hover:shadow-md"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="w-12 h-12 rounded-2xl bg-indigo-600 text-white flex items-center justify-center shadow-sm">
                      <Archive size={24} />
                    </div>
                    <span className="px-3 py-1 rounded-full text-[11px] font-black bg-indigo-100 text-indigo-800">
                      الأرشيف الشامل
                    </span>
                  </div>
                  <h3 className="text-base sm:text-lg font-black text-slate-900 group-hover:text-indigo-700 transition-colors">
                    أرشيف الدورة والإحصاءات ({archive.name})
                  </h3>
                  <p className="text-xs font-bold text-slate-500 leading-relaxed">
                    استعراض سجل الأرشيف الكامل، إحصاءات الأداء والمواظبة، الحضور والغياب، وملفات الطلاب للدورة كما هو.
                  </p>
                </div>

                <div className="pt-3 border-t border-slate-200/80 flex items-center justify-between text-xs font-black text-indigo-700">
                  <span>فتح أرشيف الدورة</span>
                  <ChevronLeft size={16} className="group-hover:-translate-x-1 transition-transform" />
                </div>
              </button>

              {/* البطاقة الثانية: كشوف الطلاب للدورة */}
              <button
                type="button"
                onClick={() => setSelectedArchiveSubView("sheets")}
                className="group text-right bg-slate-50/70 hover:bg-emerald-50/60 border-2 border-slate-200/90 hover:border-[#064E3B] rounded-2xl sm:rounded-3xl p-5 sm:p-6 transition-all cursor-pointer flex flex-col justify-between gap-4 shadow-2xs hover:shadow-md"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="w-12 h-12 rounded-2xl bg-[#064E3B] text-white flex items-center justify-center shadow-sm">
                      <FileText size={24} />
                    </div>
                    <span className="px-3 py-1 rounded-full text-[11px] font-black bg-emerald-100 text-[#064E3B]">
                      كشوف المتابعة الرسمية
                    </span>
                  </div>
                  <h3 className="text-base sm:text-lg font-black text-slate-900 group-hover:text-[#064E3B] transition-colors">
                    كشوف الطلاب ({archive.name})
                  </h3>
                  <p className="text-xs font-bold text-slate-500 leading-relaxed">
                    البحث عن الطلاب أو فلترتهم حسب الحلقات، واستعراض وطباعة كشف متابعة الطالب الرسمي لجميع أسابيع الدورة.
                  </p>
                </div>

                <div className="pt-3 border-t border-slate-200/80 flex items-center justify-between text-xs font-black text-[#064E3B]">
                  <span>استعراض كشوف طلاب الدورة</span>
                  <ChevronLeft size={16} className="group-hover:-translate-x-1 transition-transform" />
                </div>
              </button>
            </div>
          </div>
        </motion.div>
      );
    }

    return (
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="space-y-6"
      >
        {/* Details Modal using Archive Data */}
        <AnimatePresence>
          {studentToView && (
            <DetailsModal
              students={archive.studentsSnapshot}
              student={studentToView}
              records={archive.attendanceSnapshot}
              circles={circles}
              teachers={teachers}
              markAttendance={handleMarkArchiveAttendance}
              onUpdateStudent={handleUpdateArchiveStudent}
              onClose={() => setViewStudentId(null)}
              onEdit={() => {
                setEditingStudent(studentToView);
              }}
              hideEditBtn={activeUserRole === "teacher"}
              archiveDate={archive.timestamp}
              archiveStartDate={archive.startDate}
              activeTrackingYear={archive.trackingYear}
              activeTrackingMonth={archive.trackingMonth}
              activeUserRole={activeUserRole}
              cycleWeeks={archive.weeksSnapshot}
              isReadOnly={isArchiveEditLocked}
            />
          )}
        </AnimatePresence>

        {/* Student Edit/Add Modal inside Archive */}
        <AnimatePresence>
          {(editingStudent || isAddingStudent) && (
            <StudentModal
              student={editingStudent}
              onClose={() => {
                setEditingStudent(null);
                setIsAddingStudent(false);
              }}
              onSave={(data) => {
                if (editingStudent) {
                  handleUpdateArchiveStudent({ ...editingStudent, ...data } as Student);
                } else {
                  const newStudent: Student = {
                    id: typeof crypto !== "undefined" && crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).substring(2, 11),
                    registrationDate: new Date().toISOString(),
                    status: "active",
                    ...data,
                  } as Student;
                  handleUpdateArchiveStudent(newStudent);
                }
                setEditingStudent(null);
                setIsAddingStudent(false);
              }}
            />
          )}
        </AnimatePresence>

        {/* Confirm Delete Student From Archive Dialog */}
        <AnimatePresence>
          {studentToDeleteFromArchive && (
            <ConfirmDialog
              isOpen={Boolean(studentToDeleteFromArchive)}
              title="إزالة طالب من الأرشيف"
              message={`هل أنت متأكد من إزالة الطالب "${studentToDeleteFromArchive.fullName}" من أرشيف هذه الدورة؟`}
              confirmText="نعم، إزالة"
              onConfirm={() => handleDeleteStudentFromArchive(studentToDeleteFromArchive.id)}
              onClose={() => setStudentToDeleteFromArchive(null)}
            />
          )}
        </AnimatePresence>

        <div className="flex flex-wrap justify-between items-center bg-white p-5 rounded-2xl shadow-sm border border-slate-100 gap-4">
          <div className="flex items-center gap-4">
            <button
              onClick={() => setSelectedArchiveSubView("chooser")}
              className="p-2 bg-slate-50 text-slate-500 rounded-xl hover:bg-slate-100 transition-all cursor-pointer"
              title="العودة لبطاقة خيارات الدورة"
            >
              <ChevronRight size={24} />
            </button>
            <div>
              <h2 className="text-xl font-black text-slate-800 flex flex-wrap items-center gap-2">
                {archive.name}
                <span className="text-xs bg-indigo-50 text-indigo-700 font-bold px-2.5 py-0.5 rounded-md border border-indigo-100">
                  {archive.archiveType === 'cycle' ? 'أرشيف دورة' : 'سجل مؤرشف'}
                </span>
              </h2>
              <p className="text-xs font-bold text-slate-400 mt-0.5">
                {archive.startDate && archive.endDate ? (
                  <span dir="ltr" className="font-mono text-slate-500">
                    {archive.startDate} — {archive.endDate}
                  </span>
                ) : (
                  <>
                    تاريخ الأرشفة:{' '}
                    {new Date(archive.timestamp).toLocaleDateString(
                      'ar-SA-u-ca-islamic-umalqura',
                    )}
                  </>
                )}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {onEnterArchiveMode && activeArchiveId !== archive.id && (
              <button
                type="button"
                data-testid={`enter-archive-mode-detail-${archive.id}`}
                onClick={() => onEnterArchiveMode(archive)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white text-xs font-black shadow-2xs transition-colors cursor-pointer"
              >
                <Eye size={15} />
                <span>استعراض الدورة في النظام</span>
              </button>
            )}
            {activeUserRole !== "teacher" && onUpdateArchive && !isArchiveEditLocked && (
              <button
                onClick={() => setIsAddingStudent(true)}
                className="btn-primary px-3.5 py-2 text-xs font-bold"
              >
                <UserPlus size={16} />
                <span>إضافة طالب للأرشيف</span>
              </button>
            )}

            <div className="flex items-center gap-2">
              <div className="bg-indigo-50 border border-indigo-100 px-3.5 py-2 rounded-xl flex flex-col items-center">
                <span className="text-[10px] font-bold text-indigo-500 whitespace-nowrap">
                  النسبة لكل الحلقة
                </span>
                <span className="text-lg sm:text-xl font-black text-indigo-700 font-mono">
                  {cohortSummary.totalStudentsCount > 0 ? `${cohortSummary.allStudentsScore}%` : "--"}
                </span>
              </div>
              <div className="bg-emerald-50 border border-emerald-100 px-3.5 py-2 rounded-xl flex flex-col items-center">
                <span className="text-[10px] font-bold text-emerald-600 whitespace-nowrap">
                  للحضور فقط
                </span>
                <span className="text-lg sm:text-xl font-black text-emerald-700 font-mono">
                  {cohortSummary.attendeesCount > 0 ? `${cohortSummary.attendeesOnlyScore}%` : "--"}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* General Cycle Statistics Summary */}
        <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-100 shadow-sm space-y-3" data-testid="archive-general-stats">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-black text-slate-800 flex items-center gap-2">
              <BarChart size={16} className="text-emerald-700" />
              <span>الإحصائيات العامة للدورة</span>
            </h3>
            <span className="text-[11px] font-bold text-slate-500 font-mono">
              المقيّمون: {cohortSummary.attendeesCount} / {cohortSummary.totalStudentsCount} طالب
            </span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
            <div className="bg-slate-50 border border-slate-200/70 rounded-xl p-2.5 text-center">
              <div className="text-[10px] font-bold text-slate-500">إجمالي الطلاب</div>
              <div className="text-base font-black text-slate-800 font-mono tabular-nums mt-0.5">
                {cohortSummary.totalStudentsCount}
              </div>
            </div>
            <div className="bg-emerald-50/70 border border-emerald-200/70 rounded-xl p-2.5 text-center">
              <div className="text-[10px] font-bold text-emerald-700">الحضور / التأخير</div>
              <div className="text-base font-black text-emerald-800 font-mono tabular-nums mt-0.5">
                {presentCount} / {lateCount}
              </div>
            </div>
            <div className="bg-rose-50/70 border border-rose-200/70 rounded-xl p-2.5 text-center">
              <div className="text-[10px] font-bold text-rose-700">الغياب / بعذر</div>
              <div className="text-base font-black text-rose-800 font-mono tabular-nums mt-0.5">
                {absentCount} / {excusedCount}
              </div>
            </div>
            <div className="bg-indigo-50/70 border border-indigo-200/70 rounded-xl p-2.5 text-center">
              <div className="text-[10px] font-bold text-indigo-700">أوجه الحفظ</div>
              <div className="text-base font-black text-indigo-800 font-mono tabular-nums mt-0.5">
                {cohortSummary.memAmount}
              </div>
            </div>
            <div className="bg-teal-50/70 border border-teal-200/70 rounded-xl p-2.5 text-center">
              <div className="text-[10px] font-bold text-teal-700">التراكمي / المراجعة</div>
              <div className="text-base font-black text-teal-800 font-mono tabular-nums mt-0.5">
                {cohortSummary.cumAmount} / {cohortSummary.revAmount}
              </div>
            </div>
            <div className="bg-amber-50/70 border border-amber-200/70 rounded-xl p-2.5 text-center">
              <div className="text-[10px] font-bold text-amber-800">إجمالي الأخطاء</div>
              <div className="text-base font-black text-amber-900 font-mono tabular-nums mt-0.5">
                {cohortSummary.mistakes}
              </div>
            </div>
          </div>
        </div>

        {/* Info Banner */}
        <div className={`${isArchiveEditLocked ? 'bg-rose-50/90 border-rose-200 text-rose-900' : 'bg-amber-50/90 border-amber-200/80 text-amber-900'} border p-3.5 px-4 rounded-2xl flex items-center justify-between text-xs font-bold shadow-2xs`}>
          <div className="flex items-center gap-2.5">
            {isArchiveEditLocked ? (
              <AlertCircle size={16} className="text-rose-600 shrink-0" />
            ) : (
              <Edit size={16} className="text-amber-600 shrink-0" />
            )}
            <span>
              {isArchiveEditLocked
                ? 'هذا السجل التاريخي محمي للقراءة فقط ولا يمكن تعديله أو حذف بياناته.'
                : 'يمكنك تعديل بيانات الطلاب والدرجات المحفوظة وسجلات المتابعة والحضور لهذه الدورة المؤرشفة، ويتم حفظ التعديلات مباشرة.'}
            </span>
          </div>
        </div>

        <div className="relative">
          <div className="absolute inset-y-0 right-0 flex items-center pr-4 pointer-events-none text-slate-400">
            <Search size={20} />
          </div>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-white border-none shadow-sm rounded-2xl py-4 pr-12 pl-4 text-sm font-bold text-slate-800 outline-none focus:ring-2 focus:ring-indigo-500/20 transition-all placeholder:text-slate-400 placeholder:font-semibold"
            placeholder="ابحث عن طالب في هذه الدورة المؤرشفة..."
          />
        </div>

        <div className="bg-white rounded-3xl p-6 shadow-sm border border-slate-100">
          {filteredStudents.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredStudents.map((student) => (
                <div
                  key={student.id}
                  className="p-4 border border-slate-100 rounded-2xl hover:border-indigo-200 transition-all group relative overflow-hidden bg-slate-50 flex flex-col justify-between gap-3"
                >
                  <div>
                    <div className="flex justify-between items-start">
                      <h3
                        onClick={() => setViewStudentId(student.id)}
                        className="text-sm font-black text-slate-800 mb-1 group-hover:text-indigo-600 transition-colors cursor-pointer"
                      >
                        {student.fullName}
                      </h3>
                      {activeUserRole !== "teacher" && onUpdateArchive && !isArchiveEditLocked && (
                        <div className="flex items-center gap-1">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              setEditingStudent(student);
                            }}
                            title="تعديل بيانات الطالب"
                            className="p-1 text-slate-400 hover:text-indigo-600 hover:bg-white rounded-lg transition-all"
                          >
                            <Edit size={14} />
                          </button>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              setStudentToDeleteFromArchive(student);
                            }}
                            title="إزالة من الأرشيف"
                            className="p-1 text-slate-400 hover:text-rose-600 hover:bg-white rounded-lg transition-all"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      )}
                    </div>
                    <p className="text-[10px] font-bold text-slate-400">
                      {student.idNumber || "لم يسجل الهوية"}
                    </p>
                  </div>

                  <div className="flex items-center justify-between border-t border-slate-200/60 pt-2.5 mt-1">
                    <button
                      onClick={() => setViewStudentId(student.id)}
                      className="inline-flex items-center gap-1.5 bg-white text-xs font-bold text-indigo-600 px-3 py-1.5 rounded-xl border border-indigo-100 shadow-2xs hover:bg-indigo-50 transition-all"
                    >
                      <Eye size={14} /> {isArchiveEditLocked ? 'عرض السجل' : 'عرض وتعديل السجل'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-12">
              <Search size={48} className="mx-auto text-slate-200 mb-4" />
              <h3 className="text-lg font-black text-slate-800 mb-2">
                لم نجد الطالب
              </h3>
              <p className="text-sm font-bold text-slate-400">
                جرب البحث باسم مختلف في الأرشيف الحالي
              </p>
            </div>
          )}
        </div>
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="space-y-4 sm:space-y-6"
    >
      <div className="flex justify-between items-center bg-white p-4 sm:p-5 rounded-2xl shadow-sm border border-slate-100 mb-4 sm:mb-6">
        <div className="flex items-center gap-2.5 sm:gap-3">
          <div className="p-2.5 sm:p-3 bg-indigo-50 text-indigo-600 rounded-xl">
            <Archive size={20} className="sm:w-6 sm:h-6" />
          </div>
          <div>
            <h2 className="text-lg sm:text-xl font-black text-slate-800">أرشيف الدورات</h2>
            <p className="text-[11px] sm:text-xs font-bold text-slate-400">
              قائمة الدورات المغلقة والمؤرشفة مرتبة من الأقدم إلى الأحدث
            </p>
          </div>
        </div>
      </div>

      {normalizedArchives.length === 0 ? (
        <div className="bg-white rounded-2xl sm:rounded-3xl p-8 sm:p-12 text-center border border-slate-100 shadow-sm">
          <Library size={48} className="mx-auto text-slate-200 mb-4 sm:mb-6 sm:w-16 sm:h-16" />
          <h3 className="text-lg sm:text-xl font-black text-slate-800 mb-2">
            لا يوجد أرشيف حالياً
          </h3>
          <p className="text-xs sm:text-sm font-bold text-slate-500 max-w-sm mx-auto leading-relaxed mt-2">
            يتم إنشاء الأرشيف تلقائياً عند إغلاق الدورة، مما يسهل الرجوع إلى بيانات وسجلات الطلاب التاريخية وتعديلها عند الحاجة.
          </p>
        </div>
      ) : (() => {
        const allowedCircleIds =
          activeUserRole === "teacher" ? new Set(circles.map((c) => c.id)) : null;

        const sortedArchives = sortArchivesOldestFirst(normalizedArchives);

        const yearGroupsMap = new Map<number, MonthArchive[]>();
        sortedArchives.forEach((arch) => {
          const y = getArchiveActualYear(arch);
          if (!yearGroupsMap.has(y)) yearGroupsMap.set(y, []);
          yearGroupsMap.get(y)!.push(arch);
        });

        const sortedYears = Array.from(yearGroupsMap.keys()).sort((a, b) => b - a);

        return (
          <div className="space-y-8">
            {sortedYears.map((actualYear) => {
              const yearArchives = yearGroupsMap.get(actualYear) || [];
              let sumAllScores = 0;
              let countAllMonths = 0;
              let sumAttendeesScores = 0;
              let countAttendeesMonths = 0;

              const archiveWithSummaries = yearArchives.map((archive) => {
                const archiveHijri = {
                  year: archive.trackingYear ?? getHijriParts(archive.timestamp).year,
                  month: archive.trackingMonth ?? getHijriParts(archive.timestamp).month,
                };
                const cardSummary = calculateUnifiedMonthCohortSummary({
                  year: archiveHijri.year,
                  month: archiveHijri.month,
                  archive,
                  allowedCircleIds,
                });
                if (cardSummary.totalStudentsCount > 0) {
                  sumAllScores += cardSummary.allStudentsScore;
                  countAllMonths += 1;
                }
                if (cardSummary.attendeesCount > 0) {
                  sumAttendeesScores += cardSummary.attendeesOnlyScore;
                  countAttendeesMonths += 1;
                }
                return { archive, cardSummary };
              });

              const yearAllStudentsAvg = countAllMonths > 0 ? Math.round(sumAllScores / countAllMonths) : 0;
              const yearAttendeesOnlyAvg = countAttendeesMonths > 0 ? Math.round(sumAttendeesScores / countAttendeesMonths) : 0;

              return (
                <div key={actualYear} className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-4 rounded-2xl border border-slate-100 shadow-2xs">
                    <div className="flex items-center gap-2.5">
                      <div className="p-2 bg-indigo-50 text-indigo-600 rounded-xl">
                        <Calendar size={18} />
                      </div>
                      <div>
                        <h3 className="text-base sm:text-lg font-black text-slate-800">
                          {actualYear >= 1900 ? `أرشيف عام ${actualYear}` : `أرشيف عام ${actualYear} هـ`}
                        </h3>
                        <p className="text-[11px] font-bold text-slate-400">
                          عدد الدورات المؤرشفة: {yearArchives.length}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <div className="bg-indigo-50/90 border border-indigo-100 px-3 py-1.5 rounded-xl flex flex-col items-center">
                        <span className="text-[10px] font-bold text-indigo-500 whitespace-nowrap">
                          متوسط العام (لكل الحلقة)
                        </span>
                        <span className="text-sm sm:text-base font-black text-indigo-700 font-mono">
                          {countAllMonths > 0 ? `${yearAllStudentsAvg}%` : "--"}
                        </span>
                      </div>
                      <div className="bg-emerald-50/90 border border-emerald-100 px-3 py-1.5 rounded-xl flex flex-col items-center">
                        <span className="text-[10px] font-bold text-emerald-600 whitespace-nowrap">
                          متوسط العام (للحضور فقط)
                        </span>
                        <span className="text-sm sm:text-base font-black text-emerald-700 font-mono">
                          {countAttendeesMonths > 0 ? `${yearAttendeesOnlyAvg}%` : "--"}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
                    {archiveWithSummaries.map(({ archive, cardSummary }) => {
                      const isCardLocked = isArchiveMode || activeUserRole === "teacher";
                      return (
                      <div
                        key={archive.id}
                        className="bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-5 border border-slate-100 shadow-sm hover:shadow-md transition-all relative overflow-hidden group"
                      >
                        <div className="absolute -right-6 -top-6 w-24 h-24 bg-indigo-50 rounded-full opacity-0 group-hover:opacity-100 transition-all" />

                        <div className="relative flex justify-between items-start mb-4 gap-2">
                          {editingArchiveId === archive.id && !isCardLocked ? (
                            <div className="flex items-center gap-2 w-full">
                              <input
                                type="text"
                                className="flex-1 bg-slate-50 border border-slate-200 rounded px-2 py-1 text-sm font-bold focus:border-indigo-500 outline-none"
                                value={editName}
                                onChange={(e) => setEditName(e.target.value)}
                                autoFocus
                              />
                              <button
                                onClick={() => {
                                  if (editName.trim()) {
                                    onRename(archive.id, editName.trim());
                                  }
                                  setEditingArchiveId(null);
                                }}
                                className="p-1 px-2 bg-emerald-500 text-white rounded font-bold text-xs hover:bg-emerald-600"
                              >
                                حفظ
                              </button>
                            </div>
                          ) : (
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <h3
                                  className="text-base sm:text-lg font-black text-slate-800 cursor-pointer hover:text-indigo-600 truncate"
                                  onClick={() => openArchiveHub(archive.id, "chooser")}
                                >
                                  {archive.name}
                                </h3>
                                {archive.archiveType === 'cycle' && (
                                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-800 border border-emerald-200">
                                    دورة مستقلة
                                  </span>
                                )}
                              </div>
                              {archive.startDate && archive.endDate && (
                                <p className="text-[11px] font-mono text-slate-400 mt-0.5" dir="ltr">
                                  {archive.startDate} — {archive.endDate}
                                </p>
                              )}
                            </div>
                          )}

                          {!isCardLocked && (
                            <div className="flex gap-1 justify-end shrink-0">
                              {editingArchiveId !== archive.id && (
                                <button
                                  onClick={() => {
                                    setEditingArchiveId(archive.id);
                                    setEditName(archive.name);
                                  }}
                                  className="p-1 sm:p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors"
                                >
                                  <Edit2 size={14} className="sm:w-4 sm:h-4" />
                                </button>
                              )}
                              <button
                                onClick={() => onDelete(archive.id, archive.name)}
                                className="p-1 sm:p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                              >
                                <Trash2 size={14} className="sm:w-4 sm:h-4" />
                              </button>
                            </div>
                          )}
                        </div>

                        <div
                          className="relative space-y-2 sm:space-y-3 cursor-pointer"
                          onClick={() => openArchiveHub(archive.id, "chooser")}
                        >
                          <div className="grid grid-cols-2 gap-2">
                            <div className="bg-indigo-50/80 border border-indigo-100 rounded-xl p-2 flex flex-col items-center">
                              <span className="text-[10px] font-bold text-indigo-500">لكل الحلقة</span>
                              <span className="text-sm font-black text-indigo-700 font-mono">
                                {cardSummary.totalStudentsCount > 0 ? `${cardSummary.allStudentsScore}%` : "--"}
                              </span>
                            </div>
                            <div className="bg-emerald-50/80 border border-emerald-100 rounded-xl p-2 flex flex-col items-center">
                              <span className="text-[10px] font-bold text-emerald-600">للحضور فقط</span>
                              <span className="text-sm font-black text-emerald-700 font-mono">
                                {cardSummary.attendeesCount > 0 ? `${cardSummary.attendeesOnlyScore}%` : "--"}
                              </span>
                            </div>
                          </div>
                          <div className="flex justify-between items-center text-[11px] sm:text-xs font-bold">
                            <span className="text-slate-500">مجموع الطلاب</span>
                            <span className="bg-slate-100 text-slate-800 px-2 py-1 rounded-md">
                              {archive.studentsSnapshot.length}
                            </span>
                          </div>
                          <div className="flex justify-between items-center text-[11px] sm:text-xs font-bold">
                            <span className="text-slate-500">سجلات المواظبة</span>
                            <span className="bg-slate-100 text-slate-800 px-2 py-1 rounded-md">
                              {archive.attendanceSnapshot.length}
                            </span>
                          </div>
                        </div>

                        <div className="mt-4 sm:mt-5 pt-3 sm:pt-4 border-t border-slate-100 flex flex-wrap justify-between items-center gap-2 relative">
                          {onEnterArchiveMode && (
                            <button
                              type="button"
                              data-testid={`enter-archive-mode-${archive.id}`}
                              onClick={(e) => {
                                e.stopPropagation();
                                onEnterArchiveMode(archive);
                              }}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white text-[11px] font-black shadow-2xs transition-colors cursor-pointer"
                            >
                              <Eye size={13} />
                              <span>استعراض الدورة في النظام</span>
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => openArchiveHub(archive.id, "chooser")}
                            className="inline-flex items-center gap-1 text-[11px] sm:text-xs font-bold text-slate-500 hover:text-indigo-600 cursor-pointer ms-auto"
                          >
                            <span>فتح أرشيف وكشوف الدورة</span>
                            <ChevronLeft
                              size={14}
                              className="text-slate-400 sm:w-4 sm:h-4"
                            />
                          </button>
                        </div>
                      </div>
                    );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        );
      })()}
    </motion.div>
  );
}

