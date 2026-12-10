import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  AlertTriangle,
  Check,
  Clock,
  Download,
  FileText,
  RefreshCw,
  UserCheck,
  X,
} from 'lucide-react';
import {
  AcademicCycle,
  AttendanceRecord,
  AttendanceStatus,
  Circle,
  CycleDurationMethod,
  CycleDurationPreset,
  CycleWeek,
  MonthArchive,
  SidebarCategory,
  Student,
  Teacher,
  TeacherAttendanceRecord,
} from '../../types';
import { recordStudentCircleMembershipChange } from '../../core/engines/calendar';
import {
  CircleModal,
  ConfirmDialog,
  DetailsModal,
  EditCategoryModal,
  ManageCircleModal,
  ReportCircleModal,
  ResetAttendanceModal,
  StudentStatsModal,
  TeacherDetailsModal,
  TeacherModal,
  TeacherSetupModal,
} from '../../AppComponents';
import { MoveStudentsModal } from '../../components/MoveStudentsModal';
import { CloseMonthModal } from '../../components/CloseMonthModal';
import { StudentModal } from '../../components/StudentModal';
import { CsvStudentsImportModal, BatchPerformanceReportModal } from '../../features/reports';
import { FloatingSendingTracker } from '../../components/sending-monitor/FloatingSendingTracker';
import { SystemMaintenanceGate } from '../../components/SystemMaintenanceGate';
import { VersionCheckResult } from '../../utils/versionManager';
import {
  ActiveUser,
  AppViewId,
  DeleteConfirmState,
  DownloadDataFields,
  StudentDetailsTab,
} from '../types';

export interface AppShellModalsProps {
  activeUser: ActiveUser | null;
  currentView: AppViewId;
  siteName: string;
  siteLogo: string;
  students: Student[];
  studentsToDisplay: Student[];
  teachers: Teacher[];
  circles: Circle[];
  circlesToDisplay: Circle[];
  studentRecords: AttendanceRecord[];
  allStudentRecords: AttendanceRecord[];
  teacherRecords: TeacherAttendanceRecord[];
  archives: MonthArchive[];
  attendanceDate: string;
  activeTrackingYear: number;
  activeTrackingMonth: number;
  statsPeriod: 'week' | 'month' | 'year';
  calculateStudentStats: (student: Student, period: 'daily' | 'week' | 'month' | 'year', opts?: any) => any;
  // CRUD
  addStudent: (s: any) => void;
  addMultipleStudents: (list: any[]) => void;
  updateStudent: (s: Student) => void;
  updateMultipleStudents?: (list: Student[]) => void;
  addTeacher: (t: any) => void;
  updateTeacher: (t: Teacher) => void;
  addCircle: (c: any) => void;
  updateCircle: (c: Circle) => void;
  markStudentAttendance: (date: string, studentId: string, status: AttendanceStatus, note?: string) => void;
  markTeacherAttendance: (date: string, teacherId: string, status: AttendanceStatus, note?: string) => void;
  clearStudentAttendance: (start?: string, end?: string) => void;
  clearTeacherAttendance: (start?: string, end?: string) => void;
  // Selection & modals state
  isDownloadDataModalOpen: boolean;
  setIsDownloadDataModalOpen: (v: boolean) => void;
  downloadDataFields: DownloadDataFields;
  setDownloadDataFields: (f: DownloadDataFields) => void;
  downloadDataSort: 'circle' | 'alphabet' | 'newest' | 'oldest';
  setDownloadDataSort: (s: 'circle' | 'alphabet' | 'newest' | 'oldest') => void;
  downloadDataDateFilter: 'all' | 'month' | 'custom';
  setDownloadDataDateFilter: (f: 'all' | 'month' | 'custom') => void;
  downloadDataMonth: string;
  setDownloadDataMonth: (m: string) => void;
  downloadDataFrom: string;
  setDownloadDataFrom: (d: string) => void;
  downloadDataTo: string;
  setDownloadDataTo: (d: string) => void;
  downloadDataResultText: string;
  onGenerateStudentData: () => void;
  isCustomDateModalOpen: boolean;
  setIsCustomDateModalOpen: (v: boolean) => void;
  tempDateFrom: string;
  setTempDateFrom: (d: string) => void;
  tempDateTo: string;
  setTempDateTo: (d: string) => void;
  setStudentDateFrom: (d: string) => void;
  setStudentDateTo: (d: string) => void;
  isModalOpen: boolean;
  setIsModalOpen: (v: boolean) => void;
  editingStudent: Student | null;
  preSelectedCircleId: string | null;
  setPreSelectedCircleId: (id: string | null) => void;
  isCsvImportModalOpen: boolean;
  setIsCsvImportModalOpen: (v: boolean) => void;
  isBatchStatusModalOpen: boolean;
  setIsBatchStatusModalOpen: (v: boolean) => void;
  selectedStudentsList: string[];
  onApplyBatchStatus: (status: 'regular' | 'discontinued' | 'on_leave') => void;
  editingSidebarCategory: SidebarCategory | null;
  setEditingSidebarCategory: (c: SidebarCategory | null) => void;
  sidebarCategories: SidebarCategory[];
  saveSidebarCategories: (cats: SidebarCategory[]) => void;
  isDetailsOpen: boolean;
  setIsDetailsOpen: (v: boolean) => void;
  selectedStudent: Student | null;
  setSelectedStudent: (s: Student | null) => void;
  detailsInitialTab: StudentDetailsTab;
  onOpenEditModal: (s: Student) => void;
  isTeacherDetailsOpen: boolean;
  setIsTeacherDetailsOpen: (v: boolean) => void;
  selectedTeacher: Teacher | null;
  onOpenEditTeacherModal: (t: Teacher) => void;
  isResetModalOpen: boolean;
  setIsResetModalOpen: (v: boolean) => void;
  isTeacherResetModalOpen: boolean;
  setIsTeacherResetModalOpen: (v: boolean) => void;
  isCloseMonthModalOpen: boolean;
  setIsCloseMonthModalOpen: (v: boolean) => void;
  onCloseMonth: (
    monthName: string,
    isResetOnly: boolean,
    newStartDate: string,
    newTrackingMonth: number,
    newTrackingYear: number,
  ) => void;
  isMoveStudentsModalOpen: boolean;
  setIsMoveStudentsModalOpen: (v: boolean) => void;
  moveStudentsSearch: string;
  setMoveStudentsSearch: (q: string) => void;
  moveStudentsCircleFilter: string;
  setMoveStudentsCircleFilter: (c: string) => void;
  moveModalFilteredStudents: Student[];
  selectedStudentsToMove: string[];
  setSelectedStudentsToMove: (ids: string[]) => void;
  onSelectAllToMove: () => void;
  onSelectStudentToMove: (id: string) => void;
  targetMoveCircleId: string;
  setTargetMoveCircleId: (id: string) => void;
  targetMovePeriod: string;
  setTargetMovePeriod: (p: string) => void;
  showMoveConfirmation: boolean;
  setShowMoveConfirmation: (v: boolean) => void;
  onExecuteMoveStudents: () => void;
  isTeacherModalOpen: boolean;
  setIsTeacherModalOpen: (v: boolean) => void;
  editingTeacher: Teacher | null;
  setupTeacher: Teacher | null;
  setSetupTeacher: (t: Teacher | null) => void;
  isCircleModalOpen: boolean;
  setIsCircleModalOpen: (v: boolean) => void;
  editingCircle: Circle | null;
  isManageCircleModalOpen: boolean;
  setIsManageCircleModalOpen: (v: boolean) => void;
  selectedCircle: Circle | null;
  selectedStudentStats: Student | null;
  setSelectedStudentStats: (s: Student | null) => void;
  reportCircle: Circle | null;
  setReportCircle: (c: Circle | null) => void;
  deleteConfirm: DeleteConfirmState;
  setDeleteConfirm: React.Dispatch<React.SetStateAction<DeleteConfirmState>>;
  onExecuteDelete: () => void;
  isBatchResetRecordsModalOpen: boolean;
  setIsBatchResetRecordsModalOpen: (v: boolean) => void;
  onBatchResetRecords: () => void;
  isBatchPerformanceReportModalOpen: boolean;
  setIsBatchPerformanceReportModalOpen: (v: boolean) => void;
  versionGateResult: VersionCheckResult | null;
  onRecheckVersion: () => void;
  serverSaveErrorModal: { show: boolean; message: string } | null;
  setServerSaveErrorModal: (modal: { show: boolean; message: string } | null) => void;
  onLogout: () => void;
  isArchiveMode?: boolean;
  activeCycle?: AcademicCycle | null;
  activeCycleWeeks?: CycleWeek[];
  onCloseActiveCycle?: (payload: {
    archiveName: string;
    nextCycle?: {
      name: string;
      startDate: string;
      durationMethod?: CycleDurationMethod;
      weeksCount?: number;
      durationPreset?: CycleDurationPreset;
      endDate?: string;
    };
  }) => Promise<void> | void;
  transferDate?: string;
  setTransferDate?: (d: string) => void;
}

export function AppShellModals(props: AppShellModalsProps) {
  const {
    activeUser,
    currentView,
    siteName,
    siteLogo,
    students,
    studentsToDisplay,
    teachers,
    circles,
    circlesToDisplay,
    studentRecords,
    allStudentRecords,
    teacherRecords,
    archives,
    attendanceDate,
    activeTrackingYear,
    activeTrackingMonth,
    statsPeriod,
    calculateStudentStats,
    addStudent,
    addMultipleStudents,
    updateStudent,
    addTeacher,
    updateTeacher,
    addCircle,
    updateCircle,
    markStudentAttendance,
    markTeacherAttendance,
    clearStudentAttendance,
    clearTeacherAttendance,
    isDownloadDataModalOpen,
    setIsDownloadDataModalOpen,
    downloadDataFields,
    setDownloadDataFields,
    downloadDataSort,
    setDownloadDataSort,
    downloadDataDateFilter,
    setDownloadDataDateFilter,
    downloadDataMonth,
    setDownloadDataMonth,
    downloadDataFrom,
    setDownloadDataFrom,
    downloadDataTo,
    setDownloadDataTo,
    downloadDataResultText,
    onGenerateStudentData,
    isCustomDateModalOpen,
    setIsCustomDateModalOpen,
    tempDateFrom,
    setTempDateFrom,
    tempDateTo,
    setTempDateTo,
    setStudentDateFrom,
    setStudentDateTo,
    isModalOpen,
    setIsModalOpen,
    editingStudent,
    preSelectedCircleId,
    setPreSelectedCircleId,
    isCsvImportModalOpen,
    setIsCsvImportModalOpen,
    isBatchStatusModalOpen,
    setIsBatchStatusModalOpen,
    selectedStudentsList,
    onApplyBatchStatus,
    editingSidebarCategory,
    setEditingSidebarCategory,
    sidebarCategories,
    saveSidebarCategories,
    isDetailsOpen,
    setIsDetailsOpen,
    selectedStudent,
    setSelectedStudent,
    detailsInitialTab,
    onOpenEditModal,
    isTeacherDetailsOpen,
    setIsTeacherDetailsOpen,
    selectedTeacher,
    onOpenEditTeacherModal,
    isResetModalOpen,
    setIsResetModalOpen,
    isTeacherResetModalOpen,
    setIsTeacherResetModalOpen,
    isCloseMonthModalOpen,
    setIsCloseMonthModalOpen,
    onCloseMonth,
    isMoveStudentsModalOpen,
    setIsMoveStudentsModalOpen,
    moveStudentsSearch,
    setMoveStudentsSearch,
    moveStudentsCircleFilter,
    setMoveStudentsCircleFilter,
    moveModalFilteredStudents,
    selectedStudentsToMove,
    setSelectedStudentsToMove,
    onSelectAllToMove,
    onSelectStudentToMove,
    targetMoveCircleId,
    setTargetMoveCircleId,
    targetMovePeriod,
    setTargetMovePeriod,
    showMoveConfirmation,
    setShowMoveConfirmation,
    onExecuteMoveStudents,
    isTeacherModalOpen,
    setIsTeacherModalOpen,
    editingTeacher,
    setupTeacher,
    setSetupTeacher,
    isCircleModalOpen,
    setIsCircleModalOpen,
    editingCircle,
    isManageCircleModalOpen,
    setIsManageCircleModalOpen,
    selectedCircle,
    selectedStudentStats,
    setSelectedStudentStats,
    reportCircle,
    setReportCircle,
    deleteConfirm,
    setDeleteConfirm,
    onExecuteDelete,
    isBatchResetRecordsModalOpen,
    setIsBatchResetRecordsModalOpen,
    onBatchResetRecords,
    isBatchPerformanceReportModalOpen,
    setIsBatchPerformanceReportModalOpen,
    versionGateResult,
    onRecheckVersion,
    serverSaveErrorModal,
    setServerSaveErrorModal,
    onLogout,
    isArchiveMode = false,
    activeCycle = null,
    activeCycleWeeks = [],
    onCloseActiveCycle,
    transferDate,
    setTransferDate,
  } = props;

  return (
    <>
      {/* Download Data Modal */}
      <AnimatePresence>
        {isDownloadDataModalOpen && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-slate-900/20 backdrop-blur-sm"
              onClick={() => setIsDownloadDataModalOpen(false)}
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative w-full max-w-2xl rounded-[2rem] bg-white p-6 md:p-8 shadow-xl max-h-[90vh] flex flex-col overflow-hidden"
            >
              <div className="flex items-center justify-between mb-6 shrink-0">
                <h2 className="text-xl md:text-2xl font-black text-slate-800 flex items-center gap-2">
                  <FileText className="text-indigo-600" />
                  تحميل بيانات الطلاب
                </h2>
                <button
                  onClick={() => setIsDownloadDataModalOpen(false)}
                  className="rounded-full p-2 text-slate-400 hover:bg-slate-50 hover:text-slate-600 transition-colors"
                >
                  <X size={20} />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto space-y-6 pr-2 custom-scrollbar">
                <div>
                  <h3 className="text-sm font-bold text-slate-700 mb-3 border-b border-slate-100 pb-2">
                    البيانات المطلوبة
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {(
                      [
                        ['studentData', 'بيانات الطالب (عمر، هوية، الخ)'],
                        ['absences', 'عدد الغيابات'],
                        ['lateness', 'عدد التأخير'],
                        ['excused', 'عدد الغياب بعذر'],
                        ['attendance', 'إجمالي الحضور'],
                        ['registrationDate', 'تاريخ التسجيل'],
                        ['circleName', 'اسم الحلقة'],
                        ['percentage', 'نسبة المواظبة'],
                        ['notes', 'ملاحظات الطالب'],
                      ] as const
                    ).map(([key, label]) => (
                      <label
                        key={key}
                        className="flex items-center gap-2 cursor-pointer bg-slate-50 p-2 rounded-lg border border-slate-200"
                      >
                        <input
                          type="checkbox"
                          checked={downloadDataFields[key]}
                          onChange={(e) =>
                            setDownloadDataFields({
                              ...downloadDataFields,
                              [key]: e.target.checked,
                            })
                          }
                          className="w-4 h-4 text-indigo-600 rounded border-slate-300 focus:ring-indigo-500"
                        />
                        <span className="text-sm font-bold text-slate-700">{label}</span>
                      </label>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-sm font-bold text-slate-700 mb-2">ترتيب حسب</label>
                    <select
                      value={downloadDataSort}
                      onChange={(e) => setDownloadDataSort(e.target.value as any)}
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-bold text-slate-700 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 transition-all cursor-pointer"
                    >
                      <option value="circle">اسم الحلقة</option>
                      <option value="alphabet">أبجدياً (الاسم)</option>
                      <option value="newest">من الأحدث للأقدم (تاريخ التسجيل)</option>
                      <option value="oldest">من الأقدم للأحدث (تاريخ التسجيل)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-bold text-slate-700 mb-2">
                      نطاق التاريخ (للحضور والملاحظات)
                    </label>
                    <select
                      value={downloadDataDateFilter}
                      onChange={(e) => setDownloadDataDateFilter(e.target.value as any)}
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-bold text-slate-700 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 transition-all cursor-pointer"
                    >
                      <option value="all">كل الأوقات</option>
                      <option value="month">شهر معين</option>
                      <option value="custom">مخصص</option>
                    </select>
                  </div>
                </div>

                {downloadDataDateFilter === 'month' && (
                  <div>
                    <label className="block text-sm font-bold text-slate-700 mb-1.5">الشهر</label>
                    <input
                      type="month"
                      value={downloadDataMonth}
                      onChange={(e) => setDownloadDataMonth(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2 text-sm font-bold text-slate-700 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 transition-all"
                    />
                  </div>
                )}

                {downloadDataDateFilter === 'custom' && (
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-bold text-slate-700 mb-1.5">من تاريخ</label>
                      <input
                        type="date"
                        value={downloadDataFrom}
                        onChange={(e) => setDownloadDataFrom(e.target.value)}
                        className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2 text-sm font-bold text-slate-700 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 transition-all"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-bold text-slate-700 mb-1.5">إلى تاريخ</label>
                      <input
                        type="date"
                        value={downloadDataTo}
                        onChange={(e) => setDownloadDataTo(e.target.value)}
                        className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2 text-sm font-bold text-slate-700 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 transition-all"
                      />
                    </div>
                  </div>
                )}

                <button
                  onClick={onGenerateStudentData}
                  className="w-full py-3 px-4 bg-indigo-600 text-white rounded-xl font-bold hover:bg-indigo-700 transition-colors mt-4 flex items-center justify-center gap-2"
                >
                  <RefreshCw size={16} />
                  استخراج البيانات
                </button>

                {downloadDataResultText && (
                  <div className="mt-6">
                    <div className="flex items-center justify-between mb-2">
                      <h3 className="text-sm font-bold text-slate-700">النتيجة:</h3>
                      <div className="flex gap-2">
                        <button
                          onClick={() => {
                            navigator.clipboard.writeText(downloadDataResultText);
                            alert('تم النسخ بنجاح!');
                          }}
                          className="px-3 py-1.5 bg-slate-100 text-slate-700 rounded-lg text-xs font-bold hover:bg-slate-200 transition-colors flex items-center gap-1"
                        >
                          <FileText size={14} />
                          نسخ النص
                        </button>
                        <button
                          onClick={() => {
                            const blob = new Blob([downloadDataResultText], {
                              type: 'text/plain;charset=utf-8',
                            });
                            const url = URL.createObjectURL(blob);
                            const link = document.createElement('a');
                            link.href = url;
                            link.download = 'بيانات_الطلاب.txt';
                            link.click();
                            URL.revokeObjectURL(url);
                          }}
                          className="px-3 py-1.5 bg-emerald-50 text-emerald-700 rounded-lg text-xs font-bold hover:bg-emerald-100 transition-colors flex items-center gap-1"
                        >
                          <Download size={14} />
                          تحميل ملف
                        </button>
                      </div>
                    </div>
                    <pre className="w-full h-64 p-4 rounded-xl border border-slate-200 bg-slate-50 text-sm font-mono text-slate-700 overflow-y-auto whitespace-pre-wrap">
                      {downloadDataResultText}
                    </pre>
                  </div>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Custom Date Filter Modal */}
      <AnimatePresence>
        {isCustomDateModalOpen && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-slate-900/20 backdrop-blur-sm"
              onClick={() => setIsCustomDateModalOpen(false)}
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative w-full max-w-sm rounded-[2rem] bg-white p-6 shadow-xl"
            >
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-black text-slate-800">تحديد فترة مخصصة</h2>
                <button
                  onClick={() => setIsCustomDateModalOpen(false)}
                  className="rounded-full p-2 text-slate-400 hover:bg-slate-50 hover:text-slate-600 transition-colors"
                >
                  <X size={20} />
                </button>
              </div>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-bold text-slate-700 mb-1.5">من تاريخ</label>
                  <input
                    type="date"
                    value={tempDateFrom}
                    onChange={(e) => setTempDateFrom(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-bold text-slate-700 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 transition-all"
                  />
                </div>
                <div>
                  <label className="block text-sm font-bold text-slate-700 mb-1.5">إلى تاريخ</label>
                  <input
                    type="date"
                    value={tempDateTo}
                    onChange={(e) => setTempDateTo(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-bold text-slate-700 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 transition-all"
                  />
                </div>
                <button
                  onClick={() => {
                    setStudentDateFrom(tempDateFrom);
                    setStudentDateTo(tempDateTo);
                    setIsCustomDateModalOpen(false);
                  }}
                  className="w-full py-3 px-4 bg-indigo-600 text-white rounded-xl font-bold hover:bg-indigo-700 transition-colors mt-2"
                >
                  حفظ
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Edit/Add Student Modal */}
      <AnimatePresence>
        {isModalOpen && !isArchiveMode && (
          <StudentModal
            student={editingStudent}
            circles={circles}
            onClose={() => {
              setIsModalOpen(false);
              setPreSelectedCircleId(null);
            }}
            onSave={(data) => {
              if (isArchiveMode) return;
              const targetCircleId = data.circleId || preSelectedCircleId;
              const targetCircle = circles.find((c) => c.id === targetCircleId);
              const periodToSet = targetCircle ? targetCircle.period || 'عصر' : undefined;

              if (editingStudent) {
                const updatedData = { ...editingStudent, ...data } as Student;
                if (targetCircleId !== editingStudent.circleId && periodToSet) {
                  updatedData.period = periodToSet;
                }
                updateStudent(updatedData);
              } else {
                if (activeUser?.role === 'teacher') {
                  console.warn('Unauthorized: Teachers cannot add students');
                  return;
                }
                const newData = { ...data, circleId: targetCircleId } as any;
                if (periodToSet) newData.period = periodToSet;
                addStudent(newData);
              }
              setIsModalOpen(false);
              setPreSelectedCircleId(null);
            }}
          />
        )}
      </AnimatePresence>

      {/* CSV Students Import Modal */}
      <AnimatePresence>
        {isCsvImportModalOpen && !isArchiveMode && (
          <CsvStudentsImportModal
            isOpen={isCsvImportModalOpen}
            onClose={() => setIsCsvImportModalOpen(false)}
            existingStudents={students}
            defaultComplexId="moga_mtnslh14_3yzr_3610fdce"
            onImportSuccess={(createdList) => {
              if (isArchiveMode) return;
              addMultipleStudents(createdList);
            }}
          />
        )}
      </AnimatePresence>

      {/* Batch Student Status Modal */}
      <AnimatePresence>
        {isBatchStatusModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              className="w-full max-w-md bg-white rounded-3xl shadow-2xl border border-slate-100 overflow-hidden"
              dir="rtl"
            >
              <div className="p-5 bg-gradient-to-r from-purple-600 to-indigo-600 text-white flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-white/20 rounded-2xl backdrop-blur-md">
                    <UserCheck size={22} className="text-white" />
                  </div>
                  <div>
                    <h3 className="text-base font-black">تحديد حالة الطالب</h3>
                    <p className="text-[11px] text-purple-100 font-bold">
                      تطبيق الحالة على ({selectedStudentsList.length}) من الطلاب المحددين
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setIsBatchStatusModalOpen(false)}
                  className="p-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer"
                >
                  <X size={18} />
                </button>
              </div>

              <div className="p-5 space-y-3">
                <button
                  onClick={() => onApplyBatchStatus('regular')}
                  className="w-full text-right p-4 rounded-2xl border-2 border-slate-100 hover:border-emerald-500 hover:bg-emerald-50/40 transition-all flex items-start gap-3 cursor-pointer group"
                >
                  <div className="w-5 h-5 rounded-full bg-emerald-500 flex items-center justify-center text-white shrink-0 mt-0.5 shadow-sm shadow-emerald-200">
                    <Check size={12} strokeWidth={3} />
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <span className="font-extrabold text-sm text-slate-800 group-hover:text-emerald-800">
                        منتظم
                      </span>
                      <span className="text-[10px] font-black px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-700">
                        طبيعي ومستمر
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 font-semibold mt-1 leading-relaxed">
                      الحالة الطبيعية. يظل الطالب في حلقته وجداوله وإحصاءاته وتُحتسب كافة التقييمات كالمعتاد.
                    </p>
                  </div>
                </button>

                <button
                  onClick={() => onApplyBatchStatus('discontinued')}
                  className="w-full text-right p-4 rounded-2xl border-2 border-slate-100 hover:border-rose-500 hover:bg-rose-50/40 transition-all flex items-start gap-3 cursor-pointer group"
                >
                  <div className="w-5 h-5 rounded-full bg-rose-500 flex items-center justify-center text-white shrink-0 mt-0.5 shadow-sm shadow-rose-200">
                    <X size={12} strokeWidth={3} />
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <span className="font-extrabold text-sm text-slate-800 group-hover:text-rose-800">
                        منقطع
                      </span>
                      <span className="text-[10px] font-black px-2 py-0.5 rounded-md bg-rose-100 text-rose-700">
                        سحب فوري من الحلقة
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 font-semibold mt-1 leading-relaxed">
                      يسحب النظام الطالب فوراً من حلقته بحيث لا يؤثر على نسب الحضور وإحصاءات الرصد والإنجاز الخاصة
                      بالحلقة.
                    </p>
                  </div>
                </button>

                <button
                  onClick={() => onApplyBatchStatus('on_leave')}
                  className="w-full text-right p-4 rounded-2xl border-2 border-slate-100 hover:border-amber-500 hover:bg-amber-50/40 transition-all flex items-start gap-3 cursor-pointer group"
                >
                  <div className="w-5 h-5 rounded-full bg-amber-500 flex items-center justify-center text-white shrink-0 mt-0.5 shadow-sm shadow-amber-200">
                    <Clock size={12} strokeWidth={3} />
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <span className="font-extrabold text-sm text-slate-800 group-hover:text-amber-800">
                        في إجازة
                      </span>
                      <span className="text-[10px] font-black px-2 py-0.5 rounded-md bg-amber-100 text-amber-700">
                        احتساب الغياب بعذر
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 font-semibold mt-1 leading-relaxed">
                      أي يوم غياب من تاريخ تعيين هذه الحالة وحتى إزالتها يُحتسب تلقائياً كـ «غياب بعذر» في السجلات.
                    </p>
                  </div>
                </button>
              </div>

              <div className="p-4 bg-slate-50 border-t border-slate-100 flex items-center justify-end">
                <button
                  onClick={() => setIsBatchStatusModalOpen(false)}
                  className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-200 rounded-xl transition-colors cursor-pointer"
                >
                  إلغاء
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Edit Sidebar Category Modal */}
      <AnimatePresence>
        {editingSidebarCategory && (
          <EditCategoryModal
            category={editingSidebarCategory}
            categories={sidebarCategories}
            onClose={() => setEditingSidebarCategory(null)}
            onSave={(newCats) => {
              saveSidebarCategories(newCats);
              setEditingSidebarCategory(null);
            }}
          />
        )}
      </AnimatePresence>

      {/* Student Details Modal */}
      <AnimatePresence>
        {isDetailsOpen && selectedStudent && (
          <DetailsModal
            students={students}
            student={selectedStudent}
            records={allStudentRecords}
            circles={circles}
            teachers={teachers}
            markAttendance={isArchiveMode ? () => {} : markStudentAttendance}
            initialTab={detailsInitialTab as any}
            activeTrackingYear={activeTrackingYear}
            activeTrackingMonth={activeTrackingMonth}
            cycleWeeks={activeCycleWeeks}
            isReadOnly={isArchiveMode}
            onUpdateStudent={(s) => {
              if (isArchiveMode) return;
              updateStudent(s);
              setSelectedStudent(s);
            }}
            onUpdateMultipleStudents={(updatedList) => {
              if (isArchiveMode || !props.updateMultipleStudents) return;
              props.updateMultipleStudents(updatedList);
              const updatedCurrent = updatedList.find(
                (u) => u.id === selectedStudent.id,
              );
              if (updatedCurrent) {
                setSelectedStudent(updatedCurrent);
              }
            }}
            onClose={() => setIsDetailsOpen(false)}
            onEdit={() => {
              if (isArchiveMode) return;
              setIsDetailsOpen(false);
              onOpenEditModal(selectedStudent);
            }}
            hideEditBtn={Boolean(isArchiveMode || (selectedCircle && currentView === 'dashboard'))}
            activeUserRole={activeUser?.role as any}
          />
        )}
      </AnimatePresence>

      {/* Teacher Details Modal */}
      <AnimatePresence>
        {isTeacherDetailsOpen && selectedTeacher && (
          <TeacherDetailsModal
            teacher={selectedTeacher}
            records={teacherRecords}
            markAttendance={markTeacherAttendance}
            onClose={() => setIsTeacherDetailsOpen(false)}
            onEdit={() => {
              setIsTeacherDetailsOpen(false);
              onOpenEditTeacherModal(selectedTeacher);
            }}
            onUpdateTeacher={updateTeacher}
            activeTrackingYear={activeTrackingYear}
            activeTrackingMonth={activeTrackingMonth}
          />
        )}
      </AnimatePresence>

      {/* Reset Student Attendance Modal */}
      <AnimatePresence>
        {isResetModalOpen && (
          <ResetAttendanceModal
            currentDate={attendanceDate}
            onClose={() => setIsResetModalOpen(false)}
            onReset={(start, end) => {
              clearStudentAttendance(start, end);
              setIsResetModalOpen(false);
            }}
          />
        )}
      </AnimatePresence>

      {/* Reset Teacher Attendance Modal */}
      <AnimatePresence>
        {isTeacherResetModalOpen && (
          <ResetAttendanceModal
            currentDate={attendanceDate}
            onClose={() => setIsTeacherResetModalOpen(false)}
            onReset={(start, end) => {
              clearTeacherAttendance(start, end);
              setIsTeacherResetModalOpen(false);
            }}
          />
        )}
      </AnimatePresence>

      {/* Close Month / Cycle Modal */}
      <AnimatePresence>
        {isCloseMonthModalOpen && !isArchiveMode && (
          <CloseMonthModal
            onClose={() => setIsCloseMonthModalOpen(false)}
            onConfirm={(monthName, isResetOnly, newStartDate, newTrackingMonth, newTrackingYear) => {
              if (isArchiveMode) return;
              onCloseMonth(monthName, isResetOnly, newStartDate, newTrackingMonth, newTrackingYear);
            }}
            currentTrackingMonth={activeTrackingMonth}
            currentTrackingYear={activeTrackingYear}
            activeCycle={activeCycle}
            onCloseActiveCycle={onCloseActiveCycle}
          />
        )}
      </AnimatePresence>

      {/* Move Students Modal */}
      {isMoveStudentsModalOpen && !isArchiveMode && (
        <MoveStudentsModal
          isOpen={isMoveStudentsModalOpen}
          onClose={() => setIsMoveStudentsModalOpen(false)}
          search={moveStudentsSearch}
          setSearch={setMoveStudentsSearch}
          circleFilter={moveStudentsCircleFilter}
          setCircleFilter={setMoveStudentsCircleFilter}
          circles={circles}
          filteredStudents={moveModalFilteredStudents}
          selectedStudents={selectedStudentsToMove}
          setSelectedStudents={setSelectedStudentsToMove}
          handleSelectAll={onSelectAllToMove}
          handleSelectStudent={onSelectStudentToMove}
          targetCircleId={targetMoveCircleId}
          setTargetCircleId={setTargetMoveCircleId}
          targetPeriod={targetMovePeriod}
          setTargetPeriod={setTargetMovePeriod}
          transferDate={transferDate}
          setTransferDate={setTransferDate}
          onConfirm={() => {
            if (isArchiveMode || selectedStudentsToMove.length === 0 || !targetMoveCircleId) return;
            setShowMoveConfirmation(true);
          }}
        />
      )}

      {/* Move Students Confirmation Modal */}
      <AnimatePresence>
        {showMoveConfirmation && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm"
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-3xl shadow-2xl p-6 sm:p-8 w-full max-w-md text-center"
            >
              <div className="w-20 h-20 bg-amber-100 text-amber-500 rounded-full flex items-center justify-center mx-auto mb-6">
                <RefreshCw size={32} />
              </div>
              <h3 className="text-2xl font-black text-slate-800 mb-2">تأكيد نقل الطلاب</h3>
              <p className="text-slate-500 font-medium mb-8 leading-relaxed">
                هل أنت متأكد من نقل عدد{' '}
                <strong className="text-indigo-600 mx-1">{selectedStudentsToMove.length}</strong> طلاب
                إلى{' '}
                <strong className="text-indigo-600 mx-1">
                  {targetMoveCircleId === 'none'
                    ? 'غير مسجل بحلقة'
                    : circles.find((c) => c.id === targetMoveCircleId)?.name}
                </strong>
                ؟
              </p>
              <div className="flex gap-3">
                <button
                  onClick={() => setShowMoveConfirmation(false)}
                  className="flex-1 px-4 py-3 bg-slate-100 text-slate-700 rounded-xl text-sm font-bold hover:bg-slate-200 transition-colors"
                >
                  تراجع
                </button>
                <button
                  onClick={onExecuteMoveStudents}
                  className="flex-1 px-4 py-3 bg-amber-500 text-white rounded-xl text-sm font-bold shadow-sm shadow-amber-200 hover:bg-amber-600 transition-colors"
                >
                  نعم، تأكيد النقل
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Teacher Modal */}
      <AnimatePresence>
        {isTeacherModalOpen && !isArchiveMode && (
          <TeacherModal
            teacher={editingTeacher}
            existingTeachers={teachers}
            onClose={() => setIsTeacherModalOpen(false)}
            onSave={(data) => {
              if (isArchiveMode) return;
              if (editingTeacher) {
                updateTeacher({ ...editingTeacher, ...data } as Teacher);
              } else {
                addTeacher(data as any);
              }
              setIsTeacherModalOpen(false);
            }}
          />
        )}
      </AnimatePresence>

      {/* Teacher Setup Modal */}
      <AnimatePresence>
        {setupTeacher && !isArchiveMode && (
          <TeacherSetupModal
            teacher={setupTeacher}
            onClose={() => setSetupTeacher(null)}
            onAccountSaved={(updated) => {
              if (isArchiveMode) return;
              updateTeacher(updated);
            }}
          />
        )}
      </AnimatePresence>

      {/* Circle Modal */}
      <AnimatePresence>
        {isCircleModalOpen && !isArchiveMode && (
          <CircleModal
            circles={circlesToDisplay}
            circle={editingCircle}
            onClose={() => setIsCircleModalOpen(false)}
            onSave={(data) => {
              if (isArchiveMode) return;
              if (editingCircle) {
                const updatedCircle = { ...editingCircle, ...data } as Circle;
                updateCircle(updatedCircle);
                if (updatedCircle.period) {
                  const circleStudents = students.filter((s) => s.circleId === updatedCircle.id);
                  circleStudents.forEach((s) => {
                    if (s.period !== updatedCircle.period) {
                      updateStudent({ ...s, period: updatedCircle.period });
                    }
                  });
                }
              } else {
                addCircle(data as any);
              }
              setIsCircleModalOpen(false);
            }}
          />
        )}
      </AnimatePresence>

      {/* Manage Circle Modal */}
      <AnimatePresence>
        {isManageCircleModalOpen && selectedCircle && !isArchiveMode && (
          <ManageCircleModal
            circle={selectedCircle}
            teachers={teachers}
            students={students}
            circles={circles}
            onClose={() => setIsManageCircleModalOpen(false)}
            onSave={(teacherId, studentIds) => {
              if (isArchiveMode) return;
              updateCircle({ ...selectedCircle, teacherId });

              const todayIso = new Date().toISOString().split('T')[0];
              const currentStudentsInCircle = students.filter(
                (s) => s.circleId === selectedCircle.id,
              );
              currentStudentsInCircle.forEach((s) => {
                if (!studentIds.includes(s.id)) {
                  const patch = recordStudentCircleMembershipChange(s, undefined, {
                    previousCircleName: selectedCircle.name,
                    changeDate: todayIso,
                    reason: 'transfer',
                  });
                  updateStudent({
                    ...s,
                    ...patch,
                  });
                }
              });

              students.forEach((s) => {
                if (studentIds.includes(s.id) && s.circleId !== selectedCircle.id) {
                  const prevCircleName = s.circleId
                    ? circles.find((c) => c.id === s.circleId)?.name
                    : undefined;
                  const patch = recordStudentCircleMembershipChange(s, selectedCircle.id, {
                    nextCircleName: selectedCircle.name,
                    previousCircleName: prevCircleName,
                    nextPeriod: selectedCircle.period || s.period || 'عصر',
                    changeDate: todayIso,
                    reason: 'transfer',
                  });
                  updateStudent({
                    ...s,
                    ...patch,
                  });
                }
              });

              setIsManageCircleModalOpen(false);
            }}
          />
        )}
      </AnimatePresence>

      {/* Student Stats Modal */}
      <AnimatePresence>
        {selectedStudentStats && (
          <StudentStatsModal
            students={students}
            student={selectedStudentStats}
            circles={circles}
            attendanceRecords={allStudentRecords}
            archives={archives}
            period={statsPeriod}
            onClose={() => setSelectedStudentStats(null)}
            activeTrackingYear={activeTrackingYear}
            activeTrackingMonth={activeTrackingMonth}
          />
        )}
      </AnimatePresence>

      {/* Circle Report Modal */}
      <AnimatePresence>
        {reportCircle && (
          <ReportCircleModal
            circle={reportCircle}
            students={students}
            records={studentRecords}
            onClose={() => setReportCircle(null)}
          />
        )}
      </AnimatePresence>

      {/* Delete Confirmation */}
      <ConfirmDialog
        isOpen={deleteConfirm.show}
        onClose={() => setDeleteConfirm((prev) => ({ ...prev, show: false }))}
        onConfirm={onExecuteDelete}
        title={deleteConfirm.title}
        message={deleteConfirm.message}
        confirmText="تأكيد الحذف"
        type="danger"
      />

      {/* Batch Reset Records Confirmation */}
      <ConfirmDialog
        isOpen={isBatchResetRecordsModalOpen}
        onClose={() => setIsBatchResetRecordsModalOpen(false)}
        onConfirm={onBatchResetRecords}
        title="تأكيد تصفير سجلات الشهر للطلاب المحددين"
        message={`هل أنت متأكد من تصفير كافة سجلات الحفظ والتراكمي والمراجعة لـ (${selectedStudentsList.length}) طالب محدد للشهر الأكاديمي الحالي؟ سيتم مسح بيانات الرصد اليومية للشهر الحالي فقط دون التأثير على أي بيانات مؤرشفة.`}
        confirmText="نعم، قم بتصفير السجلات"
        type="danger"
      />

      {/* Batch Performance Report Modal */}
      {isBatchPerformanceReportModalOpen && (
        <BatchPerformanceReportModal
          isOpen={isBatchPerformanceReportModalOpen}
          onClose={() => setIsBatchPerformanceReportModalOpen(false)}
          selectedStudents={studentsToDisplay.filter((s) => selectedStudentsList.includes(s.id))}
          circles={circlesToDisplay}
          teachers={teachers}
          attendanceRecords={studentRecords}
          activeTrackingYear={activeTrackingYear}
          activeTrackingMonth={activeTrackingMonth}
          siteName={siteName}
          siteLogo={siteLogo}
          calculateStudentStats={calculateStudentStats}
        />
      )}

      {/* Version Maintenance Gate */}
      {versionGateResult &&
        (versionGateResult.status === 'update_required' ||
          versionGateResult.status === 'heartbeat_expired') && (
          <SystemMaintenanceGate checkResult={versionGateResult} onRecheck={onRecheckVersion} />
        )}

      {/* Server Save Error Overlay */}
      {serverSaveErrorModal?.show && (
        <div
          className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
          dir="rtl"
        >
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border-2 border-rose-500 text-center space-y-4 animate-in fade-in zoom-in-95 duration-150">
            <div className="w-16 h-16 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center mx-auto">
              <AlertTriangle size={34} />
            </div>
            <h3 className="text-lg font-black text-rose-800">تنبيه: تعذر حفظ البيانات بالخادم!</h3>
            <p className="text-sm font-bold text-slate-700 leading-relaxed whitespace-pre-line">
              {serverSaveErrorModal.message}
            </p>
            <button
              type="button"
              onClick={() => {
                setServerSaveErrorModal(null);
                onLogout();
              }}
              className="w-full py-3 px-4 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-black text-sm shadow-md transition-all cursor-pointer"
            >
              تسجيل الخروج وإعادة الدخول الآن
            </button>
          </div>
        </div>
      )}

      <FloatingSendingTracker />
    </>
  );
}
