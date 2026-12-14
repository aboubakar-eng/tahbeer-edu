/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { useStudents } from './hooks/useStudents';
import { usePermissions } from './hooks/usePermissions';
import { useTeachers } from './hooks/useTeachers';
import { useAttendance } from './hooks/useAttendance';
import { useTeacherAttendance } from './hooks/useTeacherAttendance';
import { useCircles } from './hooks/useCircles';
import { useArchives } from './hooks/useArchives';
import { useAcademicCycles } from './hooks/useAcademicCycles';
import { useFeatureFlags } from './context/FeatureFlagsContext';
import { useCircleSettings } from './context/CircleSettingsContext';
import { Circle, MonthArchive, Student, Teacher } from './types';
import {
  migrateLegacyArchivesAndCycles,
  resolveArchiveViewProjection,
} from './core/engines/calendar';
import { hasConfiguredSmartPlan } from './core/engines/quran';
import { apiFetch } from './utils/api';
import {
  AppHeader,
  AppMobileNav,
  AppShellModals,
  AppSidebar,
  AppViewId,
  AppViewRouter,
  ArchiveModeBanner,
  CircleActiveTab,
  CommCenterTab,
  DeleteConfirmState,
  StudentDetailsTab,
  renderAppAccessGate,
  useAppAcademicState,
  useAppAuthAndGates,
  useAppCloudSync,
  useAppNavigation,
  useAppStudentsDirectory,
} from './app/index';
import {
  WelcomeReturnCelebrationModal,
  isWelcomeReturnCelebrationEnabled,
  consumeFreshLoginForWelcomeCelebration,
  hasUserSeenWelcomeReturn,
  markWelcomeReturnSeenForUser,
  hasUserSeenCurriculumTour,
  markCurriculumTourSeenForUser,
  hasUserSeenMushafTour,
  markMushafTourSeenForUser,
  clearSubToursSeenForUser,
} from './components/WelcomeReturnCelebrationModal';
import type { TourMode } from './features/tour';

export default function App() {
  const {
    settings: globalCircleSettings,
    isSmartMode,
    getCircleTracks,
    getCircleGeneralSettings,
  } = useCircleSettings();
  const [viewingArchiveId, setViewingArchiveId] = useState<string | null>(null);
  const { archives, addArchive, deleteArchive, updateArchiveName, updateArchive, setArchives } =
    useArchives();

  const isArchiveMode = Boolean(
    viewingArchiveId && archives.some((a) => a.id === viewingArchiveId),
  );

  const circlesRef = useRef<Circle[]>([]);
  const studentsRef = useRef<Student[]>([]);

  const academicCycles = useAcademicCycles({ isReadOnly: isArchiveMode });

  const { archives: migratedArchives, cycles: migratedCycles } = useMemo(
    () =>
      migrateLegacyArchivesAndCycles({
        archives,
        cycles: academicCycles.cycles,
      }),
    [archives, academicCycles.cycles],
  );

  const migratedClosedCycles = useMemo(
    () => migratedCycles.filter((c) => c && !c.isDeleted && c.status === 'closed'),
    [migratedCycles],
  );

  const viewingArchive = useMemo(
    () =>
      viewingArchiveId
        ? migratedArchives.find((a) => a.id === viewingArchiveId) || null
        : null,
    [migratedArchives, viewingArchiveId],
  );

  const {
    students: liveStudents,
    rawStudents: rawLiveStudents,
    loading: studentsLoading,
    addStudent,
    addMultipleStudents,
    updateStudent,
    updateMultipleStudents,
    deleteStudent,
    permanentDeleteStudent,
    resetAllTrackingData,
  } = useStudents({
    getCircleName: (circleId) => circlesRef.current.find((c) => c.id === circleId)?.name,
    isReadOnly: isArchiveMode,
  });
  studentsRef.current = rawLiveStudents;

  const { permissions } = usePermissions();
  const {
    teachers: liveTeachers,
    rawTeachers: rawLiveTeachers,
    loading: teachersLoading,
    addTeacher,
    updateTeacher,
    deleteTeacher,
    permanentDeleteTeacher,
  } = useTeachers();
  const {
    records: liveStudentRecords,
    setRecords: setStudentRecords,
    markAttendance: rawMarkStudentAttendance,
    bulkMarkAttendance: rawBulkMarkStudentAttendance,
    getAttendanceForDate: getLiveStudentAttendanceForDate,
    clearAttendance: clearStudentAttendance,
  } = useAttendance({
    activeCycle: academicCycles.activeCycle,
    holidays: academicCycles.holidays,
    isReadOnly: isArchiveMode,
    getStudentCircleId: (studentId) => studentsRef.current.find((s) => s.id === studentId)?.circleId,
  });
  const {
    records: liveTeacherRecords,
    markAttendance: markTeacherAttendance,
    bulkMarkAttendance: bulkMarkTeacherAttendance,
    getAttendanceForDate: getLiveTeacherAttendanceForDate,
    clearAttendance: clearTeacherAttendance,
  } = useTeacherAttendance();
  const {
    circles: liveCircles,
    rawCircles: rawLiveCircles,
    addCircle,
    updateCircle,
    deleteCircle,
    permanentDeleteCircle,
  } = useCircles();
  circlesRef.current = liveCircles;

  const archiveProjection = useMemo(
    () =>
      viewingArchive
        ? resolveArchiveViewProjection(viewingArchive, rawLiveCircles, rawLiveTeachers)
        : null,
    [viewingArchive, rawLiveCircles, rawLiveTeachers],
  );

  const students = useMemo(
    () => (archiveProjection ? archiveProjection.students.filter((s) => !s.isDeleted) : liveStudents),
    [archiveProjection, liveStudents],
  );
  const rawStudents = archiveProjection ? archiveProjection.students : rawLiveStudents;
  const circles = useMemo(
    () => (archiveProjection ? archiveProjection.circles.filter((c) => !c.isDeleted) : liveCircles),
    [archiveProjection, liveCircles],
  );
  const rawCircles = archiveProjection ? archiveProjection.circles : rawLiveCircles;
  const teachers = useMemo(
    () => (archiveProjection ? archiveProjection.teachers.filter((t) => !t.isDeleted) : liveTeachers),
    [archiveProjection, liveTeachers],
  );
  const rawTeachers = archiveProjection ? archiveProjection.teachers : rawLiveTeachers;
  const studentRecords = useMemo(
    () =>
      archiveProjection
        ? archiveProjection.attendanceRecords.filter((r) => !r.isDeleted)
        : liveStudentRecords,
    [archiveProjection, liveStudentRecords],
  );
  const teacherRecords = useMemo(
    () =>
      archiveProjection
        ? archiveProjection.teacherAttendanceRecords.filter((r) => !r.isDeleted)
        : liveTeacherRecords,
    [archiveProjection, liveTeacherRecords],
  );
  const effectiveActiveCycle = archiveProjection ? archiveProjection.cycle : academicCycles.activeCycle;
  const effectiveCycleWeeks = archiveProjection ? archiveProjection.weeks : academicCycles.activeCycleWeeks;
  const effectiveHolidays = archiveProjection ? archiveProjection.holidays : academicCycles.holidays;
  const effectiveArchivesForStats = useMemo(
    () => (viewingArchive ? [viewingArchive] : migratedArchives),
    [viewingArchive, migratedArchives],
  );

  const safeAddStudent = useCallback(
    (s: any) => {
      if (!isArchiveMode) addStudent(s);
    },
    [isArchiveMode, addStudent],
  );
  const safeAddMultipleStudents = useCallback(
    (list: any[]) => {
      if (!isArchiveMode) addMultipleStudents(list);
    },
    [isArchiveMode, addMultipleStudents],
  );
  const safeUpdateStudent = useCallback(
    (s: Student) => {
      if (!isArchiveMode) updateStudent(s);
    },
    [isArchiveMode, updateStudent],
  );
  const safeUpdateMultipleStudents = useCallback(
    (list: Student[]) => {
      if (!isArchiveMode) updateMultipleStudents(list);
    },
    [isArchiveMode, updateMultipleStudents],
  );
  const safePermanentDeleteStudent = useCallback(
    (id: string) => {
      if (!isArchiveMode) permanentDeleteStudent(id);
    },
    [isArchiveMode, permanentDeleteStudent],
  );
  const safeAddCircle = useCallback(
    (c: any) => {
      if (!isArchiveMode) addCircle(c);
    },
    [isArchiveMode, addCircle],
  );
  const safeUpdateCircle = useCallback(
    (c: Circle) => {
      if (!isArchiveMode) updateCircle(c);
    },
    [isArchiveMode, updateCircle],
  );
  const safePermanentDeleteCircle = useCallback(
    (id: string) => {
      if (!isArchiveMode) permanentDeleteCircle(id);
    },
    [isArchiveMode, permanentDeleteCircle],
  );
  const safeAddTeacher = useCallback(
    (t: any) => {
      if (!isArchiveMode) addTeacher(t);
    },
    [isArchiveMode, addTeacher],
  );
  const safeUpdateTeacher = useCallback(
    (t: Teacher) => {
      if (!isArchiveMode) updateTeacher(t);
    },
    [isArchiveMode, updateTeacher],
  );
  const safePermanentDeleteTeacher = useCallback(
    (id: string) => {
      if (!isArchiveMode) permanentDeleteTeacher(id);
    },
    [isArchiveMode, permanentDeleteTeacher],
  );
  const safeMarkTeacherAttendance = useCallback(
    (d: string, tid: string, status: any, note?: string) => {
      if (!isArchiveMode) markTeacherAttendance(d, tid, status, note);
    },
    [isArchiveMode, markTeacherAttendance],
  );
  const safeBulkMarkTeacherAttendance = useCallback(
    (d: string, tids: string[], status: any, note?: string) => {
      if (!isArchiveMode) bulkMarkTeacherAttendance(d, tids, status, note);
    },
    [isArchiveMode, bulkMarkTeacherAttendance],
  );
  const safeSetStudentRecords = useCallback(
    (recs: any) => {
      if (!isArchiveMode) setStudentRecords(recs);
    },
    [isArchiveMode, setStudentRecords],
  );
  const safeClearStudentAttendance = useCallback(
    (start?: string, end?: string) => {
      if (!isArchiveMode) clearStudentAttendance(start, end);
    },
    [isArchiveMode, clearStudentAttendance],
  );
  const safeClearTeacherAttendance = useCallback(
    (start?: string, end?: string) => {
      if (!isArchiveMode) clearTeacherAttendance(start, end);
    },
    [isArchiveMode, clearTeacherAttendance],
  );
  const safeResetAllTrackingData = useCallback(
    (resetPlan?: boolean, newCycleKey?: string) => {
      if (!isArchiveMode) resetAllTrackingData(resetPlan, newCycleKey);
    },
    [isArchiveMode, resetAllTrackingData],
  );
  const safeUpdateArchive = useCallback(
    (archive: MonthArchive) => {
      if (!isArchiveMode) updateArchive(archive);
    },
    [isArchiveMode, updateArchive],
  );
  const safeUpdateArchiveName = useCallback(
    (id: string, name: string) => {
      if (!isArchiveMode) updateArchiveName(id, name);
    },
    [isArchiveMode, updateArchiveName],
  );
  const safeSetArchives = useCallback(
    (next: MonthArchive[]) => {
      if (!isArchiveMode) setArchives(next);
    },
    [isArchiveMode, setArchives],
  );

  const {
    complexId,
    hasFeature,
    isSubscriptionActive: isSubActive,
    subscriptionStatus,
    subscriptionReason,
    suspensionReason,
    daysRemaining,
    refreshStatus,
  } = useFeatureFlags();

  const resetViewRef = useRef<(() => void) | null>(null);
  const auth = useAppAuthAndGates({
    onLogoutResetView: () => resetViewRef.current?.(),
  });

  // Sync students' period to match their circle's period (disabled in read-only archive mode)
  useEffect(() => {
    if (isArchiveMode) return;
    if (students.length > 0 && circles.length > 0) {
      const studentsToUpdate = students.filter((s) => {
        if (!s.circleId) return false;
        const circle = circles.find((c) => c.id === s.circleId);
        return Boolean(circle && circle.period && s.period !== circle.period);
      });

      if (studentsToUpdate.length > 0) {
        const updatedStudents = studentsToUpdate
          .map((s) => {
            const circle = circles.find((c) => c.id === s.circleId);
            return circle && circle.period ? { ...s, period: circle.period } : null;
          })
          .filter(Boolean) as Student[];

        if (updatedStudents.length > 0) {
          updateMultipleStudents(updatedStudents);
        }
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isArchiveMode, students, circles]);

  // Scoped data by user role & global period filter
  const [globalPeriodFilter, setGlobalPeriodFilter] = useState<string>('all');
  const circlesToDisplay = useMemo(() => {
    const roleFiltered =
      auth.activeUser?.role === 'teacher'
        ? circles.filter(
            (c) =>
              c.teacherId === auth.activeUser?.id ||
              (c.teacherIds && c.teacherIds.includes(auth.activeUser!.id)),
          )
        : circles;
    return globalPeriodFilter === 'all'
      ? roleFiltered
      : roleFiltered.filter((c) => c.period === globalPeriodFilter);
  }, [circles, auth.activeUser?.role, auth.activeUser?.id, globalPeriodFilter]);

  const circlesToDisplayIdsSet = useMemo(
    () => new Set(circlesToDisplay.map((c) => c.id)),
    [circlesToDisplay],
  );

  const studentsToDisplay = useMemo(() => {
    const roleFiltered =
      auth.activeUser?.role === 'teacher'
        ? students.filter((s) => s.circleId && circlesToDisplayIdsSet.has(s.circleId))
        : students;
    return globalPeriodFilter === 'all'
      ? roleFiltered
      : roleFiltered.filter((s) => s.period === globalPeriodFilter);
  }, [students, auth.activeUser?.role, circlesToDisplayIdsSet, globalPeriodFilter]);

  const studentsToDisplayIdsSet = useMemo(
    () => new Set(studentsToDisplay.map((s) => s.id)),
    [studentsToDisplay],
  );

  const [attendanceDate, setAttendanceDate] = useState(new Date().toISOString().split('T')[0]);

  // Entity selection & modal states
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isCsvImportModalOpen, setIsCsvImportModalOpen] = useState(false);
  const [setupTeacher, setSetupTeacher] = useState<Teacher | null>(null);
  const [preSelectedCircleId, setPreSelectedCircleId] = useState<string | null>(null);
  const [isTeacherModalOpen, setIsTeacherModalOpen] = useState(false);
  const [isCircleModalOpen, setIsCircleModalOpen] = useState(false);
  const [isManageCircleModalOpen, setIsManageCircleModalOpen] = useState(false);
  const [isDetailsOpen, setIsDetailsOpen] = useState(false);
  const [detailsInitialTab, setDetailsInitialTab] = useState<StudentDetailsTab>('info');
  const [isTeacherDetailsOpen, setIsTeacherDetailsOpen] = useState(false);
  const [isResetModalOpen, setIsResetModalOpen] = useState(false);
  const [reportCircle, setReportCircle] = useState<Circle | null>(null);
  const [isTeacherResetModalOpen, setIsTeacherResetModalOpen] = useState(false);
  const [isCloseMonthModalOpen, setIsCloseMonthModalOpen] = useState(false);

  const [editingStudent, setEditingStudent] = useState<Student | null>(null);
  const [editingTeacher, setEditingTeacher] = useState<Teacher | null>(null);
  const [editingCircle, setEditingCircle] = useState<Circle | null>(null);
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);
  const [selectedTeacher, setSelectedTeacher] = useState<Teacher | null>(null);
  const [selectedCircle, setSelectedCircle] = useState<Circle | null>(null);
  const [selectedStudentForDetails, setSelectedStudentForDetails] = useState<Student | null>(null);
  const [selectedStudentStats, setSelectedStudentStats] = useState<Student | null>(null);
  const [circleActiveTab, setCircleActiveTab] = useState<CircleActiveTab>('students');

  // Communication center shortcut state
  const [commCenterTab, setCommCenterTab] = useState<CommCenterTab>('absences');
  const [commCenterTeacherId, setCommCenterTeacherId] = useState<string>('admin_instance');
  const [commCenterCircleId, setCommCenterCircleId] = useState<string>('all');
  const [commCenterSelectedStudentIds, setCommCenterSelectedStudentIds] = useState<string[]>([]);

  const handleOpenAddModal = (circleId?: string) => {
    if (isArchiveMode || auth.activeUser?.role === 'teacher') return;
    setEditingStudent(null);
    setPreSelectedCircleId(circleId || null);
    setIsModalOpen(true);
  };

  const handleEnterArchiveMode = (archive: MonthArchive) => {
    setViewingArchiveId(archive.id);
    setSelectedCircle(null);
    setSelectedStudent(null);
    setSelectedStudentForDetails(null);
    setSelectedStudentStats(null);
    setIsDetailsOpen(false);
    setIsModalOpen(false);
    setIsCircleModalOpen(false);
    setIsManageCircleModalOpen(false);
    setIsCloseMonthModalOpen(false);
    if (archive.endDate || archive.startDate) {
      setAttendanceDate(archive.endDate || archive.startDate || attendanceDate);
    }
    nav.setCurrentView('dashboard');
  };

  const handleExitArchiveMode = () => {
    setViewingArchiveId(null);
    setSelectedCircle(null);
    setSelectedStudent(null);
    setSelectedStudentForDetails(null);
    setSelectedStudentStats(null);
    setIsDetailsOpen(false);
    setAttendanceDate(new Date().toISOString().split('T')[0]);
    nav.setCurrentView('dashboard');
  };

  const cloudSync = useAppCloudSync(isArchiveMode);

  const curriculumUnsavedGuardRef = useRef<(() => boolean) | null>(null);

  const nav = useAppNavigation({
    activeUser: auth.activeUser,
    permissions,
    hasFeature,
    selectedCircle,
    setSelectedCircle,
    circleActiveTab,
    setCircleActiveTab,
    isManageCircleModalOpen,
    setIsManageCircleModalOpen,
    onOpenAddStudent: handleOpenAddModal,
    onViewChanged: () => setSelectedStudentForDetails(null),
    canLeaveView: (fromView, toView) => {
      if (
        fromView === 'curriculumSetup' &&
        toView !== 'curriculumSetup' &&
        curriculumUnsavedGuardRef.current
      ) {
        return curriculumUnsavedGuardRef.current();
      }
      return true;
    },
  });

  resetViewRef.current = () => {
    setViewingArchiveId(null);
    nav.forceSetCurrentView('dashboard');
  };

  const academic = useAppAcademicState({
    students,
    studentRecords,
    teacherRecords,
    archives: effectiveArchivesForStats,
    circles,
    teachers,
    activeCycle: effectiveActiveCycle,
    holidays: effectiveHolidays,
    isArchiveMode,
    onCloseActiveCycleOnServer: academicCycles.closeCycle,
    isComplexActivated: auth.isComplexActivated,
    globalCircleSettings,
    getCircleTracks,
    getCircleGeneralSettings,
    updateStudent: safeUpdateStudent,
    updateMultipleStudents: safeUpdateMultipleStudents,
    rawMarkStudentAttendance,
    rawBulkMarkStudentAttendance,
    clearStudentAttendance: safeClearStudentAttendance,
    clearTeacherAttendance: safeClearTeacherAttendance,
    resetAllTrackingData: safeResetAllTrackingData,
    addArchive,
    onCloseMonthComplete: (targetView: AppViewId) => {
      setSelectedStudent(null);
      setSelectedStudentStats(null);
      setIsCloseMonthModalOpen(false);
      nav.setCurrentView(targetView);
    },
  });

  const directory = useAppStudentsDirectory({
    students,
    studentsToDisplay,
    teachers,
    circles,
    studentRecords,
    setStudentRecords: safeSetStudentRecords,
    attendanceDate,
    activeTrackingYear: academic.activeTrackingYear,
    activeTrackingMonth: academic.activeTrackingMonth,
    updateMultipleStudents: safeUpdateMultipleStudents,
    isArchiveMode,
  });

  // Delete confirmation & teacher account removal
  const [deleteConfirm, setDeleteConfirm] = useState<DeleteConfirmState>({
    show: false,
    type: 'circle',
    id: '',
    title: '',
    message: '',
  });

  const confirmDelete = (
    type: 'circle' | 'student' | 'teacher' | 'archive',
    id: string,
    name: string,
  ) => {
    if (isArchiveMode) return;
    setDeleteConfirm({
      show: true,
      type,
      id,
      title: 'تأكيد الحذف',
      message:
        type === 'teacher'
          ? `هل أنت متأكد من حذف حساب المعلم "${name}"؟ لا يمكن التراجع عن هذا الإجراء لاحقاً.`
          : `هل أنت متأكد من حذف ${
              type === 'circle' ? 'الحلقة' : type === 'student' ? 'الطالب' : 'الأرشيف'
            } "${name}"؟`,
    });
  };

  const handleExecuteDelete = async () => {
    if (isArchiveMode) {
      setDeleteConfirm((prev) => ({ ...prev, show: false }));
      return;
    }
    if (deleteConfirm.type === 'circle') deleteCircle(deleteConfirm.id);
    else if (deleteConfirm.type === 'student') deleteStudent(deleteConfirm.id);
    else if (deleteConfirm.type === 'teacher') {
      const targetId = deleteConfirm.id;
      deleteTeacher(targetId);
      try {
        const token = localStorage.getItem('sms_auth_token');
        await apiFetch('/api/admin/users/delete', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ teacherId: targetId }),
        });
      } catch (err) {
        console.error('[Delete Sync Error]', err);
      }
    } else if (deleteConfirm.type === 'archive') {
      deleteArchive(deleteConfirm.id);
    }
    setDeleteConfirm((prev) => ({ ...prev, show: false }));
  };

  const handleDeleteTeacherAccount = async (
    teacherId: string,
    bypassConfirm = false,
    username?: string,
    email?: string,
  ) => {
    if (isArchiveMode) return;
    if (teacherId === 'admin') {
      alert('لا يمكن حذف حساب المشرف العام الرئيسي.');
      return;
    }

    const targetTeacher = teachers.find(
      (t) =>
        t.id === teacherId ||
        (username && t.username?.toLowerCase() === username.toLowerCase()) ||
        (email && t.email?.toLowerCase() === email.toLowerCase()),
    );
    const actualTeacherId = targetTeacher ? targetTeacher.id : teacherId;

    if (!bypassConfirm) {
      const teacherName = targetTeacher ? `"${targetTeacher.fullName}"` : `ذو المعرف "${teacherId}"`;
      const confirmMsg = `⚠️ تنبيه هام: هل أنت متأكد من رغبتك في حذف المعلم ${teacherName} وحسابه بالكامل ونهائياً؟
سيتم إزالة المعلم من النظام وكافة سجلات الحلقات بشكل نهائي وكأنه لم يكن موجوداً من قبل! ولا يمكن التراجع عن هذا الإجراء.`;
      if (typeof window !== 'undefined' && window.confirm && !window.confirm(confirmMsg)) return;
    }

    try {
      const token = localStorage.getItem('sms_auth_token');
      const response = await apiFetch('/api/admin/users/delete', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ teacherId: actualTeacherId }),
      });

      if (!response.ok && response.status !== 404) {
        const data = await response.json();
        throw new Error(data.message || data.error || 'فشلت عملية حذف المعلم');
      }

      deleteTeacher(actualTeacherId);
      if (!bypassConfirm) {
        alert('تم حذف المعلم وحسابه نهائياً من النظام بنجاح.');
      }
    } catch (err: any) {
      console.error('[Account Delete Error]', err);
      deleteTeacher(actualTeacherId);
      if (!bypassConfirm) {
        alert('تمت محاكاة حذف المعلم وحسابه نهائياً من النظام بنجاح.');
      }
    }
  };

  // Welcome return celebration modal ("عوداً حميداً في تحبير")
  const [isWelcomeCelebrationOpen, setIsWelcomeCelebrationOpen] = useState(false);

  const activeUserKey = useMemo(
    () => String(auth.activeUser?.id || auth.activeUser?.username || '').trim(),
    [auth.activeUser?.id, auth.activeUser?.username],
  );

  const resolvedActiveUserFullName = useMemo(() => {
    if (!auth.activeUser) return '';
    const matchedTeacher = teachers.find(
      (t) =>
        (auth.activeUser?.id && t.id === auth.activeUser.id) ||
        (auth.activeUser?.username &&
          t.username &&
          t.username.toLowerCase() === auth.activeUser.username.toLowerCase()),
    );
    return (
      matchedTeacher?.fullName ||
      auth.activeUser.fullName ||
      auth.activeUser.username ||
      ''
    );
  }, [auth.activeUser, teachers]);

  const isWelcomePreviewRef = React.useRef(false);
  const [welcomeTourMode, setWelcomeTourMode] = useState<TourMode>('full');

  useEffect(() => {
    if (
      !activeUserKey ||
      auth.showLanding ||
      !auth.isComplexActivated ||
      !auth.isInitialSyncDone ||
      auth.showMasterDashboard
    ) {
      return;
    }
    const isFreshLogin = consumeFreshLoginForWelcomeCelebration();
    const alreadySeen = hasUserSeenWelcomeReturn(activeUserKey);
    if (isWelcomeReturnCelebrationEnabled() && isFreshLogin && !alreadySeen) {
      window.dispatchEvent(new CustomEvent('sms-tour-close-a4-preview'));
      nav.setIsMobileMenuOpen(false);
      nav.setIsMobileMoreOpen(false);
      setSelectedCircle(null);
      setSelectedStudent(null);
      setSelectedStudentForDetails(null);
      nav.setCurrentView('dashboard');
      isWelcomePreviewRef.current = false;
      setWelcomeTourMode('full');
      setIsWelcomeCelebrationOpen(true);
    }
  }, [
    activeUserKey,
    auth.showLanding,
    auth.isComplexActivated,
    auth.isInitialSyncDone,
    auth.showMasterDashboard,
  ]);

  // Launch standalone Curriculum Setup walkthrough once when entering curriculumSetup
  // for returning users who already saw the main tour (or haven't seen the curriculum tour yet)
  useEffect(() => {
    if (
      !activeUserKey ||
      isWelcomeCelebrationOpen ||
      nav.currentView !== 'curriculumSetup' ||
      auth.showLanding ||
      !auth.isComplexActivated ||
      !auth.isInitialSyncDone ||
      auth.showMasterDashboard ||
      studentsToDisplay.length === 0
    ) {
      return;
    }
    if (
      isWelcomeReturnCelebrationEnabled() &&
      !hasUserSeenCurriculumTour(activeUserKey)
    ) {
      isWelcomePreviewRef.current = false;
      setWelcomeTourMode('curriculum_only');
      setIsWelcomeCelebrationOpen(true);
    }
  }, [
    activeUserKey,
    isWelcomeCelebrationOpen,
    nav.currentView,
    auth.showLanding,
    auth.isComplexActivated,
    auth.isInitialSyncDone,
    auth.showMasterDashboard,
    studentsToDisplay.length,
  ]);

  // Launch standalone Interactive Mushaf update tour once when entering Smart Tracking
  // for returning users who already saw the main tour (or haven't seen the Mushaf tour yet)
  useEffect(() => {
    if (
      !activeUserKey ||
      isWelcomeCelebrationOpen ||
      nav.currentView !== 'studentTrackingDetail' ||
      !selectedStudent ||
      auth.showLanding ||
      !auth.isComplexActivated ||
      !auth.isInitialSyncDone ||
      auth.showMasterDashboard
    ) {
      return;
    }
    const circleGeneral = selectedStudent.circleId
      ? getCircleGeneralSettings(selectedStudent.circleId)
      : null;
    const trackingMode =
      circleGeneral?.trackingMode ||
      globalCircleSettings.trackingMode ||
      (isSmartMode ? 'smart' : 'classic');
    if (trackingMode !== 'smart' || !hasConfiguredSmartPlan(selectedStudent)) {
      return;
    }
    if (
      isWelcomeReturnCelebrationEnabled() &&
      !hasUserSeenMushafTour(activeUserKey)
    ) {
      isWelcomePreviewRef.current = false;
      setWelcomeTourMode('mushaf_only');
      setIsWelcomeCelebrationOpen(true);
    }
  }, [
    activeUserKey,
    isWelcomeCelebrationOpen,
    nav.currentView,
    selectedStudent,
    auth.showLanding,
    auth.isComplexActivated,
    auth.isInitialSyncDone,
    auth.showMasterDashboard,
    getCircleGeneralSettings,
    globalCircleSettings.trackingMode,
    isSmartMode,
  ]);

  useEffect(() => {
    if (isWelcomeCelebrationOpen && nav.isMobileMenuOpen) {
      nav.setIsMobileMenuOpen(false);
    }
  }, [isWelcomeCelebrationOpen, nav.isMobileMenuOpen, nav.setIsMobileMenuOpen]);

  const handleReplayReleaseTour = React.useCallback(() => {
    if (
      nav.currentView === 'curriculumSetup' &&
      curriculumUnsavedGuardRef.current &&
      !curriculumUnsavedGuardRef.current()
    ) {
      nav.setIsMobileMenuOpen(false);
      nav.setIsMobileMoreOpen(false);
      return;
    }
    window.dispatchEvent(new CustomEvent('sms-tour-close-a4-preview'));
    nav.setIsMobileMenuOpen(false);
    nav.setIsMobileMoreOpen(false);
    setSelectedCircle(null);
    setSelectedStudent(null);
    setSelectedStudentForDetails(null);
    nav.setCurrentView('dashboard');
    if (activeUserKey) {
      clearSubToursSeenForUser(activeUserKey);
    }
    isWelcomePreviewRef.current = false;
    setWelcomeTourMode('full');
    setIsWelcomeCelebrationOpen(true);
  }, [nav, activeUserKey]);

  useEffect(() => {
    const handlePreviewCelebration = () => {
      handleReplayReleaseTour();
    };
    window.addEventListener('sms-preview-welcome-celebration', handlePreviewCelebration);
    return () => {
      window.removeEventListener('sms-preview-welcome-celebration', handlePreviewCelebration);
    };
  }, [handleReplayReleaseTour]);

  // Early-return access gates (after all hooks are unconditionally declared)
  const accessGate = renderAppAccessGate({
    siteName: auth.siteName,
    complexId,
    subscriptionStatus,
    subscriptionReason,
    suspensionReason,
    isSubActive,
    refreshStatus,
    isMasterDisabled: auth.isMasterDisabled,
    showMasterDashboard: auth.showMasterDashboard,
    setShowMasterDashboard: auth.setShowMasterDashboard,
    isInitialSyncDone: auth.isInitialSyncDone,
    isComplexActivated: auth.isComplexActivated,
    setIsComplexActivated: auth.setIsComplexActivated,
    showLanding: auth.showLanding,
    setShowLanding: auth.setShowLanding,
    activeUser: auth.activeUser,
    setActiveUser: auth.setActiveUser,
  });
  if (accessGate) return accessGate;

  // Quick Dashboard Metrics
  const dashTotalStudentsCount = studentsToDisplay.length;
  const dashStudentAttendanceToday = isArchiveMode
    ? studentRecords.filter((r) => r.date === attendanceDate)
    : getLiveStudentAttendanceForDate(attendanceDate);
  let dashStudentPresentCount = 0;
  let dashStudentAbsentCount = 0;
  for (let i = 0; i < dashStudentAttendanceToday.length; i++) {
    const r = dashStudentAttendanceToday[i];
    if (!studentsToDisplayIdsSet.has(r.studentId)) continue;
    if (r.status === 'present' || r.status === 'late') dashStudentPresentCount++;
    else if (r.status === 'absent') dashStudentAbsentCount++;
  }
  const dashStudentAttendancePct =
    dashTotalStudentsCount > 0
      ? Math.round((dashStudentPresentCount / dashTotalStudentsCount) * 100)
      : 0;

  const dashTotalTeachersCount = teachers.length;
  const dashTeacherAttendanceToday = isArchiveMode
    ? teacherRecords.filter((r) => r.date === attendanceDate)
    : getLiveTeacherAttendanceForDate(attendanceDate);
  let dashTeacherPresentCount = 0;
  for (let i = 0; i < dashTeacherAttendanceToday.length; i++) {
    const r = dashTeacherAttendanceToday[i];
    if (r.status === 'present' || r.status === 'late') dashTeacherPresentCount++;
  }

  return (
    <div
      className="min-h-screen min-h-[100dvh] bg-slate-50 font-sans text-slate-900 pb-20 lg:pb-0 islamic-pattern"
      dir="rtl"
    >
      <AppSidebar
        siteName={auth.siteName}
        siteLogo={auth.siteLogo}
        activeUser={auth.activeUser}
        daysRemaining={daysRemaining}
        currentView={nav.currentView}
        setCurrentView={nav.setCurrentView}
        sidebarCategories={nav.sidebarCategories}
        saveSidebarCategories={nav.saveSidebarCategories}
        activeSidebarCategory={nav.activeSidebarCategory}
        setActiveSidebarCategory={nav.setActiveSidebarCategory}
        setEditingSidebarCategory={nav.setEditingSidebarCategory}
        isMobileMenuOpen={nav.isMobileMenuOpen}
        setIsMobileMenuOpen={nav.setIsMobileMenuOpen}
        isSidebarCollapsed={nav.isSidebarCollapsed}
        toggleSidebar={nav.toggleSidebar}
        isViewAllowed={nav.isViewAllowed}
        onReplayReleaseTour={handleReplayReleaseTour}
        onLogout={auth.handleLogout}
      />

      {!selectedStudentForDetails && (
        <AppMobileNav
          selectedCircle={selectedCircle}
          currentView={nav.currentView}
          setCurrentView={nav.setCurrentView}
          isMobileMoreOpen={nav.isMobileMoreOpen}
          setIsMobileMoreOpen={nav.setIsMobileMoreOpen}
          primaryMobileViews={nav.primaryMobileViews}
          overflowMobileViews={nav.overflowMobileViews}
          isCurrentViewInOverflow={nav.isCurrentViewInOverflow}
          primaryCircleViews={nav.primaryCircleViews}
          overflowCircleViews={nav.overflowCircleViews}
          isCurrentCircleViewInOverflow={nav.isCurrentCircleViewInOverflow}
          activeCircleOverflowItem={nav.activeCircleOverflowItem}
        />
      )}

      <main
        className={`transition-all duration-300 ${
          nav.isSidebarCollapsed ? 'lg:pr-20' : 'lg:pr-64'
        }`}
      >
        {viewingArchive && (
          <ArchiveModeBanner
            archive={viewingArchive}
            onExitArchiveMode={handleExitArchiveMode}
          />
        )}

        <AppHeader
          hideOnMobile={Boolean(selectedStudentForDetails)}
          currentView={nav.currentView}
          selectedCircle={selectedCircle}
          activeUser={auth.activeUser}
          teachers={teachers}
          systemHijriDate={academic.systemHijriDate}
          academicMonthStartDate={academic.academicMonthStartDate}
          activeTrackingYear={academic.activeTrackingYear}
          activeTrackingMonth={academic.activeTrackingMonth}
          globalPeriodFilter={globalPeriodFilter}
          setGlobalPeriodFilter={(nextPeriod) => {
            if (
              nav.currentView === 'curriculumSetup' &&
              nextPeriod !== globalPeriodFilter &&
              curriculumUnsavedGuardRef.current &&
              !curriculumUnsavedGuardRef.current()
            ) {
              return;
            }
            setGlobalPeriodFilter(nextPeriod);
          }}
          liteMode={nav.liteMode}
          toggleLiteMode={nav.toggleLiteMode}
          syncSuccessMsg={cloudSync.syncSuccessMsg}
          syncError={cloudSync.syncError}
          isPushing={cloudSync.isPushing}
          isPulling={cloudSync.isPulling}
          onPushToCloud={cloudSync.handlePushToCloud}
          onPullFromCloud={cloudSync.handlePullFromCloud}
          onOpenMobileMenu={() => nav.setIsMobileMenuOpen(true)}
          onOpenAddTeacher={() => {
            if (isArchiveMode) return;
            setEditingTeacher(null);
            setIsTeacherModalOpen(true);
          }}
          onOpenCloseMonth={() => {
            if (isArchiveMode) return;
            setIsCloseMonthModalOpen(true);
          }}
          onOpenAddCircle={() => {
            if (isArchiveMode) return;
            setEditingCircle(null);
            setIsCircleModalOpen(true);
          }}
          onOpenCsvImport={() => {
            if (isArchiveMode) return;
            setIsCsvImportModalOpen(true);
          }}
          onOpenAddStudent={() => handleOpenAddModal()}
          activeCycle={effectiveActiveCycle}
          activeCycleWeeks={effectiveCycleWeeks}
          isArchiveMode={isArchiveMode}
          onExitArchiveMode={handleExitArchiveMode}
        />

        <div className="p-4 sm:p-6 lg:p-8">
          <AppViewRouter
            currentView={nav.currentView}
            setCurrentView={nav.setCurrentView}
            curriculumUnsavedGuardRef={curriculumUnsavedGuardRef}
            activeUser={auth.activeUser}
            setActiveUser={auth.setActiveUser}
            isViewAllowed={nav.isViewAllowed}
            siteName={auth.siteName}
            setSiteName={auth.setSiteName}
            siteLogo={auth.siteLogo}
            setSiteLogo={auth.setSiteLogo}
            students={students}
            rawStudents={rawStudents}
            studentsToDisplay={studentsToDisplay}
            updateStudent={safeUpdateStudent}
            updateMultipleStudents={safeUpdateMultipleStudents}
            permanentDeleteStudent={safePermanentDeleteStudent}
            teachers={teachers}
            rawTeachers={rawTeachers}
            updateTeacher={safeUpdateTeacher}
            permanentDeleteTeacher={safePermanentDeleteTeacher}
            circles={circles}
            rawCircles={rawCircles}
            circlesToDisplay={circlesToDisplay}
            updateCircle={safeUpdateCircle}
            permanentDeleteCircle={safePermanentDeleteCircle}
            archives={migratedArchives}
            updateArchiveName={safeUpdateArchiveName}
            updateArchive={safeUpdateArchive}
            setArchives={safeSetArchives}
            studentRecords={studentRecords}
            setStudentRecords={safeSetStudentRecords}
            allStudentRecords={academic.allStudentRecords}
            teacherRecords={teacherRecords}
            allTeacherRecords={academic.allTeacherRecords}
            attendanceDate={attendanceDate}
            setAttendanceDate={setAttendanceDate}
            markStudentAttendance={academic.markStudentAttendance}
            bulkMarkStudentAttendance={academic.bulkMarkStudentAttendance}
            markTeacherAttendance={safeMarkTeacherAttendance}
            bulkMarkTeacherAttendance={safeBulkMarkTeacherAttendance}
            selectedStudent={selectedStudent}
            setSelectedStudent={setSelectedStudent}
            selectedCircle={selectedCircle}
            setSelectedCircle={setSelectedCircle}
            selectedStudentForDetails={selectedStudentForDetails}
            setSelectedStudentForDetails={setSelectedStudentForDetails}
            setSelectedStudentStats={setSelectedStudentStats}
            detailsInitialTab={detailsInitialTab}
            circleActiveTab={circleActiveTab}
            setCircleActiveTab={setCircleActiveTab}
            isManageCircleModalOpen={isManageCircleModalOpen}
            setIsManageCircleModalOpen={setIsManageCircleModalOpen}
            setIsResetModalOpen={setIsResetModalOpen}
            setIsTeacherResetModalOpen={setIsTeacherResetModalOpen}
            setReportCircle={setReportCircle}
            commCenterTab={commCenterTab}
            setCommCenterTab={setCommCenterTab}
            commCenterTeacherId={commCenterTeacherId}
            setCommCenterTeacherId={setCommCenterTeacherId}
            commCenterCircleId={commCenterCircleId}
            setCommCenterCircleId={setCommCenterCircleId}
            commCenterSelectedStudentIds={commCenterSelectedStudentIds}
            setCommCenterSelectedStudentIds={setCommCenterSelectedStudentIds}
            onCircleSendSchedulesShortcut={(tab, teacherId, circleId, ids) => {
              setCommCenterTab(tab);
              setCommCenterTeacherId(teacherId || 'admin_instance');
              setCommCenterCircleId(circleId);
              setCommCenterSelectedStudentIds(ids);
              nav.setCurrentView('communications');
            }}
            statsPeriod={academic.statsPeriod}
            setStatsPeriod={academic.setStatsPeriod}
            manualTrackingEnabled={academic.manualTrackingEnabled}
            setManualTrackingEnabled={academic.setManualTrackingEnabled}
            activeTrackingYear={academic.activeTrackingYear}
            activeTrackingMonth={academic.activeTrackingMonth}
            academicMonthStartDate={academic.academicMonthStartDate}
            setAcademicMonthStartDate={academic.setAcademicMonthStartDate}
            handleSetActiveTrackingMonth={academic.handleSetActiveTrackingMonth}
            handleSetActiveTrackingYear={academic.handleSetActiveTrackingYear}
            calculateStudentStats={academic.calculateStudentStats}
            dashTotalStudentsCount={dashTotalStudentsCount}
            dashStudentPresentCount={dashStudentPresentCount}
            dashStudentAbsentCount={dashStudentAbsentCount}
            dashStudentAttendancePct={dashStudentAttendancePct}
            dashTotalTeachersCount={dashTotalTeachersCount}
            dashTeacherPresentCount={dashTeacherPresentCount}
            onOpenAddStudent={handleOpenAddModal}
            onOpenEditStudent={(student) => {
              if (isArchiveMode) return;
              setEditingStudent(student);
              setIsModalOpen(true);
            }}
            onOpenStudentDetails={(student, tab = 'info') => {
              setSelectedStudent(student);
              setDetailsInitialTab(tab);
              setSelectedStudentForDetails(student);
            }}
            onOpenEditCircle={(circle) => {
              if (isArchiveMode) return;
              setEditingCircle(circle);
              setIsCircleModalOpen(true);
            }}
            onOpenManageCircle={(circle) => {
              if (isArchiveMode) return;
              setSelectedCircle(circle);
              setIsManageCircleModalOpen(true);
            }}
            onOpenCircleDetail={(circle) => {
              setSelectedCircle(circle);
              nav.setCurrentView('dashboard');
            }}
            onConfirmDelete={confirmDelete}
            onDeleteTeacherAccount={handleDeleteTeacherAccount}
            onLogout={auth.handleLogout}
            cycles={migratedCycles}
            activeCycle={effectiveActiveCycle}
            closedCycles={migratedClosedCycles}
            activeCycleWeeks={effectiveCycleWeeks}
            holidays={effectiveHolidays}
            isArchiveMode={isArchiveMode}
            activeArchiveId={viewingArchiveId}
            onCreateCycle={academicCycles.createCycle}
            onUpdateCycle={academicCycles.updateCycle}
            onAddHoliday={academicCycles.addHoliday}
            onDeleteHoliday={academicCycles.deleteHoliday}
            onEnterArchiveMode={handleEnterArchiveMode}
            onOpenCloseCycle={() => {
              if (isArchiveMode) return;
              setIsCloseMonthModalOpen(true);
            }}
            onOpenCyclesManagement={() => nav.setCurrentView('cycles')}
            liteMode={nav.liteMode}
            directoryProps={{
              activeUser: auth.activeUser,
              students,
              studentsToDisplay,
              filteredStudents: directory.filteredStudents,
              studentsLoading,
              teachers,
              filteredTeachers: directory.filteredTeachers,
              teachersLoading,
              circles,
              activeTrackingMonth: academic.activeTrackingMonth,
              activeTrackingYear: academic.activeTrackingYear,
              onChangeTrackingMonth: academic.handleSetActiveTrackingMonth,
              onChangeTrackingYear: academic.handleSetActiveTrackingYear,
              searchQuery: directory.searchQuery,
              setSearchQuery: directory.setSearchQuery,
              showStudentFilters: directory.showStudentFilters,
              setShowStudentFilters: directory.setShowStudentFilters,
              studentCircleFilter: directory.studentCircleFilter,
              setStudentCircleFilter: directory.setStudentCircleFilter,
              studentAttendanceFilter: directory.studentAttendanceFilter,
              setStudentAttendanceFilter: directory.setStudentAttendanceFilter,
              studentStatusFilter: directory.studentStatusFilter,
              setStudentStatusFilter: directory.setStudentStatusFilter,
              studentVerificationFilter: directory.studentVerificationFilter,
              setStudentVerificationFilter: directory.setStudentVerificationFilter,
              studentRegistrationFilter: directory.studentRegistrationFilter,
              setStudentRegistrationFilter: directory.setStudentRegistrationFilter,
              studentDateFrom: directory.studentDateFrom,
              studentDateTo: directory.studentDateTo,
              studentIsNewFilter: directory.studentIsNewFilter,
              setStudentIsNewFilter: directory.setStudentIsNewFilter,
              onClearAllFilters: directory.clearAllFilters,
              onOpenCustomDateModal: () => {
                directory.setTempDateFrom(directory.studentDateFrom);
                directory.setTempDateTo(directory.studentDateTo);
                directory.setIsCustomDateModalOpen(true);
              },
              isSelectionMode: directory.isSelectionMode,
              setIsSelectionMode: directory.setIsSelectionMode,
              selectedStudentsList: directory.selectedStudentsList,
              setSelectedStudentsList: directory.setSelectedStudentsList,
              onSelectAllStudents: directory.handleSelectAllStudents,
              onOpenMoveStudents: () => {
                if (directory.selectedStudentsList.length > 0) {
                  directory.setSelectedStudentsToMove(directory.selectedStudentsList);
                }
                if (directory.studentCircleFilter !== 'all') {
                  directory.setMoveStudentsCircleFilter(directory.studentCircleFilter);
                }
                directory.setIsMoveStudentsModalOpen(true);
              },
              onOpenCsvImport: () => setIsCsvImportModalOpen(true),
              onOpenBatchPerformanceReport: () => directory.setIsBatchPerformanceReportModalOpen(true),
              onOpenDownloadDataModal: () => {
                directory.setIsDownloadDataModalOpen(true);
                directory.setDownloadDataResultText('');
              },
              onDownloadSelected: directory.handleDownloadSelected,
              onOpenBatchStatusModal: () => directory.setIsBatchStatusModalOpen(true),
              onLinkSiblings: directory.handleLinkSiblings,
              onUnlinkSiblings: directory.handleUnlinkSiblings,
              onRemoveNewBadge: directory.handleRemoveNewBadge,
              onOpenBatchResetRecordsModal: () => directory.setIsBatchResetRecordsModalOpen(true),
              batchStatusNotice: directory.batchStatusNotice,
              setBatchStatusNotice: directory.setBatchStatusNotice,
              onSelectStudentForTracking: (student) => {
                setSelectedStudent(student);
                nav.setCurrentView('studentTrackingDetail');
              },
              onOpenStudentDetails: (student, tab = 'info') => {
                setSelectedStudent(student);
                setDetailsInitialTab(tab);
                setSelectedStudentForDetails(student);
              },
              onEditStudent: (student) => {
                if (isArchiveMode) return;
                setEditingStudent(student);
                setIsModalOpen(true);
              },
              onConfirmDelete: confirmDelete,
              onEditTeacher: (teacher) => {
                if (isArchiveMode) return;
                setEditingTeacher(teacher);
                setIsTeacherModalOpen(true);
              },
              onShowTeacherDetails: (teacher) => {
                setSelectedTeacher(teacher);
                setIsTeacherDetailsOpen(true);
              },
              onSetupTeacherAccount: (t) => {
                if (!isArchiveMode) setSetupTeacher(t);
              },
              onDeleteTeacherAccount: handleDeleteTeacherAccount,
              setCurrentView: nav.setCurrentView,
              isReadOnlyArchive: isArchiveMode,
              activeCycle: effectiveActiveCycle,
              activeCycleWeeks: effectiveCycleWeeks,
              onOpenCyclesManagement: () => nav.setCurrentView('cycles'),
            }}
          />
        </div>
      </main>

      <AppShellModals
        activeUser={auth.activeUser}
        currentView={nav.currentView}
        siteName={auth.siteName}
        siteLogo={auth.siteLogo}
        students={students}
        studentsToDisplay={studentsToDisplay}
        teachers={teachers}
        circles={circles}
        circlesToDisplay={circlesToDisplay}
        studentRecords={studentRecords}
        allStudentRecords={academic.allStudentRecords}
        teacherRecords={teacherRecords}
        archives={migratedArchives}
        attendanceDate={attendanceDate}
        activeTrackingYear={academic.activeTrackingYear}
        activeTrackingMonth={academic.activeTrackingMonth}
        statsPeriod={academic.statsPeriod}
        calculateStudentStats={academic.calculateStudentStats}
        addStudent={safeAddStudent}
        addMultipleStudents={safeAddMultipleStudents}
        updateStudent={safeUpdateStudent}
        updateMultipleStudents={safeUpdateMultipleStudents}
        addTeacher={safeAddTeacher}
        updateTeacher={safeUpdateTeacher}
        addCircle={safeAddCircle}
        updateCircle={safeUpdateCircle}
        markStudentAttendance={academic.markStudentAttendance}
        markTeacherAttendance={safeMarkTeacherAttendance}
        clearStudentAttendance={safeClearStudentAttendance}
        clearTeacherAttendance={safeClearTeacherAttendance}
        isDownloadDataModalOpen={directory.isDownloadDataModalOpen}
        setIsDownloadDataModalOpen={directory.setIsDownloadDataModalOpen}
        downloadDataFields={directory.downloadDataFields}
        setDownloadDataFields={directory.setDownloadDataFields}
        downloadDataSort={directory.downloadDataSort}
        setDownloadDataSort={directory.setDownloadDataSort}
        downloadDataDateFilter={directory.downloadDataDateFilter}
        setDownloadDataDateFilter={directory.setDownloadDataDateFilter}
        downloadDataMonth={directory.downloadDataMonth}
        setDownloadDataMonth={directory.setDownloadDataMonth}
        downloadDataFrom={directory.downloadDataFrom}
        setDownloadDataFrom={directory.setDownloadDataFrom}
        downloadDataTo={directory.downloadDataTo}
        setDownloadDataTo={directory.setDownloadDataTo}
        downloadDataResultText={directory.downloadDataResultText}
        onGenerateStudentData={directory.handleGenerateStudentData}
        isCustomDateModalOpen={directory.isCustomDateModalOpen}
        setIsCustomDateModalOpen={directory.setIsCustomDateModalOpen}
        tempDateFrom={directory.tempDateFrom}
        setTempDateFrom={directory.setTempDateFrom}
        tempDateTo={directory.tempDateTo}
        setTempDateTo={directory.setTempDateTo}
        setStudentDateFrom={directory.setStudentDateFrom}
        setStudentDateTo={directory.setStudentDateTo}
        isModalOpen={isModalOpen}
        setIsModalOpen={setIsModalOpen}
        editingStudent={editingStudent}
        preSelectedCircleId={preSelectedCircleId}
        setPreSelectedCircleId={setPreSelectedCircleId}
        isCsvImportModalOpen={isCsvImportModalOpen}
        setIsCsvImportModalOpen={setIsCsvImportModalOpen}
        isBatchStatusModalOpen={directory.isBatchStatusModalOpen}
        setIsBatchStatusModalOpen={directory.setIsBatchStatusModalOpen}
        selectedStudentsList={directory.selectedStudentsList}
        onApplyBatchStatus={directory.handleApplyBatchStatus}
        editingSidebarCategory={nav.editingSidebarCategory}
        setEditingSidebarCategory={nav.setEditingSidebarCategory}
        sidebarCategories={nav.sidebarCategories}
        saveSidebarCategories={nav.saveSidebarCategories}
        isDetailsOpen={isDetailsOpen}
        setIsDetailsOpen={setIsDetailsOpen}
        selectedStudent={selectedStudent}
        setSelectedStudent={setSelectedStudent}
        detailsInitialTab={detailsInitialTab}
        onOpenEditModal={(s) => {
          setEditingStudent(s);
          setIsModalOpen(true);
        }}
        isTeacherDetailsOpen={isTeacherDetailsOpen}
        setIsTeacherDetailsOpen={setIsTeacherDetailsOpen}
        selectedTeacher={selectedTeacher}
        onOpenEditTeacherModal={(t) => {
          setEditingTeacher(t);
          setIsTeacherModalOpen(true);
        }}
        isResetModalOpen={isResetModalOpen}
        setIsResetModalOpen={setIsResetModalOpen}
        isTeacherResetModalOpen={isTeacherResetModalOpen}
        setIsTeacherResetModalOpen={setIsTeacherResetModalOpen}
        isCloseMonthModalOpen={isCloseMonthModalOpen}
        setIsCloseMonthModalOpen={setIsCloseMonthModalOpen}
        onCloseMonth={academic.handleCloseMonth}
        isMoveStudentsModalOpen={directory.isMoveStudentsModalOpen}
        setIsMoveStudentsModalOpen={directory.setIsMoveStudentsModalOpen}
        moveStudentsSearch={directory.moveStudentsSearch}
        setMoveStudentsSearch={directory.setMoveStudentsSearch}
        moveStudentsCircleFilter={directory.moveStudentsCircleFilter}
        setMoveStudentsCircleFilter={directory.setMoveStudentsCircleFilter}
        moveModalFilteredStudents={directory.moveModalFilteredStudents}
        selectedStudentsToMove={directory.selectedStudentsToMove}
        setSelectedStudentsToMove={directory.setSelectedStudentsToMove}
        onSelectAllToMove={directory.handleSelectAllToMove}
        onSelectStudentToMove={directory.handleSelectStudentToMove}
        targetMoveCircleId={directory.targetMoveCircleId}
        setTargetMoveCircleId={directory.setTargetMoveCircleId}
        targetMovePeriod={directory.targetMovePeriod}
        setTargetMovePeriod={directory.setTargetMovePeriod}
        showMoveConfirmation={directory.showMoveConfirmation}
        setShowMoveConfirmation={directory.setShowMoveConfirmation}
        onExecuteMoveStudents={directory.executeMoveStudents}
        isTeacherModalOpen={isTeacherModalOpen}
        setIsTeacherModalOpen={setIsTeacherModalOpen}
        editingTeacher={editingTeacher}
        setupTeacher={setupTeacher}
        setSetupTeacher={setSetupTeacher}
        isCircleModalOpen={isCircleModalOpen}
        setIsCircleModalOpen={setIsCircleModalOpen}
        editingCircle={editingCircle}
        isManageCircleModalOpen={isManageCircleModalOpen}
        setIsManageCircleModalOpen={setIsManageCircleModalOpen}
        selectedCircle={selectedCircle}
        selectedStudentStats={selectedStudentStats}
        setSelectedStudentStats={setSelectedStudentStats}
        reportCircle={reportCircle}
        setReportCircle={setReportCircle}
        deleteConfirm={deleteConfirm}
        setDeleteConfirm={setDeleteConfirm}
        onExecuteDelete={handleExecuteDelete}
        isBatchResetRecordsModalOpen={directory.isBatchResetRecordsModalOpen}
        setIsBatchResetRecordsModalOpen={directory.setIsBatchResetRecordsModalOpen}
        onBatchResetRecords={directory.handleBatchResetRecords}
        isBatchPerformanceReportModalOpen={directory.isBatchPerformanceReportModalOpen}
        setIsBatchPerformanceReportModalOpen={directory.setIsBatchPerformanceReportModalOpen}
        versionGateResult={auth.versionGateResult}
        onRecheckVersion={auth.runVersionCheck}
        serverSaveErrorModal={auth.serverSaveErrorModal}
        setServerSaveErrorModal={auth.setServerSaveErrorModal}
        onLogout={auth.handleLogout}
        isArchiveMode={isArchiveMode}
        activeCycle={effectiveActiveCycle}
        activeCycleWeeks={effectiveCycleWeeks}
        onCloseActiveCycle={academic.handleCloseActiveCycle}
        transferDate={directory.transferDate}
        setTransferDate={directory.setTransferDate}
      />

      <WelcomeReturnCelebrationModal
        isOpen={isWelcomeCelebrationOpen}
        mode={welcomeTourMode}
        userFullName={resolvedActiveUserFullName}
        siteName={auth.siteName}
        tourBridge={{
          currentView: nav.currentView,
          setCurrentView: nav.setCurrentView,
          setSelectedCircle: (circle) => setSelectedCircle(circle),
          setSelectedStudent: (student) => setSelectedStudent(student),
          isMobileMoreOpen: nav.isMobileMoreOpen,
          setIsMobileMoreOpen: nav.setIsMobileMoreOpen,
          setActiveSidebarCategory: nav.setActiveSidebarCategory,
          isViewAllowed: nav.isViewAllowed,
          hasStudents: studentsToDisplay.length > 0,
          isTeacherRole: auth.activeUser?.role === 'teacher',
          liteMode: nav.liteMode,
        }}
        onCurriculumWalkthroughReached={() => {
          if (activeUserKey && !isWelcomePreviewRef.current) {
            markCurriculumTourSeenForUser(activeUserKey);
          }
        }}
        onMushafWalkthroughReached={() => {
          if (activeUserKey && !isWelcomePreviewRef.current) {
            markMushafTourSeenForUser(activeUserKey);
          }
        }}
        onClose={() => {
          if (activeUserKey && !isWelcomePreviewRef.current) {
            if (welcomeTourMode === 'curriculum_only') {
              markCurriculumTourSeenForUser(activeUserKey);
            } else if (welcomeTourMode === 'mushaf_only') {
              markMushafTourSeenForUser(activeUserKey);
            } else {
              markWelcomeReturnSeenForUser(activeUserKey);
            }
          }
          isWelcomePreviewRef.current = false;
          setIsWelcomeCelebrationOpen(false);
        }}
      />
    </div>
  );
}
