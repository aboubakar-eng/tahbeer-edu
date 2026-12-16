/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * @module src/features/reports/components/BulkFollowupSheetsPdfModal
 * نافذة اختيار وتحميل كشوف متابعة الطلاب (PDF / HTML منسق متعدد الصفحات)
 * تتيح اختيار الحلقات أو اختيار طلاب معينين مع البحث والفلترة حسب الحلقة،
 * وتستخدم نفس مكون ورقة الكشف الرسمي (StudentFollowupSheetPaper) لوضع كل كشف في صفحة مستقلة.
 */

import React, { useMemo, useState } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  CheckSquare,
  Download,
  FileText,
  Filter,
  Layers,
  Search,
  Square,
  Users,
  X,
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
import { buildStudentFollowupSheetData } from '../metrics/studentFollowupSheetEngine';
import {
  openFollowupSheetsPrintHtmlWindow,
  StudentFollowupSheetPaper,
} from './StudentFollowupSheetView';

export interface BulkFollowupSheetsPdfModalProps {
  isOpen: boolean;
  onClose: () => void;
  students: Student[];
  circles: Circle[];
  attendanceRecords?: AttendanceRecord[];
  activeCycle?: AcademicCycle | null;
  activeCycleWeeks?: CycleWeek[];
  holidays?: HolidayEntry[];
  archive?: MonthArchive | null;
  trackingYear?: number;
  trackingMonth?: number;
  academicMonthStartDate?: string;
  customCircleTracks?: TrackDefinition[];
  defaultSelectedCircleId?: string;
}

export const BulkFollowupSheetsPdfModal: React.FC<
  BulkFollowupSheetsPdfModalProps
> = ({
  isOpen,
  onClose,
  students,
  circles,
  attendanceRecords,
  activeCycle,
  activeCycleWeeks,
  holidays,
  archive,
  trackingYear,
  trackingMonth,
  academicMonthStartDate,
  customCircleTracks,
  defaultSelectedCircleId = 'all',
}) => {
  const [selectionMode, setSelectionMode] = useState<'circles' | 'students'>(
    'circles',
  );
  const [selectedCircleIds, setSelectedCircleIds] = useState<Set<string>>(() => {
    if (defaultSelectedCircleId && defaultSelectedCircleId !== 'all') {
      return new Set([defaultSelectedCircleId]);
    }
    return new Set(circles.map((c) => c.id));
  });

  const [studentCircleFilter, setStudentCircleFilter] = useState<string>(
    defaultSelectedCircleId || 'all',
  );
  const [studentSearchQuery, setStudentSearchQuery] = useState<string>('');

  const validStudents = useMemo(
    () => (students || []).filter((s) => s && !s.isDeleted),
    [students],
  );

  const [selectedStudentIds, setSelectedStudentIds] = useState<Set<string>>(
    () => new Set(validStudents.map((s) => s.id)),
  );

  const circleMap = useMemo(
    () => new Map(circles.map((c) => [c.id, c])),
    [circles],
  );

  const studentsCountByCircle = useMemo(() => {
    const map = new Map<string, number>();
    for (const s of validStudents) {
      if (!s.circleId) continue;
      map.set(s.circleId, (map.get(s.circleId) || 0) + 1);
    }
    return map;
  }, [validStudents]);

  const filteredStudentsList = useMemo(() => {
    const q = studentSearchQuery.trim().toLowerCase();
    return validStudents.filter((s) => {
      if (studentCircleFilter !== 'all' && s.circleId !== studentCircleFilter) {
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
  }, [validStudents, studentCircleFilter, studentSearchQuery]);

  const targetStudentsToExport = useMemo(() => {
    if (selectionMode === 'circles') {
      return validStudents.filter(
        (s) => s.circleId && selectedCircleIds.has(s.circleId),
      );
    }
    return validStudents.filter((s) => selectedStudentIds.has(s.id));
  }, [selectionMode, validStudents, selectedCircleIds, selectedStudentIds]);

  if (!isOpen) return null;

  const toggleCircleSelection = (circleId: string) => {
    setSelectedCircleIds((prev) => {
      const next = new Set(prev);
      if (next.has(circleId)) {
        next.delete(circleId);
      } else {
        next.add(circleId);
      }
      return next;
    });
  };

  const selectAllCircles = () => {
    setSelectedCircleIds(new Set(circles.map((c) => c.id)));
  };

  const clearAllCircles = () => {
    setSelectedCircleIds(new Set());
  };

  const toggleStudentSelection = (studentId: string) => {
    setSelectedStudentIds((prev) => {
      const next = new Set(prev);
      if (next.has(studentId)) {
        next.delete(studentId);
      } else {
        next.add(studentId);
      }
      return next;
    });
  };

  const areAllFilteredStudentsSelected =
    filteredStudentsList.length > 0 &&
    filteredStudentsList.every((s) => selectedStudentIds.has(s.id));

  const toggleAllFilteredStudents = () => {
    setSelectedStudentIds((prev) => {
      const next = new Set(prev);
      if (areAllFilteredStudentsSelected) {
        for (const s of filteredStudentsList) {
          next.delete(s.id);
        }
      } else {
        for (const s of filteredStudentsList) {
          next.add(s.id);
        }
      }
      return next;
    });
  };

  const handleGenerateAndOpenHtmlPdf = () => {
    if (targetStudentsToExport.length === 0) return;

    const sheetsHtmlPages: string[] = [];
    let periodLabel = activeCycle?.name || archive?.name || 'الدورة الحالية';
    const penaltiesSettings = loadUnifiedPenaltiesSettings();

    for (const student of targetStudentsToExport) {
      const circle = student.circleId ? circleMap.get(student.circleId) : undefined;
      const circleSettings = circle?.trackingSettings as
        | (CircleTrackingSettings & { enableWeeklyConsolidation?: boolean })
        | undefined;

      const sheetData = buildStudentFollowupSheetData({
        student,
        circleName: circle?.name,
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
      });

      if (sheetData.periodTitle) {
        periodLabel = sheetData.periodTitle;
      }

      const singleSheetHtml = renderToStaticMarkup(
        <StudentFollowupSheetPaper sheet={sheetData} />,
      );
      sheetsHtmlPages.push(singleSheetHtml);
    }

    const safePeriod = (periodLabel || 'دورة').replace(/\s+/g, '_');
    const docTitle = `كشوف_متابعة_الطلاب_${safePeriod}_${sheetsHtmlPages.length}_طالب`;

    openFollowupSheetsPrintHtmlWindow(
      sheetsHtmlPages,
      docTitle,
      `تم تجهيز ${sheetsHtmlPages.length} كشف متابعة طالب (كل كشف في صفحة مستقلة جاهز للطباعة أو الحفظ كـ PDF)`,
    );
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-3 sm:p-4 animate-in fade-in duration-150"
      dir="rtl"
    >
      <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden">
        {/* رأس النافذة */}
        <div className="p-4 sm:p-5 border-b border-slate-200 flex items-center justify-between gap-3 bg-slate-50/70">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-emerald-50 border border-emerald-200 text-[#064E3B] flex items-center justify-center shrink-0">
              <FileText size={20} />
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-black text-slate-900">
                تحميل كشوف متابعة الطلاب (PDF)
              </h3>
              <p className="text-xs font-bold text-slate-500 mt-0.5">
                اختر الحلقات أو حدد طلاباً معينين لفتح صفحة الكشوف المنسقة (كل كشف في صفحة مستقلة)
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-xl bg-white hover:bg-slate-100 border border-slate-200 text-slate-500 hover:text-slate-800 flex items-center justify-center transition-colors cursor-pointer shrink-0"
            aria-label="إغلاق"
          >
            <X size={18} />
          </button>
        </div>

        {/* تبويبات طريقة الاختيار: حسب الحلقات / اختيار طلاب معينين */}
        <div className="px-4 sm:px-5 pt-4 pb-2 border-b border-slate-100 bg-white">
          <div className="grid grid-cols-2 gap-2 p-1 bg-slate-100 rounded-2xl">
            <button
              type="button"
              onClick={() => setSelectionMode('circles')}
              className={`py-2.5 px-3 rounded-xl text-xs sm:text-sm font-black flex items-center justify-center gap-2 transition-all cursor-pointer ${
                selectionMode === 'circles'
                  ? 'bg-[#064E3B] text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Layers size={16} />
              <span>اختيار حسب الحلقات</span>
            </button>
            <button
              type="button"
              onClick={() => setSelectionMode('students')}
              className={`py-2.5 px-3 rounded-xl text-xs sm:text-sm font-black flex items-center justify-center gap-2 transition-all cursor-pointer ${
                selectionMode === 'students'
                  ? 'bg-[#064E3B] text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Users size={16} />
              <span>اختيار طلاب معينين</span>
            </button>
          </div>
        </div>

        {/* محتوى الاختيار */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
          {selectionMode === 'circles' ? (
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-black text-slate-700">
                  حدد الحلقات المراد تحميل كشوف طلابها ({selectedCircleIds.size} من{' '}
                  {circles.length})
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={selectAllCircles}
                    className="text-xs font-black text-[#064E3B] hover:underline cursor-pointer"
                  >
                    تحديد كل الحلقات
                  </button>
                  <span className="text-slate-300">|</span>
                  <button
                    type="button"
                    onClick={clearAllCircles}
                    className="text-xs font-bold text-slate-500 hover:text-slate-800 cursor-pointer"
                  >
                    إلغاء الكل
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {circles.map((circle) => {
                  const isChecked = selectedCircleIds.has(circle.id);
                  const count = studentsCountByCircle.get(circle.id) || 0;
                  return (
                    <button
                      key={circle.id}
                      type="button"
                      onClick={() => toggleCircleSelection(circle.id)}
                      className={`p-3 rounded-2xl border text-right flex items-center justify-between gap-3 transition-all cursor-pointer ${
                        isChecked
                          ? 'bg-emerald-50/70 border-[#064E3B] text-slate-900 shadow-2xs'
                          : 'bg-slate-50/70 border-slate-200 text-slate-700 hover:bg-slate-100/80'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        {isChecked ? (
                          <CheckSquare
                            size={18}
                            className="text-[#064E3B] shrink-0"
                          />
                        ) : (
                          <Square size={18} className="text-slate-400 shrink-0" />
                        )}
                        <span className="text-xs sm:text-sm font-black truncate">
                          {circle.name}
                        </span>
                      </div>
                      <span className="px-2 py-0.5 rounded-lg text-[11px] font-black bg-white border border-slate-200 text-slate-700 shrink-0">
                        {count} طالب
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              {/* شريط البحث والفلترة حسب الحلقة */}
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative flex-1 min-w-[180px]">
                  <Search
                    size={15}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
                  />
                  <input
                    type="text"
                    value={studentSearchQuery}
                    onChange={(e) => setStudentSearchQuery(e.target.value)}
                    placeholder="ابحث باسم الطالب..."
                    className="w-full pr-9 pl-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 outline-none focus:border-[#064E3B] focus:bg-white transition-all"
                  />
                </div>

                <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2">
                  <Filter size={14} className="text-[#064E3B] shrink-0" />
                  <select
                    value={studentCircleFilter}
                    onChange={(e) => setStudentCircleFilter(e.target.value)}
                    aria-label="فلترة الطلاب حسب الحلقة"
                    className="bg-transparent text-xs font-extrabold text-slate-800 outline-none cursor-pointer max-w-[170px] truncate"
                  >
                    <option value="all">كل الحلقات ({validStudents.length})</option>
                    {circles.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} ({studentsCountByCircle.get(c.id) || 0})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 pt-1">
                <span className="text-xs font-black text-slate-700">
                  قائمة الطلاب ({filteredStudentsList.length} طالب معروض • تم تحديد{' '}
                  {selectedStudentIds.size})
                </span>
                <button
                  type="button"
                  onClick={toggleAllFilteredStudents}
                  className="text-xs font-black text-[#064E3B] hover:underline cursor-pointer"
                >
                  {areAllFilteredStudentsSelected
                    ? 'إلغاء تحديد المعروضين'
                    : 'تحديد كل المعروضين'}
                </button>
              </div>

              {filteredStudentsList.length === 0 ? (
                <div className="py-10 text-center bg-slate-50 rounded-2xl border border-slate-200/80">
                  <p className="text-xs font-black text-slate-600">
                    لا يوجد طلاب مطابقون للبحث أو الحلقة المحددة
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-[340px] overflow-y-auto pr-0.5">
                  {filteredStudentsList.map((student) => {
                    const isChecked = selectedStudentIds.has(student.id);
                    const cName =
                      (student.circleId &&
                        circleMap.get(student.circleId)?.name) ||
                      'بدون حلقة';
                    return (
                      <button
                        key={student.id}
                        type="button"
                        onClick={() => toggleStudentSelection(student.id)}
                        className={`p-2.5 rounded-xl border text-right flex items-center justify-between gap-2 transition-all cursor-pointer ${
                          isChecked
                            ? 'bg-emerald-50/70 border-[#064E3B] text-slate-900'
                            : 'bg-slate-50/60 border-slate-200 text-slate-700 hover:bg-slate-100/70'
                        }`}
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          {isChecked ? (
                            <CheckSquare
                              size={17}
                              className="text-[#064E3B] shrink-0"
                            />
                          ) : (
                            <Square
                              size={17}
                              className="text-slate-400 shrink-0"
                            />
                          )}
                          <span className="text-xs font-black truncate">
                            {student.fullName}
                          </span>
                        </div>
                        <span className="text-[10px] font-bold text-slate-500 bg-white px-2 py-0.5 rounded-md border border-slate-200/80 shrink-0 max-w-[110px] truncate">
                          {cName}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>

        {/* تذييل النافذة وزر التحميل */}
        <div className="p-4 sm:p-5 border-t border-slate-200 bg-slate-50/80 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="px-3 py-1 rounded-xl bg-emerald-50 border border-emerald-200 text-[#064E3B] text-xs font-black">
              سيتم تجهيز {targetStudentsToExport.length} كشف طالب
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 text-xs font-black transition-colors cursor-pointer"
            >
              إلغاء
            </button>
            <button
              type="button"
              disabled={targetStudentsToExport.length === 0}
              onClick={handleGenerateAndOpenHtmlPdf}
              className="px-5 py-2.5 rounded-xl bg-[#064E3B] hover:bg-emerald-900 disabled:opacity-40 disabled:pointer-events-none text-white text-xs sm:text-sm font-black flex items-center gap-2 shadow-sm transition-all cursor-pointer"
            >
              <Download size={16} />
              <span>
                تحميل وفتح صفحة الكشوف ({targetStudentsToExport.length})
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
