import React, { useEffect, useMemo, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { doc, setDoc } from 'firebase/firestore';
import { db, FIREBASE_ENABLED } from '../../firebase';
import { pushToCloud } from '../../services/cloudSync';
import { getComplexId } from '../../utils/complexManager';
import {
  AcademicCycle,
  AttendanceRecord,
  AttendanceStatus,
  Circle,
  CycleDurationMethod,
  CycleDurationPreset,
  CycleWeek,
  HolidayEntry,
  HolidayScope,
  MonthArchive,
  Student,
  Teacher,
  TeacherAttendanceRecord,
} from '../../types';
import {
  AllCirclesTracksView,
  ArchivesView,
  AttendanceView,
  CircleDetailView,
  GroupChallengesView,
  ProgramsView,
  StatisticsView,
  StudentDetailFullView,
  StudentTrackingWrapper,
  TeacherAttendanceView,
} from '../../AppComponents';
import { ManualTrackingView } from '../../components/ManualTrackingView';
import CommunicationCenter from '../../components/CommunicationCenter';
import SettingsView from '../../features/settings';
import { CyclesManagementView } from '../../features/cycles';
import PenaltiesSettingsView from '../../components/PenaltiesSettingsView';
import ProfileSettings from '../../components/ProfileSettings';
import DataCorrectionView from '../../components/DataCorrectionView';
import RecycleBinView from '../../components/RecycleBinView';
import { AbsencesView } from '../../components/AbsencesView';
import FeesView from '../../components/FeesView';
import ExpensesView from '../../components/ExpensesView';
import { CurriculumQuickSetupView } from '../../features/students/components/CurriculumQuickSetupView';
import { StudentFollowupSheetsBrowserView } from '../../features/reports';
import { StudentMushafDirectoryView } from '../../features/mushaf';
import { SupervisorFollowupView, type SupervisorReturnSnapshot } from '../../features/supervision';
import {
  ActiveUser,
  AppViewId,
  CircleActiveTab,
  CommCenterTab,
  StudentDetailsTab,
} from '../types';
import { DashboardCirclesView } from './DashboardCirclesView';
import {
  StudentsAndTeachersDirectoryView,
  StudentsAndTeachersDirectoryViewProps,
} from './StudentsAndTeachersDirectoryView';

export interface AppViewRouterProps {
  currentView: AppViewId;
  setCurrentView: (view: AppViewId) => void;
  activeUser: ActiveUser | null;
  setActiveUser: (user: ActiveUser | null) => void;
  isViewAllowed: (viewId: string) => boolean;
  siteName: string;
  setSiteName: (name: string) => void;
  siteLogo: string;
  setSiteLogo: (logo: string) => void;
  students: Student[];
  rawStudents: Student[];
  studentsToDisplay: Student[];
  updateStudent: (s: Student) => void;
  updateMultipleStudents: (list: Student[]) => void;
  permanentDeleteStudent: (id: string) => void;
  teachers: Teacher[];
  rawTeachers: Teacher[];
  updateTeacher: (t: Teacher) => void;
  permanentDeleteTeacher: (id: string) => void;
  circles: Circle[];
  rawCircles: Circle[];
  circlesToDisplay: Circle[];
  updateCircle: (c: Circle) => void;
  permanentDeleteCircle: (id: string) => void;
  archives: MonthArchive[];
  updateArchiveName: (id: string, name: string) => void;
  updateArchive: (archive: MonthArchive) => void;
  setArchives: (archives: MonthArchive[]) => void;
  studentRecords: AttendanceRecord[];
  setStudentRecords: (records: AttendanceRecord[]) => void;
  allStudentRecords: AttendanceRecord[];
  teacherRecords: TeacherAttendanceRecord[];
  allTeacherRecords: TeacherAttendanceRecord[];
  attendanceDate: string;
  setAttendanceDate: (date: string) => void;
  markStudentAttendance: (date: string, studentId: string, status: AttendanceStatus, note?: string) => void;
  bulkMarkStudentAttendance: (
    date: string,
    studentIds: string[],
    status: AttendanceStatus,
    note?: string,
  ) => void;
  markTeacherAttendance: (date: string, teacherId: string, status: AttendanceStatus, note?: string) => void;
  bulkMarkTeacherAttendance: (
    date: string,
    teacherIds: string[],
    status: AttendanceStatus,
    note?: string,
  ) => void;
  selectedStudent: Student | null;
  setSelectedStudent: (s: Student | null) => void;
  selectedCircle: Circle | null;
  setSelectedCircle: (c: Circle | null) => void;
  selectedStudentForDetails: Student | null;
  setSelectedStudentForDetails: (s: Student | null) => void;
  setSelectedStudentStats: (s: Student | null) => void;
  detailsInitialTab: StudentDetailsTab;
  circleActiveTab: CircleActiveTab;
  setCircleActiveTab: (tab: CircleActiveTab) => void;
  isManageCircleModalOpen: boolean;
  setIsManageCircleModalOpen: (open: boolean) => void;
  setIsResetModalOpen: (open: boolean) => void;
  setIsTeacherResetModalOpen: (open: boolean) => void;
  setReportCircle: (c: Circle | null) => void;
  commCenterTab: CommCenterTab;
  setCommCenterTab: (tab: CommCenterTab) => void;
  commCenterTeacherId: string;
  setCommCenterTeacherId: (id: string) => void;
  commCenterCircleId: string;
  setCommCenterCircleId: (id: string) => void;
  commCenterSelectedStudentIds: string[];
  setCommCenterSelectedStudentIds: (ids: string[]) => void;
  onCircleSendSchedulesShortcut: (
    tab: any,
    teacherId: string,
    circleId: string,
    selectedStudentIds: string[],
  ) => void;
  statsPeriod: 'week' | 'month' | 'year';
  setStatsPeriod: (period: 'week' | 'month' | 'year') => void;
  manualTrackingEnabled: boolean;
  setManualTrackingEnabled: (enabled: boolean) => void;
  activeTrackingYear: number;
  activeTrackingMonth: number;
  academicMonthStartDate?: string;
  setAcademicMonthStartDate: (date?: string) => void;
  handleSetActiveTrackingMonth: (month: number) => void;
  handleSetActiveTrackingYear: (year: number) => void;
  calculateStudentStats: (
    student: Student,
    targetPeriod: 'daily' | 'week' | 'month' | 'year',
    options?: any,
  ) => any;
  dashTotalStudentsCount: number;
  dashStudentPresentCount: number;
  dashStudentAbsentCount: number;
  dashStudentAttendancePct: number;
  dashTotalTeachersCount: number;
  dashTeacherPresentCount: number;
  onOpenAddStudent: (circleId?: string) => void;
  onOpenEditStudent: (student: Student) => void;
  onOpenStudentDetails: (student: Student, tab?: StudentDetailsTab) => void;
  onOpenEditCircle: (circle: Circle) => void;
  onOpenManageCircle: (circle: Circle) => void;
  onOpenCircleDetail: (circle: Circle) => void;
  onConfirmDelete: (type: 'circle' | 'student' | 'teacher' | 'archive', id: string, name: string) => void;
  onDeleteTeacherAccount: (id: string, bypass?: boolean, username?: string, email?: string) => void;
  onLogout: () => void;
  directoryProps: Omit<StudentsAndTeachersDirectoryViewProps, 'currentView'>;
  cycles?: AcademicCycle[];
  activeCycle?: AcademicCycle | null;
  closedCycles?: AcademicCycle[];
  activeCycleWeeks?: CycleWeek[];
  holidays?: HolidayEntry[];
  isArchiveMode?: boolean;
  activeArchiveId?: string | null;
  onCreateCycle?: (input: {
    name: string;
    startDate: string;
    durationMethod?: CycleDurationMethod;
    weeksCount?: number;
    durationPreset?: CycleDurationPreset;
    endDate?: string;
    replaceActive?: boolean;
  }) => Promise<{ ok: boolean; error?: string; cycle?: AcademicCycle }>;
  onUpdateCycle?: (
    cycleId: string,
    input: {
      name?: string;
      startDate?: string;
      durationMethod?: CycleDurationMethod;
      weeksCount?: number;
      durationPreset?: CycleDurationPreset;
      endDate?: string;
    },
  ) => Promise<{ ok: boolean; error?: string; cycle?: AcademicCycle }>;
  onAddHoliday?: (input: {
    name: string;
    startDate: string;
    endDate?: string;
    scope: HolidayScope;
    circleId?: string;
    cycleId?: string;
  }) => Promise<{ ok: boolean; error?: string; holiday?: HolidayEntry }>;
  onDeleteHoliday?: (holidayId: string) => Promise<{ ok: boolean; error?: string }>;
  onEnterArchiveMode?: (archive: MonthArchive) => void;
  onOpenCloseCycle?: () => void;
  onOpenCyclesManagement?: () => void;
  liteMode?: boolean;
  curriculumUnsavedGuardRef?: React.MutableRefObject<(() => boolean) | null>;
}

export function AppViewRouter(props: AppViewRouterProps) {
  const {
    currentView,
    setCurrentView,
    activeUser,
    setActiveUser,
    isViewAllowed,
    siteName,
    setSiteName,
    siteLogo,
    setSiteLogo,
    students,
    rawStudents,
    studentsToDisplay,
    updateStudent,
    updateMultipleStudents,
    permanentDeleteStudent,
    teachers,
    rawTeachers,
    updateTeacher,
    permanentDeleteTeacher,
    circles,
    rawCircles,
    circlesToDisplay,
    updateCircle,
    permanentDeleteCircle,
    archives,
    updateArchiveName,
    updateArchive,
    setArchives,
    studentRecords,
    setStudentRecords,
    allStudentRecords,
    teacherRecords,
    allTeacherRecords,
    attendanceDate,
    setAttendanceDate,
    markStudentAttendance,
    bulkMarkStudentAttendance,
    markTeacherAttendance,
    bulkMarkTeacherAttendance,
    selectedStudent,
    setSelectedStudent,
    selectedCircle,
    setSelectedCircle,
    selectedStudentForDetails,
    setSelectedStudentForDetails,
    setSelectedStudentStats,
    detailsInitialTab,
    circleActiveTab,
    setCircleActiveTab,
    isManageCircleModalOpen,
    setIsManageCircleModalOpen,
    setIsResetModalOpen,
    setIsTeacherResetModalOpen,
    setReportCircle,
    commCenterTab,
    setCommCenterTab,
    commCenterTeacherId,
    setCommCenterTeacherId,
    commCenterCircleId,
    setCommCenterCircleId,
    commCenterSelectedStudentIds,
    setCommCenterSelectedStudentIds,
    onCircleSendSchedulesShortcut,
    statsPeriod,
    setStatsPeriod,
    manualTrackingEnabled,
    setManualTrackingEnabled,
    activeTrackingYear,
    activeTrackingMonth,
    academicMonthStartDate,
    setAcademicMonthStartDate,
    handleSetActiveTrackingMonth,
    handleSetActiveTrackingYear,
    calculateStudentStats,
    dashTotalStudentsCount,
    dashStudentPresentCount,
    dashStudentAbsentCount,
    dashStudentAttendancePct,
    dashTotalTeachersCount,
    dashTeacherPresentCount,
    onOpenAddStudent,
    onOpenEditStudent,
    onOpenStudentDetails,
    onOpenEditCircle,
    onOpenManageCircle,
    onOpenCircleDetail,
    onConfirmDelete,
    onDeleteTeacherAccount,
    onLogout,
    directoryProps,
    cycles = [],
    activeCycle = null,
    closedCycles = [],
    activeCycleWeeks = [],
    holidays = [],
    isArchiveMode = false,
    activeArchiveId = null,
    onCreateCycle,
    onUpdateCycle,
    onAddHoliday,
    onDeleteHoliday,
    onEnterArchiveMode,
    onOpenCloseCycle,
    onOpenCyclesManagement,
    liteMode = false,
    curriculumUnsavedGuardRef,
  } = props;

  const supervisorReturnSnapshotRef = useRef<SupervisorReturnSnapshot | null>(null);

  useEffect(() => {
    if (currentView !== 'supervisorFollowup') {
      supervisorReturnSnapshotRef.current = null;
    }
  }, [currentView]);

  const studentDetailBackLabel =
    currentView === 'supervisorFollowup'
      ? 'العودة إلى متابعة المشرف'
      : selectedCircle && currentView === 'dashboard'
        ? 'العودة إلى الحلقة'
        : currentView === 'students'
          ? 'العودة إلى قائمة الطلاب'
          : 'العودة';

  const handleOpenCurriculumSetupForStudent = (student: Student) => {
    setSelectedStudentForDetails(null);
    setSelectedStudent(student);
    setCurrentView('curriculumSetup');
  };

  const scopedStudentsForSheets = useMemo(
    () =>
      selectedCircle
        ? studentsToDisplay.filter((s) => s.circleId === selectedCircle.id)
        : studentsToDisplay,
    [selectedCircle, studentsToDisplay],
  );

  const scopedCirclesForSheets = useMemo(
    () =>
      selectedCircle
        ? circlesToDisplay.filter((c) => c.id === selectedCircle.id)
        : circlesToDisplay,
    [selectedCircle, circlesToDisplay],
  );

  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={
          selectedStudentForDetails
            ? `student-${selectedStudentForDetails.id}`
            : selectedCircle
              ? `circle-${selectedCircle.id}`
              : `view-${currentView}`
        }
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -8 }}
        transition={{ duration: 0.18, ease: 'easeOut' }}
      >
        {selectedStudentForDetails ? (
          <StudentDetailFullView
            student={selectedStudentForDetails}
            students={students}
            records={allStudentRecords}
            circles={circles}
            teachers={teachers}
            markAttendance={isArchiveMode || !isViewAllowed('attendance') ? () => {} : markStudentAttendance}
            initialTab={detailsInitialTab as any}
            activeTrackingYear={activeTrackingYear}
            activeTrackingMonth={activeTrackingMonth}
            onUpdateStudent={(s) => {
              if (isArchiveMode) return;
              updateStudent(s);
              setSelectedStudentForDetails(s);
            }}
            onUpdateMultipleStudents={(updatedList) => {
              if (isArchiveMode) return;
              updateMultipleStudents(updatedList);
              const updatedCurrent = updatedList.find(
                (u) => u.id === selectedStudentForDetails.id,
              );
              if (updatedCurrent) {
                setSelectedStudentForDetails(updatedCurrent);
              }
            }}
            onSelectStudent={(s) => setSelectedStudentForDetails(s)}
            onBack={() => setSelectedStudentForDetails(null)}
            backLabel={studentDetailBackLabel}
            onEdit={() => {
              if (isArchiveMode) return;
              onOpenEditStudent(selectedStudentForDetails);
            }}
            hideEditBtn={activeUser?.role === 'teacher' || isArchiveMode}
            activeUserRole={activeUser?.role as any}
            circleName={selectedCircle?.name}
            activeCycle={activeCycle}
            holidays={holidays}
            cycleWeeks={activeCycleWeeks}
            isReadOnlyArchive={isArchiveMode}
          />
        ) : selectedCircle && currentView === 'dashboard' && !isManageCircleModalOpen ? (
          <CircleDetailView
            circle={selectedCircle}
            teacher={teachers.find((t) => t.id === selectedCircle.teacherId) || null}
            teachers={teachers}
            students={studentsToDisplay}
            onBack={() => setSelectedCircle(null)}
            onManageCircle={() => {
              if (isArchiveMode) return;
              setIsManageCircleModalOpen(true);
            }}
            onAddStudent={() => {
              if (isArchiveMode || activeUser?.role === 'teacher') return;
              onOpenAddStudent(selectedCircle.id);
            }}
            attendanceRecords={allStudentRecords}
            attendanceDate={attendanceDate}
            setAttendanceDate={setAttendanceDate}
            markAttendance={isArchiveMode || !isViewAllowed('attendance') ? () => {} : markStudentAttendance}
            bulkMarkAttendance={isArchiveMode || !isViewAllowed('attendance') ? () => {} : bulkMarkStudentAttendance}
            canViewAttendance={isViewAllowed('attendance')}
            canViewTracks={isViewAllowed('circleTracks')}
            canViewTracking={isViewAllowed('studentTracking')}
            canViewStudents={isViewAllowed('students')}
            onStudentClick={(student, action) => {
              if (action === 'tracking') {
                setSelectedStudent(student);
                setCurrentView('studentTrackingDetail');
              } else {
                onOpenStudentDetails(student);
              }
            }}
            onOpenCurriculumSetup={isArchiveMode ? undefined : handleOpenCurriculumSetupForStudent}
            updateStudent={isArchiveMode ? () => {} : updateStudent}
            onSendSchedulesShortcut={onCircleSendSchedulesShortcut}
            activeTab={circleActiveTab as any}
            setActiveTab={setCircleActiveTab as any}
            activeUserRole={activeUser?.role as any}
            activeCycle={activeCycle}
            holidays={holidays}
            isReadOnlyArchive={isArchiveMode}
          />
        ) : currentView === 'communications' && activeUser?.role !== 'teacher' ? (
          <CommunicationCenter
            students={studentsToDisplay}
            allStudents={students}
            teachers={teachers}
            circles={circlesToDisplay}
            attendanceRecords={allStudentRecords}
            onUpdateTeacher={updateTeacher}
            initialTab={commCenterTab}
            setInitialTab={setCommCenterTab}
            initialTeacherId={commCenterTeacherId}
            setInitialTeacherId={setCommCenterTeacherId}
            initialCircleId={commCenterCircleId}
            setInitialCircleId={setCommCenterCircleId}
            initialSelectedStudentIds={commCenterSelectedStudentIds}
            setInitialSelectedStudentIds={setCommCenterSelectedStudentIds}
            activeUserRole={activeUser?.role as any}
            activeUserTeacherId={activeUser?.id}
            activeTrackingYear={activeTrackingYear}
            activeTrackingMonth={activeTrackingMonth}
            calculateStudentStats={calculateStudentStats}
            manualTrackingEnabled={manualTrackingEnabled}
          />
        ) : currentView === 'dashboard' ? (
          <DashboardCirclesView
            activeUser={activeUser}
            showQuickStats={isViewAllowed('quickStats')}
            circlesToDisplay={circlesToDisplay}
            studentsToDisplay={studentsToDisplay}
            teachers={teachers}
            dashTotalStudentsCount={dashTotalStudentsCount}
            dashStudentPresentCount={dashStudentPresentCount}
            dashStudentAbsentCount={dashStudentAbsentCount}
            dashStudentAttendancePct={dashStudentAttendancePct}
            dashTotalTeachersCount={dashTotalTeachersCount}
            dashTeacherPresentCount={dashTeacherPresentCount}
            onEditCircle={onOpenEditCircle}
            onManageCircle={onOpenManageCircle}
            onDeleteCircle={(circle) => onConfirmDelete('circle', circle.id, circle.name)}
            onSelectCircle={onOpenCircleDetail}
            onOpenCircleReports={setReportCircle}
            isReadOnlyArchive={isArchiveMode}
            attendanceDate={attendanceDate}
            studentRecords={allStudentRecords}
            holidays={holidays}
            liteMode={liteMode}
            onStartStudentTracking={(student) => {
              setSelectedStudent(student);
              setCurrentView('studentTrackingDetail');
            }}
            onOpenTrackingView={() => setCurrentView('studentTracking')}
            onOpenAttendanceView={() => setCurrentView('attendance')}
          />
        ) : currentView === 'attendance' ? (
          <AttendanceView
            students={studentsToDisplay}
            records={allStudentRecords}
            attendanceDate={attendanceDate}
            setAttendanceDate={setAttendanceDate}
            markAttendance={isArchiveMode ? () => {} : markStudentAttendance}
            bulkMarkAttendance={isArchiveMode ? () => {} : bulkMarkStudentAttendance}
            onResetClick={() => {
              if (isArchiveMode) return;
              setIsResetModalOpen(true);
            }}
            hideReset={isArchiveMode}
            circles={circlesToDisplay}
            activeCycle={activeCycle}
            holidays={holidays}
            isReadOnly={isArchiveMode}
          />
        ) : currentView === 'teacherAttendance' ? (
          <TeacherAttendanceView
            teachers={teachers}
            records={teacherRecords}
            attendanceDate={attendanceDate}
            setAttendanceDate={setAttendanceDate}
            markAttendance={isArchiveMode ? () => {} : markTeacherAttendance}
            bulkMarkAttendance={isArchiveMode ? () => {} : bulkMarkTeacherAttendance}
            onResetClick={() => {
              if (isArchiveMode) return;
              setIsTeacherResetModalOpen(true);
            }}
          />
        ) : currentView === 'cycles' && activeUser?.role !== 'teacher' ? (
          <CyclesManagementView
            activeCycle={activeCycle}
            closedCycles={closedCycles}
            activeCycleWeeks={activeCycleWeeks}
            holidays={holidays}
            circles={circlesToDisplay}
            archives={archives}
            isReadOnlyArchive={isArchiveMode}
            activeUserRole={activeUser?.role}
            onCreateCycle={
              onCreateCycle || (async () => ({ ok: false, error: 'غير متاح' }))
            }
            onUpdateCycle={
              onUpdateCycle || (async () => ({ ok: false, error: 'غير متاح' }))
            }
            onAddHoliday={
              onAddHoliday || (async () => ({ ok: false, error: 'غير متاح' }))
            }
            onDeleteHoliday={
              onDeleteHoliday || (async () => ({ ok: false, error: 'غير متاح' }))
            }
            onOpenCloseCycle={isArchiveMode ? undefined : onOpenCloseCycle}
            onEnterArchiveMode={onEnterArchiveMode}
          />
        ) : currentView === 'archives' ? (
          <ArchivesView
            activeUserRole={activeUser?.role as any}
            archives={archives}
            onRename={isArchiveMode ? () => {} : updateArchiveName}
            onDelete={(id, name) => {
              if (isArchiveMode) return;
              onConfirmDelete('archive', id, name);
            }}
            onUpdateArchive={isArchiveMode ? undefined : updateArchive}
            circles={circlesToDisplay}
            teachers={teachers}
            onEnterArchiveMode={onEnterArchiveMode}
            isArchiveMode={isArchiveMode}
            activeArchiveId={activeArchiveId}
          />
        ) : currentView === 'statistics' ? (
          <StatisticsView
            students={studentsToDisplay}
            circles={circlesToDisplay}
            teachers={teachers}
            attendanceRecords={allStudentRecords}
            teacherRecords={allTeacherRecords}
            archives={archives}
            period={statsPeriod}
            setPeriod={setStatsPeriod}
            onStudentClick={(s) => setSelectedStudentStats(s)}
            activeUserRole={activeUser?.role as any}
            activeUserTeacherId={activeUser?.id}
            manualTrackingEnabled={manualTrackingEnabled}
            activeTrackingYear={activeTrackingYear}
            activeTrackingMonth={activeTrackingMonth}
            calculateStudentStats={calculateStudentStats}
            cycles={cycles}
            activeCycle={activeCycle}
            holidays={holidays}
          />
        ) : currentView === 'absences' ? (
          <AbsencesView
            circles={circlesToDisplay}
            students={studentsToDisplay}
            records={allStudentRecords}
            attendanceDate={attendanceDate}
            setAttendanceDate={setAttendanceDate}
          />
        ) : currentView === 'dataCorrection' ? (
          <DataCorrectionView
            students={studentsToDisplay}
            circles={circlesToDisplay}
            updateStudent={updateStudent}
            records={studentRecords}
            setRecords={setStudentRecords}
            activeYear={activeTrackingYear}
            activeMonth={activeTrackingMonth}
          />
        ) : currentView === 'penalties' ? (
          <PenaltiesSettingsView />
        ) : currentView === 'fees' ? (
          <FeesView
            updateMultipleStudents={updateMultipleStudents}
            students={studentsToDisplay}
            updateStudent={updateStudent}
            circles={circlesToDisplay}
            activeTrackingYear={activeTrackingYear}
            activeTrackingMonth={activeTrackingMonth}
            archives={archives}
            setArchives={setArchives}
          />
        ) : currentView === 'expenses' ? (
          <ExpensesView
            activeTrackingYear={activeTrackingYear}
            activeTrackingMonth={activeTrackingMonth}
            students={studentsToDisplay}
            updateMultipleStudents={updateMultipleStudents}
            archives={archives}
            setArchives={setArchives}
          />
        ) : currentView === 'challenges' ? (
          <GroupChallengesView students={studentsToDisplay} archives={archives} />
        ) : currentView === 'curriculumSetup' ? (
          <CurriculumQuickSetupView
            students={studentsToDisplay}
            circles={circlesToDisplay}
            selectedCircle={selectedCircle}
            initialStudent={selectedStudent}
            activeTrackingYear={activeTrackingYear}
            activeTrackingMonth={activeTrackingMonth}
            isReadOnlyArchive={isArchiveMode}
            unsavedGuardRef={curriculumUnsavedGuardRef}
            onUpdateStudent={isArchiveMode ? () => {} : updateStudent}
          />
        ) : currentView === 'circleTracks' ? (
          <AllCirclesTracksView
            circles={circlesToDisplay}
            students={studentsToDisplay}
            onUpdateStudent={updateStudent}
            selectedCircleId={selectedCircle?.id}
            onSelectCircle={(c) => setSelectedCircle(c)}
          />
        ) : currentView === 'programs' ? (
          <ProgramsView
            students={studentsToDisplay}
            circles={circles}
            activeUser={activeUser as any}
          />
        ) : currentView === 'recycleBin' ? (
          <RecycleBinView
            students={rawStudents}
            teachers={rawTeachers}
            circles={rawCircles}
            updateStudent={updateStudent}
            updateTeacher={updateTeacher}
            updateCircle={updateCircle}
            permanentDeleteStudent={permanentDeleteStudent}
            permanentDeleteTeacher={permanentDeleteTeacher}
            permanentDeleteCircle={permanentDeleteCircle}
          />
        ) : currentView === 'settings' ? (
          <SettingsView
            siteName={siteName}
            setSiteName={setSiteName}
            siteLogo={siteLogo}
            setSiteLogo={setSiteLogo}
            academicMonthStartDate={academicMonthStartDate}
            setAcademicMonthStartDate={setAcademicMonthStartDate}
            activeTrackingMonth={activeTrackingMonth}
            activeTrackingYear={activeTrackingYear}
            setActiveTrackingMonth={handleSetActiveTrackingMonth}
            setActiveTrackingYear={handleSetActiveTrackingYear}
            students={students}
            activeCycle={activeCycle}
            activeCycleWeeks={activeCycleWeeks}
            holidays={holidays}
            onCreateCycle={isArchiveMode ? undefined : onCreateCycle}
            onUpdateCycle={isArchiveMode ? undefined : onUpdateCycle}
            onOpenCyclesManagement={isArchiveMode ? undefined : onOpenCyclesManagement}
          />
        ) : currentView === 'profile' ? (
          <ProfileSettings
            activeUser={activeUser as any}
            teachers={teachers}
            onLogout={onLogout}
            onUpdateUserLocal={(updated) => setActiveUser(updated as any)}
            onDeleteTeacherAccount={(id, username, email) =>
              onDeleteTeacherAccount(id, true, username, email)
            }
            onUpdateTeacherRole={(teacherId, newRole) => {
              const teacher = teachers.find((t) => t.id === teacherId);
              if (teacher) {
                updateTeacher({ ...teacher, role: newRole });
              }
            }}
            onUpdateTeacherAccount={async (teacherId, data) => {
              const teacher = teachers.find((t) => t.id === teacherId);
              if (teacher) {
                const updatedTeacher: Teacher = {
                  ...teacher,
                  ...(data.username ? { username: data.username } : {}),
                  ...(data.email ? { email: data.email } : {}),
                  ...(data.role ? { role: data.role } : {}),
                  ...(data.password ? { password: data.password } : {}),
                  hasAccount: true,
                  updatedAt: new Date().toISOString(),
                };

                updateTeacher(updatedTeacher);

                if (FIREBASE_ENABLED) {
                  try {
                    const activeComplexId = getComplexId();
                    if (activeComplexId) {
                      const teacherDocRef = doc(
                        db,
                        'complexes',
                        activeComplexId,
                        'teachers',
                        teacherId,
                      );
                      await setDoc(
                        teacherDocRef,
                        {
                          ...updatedTeacher,
                          complexId: activeComplexId,
                          updatedAt: new Date().toISOString(),
                        },
                        { merge: true },
                      );
                    }
                  } catch (cloudErr) {
                    console.warn('[Cloud Direct Update Error]', cloudErr);
                  }
                }

                try {
                  await pushToCloud();
                } catch (pErr) {
                  console.warn('[Push to cloud error]', pErr);
                }
              }
            }}
          />
        ) : currentView === 'studentTrackingDetail' && selectedStudent ? (
          <StudentTrackingWrapper
            year={activeTrackingYear}
            month={activeTrackingMonth}
            student={selectedStudent}
            studentsList={
              selectedCircle
                ? studentsToDisplay.filter((s) => s.circleId === selectedCircle.id)
                : studentsToDisplay
            }
            onChangeStudent={(s) => setSelectedStudent(s)}
            onUpdateStudent={(s) => {
              if (isArchiveMode) return;
              updateStudent(s);
              setSelectedStudent(s);
            }}
            onBack={() => {
              setCurrentView(selectedCircle ? 'dashboard' : 'studentTracking');
              setSelectedStudent(null);
            }}
            activeCycle={activeCycle}
            holidays={holidays}
            cycleWeeks={activeCycleWeeks}
            isReadOnlyArchive={isArchiveMode}
            onOpenCurriculumSetup={isArchiveMode ? undefined : handleOpenCurriculumSetupForStudent}
          />
        ) : currentView === 'manualTracking' ? (
          <ManualTrackingView
            students={studentsToDisplay}
            circles={circlesToDisplay}
            updateStudent={isArchiveMode ? () => {} : updateStudent}
            manualTrackingEnabled={manualTrackingEnabled}
            setManualTrackingEnabled={isArchiveMode ? () => {} : setManualTrackingEnabled}
            currentYear={activeTrackingYear}
            currentMonth={activeTrackingMonth}
            activeCycle={activeCycle}
            holidays={holidays}
            cycleWeeks={activeCycleWeeks}
            isReadOnlyArchive={isArchiveMode}
          />
        ) : currentView === 'studentMushaf' ? (
          <StudentMushafDirectoryView
            students={
              selectedCircle
                ? studentsToDisplay.filter((s) => s.circleId === selectedCircle.id)
                : studentsToDisplay
            }
            circles={
              selectedCircle
                ? circlesToDisplay.filter((c) => c.id === selectedCircle.id)
                : circlesToDisplay
            }
            selectedCircle={selectedCircle}
            activeCycle={activeCycle}
            isReadOnly={isArchiveMode}
            onUpdateStudent={isArchiveMode ? () => {} : updateStudent}
          />
        ) : currentView === 'supervisorFollowup' ? (
          <SupervisorFollowupView
            students={scopedStudentsForSheets}
            circles={scopedCirclesForSheets}
            teachers={teachers}
            attendanceRecords={allStudentRecords}
            teacherRecords={allTeacherRecords}
            activeCycle={activeCycle}
            activeCycleWeeks={activeCycleWeeks}
            holidays={holidays}
            trackingYear={activeTrackingYear}
            trackingMonth={activeTrackingMonth}
            academicMonthStartDate={academicMonthStartDate}
            manualTrackingEnabled={manualTrackingEnabled}
            onOpenStudentProfile={(s) => onOpenStudentDetails(s, 'info')}
            onOpenStudentSheet={(s) => onOpenStudentDetails(s, 'followupSheet')}
            onOpenStudentNotes={(s) => onOpenStudentDetails(s, 'notes')}
            onUpdateStudent={isArchiveMode ? undefined : updateStudent}
            initialReturnSnapshot={supervisorReturnSnapshotRef.current}
            onSaveReturnSnapshot={(snap) => {
              supervisorReturnSnapshotRef.current = snap;
            }}
            onConsumeReturnSnapshot={() => {
              supervisorReturnSnapshotRef.current = null;
            }}
          />
        ) : currentView === 'studentSheets' ? (
          <StudentFollowupSheetsBrowserView
            students={scopedStudentsForSheets}
            circles={scopedCirclesForSheets}
            attendanceRecords={allStudentRecords}
            activeCycle={activeCycle}
            activeCycleWeeks={activeCycleWeeks}
            holidays={holidays}
            trackingYear={activeTrackingYear}
            trackingMonth={activeTrackingMonth}
            academicMonthStartDate={academicMonthStartDate}
          />
        ) : currentView === 'teachers' ||
          currentView === 'students' ||
          currentView === 'studentTracking' ? (
          <StudentsAndTeachersDirectoryView
            {...directoryProps}
            currentView={currentView}
            onOpenCurriculumSetup={isArchiveMode ? undefined : handleOpenCurriculumSetupForStudent}
            isReadOnlyArchive={directoryProps.isReadOnlyArchive ?? isArchiveMode}
          />
        ) : null}
      </motion.div>
    </AnimatePresence>
  );
}
