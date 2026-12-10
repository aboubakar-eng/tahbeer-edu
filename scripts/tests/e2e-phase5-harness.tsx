/**
 * @module scripts/tests/e2e-phase5-harness
 * بيئة اختبار متصفح معزولة للمرحلة الخامسة (Phase 5 E2E Harness):
 * تختبر الرصد الذكي (تسجيل الأخطاء، حفظ التسميع، ترقية خطة الطالب، الانتقال بين الطلاب، إعادة التحميل، التعديل والحذف)،
 * الرصد اليدوي، الحضور والغياب، والتنقل والصلاحيات في هيكل التطبيق المفكك من App.tsx.
 */

import React, { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import "../../src/index.css";

import { CircleSettingsProvider } from "../../src/context/CircleSettingsContext";
import { SmartTrackingSession } from "../../src/features/tracking";
import { ManualTrackingView } from "../../src/components/ManualTrackingView";
import { AttendanceView } from "../../src/components/AttendanceView";
import { AppHeader, AppSidebar, DashboardCirclesView, AppViewId, ActiveUser } from "../../src/app";
import { DEFAULT_CATEGORIES } from "../../src/config/navigation";
import { AttendanceRecord, AttendanceStatus, Circle, Student, Teacher } from "../../src/types";

const STORAGE_STUDENTS_KEY = "sms_e2e_phase5_students";
const STORAGE_ATTENDANCE_KEY = "sms_e2e_phase5_attendance";

const INITIAL_CIRCLE: Circle = {
  id: "CIR-E2E-5",
  name: "حلقة الإمام نافع",
  type: "تحفيظ",
  ageGroup: "متوسط",
  teacherId: "TCH-E2E-5",
  createdAt: "2026-01-01T00:00:00.000Z",
};

const INITIAL_TEACHER: Teacher = {
  id: "TCH-E2E-5",
  fullName: "الشيخ عبدالله القحطاني",
  name: "الشيخ عبدالله القحطاني",
  idNumber: "1022334455",
  phone: "0501112233",
  receiveMessages: true,
  specialization: "إقراء",
  status: "active",
  registrationDate: "2026-01-01T00:00:00.000Z",
  username: "abdullah_e2e",
  role: "teacher",
};

const INITIAL_STUDENTS: Student[] = [
  {
    id: "STU-E2E-1",
    fullName: "عمر خالد الحربي",
    age: 13,
    gradeLevel: "أول متوسط",
    language: "العربية",
    nationality: "سعودي",
    circleId: "CIR-E2E-5",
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
  },
  {
    id: "STU-E2E-2",
    fullName: "يوسف سعد العتيبي",
    age: 14,
    gradeLevel: "ثاني متوسط",
    language: "العربية",
    nationality: "سعودي",
    circleId: "CIR-E2E-5",
    idNumber: "1099887767",
    phone: "0504445569",
    guardianName: "سعد العتيبي",
    guardianPhone: "0504445570",
    guardianRelation: "أب",
    emergencyPhone: "0504445571",
    emergencyRelation: "أب",
    receiveMessages: true,
    guardianReceiveMessages: true,
    status: "active",
    enrollmentStatus: "regular",
    registrationDate: "2026-01-01T00:00:00.000Z",
    smartPlan: {
      currentSurah: 79,
      currentAyah: 1,
      cumulativeStartSurah: 79,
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
  },
];

function loadInitialStudents(): Student[] {
  try {
    const raw = localStorage.getItem(STORAGE_STUDENTS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {
    // fallback
  }
  return INITIAL_STUDENTS;
}

function loadInitialAttendance(): AttendanceRecord[] {
  try {
    const raw = localStorage.getItem(STORAGE_ATTENDANCE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // fallback
  }
  return [];
}

function Phase5E2EHarness() {
  const [mode, setMode] = useState<"smart" | "manual" | "attendance" | "shell">("smart");
  const [students, setStudents] = useState<Student[]>(loadInitialStudents);
  const [activeStudentId, setActiveStudentId] = useState<string>(() => loadInitialStudents()[0].id);
  const [attendanceRecords, setAttendanceRecords] = useState<AttendanceRecord[]>(loadInitialAttendance);
  const [attendanceDate, setAttendanceDate] = useState<string>("2026-10-12");
  const [manualEnabled, setManualEnabled] = useState<boolean>(true);

  // Shell & Permissions test state
  const [currentView, setCurrentView] = useState<AppViewId>("dashboard");
  const [userRole, setUserRole] = useState<"admin" | "teacher">("admin");
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState<boolean>(false);
  const [sidebarCategories, setSidebarCategories] = useState(DEFAULT_CATEGORIES);
  const [activeSidebarCategory, setActiveSidebarCategory] = useState<string | null>(
    DEFAULT_CATEGORIES[0]?.id || null,
  );

  const activeUser: ActiveUser =
    userRole === "admin"
      ? { id: "ADM-E2E", fullName: "مدير الاختبار", username: "admin_e2e", role: "admin" }
      : { id: "TCH-E2E-5", fullName: "الشيخ عبدالله القحطاني", username: "abdullah_e2e", role: "teacher" };

  useEffect(() => {
    localStorage.setItem(STORAGE_STUDENTS_KEY, JSON.stringify(students));
  }, [students]);

  useEffect(() => {
    localStorage.setItem(STORAGE_ATTENDANCE_KEY, JSON.stringify(attendanceRecords));
  }, [attendanceRecords]);

  const activeStudent = students.find((s) => s.id === activeStudentId) || students[0];

  const handleUpdateStudent = (updated: Student) => {
    setStudents((prev) => {
      const next = prev.map((s) => (s.id === updated.id ? updated : s));
      localStorage.setItem(STORAGE_STUDENTS_KEY, JSON.stringify(next));
      return next;
    });
  };

  const handleMarkAttendance = (date: string, id: string, status: AttendanceStatus, note?: string) => {
    setAttendanceRecords((prev) => {
      const filtered = prev.filter((r) => !(r.date === date && r.studentId === id));
      const next: AttendanceRecord[] = [
        {
          id: `${date}_${id}`,
          date,
          studentId: id,
          status,
          note,
          trackingYear: 1447,
          trackingMonth: 3,
        },
        ...filtered,
      ];
      localStorage.setItem(STORAGE_ATTENDANCE_KEY, JSON.stringify(next));
      return next;
    });
  };

  const isViewAllowed = (viewId: string) => {
    if (userRole === "teacher") {
      return !["teachers", "settings", "teacherAttendance"].includes(viewId);
    }
    return true;
  };

  return (
    <CircleSettingsProvider>
      <div className="min-h-screen bg-slate-50 font-sans pt-10" dir="rtl">
        {/* Harness Mode Switcher Bar (z-[20000] so it stays above SmartTrackingSession z-[100]) */}
        <div className="fixed top-0 left-0 right-0 z-[20000] bg-slate-900 text-white px-4 py-1.5 flex items-center gap-2 text-xs font-bold shadow-md">
          <button
            data-testid="mode-smart"
            onClick={() => setMode("smart")}
            className={`px-2.5 py-1 rounded-lg cursor-pointer ${mode === "smart" ? "bg-emerald-600" : "bg-slate-700"}`}
          >
            الرصد الذكي
          </button>
          <button
            data-testid="mode-manual"
            onClick={() => setMode("manual")}
            className={`px-2.5 py-1 rounded-lg cursor-pointer ${mode === "manual" ? "bg-emerald-600" : "bg-slate-700"}`}
          >
            الرصد اليدوي
          </button>
          <button
            data-testid="mode-attendance"
            onClick={() => setMode("attendance")}
            className={`px-2.5 py-1 rounded-lg cursor-pointer ${mode === "attendance" ? "bg-emerald-600" : "bg-slate-700"}`}
          >
            الحضور والغياب
          </button>
          <button
            data-testid="mode-shell"
            onClick={() => setMode("shell")}
            className={`px-2.5 py-1 rounded-lg cursor-pointer ${mode === "shell" ? "bg-emerald-600" : "bg-slate-700"}`}
          >
            هيكل التطبيق
          </button>
          <button
            data-testid="toggle-role"
            onClick={() => setUserRole((r) => (r === "admin" ? "teacher" : "admin"))}
            className="px-2.5 py-1 rounded-lg bg-amber-600 text-white cursor-pointer"
          >
            الدور: {userRole}
          </button>
          <span data-testid="student-plan-pointer" className="text-amber-300 font-mono">
            {activeStudent.smartPlan?.currentSurah}:{activeStudent.smartPlan?.currentAyah}
          </span>
          <span data-testid="active-view-badge" className="ms-auto text-emerald-300">
            {currentView}
          </span>
        </div>

        {mode === "smart" && (
          <div className="p-4">
            <SmartTrackingSession
              student={activeStudent}
              onUpdateStudent={handleUpdateStudent}
              onBack={() => {}}
              studentsList={students}
              onChangeStudent={(stu) => setActiveStudentId(stu.id)}
              year={1447}
              month={3}
            />
          </div>
        )}

        {mode === "manual" && (
          <div className="p-4">
            <ManualTrackingView
              students={students}
              circles={[INITIAL_CIRCLE]}
              updateStudent={handleUpdateStudent}
              manualTrackingEnabled={manualEnabled}
              setManualTrackingEnabled={setManualEnabled}
              currentYear={1447}
              currentMonth={3}
            />
          </div>
        )}

        {mode === "attendance" && (
          <div className="p-4">
            <AttendanceView
              students={students}
              records={attendanceRecords}
              attendanceDate={attendanceDate}
              setAttendanceDate={setAttendanceDate}
              markAttendance={handleMarkAttendance}
              onResetClick={() => setAttendanceRecords([])}
              circles={[INITIAL_CIRCLE]}
            />
          </div>
        )}

        {mode === "shell" && (
          <div className="flex min-h-[85vh]">
            <AppSidebar
              siteName="مجمع تحبير 2.0"
              siteLogo=""
              activeUser={activeUser}
              currentView={currentView}
              setCurrentView={setCurrentView}
              sidebarCategories={sidebarCategories}
              saveSidebarCategories={setSidebarCategories}
              activeSidebarCategory={activeSidebarCategory}
              setActiveSidebarCategory={setActiveSidebarCategory}
              setEditingSidebarCategory={() => {}}
              isMobileMenuOpen={false}
              setIsMobileMenuOpen={() => {}}
              isSidebarCollapsed={isSidebarCollapsed}
              toggleSidebar={() => setIsSidebarCollapsed((prev) => !prev)}
              isViewAllowed={isViewAllowed}
              onLogout={() => {}}
            />
            <div className="flex-1 flex flex-col min-w-0">
              <AppHeader
                hideOnMobile={false}
                currentView={currentView}
                selectedCircle={null}
                activeUser={activeUser}
                teachers={[INITIAL_TEACHER]}
                systemHijriDate={{ year: 1447, month: 3, day: 15, monthName: "ربيع الأول" }}
                activeTrackingYear={1447}
                activeTrackingMonth={3}
                globalPeriodFilter="all"
                setGlobalPeriodFilter={() => {}}
                liteMode={false}
                toggleLiteMode={() => {}}
                syncSuccessMsg={null}
                syncError={null}
                isPushing={false}
                isPulling={false}
                onPushToCloud={() => {}}
                onPullFromCloud={() => {}}
                onOpenMobileMenu={() => {}}
                onOpenAddTeacher={() => {}}
                onOpenCloseMonth={() => {}}
                onOpenAddCircle={() => {}}
                onOpenCsvImport={() => {}}
                onOpenAddStudent={() => {}}
              />
              <main className="p-6">
                <DashboardCirclesView
                  activeUser={activeUser}
                  showQuickStats={true}
                  circlesToDisplay={[INITIAL_CIRCLE]}
                  studentsToDisplay={students}
                  teachers={[INITIAL_TEACHER]}
                  dashTotalStudentsCount={students.length}
                  dashStudentPresentCount={1}
                  dashStudentAbsentCount={0}
                  dashStudentAttendancePct={50}
                  dashTotalTeachersCount={1}
                  dashTeacherPresentCount={1}
                  onEditCircle={() => {}}
                  onManageCircle={() => {}}
                  onDeleteCircle={() => {}}
                  onSelectCircle={() => {}}
                  onOpenCircleReports={() => {}}
                />
              </main>
            </div>
          </div>
        )}
      </div>
    </CircleSettingsProvider>
  );
}

const rootEl = document.getElementById("root");
if (rootEl) {
  createRoot(rootEl).render(<Phase5E2EHarness />);
}
