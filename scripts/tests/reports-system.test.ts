/**
 * @module scripts/tests/reports-system.test
 * اختبارات المرحلة الثالثة (Phase 3): نظام التقارير والشهادات والتصدير (`src/features/reports/`).
 * تتحقق من:
 * 1. تطابق حسابات ومقاييس التقارير (`getStudentReportMetrics`) في الأوضاع اليومية والأسبوعية والشهرية والسنوية.
 * 2. عمل دوال تصدير CSV والنصوص (`buildUtf8CsvContent`, `buildStudentAttendanceCsv`, `buildCircleQuickReportText`).
 * 3. إعدادات تصدير PDF ومعالجة ألوان `oklch` والتحميل الكسول للمكتبات الثقيلة (`pdfExporter`).
 * 4. فتح وعرض نوافذ التقارير والشهادات والاستيراد (`SSR renderToStaticMarkup`) دون أخطاء.
 * 5. توافق الواجهات القديمة (`Compatibility Facades`) وخلو ملفات البداية من الاستيراد الثابت لمكتبات PDF الثقيلة.
 */

import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";

import * as ReportsFeature from "../../src/features/reports";
import * as LegacyBatchModal from "../../src/components/BatchPerformanceReportModal";
import * as LegacyStatModal from "../../src/components/StatisticalReportModal";
import * as LegacyCsvModal from "../../src/components/CsvStudentsImportModal";
import LegacyParentView from "../../src/components/ParentReportView";
import LegacyDigitalReports from "../../src/components/DigitalReports";
import {
  ReportCircleModal as LegacyReportCircleModal,
  ExportOptionsModal as LegacyExportOptionsModal,
  CertificateModal as LegacyCertificateModal,
} from "../../src/components/AppModals";
import { CircleSettingsProvider } from "../../src/context/CircleSettingsContext";
import { Student, Circle, Teacher, AttendanceRecord } from "../../src/types";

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

console.log("🚀 بدء اختبارات نظام التقارير والشهادات والتصدير (Phase 3 Reports System)...\n");

const sampleCircle: Circle = {
  id: "circle-1",
  name: "حلقة الإمام نافع",
  type: "تحفيظ",
  ageGroup: "متوسط",
  teacherId: "teacher-1",
  createdAt: "2026-01-01T00:00:00.000Z",
};

const sampleTeacher: Teacher = {
  id: "teacher-1",
  fullName: "الشيخ عبد الله محمد",
  name: "الشيخ عبد الله محمد",
  idNumber: "1010101010",
  phone: "0500000001",
  receiveMessages: true,
  specialization: "قراءات",
  status: "active",
  registrationDate: "2026-01-01T00:00:00.000Z",
  username: "teacher1",
  role: "teacher",
};

const sampleStudent: Student = {
  id: "student-1",
  fullName: "عبد الرحمن أحمد",
  age: 13,
  gradeLevel: "أول متوسط",
  language: "العربية",
  nationality: "سعودي",
  circleId: "circle-1",
  idNumber: "1000000101",
  phone: "0501234566",
  guardianName: "أحمد",
  guardianPhone: "0501234567",
  guardianRelation: "أب",
  emergencyPhone: "0501234568",
  emergencyRelation: "أب",
  receiveMessages: true,
  guardianReceiveMessages: true,
  status: "active",
  enrollmentStatus: "regular",
  registrationDate: "2026-01-01T00:00:00.000Z",
  smartPlan: {
    memorizationDirection: "backward",
    currentSurah: 78,
    currentAyah: 1,
    targetLinesPerDay: 15,
    enableMemorization: true,
    enableCumulative: true,
    enableReview: true,
    reviewTrack: "half_juz",
    currentReviewBlockId: "hj-60",
    masteredReviewBlocks: ["hj-60"],
  },
  dailyProgressRecords: [
    {
      id: "rec-1",
      studentId: "student-1",
      date: "2026-10-12",
      trackingYear: 1447,
      trackingMonth: 0,
      trackingMode: "smart",
      memorizationPages: 1,
      cumulativePages: 2,
      reviewPages: 5,
      totalPages: 8,
      mistakesCount: 1,
      rating: "excellent",
      createdAt: "2026-10-12",
      memorizationDetails: {
        fromSurah: 78,
        fromAyah: 1,
        toSurah: 78,
        toAyah: 30,
        linesCount: 15,
        displayText: "سورة النبأ (1 - 30)",
      },
      cumulativeDetails: {
        fromSurah: 78,
        fromAyah: 1,
        toSurah: 79,
        toAyah: 15,
        linesCount: 30,
        displayText: "من سورة النبأ (1) إلى النازعات (15)",
      },
      reviewDetails: {
        blockId: "hj-60",
        blockName: "النصف الأول من جزء عم",
        displayText: "النصف الأول من جزء عم",
        pagesCount: 5,
      },
    },
  ],
};

const sampleRecords: AttendanceRecord[] = [
  {
    id: "att-1",
    studentId: "student-1",
    date: "2026-10-12",
    status: "present",
    note: "متميز في التسميع",
  },
  {
    id: "att-2",
    studentId: "student-1",
    date: "2026-10-11",
    status: "excused",
    note: "موعد طبي",
  },
];

// 1. توافق الواجهات القديمة (Compatibility Facades)
runTest("توافق واجهات الاستيراد القديمة (Compatibility Facades) مع src/features/reports", () => {
  assert.equal(LegacyBatchModal.BatchPerformanceReportModal, ReportsFeature.BatchPerformanceReportModal);
  assert.equal(LegacyBatchModal.getStudentReportMetrics, ReportsFeature.getStudentReportMetrics);
  assert.equal(LegacyStatModal.StatisticalReportModal, ReportsFeature.StatisticalReportModal);
  assert.equal(LegacyCsvModal.CsvStudentsImportModal, ReportsFeature.CsvStudentsImportModal);
  assert.equal(LegacyParentView, ReportsFeature.ParentReportView);
  assert.equal(LegacyDigitalReports, ReportsFeature.DigitalReports);
  assert.equal(LegacyReportCircleModal, ReportsFeature.ReportCircleModal);
  assert.equal(LegacyExportOptionsModal, ReportsFeature.ExportOptionsModal);
  assert.equal(LegacyCertificateModal, ReportsFeature.CertificateModal);
});

// 2. اختبار محرك مقاييس التقارير (getStudentReportMetrics)
runTest("دقة مقاييس تقرير الطالب (getStudentReportMetrics) في الأوضاع اليومية والأسبوعية والشهرية والسنوية", () => {
  const dailyMetrics = ReportsFeature.getStudentReportMetrics(
    sampleStudent,
    "2026-10-12",
    1,
    "daily",
    null
  );
  assert.equal(dailyMetrics.memActual, 1);
  assert.equal(dailyMetrics.cumActual, 2);
  assert.equal(dailyMetrics.revActual, 5);
  assert.equal(dailyMetrics.mistakesCount, 1);
  assert.ok(dailyMetrics.memText.includes("النبأ"), `Expected memText to include النبأ, got: ${dailyMetrics.memText}`);
  assert.ok(dailyMetrics.revText.includes("جزء عم"), `Expected revText to include جزء عم, got: ${dailyMetrics.revText}`);

  const weeklyMetrics = ReportsFeature.getStudentReportMetrics(
    sampleStudent,
    "2026-10-12",
    1,
    "weekly",
    { totalMemAmount: 4, totalCumAmount: 10, totalRevAmount: 20, totalMistakes: 3 }
  );
  assert.equal(weeklyMetrics.memActual, 4);
  assert.equal(weeklyMetrics.cumActual, 10);
  assert.equal(weeklyMetrics.revActual, 20);
  assert.equal(weeklyMetrics.mistakesCount, 3);

  const monthlyMetrics = ReportsFeature.getStudentReportMetrics(
    sampleStudent,
    "2026-10-12",
    1,
    "monthly",
    { totalMemAmount: 16, totalCumAmount: 40, totalRevAmount: 80, totalMistakes: 5 }
  );
  assert.equal(monthlyMetrics.memActual, 16);
  assert.equal(monthlyMetrics.memTarget, Number((weeklyMetrics.memTarget * 4).toFixed(1)));
});

// 3. اختبار مصدّرات CSV والنصوص (csvExporter)
runTest("توليد ملفات CSV بترميز UTF-8 BOM وتقارير الحلقات النصية", () => {
  const csv = ReportsFeature.buildStudentAttendanceCsv(sampleRecords);
  assert.ok(csv.startsWith("\uFEFFالتاريخ,الحالة,ملاحظات\n"));
  assert.ok(csv.includes("2026-10-12,حاضر,متميز في التسميع"));
  assert.ok(csv.includes("2026-10-11,بعذر,موعد طبي"));

  const quickText = ReportsFeature.buildCircleQuickReportText(sampleCircle, [sampleStudent], "weekly");
  assert.ok(quickText.includes("*تقرير الحلقة:* حلقة الإمام نافع"));
  assert.ok(quickText.includes("*النوع:* أسبوعي"));
  assert.ok(quickText.includes("1- عبد الرحمن أحمد"));
});

// 4. اختبار إعدادات PDF ومعالجة oklch (pdfExporter)
runTest("بناء إعدادات PDF ومعالجة ألوان oklch في المستند المستنسخ (sanitizeOklchInClonedDoc)", () => {
  const cfg = ReportsFeature.buildElementPdfConfig({ filename: "تقرير_تجريبي.pdf" });
  assert.equal(cfg.filename, "تقرير_تجريبي.pdf");
  assert.equal(cfg.margin, 15);
  assert.equal(cfg.html2canvas.width, 795);
  assert.equal(cfg.jsPDF.format, "a4");

  const fakeStyleTag = {
    innerHTML:
      ".bg-emerald { color: oklch(0.62 0.15 160); border-color: color-mix(in oklab, oklch(0.8 0.1 90) 80%, transparent); }",
  };
  const fakeSvgStyleStore = new Map<string, string>();
  const fakeSvgElement = {
    tagName: "svg",
    style: {
      setProperty: (prop: string, val: string) => {
        fakeSvgStyleStore.set(prop, val);
      },
    },
  };
  const fakeWin = {
    getComputedStyle: () =>
      ({
        color: "oklch(0.55 0.12 160)",
        fill: "oklab(0.7 0.05 0.1)",
        getPropertyValue: (prop: string) =>
          prop === "color" ? "oklch(0.55 0.12 160)" : prop === "fill" ? "oklab(0.7 0.05 0.1)" : "",
      }) as unknown as CSSStyleDeclaration,
  };
  const fakeDoc = {
    defaultView: fakeWin,
    querySelectorAll: () => [fakeSvgElement],
    getElementsByTagName: (tag: string) => (tag === "style" ? [fakeStyleTag] : []),
  } as unknown as Document;

  ReportsFeature.sanitizeOklchInClonedDoc(fakeDoc);
  assert.ok(!fakeStyleTag.innerHTML.includes("oklch("), "Expected oklch() colors to be sanitized");
  assert.ok(!fakeStyleTag.innerHTML.includes("oklab"), "Expected oklab references to be sanitized");
  assert.ok(fakeStyleTag.innerHTML.includes("#000000"));
  assert.equal(fakeSvgStyleStore.get("color"), "#000000");
  assert.equal(fakeSvgStyleStore.get("fill"), "#000000");
  const intercepted = fakeWin.getComputedStyle();
  assert.equal(intercepted.color, "#000000");
  assert.equal(intercepted.getPropertyValue("color"), "#000000");
});

// 5. اختبار عرض وفتح نوافذ التقارير والشهادات (SSR Rendering Verification)
runTest("فتح وعرض نوافذ التقارير والشهادات (Report Modals & Views Rendering) دون أخطاء", () => {
  // Provide in-memory localStorage for Node SSR rendering of CircleSettingsProvider
  if (typeof globalThis.localStorage === "undefined") {
    const store = new Map<string, string>();
    (globalThis as any).localStorage = {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => store.set(k, v),
      removeItem: (k: string) => store.delete(k),
      clear: () => store.clear(),
    };
  }

  const circleModalHtml = renderToStaticMarkup(
    React.createElement(ReportsFeature.ReportCircleModal, {
      circle: sampleCircle,
      students: [sampleStudent],
      records: sampleRecords,
      onClose: () => {},
    })
  );
  assert.ok(circleModalHtml.includes("استخراج تقرير الحلقة"));
  assert.ok(circleModalHtml.includes("حلقة الإمام نافع"));

  const exportOptionsHtml = renderToStaticMarkup(
    React.createElement(ReportsFeature.ExportOptionsModal, {
      options: {
        summary: true,
        studentStats: true,
        teacherStats: true,
        absentStudents: true,
        excusedStudents: true,
        studentNotes: true,
        teacherNotes: true,
      },
      onChange: () => {},
      onClose: () => {},
      onExport: () => {},
    })
  );
  assert.ok(exportOptionsHtml.includes("خيارات تصدير التقرير اليومي"));

  const certHtml = renderToStaticMarkup(React.createElement(ReportsFeature.CertificateModal));
  assert.equal(certHtml, "");

  const csvImportHtml = renderToStaticMarkup(
    React.createElement(ReportsFeature.CsvStudentsImportModal, {
      isOpen: true,
      onClose: () => {},
      existingStudents: [sampleStudent],
      onImportSuccess: () => {},
    })
  );
  assert.ok(csvImportHtml.includes("CSV") || csvImportHtml.includes("استيراد"));

  const batchReportHtml = renderToStaticMarkup(
    React.createElement(
      CircleSettingsProvider,
      null,
      React.createElement(ReportsFeature.BatchPerformanceReportModal, {
        isOpen: true,
        onClose: () => {},
        selectedStudents: [sampleStudent],
        circles: [sampleCircle],
        teachers: [sampleTeacher],
        attendanceRecords: sampleRecords,
      })
    )
  );
  assert.ok(batchReportHtml.includes("عبد الرحمن أحمد"));

  const statReportHtml = renderToStaticMarkup(
    React.createElement(
      CircleSettingsProvider,
      null,
      React.createElement(ReportsFeature.StatisticalReportModal, {
        isOpen: true,
        onClose: () => {},
        circles: [sampleCircle],
        students: [sampleStudent],
        teachers: [sampleTeacher],
        attendanceRecords: sampleRecords,
      })
    )
  );
  assert.ok(statReportHtml.includes("التقارير") || statReportHtml.includes("تقرير"));

  const parentDemoHtml = renderToStaticMarkup(
    React.createElement(ReportsFeature.ParentReportView, { token: "demo" })
  );
  assert.ok(parentDemoHtml.length > 0);
});

// 6. اختبار التحميل الكسول وعدم وجود استيراد ثابت لمكتبات PDF الثقيلة في ملفات البداية
runTest("التحقق من إزالة الاستيراد الثابت لمكتبات PDF/Canvas الثقيلة وتفعيل التحميل الكسول", () => {
  const filesToCheck = [
    "src/App.tsx",
    "src/components/AppModals.tsx",
    "src/components/CommonUI.tsx",
    "src/components/AttendanceView.tsx",
    "src/components/GraphicalCharts.tsx",
    "src/components/StudentDetailFullView.tsx",
    "src/components/StudentSchedulesView.tsx",
    "src/features/reports/modals/StatisticalReportModal.tsx",
  ];

  const staticHeavyImportRegex = /^\s*import\s+.*\s+from\s+["'](jspdf|jspdf-autotable|html2canvas|html2pdf\.js)["']/m;

  for (const relFile of filesToCheck) {
    const absPath = path.resolve(process.cwd(), relFile);
    const content = fs.readFileSync(absPath, "utf8");
    assert.ok(
      !staticHeavyImportRegex.test(content),
      `File ${relFile} still contains a static top-level import of a heavy PDF/Canvas library!`
    );
  }

  // Verify pdfExporter uses dynamic import()
  const pdfExporterContent = fs.readFileSync(
    path.resolve(process.cwd(), "src/features/reports/exporters/pdfExporter.ts"),
    "utf8"
  );
  assert.ok(/import\(["']html2pdf\.js["']\)/.test(pdfExporterContent));
  assert.ok(/import\(["']html2canvas["']\)/.test(pdfExporterContent));
  assert.ok(/import\(["']jspdf["']\)/.test(pdfExporterContent));
});

// 7. اختبار التقرير الإحصائي الثالث المخصص للطلاب (customStudentReportEngine & CustomStudentsReportSection)
runTest("التقرير الثالث (تقرير أداء وتقييم الطلاب المخصص): حساب الدورات المتعددة والأسابيع والمسارات المخصصة من الدالة المركزية الموحدة", () => {
  const cycle1 = {
    id: "cycle-1",
    name: "الدورة الأولى",
    startDate: "2026-10-04",
    endDate: "2026-10-15",
    durationPreset: "custom" as const,
    status: "closed" as const,
    createdAt: "2026-10-04T00:00:00.000Z",
    updatedAt: "2026-10-15T00:00:00.000Z",
    holidays: [],
  };
  const cycle2 = {
    id: "cycle-2",
    name: "الدورة الثانية",
    startDate: "2026-10-18",
    endDate: "2026-10-29",
    durationPreset: "custom" as const,
    status: "active" as const,
    createdAt: "2026-10-18T00:00:00.000Z",
    updatedAt: "2026-10-18T00:00:00.000Z",
    holidays: [],
  };

  const studentWithTwoCycles: Student = {
    ...sampleStudent,
    dailyProgressRecords: [
      ...(sampleStudent.dailyProgressRecords || []),
      {
        id: "rec-c2",
        studentId: "student-1",
        date: "2026-10-19",
        trackingYear: 1447,
        trackingMonth: 0,
        trackingMode: "smart",
        memorizationPages: 2,
        cumulativePages: 3,
        reviewPages: 4,
        totalPages: 9,
        mistakesCount: 0,
        rating: "excellent",
        createdAt: "2026-10-19",
      },
    ],
  };

  const recordsTwoCycles: AttendanceRecord[] = [
    ...sampleRecords,
    {
      id: "att-3",
      studentId: "student-1",
      date: "2026-10-19",
      status: "present",
    },
  ];

  const availableCycles = ReportsFeature.resolveAvailableReportCycles({
    cycles: [cycle1, cycle2],
    activeCycle: cycle2,
  });
  assert.equal(availableCycles.length, 2);

  // اختيار أسبوع 2 من الدورة الأولى + أسبوع 1 من الدورة الثانية معاً
  const multiCycleConfig: ReportsFeature.CustomStudentReportConfig = {
    ...ReportsFeature.createDefaultCustomStudentReportConfig({
      availableCycles,
      circles: [sampleCircle],
      todayIso: "2026-10-25",
    }),
    timeMode: "cycles_weeks",
    cycleSelections: [
      { cycleId: "cycle-1", selectedWeeks: [2] },
      { cycleId: "cycle-2", selectedWeeks: [1] },
    ],
  };

  const datasetMulti = ReportsFeature.evaluateCustomStudentReport({
    students: [studentWithTwoCycles],
    circles: [sampleCircle],
    teachers: [sampleTeacher],
    attendanceRecords: recordsTwoCycles,
    cycles: [cycle1, cycle2],
    activeCycle: cycle2,
    todayIso: "2026-10-25",
    config: multiCycleConfig,
  });

  assert.equal(datasetMulti.rows.length, 1);
  const rowMulti = datasetMulti.rows[0];
  // أسبوع 2 من الدورة الأولى (2026-10-12: حفظ 1، تراكمي 2، مراجعة 5) + أسبوع 1 من الدورة الثانية (2026-10-19: حفظ 2، تراكمي 3، مراجعة 4)
  assert.equal(rowMulti.memPages, 3);
  assert.equal(rowMulti.cumPages, 5);
  assert.equal(rowMulti.revPages, 9);
  assert.equal(rowMulti.selectedTotalPages, 17);
  assert.ok(datasetMulti.timeScopeLabel.includes("الدورة الأولى"));
  assert.ok(datasetMulti.timeScopeLabel.includes("الدورة الثانية"));

  // تخصيص الأداء الأكاديمي على مسار الحفظ الجديد فقط
  const memOnlyConfig: ReportsFeature.CustomStudentReportConfig = {
    ...multiCycleConfig,
    includeOverallScore: false,
    includeAcademic: true,
    includeAttendance: false,
    includeBehavior: false,
    includeMemorization: true,
    includeCumulative: false,
    includeReview: false,
  };

  const datasetMemOnly = ReportsFeature.evaluateCustomStudentReport({
    students: [studentWithTwoCycles],
    circles: [sampleCircle],
    teachers: [sampleTeacher],
    attendanceRecords: recordsTwoCycles,
    cycles: [cycle1, cycle2],
    activeCycle: cycle2,
    todayIso: "2026-10-25",
    config: memOnlyConfig,
  });

  const rowMemOnly = datasetMemOnly.rows[0];
  assert.equal(rowMemOnly.selectedTotalPages, 3); // فقط أوجه الحفظ
  assert.equal(rowMemOnly.customAcademicScore, rowMemOnly.memScore);

  const textReport = ReportsFeature.formatCustomStudentReportText(datasetMemOnly, memOnlyConfig);
  assert.ok(textReport.includes("تقرير أداء وتقييم الطلاب المخصص"));
  assert.ok(textReport.includes("عبد الرحمن أحمد"));

  // التحقق من عرض التقرير الثالث في StatisticalReportModal و CustomStudentsReportSection
  const statModalStep1Html = renderToStaticMarkup(
    React.createElement(
      CircleSettingsProvider,
      null,
      React.createElement(ReportsFeature.StatisticalReportModal, {
        isOpen: true,
        onClose: () => {},
        circles: [sampleCircle],
        students: [studentWithTwoCycles],
        teachers: [sampleTeacher],
        attendanceRecords: recordsTwoCycles,
        cycles: [cycle1, cycle2],
        activeCycle: cycle2,
      })
    )
  );
  assert.ok(statModalStep1Html.includes("التقرير الثالث"));
  assert.ok(statModalStep1Html.includes("تقرير أداء وتقييم الطلاب المخصص"));

  const customSectionHtml = renderToStaticMarkup(
    React.createElement(
      CircleSettingsProvider,
      null,
      React.createElement(ReportsFeature.CustomStudentsReportSection, {
        circles: [sampleCircle],
        students: [studentWithTwoCycles],
        teachers: [sampleTeacher],
        attendanceRecords: recordsTwoCycles,
        cycles: [cycle1, cycle2],
        activeCycle: cycle2,
      })
    )
  );
  assert.ok(customSectionHtml.includes("تحديد دورات وأسابيع"));
  assert.ok(customSectionHtml.includes("الدورة الأولى"));
  assert.ok(customSectionHtml.includes("الدورة الثانية"));
});

// 8. اختبار كشف متابعة الطالب الرسمي (studentFollowupSheetEngine & StudentFollowupSheetView & ArchiveCycleFollowupSheetsBrowser)
runTest("كشف متابعة الطالب الرسمي: الأسابيع المرنة، أيام التسميع بالحلقة، المطلوب إنجازه، ومجموع أوجه المراجعة والتقييم الأكاديمي", () => {
  const twoWeekCycle = {
    id: "cycle-sheet-2w",
    name: "دورة الأسبوعين",
    startDate: "2026-10-04",
    endDate: "2026-10-15",
    durationPreset: "2_weeks" as const,
    status: "active" as const,
    createdAt: "2026-10-04T00:00:00.000Z",
    updatedAt: "2026-10-04T00:00:00.000Z",
    holidays: [],
  };

  const studentStartingAtAnNas: Student = {
    ...sampleStudent,
    smartPlan: {
      assignedTrack: "custom",
      currentSurah: 114,
      currentAyah: 1,
      targetLinesPerDay: 6,
      memorizationDirection: "backward",
      reviewDirection: "backward",
      cumulativeDirection: "backward",
      reviewTrack: "half_juz",
      cumulativeStartSurah: 114,
      cumulativeStartAyah: 1,
      cumulativePagesAccumulated: 0,
      cumulativeCapPages: 10,
      customTarget: {
        isCustom: true,
        targetLinesPerDay: 6,
      },
    },
    dailyProgressRecords: [
      {
        id: "rec-sun",
        studentId: "student-1",
        date: "2026-10-04",
        cycleId: "cycle-sheet-2w",
        trackingYear: 1448,
        trackingMonth: 4,
        trackingMode: "smart",
        memorizationPages: 1.5,
        cumulativePages: 2,
        reviewPages: 3.5,
        totalPages: 7,
        mistakesCount: 0,
        memorizationDetails: {
          fromSurah: 114,
          fromAyah: 1,
          toSurah: 114,
          toAyah: 6,
          linesCount: 6,
          surahName: "سورة الناس",
          displayText: "سورة الناس (1 - 6)",
        },
        cumulativeDetails: {
          fromSurah: 114,
          fromAyah: 1,
          toSurah: 112,
          toAyah: 4,
          linesCount: 15,
          displayText: "الناس - الإخلاص",
        },
        reviewDetails: {
          blockId: "juz-30",
          blockName: "الجزء الثلاثون (عم)",
          displayText: "الجزء الثلاثون",
          pagesCount: 3.5,
          fromSurah: 78,
          fromAyah: 1,
          toSurah: 114,
          toAyah: 6,
        },
        createdAt: "2026-10-04",
      },
    ],
  };

  // حلقة عدد أيام التسميع فيها 4 أيام أسبوعياً
  const sheetData = ReportsFeature.buildStudentFollowupSheetData({
    student: studentStartingAtAnNas,
    circleName: sampleCircle.name,
    attendanceRecords: sampleRecords,
    activeCycle: twoWeekCycle,
    circleSettings: {
      trackingMode: "smart",
      workingDaysPerWeek: 4,
      weeklyWorkingDays: 4,
      enableWeeklyConsolidation: true,
    } as any,
  });

  // الدورة مدتها أسبوعان -> يجب أن يحتوي الكشف على جدولين أسبوعيين فقط
  assert.equal(sheetData.weeks.length, 2);
  assert.equal(sheetData.workingDaysPerWeek, 4);
  assert.equal(sheetData.weeks[0].activeMemorizationDaysCount, 4);
  // بدأ الأسبوع الأول بسورة الناس -> خانة "من" في المطلوب إنجازه تكون "الناس"
  assert.equal(sheetData.weeks[0].requiredFromText, "الناس");
  assert.ok(sheetData.weeks[0].requiredToText.length > 0);
  // سجل يوم الأحد مرصود بسورة الناس من آية 1 إلى 6
  assert.equal(sheetData.weeks[0].days[0].surahCell, "الناس");
  assert.equal(sheetData.weeks[0].days[0].memFromCell, "1");
  assert.equal(sheetData.weeks[0].days[0].memToCell, "6");
  // أوجه الحفظ = 1.5، وأوجه المراجعة تجمع (التراكمي 2 + المراجعة القديمة 3.5 = 5.5)
  assert.equal(sheetData.totalMemorizationPages, 1.5);
  assert.equal(sheetData.totalCombinedReviewPages, 5.5);

  const sheetHtml = renderToStaticMarkup(
    React.createElement(ReportsFeature.StudentFollowupSheetView, {
      student: studentStartingAtAnNas,
      circleName: sampleCircle.name,
      attendanceRecords: sampleRecords,
      activeCycle: twoWeekCycle,
    }),
  );
  assert.ok(sheetHtml.includes("كشف متابعة الطالب لشهر:"));
  assert.ok(sheetHtml.includes("أوجه الحفظ خلال الشهر :"));
  assert.ok(sheetHtml.includes("أوجه المراجعة خلال الشهر :"));
  assert.ok(sheetHtml.includes("albraebenmalk@gmail.com"));

  const sampleArchive = {
    id: "arc-sheet-1",
    name: "دورة الأسبوعين المؤرشفة",
    timestamp: "2026-10-16T00:00:00.000Z",
    startDate: "2026-10-04",
    endDate: "2026-10-15",
    archiveType: "cycle" as const,
    cycleSnapshot: { ...twoWeekCycle, status: "closed" as const },
    studentsSnapshot: [studentStartingAtAnNas],
    attendanceSnapshot: sampleRecords,
  };

  const archiveSheetsBrowserHtml = renderToStaticMarkup(
    React.createElement(ReportsFeature.ArchiveCycleFollowupSheetsBrowser, {
      archive: sampleArchive,
      circles: [sampleCircle],
      onBack: () => {},
    }),
  );
  assert.ok(archiveSheetsBrowserHtml.includes("كشوف الطلاب • دورة الأسبوعين المؤرشفة"));
  assert.ok(archiveSheetsBrowserHtml.includes("عبد الرحمن أحمد"));
});

console.log(`\n🎉 اكتملت جميع اختبارات نظام التقارير والتصدير بنجاح (${passed}/${passed})!`);
process.exit(0);

