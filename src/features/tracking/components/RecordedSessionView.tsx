import React from 'react';
import { CheckCircle2, Edit3, RotateCcw, Trash2 } from 'lucide-react';
import { DailyProgressRecord } from '../../../types';
import { DisplayDateInfo } from '../types';

export interface RecordedSessionViewProps {
  recordForSelectedDate: DailyProgressRecord;
  isSelectedToday: boolean;
  currentDateInfo: DisplayDateInfo;
  onStartEditing: (record: DailyProgressRecord) => void;
  onDeleteSession: () => void;
  onGoToToday: () => void;
  isReadOnlyArchive?: boolean;
}

export function RecordedSessionView({
  recordForSelectedDate,
  isSelectedToday,
  currentDateInfo,
  onStartEditing,
  onDeleteSession,
  onGoToToday,
  isReadOnlyArchive = false,
}: RecordedSessionViewProps) {
  return (
    <div className="space-y-4">
      {/* Recorded Session Banner */}
      <div className="bg-gradient-to-r from-emerald-600 via-emerald-700 to-teal-800 text-white rounded-2xl p-4 shadow-sm text-right flex flex-wrap items-center justify-between gap-3 border border-emerald-500">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs font-bold text-emerald-100">
            <CheckCircle2 size={16} className="text-emerald-200" />
            <span>
              {isSelectedToday
                ? 'لقد تم رصد الطالب لهذا اليوم بنجاح ✓'
                : `تم رصد الطالب في هذا التاريخ (${currentDateInfo.dayName} ${currentDateInfo.dayNum} ${currentDateInfo.monthShort}) ✓`}
            </span>
          </div>
          <h3 className="text-base sm:text-lg font-black">
            جلسة {currentDateInfo.dayName} {currentDateInfo.dayNum} {currentDateInfo.monthShort}{' '}
            {currentDateInfo.year}م
          </h3>
          <p className="text-[11px] text-emerald-100 font-bold">
            {isReadOnlyArchive
              ? 'عرض تاريخي للقراءة فقط من سجل الأرشيف.'
              : isSelectedToday
                ? 'تم تسجيل رصد اليوم بنجاح. يمكنك مراجعة الإنجاز أدناه أو الضغط على زر التعديل لأي تصحيح في المقدار أو الأخطاء.'
                : 'يمكنك مراجعة إنجاز هذه الجلسة أو الضغط على زر التعديل لتصحيح المقادير والأخطاء.'}
          </p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          {!isReadOnlyArchive && (
            <>
              <button
                type="button"
                onClick={() => onStartEditing(recordForSelectedDate)}
                className="px-3.5 py-2 rounded-xl bg-white text-emerald-800 hover:bg-emerald-50 font-black text-xs sm:text-sm shadow-xs transition-all active:scale-95 cursor-pointer flex items-center gap-1.5"
              >
                <Edit3 size={15} />
                <span>تعديل رصد هذا اليوم ✏️</span>
              </button>
              <button
                type="button"
                onClick={onDeleteSession}
                className="px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-black text-xs sm:text-sm shadow-xs transition-all active:scale-95 cursor-pointer flex items-center gap-1.5"
                title="حذف وإلغاء رصد الجلسة لتصبح غير مرصودة وكأنها لم تُسجل"
              >
                <Trash2 size={15} />
                <span>حذف/إلغاء الرصد 🗑️</span>
              </button>
            </>
          )}
          {!isSelectedToday && (
            <button
              type="button"
              onClick={onGoToToday}
              className="px-3.5 py-2 rounded-xl bg-white/20 hover:bg-white/30 text-white font-black text-xs shadow-xs transition-all active:scale-95 cursor-pointer flex items-center gap-1.5"
            >
              <RotateCcw size={14} />
              <span>العودة لجلسة اليوم ⚡</span>
            </button>
          )}
        </div>
      </div>

      {/* Recorded Session Summary Details Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {/* Memorization */}
        <div className="bg-white rounded-2xl border border-slate-200 p-3.5 shadow-2xs text-right space-y-2">
          <div className="flex items-center justify-between border-b border-slate-100 pb-2">
            <span className="text-xs font-black text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded-md">
              ١. الحفظ الجديد
            </span>
            <span className="text-xs font-black text-slate-900">
              {recordForSelectedDate.memorizationPages} أوجه
            </span>
          </div>
          <div className="text-sm font-black text-slate-800">
            {recordForSelectedDate.memorizationDetails?.displayText || 'لم يُحدد'}
          </div>
          <div className="text-[11px] font-bold text-slate-500">
            {recordForSelectedDate.memorizationPages > 0 ? '✓ تم التسميع بنجاح' : 'لم يُسمّع في هذه الجلسة'}
          </div>
        </div>

        {/* Cumulative */}
        <div className="bg-white rounded-2xl border border-slate-200 p-3.5 shadow-2xs text-right space-y-2">
          <div className="flex items-center justify-between border-b border-slate-100 pb-2">
            <span className="text-xs font-black text-indigo-800 bg-indigo-50 px-2 py-0.5 rounded-md">
              ٢. التراكمي
            </span>
            <span className="text-xs font-black text-slate-900">
              {recordForSelectedDate.cumulativePages} أوجه
            </span>
          </div>
          <div className="text-sm font-black text-slate-800">
            {recordForSelectedDate.cumulativeDetails?.displayText || 'لم يُحدد'}
          </div>
          <div className="text-[11px] font-bold text-slate-500">
            {recordForSelectedDate.cumulativePages > 0 ? '✓ تم التسميع بنجاح' : 'لم يُسمّع'}
          </div>
        </div>

        {/* Review */}
        <div className="bg-white rounded-2xl border border-slate-200 p-3.5 shadow-2xs text-right space-y-2">
          <div className="flex items-center justify-between border-b border-slate-100 pb-2">
            <span className="text-xs font-black text-purple-800 bg-purple-50 px-2 py-0.5 rounded-md">
              ٣. المراجعة
            </span>
            <span className="text-xs font-black text-slate-900">
              {recordForSelectedDate.reviewPages} أوجه
            </span>
          </div>
          <div className="text-sm font-black text-slate-800">
            {recordForSelectedDate.reviewDetails?.displayText || 'لا يوجد مراجعة'}
          </div>
          <div className="text-[11px] font-bold text-slate-500">
            {recordForSelectedDate.reviewPages > 0 ? '✓ تم التسميع بنجاح' : 'لم يُسمّع'}
          </div>
        </div>
      </div>

      {/* Evaluation & Mistakes Box */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs text-right flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="text-xs font-bold text-slate-500">التقييم المسجل:</span>
          <span
            className={`text-xs font-black px-2.5 py-1 rounded-lg ${
              recordForSelectedDate.rating === 'excellent'
                ? 'bg-emerald-100 text-emerald-800'
                : 'bg-slate-100 text-slate-800'
            }`}
          >
            {recordForSelectedDate.rating === 'excellent' ? 'ممتاز' : 'مقبول'}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs font-bold text-slate-500">عدد الأخطاء:</span>
          <span className="text-sm font-black text-rose-600">
            {recordForSelectedDate.mistakesCount} أخطاء
          </span>
        </div>
        {recordForSelectedDate.notes && (
          <div className="w-full text-xs text-slate-600 bg-slate-50 p-2.5 rounded-xl border border-slate-200">
            <strong className="text-slate-800 font-bold">ملاحظات الجلسة: </strong>
            {recordForSelectedDate.notes}
          </div>
        )}
      </div>
    </div>
  );
}
