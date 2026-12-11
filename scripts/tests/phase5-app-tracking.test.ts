/**
 * @module scripts/tests/phase5-app-tracking.test
 * اختبارات المرحلة الخامسة (Phase 5):
 * 1. توافق واجهة SmartTrackingSession القديمة مع src/features/tracking و AppComponents.
 * 2. اختبارات نقية لخدمات الرصد الذكي (اعتماد التسميع، الغياب، تعديل الرصد، حذف الرصد، الحضور التلقائي، شارات المسار).
 * 3. تكافؤ محرك resolveStudentStats المفصول من App.tsx مع المعادلات المرجعية (يومي، أسبوعي، شهري، مجاز).
 * 4. اختبارات عرض SSR لجميع مكونات الهيكل العام (AppSidebar, AppHeader, AppMobileNav, DashboardCirclesView, StudentsAndTeachersDirectoryView)
 *    وجلسة الرصد الذكي واليدوي والحضور (SmartTrackingSession, ManualTrackingView, AttendanceView).
 */

import assert from "node:assert/strict";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";

import { SmartTrackingSession as LegacySmartTracking } from "../../src/components/SmartTrackingSession";
import { SmartTrackingSession as AppCompSmartTracking } from "../../src/AppComponents";
import {
  SmartTrackingSession,
  StudentProfileBanner,
  buildApprovedSessionPayload,
  buildAutoAttendanceRecord,
  buildDeletedSessionPayload,
  buildEditedSessionPayload,
  buildCompactCumulativeText,
  getDisplayDateInfo,
  resolveEffectiveLinesTarget,
  resolveTrackBadgeInfo,
} from "../../src/features/tracking";
import {
  AppHeader,
  AppMobileNav,
  AppSidebar,
  DashboardCirclesView,
  StudentsAndTeachersDirectoryView,
  resolveStudentStats,
} from "../../src/app";
import { CircleSettingsProvider, DEFAULT_TRACKING_SETTINGS } from "../../src/context/CircleSettingsContext";
import { ManualTrackingView } from "../../src/components/ManualTrackingView";
import { AttendanceView } from "../../src/components/AttendanceView";
import { DEFAULT_CATEGORIES, VIEWS_INFO } from "../../src/config/navigation";
import { CurriculumQuickSetupView } from "../../src/features/students/components/CurriculumQuickSetupView";
import { StudentSmartSetup } from "../../src/components/StudentSmartSetup";
import {
  calculateTargetSegment,
  calculateStudentWeeklyTarget,
  resolveNextMemorizationStart,
  deriveLastReachedFromPlan,
} from "../../src/core/engines/quran";
import { calculateStudentWeekScore, calculateStudentMonthScore } from "../../src/core/engines/scoring";
import { AttendanceRecord, Circle, CurriculumSegment, Student, Teacher } from "../../src/types";

// Provide in-memory localStorage for Node SSR rendering
if (typeof globalThis.localStorage === "undefined") {
  const store = new Map<string, string>();
  (globalThis as any).localStorage = {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => store.set(k, v),
    removeItem: (k: string) => store.delete(k),
    clear: () => store.clear(),
    get length() {
      return store.size;
    },
    key: (i: number) => Array.from(store.keys())[i] ?? null,
  };
}

let passed = 0;
function runTest(name: string, fn: () => void) {
  try {
    fn();
    passed++;
    console.log(`  ✅ [PASS] ${name}`);
  } catch (err) {
    console.error(`  ❌ [FAIL] ${name}`);
    throw err;
  }
}

console.log("🚀 بدء اختبارات المرحلة الخامسة (Phase 5: App Shell & SmartTracking Decomposition)...\n");

const sampleCircle: Circle = {
  id: "CIR-P5",
  name: "حلقة الإمام نافع",
  type: "تحفيظ",
  ageGroup: "متوسط",
  teacherId: "TCH-P5",
  createdAt: "2026-01-01T00:00:00.000Z",
};

const sampleTeacher: Teacher = {
  id: "TCH-P5",
  fullName: "الشيخ عبدالله القحطاني",
  name: "الشيخ عبدالله القحطاني",
  idNumber: "1022334455",
  phone: "0501112233",
  receiveMessages: true,
  specialization: "إقراء",
  status: "active",
  registrationDate: "2026-01-01T00:00:00.000Z",
  username: "abdullah_t",
  role: "teacher",
};

const sampleStudent: Student = {
  id: "STU-P5-1",
  fullName: "عمر خالد الحربي",
  age: 13,
  gradeLevel: "أول متوسط",
  language: "العربية",
  nationality: "سعودي",
  circleId: "CIR-P5",
  idNumber: "1099887766",
  phone: "0504445566",
  guardianName: "خالد الحربي",
  guardianPhone: "0504445567",
  guardianRelation: "أب",
  emergencyPhone: "0504445568",
  emergencyRelation: "أب",
  receiveMessages: true,
  guardianReceiveMessages: true,
  status: "active",
  enrollmentStatus: "regular",
  registrationDate: "2026-01-01T00:00:00.000Z",
  smartPlan: {
    currentSurah: 78,
    currentAyah: 1,
    cumulativeStartSurah: 78,
    cumulativeStartAyah: 1,
    cumulativePagesAccumulated: 0,
    cumulativeCapPages: 10,
    reviewTrack: "half_juz",
    assignedTrack: "general",
    targetLinesPerDay: 15,
    enableMemorization: true,
    enableCumulative: true,
    enableReview: false,
    memorizationDirection: "forward",
  },
  dailyProgressRecords: [],
  trackingData: {},
  manualTrackingData: {},
};

const sampleStudent2: Student = {
  ...sampleStudent,
  id: "STU-P5-2",
  fullName: "يوسف سعد العتيبي",
  idNumber: "1099887767",
};

const sampleAttendance: AttendanceRecord[] = [
  {
    id: "2026-10-12_STU-P5-1",
    studentId: "STU-P5-1",
    date: "2026-10-12",
    status: "present",
    trackingYear: 1447,
    trackingMonth: 3,
  },
];

// 1. Compatibility Facade Parity
runTest("توافق واجهة SmartTrackingSession القديمة مع مجلد الميزة الجديد و AppComponents", () => {
  assert.equal(LegacySmartTracking, SmartTrackingSession);
  assert.equal(AppCompSmartTracking, SmartTrackingSession);
});

// 2. Smart Tracking Pure Service: Display Date, Badges & Line Targets
runTest("خدمات الرصد الذكي: تنسيق التاريخ، شارات المسار، والهدف الفعلي للأسطر", () => {
  const dateInfo = getDisplayDateInfo("2026-10-12");
  assert.equal(dateInfo.isoDate, "2026-10-12");
  assert.equal(dateInfo.year, 2026);
  assert.equal(dateInfo.dayNum, 12);

  const badge = resolveTrackBadgeInfo(sampleStudent.smartPlan!, []);
  assert.ok(badge.label.includes("المسار العام"));

  const linesTarget = resolveEffectiveLinesTarget(sampleStudent.smartPlan!, [], DEFAULT_TRACKING_SETTINGS);
  assert.equal(linesTarget, 15);

  const compact = buildCompactCumulativeText({
    fromSurah: 78,
    fromAyah: 1,
    toSurah: 78,
    toAyah: 30,
    linesCount: 15,
    pagesCount: 1,
    displayText: "النبأ 1 - 30",
  });
  assert.ok(compact.includes("1 - 30"));
});

// 3. Smart Tracking Pure Service: Approve, Edit, Delete, Absent & Auto Attendance
runTest("خدمات الرصد الذكي: اعتماد جلسة تسميع وترقية المقرر ثم تعديلها وحذفها", () => {
  const memSeg: CurriculumSegment = calculateTargetSegment(78, 1, 15, "forward");
  const cumSeg: CurriculumSegment = { ...memSeg };
  const weeklyTarget = calculateStudentWeeklyTarget(sampleStudent, DEFAULT_TRACKING_SETTINGS);
  const testDate = "2026-10-12";

  // Approve session with 2 mem mistakes + 1 cum mistake = 3 total mistakes
  const approved = buildApprovedSessionPayload({
    student: sampleStudent,
    studentPlan: sampleStudent.smartPlan!,
    selectedDateIso: testDate,
    selectedWeekNum: 2,
    year: 1447,
    month: 3,
    attendanceStatus: "present",
    isMemEnabled: true,
    isCumEnabled: true,
    isRevEnabled: false,
    memApproved: true,
    cumApproved: true,
    reviewApproved: false,
    memMistakes: 2,
    cumMistakes: 1,
    revMistakes: 0,
    memRating: "very_good",
    forceCloseGap: false,
    currentMemorizationSegment: memSeg,
    currentCumulativeSegment: cumSeg,
    selectedReviewBlockId: "",
    availableReviewBlocks: [],
    weeklyTarget,
    now: new Date("2026-10-12T10:00:00.000Z"),
  });

  assert.equal(approved.isAbsentSession, false);
  assert.equal(approved.newProgressRecord.mistakesCount, 3);
  assert.equal(approved.newProgressRecord.memorizationPages, memSeg.pagesCount);
  assert.equal(approved.updatedStudent.dailyProgressRecords?.length, 1);
  // Plan must advance beyond surah 78 ayah 1
  const nextSurah = approved.updatedStudent.smartPlan!.currentSurah;
  const nextAyah = approved.updatedStudent.smartPlan!.currentAyah;
  assert.ok(nextSurah > 78 || nextAyah > 1, "Plan should advance after approved memorization");

  // Edit session: change mistakes to 1 + 0 = 1
  const edited = buildEditedSessionPayload({
    student: approved.updatedStudent,
    studentPlan: approved.updatedStudent.smartPlan!,
    recordForSelectedDate: approved.newProgressRecord,
    selectedDateIso: testDate,
    selectedWeekNum: 2,
    year: 1447,
    month: 3,
    isMemEnabled: true,
    isCumEnabled: true,
    isRevEnabled: false,
    memApproved: true,
    cumApproved: true,
    reviewApproved: false,
    memMistakes: 1,
    cumMistakes: 0,
    revMistakes: 0,
    memRating: "excellent",
    currentMemorizationSegment: memSeg,
    currentCumulativeSegment: cumSeg,
    now: new Date("2026-10-12T10:30:00.000Z"),
  });

  assert.equal(edited.updatedStudent.dailyProgressRecords?.[0].mistakesCount, 1);
  assert.equal(edited.updatedStudent.dailyProgressRecords?.[0].rating, "excellent");

  // Delete session: restores plan start pointer and removes record
  const deleted = buildDeletedSessionPayload(
    edited.updatedStudent,
    edited.updatedStudent.dailyProgressRecords![0],
    testDate,
    2,
    1447,
    3,
    new Date("2026-10-12T11:00:00.000Z"),
  );
  assert.equal(deleted.dailyProgressRecords?.length, 0);
  assert.equal(deleted.smartPlan?.currentSurah, 78);
  assert.equal(deleted.smartPlan?.currentAyah, 1);

  // Absent session: zero pages and plan stays at 78:1
  const absentRes = buildApprovedSessionPayload({
    student: sampleStudent,
    studentPlan: sampleStudent.smartPlan!,
    selectedDateIso: testDate,
    selectedWeekNum: 2,
    year: 1447,
    month: 3,
    attendanceStatus: "absent",
    isMemEnabled: true,
    isCumEnabled: true,
    isRevEnabled: false,
    memApproved: true,
    cumApproved: true,
    reviewApproved: false,
    memMistakes: 0,
    cumMistakes: 0,
    revMistakes: 0,
    memRating: "excellent",
    forceCloseGap: false,
    currentMemorizationSegment: memSeg,
    currentCumulativeSegment: cumSeg,
    selectedReviewBlockId: "",
    availableReviewBlocks: [],
    weeklyTarget,
    now: new Date("2026-10-12T10:00:00.000Z"),
  });
  assert.equal(absentRes.isAbsentSession, true);
  assert.equal(absentRes.newProgressRecord.totalPages, 0);
  assert.ok(absentRes.newProgressRecord.memorizationDetails?.displayText.includes("غائب"));
  assert.equal(absentRes.updatedStudent.smartPlan?.currentSurah, 78);
  assert.equal(absentRes.updatedStudent.smartPlan?.currentAyah, 1);

  // Auto attendance record builder
  const autoAtt = buildAutoAttendanceRecord(
    [],
    sampleStudent.id,
    testDate,
    "present",
    1447,
    3,
    "2026-10-12T10:00:00.000Z",
  );
  assert.equal(autoAtt.newAttRecord.status, "present");
  assert.equal(autoAtt.nextList.length, 1);
});

// 4. resolveStudentStats parity with baseline scoring engines
runTest("تكافؤ resolveStudentStats المفصول من App.tsx مع محركات الدرجات المرجعية", () => {
  const ctx = {
    studentRecords: sampleAttendance,
    archives: [],
    activeTrackingYear: 1447,
    activeTrackingMonth: 3,
    globalCircleSettings: DEFAULT_TRACKING_SETTINGS,
    getCircleTracks: () => [],
    getCircleGeneralSettings: () => null,
  };

  // On-leave student always gets 100
  const leaveStats = resolveStudentStats(ctx, { ...sampleStudent, enrollmentStatus: "on_leave" }, "daily", {
    date: "2026-10-12",
  });
  assert.equal(leaveStats.overall, 100);
  assert.equal(leaveStats.academicScore, 100);

  // Weekly score parity with calculateStudentWeekScore
  const studentWithRecord: Student = {
    ...sampleStudent,
    trackingData: {
      "1-0-memorization-amount": "1",
      "1-0-memorization-mistakes": "1",
      "1-memorization-total": "5",
    },
  };
  const resolvedWeek = resolveStudentStats(ctx, studentWithRecord, "week", { year: 1447, month: 3, week: 1 });
  const directWeek = calculateStudentWeekScore(
    studentWithRecord,
    1447,
    3,
    1,
    sampleAttendance,
    studentWithRecord.dailyProgressRecords || [],
  );
  assert.equal(resolvedWeek.hasData, directWeek.hasData);
  assert.equal(resolvedWeek.overall, directWeek.hasData ? directWeek.compositeScore : null);

  // Monthly score parity with calculateStudentMonthScore
  const resolvedMonth = resolveStudentStats(ctx, studentWithRecord, "month", { year: 1447, month: 3 });
  const directMonth = calculateStudentMonthScore(
    studentWithRecord,
    1447,
    3,
    sampleAttendance,
    studentWithRecord.dailyProgressRecords || [],
  );
  assert.equal(resolvedMonth.hasData, directMonth.hasData);
  assert.equal(resolvedMonth.overall, directMonth.hasData ? directMonth.compositeScore : null);
});

// 5. SSR Render Checks for SmartTrackingSession, ManualTrackingView & AttendanceView
runTest("عرض مكونات الرصد الذكي واليدوي والحضور (SSR بدون أخطاء)", () => {
  const smartHtml = renderToStaticMarkup(
    React.createElement(
      CircleSettingsProvider,
      null,
      React.createElement(SmartTrackingSession, {
        student: sampleStudent,
        onUpdateStudent: () => {},
        onBack: () => {},
        studentsList: [sampleStudent, sampleStudent2],
        onChangeStudent: () => {},
        year: 1447,
        month: 3,
      }),
    ),
  );
  assert.ok(smartHtml.includes("عمر خالد الحربي"), "SmartTrackingSession should render student name");
  assert.ok(smartHtml.includes("اعتماد رصد اليوم"), "SmartTrackingSession should render approve button");

  const manualHtml = renderToStaticMarkup(
    React.createElement(
      CircleSettingsProvider,
      null,
      React.createElement(ManualTrackingView, {
        students: [sampleStudent, sampleStudent2],
        circles: [sampleCircle],
        updateStudent: () => {},
        manualTrackingEnabled: true,
        setManualTrackingEnabled: () => {},
        currentYear: 1447,
        currentMonth: 3,
      }),
    ),
  );
  assert.ok(manualHtml.includes("عمر خالد الحربي"), "ManualTrackingView should render student name");

  const attHtml = renderToStaticMarkup(
    React.createElement(AttendanceView, {
      students: [sampleStudent, sampleStudent2],
      records: sampleAttendance,
      attendanceDate: "2026-10-12",
      setAttendanceDate: () => {},
      markAttendance: () => {},
      onResetClick: () => {},
      circles: [sampleCircle],
    }),
  );
  assert.ok(attHtml.includes("عمر خالد الحربي"), "AttendanceView should render student name");
});

// 6. SSR Render Checks for Decomposed App Shell Components
runTest("عرض مكونات هيكل App المفككة (AppSidebar, AppHeader, AppMobileNav, DashboardCirclesView, DirectoryView)", () => {
  const activeUser = {
    id: "ADM-1",
    fullName: "مدير المجمع",
    username: "admin",
    role: "admin" as const,
  };

  const sidebarHtml = renderToStaticMarkup(
    React.createElement(AppSidebar, {
      siteName: "مجمع تحبير القرآني",
      siteLogo: "",
      activeUser,
      currentView: "dashboard",
      setCurrentView: () => {},
      sidebarCategories: DEFAULT_CATEGORIES,
      saveSidebarCategories: () => {},
      activeSidebarCategory: null,
      setActiveSidebarCategory: () => {},
      setEditingSidebarCategory: () => {},
      isMobileMenuOpen: false,
      setIsMobileMenuOpen: () => {},
      isSidebarCollapsed: false,
      toggleSidebar: () => {},
      isViewAllowed: () => true,
      onLogout: () => {},
    }),
  );
  assert.ok(sidebarHtml.includes("مجمع تحبير القرآني"), "AppSidebar should render site name");

  const headerHtml = renderToStaticMarkup(
    React.createElement(AppHeader, {
      hideOnMobile: false,
      currentView: "dashboard",
      selectedCircle: null,
      activeUser,
      teachers: [sampleTeacher],
      systemHijriDate: { year: 1447, month: 3, day: 15, monthName: "ربيع الأول" },
      activeTrackingYear: 1447,
      activeTrackingMonth: 3,
      globalPeriodFilter: "all",
      setGlobalPeriodFilter: () => {},
      liteMode: false,
      toggleLiteMode: () => {},
      syncSuccessMsg: null,
      syncError: null,
      isPushing: false,
      isPulling: false,
      onPushToCloud: () => {},
      onPullFromCloud: () => {},
      onOpenMobileMenu: () => {},
      onOpenAddTeacher: () => {},
      onOpenCloseMonth: () => {},
      onOpenAddCircle: () => {},
      onOpenCsvImport: () => {},
      onOpenAddStudent: () => {},
    }),
  );
  assert.ok(headerHtml.includes("إضافة حلقة"), "AppHeader should render dashboard action button");

  const mobileNavHtml = renderToStaticMarkup(
    React.createElement(AppMobileNav, {
      selectedCircle: null,
      currentView: "dashboard",
      setCurrentView: () => {},
      isMobileMoreOpen: false,
      setIsMobileMoreOpen: () => {},
      primaryMobileViews: [{ id: "dashboard", label: "الحلقات", icon: React.createElement("span") }],
      overflowMobileViews: [],
      isCurrentViewInOverflow: false,
      primaryCircleViews: [],
      overflowCircleViews: [],
      isCurrentCircleViewInOverflow: false,
    }),
  );
  assert.ok(mobileNavHtml.includes("الحلقات"), "AppMobileNav should render primary mobile view");

  const dashboardHtml = renderToStaticMarkup(
    React.createElement(DashboardCirclesView, {
      activeUser,
      showQuickStats: true,
      circlesToDisplay: [sampleCircle],
      studentsToDisplay: [sampleStudent, sampleStudent2],
      teachers: [sampleTeacher],
      dashTotalStudentsCount: 2,
      dashStudentPresentCount: 1,
      dashStudentAbsentCount: 0,
      dashStudentAttendancePct: 50,
      dashTotalTeachersCount: 1,
      dashTeacherPresentCount: 1,
      onEditCircle: () => {},
      onManageCircle: () => {},
      onDeleteCircle: () => {},
      onSelectCircle: () => {},
      onOpenCircleReports: () => {},
    }),
  );
  assert.ok(dashboardHtml.includes("حلقة الإمام نافع"), "DashboardCirclesView should render circle card");

  const dirHtml = renderToStaticMarkup(
    React.createElement(StudentsAndTeachersDirectoryView, {
      currentView: "students",
      activeUser,
      students: [sampleStudent, sampleStudent2],
      studentsToDisplay: [sampleStudent, sampleStudent2],
      filteredStudents: [sampleStudent, sampleStudent2],
      studentsLoading: false,
      teachers: [sampleTeacher],
      filteredTeachers: [sampleTeacher],
      teachersLoading: false,
      circles: [sampleCircle],
      activeTrackingMonth: 3,
      activeTrackingYear: 1447,
      onChangeTrackingMonth: () => {},
      onChangeTrackingYear: () => {},
      searchQuery: "",
      setSearchQuery: () => {},
      showStudentFilters: false,
      setShowStudentFilters: () => {},
      studentCircleFilter: "all",
      setStudentCircleFilter: () => {},
      studentAttendanceFilter: "all",
      setStudentAttendanceFilter: () => {},
      studentStatusFilter: "all",
      setStudentStatusFilter: () => {},
      studentVerificationFilter: "all",
      setStudentVerificationFilter: () => {},
      studentRegistrationFilter: "all",
      setStudentRegistrationFilter: () => {},
      studentDateFrom: "",
      studentDateTo: "",
      studentIsNewFilter: false,
      setStudentIsNewFilter: () => {},
      onClearAllFilters: () => {},
      onOpenCustomDateModal: () => {},
      isSelectionMode: false,
      setIsSelectionMode: () => {},
      selectedStudentsList: [],
      setSelectedStudentsList: () => {},
      onSelectAllStudents: () => {},
      onOpenMoveStudents: () => {},
      onOpenCsvImport: () => {},
      onOpenBatchPerformanceReport: () => {},
      onOpenDownloadDataModal: () => {},
      onDownloadSelected: () => {},
      onOpenBatchStatusModal: () => {},
      onLinkSiblings: () => {},
      onUnlinkSiblings: () => {},
      onRemoveNewBadge: () => {},
      onOpenBatchResetRecordsModal: () => {},
      batchStatusNotice: null,
      setBatchStatusNotice: () => {},
      onSelectStudentForTracking: () => {},
      onOpenStudentDetails: () => {},
      onEditStudent: () => {},
      onConfirmDelete: () => {},
      onEditTeacher: () => {},
      onShowTeacherDetails: () => {},
      onSetupTeacherAccount: () => {},
      onDeleteTeacherAccount: () => {},
      setCurrentView: () => {},
    }),
  );
  assert.ok(dirHtml.includes("عمر خالد الحربي"), "StudentsAndTeachersDirectoryView should render students list");
});

runTest("تمييز التاريخ القادم والسابق واليوم في بطاقة الرصد الذكي (StudentProfileBanner SSR)", () => {
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const tomorrowIso = `${tomorrow.getFullYear()}-${String(tomorrow.getMonth() + 1).padStart(2, "0")}-${String(tomorrow.getDate()).padStart(2, "0")}`;
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  const yesterdayIso = `${yesterday.getFullYear()}-${String(yesterday.getMonth() + 1).padStart(2, "0")}-${String(yesterday.getDate()).padStart(2, "0")}`;

  const baseProps = {
    student: sampleStudent,
    studentPlan: sampleStudent.smartPlan!,
    trackInfo: { label: "مسار عام", color: "bg-emerald-100", dot: "bg-emerald-500", desc: "اختبار" },
    effectiveLinesTarget: 15,
    weeklyTotalTargetPages: 5,
    compactCumulativeText: "النبأ 1 - 15",
    cumulativeDisplayText: "النبأ 1 - 15",
    currentActualWeek: 1,
    selectedWeekNum: 1,
    onSelectWeek: () => {},
    onSelectDateIso: () => {},
    hasNewerDate: true,
    recordsByDateMap: new Map(),
    showCalendarPicker: false,
    setShowCalendarPicker: () => {},
    calNavYear: tomorrow.getFullYear(),
    setCalNavYear: () => {},
    calNavMonth: tomorrow.getMonth(),
    setCalNavMonth: () => {},
    onPrevCalMonth: () => {},
    onNextCalMonth: () => {},
    onGoToOlderDate: () => {},
    onGoToNewerDate: () => {},
    onGoToTodayDate: () => {},
    onExitEditMode: () => {},
  };

  const futureHtml = renderToStaticMarkup(
    React.createElement(StudentProfileBanner, {
      ...baseProps,
      selectedDateIso: tomorrowIso,
      isSelectedToday: false,
      isSelectedFuture: true,
      currentDateInfo: getDisplayDateInfo(tomorrowIso),
    }),
  );
  assert.ok(futureHtml.includes("bg-amber-600"), "Future date box should use amber highlight");
  assert.ok(futureHtml.includes("(يوم قادم)"), "Future date box should display '(يوم قادم)' label");

  const pastHtml = renderToStaticMarkup(
    React.createElement(StudentProfileBanner, {
      ...baseProps,
      selectedDateIso: yesterdayIso,
      isSelectedToday: false,
      isSelectedFuture: false,
      currentDateInfo: getDisplayDateInfo(yesterdayIso),
    }),
  );
  assert.ok(pastHtml.includes("bg-indigo-600"), "Past date box should use indigo highlight");
  assert.ok(pastHtml.includes("(سابق)"), "Past date box should display '(سابق)' label");
});

runTest("اختصار إعداد المقررات في قائمة المزيد للهواتف والتنقل بالأسهم بين الطلاب (CurriculumQuickSetupView SSR)", () => {
  assert.ok(VIEWS_INFO.curriculumSetup, "VIEWS_INFO should define curriculumSetup");
  assert.equal(VIEWS_INFO.curriculumSetup.label, "إعداد المقررات");

  const secondStudent: Student = {
    ...sampleStudent,
    id: "stu-502",
    fullName: "زيد عبد الله الأنصاري",
  };

  const quickSetupHtml = renderToStaticMarkup(
    React.createElement(
      CircleSettingsProvider,
      null,
      React.createElement(CurriculumQuickSetupView, {
        students: [sampleStudent, secondStudent],
        circles: [sampleCircle],
        selectedCircle: sampleCircle,
        onUpdateStudent: () => {},
      }),
    ),
  );

  assert.ok(quickSetupHtml.includes("إعداد المقررات السريع"));
  assert.ok(quickSetupHtml.includes("1 من 2"));
  assert.ok(quickSetupHtml.includes("السابق"));
  assert.ok(quickSetupHtml.includes("التالي"));
  assert.ok(quickSetupHtml.includes(sampleStudent.fullName));
});

runTest("شريط تقدم الرصد اليومي للمعلم (العادي والوضع السريع) وأزرار + و - السريعة لآية النهاية", () => {
  const teacherUser = {
    id: "TCH-P5",
    fullName: "الشيخ عبدالله القحطاني",
    username: "abdullah_t",
    role: "teacher" as const,
  };

  const todayIso = new Date().toISOString().split("T")[0];
  const trackedStudent: Student = {
    ...sampleStudent,
    dailyProgressRecords: [
      {
        id: "REC-TODAY-1",
        studentId: sampleStudent.id,
        date: todayIso,
        trackingYear: 1447,
        trackingMonth: 3,
        trackingMode: "smart",
        memorizationPages: 1,
        cumulativePages: 1,
        reviewPages: 0,
        totalPages: 2,
        mistakesCount: 0,
        createdAt: todayIso,
      },
    ],
  };

  // 1 of 2 students tracked, 2 of 2 students attended => (1 + 2) / 4 = 75% (Stage 3 flame)
  const todayAttendanceRecords = [
    {
      id: "ATT-1",
      studentId: sampleStudent.id,
      date: todayIso,
      status: "present" as const,
      recordedBy: teacherUser.id,
    },
    {
      id: "ATT-2",
      studentId: sampleStudent2.id,
      date: todayIso,
      status: "present" as const,
      recordedBy: teacherUser.id,
    },
  ];

  // Standard Mode (liteMode = false)
  const normalDashHtml = renderToStaticMarkup(
    React.createElement(DashboardCirclesView, {
      activeUser: teacherUser,
      showQuickStats: true,
      circlesToDisplay: [sampleCircle],
      studentsToDisplay: [trackedStudent, sampleStudent2],
      teachers: [sampleTeacher],
      dashTotalStudentsCount: 2,
      dashStudentPresentCount: 2,
      dashStudentAbsentCount: 0,
      dashStudentAttendancePct: 100,
      dashTotalTeachersCount: 1,
      dashTeacherPresentCount: 1,
      onEditCircle: () => {},
      onManageCircle: () => {},
      onDeleteCircle: () => {},
      onSelectCircle: () => {},
      onOpenCircleReports: () => {},
      attendanceDate: todayIso,
      studentRecords: todayAttendanceRecords,
      liteMode: false,
      onStartStudentTracking: () => {},
      onOpenAttendanceView: () => {},
    }),
  );
  assert.ok(normalDashHtml.includes("75%"), "Teacher dashboard should show 75% combined Tracking + Attendance completion");
  assert.ok(normalDashHtml.includes("الرصد: 1/2"), "Teacher dashboard should display tracking count");
  assert.ok(normalDashHtml.includes("التحضير: 2/2"), "Teacher dashboard should display attendance count");
  assert.ok(normalDashHtml.includes("tahbeer-flame-stage-3"), "Standard mode at 75% should activate stage 3 flame animation");
  assert.ok(normalDashHtml.includes("٧٥٪ اشتعال"), "Standard mode should show sleek milestone labels");
  assert.ok(!normalDashHtml.includes("1/2 (50%)"), "Removed per-circle sub-cards strip should not be rendered");

  // Fast Mode (liteMode = true)
  const liteDashHtml = renderToStaticMarkup(
    React.createElement(DashboardCirclesView, {
      activeUser: teacherUser,
      showQuickStats: true,
      circlesToDisplay: [sampleCircle],
      studentsToDisplay: [trackedStudent, sampleStudent2],
      teachers: [sampleTeacher],
      dashTotalStudentsCount: 2,
      dashStudentPresentCount: 2,
      dashStudentAbsentCount: 0,
      dashStudentAttendancePct: 100,
      dashTotalTeachersCount: 1,
      dashTeacherPresentCount: 1,
      onEditCircle: () => {},
      onManageCircle: () => {},
      onDeleteCircle: () => {},
      onSelectCircle: () => {},
      onOpenCircleReports: () => {},
      attendanceDate: todayIso,
      studentRecords: todayAttendanceRecords,
      liteMode: true,
      onStartStudentTracking: () => {},
      onOpenAttendanceView: () => {},
    }),
  );
  assert.ok(liteDashHtml.includes("الإنجاز اليومي:"), "Lite mode should show ultra-slim progress bar");
  assert.ok(liteDashHtml.includes("75%"), "Lite mode should preserve combined completion percentage");
  assert.ok(!liteDashHtml.includes("tahbeer-flame-stage-"), "Lite mode should strip flame animations");
  assert.ok(!liteDashHtml.includes("٥٠٪ منتصف الطريق"), "Lite mode should strip decorative milestones");

  // Quick End-Ayah Stepper in SmartTrackingSession
  const smartHtml = renderToStaticMarkup(
    React.createElement(
      CircleSettingsProvider,
      null,
      React.createElement(SmartTrackingSession, {
        student: sampleStudent,
        onUpdateStudent: () => {},
        onBack: () => {},
        studentsList: [sampleStudent, sampleStudent2],
        onChangeStudent: () => {},
        year: 1447,
        month: 3,
      }),
    ),
  );
  assert.ok(smartHtml.includes("إلى الآية:"), "SmartTrackingSession should render quick end-ayah stepper label");
  assert.ok(smartHtml.includes("زيادة آية النهاية"), "SmartTrackingSession should render + end-ayah button");
  assert.ok(smartHtml.includes("إنقاص آية النهاية"), "SmartTrackingSession should render - end-ayah button");
});

// 10. Last Reached Ayah -> Next Tracking Start & Collapsed-by-default Curriculum Accordions
runTest("احتساب بداية الحفظ من الآية التالية لآخر ما وصل له الطالب وطيّ أقسام المقررات افتراضياً", () => {
  // Surah 99 (Al-Zalzalah, 8 ayahs)
  const after3 = resolveNextMemorizationStart(99, 3, "backward");
  assert.equal(after3.currentSurah, 99);
  assert.equal(after3.currentAyah, 4, "Finished ayah 3 -> tracking must start at ayah 4");
  assert.equal(after3.movedToNextSurah, false);

  const atZero = resolveNextMemorizationStart(99, 0, "backward");
  assert.equal(atZero.currentSurah, 99);
  assert.equal(atZero.currentAyah, 1, "Reached 0 -> tracking must start at ayah 1");

  const finishedSurahBackward = resolveNextMemorizationStart(99, 8, "backward");
  assert.equal(finishedSurahBackward.currentSurah, 98, "Finished last ayah backward -> next surah 98");
  assert.equal(finishedSurahBackward.currentAyah, 1);
  assert.equal(finishedSurahBackward.movedToNextSurah, true);

  const finishedSurahForward = resolveNextMemorizationStart(99, 8, "forward");
  assert.equal(finishedSurahForward.currentSurah, 100, "Finished last ayah forward -> next surah 100");
  assert.equal(finishedSurahForward.currentAyah, 1);
  assert.equal(finishedSurahForward.movedToNextSurah, true);

  // Round-trip derivation
  assert.deepEqual(deriveLastReachedFromPlan(99, 4), { reachedSurah: 99, reachedAyah: 3 });
  assert.deepEqual(deriveLastReachedFromPlan(99, 1), { reachedSurah: 99, reachedAyah: 0 });

  // StudentSmartSetup SSR must render all 4 accordions collapsed by default
  const setupHtml = renderToStaticMarkup(
    React.createElement(
      CircleSettingsProvider,
      null,
      React.createElement(StudentSmartSetup, {
        plan: {
          currentSurah: 99,
          currentAyah: 4,
          targetLinesPerDay: 15,
          memorizationDirection: "backward",
          cumulativeDirection: "backward",
          reviewDirection: "backward",
          cumulativeMode: "accumulative",
          reviewTrack: "half_juz",
        },
        onChange: () => {},
      }),
    ),
  );
  assert.ok(setupHtml.includes("2. إعداد مقرر الحفظ"), "Section 2 header should be visible");
  assert.ok(setupHtml.includes("الزلزلة (4)"), "Header badge should reflect tracking start ayah 4");
  assert.ok(
    !setupHtml.includes("اتجاه مسار الحفظ"),
    "Section 2 body must start collapsed by default on initial open",
  );
  assert.ok(
    !setupHtml.includes("آخر ما وصل له الطالب · تبدأ المتابعة من"),
    "Section 2 inner controls should not render while collapsed by default",
  );
});

console.log(`\n🎉 اكتملت جميع اختبارات المرحلة الخامسة بنجاح (${passed}/${passed})!`);
process.exit(0);
