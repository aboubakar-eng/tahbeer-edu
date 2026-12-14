import React from 'react';
import {
  ArrowRightLeft,
  Calendar,
  CheckCircle2,
  CheckSquare,
  ChevronDown,
  ChevronUp,
  Download,
  Edit,
  Eye,
  FileSpreadsheet,
  FileText,
  Filter,
  Search,
  Trash2,
  UserCheck,
  UserMinus,
  Users,
  X,
  Compass,
} from 'lucide-react';
import { AcademicCycle, Circle, CycleWeek, Student, Teacher } from '../../types';
import { getCycleWeeksCount } from '../../core/engines/calendar';
import { hasConfiguredSmartPlan } from '../../core/engines/quran';
import { ActionButton, TeachersListView } from '../../AppComponents';
import { ConfirmLinkSiblingsModal } from '../../features/students/components/SiblingManagement';
import { ActiveUser, AppViewId, StudentDetailsTab } from '../types';

export interface StudentsAndTeachersDirectoryViewProps {
  currentView: 'teachers' | 'students' | 'studentTracking';
  activeUser: ActiveUser | null;
  students: Student[];
  studentsToDisplay: Student[];
  filteredStudents: Student[];
  studentsLoading: boolean;
  teachers: Teacher[];
  filteredTeachers: Teacher[];
  teachersLoading: boolean;
  circles: Circle[];
  activeTrackingMonth: number;
  activeTrackingYear: number;
  onChangeTrackingMonth: (month: number) => void;
  onChangeTrackingYear: (year: number) => void;
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  showStudentFilters: boolean;
  setShowStudentFilters: React.Dispatch<React.SetStateAction<boolean>>;
  studentCircleFilter: string;
  setStudentCircleFilter: (v: string) => void;
  studentAttendanceFilter: string;
  setStudentAttendanceFilter: (v: string) => void;
  studentStatusFilter: string;
  setStudentStatusFilter: (v: string) => void;
  studentVerificationFilter: string;
  setStudentVerificationFilter: (v: string) => void;
  studentRegistrationFilter: string;
  setStudentRegistrationFilter: (v: string) => void;
  studentDateFrom: string;
  studentDateTo: string;
  studentIsNewFilter: boolean;
  setStudentIsNewFilter: (v: boolean) => void;
  onClearAllFilters: () => void;
  onOpenCustomDateModal: () => void;
  isSelectionMode: boolean;
  setIsSelectionMode: (v: boolean) => void;
  selectedStudentsList: string[];
  setSelectedStudentsList: (ids: string[]) => void;
  onSelectAllStudents: () => void;
  onOpenMoveStudents: () => void;
  onOpenCsvImport: () => void;
  onOpenBatchPerformanceReport: () => void;
  onOpenDownloadDataModal: () => void;
  onDownloadSelected: () => void;
  onOpenBatchStatusModal: () => void;
  onLinkSiblings: () => void;
  onUnlinkSiblings: () => void;
  onRemoveNewBadge: () => void;
  onOpenBatchResetRecordsModal: () => void;
  batchStatusNotice: string | null;
  setBatchStatusNotice: (notice: string | null) => void;
  onSelectStudentForTracking: (student: Student) => void;
  onOpenCurriculumSetup?: (student: Student) => void;
  onOpenStudentDetails: (student: Student, tab?: StudentDetailsTab) => void;
  onEditStudent: (student: Student) => void;
  onConfirmDelete: (type: 'circle' | 'student' | 'teacher' | 'archive', id: string, name: string) => void;
  onEditTeacher: (teacher: Teacher) => void;
  onShowTeacherDetails: (teacher: Teacher) => void;
  onSetupTeacherAccount: (teacher: Teacher) => void;
  onDeleteTeacherAccount: (id: string, bypass?: boolean, username?: string, email?: string) => void;
  setCurrentView: (view: AppViewId) => void;
  isReadOnlyArchive?: boolean;
  activeCycle?: AcademicCycle | null;
  activeCycleWeeks?: CycleWeek[];
  onOpenCyclesManagement?: () => void;
}

export function StudentsAndTeachersDirectoryView(props: StudentsAndTeachersDirectoryViewProps) {
  const {
    currentView,
    activeUser,
    students,
    studentsToDisplay,
    filteredStudents,
    studentsLoading,
    teachers,
    filteredTeachers,
    teachersLoading,
    circles,
    activeTrackingMonth,
    activeTrackingYear,
    onChangeTrackingMonth,
    onChangeTrackingYear,
    searchQuery,
    setSearchQuery,
    showStudentFilters,
    setShowStudentFilters,
    studentCircleFilter,
    setStudentCircleFilter,
    studentAttendanceFilter,
    setStudentAttendanceFilter,
    studentStatusFilter,
    setStudentStatusFilter,
    studentVerificationFilter,
    setStudentVerificationFilter,
    studentRegistrationFilter,
    setStudentRegistrationFilter,
    studentDateFrom,
    studentDateTo,
    studentIsNewFilter,
    setStudentIsNewFilter,
    onClearAllFilters,
    onOpenCustomDateModal,
    isSelectionMode,
    setIsSelectionMode,
    selectedStudentsList,
    setSelectedStudentsList,
    onSelectAllStudents,
    onOpenMoveStudents,
    onOpenCsvImport,
    onOpenBatchPerformanceReport,
    onOpenDownloadDataModal,
    onDownloadSelected,
    onOpenBatchStatusModal,
    onLinkSiblings,
    onUnlinkSiblings,
    onRemoveNewBadge,
    onOpenBatchResetRecordsModal,
    batchStatusNotice,
    setBatchStatusNotice,
    onSelectStudentForTracking,
    onOpenCurriculumSetup,
    onOpenStudentDetails,
    onEditStudent,
    onConfirmDelete,
    onEditTeacher,
    onShowTeacherDetails,
    onSetupTeacherAccount,
    onDeleteTeacherAccount,
    isReadOnlyArchive = false,
    activeCycle = null,
    activeCycleWeeks = [],
    onOpenCyclesManagement,
  } = props;

  const [isConfirmLinkSiblingsOpen, setIsConfirmLinkSiblingsOpen] = React.useState(false);

  const selectedStudentObjects = React.useMemo(
    () => students.filter((s) => selectedStudentsList.includes(s.id)),
    [students, selectedStudentsList],
  );

  const activeFiltersCount =
    (studentCircleFilter !== 'all' ? 1 : 0) +
    (studentAttendanceFilter !== 'all' ? 1 : 0) +
    (studentStatusFilter !== 'all' ? 1 : 0) +
    (studentVerificationFilter !== 'all' ? 1 : 0) +
    (studentRegistrationFilter !== 'all' ? 1 : 0) +
    (studentIsNewFilter ? 1 : 0);

  return (
    <div className="space-y-4">
      {currentView === 'studentTracking' && (
        <div
          className="flex flex-col sm:flex-row items-center justify-between gap-4 p-4 sm:p-5 bg-gradient-to-r from-emerald-50/60 to-slate-50/70 rounded-2xl border border-emerald-200/70 shadow-2xs"
          dir="rtl"
        >
          <div className="flex items-center gap-3 w-full sm:w-auto">
            <div className="h-10 w-10 rounded-xl bg-[#064E3B]/10 flex items-center justify-center text-[#064E3B] shrink-0">
              <Calendar size={20} />
            </div>
            <div>
              <h4 className="font-black text-slate-800 text-sm">
                {activeCycle ? activeCycle.name : 'الدورة الأكاديمية النشطة حالياً'}
              </h4>
              <p className="text-xs text-slate-500 font-bold">
                {activeCycle ? (
                  <>
                    من <span className="font-mono tabular-nums" dir="ltr">{activeCycle.startDate}</span> إلى{' '}
                    <span className="font-mono tabular-nums" dir="ltr">{activeCycle.endDate}</span> •{' '}
                    <span className="font-mono tabular-nums">
                      {activeCycleWeeks.length || getCycleWeeksCount(activeCycle)}
                    </span>{' '}
                    أسابيع
                  </>
                ) : (
                  'لا توجد دورة نشطة حالياً — أنشئ دورة لربط الأسابيع والرصد'
                )}
              </p>
            </div>
          </div>
          {!isReadOnlyArchive && activeUser?.role !== 'teacher' && onOpenCyclesManagement && (
            <button
              type="button"
              onClick={onOpenCyclesManagement}
              className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-white px-3.5 py-2 text-xs font-extrabold text-[#064E3B] hover:bg-emerald-50 transition-colors cursor-pointer shrink-0"
            >
              <Calendar size={14} />
              <span>{activeCycle ? 'إدارة الدورة' : 'إنشاء دورة'}</span>
            </button>
          )}
        </div>
      )}

      {/* Search, Filters & Actions Compact Toolbar */}
      <div className="rounded-2xl border border-slate-200 bg-white shadow-xs overflow-hidden mb-3 lg:mb-4">
        <div className="p-2.5 sm:px-3.5 sm:py-2.5 flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-2.5 bg-white">
          <div className="flex items-center gap-2 flex-1 min-w-0">
            <div className="relative flex-1 max-w-md min-w-[140px]">
              <Search
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
                size={16}
              />
              <input
                type="search"
                placeholder={
                  currentView === 'teachers'
                    ? 'البحث عن معلم (اسم، تخصص، هوية)...'
                    : 'بحث بالاسم، المسلسل، أو الهوية...'
                }
                className="w-full rounded-xl border border-slate-200 bg-slate-50/60 focus:bg-white py-1.5 sm:py-2 pr-9 pl-3 text-xs sm:text-sm outline-none transition-all placeholder:text-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>

            {currentView === 'students' && (
              <button
                type="button"
                onClick={() => setShowStudentFilters((prev) => !prev)}
                className={`inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 sm:py-2 rounded-xl border text-xs font-bold transition-all cursor-pointer shrink-0 ${
                  showStudentFilters || activeFiltersCount > 0
                    ? 'bg-indigo-600 text-white border-indigo-600 shadow-2xs'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                }`}
                title="إظهار / إخفاء الفلاتر"
              >
                <Filter size={14} />
                <span>الفلاتر</span>
                {activeFiltersCount > 0 && (
                  <span className="inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full bg-amber-400 text-slate-950 text-[10px] font-black leading-none">
                    {activeFiltersCount}
                  </span>
                )}
                {showStudentFilters ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
              </button>
            )}

            <div className="inline-flex items-center gap-1.5 px-2.5 py-1.5 bg-slate-100/80 text-slate-700 rounded-xl border border-slate-200/70 whitespace-nowrap shrink-0">
              <span className="text-[11px] font-bold text-slate-500">
                {currentView === 'students' && filteredStudents.length !== studentsToDisplay.length
                  ? 'المعروض:'
                  : 'الإجمالي:'}
              </span>
              <span className="text-xs sm:text-sm font-black text-indigo-700">
                {currentView === 'teachers'
                  ? teachers.length
                  : filteredStudents.length !== studentsToDisplay.length
                    ? `${filteredStudents.length} / ${studentsToDisplay.length}`
                    : studentsToDisplay.length}
              </span>
            </div>
          </div>

          {currentView === 'students' && activeUser?.role !== 'teacher' && !isReadOnlyArchive && (
            <div className="flex items-center flex-wrap gap-1.5 justify-end shrink-0 pt-1 lg:pt-0 border-t border-slate-100 lg:border-t-0">
              {!isSelectionMode ? (
                <button
                  type="button"
                  onClick={() => setIsSelectionMode(true)}
                  className="inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 bg-white border border-slate-200 text-slate-700 rounded-lg text-xs font-bold shadow-2xs hover:bg-slate-50 hover:border-slate-300 transition-all cursor-pointer active:scale-95"
                >
                  <CheckSquare size={14} className="text-indigo-600" />
                  <span>تحديد متعدد</span>
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={onSelectAllStudents}
                    className={`inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 border rounded-lg text-xs font-black shadow-2xs transition-all cursor-pointer active:scale-95 ${
                      selectedStudentsList.length === filteredStudents.length && filteredStudents.length > 0
                        ? 'bg-indigo-600 text-white border-indigo-700'
                        : 'bg-indigo-50/70 border-indigo-200 text-indigo-700 hover:bg-indigo-100/80'
                    }`}
                    title="تحديد أو إلغاء تحديد كافة الطلاب المعروضين في القائمة"
                  >
                    <CheckSquare size={14} />
                    <span>
                      {selectedStudentsList.length === filteredStudents.length && filteredStudents.length > 0
                        ? `إلغاء الكل (${filteredStudents.length})`
                        : `تحديد الكل (${filteredStudents.length})`}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setIsSelectionMode(false);
                      setSelectedStudentsList([]);
                    }}
                    className="inline-flex items-center justify-center gap-1 px-2.5 py-1.5 bg-slate-100 border border-slate-200 text-slate-700 rounded-lg text-xs font-bold hover:bg-slate-200 transition-colors cursor-pointer"
                  >
                    <X size={13} />
                    <span>إلغاء التحديد</span>
                  </button>
                </>
              )}

              <button
                type="button"
                onClick={onOpenMoveStudents}
                className="inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 bg-indigo-50/80 border border-indigo-200 text-indigo-700 rounded-lg text-xs font-bold shadow-2xs hover:bg-indigo-100 transition-colors cursor-pointer active:scale-95"
                title="نقل الطلاب بين الحلقات والفترات"
              >
                <ArrowRightLeft size={14} />
                <span>
                  {selectedStudentsList.length > 0
                    ? `نقل (${selectedStudentsList.length})`
                    : 'نقل الطلاب'}
                </span>
              </button>

              <button
                type="button"
                onClick={onOpenCsvImport}
                className="inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 bg-emerald-50 border border-emerald-200 text-emerald-700 rounded-lg text-xs font-bold shadow-2xs hover:bg-emerald-100 transition-colors cursor-pointer active:scale-95"
                title="استيراد الطلاب من ملف CSV"
              >
                <FileSpreadsheet size={14} />
                <span>استيراد CSV</span>
              </button>
            </div>
          )}
        </div>

        {/* Collapsible Filters Grid */}
        {currentView === 'students' && showStudentFilters && (
          <div className="bg-slate-50/90 border-t border-slate-200/70 px-2.5 py-2 sm:px-3.5">
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:flex lg:flex-wrap items-center gap-1.5">
              <select
                value={studentCircleFilter}
                onChange={(e) => setStudentCircleFilter(e.target.value)}
                className="w-full lg:w-auto bg-white border border-slate-200/90 rounded-lg px-2.5 py-1.5 text-xs font-bold text-slate-700 outline-none cursor-pointer hover:border-indigo-300 transition-colors"
              >
                <option value="all">الحلقة: الكل</option>
                <option value="none">غير مسجل بحلقة</option>
                {circles.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>

              <select
                value={studentAttendanceFilter}
                onChange={(e) => setStudentAttendanceFilter(e.target.value)}
                className="w-full lg:w-auto bg-white border border-slate-200/90 rounded-lg px-2.5 py-1.5 text-xs font-bold text-slate-700 outline-none cursor-pointer hover:border-indigo-300 transition-colors"
              >
                <option value="all">حضور اليوم: الكل</option>
                <option value="unrecorded">لم يرصد فقط</option>
                <option value="present">حاضر فقط</option>
                <option value="late">متأخر فقط</option>
                <option value="absent">غائب فقط</option>
                <option value="excused">بعذر فقط</option>
              </select>

              <select
                value={studentStatusFilter}
                onChange={(e) => setStudentStatusFilter(e.target.value)}
                className="w-full lg:w-auto bg-white border border-slate-200/90 rounded-lg px-2.5 py-1.5 text-xs font-bold text-slate-700 outline-none cursor-pointer hover:border-indigo-300 transition-colors"
              >
                <option value="all">حالة القيد: الكل</option>
                <option value="regular">🟢 منتظم</option>
                <option value="discontinued">🔴 منقطع</option>
                <option value="on_leave">🟠 في إجازة</option>
              </select>

              <select
                value={studentVerificationFilter}
                onChange={(e) => setStudentVerificationFilter(e.target.value)}
                className="w-full lg:w-auto bg-white border border-slate-200/90 rounded-lg px-2.5 py-1.5 text-xs font-bold text-slate-700 outline-none cursor-pointer hover:border-indigo-300 transition-colors"
              >
                <option value="all">التوثيق: الكل</option>
                <option value="verified">موثق</option>
                <option value="unverified">غير موثق</option>
              </select>

              <select
                value={studentRegistrationFilter}
                onChange={(e) => {
                  setStudentRegistrationFilter(e.target.value);
                  if (e.target.value === 'custom') {
                    onOpenCustomDateModal();
                  }
                }}
                className="w-full lg:w-auto bg-white border border-slate-200/90 rounded-lg px-2.5 py-1.5 text-xs font-bold text-slate-700 outline-none cursor-pointer hover:border-indigo-300 transition-colors"
              >
                <option value="all">تاريخ التسجيل: الكل</option>
                <option value="last_week">آخر أسبوع</option>
                <option value="last_month">آخر شهر</option>
                <option value="last_3_months">آخر 3 أشهر</option>
                <option value="custom">فترة مخصصة</option>
              </select>

              {studentRegistrationFilter === 'custom' && (studentDateFrom || studentDateTo) && (
                <div className="col-span-2 sm:col-span-1 flex items-center justify-between gap-1.5 bg-white border border-slate-200/90 rounded-lg px-2.5 py-1 text-[11px] font-bold text-slate-600">
                  <span className="truncate">
                    {studentDateFrom || '-'} ← {studentDateTo || '-'}
                  </span>
                  <button
                    type="button"
                    onClick={onOpenCustomDateModal}
                    className="text-indigo-600 hover:text-indigo-800 bg-indigo-50 px-1.5 py-0.5 rounded text-[10px] cursor-pointer shrink-0"
                  >
                    تعديل
                  </button>
                </div>
              )}

              <label className="flex items-center justify-center lg:justify-start gap-1.5 cursor-pointer bg-white px-2.5 py-1.5 rounded-lg border border-slate-200/90 hover:border-indigo-300 transition-colors select-none">
                <input
                  type="checkbox"
                  checked={studentIsNewFilter}
                  onChange={(e) => setStudentIsNewFilter(e.target.checked)}
                  className="w-3.5 h-3.5 text-indigo-600 rounded border-slate-300 focus:ring-indigo-500 cursor-pointer"
                />
                <span className="text-xs font-extrabold text-slate-700">الجدد فقط</span>
              </label>

              {activeFiltersCount > 0 && (
                <button
                  type="button"
                  onClick={onClearAllFilters}
                  className="col-span-2 sm:col-span-1 text-xs font-bold text-rose-600 hover:bg-rose-50 px-2.5 py-1.5 rounded-lg border border-rose-200 bg-white transition-colors flex items-center justify-center gap-1 cursor-pointer"
                >
                  <X size={13} />
                  <span>مسح الفلاتر</span>
                </button>
              )}
            </div>
          </div>
        )}

        {/* Contextual Bulk Actions Bar */}
        {currentView === 'students' &&
          activeUser?.role !== 'teacher' &&
          isSelectionMode &&
          selectedStudentsList.length > 0 && (
            <div className="bg-indigo-50/50 border-t border-indigo-100 px-2.5 py-2 sm:px-3.5 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-black bg-indigo-600 text-white shadow-2xs">
                  <span>محدد:</span>
                  <span>{selectedStudentsList.length}</span>
                </span>
                <span className="text-[11px] font-bold text-slate-500 hidden sm:inline">
                  إجراءات جماعية للمحددين:
                </span>
              </div>

              <div className="flex items-center flex-wrap gap-1.5 w-full sm:w-auto">
                <button
                  type="button"
                  onClick={onOpenBatchPerformanceReport}
                  className="inline-flex items-center justify-center gap-1 px-2.5 py-1.5 bg-amber-500 hover:bg-amber-600 text-white rounded-lg text-xs font-black shadow-2xs transition-all cursor-pointer active:scale-95"
                  title="إنشاء تقرير أداء أسبوعي/شهري/يومي للطلاب المحددين"
                >
                  <FileText size={13} />
                  <span>تقرير الأداء</span>
                </button>

                <button
                  type="button"
                  onClick={onOpenDownloadDataModal}
                  className="inline-flex items-center justify-center gap-1 px-2.5 py-1.5 bg-white border border-indigo-200 text-indigo-700 rounded-lg text-xs font-bold hover:bg-indigo-50 transition-colors cursor-pointer"
                >
                  <FileText size={13} />
                  <span>تحميل البيانات</span>
                </button>

                <button
                  type="button"
                  onClick={onDownloadSelected}
                  className="inline-flex items-center justify-center gap-1 px-2.5 py-1.5 bg-white border border-emerald-200 text-emerald-700 rounded-lg text-xs font-bold hover:bg-emerald-50 transition-colors cursor-pointer"
                >
                  <Download size={13} />
                  <span>تحميل المحدد</span>
                </button>

                <span className="hidden md:inline-block h-4 w-px bg-indigo-200/80 mx-0.5" />

                <button
                  type="button"
                  onClick={onOpenBatchStatusModal}
                  className="inline-flex items-center justify-center gap-1 px-2.5 py-1.5 bg-white border border-purple-200 text-purple-700 rounded-lg text-xs font-bold hover:bg-purple-50 transition-colors cursor-pointer"
                >
                  <UserCheck size={13} />
                  <span>حالة الطالب</span>
                </button>

                {selectedStudentsList.length >= 2 && (
                  <button
                    type="button"
                    onClick={() => setIsConfirmLinkSiblingsOpen(true)}
                    className="inline-flex items-center justify-center gap-1 px-2.5 py-1.5 bg-white border border-amber-200 text-amber-700 rounded-lg text-xs font-bold hover:bg-amber-50 transition-colors cursor-pointer"
                  >
                    <Users size={13} />
                    <span>ربط كإخوة</span>
                  </button>
                )}

                {students.some((s) => selectedStudentsList.includes(s.id) && s.siblingGroupId) && (
                  <button
                    type="button"
                    onClick={onUnlinkSiblings}
                    className="inline-flex items-center justify-center gap-1 px-2.5 py-1.5 bg-white border border-slate-200 text-slate-700 rounded-lg text-xs font-bold hover:bg-slate-100 transition-colors cursor-pointer"
                  >
                    <Users size={13} />
                    <span>إلغاء الربط</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={onRemoveNewBadge}
                  className="inline-flex items-center justify-center gap-1 px-2.5 py-1.5 bg-white border border-rose-200 text-rose-700 rounded-lg text-xs font-bold hover:bg-rose-50 transition-colors cursor-pointer"
                >
                  <UserMinus size={13} />
                  <span>إزالة الشارة</span>
                </button>

                <button
                  type="button"
                  onClick={onOpenBatchResetRecordsModal}
                  className="inline-flex items-center justify-center gap-1 px-2.5 py-1.5 bg-rose-50 border border-rose-200 text-rose-700 rounded-lg text-xs font-bold hover:bg-rose-100 transition-colors cursor-pointer"
                  title="تصفير سجلات الحفظ والمراجعة للطلاب المحددين للدورة الحالية"
                >
                  <Trash2 size={13} />
                  <span>تصفير سجلات الدورة</span>
                </button>
              </div>
            </div>
          )}
      </div>

      {batchStatusNotice && (
        <div className="mb-4 bg-emerald-50 border border-emerald-200 text-emerald-800 px-4 py-3 rounded-2xl flex items-center justify-between text-xs font-bold shadow-2xs animate-in fade-in slide-in-from-top-2 duration-300">
          <div className="flex items-center gap-2">
            <CheckCircle2 size={16} className="text-emerald-600 shrink-0" />
            <span>{batchStatusNotice}</span>
          </div>
          <button
            onClick={() => setBatchStatusNotice(null)}
            className="text-emerald-600 hover:text-emerald-800 p-1 rounded-lg"
          >
            <X size={14} />
          </button>
        </div>
      )}

      {currentView === 'teachers' ? (
        <TeachersListView
          teachers={filteredTeachers}
          loading={teachersLoading}
          onEdit={onEditTeacher}
          onDeleteConfirm={onConfirmDelete}
          onShowDetails={onShowTeacherDetails}
          onSetupAccount={onSetupTeacherAccount}
          onDeleteAccount={onDeleteTeacherAccount}
        />
      ) : (
        <>
          {/* Desktop view: Table */}
          <div className="hidden lg:block overflow-x-auto rounded-xl border border-slate-200/80 bg-white shadow-2xs overflow-hidden">
            <table className="w-full text-right text-xs">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/90 font-extrabold text-slate-600">
                  {isSelectionMode && (
                    <th className="px-3 py-2.5 w-8 text-center">
                      <input
                        type="checkbox"
                        checked={
                          selectedStudentsList.length === filteredStudents.length &&
                          filteredStudents.length > 0
                        }
                        onChange={onSelectAllStudents}
                        className="w-3.5 h-3.5 text-indigo-600 rounded border-slate-300 focus:ring-indigo-500 cursor-pointer"
                      />
                    </th>
                  )}
                  <th className="px-3 py-2.5">الرقم المسلسل</th>
                  <th className="px-3 py-2.5">الاسم الكامل</th>
                  <th className="px-3 py-2.5">السنة الدراسية</th>
                  <th className="px-3 py-2.5">الفترة</th>
                  <th className="px-3 py-2.5 text-center">حالة الطالب</th>
                  <th className="px-3 py-2.5 text-center">الإجراءات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {studentsLoading ? (
                  <tr>
                    <td colSpan={6} className="py-6 text-center text-slate-400 font-bold">
                      جاري التحميل...
                    </td>
                  </tr>
                ) : filteredStudents.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-12 text-center">
                      <div className="flex flex-col items-center gap-1.5 grayscale opacity-50">
                        <Users size={32} />
                        <p className="text-slate-400 font-bold">لم يتم العثور على أي بيانات.</p>
                      </div>
                    </td>
                  </tr>
                ) : (
                  filteredStudents.map((student, studentIdx) => {
                    const isUnconfiguredInTracking =
                      currentView === 'studentTracking' && !hasConfiguredSmartPlan(student);
                    return (
                    <tr
                      key={`attendance-sheet-row-${student.id}`}
                      data-tour={
                        currentView === 'studentTracking' && studentIdx === 0
                          ? 'tracking-first-student-desktop'
                          : undefined
                      }
                      onClick={() => {
                        if (currentView === 'studentTracking' && !isSelectionMode) {
                          if (isUnconfiguredInTracking && onOpenCurriculumSetup) {
                            onOpenCurriculumSetup(student);
                          } else {
                            onSelectStudentForTracking(student);
                          }
                        }
                      }}
                      className={`group transition-colors hover:bg-slate-50/60 ${
                        currentView === 'studentTracking' && !isSelectionMode ? 'cursor-pointer' : ''
                      }`}
                    >
                      {isSelectionMode && (
                        <td className="px-3 py-2 text-center">
                          <input
                            type="checkbox"
                            checked={selectedStudentsList.includes(student.id)}
                            onChange={(e) => {
                              if (e.target.checked) {
                                setSelectedStudentsList([...selectedStudentsList, student.id]);
                              } else {
                                setSelectedStudentsList(
                                  selectedStudentsList.filter((id) => id !== student.id),
                                );
                              }
                            }}
                            className="w-3.5 h-3.5 text-indigo-600 rounded border-slate-300 focus:ring-indigo-500 cursor-pointer"
                          />
                        </td>
                      )}
                      <td className="px-3 py-2 font-mono font-medium text-slate-500 text-xs">
                        {student.id}
                      </td>
                      <td className="px-3 py-2">
                        <div className="flex items-center gap-2 flex-wrap">
                          <div className="font-extrabold text-slate-800 text-xs">{student.fullName}</div>
                          {student.isNew && (
                            <span className="bg-amber-100 text-amber-700 text-[9px] font-black px-1.5 py-0.5 rounded-md uppercase tracking-wider">
                              جديد
                            </span>
                          )}
                          {isUnconfiguredInTracking && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                if (onOpenCurriculumSetup) {
                                  onOpenCurriculumSetup(student);
                                } else {
                                  onSelectStudentForTracking(student);
                                }
                              }}
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-black bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-300/90 transition-colors cursor-pointer"
                            >
                              <Compass size={11} className="text-amber-700 shrink-0" />
                              <span>لا يوجد مقرر • انقر لإنشاء مقرر</span>
                            </button>
                          )}
                        </div>
                        <div className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider leading-none mt-0.5">
                          {student.nationality}
                        </div>
                      </td>
                      <td className="px-3 py-2 text-slate-600 font-bold text-xs">
                        {student.gradeLevel || 'غير محدد'}
                      </td>
                      <td className="px-3 py-2 text-slate-600 font-bold text-xs">
                        {student.period || '---'}
                      </td>
                      <td className="px-3 py-2 text-center">
                        {student.enrollmentStatus === 'discontinued' ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black bg-rose-50 text-rose-700 border border-rose-200 shadow-2xs">
                            <span className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-pulse" />
                            منقطع
                          </span>
                        ) : student.enrollmentStatus === 'on_leave' ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black bg-amber-50 text-amber-700 border border-amber-200 shadow-2xs">
                            <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                            في إجازة
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black bg-emerald-50 text-emerald-700 border border-emerald-200 shadow-2xs">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                            منتظم
                          </span>
                        )}
                      </td>
                      <td className="px-3 py-2">
                        <div className="flex items-center justify-center gap-1.5">
                          <ActionButton
                            icon={<Eye size={14} />}
                            color="text-slate-600 hover:bg-slate-100"
                            onClick={() => {
                              if (currentView === 'studentTracking') {
                                onSelectStudentForTracking(student);
                              } else {
                                onOpenStudentDetails(student, 'info');
                              }
                            }}
                            tooltip={currentView === 'studentTracking' ? 'متابعة الطالب' : 'استعراض'}
                          />
                          {activeUser?.role !== 'teacher' && !isReadOnlyArchive && (
                            <>
                              <ActionButton
                                icon={<Edit size={14} />}
                                color="text-indigo-600 hover:bg-indigo-50"
                                onClick={() => onEditStudent(student)}
                                tooltip="تعديل"
                              />
                              <ActionButton
                                icon={<Trash2 size={14} />}
                                color="text-rose-600 hover:bg-rose-50"
                                onClick={() => onConfirmDelete('student', student.id, student.fullName)}
                                tooltip="حذف"
                              />
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* Mobile view: Swipeable Cards */}
          <div className="space-y-2.5 lg:hidden">
            {studentsLoading ? (
              <div className="py-8 text-center text-slate-400 font-bold text-xs">جاري التحميل...</div>
            ) : filteredStudents.length === 0 ? (
              <div className="py-8 text-center text-slate-400 font-bold text-xs">
                لا يوجد نتائج بحسب البحث.
              </div>
            ) : (
              filteredStudents.map((student, studentIdx) => {
                const isUnconfiguredInTracking =
                  currentView === 'studentTracking' && !hasConfiguredSmartPlan(student);
                return (
                <div
                  key={`attendance-sheet-card-${student.id}`}
                  data-tour={
                    currentView === 'studentTracking' && studentIdx === 0
                      ? 'tracking-first-student-mobile'
                      : undefined
                  }
                  className="relative overflow-hidden rounded-xl border border-slate-200/80 bg-white p-3 shadow-2xs active:scale-[0.99] transition-transform cursor-pointer"
                  onClick={() => {
                    if (currentView === 'studentTracking') {
                      if (isUnconfiguredInTracking && onOpenCurriculumSetup) {
                        onOpenCurriculumSetup(student);
                      } else {
                        onSelectStudentForTracking(student);
                      }
                    } else {
                      onOpenStudentDetails(student, 'info');
                    }
                  }}
                >
                  {isSelectionMode && (
                    <div
                      className="absolute top-2 left-2 z-10"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <input
                        type="checkbox"
                        checked={selectedStudentsList.includes(student.id)}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setSelectedStudentsList([...selectedStudentsList, student.id]);
                          } else {
                            setSelectedStudentsList(
                              selectedStudentsList.filter((id) => id !== student.id),
                            );
                          }
                        }}
                        className="w-4 h-4 text-indigo-600 rounded border-slate-300 focus:ring-indigo-500 cursor-pointer"
                      />
                    </div>
                  )}
                  <div
                    className={`flex items-start justify-between mb-2 ${
                      isSelectionMode ? 'pr-7' : ''
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <div className="h-8 w-8 flex items-center justify-center rounded-lg text-white font-black text-xs bg-gradient-to-br from-indigo-500 to-purple-600 shrink-0">
                        {(student?.fullName || 'ط').charAt(0)}
                      </div>
                      <div>
                        <div className="flex items-center gap-1.5">
                          <h3 className="font-extrabold text-slate-800 text-xs leading-tight">
                            {student.fullName}
                          </h3>
                          {student.isNew && (
                            <span className="bg-amber-100 text-amber-700 text-[9px] font-black px-1.5 py-0.5 rounded-md uppercase tracking-wider">
                              جديد
                            </span>
                          )}
                        </div>
                        <span className="text-[9px] font-mono text-slate-400 uppercase tracking-tighter">
                          {student.id}
                        </span>
                      </div>
                    </div>
                    <div className="flex flex-col items-end gap-1">
                      {student.enrollmentStatus === 'discontinued' ? (
                        <span className="inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[10px] font-black bg-rose-50 text-rose-700 border border-rose-200">
                          <span className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-pulse" />
                          منقطع
                        </span>
                      ) : student.enrollmentStatus === 'on_leave' ? (
                        <span className="inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[10px] font-black bg-amber-50 text-amber-700 border border-amber-200">
                          <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                          في إجازة
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[10px] font-black bg-emerald-50 text-emerald-700 border border-emerald-200">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                          منتظم
                        </span>
                      )}
                      {student.period && (
                        <span className="rounded-md px-2 py-0.5 text-[10px] font-bold bg-indigo-50 text-indigo-700">
                          {student.period}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4 text-xs">
                    <div>
                      <p className="text-slate-400">المستوى</p>
                      <p className="font-semibold text-slate-700">{student.gradeLevel || '---'}</p>
                    </div>
                    <div>
                      <p className="text-slate-400">رقم الطالب</p>
                      <p className="font-semibold text-slate-700" dir="ltr">
                        {student.phone || '---'}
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
                          onSelectStudentForTracking(student);
                        }
                      }}
                      className="mt-2.5 w-full flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300/90 text-[11px] font-black transition-colors cursor-pointer"
                    >
                      <Compass size={13} className="text-amber-700 shrink-0" />
                      <span>لا يوجد مقرر • انقر لإنشاء مقرر</span>
                    </button>
                  )}

                  {activeUser?.role !== 'teacher' && !isReadOnlyArchive && (
                    <div className="mt-4 flex gap-2 border-t border-slate-50 pt-3">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onEditStudent(student);
                        }}
                        className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-slate-50 py-2 text-xs font-bold text-slate-600"
                      >
                        <Edit size={14} /> تعديل
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onConfirmDelete('student', student.id, student.fullName);
                        }}
                        className="flex items-center justify-center rounded-lg bg-rose-50 px-3 py-2 text-rose-600"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  )}
                </div>
                );
              })
            )}
          </div>
        </>
      )}

      <ConfirmLinkSiblingsModal
        isOpen={isConfirmLinkSiblingsOpen}
        selectedStudents={selectedStudentObjects}
        circles={circles}
        onConfirm={() => {
          setIsConfirmLinkSiblingsOpen(false);
          onLinkSiblings();
        }}
        onEditSelection={() => {
          setIsConfirmLinkSiblingsOpen(false);
        }}
        onCancelAll={() => {
          setIsConfirmLinkSiblingsOpen(false);
          setSelectedStudentsList([]);
          setIsSelectionMode(false);
        }}
      />
    </div>
  );
}
