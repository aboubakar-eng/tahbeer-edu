/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * @module src/features/reports/components/StudentFollowupSheetView
 * واجهة عرض وطباعة "كشف متابعة الطالب" الرسمي المطابق لنموذج مجمع البراء بن مالك القرآني،
 * بالإضافة إلى مستعرض كشوف الطلاب للدورات المؤرشفة مع البحث والفلترة بالحلقات.
 */

import React, { useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Download,
  FileText,
  Filter,
  Printer,
  Search,
  Users,
} from 'lucide-react';
import type {
  AcademicCycle,
  AttendanceRecord,
  Circle,
  CircleTrackingSettings,
  CycleWeek,
  HolidayEntry,
  MonthArchive,
  Student,
  TrackDefinition,
} from '../../../types';
import {
  buildStudentFollowupSheetData,
  type StudentFollowupSheetData,
} from '../metrics/studentFollowupSheetEngine';

export interface StudentFollowupSheetViewProps {
  student: Student;
  circleName?: string;
  attendanceRecords?: AttendanceRecord[];
  activeCycle?: AcademicCycle | null;
  activeCycleWeeks?: CycleWeek[];
  holidays?: HolidayEntry[];
  archive?: MonthArchive | null;
  trackingYear?: number;
  trackingMonth?: number;
  academicMonthStartDate?: string;
  circleSettings?: CircleTrackingSettings & { enableWeeklyConsolidation?: boolean };
  customCircleTracks?: TrackDefinition[];
}

const BARAA_SHEET_LOGO_SRC =
  '/assets/aistudio/4963b1af-95ff-4d74-b48e-cbdc387be713__1__69ce223e.jpeg';

function BaraaHeaderEmblem() {
  return (
    <div className="flex flex-col items-center justify-center text-center select-none shrink-0 w-24 sm:w-28">
      <img
        src={BARAA_SHEET_LOGO_SRC}
        alt="مجمع حلقات البراء بن مالك لتحفيظ القرآن الكريم"
        className="w-24 sm:w-28 h-auto object-contain"
      />
    </div>
  );
}

function SheetFooterOrnament() {
  return (
    <div className="pt-4 pb-1 flex flex-col items-center justify-center select-none">
      <div className="flex items-center justify-center w-full max-w-md gap-2">
        <div className="h-[2px] flex-1 bg-[#225867]" />
        <div className="flex items-center gap-1.5 px-1">
          {[0, 1, 2].map((idx) => (
            <svg
              key={idx}
              className="w-5 h-5"
              viewBox="0 0 24 24"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                d="M12 2 L22 12 L12 22 L2 12 Z"
                stroke="#5B8767"
                strokeWidth="1.8"
                fill="#E6EFE9"
              />
              <path
                d="M12 6 L18 12 L12 18 L6 12 Z"
                stroke="#225867"
                strokeWidth="1.2"
              />
            </svg>
          ))}
        </div>
        <div className="h-[2px] flex-1 bg-[#225867]" />
      </div>
      <div
        className="mt-1.5 text-[11px] sm:text-xs font-semibold text-[#4A7756] tracking-wide"
        dir="ltr"
      >
        albraebenmalk@gmail.com - +966 56 082 7289
      </div>
    </div>
  );
}

export const StudentFollowupSheetView: React.FC<StudentFollowupSheetViewProps> = ({
  student,
  circleName,
  attendanceRecords,
  activeCycle,
  activeCycleWeeks,
  holidays,
  archive,
  trackingYear,
  trackingMonth,
  academicMonthStartDate,
  circleSettings,
  customCircleTracks,
}) => {
  const sheetRef = useRef<HTMLDivElement>(null);

  const sheet: StudentFollowupSheetData = useMemo(
    () =>
      buildStudentFollowupSheetData({
        student,
        circleName,
        attendanceRecords,
        activeCycle,
        activeCycleWeeks,
        holidays,
        archive,
        trackingYear,
        trackingMonth,
        academicMonthStartDate,
        circleSettings,
        customCircleTracks,
      }),
    [
      student,
      circleName,
      attendanceRecords,
      activeCycle,
      activeCycleWeeks,
      holidays,
      archive,
      trackingYear,
      trackingMonth,
      academicMonthStartDate,
      circleSettings,
      customCircleTracks,
    ],
  );

  const handleOpenPrintHtmlPage = () => {
    if (!sheetRef.current || typeof window === 'undefined') return;
    const sheetOuterHtml = sheetRef.current.outerHTML;
    const safeName = (sheet.studentName || 'طالب').replace(/\s+/g, '_');
    const safePeriod = (sheet.periodTitle || 'دورة').replace(/\s+/g, '_');
    const docTitle = `كشف_متابعة_${safeName}_${safePeriod}`;

    // Clone the exact stylesheets and <style> blocks from the running app so fonts, weights, and theme tokens match 100%
    const appStylesHtml = Array.from(
      document.head.querySelectorAll('link[rel="stylesheet"], style'),
    )
      .map((el) => el.outerHTML)
      .join('\n');

    const htmlDocument = `
      <!DOCTYPE html>
      <html dir="rtl" lang="ar">
        <head>
          <meta charset="UTF-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <base href="${window.location.origin}/">
          <title>${docTitle}</title>
          <link rel="preconnect" href="https://fonts.googleapis.com" />
          <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
          <link href="https://fonts.googleapis.com/css2?family=Cairo:wght@400;600;700;800;900&family=IBM+Plex+Mono:wght@400;500;600&family=IBM+Plex+Sans+Arabic:wght@400;500;600;700&family=Readex+Pro:wght@500;600;700&display=swap" rel="stylesheet" />
          ${appStylesHtml}
          <style>
            * {
              box-sizing: border-box;
              -webkit-print-color-adjust: exact !important;
              print-color-adjust: exact !important;
            }
            html, body {
              font-family: "Cairo", ui-sans-serif, system-ui, sans-serif !important;
              background-color: #FBF9F6;
              color: #1B293A;
              direction: rtl;
              margin: 0;
              padding: 16px;
              -webkit-font-smoothing: antialiased;
            }
            .no-print-bar {
              position: sticky;
              top: 0;
              z-index: 9999;
              max-width: 920px;
              margin: 0 auto 16px auto;
              background: #064E3B;
              color: #ffffff;
              padding: 12px 20px;
              border-radius: 12px;
              display: flex;
              align-items: center;
              justify-content: space-between;
              gap: 16px;
              box-shadow: 0 4px 14px rgba(6, 78, 59, 0.18);
            }
            .btn-print {
              background: #FAF9F6;
              color: #064E3B;
              border: 1px solid #C5A46D;
              padding: 8px 18px;
              border-radius: 8px;
              font-size: 13px;
              font-weight: 700;
              cursor: pointer;
              font-family: inherit;
            }
            .btn-print:hover {
              background: #f1efe9;
            }
            @page {
              size: A4 portrait;
              margin: 8mm;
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
              .sheet-print-wrapper > div {
                max-width: 100% !important;
                width: 100% !important;
                margin: 0 !important;
                box-shadow: none !important;
              }
            }
          </style>
        </head>
        <body>
          <div class="no-print-bar no-print">
            <div style="font-size: 13px; font-weight: 700;">
              <span>كشف متابعة الطالب جاهز للطباعة أو الحفظ كملف PDF:</span>
            </div>
            <button class="btn-print" onclick="window.print()">
              طباعة / حفظ كملف PDF (Ctrl + P)
            </button>
          </div>
          <div class="sheet-print-wrapper" dir="rtl">
            ${sheetOuterHtml}
          </div>
          <script>
            window.addEventListener('load', function() {
              var triggerPrint = function() {
                setTimeout(function() {
                  window.print();
                }, 300);
              };
              if (document.fonts && document.fonts.ready) {
                document.fonts.ready.then(triggerPrint).catch(triggerPrint);
              } else {
                triggerPrint();
              }
            });
          </script>
        </body>
      </html>
    `;

    const printWindow = window.open('', '_blank');
    if (printWindow) {
      printWindow.document.open();
      printWindow.document.write(htmlDocument);
      printWindow.document.close();
      return;
    }

    // Fallback: hidden iframe print when popups are blocked
    const iframe = document.createElement('iframe');
    iframe.style.position = 'fixed';
    iframe.style.right = '0';
    iframe.style.bottom = '0';
    iframe.style.width = '0';
    iframe.style.height = '0';
    iframe.style.border = '0';
    document.body.appendChild(iframe);
    const frameDoc = iframe.contentWindow?.document;
    if (frameDoc && iframe.contentWindow) {
      frameDoc.open();
      frameDoc.write(htmlDocument);
      frameDoc.close();
      setTimeout(() => {
        iframe.contentWindow?.focus();
        iframe.contentWindow?.print();
        setTimeout(() => {
          if (iframe.parentNode) iframe.parentNode.removeChild(iframe);
        }, 2000);
      }, 600);
    }
  };

  // Classic sheet column widths to keep all weekly tables aligned identically
  const colWidths = {
    day: 'w-[10%]',
    surah: 'w-[14%]',
    memFrom: 'w-[9%]',
    memTo: 'w-[9%]',
    cumFrom: 'w-[11%]',
    cumTo: 'w-[11%]',
    revFrom: 'w-[11%]',
    revTo: 'w-[11%]',
    required: 'w-[14%]',
  };

  return (
    <div className="space-y-4" dir="rtl">
      {/* شريط الأدوات العلوي (لا يظهر في الطباعة) */}
      <div className="bg-white rounded-2xl p-3.5 sm:p-4 border border-slate-200/90 shadow-2xs flex flex-wrap items-center justify-between gap-3 print:hidden">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-emerald-50 text-[#064E3B] border border-emerald-200/60">
            <FileText size={18} />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-xs sm:text-sm font-black text-slate-900">
                كشف متابعة الطالب الرسمي
              </h3>
              <span className="px-2 py-0.5 rounded-md text-[10px] font-black bg-emerald-50 text-[#064E3B] border border-emerald-200">
                {sheet.weeks.length} {sheet.weeks.length <= 2 ? 'أسبوعان' : 'أسابيع'}
              </span>
              <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-slate-100 text-slate-700">
                أيام التسميع بالحلقة: {sheet.workingDaysPerWeek} أيام أسبوعياً
              </span>
            </div>
            <p className="text-[11px] font-bold text-slate-500 mt-0.5">
              يُحدّث الكشف تلقائياً فور رصد جلسات التسميع مع احتساب المطلوب إنجازه وأوجه الحفظ والمراجعة والتقييم الأكاديمي
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleOpenPrintHtmlPage}
            className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-black flex items-center gap-1.5 transition-all cursor-pointer"
          >
            <Printer size={14} />
            <span>طباعة فورية</span>
          </button>
          <button
            type="button"
            onClick={handleOpenPrintHtmlPage}
            className="px-4 py-2 rounded-xl bg-[#064E3B] hover:bg-emerald-900 text-white text-xs font-black flex items-center gap-1.5 shadow-xs transition-all cursor-pointer"
          >
            <Download size={14} />
            <span>طباعة / تحميل PDF</span>
          </button>
        </div>
      </div>

      {/* ورقة الكشف الرسمية المطابقة لملف PDF المرفق */}
      <div className="overflow-x-auto pb-2">
        <div
          ref={sheetRef}
          className="bg-white text-slate-950 mx-auto min-w-[720px] max-w-[920px] p-6 sm:p-8 rounded-2xl border border-slate-300 shadow-sm space-y-3"
          dir="rtl"
        >
          {/* 1. الترويسة العلوية (العنوان واسم الطالب وسطاً - شعار البراء يساراً) */}
          <div className="flex items-center justify-between gap-4 pb-2">
            {/* مساحة موازنة يمين الكشف للحفاظ على توسيط العنوان واسم الطالب */}
            <div className="w-24 sm:w-28 shrink-0" aria-hidden="true" />

            {/* وسط الكشف: عنوان الكشف ومستطيل اسم الطالب */}
            <div className="flex-1 flex flex-col items-center justify-center pt-1 space-y-3">
              <h2 className="text-lg sm:text-xl font-black text-slate-900 tracking-tight text-center">
                كشف متابعة الطالب لشهر: ({' '}
                <span className="px-2 text-[#064E3B]">{sheet.periodTitle}</span> )
              </h2>

              <div className="flex items-center justify-center gap-2.5 w-full max-w-md">
                <span className="text-sm sm:text-base font-black text-slate-900 whitespace-nowrap">
                  اسم الطالب :
                </span>
                <div className="flex-1 bg-[#C4C4C4]/80 border-[1.5px] border-slate-800 rounded-lg px-4 py-1.5 text-center font-black text-sm sm:text-base text-slate-950 min-h-[34px] flex items-center justify-center">
                  {sheet.studentName}
                </div>
              </div>
            </div>

            {/* يسار الكشف: شعار مجمع حلقات البراء بن مالك */}
            <BaraaHeaderEmblem />
          </div>

          {/* 2. جدول رؤوس الأعمدة الرئيسي */}
          <table className="w-full border-collapse border-[1.5px] border-slate-900 text-center text-xs sm:text-[13px] font-black">
            <thead>
              <tr className="bg-[#C4C4C4]/85 text-slate-950">
                <th
                  rowSpan={2}
                  className={`${colWidths.day} border border-slate-900 py-2 px-1`}
                >
                  اليوم
                </th>
                <th
                  rowSpan={2}
                  className={`${colWidths.surah} border border-slate-900 py-2 px-1`}
                >
                  السورة
                </th>
                <th
                  colSpan={2}
                  className="border border-slate-900 py-1.5 px-1"
                >
                  الحفظ
                </th>
                <th
                  colSpan={2}
                  className="border border-slate-900 py-1.5 px-1"
                >
                  المراجعة التراكمية
                </th>
                <th
                  colSpan={2}
                  className="border border-slate-900 py-1.5 px-1"
                >
                  المراجعة القديمة
                </th>
                <th
                  rowSpan={2}
                  className={`${colWidths.required} border border-slate-900 py-2 px-1`}
                >
                  المطلوب إنجازه
                </th>
              </tr>
              <tr className="bg-[#C4C4C4]/85 text-slate-950 text-xs">
                <th className={`${colWidths.memFrom} border border-slate-900 py-1 px-1`}>
                  من
                </th>
                <th className={`${colWidths.memTo} border border-slate-900 py-1 px-1`}>
                  الى
                </th>
                <th className={`${colWidths.cumFrom} border border-slate-900 py-1 px-1`}>
                  من
                </th>
                <th className={`${colWidths.cumTo} border border-slate-900 py-1 px-1`}>
                  الى
                </th>
                <th className={`${colWidths.revFrom} border border-slate-900 py-1 px-1`}>
                  من
                </th>
                <th className={`${colWidths.revTo} border border-slate-900 py-1 px-1`}>
                  الى
                </th>
              </tr>
            </thead>
          </table>

          {/* 3. جداول الأسابيع (مرنة حسب عدد أسابيع الدورة: 1، 2، 3، 4 أو أكثر) */}
          <div className="space-y-3">
            {sheet.weeks.map((week, weekIdx) => {
              const isLastWeek = weekIdx === sheet.weeks.length - 1;
              return (
                <table
                  key={week.weekNumber}
                  className="w-full border-collapse border-[1.5px] border-slate-900 text-center text-xs font-bold"
                >
                  <tbody>
                    {week.days.map((dayRow, dayIdx) => {
                      const isInactiveUnrecorded =
                        !dayRow.hasRecord && !dayRow.isRecitationDay;
                      return (
                        <tr
                          key={dayRow.dayIndex}
                          className="h-7 sm:h-8 text-slate-900"
                        >
                          {/* عمود اليوم */}
                          <td
                            className={`${colWidths.day} bg-[#C4C4C4]/85 border border-slate-900 font-black text-xs py-1 px-1`}
                          >
                            {dayRow.dayLabel}
                          </td>

                          {/* عمود السورة */}
                          <td
                            className={`${colWidths.surah} border border-slate-900 py-1 px-1 font-extrabold ${
                              dayRow.isAbsent
                                ? 'text-rose-700 bg-rose-50/40'
                                : isInactiveUnrecorded
                                ? 'bg-slate-50/60 text-slate-400'
                                : ''
                            }`}
                          >
                            {dayRow.surahCell ||
                              (isInactiveUnrecorded
                                ? dayRow.isHoliday
                                  ? 'إجازة'
                                  : dayRow.isConsolidationDay
                                  ? 'تثبيت'
                                  : '—'
                                : '')}
                          </td>

                          {/* الحفظ: من / إلى */}
                          <td
                            className={`${colWidths.memFrom} border border-slate-900 py-1 px-1 font-mono text-[11px] sm:text-xs`}
                          >
                            {dayRow.memFromCell}
                          </td>
                          <td
                            className={`${colWidths.memTo} border border-slate-900 py-1 px-1 font-mono text-[11px] sm:text-xs`}
                          >
                            {dayRow.memToCell}
                          </td>

                          {/* المراجعة التراكمية: من / إلى */}
                          <td
                            className={`${colWidths.cumFrom} border border-slate-900 py-1 px-1 text-[11px] sm:text-xs`}
                          >
                            {dayRow.cumFromCell}
                          </td>
                          <td
                            className={`${colWidths.cumTo} border border-slate-900 py-1 px-1 text-[11px] sm:text-xs`}
                          >
                            {dayRow.cumToCell}
                          </td>

                          {/* المراجعة القديمة: من / إلى */}
                          <td
                            className={`${colWidths.revFrom} border border-slate-900 py-1 px-1 text-[11px] sm:text-xs`}
                          >
                            {dayRow.revFromCell}
                          </td>
                          <td
                            className={`${colWidths.revTo} border border-slate-900 py-1 px-1 text-[11px] sm:text-xs`}
                          >
                            {dayRow.revToCell}
                          </td>

                          {/* عمود المطلوب إنجازه (من / إلى) بنفس تقسيمة النموذج الرسمي */}
                          {dayIdx === 0 && (
                            <td
                              rowSpan={2}
                              className={`${colWidths.required} bg-[#C4C4C4]/85 border border-slate-900 font-black text-xs py-1 px-1`}
                            >
                              من
                            </td>
                          )}
                          {dayIdx === 2 && (
                            <td
                              className={`${colWidths.required} bg-white border border-slate-900 font-black text-xs text-[#064E3B] py-1 px-1`}
                            >
                              {week.requiredFromText}
                            </td>
                          )}
                          {dayIdx === 3 && (
                            <td
                              className={`${colWidths.required} bg-[#C4C4C4]/85 border border-slate-900 font-black text-xs py-1 px-1`}
                            >
                              الى
                            </td>
                          )}
                          {dayIdx === 4 && (
                            <td
                              className={`${colWidths.required} bg-white border border-slate-900 font-black text-xs text-[#064E3B] py-1 px-1`}
                            >
                              {week.requiredToText}
                            </td>
                          )}
                        </tr>
                      );
                    })}

                    {/* الشريط الختامي المدمج أسفل آخر أسبوع (أوجه الحفظ - أوجه المراجعة - التقييم الأكاديمي) */}
                    {isLastWeek && (
                      <tr className="h-10 sm:h-11 font-black text-xs sm:text-[13px] text-slate-950">
                        <td
                          colSpan={2}
                          className="bg-[#C4C4C4]/85 border border-slate-900 py-2 px-2 text-center"
                        >
                          أوجه الحفظ خلال الشهر :
                        </td>
                        <td
                          colSpan={2}
                          className="bg-white border border-slate-900 py-2 px-2 text-center font-mono text-sm sm:text-base text-[#064E3B]"
                        >
                          {sheet.totalMemorizationPages}
                        </td>
                        <td
                          colSpan={2}
                          className="bg-[#C4C4C4]/85 border border-slate-900 py-2 px-2 text-center"
                        >
                          أوجه المراجعة خلال الشهر :
                        </td>
                        <td
                          colSpan={1}
                          className="bg-white border border-slate-900 py-2 px-2 text-center font-mono text-sm sm:text-base text-[#064E3B]"
                        >
                          {sheet.totalCombinedReviewPages}
                        </td>
                        <td
                          colSpan={1}
                          className="bg-[#C4C4C4]/85 border border-slate-900 py-2 px-2 text-center"
                        >
                          التقييم :
                        </td>
                        <td
                          colSpan={1}
                          className="bg-white border border-slate-900 py-2 px-2 text-center font-mono text-sm sm:text-base text-[#064E3B]"
                        >
                          {sheet.academicScore}%
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              );
            })}
          </div>

          {/* 4. التذييل الرسمي المزخرف والبريد والهاتف */}
          <SheetFooterOrnament />
        </div>
      </div>
    </div>
  );
};

/* ============================================================================
 * مستعرض كشوف الطلاب لدورة مؤرشفة (ArchiveCycleFollowupSheetsBrowser)
 * يتيح البحث عن الطلاب أو فلترتهم بالحلقات والاطلاع على كشوفهم في تلك الدورة
 * ============================================================================ */

export interface ArchiveCycleFollowupSheetsBrowserProps {
  archive: MonthArchive;
  circles: Circle[];
  allowedCircleIds?: Set<string> | null;
  onBack: () => void;
}

export const ArchiveCycleFollowupSheetsBrowser: React.FC<
  ArchiveCycleFollowupSheetsBrowserProps
> = ({ archive, circles, allowedCircleIds = null, onBack }) => {
  const [selectedCircleFilter, setSelectedCircleFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');

  const availableCircles = useMemo(() => {
    const circleIdsInArchive = new Set(
      (archive.studentsSnapshot || [])
        .filter((s) => !s.isDeleted && s.circleId)
        .map((s) => s.circleId as string),
    );
    return circles.filter((c) => {
      if (allowedCircleIds && !allowedCircleIds.has(c.id)) return false;
      return circleIdsInArchive.has(c.id) || circles.length > 0;
    });
  }, [archive.studentsSnapshot, circles, allowedCircleIds]);

  const circleNameMap = useMemo(
    () => new Map(circles.map((c) => [c.id, c.name])),
    [circles],
  );

  const filteredStudents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return (archive.studentsSnapshot || []).filter((s) => {
      if (!s || s.isDeleted) return false;
      if (allowedCircleIds && (!s.circleId || !allowedCircleIds.has(s.circleId))) {
        return false;
      }
      if (selectedCircleFilter !== 'all' && s.circleId !== selectedCircleFilter) {
        return false;
      }
      if (
        q &&
        !(s.fullName || '').toLowerCase().includes(q) &&
        !(s.idNumber || '').toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [archive.studentsSnapshot, allowedCircleIds, selectedCircleFilter, searchQuery]);

  const [activeStudentId, setActiveStudentId] = useState<string>(
    () => filteredStudents[0]?.id || '',
  );

  const currentIndex = useMemo(() => {
    const idx = filteredStudents.findIndex((s) => s.id === activeStudentId);
    return idx >= 0 ? idx : 0;
  }, [filteredStudents, activeStudentId]);

  const activeStudent = filteredStudents[currentIndex] || null;

  const hasPrev = currentIndex > 0;
  const hasNext = currentIndex < filteredStudents.length - 1;

  return (
    <div className="space-y-4 animate-in fade-in duration-200" dir="rtl">
      {/* شريط العنوان والعودة والفلترة بالحلقات والبحث */}
      <div className="bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-5 border border-slate-200/90 shadow-2xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onBack}
              className="flex items-center gap-1.5 px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-black transition-all cursor-pointer shrink-0"
            >
              <ArrowRight size={16} />
              <span>العودة لبطاقة الدورة</span>
            </button>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-base sm:text-lg font-black text-slate-900">
                  كشوف الطلاب • {archive.name}
                </h2>
                <span className="px-2.5 py-0.5 rounded-lg text-[11px] font-black bg-emerald-50 text-[#064E3B] border border-emerald-200">
                  {filteredStudents.length} طالب
                </span>
              </div>
              {archive.startDate && archive.endDate && (
                <p className="text-[11px] font-bold text-slate-400 mt-0.5 flex items-center gap-1">
                  <Calendar size={12} />
                  <span dir="ltr">
                    {archive.startDate} — {archive.endDate}
                  </span>
                </p>
              )}
            </div>
          </div>

          {/* البحث والفلترة حسب الحلقة */}
          <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
            <div className="relative flex-1 sm:w-56">
              <Search
                size={15}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="ابحث باسم الطالب..."
                className="w-full pr-9 pl-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 outline-none focus:border-[#064E3B] focus:bg-white transition-all"
              />
            </div>

            <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2">
              <Filter size={14} className="text-[#064E3B] shrink-0" />
              <select
                value={selectedCircleFilter}
                onChange={(e) => setSelectedCircleFilter(e.target.value)}
                aria-label="تصفية حسب الحلقة"
                className="bg-transparent text-xs font-extrabold text-slate-800 outline-none cursor-pointer max-w-[180px] truncate"
              >
                <option value="all">كل الحلقات ({archive.studentsSnapshot.length})</option>
                {availableCircles.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* شريط التنقل السريع بين كشوف الطلاب (السابق / القائمة / التالي) */}
        {activeStudent && (
          <div className="flex items-center justify-between gap-2 bg-slate-50 border border-slate-200/80 rounded-2xl p-2.5">
            <button
              type="button"
              disabled={!hasPrev}
              onClick={() => hasPrev && setActiveStudentId(filteredStudents[currentIndex - 1].id)}
              className="h-10 px-3 sm:px-4 rounded-xl bg-white hover:bg-emerald-50 border border-slate-200 disabled:opacity-35 disabled:pointer-events-none text-slate-800 hover:text-[#064E3B] font-black text-xs flex items-center gap-1.5 shadow-2xs cursor-pointer shrink-0"
            >
              <ChevronRight size={17} />
              <span>الطالب السابق</span>
            </button>

            <div className="flex-1 min-w-0 flex flex-col items-center justify-center text-center px-2">
              <select
                value={activeStudent.id}
                onChange={(e) => setActiveStudentId(e.target.value)}
                aria-label="اختيار الطالب لعرض كشفه"
                className="bg-transparent text-xs sm:text-sm font-black text-slate-900 outline-none cursor-pointer truncate max-w-[200px] sm:max-w-[340px] text-center"
              >
                {filteredStudents.map((s, idx) => (
                  <option key={s.id} value={s.id}>
                    {idx + 1}. {s.fullName} (
                    {(s.circleId && circleNameMap.get(s.circleId)) || 'بدون حلقة'})
                  </option>
                ))}
              </select>
              <span className="text-[11px] font-bold text-slate-500 mt-0.5">
                كشف رقم {currentIndex + 1} من أصل {filteredStudents.length} • حلقة:{' '}
                {(activeStudent.circleId && circleNameMap.get(activeStudent.circleId)) ||
                  'غير محدد'}
              </span>
            </div>

            <button
              type="button"
              disabled={!hasNext}
              onClick={() => hasNext && setActiveStudentId(filteredStudents[currentIndex + 1].id)}
              className="h-10 px-3 sm:px-4 rounded-xl bg-white hover:bg-emerald-50 border border-slate-200 disabled:opacity-35 disabled:pointer-events-none text-slate-800 hover:text-[#064E3B] font-black text-xs flex items-center gap-1.5 shadow-2xs cursor-pointer shrink-0"
            >
              <span>الطالب التالي</span>
              <ChevronLeft size={17} />
            </button>
          </div>
        )}
      </div>

      {/* عرض كشف الطالب المحدد من الأرشيف */}
      {!activeStudent ? (
        <div className="bg-white rounded-3xl p-12 text-center border border-slate-200/80 shadow-2xs space-y-2">
          <Users className="mx-auto text-slate-300" size={40} />
          <p className="text-sm font-black text-slate-700">
            لا يوجد طلاب مطابقون لمعايير البحث أو الحلقة
          </p>
          <p className="text-xs font-bold text-slate-400">
            جرّب اختيار حلقة أخرى أو مسح نص البحث لعرض كشوف الطلاب.
          </p>
        </div>
      ) : (
        <StudentFollowupSheetView
          key={activeStudent.id}
          student={activeStudent}
          circleName={
            (activeStudent.circleId && circleNameMap.get(activeStudent.circleId)) || undefined
          }
          archive={archive}
        />
      )}
    </div>
  );
};
