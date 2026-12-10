/**
 * @module scripts/tests/e2e-harness
 * بيئة اختبار معزولة للمتصفح التجريبي (Headless Chromium E2E Harness).
 * تُحمّل فقط عبر خادم Vite مؤقت أثناء تشغيل `npm run test:e2e` ولا تُدرج في حزمة الإنتاج
 * ولا تلمس بيانات الإنتاج (`app_data/`).
 */

import React, { useState } from "react";
import { createRoot } from "react-dom/client";
import "../../src/index.css";

import SettingsView from "../../src/features/settings";
import { DetailsModal, ChangeStudentStatusModal } from "../../src/features/students/modals";
import { CircleModal } from "../../src/features/circles/modals";
import { ConfirmDialog } from "../../src/features/shared/modals";
import { ReportCircleModal, ExportOptionsModal } from "../../src/features/reports";
import { Circle, Student, Teacher, AttendanceRecord } from "../../src/types";

const mockCircle: Circle = {
  id: "E2E-CIR-1",
  name: "حلقة الإمام ورش",
  type: "تحفيظ",
  ageGroup: "متوسط",
  teacherId: "E2E-TCH-1",
  createdAt: "2026-01-01T00:00:00.000Z",
};

const mockTeacher: Teacher = {
  id: "E2E-TCH-1",
  fullName: "الشيخ صالح المنصور",
  name: "الشيخ صالح المنصور",
  idNumber: "1055667788",
  phone: "0509998877",
  receiveMessages: true,
  specialization: "تجويد",
  status: "active",
  registrationDate: "2026-01-01T00:00:00.000Z",
  username: "saleh_t",
  role: "teacher",
};

const mockStudent: Student = {
  id: "E2E-STU-1",
  fullName: "عمر خالد الحربي",
  age: 13,
  gradeLevel: "أول متوسط",
  language: "العربية",
  nationality: "سعودي",
  circleId: "E2E-CIR-1",
  idNumber: "1033445566",
  phone: "0507776655",
  guardianName: "خالد الحربي",
  guardianPhone: "0507776654",
  guardianRelation: "أب",
  emergencyPhone: "0507776653",
  emergencyRelation: "أب",
  receiveMessages: true,
  guardianReceiveMessages: true,
  status: "active",
  enrollmentStatus: "regular",
  registrationDate: "2026-01-01T00:00:00.000Z",
};

const mockRecords: AttendanceRecord[] = [
  {
    id: "E2E-ATT-1",
    studentId: "E2E-STU-1",
    date: "2026-10-12",
    status: "present",
    note: "أداء ممتاز في الحفظ",
  },
  {
    id: "E2E-ATT-2",
    studentId: "E2E-STU-1",
    date: "2026-10-13",
    status: "excused",
    note: "ظرف عائلي",
  },
];

function E2EHarnessApp() {
  const [siteName, setSiteName] = useState("مجمع تحبير التجريبي");
  const [siteLogo, setSiteLogo] = useState("");
  const [academicStartDate, setAcademicStartDate] = useState<string | undefined>("2026-10-01");
  const [trackingMonth, setTrackingMonth] = useState<number>(2);
  const [trackingYear, setTrackingYear] = useState<number>(1447);

  const [openModal, setOpenModal] = useState<
    null | "details" | "confirm" | "circle" | "status" | "reportCircle" | "exportOptions"
  >(null);
  const [lastAction, setLastAction] = useState<string>("idle");
  const [exportOptions, setExportOptions] = useState({
    summary: true,
    studentStats: true,
    teacherStats: true,
    absentStudents: true,
    excusedStudents: true,
    studentNotes: true,
    teacherNotes: true,
  });

  return (
    <div dir="rtl" className="min-h-screen bg-slate-50 p-4 font-sans">
      <div className="max-w-6xl mx-auto mb-6 bg-white p-4 rounded-2xl border border-slate-200 flex flex-wrap gap-2 items-center justify-between">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            data-testid="open-details-modal"
            onClick={() => setOpenModal("details")}
            className="px-3 py-2 bg-emerald-700 text-white rounded-xl text-xs font-bold"
          >
            فتح نافذة تفاصيل الطالب (PDF/CSV)
          </button>
          <button
            type="button"
            data-testid="open-confirm-modal"
            onClick={() => setOpenModal("confirm")}
            className="px-3 py-2 bg-indigo-600 text-white rounded-xl text-xs font-bold"
          >
            فتح نافذة التأكيد
          </button>
          <button
            type="button"
            data-testid="open-circle-modal"
            onClick={() => setOpenModal("circle")}
            className="px-3 py-2 bg-slate-700 text-white rounded-xl text-xs font-bold"
          >
            فتح نافذة الحلقة
          </button>
          <button
            type="button"
            data-testid="open-status-modal"
            onClick={() => setOpenModal("status")}
            className="px-3 py-2 bg-amber-600 text-white rounded-xl text-xs font-bold"
          >
            فتح نافذة حالة الطالب
          </button>
          <button
            type="button"
            data-testid="open-report-circle-modal"
            onClick={() => setOpenModal("reportCircle")}
            className="px-3 py-2 bg-teal-600 text-white rounded-xl text-xs font-bold"
          >
            فتح نافذة تقرير الحلقة
          </button>
          <button
            type="button"
            data-testid="open-export-options-modal"
            onClick={() => setOpenModal("exportOptions")}
            className="px-3 py-2 bg-purple-600 text-white rounded-xl text-xs font-bold"
          >
            فتح خيارات التصدير
          </button>
        </div>
        <div data-testid="last-action" className="text-xs font-mono text-slate-600">
          {lastAction}
        </div>
      </div>

      <SettingsView
        siteName={siteName}
        setSiteName={setSiteName}
        siteLogo={siteLogo}
        setSiteLogo={setSiteLogo}
        academicMonthStartDate={academicStartDate}
        setAcademicMonthStartDate={setAcademicStartDate}
        activeTrackingMonth={trackingMonth}
        activeTrackingYear={trackingYear}
        setActiveTrackingMonth={setTrackingMonth}
        setActiveTrackingYear={setTrackingYear}
        students={[mockStudent]}
      />

      {openModal === "details" && (
        <DetailsModal
          student={mockStudent}
          records={mockRecords}
          circles={[mockCircle]}
          teachers={[mockTeacher]}
          markAttendance={() => {}}
          onClose={() => setOpenModal(null)}
          onEdit={() => {}}
          onUpdateStudent={() => {}}
        />
      )}

      <ConfirmDialog
        isOpen={openModal === "confirm"}
        onClose={() => setOpenModal(null)}
        onConfirm={() => {
          setLastAction("confirmed");
          setOpenModal(null);
        }}
        title="تأكيد تجريبي"
        message="هل تريد تأكيد العملية؟"
      />

      {openModal === "circle" && (
        <CircleModal
          circle={mockCircle}
          circles={[mockCircle]}
          onClose={() => setOpenModal(null)}
          onSave={(c) => {
            setLastAction(`saved-circle:${c.name}`);
            setOpenModal(null);
          }}
        />
      )}

      <ChangeStudentStatusModal
        isOpen={openModal === "status"}
        selectedStudents={[mockStudent.id]}
        students={[mockStudent]}
        onClose={() => setOpenModal(null)}
        onApplyStatus={(st) => {
          setLastAction(`saved-status:${st}`);
          setOpenModal(null);
        }}
      />

      {openModal === "reportCircle" && (
        <ReportCircleModal
          circle={mockCircle}
          students={[mockStudent]}
          records={mockRecords}
          onClose={() => setOpenModal(null)}
        />
      )}

      {openModal === "exportOptions" && (
        <ExportOptionsModal
          options={exportOptions}
          onChange={setExportOptions}
          onClose={() => setOpenModal(null)}
          onExport={() => setLastAction("exported-options")}
        />
      )}
    </div>
  );
}

const rootEl = document.getElementById("root");
if (rootEl) {
  createRoot(rootEl).render(React.createElement(E2EHarnessApp));
}
