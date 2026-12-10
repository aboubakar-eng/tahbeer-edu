/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * @module src/features/reports/modals/CustomStudentsReportSection
 * واجهة إعداد ومعاينة وتصدير التقرير الإحصائي الثالث: "تقرير أداء وتقييم الطلاب المخصص".
 */

import React, { useMemo, useRef, useState } from 'react';
import {
  Award,
  BookOpen,
  Calendar,
  Check,
  CheckCircle2,
  Copy,
  Download,
  FileText,
  Filter,
  Layers,
  Printer,
  Share2,
  SlidersHorizontal,
  Sparkles,
  UserCheck,
  Users,
} from 'lucide-react';
import type {
  AcademicCycle,
  AttendanceRecord,
  Circle,
  HolidayEntry,
  MonthArchive,
  Student,
  Teacher,
} from '../../../types';
import { formatLocalDate } from '../../../core/engines/calendar';
import { useCircleSettings } from '../../../context/CircleSettingsContext';
import {
  createDefaultCustomStudentReportConfig,
  evaluateCustomStudentReport,
  formatCustomStudentReportText,
  resolveAvailableReportCycles,
  type CustomReportSortBy,
  type CustomStudentReportConfig,
  type CustomStudentReportRow,
} from '../metrics/customStudentReportEngine';

export interface CustomStudentsReportSectionProps {
  circles: Circle[];
  students: Student[];
  teachers: Teacher[];
  attendanceRecords: AttendanceRecord[];
  archives?: MonthArchive[];
  cycles?: AcademicCycle[];
  activeCycle?: AcademicCycle | null;
  holidays?: HolidayEntry[];
  activeTrackingYear?: number;
  activeTrackingMonth?: number;
}

export const CustomStudentsReportSection: React.FC<CustomStudentsReportSectionProps> = ({
  circles = [],
  students = [],
  teachers = [],
  attendanceRecords = [],
  archives = [],
  cycles = [],
  activeCycle = null,
  holidays = [],
  activeTrackingYear,
  activeTrackingMonth,
}) => {
  const {
    settings: globalCircleSettings,
    getCircleTracks,
    getCircleGeneralSettings,
  } = useCircleSettings();

  const todayIso = useMemo(() => formatLocalDate(new Date()), []);

  const availableCycles = useMemo(
    () =>
      resolveAvailableReportCycles({
        cycles,
        activeCycle,
        archives,
        holidays,
      }),
    [cycles, activeCycle, archives, holidays],
  );

  const [config, setConfig] = useState<CustomStudentReportConfig>(() =>
    createDefaultCustomStudentReportConfig({
      availableCycles,
      circles,
      todayIso,
    }),
  );

  const [circleSelectionMode, setCircleSelectionMode] = useState<'all' | 'custom'>('all');
  const [previewTab, setPreviewTab] = useState<'table' | 'text'>('table');
  const [copiedText, setCopiedText] = useState(false);

  const printContainerRef = useRef<HTMLDivElement>(null);

  const dataset = useMemo(
    () =>
      evaluateCustomStudentReport({
        students,
        circles,
        teachers,
        attendanceRecords,
        archives,
        cycles,
        activeCycle,
        holidays,
        globalCircleSettings,
        getCircleTracks,
        getCircleGeneralSettings,
        activeTrackingYear,
        activeTrackingMonth,
        todayIso,
        config,
      }),
    [
      students,
      circles,
      teachers,
      attendanceRecords,
      archives,
      cycles,
      activeCycle,
      holidays,
      globalCircleSettings,
      getCircleTracks,
      getCircleGeneralSettings,
      activeTrackingYear,
      activeTrackingMonth,
      todayIso,
      config,
    ],
  );

  const formattedTextReport = useMemo(
    () => formatCustomStudentReportText(dataset, config),
    [dataset, config],
  );

  // تحديث حقل في الإعدادات
  const updateConfig = <K extends keyof CustomStudentReportConfig>(
    key: K,
    value: CustomStudentReportConfig[K],
  ) => {
    setConfig((prev) => ({
      ...prev,
      [key]: value,
    }));
  };

  // تبديل اختيار دورة كاملة في قائمة الدورات المختارة
  const toggleCycleSelection = (cycleId: string) => {
    const entry = availableCycles.find((c) => c.cycle.id === cycleId);
    if (!entry) return;
    const allWeekNums = entry.weeks.map((w) => w.weekNumber);

    setConfig((prev) => {
      const existing = prev.cycleSelections.find((s) => s.cycleId === cycleId);
      if (existing && existing.selectedWeeks.length > 0) {
        // منع إلغاء آخر دورة مختارة حتى لا يصبح التقرير فارغاً بلا قصد
        const activeCount = prev.cycleSelections.filter((s) => s.selectedWeeks.length > 0).length;
        if (activeCount <= 1) return prev;
        return {
          ...prev,
          cycleSelections: prev.cycleSelections.filter((s) => s.cycleId !== cycleId),
        };
      }
      return {
        ...prev,
        cycleSelections: [
          ...prev.cycleSelections.filter((s) => s.cycleId !== cycleId),
          { cycleId, selectedWeeks: allWeekNums },
        ],
      };
    });
  };

  // تبديل أسبوع معين داخل دورة محددة
  const toggleWeekInCycle = (cycleId: string, weekNumber: number) => {
    setConfig((prev) => {
      const existing = prev.cycleSelections.find((s) => s.cycleId === cycleId);
      if (!existing) {
        return {
          ...prev,
          cycleSelections: [
            ...prev.cycleSelections,
            { cycleId, selectedWeeks: [weekNumber] },
          ],
        };
      }

      const isWeekSelected = existing.selectedWeeks.includes(weekNumber);
      if (isWeekSelected) {
        // إذا كان آخر أسبوع في آخر دورة مختارة، لا نفرغه
        const totalSelectedWeeksAcrossAll = prev.cycleSelections.reduce(
          (sum, s) => sum + s.selectedWeeks.length,
          0,
        );
        if (totalSelectedWeeksAcrossAll <= 1) return prev;

        const nextWeeks = existing.selectedWeeks.filter((w) => w !== weekNumber);
        if (nextWeeks.length === 0) {
          return {
            ...prev,
            cycleSelections: prev.cycleSelections.filter((s) => s.cycleId !== cycleId),
          };
        }
        return {
          ...prev,
          cycleSelections: prev.cycleSelections.map((s) =>
            s.cycleId === cycleId ? { ...s, selectedWeeks: nextWeeks } : s,
          ),
        };
      }

      const nextWeeks = [...existing.selectedWeeks, weekNumber].sort((a, b) => a - b);
      return {
        ...prev,
        cycleSelections: prev.cycleSelections.map((s) =>
          s.cycleId === cycleId ? { ...s, selectedWeeks: nextWeeks } : s,
        ),
      };
    });
  };

  // تحديد كل أسابيع دورة معينة أو الأسبوع الأول فقط
  const toggleAllWeeksForCycle = (cycleId: string) => {
    const entry = availableCycles.find((c) => c.cycle.id === cycleId);
    if (!entry) return;
    const allWeekNums = entry.weeks.map((w) => w.weekNumber);

    setConfig((prev) => {
      const existing = prev.cycleSelections.find((s) => s.cycleId === cycleId);
      const hasAll =
        existing && existing.selectedWeeks.length === allWeekNums.length;
      const nextWeeks = hasAll ? [allWeekNums[0] || 1] : allWeekNums;
      return {
        ...prev,
        cycleSelections: prev.cycleSelections.some((s) => s.cycleId === cycleId)
          ? prev.cycleSelections.map((s) =>
              s.cycleId === cycleId ? { ...s, selectedWeeks: nextWeeks } : s,
            )
          : [...prev.cycleSelections, { cycleId, selectedWeeks: nextWeeks }],
      };
    });
  };

  // تبديل حلقة في الفلتر
  const toggleCircleId = (id: string) => {
    setConfig((prev) => {
      if (prev.selectedCircleIds.includes(id)) {
        if (prev.selectedCircleIds.length <= 1) return prev;
        return {
          ...prev,
          selectedCircleIds: prev.selectedCircleIds.filter((cId) => cId !== id),
        };
      }
      return {
        ...prev,
        selectedCircleIds: [...prev.selectedCircleIds, id],
      };
    });
  };

  const toggleSelectAllCircles = () => {
    const allIds = circles.filter((c) => !c.isDeleted).map((c) => c.id);
    if (config.selectedCircleIds.length === allIds.length) {
      updateConfig('selectedCircleIds', allIds[0] ? [allIds[0]] : []);
    } else {
      updateConfig('selectedCircleIds', allIds);
    }
  };

  // قوالب سريعة لتخصيص التقرير بضغطة واحدة
  const applyPreset = (
    preset: 'comprehensive' | 'academic_only' | 'pages_only' | 'attendance_behavior',
  ) => {
    if (preset === 'comprehensive') {
      setConfig((prev) => ({
        ...prev,
        includeOverallScore: true,
        includeAcademic: true,
        includeAttendance: true,
        includeBehavior: true,
        includeMemorization: true,
        includeCumulative: true,
        includeReview: true,
        showAcademicScore: true,
        showTrackScores: true,
        showTrackPages: true,
        showTotalPages: true,
        showAttendanceCounts: true,
        sortBy: 'overall',
      }));
    } else if (preset === 'academic_only') {
      setConfig((prev) => ({
        ...prev,
        includeOverallScore: false,
        includeAcademic: true,
        includeAttendance: false,
        includeBehavior: false,
        includeMemorization: true,
        includeCumulative: true,
        includeReview: true,
        showAcademicScore: true,
        showTrackScores: true,
        showTrackPages: true,
        showTotalPages: true,
        sortBy: 'academic',
      }));
    } else if (preset === 'pages_only') {
      setConfig((prev) => ({
        ...prev,
        includeOverallScore: false,
        includeAcademic: true,
        includeAttendance: false,
        includeBehavior: false,
        includeMemorization: true,
        includeCumulative: true,
        includeReview: true,
        showAcademicScore: false,
        showTrackScores: false,
        showTrackPages: true,
        showTrackTargetPages: true,
        showTotalPages: true,
        sortBy: 'totalPages',
      }));
    } else if (preset === 'attendance_behavior') {
      setConfig((prev) => ({
        ...prev,
        includeOverallScore: false,
        includeAcademic: false,
        includeAttendance: true,
        includeBehavior: true,
        showAttendanceCounts: true,
        showBehaviorCounts: true,
        sortBy: 'attendance',
      }));
    }
  };

  const handleOpenPrintHtmlPage = () => {
    if (!printContainerRef.current) return;
    const printContent = printContainerRef.current.innerHTML;
    const printWindow = window.open('', '_blank');
    if (!printWindow) {
      window.print();
      return;
    }

    const reportTitle = 'تقرير أداء وتقييم الطلاب المخصص';
    printWindow.document.write(`
      <!DOCTYPE html>
      <html dir="rtl" lang="ar">
        <head>
          <meta charset="UTF-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>${reportTitle}_${todayIso}</title>
          <script src="https://cdn.tailwindcss.com"></script>
          <link href="https://fonts.googleapis.com/css2?family=Cairo:wght@400;600;700;800&display=swap" rel="stylesheet">
          <style>
            body {
              font-family: 'Cairo', system-ui, -apple-system, sans-serif;
              background-color: #ffffff;
              color: #111827;
              direction: rtl;
              text-align: right;
              padding: 20px;
              margin: 0;
            }
            .no-print-bar {
              position: sticky;
              top: 0;
              z-index: 9999;
              background: #064E3B;
              color: #ffffff;
              padding: 14px 24px;
              border-radius: 12px;
              margin-bottom: 24px;
              display: flex;
              align-items: center;
              justify-content: space-between;
              gap: 16px;
            }
            .btn-print {
              background: #FAF9F6;
              color: #064E3B;
              border: 1px solid #C5A46D;
              padding: 10px 22px;
              border-radius: 8px;
              font-size: 13px;
              font-weight: 700;
              cursor: pointer;
            }
            table {
              width: 100%;
              border-collapse: collapse;
              text-align: center;
              font-size: 12px;
            }
            th, td {
              border: 1px solid #d4c5a9;
              padding: 8px 10px;
            }
            th {
              background-color: #f3eee3;
              color: #1e3a5f;
              font-weight: 700;
            }
            @page {
              margin: 10mm;
            }
            @media print {
              .no-print {
                display: none !important;
              }
              html, body {
                width: 100% !important;
                background: #ffffff !important;
                padding: 0 !important;
                margin: 0 !important;
              }
              * {
                -webkit-print-color-adjust: exact !important;
                print-color-adjust: exact !important;
              }
            }
          </style>
        </head>
        <body>
          <div class="no-print-bar no-print">
            <div class="flex items-center gap-2 text-xs sm:text-sm font-bold">
              <span>صفحة التقرير المخصص جاهزة للطباعة أو الحفظ كملف PDF:</span>
            </div>
            <button class="btn-print" onclick="window.print()">
              طباعة / حفظ كملف PDF (Ctrl + P)
            </button>
          </div>
          <div class="report-paper">
            ${printContent}
          </div>
          <script>
            window.addEventListener('load', function() {
              setTimeout(function() {
                window.print();
              }, 400);
            });
          </script>
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  const handleCopyText = () => {
    navigator.clipboard.writeText(formattedTextReport);
    setCopiedText(true);
    setTimeout(() => setCopiedText(false), 2500);
  };

  const handleShareWhatsApp = () => {
    const encoded = encodeURIComponent(formattedTextReport);
    window.open(`https://wa.me/?text=${encoded}`, '_blank');
  };

  // دالة مساعدة لرسم صفوف الجدول حسب الإعدادات المختارة
  const renderTableHeaders = (showCircleColumn: boolean) => (
    <tr className="bg-[#f3eee3] text-[#1e3a5f] font-bold border-b border-[#d4c5a9]">
      <th className="p-2 border border-[#d4c5a9] text-center font-bold w-10">#</th>
      <th className="p-2 border border-[#d4c5a9] text-right font-bold">اسم الطالب</th>
      {showCircleColumn && (
        <th className="p-2 border border-[#d4c5a9] text-right font-bold">الحلقة</th>
      )}
      {config.includeOverallScore && (
        <th className="p-2 border border-[#d4c5a9] text-center font-bold bg-[#e9e1d2]">
          الدرجة الإجمالية
        </th>
      )}
      {config.includeAcademic && config.showAcademicScore && (
        <th className="p-2 border border-[#d4c5a9] text-center font-bold">
          الأداء الأكاديمي
        </th>
      )}
      {config.includeAcademic && config.showTrackScores && config.includeMemorization && (
        <th className="p-2 border border-[#d4c5a9] text-center font-bold">حفظ %</th>
      )}
      {config.includeAcademic && config.showTrackScores && config.includeCumulative && (
        <th className="p-2 border border-[#d4c5a9] text-center font-bold">تراكمي %</th>
      )}
      {config.includeAcademic && config.showTrackScores && config.includeReview && (
        <th className="p-2 border border-[#d4c5a9] text-center font-bold">مراجعة %</th>
      )}
      {config.includeAcademic && config.showTrackPages && config.includeMemorization && (
        <th className="p-2 border border-[#d4c5a9] text-center font-bold">أوجه الحفظ</th>
      )}
      {config.includeAcademic && config.showTrackPages && config.includeCumulative && (
        <th className="p-2 border border-[#d4c5a9] text-center font-bold">أوجه التراكمي</th>
      )}
      {config.includeAcademic && config.showTrackPages && config.includeReview && (
        <th className="p-2 border border-[#d4c5a9] text-center font-bold">أوجه المراجعة</th>
      )}
      {config.includeAcademic && config.showTotalPages && (
        <th className="p-2 border border-[#d4c5a9] text-center font-bold bg-[#e9e1d2]">
          إجمالي الأوجه
        </th>
      )}
      {config.includeAcademic && config.showMistakesCount && (
        <th className="p-2 border border-[#d4c5a9] text-center font-bold">الأخطاء</th>
      )}
      {config.includeAttendance && (
        <th className="p-2 border border-[#d4c5a9] text-center font-bold">المواظبة %</th>
      )}
      {config.includeAttendance && config.showAttendanceCounts && (
        <th className="p-2 border border-[#d4c5a9] text-center font-bold">
          حاضر / متأخر / غائب / بعذر
        </th>
      )}
      {config.includeBehavior && (
        <th className="p-2 border border-[#d4c5a9] text-center font-bold">السلوك %</th>
      )}
      {config.includeBehavior && config.showBehaviorCounts && (
        <th className="p-2 border border-[#d4c5a9] text-center font-bold">الملاحظات (+/-)</th>
      )}
    </tr>
  );

  const renderStudentRow = (row: CustomStudentReportRow, showCircleColumn: boolean) => (
    <tr key={row.studentId} className="border-b border-[#d4c5a9] hover:bg-[#faf6ef] tabular-nums">
      <td className="p-2 border border-[#d4c5a9] text-center font-bold text-[#1e3a5f]">
        {row.rank}
      </td>
      <td className="p-2 border border-[#d4c5a9] text-right font-bold text-[#1f2937]">
        {row.studentName}
      </td>
      {showCircleColumn && (
        <td className="p-2 border border-[#d4c5a9] text-right font-semibold text-[#4b5563]">
          {row.circleName}
        </td>
      )}
      {config.includeOverallScore && (
        <td className="p-2 border border-[#d4c5a9] text-center font-black text-[#064E3B] bg-[#faf6ef]">
          {row.customOverallScore !== null ? `${row.customOverallScore}%` : '—'}
        </td>
      )}
      {config.includeAcademic && config.showAcademicScore && (
        <td className="p-2 border border-[#d4c5a9] text-center font-bold text-[#1e3a5f]">
          {row.customAcademicScore !== null ? `${row.customAcademicScore}%` : '—'}
        </td>
      )}
      {config.includeAcademic && config.showTrackScores && config.includeMemorization && (
        <td className="p-2 border border-[#d4c5a9] text-center font-semibold text-[#1f2937]">
          {row.memScore !== null ? `${row.memScore}%` : '—'}
        </td>
      )}
      {config.includeAcademic && config.showTrackScores && config.includeCumulative && (
        <td className="p-2 border border-[#d4c5a9] text-center font-semibold text-[#1f2937]">
          {row.cumScore !== null ? `${row.cumScore}%` : '—'}
        </td>
      )}
      {config.includeAcademic && config.showTrackScores && config.includeReview && (
        <td className="p-2 border border-[#d4c5a9] text-center font-semibold text-[#1f2937]">
          {row.revScore !== null ? `${row.revScore}%` : '—'}
        </td>
      )}
      {config.includeAcademic && config.showTrackPages && config.includeMemorization && (
        <td className="p-2 border border-[#d4c5a9] text-center font-semibold text-[#1f2937]">
          {row.memPages}
          {config.showTrackTargetPages ? (
            <span className="text-[10px] text-[#6b7280]"> / {row.memTargetPages}</span>
          ) : null}
        </td>
      )}
      {config.includeAcademic && config.showTrackPages && config.includeCumulative && (
        <td className="p-2 border border-[#d4c5a9] text-center font-semibold text-[#1f2937]">
          {row.cumPages}
          {config.showTrackTargetPages ? (
            <span className="text-[10px] text-[#6b7280]"> / {row.cumTargetPages}</span>
          ) : null}
        </td>
      )}
      {config.includeAcademic && config.showTrackPages && config.includeReview && (
        <td className="p-2 border border-[#d4c5a9] text-center font-semibold text-[#1f2937]">
          {row.revPages}
          {config.showTrackTargetPages ? (
            <span className="text-[10px] text-[#6b7280]"> / {row.revTargetPages}</span>
          ) : null}
        </td>
      )}
      {config.includeAcademic && config.showTotalPages && (
        <td className="p-2 border border-[#d4c5a9] text-center font-black text-[#1e3a5f] bg-[#faf6ef]">
          {row.selectedTotalPages}
          {config.showTrackTargetPages ? (
            <span className="text-[10px] text-[#6b7280]"> / {row.selectedTotalTargetPages}</span>
          ) : null}
        </td>
      )}
      {config.includeAcademic && config.showMistakesCount && (
        <td className="p-2 border border-[#d4c5a9] text-center font-semibold text-[#b91c1c]">
          {row.selectedTotalMistakes}
        </td>
      )}
      {config.includeAttendance && (
        <td className="p-2 border border-[#d4c5a9] text-center font-bold text-[#1f2937]">
          {row.attendanceScore !== null ? `${row.attendanceScore}%` : '—'}
        </td>
      )}
      {config.includeAttendance && config.showAttendanceCounts && (
        <td className="p-2 border border-[#d4c5a9] text-center font-semibold text-[#374151] whitespace-nowrap">
          {row.purePresentCount} / {row.lateCount} / {row.absentCount} / {row.excusedCount}
        </td>
      )}
      {config.includeBehavior && (
        <td className="p-2 border border-[#d4c5a9] text-center font-bold text-[#1f2937]">
          {row.behaviorScore}%
        </td>
      )}
      {config.includeBehavior && config.showBehaviorCounts && (
        <td className="p-2 border border-[#d4c5a9] text-center font-semibold text-[#374151] whitespace-nowrap">
          +{row.positiveNotes} / -{row.negativeNotes}
        </td>
      )}
    </tr>
  );

  return (
    <>
      <div className="p-4 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 flex-1">
        {/* Left Controls Column (5 cols) */}
        <div className="lg:col-span-5 space-y-4 max-h-[65vh] overflow-y-auto pe-1 scrollbar-thin">
          {/* 1. تحديد النطاق الزمني (دورات وأسابيع متعددة أو تاريخ من - إلى) */}
          <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-2xs space-y-3">
            <label className="text-xs font-black text-slate-800 flex items-center gap-1.5">
              <Calendar size={16} className="text-[#064E3B]" />
              1. النطاق الزمني للتقرير (دورات وأسابيع أو تاريخ):
            </label>

            <div className="flex bg-slate-100 p-1 rounded-xl gap-1">
              <button
                type="button"
                onClick={() => updateConfig('timeMode', 'cycles_weeks')}
                className={`flex-1 py-1.5 text-xs font-extrabold rounded-lg transition-all cursor-pointer ${
                  config.timeMode === 'cycles_weeks'
                    ? 'bg-white text-[#064E3B] shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                تحديد دورات وأسابيع
              </button>
              <button
                type="button"
                onClick={() => updateConfig('timeMode', 'date_range')}
                className={`flex-1 py-1.5 text-xs font-extrabold rounded-lg transition-all cursor-pointer ${
                  config.timeMode === 'date_range'
                    ? 'bg-white text-[#064E3B] shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                من - إلى (تاريخ محدد)
              </button>
            </div>

            {config.timeMode === 'date_range' ? (
              <div className="grid grid-cols-2 gap-2 pt-1">
                <div>
                  <span className="text-[11px] font-bold text-slate-600 block mb-1">
                    من تاريخ:
                  </span>
                  <input
                    type="date"
                    value={config.startDate}
                    onChange={(e) => updateConfig('startDate', e.target.value)}
                    className="w-full h-9 bg-slate-50 border border-slate-200 rounded-xl px-2.5 text-xs font-extrabold text-slate-800 font-mono tabular-nums outline-none focus:border-[#064E3B] transition-all cursor-pointer"
                  />
                </div>
                <div>
                  <span className="text-[11px] font-bold text-slate-600 block mb-1">
                    إلى تاريخ:
                  </span>
                  <input
                    type="date"
                    value={config.endDate}
                    onChange={(e) => updateConfig('endDate', e.target.value)}
                    className="w-full h-9 bg-slate-50 border border-slate-200 rounded-xl px-2.5 text-xs font-extrabold text-slate-800 font-mono tabular-nums outline-none focus:border-[#064E3B] transition-all cursor-pointer"
                  />
                </div>
              </div>
            ) : (
              <div className="space-y-2.5 pt-1">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold text-slate-600">
                    اختر دورة أو أكثر وحدد الأسابيع المطلوبة من كل دورة:
                  </span>
                  {availableCycles.length > 1 && (
                    <button
                      type="button"
                      onClick={() => {
                        const allSelected =
                          config.cycleSelections.filter((s) => s.selectedWeeks.length > 0)
                            .length === availableCycles.length;
                        if (allSelected) {
                          const activeOrLatest =
                            availableCycles.find((c) => c.isActive) ||
                            availableCycles[availableCycles.length - 1];
                          if (activeOrLatest) {
                            updateConfig('cycleSelections', [
                              {
                                cycleId: activeOrLatest.cycle.id,
                                selectedWeeks: activeOrLatest.weeks.map((w) => w.weekNumber),
                              },
                            ]);
                          }
                        } else {
                          updateConfig(
                            'cycleSelections',
                            availableCycles.map((c) => ({
                              cycleId: c.cycle.id,
                              selectedWeeks: c.weeks.map((w) => w.weekNumber),
                            })),
                          );
                        }
                      }}
                      className="text-[10px] font-bold text-[#064E3B] hover:underline cursor-pointer"
                    >
                      {config.cycleSelections.filter((s) => s.selectedWeeks.length > 0).length ===
                      availableCycles.length
                        ? 'الدورة الحالية فقط'
                        : 'تحديد جميع الدورات'}
                    </button>
                  )}
                </div>

                {availableCycles.length === 0 ? (
                  <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs font-bold text-amber-900">
                    لا توجد دورات أكاديمية مسجلة حالياً. يمكنك استخدام خيار (من - إلى تاريخ محدد).
                  </div>
                ) : (
                  <div className="space-y-2 max-h-56 overflow-y-auto pe-1 scrollbar-thin">
                    {availableCycles.map((entry) => {
                      const selection = config.cycleSelections.find(
                        (s) => s.cycleId === entry.cycle.id,
                      );
                      const selectedWeeks = selection?.selectedWeeks || [];
                      const isCycleChecked = selectedWeeks.length > 0;

                      return (
                        <div
                          key={entry.cycle.id}
                          className={`rounded-xl border p-2.5 transition-all ${
                            isCycleChecked
                              ? 'border-[#064E3B]/40 bg-emerald-50/40'
                              : 'border-slate-200 bg-slate-50/70'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <label className="flex items-center gap-2 text-xs font-extrabold text-slate-900 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={isCycleChecked}
                                onChange={() => toggleCycleSelection(entry.cycle.id)}
                                className="rounded border-slate-300 text-[#064E3B] focus:ring-[#064E3B] cursor-pointer"
                              />
                              <span>{entry.cycle.name}</span>
                              <span
                                className={`text-[10px] px-1.5 py-0.5 rounded-md font-bold ${
                                  entry.isActive
                                    ? 'bg-emerald-100 text-[#064E3B]'
                                    : 'bg-slate-200 text-slate-700'
                                }`}
                              >
                                {entry.isActive ? 'نشطة' : 'مؤرشفة'}
                              </span>
                            </label>

                            {isCycleChecked && entry.weeks.length > 1 && (
                              <button
                                type="button"
                                onClick={() => toggleAllWeeksForCycle(entry.cycle.id)}
                                className="text-[10px] font-bold text-[#064E3B] hover:underline cursor-pointer"
                              >
                                {selectedWeeks.length === entry.weeks.length
                                  ? 'الأسبوع 1 فقط'
                                  : `كل الأسابيع (${entry.weeks.length})`}
                              </button>
                            )}
                          </div>

                          <div className="mt-1 text-[10px] font-mono tabular-nums text-slate-500">
                            {entry.cycle.startDate} ← {entry.cycle.endDate} ({entry.weeks.length}{' '}
                            أسابيع)
                          </div>

                          {isCycleChecked && (
                            <div className="mt-2 flex flex-wrap gap-1.5">
                              {entry.weeks.map((wk) => {
                                const isWkSelected = selectedWeeks.includes(wk.weekNumber);
                                return (
                                  <button
                                    key={wk.weekNumber}
                                    type="button"
                                    onClick={() =>
                                      toggleWeekInCycle(entry.cycle.id, wk.weekNumber)
                                    }
                                    title={`${wk.startDate} إلى ${wk.endDate}`}
                                    className={`px-2.5 py-1 text-[11px] font-extrabold rounded-lg border transition-all cursor-pointer tabular-nums ${
                                      isWkSelected
                                        ? 'bg-[#064E3B] text-white border-[#064E3B] shadow-2xs'
                                        : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-100'
                                    }`}
                                  >
                                    الأسبوع {wk.weekNumber}
                                  </button>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* 2. تخصيص عناصر ومحاور التقرير (أكاديمي / مواظبة / سلوك / مسارات / أوجه) */}
          <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-2xs space-y-3">
            <div className="flex items-center justify-between">
              <label className="text-xs font-black text-slate-800 flex items-center gap-1.5">
                <SlidersHorizontal size={16} className="text-[#064E3B]" />
                2. تخصيص عناصر التقرير والدرجات والأوجه:
              </label>
            </div>

            {/* قوالب التخصيص السريع */}
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => applyPreset('comprehensive')}
                className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-emerald-50 hover:border-emerald-300 text-[11px] font-extrabold text-slate-700 hover:text-[#064E3B] transition-all cursor-pointer text-start flex items-center gap-1.5"
              >
                <Sparkles size={13} className="text-[#064E3B] shrink-0" />
                <span>شامل (كل العناصر)</span>
              </button>
              <button
                type="button"
                onClick={() => applyPreset('academic_only')}
                className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-emerald-50 hover:border-emerald-300 text-[11px] font-extrabold text-slate-700 hover:text-[#064E3B] transition-all cursor-pointer text-start flex items-center gap-1.5"
              >
                <BookOpen size={13} className="text-[#064E3B] shrink-0" />
                <span>الأداء الأكاديمي فقط</span>
              </button>
              <button
                type="button"
                onClick={() => applyPreset('pages_only')}
                className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-emerald-50 hover:border-emerald-300 text-[11px] font-extrabold text-slate-700 hover:text-[#064E3B] transition-all cursor-pointer text-start flex items-center gap-1.5"
              >
                <Layers size={13} className="text-[#C5A46D] shrink-0" />
                <span>إحصاء الأوجه فقط</span>
              </button>
              <button
                type="button"
                onClick={() => applyPreset('attendance_behavior')}
                className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-emerald-50 hover:border-emerald-300 text-[11px] font-extrabold text-slate-700 hover:text-[#064E3B] transition-all cursor-pointer text-start flex items-center gap-1.5"
              >
                <UserCheck size={13} className="text-indigo-600 shrink-0" />
                <span>المواظبة والسلوك فقط</span>
              </button>
            </div>

            {/* المحاور الرئيسية */}
            <div className="pt-1 space-y-2">
              <span className="text-[11px] font-bold text-slate-600 block">
                المحاور الأساسية المشمولة في التقرير:
              </span>
              <div className="grid grid-cols-2 gap-2">
                <label className="flex items-center gap-2 p-2 rounded-xl border border-slate-200 bg-slate-50/70 hover:bg-white text-xs font-extrabold text-slate-800 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={config.includeOverallScore}
                    onChange={(e) => updateConfig('includeOverallScore', e.target.checked)}
                    className="rounded border-slate-300 text-[#064E3B] focus:ring-[#064E3B] cursor-pointer"
                  />
                  <span>الدرجة الإجمالية (%)</span>
                </label>

                <label className="flex items-center gap-2 p-2 rounded-xl border border-slate-200 bg-slate-50/70 hover:bg-white text-xs font-extrabold text-slate-800 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={config.includeAcademic}
                    onChange={(e) => updateConfig('includeAcademic', e.target.checked)}
                    className="rounded border-slate-300 text-[#064E3B] focus:ring-[#064E3B] cursor-pointer"
                  />
                  <span>الأداء الأكاديمي</span>
                </label>

                <label className="flex items-center gap-2 p-2 rounded-xl border border-slate-200 bg-slate-50/70 hover:bg-white text-xs font-extrabold text-slate-800 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={config.includeAttendance}
                    onChange={(e) => updateConfig('includeAttendance', e.target.checked)}
                    className="rounded border-slate-300 text-[#064E3B] focus:ring-[#064E3B] cursor-pointer"
                  />
                  <span>المواظبة والحضور</span>
                </label>

                <label className="flex items-center gap-2 p-2 rounded-xl border border-slate-200 bg-slate-50/70 hover:bg-white text-xs font-extrabold text-slate-800 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={config.includeBehavior}
                    onChange={(e) => updateConfig('includeBehavior', e.target.checked)}
                    className="rounded border-slate-300 text-[#064E3B] focus:ring-[#064E3B] cursor-pointer"
                  />
                  <span>السلوك والانضباط</span>
                </label>
              </div>
            </div>

            {/* تخصيص الأداء الأكاديمي التفصيلي */}
            {config.includeAcademic && (
              <div className="rounded-xl border border-emerald-200/80 bg-emerald-50/40 p-3 space-y-2.5">
                <span className="text-[11px] font-black text-[#064E3B] block">
                  تخصيص مسارات وتفاصيل الأداء الأكاديمي:
                </span>

                {/* المسارات القرآنية */}
                <div className="grid grid-cols-3 gap-1.5">
                  <label
                    className={`flex items-center gap-1.5 p-2 rounded-lg border text-[11px] font-extrabold cursor-pointer transition-all ${
                      config.includeMemorization
                        ? 'border-[#064E3B] bg-white text-[#064E3B]'
                        : 'border-slate-200 bg-slate-50 text-slate-600'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={config.includeMemorization}
                      onChange={(e) => {
                        if (!e.target.checked && !config.includeCumulative && !config.includeReview)
                          return;
                        updateConfig('includeMemorization', e.target.checked);
                      }}
                      className="rounded border-slate-300 text-[#064E3B] focus:ring-[#064E3B] cursor-pointer"
                    />
                    <span>الحفظ الجديد</span>
                  </label>

                  <label
                    className={`flex items-center gap-1.5 p-2 rounded-lg border text-[11px] font-extrabold cursor-pointer transition-all ${
                      config.includeCumulative
                        ? 'border-[#064E3B] bg-white text-[#064E3B]'
                        : 'border-slate-200 bg-slate-50 text-slate-600'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={config.includeCumulative}
                      onChange={(e) => {
                        if (
                          !e.target.checked &&
                          !config.includeMemorization &&
                          !config.includeReview
                        )
                          return;
                        updateConfig('includeCumulative', e.target.checked);
                      }}
                      className="rounded border-slate-300 text-[#064E3B] focus:ring-[#064E3B] cursor-pointer"
                    />
                    <span>التراكمي</span>
                  </label>

                  <label
                    className={`flex items-center gap-1.5 p-2 rounded-lg border text-[11px] font-extrabold cursor-pointer transition-all ${
                      config.includeReview
                        ? 'border-[#064E3B] bg-white text-[#064E3B]'
                        : 'border-slate-200 bg-slate-50 text-slate-600'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={config.includeReview}
                      onChange={(e) => {
                        if (
                          !e.target.checked &&
                          !config.includeMemorization &&
                          !config.includeCumulative
                        )
                          return;
                        updateConfig('includeReview', e.target.checked);
                      }}
                      className="rounded border-slate-300 text-[#064E3B] focus:ring-[#064E3B] cursor-pointer"
                    />
                    <span>المراجعة</span>
                  </label>
                </div>

                {/* خيارات عرض الدرجات والأوجه */}
                <div className="space-y-1.5 pt-1 border-t border-emerald-200/60 text-xs font-bold text-slate-800">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={config.showAcademicScore}
                      onChange={(e) => updateConfig('showAcademicScore', e.target.checked)}
                      className="rounded border-slate-300 text-[#064E3B] focus:ring-[#064E3B] cursor-pointer"
                    />
                    <span>إظهار الدرجة الأكاديمية المجمعة للمسارات المختارة (%)</span>
                  </label>

                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={config.showTrackScores}
                      onChange={(e) => updateConfig('showTrackScores', e.target.checked)}
                      className="rounded border-slate-300 text-[#064E3B] focus:ring-[#064E3B] cursor-pointer"
                    />
                    <span>إظهار درجة كل مسار قرآني على حدة (%)</span>
                  </label>

                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={config.showTrackPages}
                      onChange={(e) => updateConfig('showTrackPages', e.target.checked)}
                      className="rounded border-slate-300 text-[#064E3B] focus:ring-[#064E3B] cursor-pointer"
                    />
                    <span>إظهار عدد الأوجه المنجزة من كل نوع (حفظ / تراكمي / مراجعة)</span>
                  </label>

                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={config.showTotalPages}
                      onChange={(e) => updateConfig('showTotalPages', e.target.checked)}
                      className="rounded border-slate-300 text-[#064E3B] focus:ring-[#064E3B] cursor-pointer"
                    />
                    <span>إظهار إجمالي عدد الأوجه المنجزة</span>
                  </label>

                  {(config.showTrackPages || config.showTotalPages) && (
                    <label className="flex items-center gap-2 ps-5 text-[11px] text-slate-600 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={config.showTrackTargetPages}
                        onChange={(e) => updateConfig('showTrackTargetPages', e.target.checked)}
                        className="rounded border-slate-300 text-[#064E3B] focus:ring-[#064E3B] cursor-pointer"
                      />
                      <span>إظهار الأوجه المطلوبة (المستهدفة) بجانب المنجزة</span>
                    </label>
                  )}

                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={config.showMistakesCount}
                      onChange={(e) => updateConfig('showMistakesCount', e.target.checked)}
                      className="rounded border-slate-300 text-[#064E3B] focus:ring-[#064E3B] cursor-pointer"
                    />
                    <span>إظهار إجمالي عدد الأخطاء المسجلة</span>
                  </label>
                </div>
              </div>
            )}

            {/* خيارات المواظبة والسلوك الإضافية */}
            {(config.includeAttendance || config.includeBehavior) && (
              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-2.5 space-y-1.5 text-xs font-bold text-slate-700">
                {config.includeAttendance && (
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={config.showAttendanceCounts}
                      onChange={(e) => updateConfig('showAttendanceCounts', e.target.checked)}
                      className="rounded border-slate-300 text-[#064E3B] focus:ring-[#064E3B] cursor-pointer"
                    />
                    <span>إظهار تفصيل أيام (حاضر / متأخر / غائب / مستأذن)</span>
                  </label>
                )}
                {config.includeBehavior && (
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={config.showBehaviorCounts}
                      onChange={(e) => updateConfig('showBehaviorCounts', e.target.checked)}
                      className="rounded border-slate-300 text-[#064E3B] focus:ring-[#064E3B] cursor-pointer"
                    />
                    <span>إظهار عدد الملاحظات السلوكية الإيجابية والسلبية</span>
                  </label>
                )}
              </div>
            )}
          </div>

          {/* 3. تصفية الحلقات وتنظيم وترتيب النتائج */}
          <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-2xs space-y-3">
            <div className="flex items-center justify-between">
              <label className="text-xs font-black text-slate-800 flex items-center gap-1.5">
                <Filter size={16} className="text-[#064E3B]" />
                3. الحلقات وتنظيم وترتيب التقرير:
              </label>

              <button
                type="button"
                onClick={toggleSelectAllCircles}
                className="text-[11px] font-bold text-[#064E3B] hover:underline cursor-pointer"
              >
                {config.selectedCircleIds.length === circles.length
                  ? 'إلغاء الكل'
                  : 'تحديد كل الحلقات'}
              </button>
            </div>

            <div className="flex bg-slate-100 p-1 rounded-xl gap-1">
              <button
                type="button"
                onClick={() => {
                  setCircleSelectionMode('all');
                  updateConfig(
                    'selectedCircleIds',
                    circles.filter((c) => !c.isDeleted).map((c) => c.id),
                  );
                }}
                className={`flex-1 py-1 text-xs font-extrabold rounded-lg transition-all cursor-pointer ${
                  circleSelectionMode === 'all'
                    ? 'bg-white text-[#064E3B] shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                كل الحلقات ({circles.length})
              </button>
              <button
                type="button"
                onClick={() => setCircleSelectionMode('custom')}
                className={`flex-1 py-1 text-xs font-extrabold rounded-lg transition-all cursor-pointer ${
                  circleSelectionMode === 'custom'
                    ? 'bg-white text-[#064E3B] shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                تحديد حلقات ({config.selectedCircleIds.length})
              </button>
            </div>

            {circleSelectionMode === 'custom' && (
              <div className="max-h-36 overflow-y-auto border border-slate-200 rounded-xl p-2 bg-slate-50 space-y-1 scrollbar-thin">
                {circles.map((c) => {
                  const isChecked = config.selectedCircleIds.includes(c.id);
                  return (
                    <label
                      key={c.id}
                      className="flex items-center gap-2 p-1.5 rounded-lg hover:bg-white text-xs font-bold text-slate-800 cursor-pointer transition-colors"
                    >
                      <input
                        type="checkbox"
                        checked={isChecked}
                        onChange={() => toggleCircleId(c.id)}
                        className="rounded border-slate-300 text-[#064E3B] focus:ring-[#064E3B] cursor-pointer"
                      />
                      <span className="truncate">{c.name}</span>
                      <span className="text-[10px] text-slate-400 font-normal ms-auto">
                        {c.period ? `فترة ${c.period}` : ''}
                      </span>
                    </label>
                  );
                })}
              </div>
            )}

            <div className="grid grid-cols-2 gap-2 pt-1">
              <div>
                <span className="text-[11px] font-bold text-slate-600 block mb-1">
                  ترتيب الطلاب حسب:
                </span>
                <select
                  value={config.sortBy}
                  onChange={(e) =>
                    updateConfig('sortBy', e.target.value as CustomReportSortBy)
                  }
                  className="w-full h-9 bg-slate-50 border border-slate-200 rounded-xl px-2 text-xs font-extrabold text-slate-800 outline-none focus:border-[#064E3B] cursor-pointer"
                >
                  <option value="overall">الدرجة الإجمالية (الأعلى)</option>
                  <option value="academic">الأداء الأكاديمي (الأعلى)</option>
                  <option value="totalPages">إجمالي الأوجه (الأعلى)</option>
                  <option value="attendance">المواظبة (الأعلى)</option>
                  <option value="behavior">السلوك (الأعلى)</option>
                  <option value="name">الاسم (أبجدياً)</option>
                </select>
              </div>

              <div>
                <span className="text-[11px] font-bold text-slate-600 block mb-1">
                  طريقة عرض الجدول:
                </span>
                <select
                  value={config.groupByCircle ? 'grouped' : 'flat'}
                  onChange={(e) =>
                    updateConfig('groupByCircle', e.target.value === 'grouped')
                  }
                  className="w-full h-9 bg-slate-50 border border-slate-200 rounded-xl px-2 text-xs font-extrabold text-slate-800 outline-none focus:border-[#064E3B] cursor-pointer"
                >
                  <option value="grouped">مفصل حسب كل حلقة</option>
                  <option value="flat">قائمة موحدة لجميع الطلاب</option>
                </select>
              </div>
            </div>

            <label className="flex items-center gap-2 pt-1 text-xs font-bold text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={config.onlyStudentsWithData}
                onChange={(e) => updateConfig('onlyStudentsWithData', e.target.checked)}
                className="rounded border-slate-300 text-[#064E3B] focus:ring-[#064E3B] cursor-pointer"
              />
              <span>إظهار الطلاب الذين لديهم رصد فعلي في الفترة فقط</span>
            </label>
          </div>
        </div>

        {/* Right Preview & Export Column (7 cols) */}
        <div className="lg:col-span-7 flex flex-col space-y-4">
          {/* Top View Selector Bar */}
          <div className="bg-white rounded-2xl p-2 border border-slate-200 shadow-2xs flex items-center justify-between gap-2">
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setPreviewTab('table')}
                className={`px-3 py-1.5 text-xs font-black rounded-xl transition-all flex items-center gap-1.5 cursor-pointer ${
                  previewTab === 'table'
                    ? 'bg-slate-900 text-white shadow-xs'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                <FileText size={14} />
                جدول التقرير المخصص ({dataset.grandSummary.totalStudents} طالب)
              </button>

              <button
                type="button"
                onClick={() => setPreviewTab('text')}
                className={`px-3 py-1.5 text-xs font-black rounded-xl transition-all flex items-center gap-1.5 cursor-pointer ${
                  previewTab === 'text'
                    ? 'bg-slate-900 text-white shadow-xs'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                <Copy size={14} />
                معاينة التقرير النصي
              </button>
            </div>

            <div
              className="text-[11px] font-bold text-slate-500 truncate max-w-[240px]"
              title={dataset.timeScopeLabel}
            >
              {dataset.timeScopeLabel}
            </div>
          </div>

          {previewTab === 'table' ? (
            <div className="flex-1 bg-white border border-slate-200 rounded-2xl p-4 sm:p-6 overflow-y-auto max-h-[520px] shadow-2xs">
              <div
                ref={printContainerRef}
                className="p-4 sm:p-6 bg-white text-[#111827] font-['Cairo',sans-serif] space-y-6 dir-rtl"
              >
                {/* Header Banner */}
                <div className="border-b-2 border-[#1e3a5f] pb-3.5 flex items-start justify-between">
                  <div>
                    <h1 className="text-xl font-bold text-[#111827] mb-1">
                      تقرير أداء وتقييم الطلاب المخصص
                    </h1>
                    <p className="text-xs font-semibold text-[#374151]">
                      النطاق الزمني:{' '}
                      <span className="font-bold text-[#1e3a5f]">{dataset.timeScopeLabel}</span>
                    </p>
                    <p className="text-xs font-semibold text-[#374151] mt-0.5">
                      تاريخ الاستخراج: <span className="tabular-nums">{todayIso}</span> · عدد
                      الطلاب المشمولين:{' '}
                      <span className="font-bold tabular-nums">
                        {dataset.grandSummary.totalStudents}
                      </span>
                    </p>
                  </div>

                  <div className="text-left text-sm font-bold text-[#1e3a5f] leading-snug">
                    <div>
                      مجمع تحفيظ
                      <br />
                      القرآن الكريم
                    </div>
                  </div>
                </div>

                {dataset.rows.length === 0 ? (
                  <div className="py-12 text-center text-sm font-bold text-slate-500">
                    لا توجد بيانات طلاب مطابقة لخيارات التصفية والنطاق الزمني المحدد.
                  </div>
                ) : config.groupByCircle ? (
                  dataset.circleGroups.map((grp) => (
                    <div key={grp.circleId} className="mt-5 space-y-2.5">
                      <div className="bg-[#f3eee3] border-r-4 border-[#1e3a5f] px-3.5 py-2 flex items-center justify-between font-bold text-sm text-[#1e3a5f]">
                        <span>
                          حلقة {grp.circleName}{' '}
                          <span className="text-xs font-normal text-[#4b5563]">
                            (المعلم: {grp.teacherName})
                          </span>
                        </span>
                        <span className="text-xs font-semibold text-[#4b5563] tabular-nums">
                          عدد الطلاب: {grp.students.length}
                        </span>
                      </div>

                      <div className="overflow-x-auto">
                        <table className="w-full text-xs text-center border-collapse border border-[#d4c5a9]">
                          <thead>{renderTableHeaders(false)}</thead>
                          <tbody>
                            {grp.students.map((row) => renderStudentRow(row, false))}
                            {/* صف ملخص الحلقة */}
                            <tr className="bg-[#f3eee3] font-bold text-[#1e3a5f] border-t-2 border-[#1e3a5f] tabular-nums">
                              <td
                                colSpan={2}
                                className="p-2 border border-[#d4c5a9] text-right font-bold"
                              >
                                معدل / إجمالي الحلقة
                              </td>
                              {config.includeOverallScore && (
                                <td className="p-2 border border-[#d4c5a9] text-center font-black">
                                  {grp.summary.avgOverallScore}%
                                </td>
                              )}
                              {config.includeAcademic && config.showAcademicScore && (
                                <td className="p-2 border border-[#d4c5a9] text-center font-bold">
                                  {grp.summary.avgAcademicScore}%
                                </td>
                              )}
                              {config.includeAcademic &&
                                config.showTrackScores &&
                                config.includeMemorization && (
                                  <td className="p-2 border border-[#d4c5a9] text-center">
                                    {grp.summary.avgMemScore}%
                                  </td>
                                )}
                              {config.includeAcademic &&
                                config.showTrackScores &&
                                config.includeCumulative && (
                                  <td className="p-2 border border-[#d4c5a9] text-center">
                                    {grp.summary.avgCumScore}%
                                  </td>
                                )}
                              {config.includeAcademic &&
                                config.showTrackScores &&
                                config.includeReview && (
                                  <td className="p-2 border border-[#d4c5a9] text-center">
                                    {grp.summary.avgRevScore}%
                                  </td>
                                )}
                              {config.includeAcademic &&
                                config.showTrackPages &&
                                config.includeMemorization && (
                                  <td className="p-2 border border-[#d4c5a9] text-center">
                                    {grp.summary.totalMemPages}
                                  </td>
                                )}
                              {config.includeAcademic &&
                                config.showTrackPages &&
                                config.includeCumulative && (
                                  <td className="p-2 border border-[#d4c5a9] text-center">
                                    {grp.summary.totalCumPages}
                                  </td>
                                )}
                              {config.includeAcademic &&
                                config.showTrackPages &&
                                config.includeReview && (
                                  <td className="p-2 border border-[#d4c5a9] text-center">
                                    {grp.summary.totalRevPages}
                                  </td>
                                )}
                              {config.includeAcademic && config.showTotalPages && (
                                <td className="p-2 border border-[#d4c5a9] text-center font-black">
                                  {grp.summary.totalSelectedPages}
                                </td>
                              )}
                              {config.includeAcademic && config.showMistakesCount && (
                                <td className="p-2 border border-[#d4c5a9] text-center">
                                  {grp.summary.totalSelectedMistakes}
                                </td>
                              )}
                              {config.includeAttendance && (
                                <td className="p-2 border border-[#d4c5a9] text-center">
                                  {grp.summary.avgAttendanceScore}%
                                </td>
                              )}
                              {config.includeAttendance && config.showAttendanceCounts && (
                                <td className="p-2 border border-[#d4c5a9] text-center whitespace-nowrap">
                                  {grp.summary.totalPresent} / {grp.summary.totalLate} /{' '}
                                  {grp.summary.totalAbsent} / {grp.summary.totalExcused}
                                </td>
                              )}
                              {config.includeBehavior && (
                                <td className="p-2 border border-[#d4c5a9] text-center">
                                  {grp.summary.avgBehaviorScore}%
                                </td>
                              )}
                              {config.includeBehavior && config.showBehaviorCounts && (
                                <td className="p-2 border border-[#d4c5a9] text-center whitespace-nowrap">
                                  +{grp.summary.totalPositiveNotes} / -
                                  {grp.summary.totalNegativeNotes}
                                </td>
                              )}
                            </tr>
                          </tbody>
                        </table>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs text-center border-collapse border border-[#d4c5a9]">
                      <thead>{renderTableHeaders(true)}</thead>
                      <tbody>{dataset.rows.map((row) => renderStudentRow(row, true))}</tbody>
                    </table>
                  </div>
                )}

                {/* Grand Summary Section */}
                {dataset.rows.length > 0 && (
                  <div className="mt-8 border-t-2 border-[#1e3a5f] pt-5">
                    <h3 className="text-sm font-bold text-[#1e3a5f] mb-3">
                      الملخص الإحصائي العام لجميع الطلاب المشمولين (
                      {dataset.grandSummary.totalStudents} طالب)
                    </h3>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 tabular-nums">
                      {config.includeOverallScore && (
                        <div className="border border-[#d4c5a9] bg-[#f3eee3] p-3 text-center rounded">
                          <div className="text-xs font-semibold text-[#4b5563] mb-1">
                            متوسط الدرجة الإجمالية
                          </div>
                          <div className="text-lg font-bold text-[#064E3B]">
                            {dataset.grandSummary.avgOverallScore}%
                          </div>
                        </div>
                      )}

                      {config.includeAcademic && config.showAcademicScore && (
                        <div className="border border-[#d4c5a9] bg-[#f3eee3] p-3 text-center rounded">
                          <div className="text-xs font-semibold text-[#4b5563] mb-1">
                            متوسط الأداء الأكاديمي
                          </div>
                          <div className="text-lg font-bold text-[#1e3a5f]">
                            {dataset.grandSummary.avgAcademicScore}%
                          </div>
                        </div>
                      )}

                      {config.includeAcademic && config.showTotalPages && (
                        <div className="border border-[#d4c5a9] bg-[#f3eee3] p-3 text-center rounded">
                          <div className="text-xs font-semibold text-[#4b5563] mb-1">
                            إجمالي الأوجه المنجزة
                          </div>
                          <div className="text-lg font-bold text-[#1e3a5f]">
                            {dataset.grandSummary.totalSelectedPages}{' '}
                            <span className="text-xs font-semibold">وجه</span>
                          </div>
                        </div>
                      )}

                      {config.includeAcademic &&
                        config.showTrackPages &&
                        config.includeMemorization && (
                          <div className="border border-[#d4c5a9] bg-[#f3eee3] p-3 text-center rounded">
                            <div className="text-xs font-semibold text-[#4b5563] mb-1">
                              إجمالي أوجه الحفظ
                            </div>
                            <div className="text-lg font-bold text-[#1e3a5f]">
                              {dataset.grandSummary.totalMemPages}{' '}
                              <span className="text-xs font-semibold">وجه</span>
                            </div>
                          </div>
                        )}

                      {config.includeAcademic &&
                        config.showTrackPages &&
                        config.includeCumulative && (
                          <div className="border border-[#d4c5a9] bg-[#f3eee3] p-3 text-center rounded">
                            <div className="text-xs font-semibold text-[#4b5563] mb-1">
                              إجمالي أوجه التراكمي
                            </div>
                            <div className="text-lg font-bold text-[#1e3a5f]">
                              {dataset.grandSummary.totalCumPages}{' '}
                              <span className="text-xs font-semibold">وجه</span>
                            </div>
                          </div>
                        )}

                      {config.includeAcademic && config.showTrackPages && config.includeReview && (
                        <div className="border border-[#d4c5a9] bg-[#f3eee3] p-3 text-center rounded">
                          <div className="text-xs font-semibold text-[#4b5563] mb-1">
                            إجمالي أوجه المراجعة
                          </div>
                          <div className="text-lg font-bold text-[#1e3a5f]">
                            {dataset.grandSummary.totalRevPages}{' '}
                            <span className="text-xs font-semibold">وجه</span>
                          </div>
                        </div>
                      )}

                      {config.includeAttendance && (
                        <div className="border border-[#d4c5a9] bg-[#f3eee3] p-3 text-center rounded">
                          <div className="text-xs font-semibold text-[#4b5563] mb-1">
                            متوسط المواظبة العام
                          </div>
                          <div className="text-lg font-bold text-[#1e3a5f]">
                            {dataset.grandSummary.avgAttendanceScore}%
                          </div>
                        </div>
                      )}

                      {config.includeBehavior && (
                        <div className="border border-[#d4c5a9] bg-[#f3eee3] p-3 text-center rounded">
                          <div className="text-xs font-semibold text-[#4b5563] mb-1">
                            متوسط السلوك العام
                          </div>
                          <div className="text-lg font-bold text-[#1e3a5f]">
                            {dataset.grandSummary.avgBehaviorScore}%
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="flex-1 bg-slate-900 text-slate-100 rounded-2xl p-5 font-mono text-xs leading-relaxed overflow-y-auto max-h-[520px] whitespace-pre-wrap border border-slate-800 shadow-inner">
              {formattedTextReport}
            </div>
          )}

          {/* Export Action Buttons Footer */}
          <div className="bg-white rounded-2xl p-3.5 border border-slate-200 shadow-2xs flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleOpenPrintHtmlPage}
                className="px-3.5 py-2.5 rounded-xl font-black text-xs flex items-center gap-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 transition-all cursor-pointer"
                title="طباعة التقرير مباشرة"
              >
                <Printer size={15} />
                <span>طباعة مباشرة</span>
              </button>

              <button
                type="button"
                onClick={handleShareWhatsApp}
                className="px-3.5 py-2.5 rounded-xl font-black text-xs flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm transition-all cursor-pointer"
              >
                <Share2 size={15} />
                <span>مشاركة للواتساب</span>
              </button>

              <button
                type="button"
                onClick={handleCopyText}
                className={`px-3.5 py-2.5 rounded-xl font-black text-xs flex items-center gap-1.5 border transition-all cursor-pointer ${
                  copiedText
                    ? 'bg-emerald-50 border-emerald-300 text-emerald-700'
                    : 'bg-slate-100 hover:bg-slate-200 border-slate-200 text-slate-800'
                }`}
              >
                {copiedText ? <Check size={15} /> : <Copy size={15} />}
                <span>{copiedText ? 'تم نسخ النص!' : 'نسخ كنص'}</span>
              </button>
            </div>

            <button
              type="button"
              onClick={handleOpenPrintHtmlPage}
              className="px-5 py-2.5 rounded-xl font-black text-xs flex items-center gap-2 bg-[#064E3B] hover:bg-[#053D2E] text-white shadow-md transition-all cursor-pointer"
            >
              <Download size={16} />
              <span>تحميل التقرير (PDF)</span>
            </button>
          </div>
        </div>
      </div>
    </>
  );
};
