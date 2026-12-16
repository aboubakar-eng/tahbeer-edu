/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * @module src/features/reports/components/StudentFollowupSheetView
 * واجهة عرض وطباعة "كشف متابعة الطالب" الرسمي المطابق لنموذج مجمع البراء بن مالك القرآني،
 * مع عارض A4 تفاعلي للهواتف (تكبير/تصغير وزر رجوع) ومستعرض كشوف الطلاب للدورات النشطة والمؤرشفة.
 */

import React, { useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  ArrowRight,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Download,
  Eye,
  FileText,
  Filter,
  RotateCcw,
  Search,
  Users,
  ZoomIn,
  ZoomOut,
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
import { loadUnifiedPenaltiesSettings } from '../../../core/engines/scoring';
import {
  buildStudentFollowupSheetData,
  type StudentFollowupSheetData,
} from '../metrics/studentFollowupSheetEngine';
import { BulkFollowupSheetsPdfModal } from './BulkFollowupSheetsPdfModal';

const MOBILE_SHEETS_PAGE_SIZE = 10;
const DESKTOP_MEDIA_QUERY = '(min-width: 768px)';

/**
 * مستشعر حقيقي لحجم الشاشة (يطابق نقطة md = 768px في Tailwind)
 * لمنع بناء وحساب كشوف الجوال المخفية على الكمبيوتر ومنع بناء جداول A4 المخفية على الجوال.
 */
function useIsDesktopViewport(disabled = false): boolean {
  const [isDesktop, setIsDesktop] = useState<boolean>(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return true;
    }
    return window.matchMedia(DESKTOP_MEDIA_QUERY).matches;
  });

  useEffect(() => {
    if (disabled || typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return;
    }
    const mql = window.matchMedia(DESKTOP_MEDIA_QUERY);
    setIsDesktop(mql.matches);
    const handleChange = (e: MediaQueryListEvent) => setIsDesktop(e.matches);
    if (typeof mql.addEventListener === 'function') {
      mql.addEventListener('change', handleChange);
      return () => mql.removeEventListener('change', handleChange);
    }
    mql.addListener(handleChange);
    return () => mql.removeListener(handleChange);
  }, [disabled]);

  return isDesktop;
}

interface MobileSheetsPaginationBarProps {
  currentPage: number;
  totalPages: number;
  totalItems: number;
  pageSize: number;
  onPageChange: (nextPage: number) => void;
  compact?: boolean;
}

const MobileSheetsPaginationBar: React.FC<MobileSheetsPaginationBarProps> = ({
  currentPage,
  totalPages,
  totalItems,
  pageSize,
  onPageChange,
  compact = false,
}) => {
  if (totalPages <= 1) return null;

  const startItem = (currentPage - 1) * pageSize + 1;
  const endItem = Math.min(currentPage * pageSize, totalItems);
  const hasPrev = currentPage > 1;
  const hasNext = currentPage < totalPages;

  return (
    <div
      className={`bg-white rounded-2xl border border-slate-200/90 shadow-2xs flex items-center justify-between gap-2 ${
        compact ? 'px-3 py-2' : 'p-2.5'
      }`}
      dir="rtl"
    >
      <button
        type="button"
        disabled={!hasPrev}
        onClick={() => hasPrev && onPageChange(currentPage - 1)}
        className="h-9 px-3 rounded-xl bg-slate-50 hover:bg-emerald-50 border border-slate-200 disabled:opacity-35 disabled:pointer-events-none text-slate-800 hover:text-[#064E3B] font-black text-xs flex items-center gap-1 cursor-pointer shrink-0 transition-colors"
      >
        <ChevronRight size={15} />
        <span>السابق</span>
      </button>

      <div className="flex flex-col items-center justify-center text-center min-w-0 px-1">
        <div className="flex items-center gap-1.5 text-xs font-black text-slate-900 tabular-nums">
          <span>صفحة</span>
          <span className="px-2 py-0.5 rounded-lg bg-emerald-50 text-[#064E3B] border border-emerald-200 font-mono">
            {currentPage} من {totalPages}
          </span>
        </div>
        {!compact && (
          <span className="text-[10px] font-bold text-slate-500 mt-0.5 tabular-nums">
            عرض {startItem}–{endItem} من {totalItems} طالب
          </span>
        )}
      </div>

      <button
        type="button"
        disabled={!hasNext}
        onClick={() => hasNext && onPageChange(currentPage + 1)}
        className="h-9 px-3 rounded-xl bg-[#064E3B] hover:bg-emerald-900 disabled:bg-slate-100 disabled:text-slate-400 disabled:border-slate-200 disabled:pointer-events-none text-white border border-transparent font-black text-xs flex items-center gap-1 cursor-pointer shrink-0 transition-colors"
      >
        <span>التالي</span>
        <ChevronLeft size={15} />
      </button>
    </div>
  );
};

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
  penaltiesSettings?: ReturnType<typeof loadUnifiedPenaltiesSettings>;
  /** تمرير حالة الشاشة من المستعرض الأب لتفادي تسجيل مستشعر لكل بطاقة */
  isDesktopOverride?: boolean;
  onOpenBulkPdfModal?: () => void;
  /** عند التفعيل (مثل داخل مستعرض كشوف الطلاب) يتم إخفاء شريط الأدوات الفرعي لمنع تكرار زر تحميل PDF */
  hideToolbar?: boolean;
}

const BARAA_SHEET_LOGO_SRC = '/baraa-sheet-logo.jpeg';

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

/**
 * فتح نافذة HTML منسقة بنفس تنسيق الكشف الرسمي تماماً (كشف واحد أو عدة كشوف كل كشف في صفحة مستقلة)
 */
export function openFollowupSheetsPrintHtmlWindow(
  sheetsHtmlPages: string[],
  docTitle: string,
  bannerText = 'كشف متابعة الطالب جاهز للطباعة أو الحفظ كملف PDF:',
) {
  if (typeof window === 'undefined' || sheetsHtmlPages.length === 0) return;

  const appStylesHtml = Array.from(
    document.head.querySelectorAll('link[rel="stylesheet"], style'),
  )
    .map((el) => el.outerHTML)
    .join('\n');

  const pagesMarkup = sheetsHtmlPages
    .map((pageHtml) => `<div class="sheet-page" dir="rtl">${pageHtml}</div>`)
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
          .sheet-page {
            margin: 0 auto 24px auto;
          }
          .sheet-page:last-child {
            margin-bottom: 0;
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
            .sheet-page {
              page-break-after: always;
              break-after: page;
              page-break-inside: avoid;
              break-inside: avoid;
              margin: 0 !important;
            }
            .sheet-page:last-child {
              page-break-after: auto;
              break-after: auto;
            }
            .sheet-page > div {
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
            <span>${bannerText}</span>
          </div>
          <button class="btn-print" onclick="window.print()">
            طباعة / حفظ كملف PDF (Ctrl + P)
          </button>
        </div>
        <div class="sheet-print-wrapper" dir="rtl">
          ${pagesMarkup}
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
}

export interface StudentFollowupSheetPaperProps {
  sheet: StudentFollowupSheetData;
  sheetRef?: React.RefObject<HTMLDivElement | null>;
}

/**
 * ورقة الكشف الرسمية القابلة لإعادة الاستخدام سواء للعرض المباشر أو للتوليد المتعدد (PDF / HTML)
 */
export const StudentFollowupSheetPaper: React.FC<StudentFollowupSheetPaperProps> = React.memo(({
  sheet,
  sheetRef,
}) => {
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
                        className={`${colWidths.memFrom} border border-slate-900 py-1 px-1 text-[11px] sm:text-xs`}
                      >
                        {dayRow.memFromCell}
                      </td>
                      <td
                        className={`${colWidths.memTo} border border-slate-900 py-1 px-1 text-[11px] sm:text-xs`}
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
  );
});

/* ============================================================================
 * عارض الكشف بوضع A4 الكامل للهواتف (MobileFullScreenA4SheetViewer)
 * يتيح رؤية ورقة الكشف كاملة بوضوح في الهاتف مع التكبير والتصغير وزر الرجوع للقائمة
 * ============================================================================ */

interface MobileFullScreenA4SheetViewerProps {
  sheet: StudentFollowupSheetData;
  paperRef?: React.RefObject<HTMLDivElement | null>;
  onClose: () => void;
  onPrintOrSavePdf: () => void;
}

const MobileFullScreenA4SheetViewer: React.FC<MobileFullScreenA4SheetViewerProps> = ({
  sheet,
  paperRef,
  onClose,
  onPrintOrSavePdf,
}) => {
  const PAPER_BASE_WIDTH = 794; // A4 standard pixel width at 96 DPI
  const [fitScale, setFitScale] = useState<number>(0.45);
  const [zoomScale, setZoomScale] = useState<number>(0.45);
  const [isPinching, setIsPinching] = useState<boolean>(false);

  const pinchStartDistanceRef = useRef<number | null>(null);
  const pinchStartZoomRef = useRef<number>(0.45);
  const lastTapTimeRef = useRef<number>(0);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const calcFitScale = () => {
      const vw = Math.max(320, window.innerWidth - 24);
      const calculated = Number(Math.min(1, vw / PAPER_BASE_WIDTH).toFixed(2));
      setFitScale(calculated);
      setZoomScale(calculated);
      pinchStartZoomRef.current = calculated;
    };
    calcFitScale();
    window.addEventListener('resize', calcFitScale);
    return () => window.removeEventListener('resize', calcFitScale);
  }, []);

  const clampScale = (value: number) =>
    Number(Math.min(2.2, Math.max(0.35, value)).toFixed(3));

  const handleZoomIn = () => {
    setZoomScale((prev) => clampScale(prev + 0.15));
  };

  const handleZoomOut = () => {
    setZoomScale((prev) => clampScale(prev - 0.15));
  };

  const handleResetFit = () => {
    setZoomScale(fitScale);
  };

  const getTouchDistance = (touches: React.TouchList) => {
    const dx = touches[0].clientX - touches[1].clientX;
    const dy = touches[0].clientY - touches[1].clientY;
    return Math.hypot(dx, dy);
  };

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (e.touches.length === 2) {
      pinchStartDistanceRef.current = getTouchDistance(e.touches);
      pinchStartZoomRef.current = zoomScale;
      setIsPinching(true);
    } else if (e.touches.length === 1) {
      const now = Date.now();
      if (now - lastTapTimeRef.current < 280) {
        // نقر مزدوج باللمس: تكبير إلى 180% أو إرجاع للحجم الطبيعي
        setZoomScale((prev) =>
          Math.abs(prev - fitScale) < 0.08 ? clampScale(fitScale * 1.8) : fitScale,
        );
        lastTapTimeRef.current = 0;
      } else {
        lastTapTimeRef.current = now;
      }
    }
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    if (e.touches.length === 2 && pinchStartDistanceRef.current) {
      const currentDistance = getTouchDistance(e.touches);
      const ratio = currentDistance / pinchStartDistanceRef.current;
      const nextScale = clampScale(pinchStartZoomRef.current * ratio);
      setZoomScale(nextScale);
    }
  };

  const handleTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    if (e.touches.length < 2) {
      pinchStartDistanceRef.current = null;
      setIsPinching(false);
    }
  };

  const zoomPercent = Math.round((zoomScale / fitScale) * 100);

  return (
    <div
      className="fixed inset-0 z-[100] bg-slate-900/95 flex flex-col animate-in fade-in duration-150"
      dir="rtl"
    >
      {/* الشريط العلوي الثابت: زر الرجوع للقائمة + التحكم بالتكبير والتصغير + حفظ PDF */}
      <div className="bg-[#064E3B] text-white px-3 py-2.5 pt-[calc(0.625rem+env(safe-area-inset-top,0px))] border-b border-emerald-800 flex items-center justify-between gap-2 shrink-0 shadow-md">
        <button
          type="button"
          onClick={onClose}
          className="px-3 py-2 rounded-xl bg-white text-[#064E3B] font-black text-xs flex items-center gap-1.5 shadow-xs active:scale-95 transition-transform cursor-pointer shrink-0"
        >
          <ArrowRight size={16} />
          <span>الرجوع للقائمة</span>
        </button>

        {/* أزرار التكبير والتصغير */}
        <div className="flex items-center gap-1 bg-emerald-950/60 border border-emerald-700/70 rounded-xl px-1.5 py-1">
          <button
            type="button"
            onClick={handleZoomOut}
            aria-label="تصغير"
            className="w-7 h-7 rounded-lg bg-emerald-900/80 hover:bg-emerald-800 text-white flex items-center justify-center cursor-pointer"
          >
            <ZoomOut size={15} />
          </button>
          <button
            type="button"
            onClick={handleResetFit}
            className="px-2 text-[11px] font-mono font-black text-emerald-100 min-w-[46px] text-center cursor-pointer"
            title="ملائمة عرض الشاشة"
          >
            {zoomPercent}%
          </button>
          <button
            type="button"
            onClick={handleZoomIn}
            aria-label="تكبير"
            className="w-7 h-7 rounded-lg bg-emerald-900/80 hover:bg-emerald-800 text-white flex items-center justify-center cursor-pointer"
          >
            <ZoomIn size={15} />
          </button>
          <button
            type="button"
            onClick={handleResetFit}
            aria-label="ملائمة الشاشة"
            className="w-7 h-7 rounded-lg bg-emerald-900/80 hover:bg-emerald-800 text-emerald-200 flex items-center justify-center cursor-pointer"
            title="إعادة ضبط الحجم"
          >
            <RotateCcw size={13} />
          </button>
        </div>

        <button
          type="button"
          onClick={onPrintOrSavePdf}
          className="px-2.5 py-2 rounded-xl bg-[#C5A46D] hover:bg-[#b5935b] text-slate-950 font-black text-xs flex items-center gap-1 shadow-xs cursor-pointer shrink-0"
        >
          <Download size={14} />
          <span>PDF</span>
        </button>
      </div>

      {/* مساحة استعراض ورقة A4 القابلة للتكبير باللمس (إصبعين أو نقر مزدوج) والتمرير */}
      <div
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        onTouchCancel={handleTouchEnd}
        className="flex-1 overflow-auto p-3 flex flex-col items-center select-none"
        style={{
          WebkitOverflowScrolling: 'touch',
          touchAction: isPinching ? 'none' : 'pan-x pan-y',
        }}
      >
        <div
          style={{
            width: `${Math.round(PAPER_BASE_WIDTH * zoomScale)}px`,
            transition: isPinching ? 'none' : 'width 120ms ease-out',
          }}
          className="mx-auto"
        >
          <div
            data-tour="sheets-paper-mobile"
            style={{
              width: `${PAPER_BASE_WIDTH}px`,
              transform: `scale(${zoomScale})`,
              transformOrigin: 'top right',
              transition: isPinching ? 'none' : 'transform 120ms ease-out',
            }}
          >
            <StudentFollowupSheetPaper sheet={sheet} sheetRef={paperRef} />
          </div>
        </div>
      </div>
    </div>
  );
};

export const StudentFollowupSheetView: React.FC<StudentFollowupSheetViewProps> = React.memo(({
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
  penaltiesSettings,
  isDesktopOverride,
  onOpenBulkPdfModal,
  hideToolbar = false,
}) => {
  const sheetRef = useRef<HTMLDivElement>(null);
  const mobilePaperRef = useRef<HTMLDivElement>(null);
  const [isMobileA4PreviewOpen, setIsMobileA4PreviewOpen] = useState(false);

  const detectedIsDesktop = useIsDesktopViewport(isDesktopOverride !== undefined);
  const isDesktop = isDesktopOverride ?? detectedIsDesktop;

  useEffect(() => {
    if (!isMobileA4PreviewOpen) return;
    const handleTourClose = () => setIsMobileA4PreviewOpen(false);
    window.addEventListener('sms-tour-close-a4-preview', handleTourClose);
    return () => {
      window.removeEventListener('sms-tour-close-a4-preview', handleTourClose);
    };
  }, [isMobileA4PreviewOpen]);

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
        penaltiesSettingsOverride: penaltiesSettings,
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
      penaltiesSettings,
    ],
  );

  const handleOpenPrintHtmlPage = useCallback(() => {
    if (typeof window === 'undefined') return;
    const sheetOuterHtml =
      sheetRef.current?.outerHTML ||
      mobilePaperRef.current?.outerHTML ||
      renderToStaticMarkup(<StudentFollowupSheetPaper sheet={sheet} />);
    const safeName = (sheet.studentName || 'طالب').replace(/\s+/g, '_');
    const safePeriod = (sheet.periodTitle || 'دورة').replace(/\s+/g, '_');
    const docTitle = `كشف_متابعة_${safeName}_${safePeriod}`;

    openFollowupSheetsPrintHtmlWindow([sheetOuterHtml], docTitle);
  }, [sheet]);

  return (
    <div className="space-y-4" dir="rtl">
      {/* شريط الأدوات العلوي (يُعرض فقط عندما لا يكون مدمجاً داخل مستعرض كشوف الطلاب العام لمنع تكرار الأزرار) */}
      {!hideToolbar && (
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
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onOpenBulkPdfModal || handleOpenPrintHtmlPage}
              className="px-4 py-2 rounded-xl bg-[#064E3B] hover:bg-emerald-900 text-white text-xs font-black flex items-center gap-1.5 shadow-xs transition-all cursor-pointer"
            >
              <Download size={14} />
              <span>تحميل كـ PDF</span>
            </button>
          </div>
        </div>
      )}

      {/* العرض الشرطي الحقيقي: على الكمبيوتر تُبنى ورقة A4 فقط، وعلى الجوال تُبنى البطاقة الخفيفة فقط ولا تُبنى ورقة A4 إلا عند فتح المعاينة */}
      {isDesktop ? (
        <div
          data-tour="sheets-paper-desktop"
          className="overflow-x-auto pb-2"
        >
          <StudentFollowupSheetPaper sheet={sheet} sheetRef={sheetRef} />
        </div>
      ) : (
        <>
          {/* 1. بطاقة الهاتف المحمول المختصرة */}
          <div className="bg-white rounded-2xl p-4 border border-slate-200/90 shadow-2xs space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <span className="text-[11px] font-bold text-slate-400 block">
                  كشف متابعة الطالب ({sheet.periodTitle})
                </span>
                <h3 className="text-base font-black text-slate-900 truncate mt-0.5">
                  {sheet.studentName}
                </h3>
                {sheet.circleName && (
                  <span className="inline-block mt-1 px-2.5 py-0.5 rounded-lg text-[11px] font-bold bg-slate-100 text-slate-700">
                    حلقة: {sheet.circleName}
                  </span>
                )}
              </div>
              <div className="w-11 h-11 rounded-2xl bg-emerald-50 border border-emerald-200 text-[#064E3B] flex items-center justify-center shrink-0">
                <FileText size={22} />
              </div>
            </div>

            {/* ملخص سريع لأرقام الكشف في الهاتف */}
            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-2.5">
                <span className="text-[10px] font-bold text-slate-500 block">أوجه الحفظ</span>
                <span className="text-sm font-black font-mono text-[#064E3B] mt-0.5 block">
                  {sheet.totalMemorizationPages}
                </span>
              </div>
              <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-2.5">
                <span className="text-[10px] font-bold text-slate-500 block">أوجه المراجعة</span>
                <span className="text-sm font-black font-mono text-[#064E3B] mt-0.5 block">
                  {sheet.totalCombinedReviewPages}
                </span>
              </div>
              <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-2.5">
                <span className="text-[10px] font-bold text-slate-500 block">التقييم</span>
                <span className="text-sm font-black font-mono text-[#064E3B] mt-0.5 block">
                  {sheet.academicScore}%
                </span>
              </div>
            </div>

            {/* الزر الرئيسي للهاتف: اضغط لرؤية الكشف كـ A4 */}
            <button
              type="button"
              data-tour="sheets-open-first-btn"
              onClick={() => setIsMobileA4PreviewOpen(true)}
              className="w-full py-3.5 px-4 rounded-2xl bg-[#064E3B] hover:bg-emerald-900 active:scale-[0.99] text-white font-black text-sm flex items-center justify-center gap-2 shadow-sm transition-all cursor-pointer"
            >
              <Eye size={18} />
              <span>اضغط لرؤية الكشف (عرض A4 واضح)</span>
            </button>
          </div>

          {/* 2. عارض A4 الكامل للهاتف (لا يُبنى في الـ DOM إلا لحظة الضغط) */}
          {isMobileA4PreviewOpen && (
            <MobileFullScreenA4SheetViewer
              sheet={sheet}
              paperRef={mobilePaperRef}
              onClose={() => setIsMobileA4PreviewOpen(false)}
              onPrintOrSavePdf={handleOpenPrintHtmlPage}
            />
          )}
        </>
      )}
    </div>
  );
});

/* ============================================================================
 * مستعرض كشوف الطلاب للدورة الحالية (StudentFollowupSheetsBrowserView)
 * يُعرض من القائمة الجانبية والشريط السفلي للهواتف تحت اسم "كشوف الطلاب"
 * يعرض كشفاً واحداً في كل مرة مع البحث، التنقل بالأسهم، الفلترة بالحلقات، ونافذة تحميل PDF
 * ============================================================================ */

export interface StudentFollowupSheetsBrowserViewProps {
  students: Student[];
  circles: Circle[];
  attendanceRecords?: AttendanceRecord[];
  activeCycle?: AcademicCycle | null;
  activeCycleWeeks?: CycleWeek[];
  holidays?: HolidayEntry[];
  trackingYear?: number;
  trackingMonth?: number;
  academicMonthStartDate?: string;
  customCircleTracks?: TrackDefinition[];
}

export const StudentFollowupSheetsBrowserView: React.FC<
  StudentFollowupSheetsBrowserViewProps
> = ({
  students,
  circles,
  attendanceRecords,
  activeCycle,
  activeCycleWeeks,
  holidays,
  trackingYear,
  trackingMonth,
  academicMonthStartDate,
  customCircleTracks,
}) => {
  const [selectedCircleFilter, setSelectedCircleFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const deferredSearchQuery = useDeferredValue(searchQuery);
  const [isBulkPdfModalOpen, setIsBulkPdfModalOpen] = useState<boolean>(false);
  const [mobilePage, setMobilePage] = useState<number>(1);
  const isDesktop = useIsDesktopViewport();
  const penaltiesSettings = useMemo(() => loadUnifiedPenaltiesSettings(), []);
  const handleOpenBulkPdfModal = useCallback(() => setIsBulkPdfModalOpen(true), []);

  const validStudents = useMemo(
    () => (students || []).filter((s) => s && !s.isDeleted),
    [students],
  );

  const circleMap = useMemo(
    () => new Map(circles.map((c) => [c.id, c])),
    [circles],
  );

  const filteredStudents = useMemo(() => {
    const q = deferredSearchQuery.trim().toLowerCase();
    return validStudents.filter((s) => {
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
  }, [validStudents, selectedCircleFilter, deferredSearchQuery]);

  // إعادة ضبط صفحة الجوال للأولى عند تغيير الفلتر أو البحث
  useEffect(() => {
    setMobilePage(1);
  }, [selectedCircleFilter, deferredSearchQuery]);

  const totalMobilePages = Math.max(1, Math.ceil(filteredStudents.length / MOBILE_SHEETS_PAGE_SIZE));
  const safeMobilePage = Math.min(mobilePage, totalMobilePages);

  const paginatedMobileStudents = useMemo(() => {
    if (isDesktop) return [];
    const startIdx = (safeMobilePage - 1) * MOBILE_SHEETS_PAGE_SIZE;
    return filteredStudents.slice(startIdx, startIdx + MOBILE_SHEETS_PAGE_SIZE);
  }, [isDesktop, filteredStudents, safeMobilePage]);

  const handleMobilePageChange = useCallback((nextPage: number) => {
    setMobilePage(nextPage);
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  const [activeStudentId, setActiveStudentId] = useState<string>(
    () => filteredStudents[0]?.id || '',
  );

  const currentIndex = useMemo(() => {
    const idx = filteredStudents.findIndex((s) => s.id === activeStudentId);
    return idx >= 0 ? idx : 0;
  }, [filteredStudents, activeStudentId]);

  const activeStudent = filteredStudents[currentIndex] || null;
  const activeStudentCircle =
    activeStudent?.circleId ? circleMap.get(activeStudent.circleId) : undefined;

  const hasPrev = currentIndex > 0;
  const hasNext = currentIndex < filteredStudents.length - 1;

  return (
    <div className="space-y-3 sm:space-y-4 animate-in fade-in duration-200" dir="rtl">
      {/* شريط التحكم الموحد والمختصر: بدون تكرار أزرار، منسق للهاتف وللشاشات الكبيرة */}
      <div className="bg-white rounded-2xl sm:rounded-3xl p-3.5 sm:p-5 border border-slate-200/90 shadow-2xs space-y-3">
        {/* الصف الأول: العنوان وعداد الطلاب + زر تحميل كـ PDF الوحيد في الأعلى */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl sm:rounded-2xl bg-emerald-50 border border-emerald-200 text-[#064E3B] flex items-center justify-center shrink-0">
              <FileText size={18} />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-sm sm:text-lg font-black text-slate-900 truncate">
                  كشوف الطلاب {activeCycle?.name ? `• ${activeCycle.name}` : ''}
                </h2>
                <span className="px-2 py-0.5 rounded-lg text-[11px] font-black bg-emerald-50 text-[#064E3B] border border-emerald-200 shrink-0">
                  {filteredStudents.length} طالب
                </span>
              </div>
              <p className="hidden sm:block text-[11px] font-bold text-slate-500 mt-0.5">
                استعرض كشف كل طالب أو تنقّل بين الكشوف وحمّل كشوف الحلقات أو الطلاب المحددين كـ PDF
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setIsBulkPdfModalOpen(true)}
            className="px-3.5 sm:px-4 py-2 rounded-xl bg-[#064E3B] hover:bg-emerald-900 text-white text-xs font-black flex items-center gap-1.5 shadow-xs transition-all cursor-pointer shrink-0"
          >
            <Download size={15} />
            <span>تحميل كـ PDF</span>
          </button>
        </div>

        {/* الصف الثاني: البحث + فلتر الحلقات جنباً إلى جنب بشكل متناسق ومختصر */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <div className="relative" data-tour="sheets-search-input">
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
              className="w-full bg-transparent text-xs font-extrabold text-slate-800 outline-none cursor-pointer truncate"
            >
              <option value="all">كل الحلقات ({validStudents.length})</option>
              {circles.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* الصف الثالث: شريط التنقل بالأسهم بين الكشوف (يظهر للشاشات الكبيرة والكمبيوتر فقط) */}
        {activeStudent && (
          <div className="hidden md:flex items-center justify-between gap-2 bg-slate-50 border border-slate-200/80 rounded-2xl p-2">
            <button
              type="button"
              disabled={!hasPrev}
              onClick={() =>
                hasPrev && setActiveStudentId(filteredStudents[currentIndex - 1].id)
              }
              className="h-10 px-4 rounded-xl bg-white hover:bg-emerald-50 border border-slate-200 disabled:opacity-35 disabled:pointer-events-none text-slate-800 hover:text-[#064E3B] font-black text-xs flex items-center gap-1 shadow-2xs cursor-pointer shrink-0"
            >
              <ChevronRight size={16} />
              <span>السابق</span>
            </button>

            <div className="flex-1 min-w-0 flex flex-col items-center justify-center text-center px-1">
              <select
                value={activeStudent.id}
                onChange={(e) => setActiveStudentId(e.target.value)}
                aria-label="اختيار الطالب لعرض كشفه"
                className="w-full max-w-[360px] bg-transparent text-sm font-black text-slate-900 outline-none cursor-pointer truncate text-center"
              >
                {filteredStudents.map((s, idx) => (
                  <option key={s.id} value={s.id}>
                    {idx + 1}. {s.fullName} (
                    {(s.circleId && circleMap.get(s.circleId)?.name) || 'بدون حلقة'})
                  </option>
                ))}
              </select>
              <span className="text-[11px] font-bold text-slate-500 truncate max-w-full">
                كشف {currentIndex + 1} من {filteredStudents.length} •{' '}
                {activeStudentCircle?.name || 'غير محدد'}
              </span>
            </div>

            <button
              type="button"
              disabled={!hasNext}
              onClick={() =>
                hasNext && setActiveStudentId(filteredStudents[currentIndex + 1].id)
              }
              className="h-10 px-4 rounded-xl bg-white hover:bg-emerald-50 border border-slate-200 disabled:opacity-35 disabled:pointer-events-none text-slate-800 hover:text-[#064E3B] font-black text-xs flex items-center gap-1 shadow-2xs cursor-pointer shrink-0"
            >
              <span>التالي</span>
              <ChevronLeft size={16} />
            </button>
          </div>
        )}
      </div>

      {/* عرض الكشوف: في الهاتف تظهر جميع بطاقات الطلاب تحت بعض حسب الفلترة، وفي الشاشات الكبيرة يظهر كشف الطالب المحدد */}
      {!activeStudent ? (
        <div className="bg-white rounded-3xl p-10 text-center border border-slate-200/80 shadow-2xs space-y-2">
          <Users className="mx-auto text-slate-300" size={38} />
          <p className="text-sm font-black text-slate-700">
            لا يوجد طلاب مطابقون لمعايير البحث أو الحلقة
          </p>
          <p className="text-xs font-bold text-slate-400">
            جرّب اختيار حلقة أخرى أو مسح نص البحث لعرض كشوف الطلاب.
          </p>
        </div>
      ) : isDesktop ? (
        /* للشاشات الكبيرة والكمبيوتر: يُحسب ويُبنى كشف الطالب النشط فقط (صفر حسابات مخفية لباقي الطلاب) */
        <div>
          <StudentFollowupSheetView
            student={activeStudent}
            circleName={activeStudentCircle?.name}
            attendanceRecords={attendanceRecords}
            activeCycle={activeCycle}
            activeCycleWeeks={activeCycleWeeks}
            holidays={holidays}
            trackingYear={trackingYear}
            trackingMonth={trackingMonth}
            academicMonthStartDate={academicMonthStartDate}
            circleSettings={
              activeStudentCircle?.trackingSettings as
                | (CircleTrackingSettings & { enableWeeklyConsolidation?: boolean })
                | undefined
            }
            customCircleTracks={customCircleTracks}
            penaltiesSettings={penaltiesSettings}
            isDesktopOverride
            onOpenBulkPdfModal={handleOpenBulkPdfModal}
            hideToolbar
          />
        </div>
      ) : (
        /* للهواتف: عرض دفعات خفيفة (10 طلاب في كل صفحة) مع شريط تنقل يوضح رقم الصفحة */
        <div className="space-y-3">
          <MobileSheetsPaginationBar
            currentPage={safeMobilePage}
            totalPages={totalMobilePages}
            totalItems={filteredStudents.length}
            pageSize={MOBILE_SHEETS_PAGE_SIZE}
            onPageChange={handleMobilePageChange}
            compact
          />

          {paginatedMobileStudents.map((studentItem) => {
            const studentCircle = studentItem.circleId
              ? circleMap.get(studentItem.circleId)
              : undefined;
            return (
              <StudentFollowupSheetView
                key={studentItem.id}
                student={studentItem}
                circleName={studentCircle?.name}
                attendanceRecords={attendanceRecords}
                activeCycle={activeCycle}
                activeCycleWeeks={activeCycleWeeks}
                holidays={holidays}
                trackingYear={trackingYear}
                trackingMonth={trackingMonth}
                academicMonthStartDate={academicMonthStartDate}
                circleSettings={
                  studentCircle?.trackingSettings as
                    | (CircleTrackingSettings & { enableWeeklyConsolidation?: boolean })
                    | undefined
                }
                customCircleTracks={customCircleTracks}
                penaltiesSettings={penaltiesSettings}
                isDesktopOverride={false}
                onOpenBulkPdfModal={handleOpenBulkPdfModal}
                hideToolbar
              />
            );
          })}

          <MobileSheetsPaginationBar
            currentPage={safeMobilePage}
            totalPages={totalMobilePages}
            totalItems={filteredStudents.length}
            pageSize={MOBILE_SHEETS_PAGE_SIZE}
            onPageChange={handleMobilePageChange}
          />
        </div>
      )}

      {/* نافذة اختيار الحلقات أو الطلاب وتحميل كشوف PDF (تُركّب فقط عند فتحها) */}
      {isBulkPdfModalOpen && (
        <BulkFollowupSheetsPdfModal
          isOpen={isBulkPdfModalOpen}
          onClose={() => setIsBulkPdfModalOpen(false)}
          students={validStudents}
          circles={circles}
          attendanceRecords={attendanceRecords}
          activeCycle={activeCycle}
          activeCycleWeeks={activeCycleWeeks}
          holidays={holidays}
          trackingYear={trackingYear}
          trackingMonth={trackingMonth}
          academicMonthStartDate={academicMonthStartDate}
          customCircleTracks={customCircleTracks}
          defaultSelectedCircleId={selectedCircleFilter}
        />
      )}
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
  const deferredSearchQuery = useDeferredValue(searchQuery);
  const [isBulkPdfModalOpen, setIsBulkPdfModalOpen] = useState<boolean>(false);
  const [mobilePage, setMobilePage] = useState<number>(1);
  const isDesktop = useIsDesktopViewport();
  const penaltiesSettings = useMemo(() => loadUnifiedPenaltiesSettings(), []);
  const handleOpenBulkPdfModal = useCallback(() => setIsBulkPdfModalOpen(true), []);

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
    const q = deferredSearchQuery.trim().toLowerCase();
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
  }, [archive.studentsSnapshot, allowedCircleIds, selectedCircleFilter, deferredSearchQuery]);

  useEffect(() => {
    setMobilePage(1);
  }, [selectedCircleFilter, deferredSearchQuery]);

  const totalMobilePages = Math.max(1, Math.ceil(filteredStudents.length / MOBILE_SHEETS_PAGE_SIZE));
  const safeMobilePage = Math.min(mobilePage, totalMobilePages);

  const paginatedMobileStudents = useMemo(() => {
    if (isDesktop) return [];
    const startIdx = (safeMobilePage - 1) * MOBILE_SHEETS_PAGE_SIZE;
    return filteredStudents.slice(startIdx, startIdx + MOBILE_SHEETS_PAGE_SIZE);
  }, [isDesktop, filteredStudents, safeMobilePage]);

  const handleMobilePageChange = useCallback((nextPage: number) => {
    setMobilePage(nextPage);
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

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
    <div className="space-y-3 sm:space-y-4 animate-in fade-in duration-200" dir="rtl">
      {/* شريط العنوان والعودة والفلترة بالحلقات والبحث */}
      <div className="bg-white rounded-2xl sm:rounded-3xl p-3.5 sm:p-5 border border-slate-200/90 shadow-2xs space-y-3">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={onBack}
              className="flex items-center gap-1 px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-black transition-all cursor-pointer shrink-0"
            >
              <ArrowRight size={15} />
              <span>العودة</span>
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-sm sm:text-lg font-black text-slate-900 truncate">
                  كشوف الطلاب • {archive.name}
                </h2>
                <span className="px-2 py-0.5 rounded-lg text-[11px] font-black bg-emerald-50 text-[#064E3B] border border-emerald-200">
                  {filteredStudents.length} طالب
                </span>
              </div>
              {archive.startDate && archive.endDate && (
                <p className="hidden sm:flex text-[11px] font-bold text-slate-400 mt-0.5 items-center gap-1">
                  <Calendar size={12} />
                  <span dir="ltr">
                    {archive.startDate} — {archive.endDate}
                  </span>
                </p>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={() => setIsBulkPdfModalOpen(true)}
            className="px-3.5 sm:px-4 py-2 rounded-xl bg-[#064E3B] hover:bg-emerald-900 text-white text-xs font-black flex items-center gap-1.5 shadow-xs transition-all cursor-pointer shrink-0"
          >
            <Download size={15} />
            <span>تحميل كـ PDF</span>
          </button>
        </div>

        {/* البحث والفلترة حسب الحلقة */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <div className="relative">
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
              className="w-full bg-transparent text-xs font-extrabold text-slate-800 outline-none cursor-pointer truncate"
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

        {/* شريط التنقل السريع بين كشوف الطلاب (للشاشات الكبيرة والكمبيوتر فقط) */}
        {activeStudent && (
          <div className="hidden md:flex items-center justify-between gap-2 bg-slate-50 border border-slate-200/80 rounded-2xl p-2">
            <button
              type="button"
              disabled={!hasPrev}
              onClick={() => hasPrev && setActiveStudentId(filteredStudents[currentIndex - 1].id)}
              className="h-10 px-4 rounded-xl bg-white hover:bg-emerald-50 border border-slate-200 disabled:opacity-35 disabled:pointer-events-none text-slate-800 hover:text-[#064E3B] font-black text-xs flex items-center gap-1 shadow-2xs cursor-pointer shrink-0"
            >
              <ChevronRight size={16} />
              <span>السابق</span>
            </button>

            <div className="flex-1 min-w-0 flex flex-col items-center justify-center text-center px-1">
              <select
                value={activeStudent.id}
                onChange={(e) => setActiveStudentId(e.target.value)}
                aria-label="اختيار الطالب لعرض كشفه"
                className="w-full max-w-[360px] bg-transparent text-sm font-black text-slate-900 outline-none cursor-pointer truncate text-center"
              >
                {filteredStudents.map((s, idx) => (
                  <option key={s.id} value={s.id}>
                    {idx + 1}. {s.fullName} (
                    {(s.circleId && circleNameMap.get(s.circleId)) || 'بدون حلقة'})
                  </option>
                ))}
              </select>
              <span className="text-[11px] font-bold text-slate-500 truncate max-w-full">
                كشف {currentIndex + 1} من {filteredStudents.length} •{' '}
                {(activeStudent.circleId && circleNameMap.get(activeStudent.circleId)) ||
                  'غير محدد'}
              </span>
            </div>

            <button
              type="button"
              disabled={!hasNext}
              onClick={() => hasNext && setActiveStudentId(filteredStudents[currentIndex + 1].id)}
              className="h-10 px-4 rounded-xl bg-white hover:bg-emerald-50 border border-slate-200 disabled:opacity-35 disabled:pointer-events-none text-slate-800 hover:text-[#064E3B] font-black text-xs flex items-center gap-1 shadow-2xs cursor-pointer shrink-0"
            >
              <span>التالي</span>
              <ChevronLeft size={16} />
            </button>
          </div>
        )}
      </div>

      {/* عرض كشوف الأرشيف: في الهاتف جميع الطلاب تحت بعض، وفي الكمبيوتر كشف واحد مع التقليب */}
      {!activeStudent ? (
        <div className="bg-white rounded-3xl p-10 text-center border border-slate-200/80 shadow-2xs space-y-2">
          <Users className="mx-auto text-slate-300" size={38} />
          <p className="text-sm font-black text-slate-700">
            لا يوجد طلاب مطابقون لمعايير البحث أو الحلقة
          </p>
          <p className="text-xs font-bold text-slate-400">
            جرّب اختيار حلقة أخرى أو مسح نص البحث لعرض كشوف الطلاب.
          </p>
        </div>
      ) : isDesktop ? (
        <div>
          <StudentFollowupSheetView
            student={activeStudent}
            circleName={
              (activeStudent.circleId && circleNameMap.get(activeStudent.circleId)) ||
              undefined
            }
            archive={archive}
            penaltiesSettings={penaltiesSettings}
            isDesktopOverride
            onOpenBulkPdfModal={handleOpenBulkPdfModal}
            hideToolbar
          />
        </div>
      ) : (
        <div className="space-y-3">
          <MobileSheetsPaginationBar
            currentPage={safeMobilePage}
            totalPages={totalMobilePages}
            totalItems={filteredStudents.length}
            pageSize={MOBILE_SHEETS_PAGE_SIZE}
            onPageChange={handleMobilePageChange}
            compact
          />

          {paginatedMobileStudents.map((studentItem) => (
            <StudentFollowupSheetView
              key={studentItem.id}
              student={studentItem}
              circleName={
                (studentItem.circleId && circleNameMap.get(studentItem.circleId)) ||
                undefined
              }
              archive={archive}
              penaltiesSettings={penaltiesSettings}
              isDesktopOverride={false}
              onOpenBulkPdfModal={handleOpenBulkPdfModal}
              hideToolbar
            />
          ))}

          <MobileSheetsPaginationBar
            currentPage={safeMobilePage}
            totalPages={totalMobilePages}
            totalItems={filteredStudents.length}
            pageSize={MOBILE_SHEETS_PAGE_SIZE}
            onPageChange={handleMobilePageChange}
          />
        </div>
      )}

      {isBulkPdfModalOpen && (
        <BulkFollowupSheetsPdfModal
          isOpen={isBulkPdfModalOpen}
          onClose={() => setIsBulkPdfModalOpen(false)}
          students={(archive.studentsSnapshot || []).filter(
            (s) =>
              s &&
              !s.isDeleted &&
              (!allowedCircleIds || (s.circleId && allowedCircleIds.has(s.circleId))),
          )}
          circles={availableCircles}
          archive={archive}
          defaultSelectedCircleId={selectedCircleFilter}
        />
      )}
    </div>
  );
};
