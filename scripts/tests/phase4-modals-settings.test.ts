/**
 * @module scripts/tests/phase4-modals-settings.test
 * اختبارات المرحلة الرابعة (Phase 4): تفكيك AppModals.tsx وتفكيك SettingsView.tsx إلى تبويبات ومكونات مستقلة.
 * تتحقق من:
 * 1. التوافق التام بين الواجهات القديمة (`AppModals.tsx`, `SettingsView.tsx`) ومجلدات الميزات الجديدة.
 * 2. فتح وعرض جميع النوافذ المفككة الـ13 دون أخطاء.
 * 3. عرض جميع تبويبات الإعدادات الستة (`general`, `complex`, `backup`, `cloud`, `danger`, `all`) دون أخطاء.
 * 4. سلامة دوال النسخ الاحتياطي وتجميع الأرشيف وإعدادات العميل (`backupStorageUtils`).
 */

import assert from "node:assert/strict";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";

import * as LegacyAppModals from "../../src/components/AppModals";
import LegacySettingsView from "../../src/components/SettingsView";
import SettingsViewFeature, {
  extractOrSynthesizeArchivesFromPayload,
  gatherClientLocalStorageSettings,
  getActiveDatabaseStats,
} from "../../src/features/settings";
import * as SharedModals from "../../src/features/shared/modals";
import * as StudentModals from "../../src/features/students/modals";
import * as AttendanceModals from "../../src/features/attendance/modals";
import * as TeacherModals from "../../src/features/teachers/modals";
import * as CircleModals from "../../src/features/circles/modals";
import * as ReportModals from "../../src/features/reports";
import { Circle, Student, Teacher, AttendanceRecord } from "../../src/types";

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

console.log("🚀 بدء اختبارات المرحلة الرابعة (Phase 4: Modals & Tabbed Settings)...\n");

const sampleCircle: Circle = {
  id: "CIR-P4",
  name: "حلقة الإمام الكسائي",
  type: "تحفيظ",
  ageGroup: "متوسط",
  teacherId: "TCH-P4",
  createdAt: "2026-01-01T00:00:00.000Z",
};

const sampleTeacher: Teacher = {
  id: "TCH-P4",
  fullName: "الشيخ إبراهيم السالم",
  name: "الشيخ إبراهيم السالم",
  idNumber: "1022334455",
  phone: "0501112233",
  receiveMessages: true,
  specialization: "قراءات",
  status: "active",
  registrationDate: "2026-01-01T00:00:00.000Z",
  username: "ibrahim_t",
  role: "teacher",
};

const sampleStudent: Student = {
  id: "STU-P4",
  fullName: "سلمان فهد الدوسري",
  age: 14,
  gradeLevel: "ثاني متوسط",
  language: "العربية",
  nationality: "سعودي",
  circleId: "CIR-P4",
  idNumber: "1099887766",
  phone: "0504445566",
  guardianName: "فهد الدوسري",
  guardianPhone: "0504445567",
  guardianRelation: "أب",
  emergencyPhone: "0504445568",
  emergencyRelation: "أب",
  receiveMessages: true,
  guardianReceiveMessages: true,
  status: "active",
  enrollmentStatus: "regular",
  registrationDate: "2026-01-01T00:00:00.000Z",
};

const sampleRecords: AttendanceRecord[] = [
  {
    id: "ATT-P4-1",
    studentId: "STU-P4",
    date: "2026-10-12",
    status: "present",
    note: "حفظ متقن",
  },
];

// 1. توافق الواجهات القديمة (Compatibility Facades)
runTest("توافق واجهة AppModals.tsx القديمة مع جميع مجلدات الميزات الـ6", () => {
  assert.equal(LegacyAppModals.ConfirmDialog, SharedModals.ConfirmDialog);
  assert.equal(LegacyAppModals.EditCategoryModal, SharedModals.EditCategoryModal);
  assert.equal(LegacyAppModals.StudentStatsModal, StudentModals.StudentStatsModal);
  assert.equal(LegacyAppModals.DetailsModal, StudentModals.DetailsModal);
  assert.equal(LegacyAppModals.ChangeStudentStatusModal, StudentModals.ChangeStudentStatusModal);
  assert.equal(LegacyAppModals._StudentModal_Deprecated, StudentModals._StudentModal_Deprecated);
  assert.equal(LegacyAppModals.ResetAttendanceModal, AttendanceModals.ResetAttendanceModal);
  assert.equal(LegacyAppModals._InternalCloseMonthModal, AttendanceModals._InternalCloseMonthModal);
  assert.equal(LegacyAppModals.TeacherDetailsModal, TeacherModals.TeacherDetailsModal);
  assert.equal(LegacyAppModals.TeacherSetupModal, TeacherModals.TeacherSetupModal);
  assert.equal(LegacyAppModals.TeacherModal, TeacherModals.TeacherModal);
  assert.equal(LegacyAppModals.CircleModal, CircleModals.CircleModal);
  assert.equal(LegacyAppModals.ManageCircleModal, CircleModals.ManageCircleModal);
  assert.equal(LegacyAppModals.ReportCircleModal, ReportModals.ReportCircleModal);
  assert.equal(LegacyAppModals.ExportOptionsModal, ReportModals.ExportOptionsModal);
  assert.equal(LegacyAppModals.CertificateModal, ReportModals.CertificateModal);
});

runTest("توافق واجهة SettingsView.tsx القديمة مع src/features/settings/SettingsView.tsx", () => {
  assert.equal(LegacySettingsView, SettingsViewFeature);
});

// 2. اختبار عرض وفتح جميع النوافذ المفككة
runTest("فتح وعرض نوافذ المشتركة والحلقات والمعلمين والحضور والطلاب دون أخطاء", () => {
  const confirmHtml = renderToStaticMarkup(
    React.createElement(SharedModals.ConfirmDialog, {
      isOpen: true,
      onClose: () => {},
      onConfirm: () => {},
      title: "تأكيد الإجراء",
      message: "هل أنت متأكد من المتابعة؟",
    })
  );
  assert.ok(confirmHtml.includes("تأكيد الإجراء"));

  const editCatHtml = renderToStaticMarkup(
    React.createElement(SharedModals.EditCategoryModal, {
      category: { id: "cat-1", name: "الإدارة", views: ["dashboard"] },
      categories: [{ id: "cat-1", name: "الإدارة", views: ["dashboard"] }],
      onSave: () => {},
      onClose: () => {},
    })
  );
  assert.ok(editCatHtml.includes("الإدارة"));

  const circleHtml = renderToStaticMarkup(
    React.createElement(CircleModals.CircleModal, {
      circle: sampleCircle,
      teachers: [sampleTeacher],
      onClose: () => {},
      onSave: () => {},
    })
  );
  assert.ok(circleHtml.includes("حلقة الإمام الكسائي"));

  const manageCircleHtml = renderToStaticMarkup(
    React.createElement(CircleModals.ManageCircleModal, {
      circle: sampleCircle,
      teachers: [sampleTeacher],
      students: [sampleStudent],
      circles: [sampleCircle],
      onClose: () => {},
      onSave: () => {},
    })
  );
  assert.ok(manageCircleHtml.includes("حلقة الإمام الكسائي"));

  const teacherModalHtml = renderToStaticMarkup(
    React.createElement(TeacherModals.TeacherModal, {
      teacher: sampleTeacher,
      onClose: () => {},
      onSave: () => {},
    })
  );
  assert.ok(teacherModalHtml.includes("الشيخ إبراهيم السالم"));

  const teacherSetupHtml = renderToStaticMarkup(
    React.createElement(TeacherModals.TeacherSetupModal, {
      teacher: sampleTeacher,
      onClose: () => {},
      onAccountSaved: () => {},
    })
  );
  assert.ok(teacherSetupHtml.includes("الشيخ إبراهيم السالم"));

  const teacherDetailsHtml = renderToStaticMarkup(
    React.createElement(TeacherModals.TeacherDetailsModal, {
      teacher: sampleTeacher,
      records: [],
      onClose: () => {},
      onEdit: () => {},
      onUpdateTeacher: () => {},
      markAttendance: () => {},
    })
  );
  assert.ok(teacherDetailsHtml.includes("الشيخ إبراهيم السالم"));

  const resetAttendanceHtml = renderToStaticMarkup(
    React.createElement(AttendanceModals.ResetAttendanceModal, {
      currentDate: "2026-10-12",
      onClose: () => {},
      onReset: () => {},
    })
  );
  assert.ok(resetAttendanceHtml.includes("إعادة") || resetAttendanceHtml.includes("تصفير"));

  const closeMonthHtml = renderToStaticMarkup(
    React.createElement(AttendanceModals._InternalCloseMonthModal, {
      currentTrackingMonth: 2,
      currentTrackingYear: 1447,
      onClose: () => {},
      onConfirm: () => {},
    })
  );
  assert.ok(closeMonthHtml.includes("إغلاق") || closeMonthHtml.includes("الشهر"));

  const changeStatusHtml = renderToStaticMarkup(
    React.createElement(StudentModals.ChangeStudentStatusModal, {
      isOpen: true,
      selectedStudents: [sampleStudent.id],
      students: [sampleStudent],
      onClose: () => {},
      onApplyStatus: () => {},
    })
  );
  assert.ok(changeStatusHtml.includes("تغيير حالة") || changeStatusHtml.includes("تحديث حالة") || changeStatusHtml.includes("حالة"));

  const statsModalHtml = renderToStaticMarkup(
    React.createElement(StudentModals.StudentStatsModal, {
      students: [sampleStudent],
      student: sampleStudent,
      circles: [sampleCircle],
      attendanceRecords: sampleRecords,
      archives: [],
      onClose: () => {},
    })
  );
  assert.ok(statsModalHtml.includes("سلمان فهد الدوسري"));

  const detailsModalHtml = renderToStaticMarkup(
    React.createElement(StudentModals.DetailsModal, {
      student: sampleStudent,
      records: sampleRecords,
      circles: [sampleCircle],
      teachers: [sampleTeacher],
      markAttendance: () => {},
      onClose: () => {},
      onEdit: () => {},
      onDelete: () => {},
      onUpdateStudent: () => {},
    })
  );
  assert.ok(detailsModalHtml.includes("سلمان فهد الدوسري"));
});

// 3. اختبار عرض جميع تبويبات SettingsView المستقلة
runTest("عرض شاشة الإعدادات SettingsView عبر جميع التبويبات الـ6 دون أخطاء", () => {
  const tabs: Array<"general" | "complex" | "backup" | "cloud" | "danger" | "all"> = [
    "general",
    "complex",
    "backup",
    "cloud",
    "danger",
    "all",
  ];

  const expectedMarkers: Record<string, string> = {
    general: "إعدادات الهوية والعرض",
    complex: "عزل وتفعيل المجمع السحابي",
    backup: "حالة قاعدة البيانات الحالية",
    cloud: "المزامنة",
    danger: "مسح شامل لجميع بيانات الموقع",
    all: "إعدادات الهوية والعرض",
  };

  for (const tab of tabs) {
    const html = renderToStaticMarkup(
      React.createElement(SettingsViewFeature, {
        siteName: "مجمع تحبير التجريبي",
        setSiteName: () => {},
        siteLogo: "",
        setSiteLogo: () => {},
        academicMonthStartDate: "2026-10-01",
        setAcademicMonthStartDate: () => {},
        activeTrackingMonth: 2,
        activeTrackingYear: 1447,
        setActiveTrackingMonth: () => {},
        setActiveTrackingYear: () => {},
        students: [sampleStudent],
        initialTab: tab,
      })
    );
    assert.ok(html.includes('role="tablist"'), `Tab bar missing on tab ${tab}`);
    assert.ok(
      html.includes(expectedMarkers[tab]),
      `Expected marker "${expectedMarkers[tab]}" not found when rendering SettingsView tab "${tab}"`
    );
  }
});

// 4. اختبار دوال التخزين والنسخ الاحتياطي النقية
runTest("دقة دوال النسخ الاحتياطي وتجميع الأرشيف وإعدادات العميل (backupStorageUtils)", () => {
  localStorage.clear();
  localStorage.setItem("sms_site_name", "مجمع النور");
  localStorage.setItem("sms_auth_token", "secret-should-be-excluded");
  localStorage.setItem("sms_students_data", JSON.stringify([sampleStudent]));

  const clientSettings = gatherClientLocalStorageSettings();
  assert.equal(clientSettings.sms_site_name, "مجمع النور");
  assert.equal(clientSettings.sms_auth_token, undefined, "Auth token must never be exported in clientSettings");
  assert.equal(clientSettings.sms_students_data, undefined, "Bulk students cache must be excluded from clientSettings");

  const stats = getActiveDatabaseStats([sampleStudent], [sampleCircle]);
  assert.equal(stats.students, 1);
  assert.equal(stats.circles, 1);

  const synthesizedArchives = extractOrSynthesizeArchivesFromPayload({
    students: [{ ...sampleStudent, trackingData: { "1-0-memorization-amount": 1 } }],
    attendance: sampleRecords,
    academic_settings: { activeTrackingMonth: 2, activeTrackingYear: 1447, academicMonthStartDate: "2026-10-01" },
  });
  assert.equal(synthesizedArchives.length, 1);
  assert.equal(synthesizedArchives[0].id, "ARC-1447-2");
});

console.log(`\n🎉 اكتملت اختبارات المرحلة الرابعة بنجاح (${passed}/${passed})!`);
process.exit(0);
