import React from 'react';
import {
  CheckCircle2,
  ChevronLeft,
  Edit3,
  RefreshCw,
  RotateCcw,
  Save,
} from 'lucide-react';
import { CurriculumSegment, DailyProgressRecord, QuranBlock, Student } from '../../../types';
import { DisplayDateInfo } from '../types';

export interface SmartTrackingFooterProps {
  recordForSelectedDate?: DailyProgressRecord;
  isEditingSession: boolean;
  setIsEditingSession: (value: boolean) => void;
  isSelectedToday: boolean;
  currentDateInfo: DisplayDateInfo;
  currentIndex: number;
  totalStudents: number;
  studentsList: Student[];
  onChangeStudent?: (student: Student) => void;
  isSubmitting: boolean;
  memApproved: boolean;
  cumApproved: boolean;
  reviewApproved: boolean;
  memMistakes: number;
  cumMistakes: number;
  revMistakes: number;
  currentMemorizationSegment: CurriculumSegment;
  currentCumulativeSegment: CurriculumSegment;
  currentReviewBlock?: QuranBlock;
  availableReviewBlocksCount: number;
  onGoToToday: () => void;
  onStartEditing: (record: DailyProgressRecord) => void;
  onSaveEditedSession: () => void;
  onApproveSession: (andNavigateNext: boolean) => void;
  isReadOnlyArchive?: boolean;
}

export function SmartTrackingFooter({
  recordForSelectedDate,
  isEditingSession,
  setIsEditingSession,
  isSelectedToday,
  currentDateInfo,
  currentIndex,
  totalStudents,
  studentsList,
  onChangeStudent,
  isSubmitting,
  memApproved,
  cumApproved,
  reviewApproved,
  memMistakes,
  cumMistakes,
  revMistakes,
  currentMemorizationSegment,
  currentCumulativeSegment,
  currentReviewBlock,
  availableReviewBlocksCount,
  onGoToToday,
  onStartEditing,
  onSaveEditedSession,
  onApproveSession,
  isReadOnlyArchive = false,
}: SmartTrackingFooterProps) {
  const totalPages = (
    (memApproved ? currentMemorizationSegment.pagesCount : 0) +
    (cumApproved ? currentCumulativeSegment.pagesCount : 0) +
    (reviewApproved && currentReviewBlock ? currentReviewBlock.totalPages : 0)
  ).toFixed(2);

  const totalMistakes =
    (memApproved ? memMistakes : 0) +
    (cumApproved ? cumMistakes : 0) +
    (reviewApproved ? revMistakes : 0);

  return (
    <footer className="bg-white/95 backdrop-blur-md border-t border-slate-200 px-2.5 pt-2.5 sm:px-3.5 sm:pt-3.5 pb-[calc(0.625rem+env(safe-area-inset-bottom,0px))] shrink-0 shadow-lg z-30">
      <div className="max-w-4xl mx-auto">
        {isReadOnlyArchive ? (
          <div className="flex flex-wrap sm:flex-nowrap items-center justify-between gap-2 sm:gap-3">
            <div className="text-xs font-black text-rose-700">
              وضع استعراض الأرشيف التاريخي (للقراءة فقط) — الرصد والتعديل معطلان
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {currentIndex < totalStudents - 1 && onChangeStudent && (
                <button
                  type="button"
                  onClick={() => onChangeStudent(studentsList[currentIndex + 1])}
                  className="h-9 px-3 bg-slate-100 hover:bg-slate-200 border border-slate-200 text-slate-700 font-bold text-xs rounded-xl transition-all flex items-center gap-1 cursor-pointer"
                >
                  <span>الطالب التالي</span>
                  <ChevronLeft size={15} />
                </button>
              )}
            </div>
          </div>
        ) : recordForSelectedDate && !isEditingSession ? (
          /* Mode 1: Record exists for selected date (Viewing Session) */
          <div className="flex flex-wrap sm:flex-nowrap items-center justify-between gap-2 sm:gap-3">
            <div className="text-[11px] sm:text-xs text-slate-700 font-medium sm:font-bold flex items-center gap-1.5 min-w-0">
              <CheckCircle2 size={15} className="text-emerald-600 shrink-0" />
              <span className="truncate">
                {isSelectedToday
                  ? 'تم رصد إنجاز اليوم بنجاح ✓'
                  : `مرصود لتاريخ (${currentDateInfo.dayName}) ✓`}
              </span>
            </div>
            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              {currentIndex < totalStudents - 1 && onChangeStudent && (
                <button
                  type="button"
                  onClick={() => onChangeStudent(studentsList[currentIndex + 1])}
                  className="h-9 sm:h-11 px-2.5 sm:px-4 bg-slate-100 hover:bg-slate-200 active:scale-95 border border-slate-200 text-slate-700 font-medium sm:font-bold text-xs sm:text-sm rounded-xl transition-all flex items-center justify-center gap-1 cursor-pointer shrink-0"
                  title="الانتقال للطالب التالي"
                >
                  <span>التالي</span>
                  <ChevronLeft size={15} />
                </button>
              )}
              {!isSelectedToday && (
                <button
                  type="button"
                  onClick={onGoToToday}
                  className="h-9 sm:h-11 px-2.5 sm:px-4 bg-slate-100 hover:bg-slate-200 border border-slate-200 text-slate-700 font-medium sm:font-bold text-xs sm:text-sm rounded-xl transition-all flex items-center gap-1 cursor-pointer shrink-0"
                >
                  <RotateCcw size={13} />
                  <span>اليوم</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => onStartEditing(recordForSelectedDate)}
                className="h-9 sm:h-11 px-3 sm:px-6 bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white font-medium sm:font-black text-xs sm:text-sm rounded-xl shadow-xs transition-all flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
                title="تعديل رصد هذا اليوم"
              >
                <Edit3 size={15} />
                <span className="hidden xs:inline">تعديل رصد هذا اليوم ✏️</span>
                <span className="xs:hidden">تعديل الرصد ✏️</span>
              </button>
            </div>
          </div>
        ) : isEditingSession ? (
          /* Mode 2: In Edit Mode */
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs text-slate-600 font-medium sm:font-bold px-1">
              <span className="text-amber-800 font-semibold sm:font-black">
                تعديل الجلسة • الإجمالي: {totalPages} أوجه
              </span>
              <span>الأخطاء: {totalMistakes}</span>
            </div>
            <div className="flex items-center gap-2 sm:gap-3">
              <button
                type="button"
                disabled={isSubmitting}
                onClick={() => setIsEditingSession(false)}
                className="h-10 sm:h-12 px-3 sm:px-5 bg-slate-100 hover:bg-slate-200 active:scale-95 border border-slate-200 text-slate-700 font-medium sm:font-bold text-xs sm:text-sm rounded-xl transition-all cursor-pointer shrink-0"
              >
                إلغاء التعديل
              </button>
              <button
                type="button"
                disabled={isSubmitting}
                onClick={onSaveEditedSession}
                className="h-10 sm:h-12 flex-1 min-w-0 px-3 sm:px-6 bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white font-medium sm:font-black text-xs sm:text-sm rounded-xl shadow-xs transition-all flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                {isSubmitting ? (
                  <>
                    <RefreshCw size={14} className="animate-spin shrink-0" />
                    <span className="truncate">جاري التحديث...</span>
                  </>
                ) : (
                  <>
                    <Save size={15} className="shrink-0" />
                    <span className="truncate">حفظ وتحديث رصد هذا اليوم ✓</span>
                  </>
                )}
              </button>
            </div>
          </div>
        ) : (
          /* Mode 3: Active Recitation Form Actions (Today or Retroactive) */
          <>
            <div className="flex items-center justify-between text-[11px] text-slate-500 font-medium sm:font-bold mb-2 px-1">
              <span className="flex items-center gap-1.5 flex-wrap">
                <span>إجمالي المنجز:</span>
                <strong className="text-emerald-700 font-semibold sm:font-black text-xs sm:text-sm">
                  {totalPages} أوجه
                </strong>
                {((!memApproved && currentMemorizationSegment.linesCount > 0) ||
                  (!cumApproved && currentCumulativeSegment.linesCount > 0) ||
                  (!reviewApproved && availableReviewBlocksCount > 0)) && (
                  <span className="text-[10px] bg-amber-100 text-amber-900 border border-amber-300 px-1.5 py-0.5 rounded-md font-semibold sm:font-extrabold">
                    تثبيت ما لم يُسمّع
                  </span>
                )}
              </span>
              <span className="flex items-center gap-1">
                <span>الأخطاء:</span>
                <strong
                  className={
                    totalMistakes > 0 ? 'text-rose-600 font-semibold sm:font-black' : 'text-slate-700'
                  }
                >
                  {totalMistakes}
                </strong>
              </span>
            </div>

            <div className="flex items-center gap-1.5 sm:gap-3">
              {currentIndex < totalStudents - 1 && onChangeStudent && (
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={() => onChangeStudent(studentsList[currentIndex + 1])}
                  className="h-10 sm:h-12 px-2.5 sm:px-4 bg-slate-100 hover:bg-slate-200 active:scale-95 border border-slate-200 text-slate-700 font-medium sm:font-bold text-xs sm:text-sm rounded-xl transition-all flex items-center justify-center gap-1 cursor-pointer shrink-0 disabled:opacity-50"
                  title="تخطي هذا الطالب دون رصد والانتقال للتالي"
                >
                  <span>تخطي</span>
                  <ChevronLeft size={15} />
                </button>
              )}

              <button
                type="button"
                data-tour="smart-approve-btn"
                disabled={isSubmitting}
                onClick={() => onApproveSession(false)}
                className="h-10 sm:h-12 flex-1 min-w-0 px-2 sm:px-6 bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white font-medium sm:font-black text-xs sm:text-sm rounded-xl shadow-xs hover:shadow-sm transition-all flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                title="اعتماد وحفظ إنجاز اليوم والبقاء في صفحة هذا الطالب"
              >
                {isSubmitting ? (
                  <>
                    <RefreshCw size={14} className="animate-spin shrink-0" />
                    <span className="truncate">جاري الحفظ...</span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 size={16} className="shrink-0" />
                    <span className="truncate">
                      {isSelectedToday
                        ? recordForSelectedDate
                          ? 'حفظ وتحديث اليوم'
                          : 'اعتماد رصد اليوم'
                        : `اعتماد (${currentDateInfo.dayName})`}
                    </span>
                  </>
                )}
              </button>

              {currentIndex < totalStudents - 1 && onChangeStudent && (
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={() => onApproveSession(true)}
                  className="h-10 sm:h-12 px-2.5 sm:px-4 bg-indigo-50 hover:bg-indigo-100 active:scale-95 border border-indigo-200 text-indigo-700 font-medium sm:font-black text-xs sm:text-sm rounded-xl shadow-2xs transition-all cursor-pointer disabled:opacity-50 shrink-0 flex items-center justify-center gap-1"
                  title="اعتماد التسميع والانتقال للطالب التالي في القائمة"
                >
                  <span className="truncate">رصد والتالي</span>
                  <ChevronLeft size={14} className="shrink-0" />
                </button>
              )}
            </div>
          </>
        )}
      </div>
    </footer>
  );
}
