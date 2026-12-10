import React from 'react';
import {
  Award,
  Check,
  Edit3,
  Eye,
  Layers,
  Minus,
  Plus,
  SlidersHorizontal,
  Sparkles,
  X,
} from 'lucide-react';
import { CurriculumSegment, StudentSmartPlan } from '../../../types';
import { QURAN_SURAHS } from '../../../data/quranMetadata';

export interface CumulativeTrackCardProps {
  studentPlan: StudentSmartPlan;
  cumApproved: boolean;
  setCumApproved: (value: boolean) => void;
  cumEditMode: boolean;
  setCumEditMode: (value: boolean) => void;
  cumMistakes: number;
  setCumMistakes: (value: number) => void;
  currentCumulativeSegment: CurriculumSegment;
  currentCumulativeBlockName: string;
  manualCumStartSurah: number;
  setManualCumStartSurah: (value: number) => void;
  manualCumStartAyah: number;
  setManualCumStartAyah: (value: number) => void;
  manualCumEndSurah: number;
  setManualCumEndSurah: (value: number) => void;
  manualCumEndAyah: number;
  setManualCumEndAyah: (value: number) => void;
  onOpenMushaf: () => void;
  onStartNextHizb: () => void;
  onSaveEdit: () => void;
  onCancelEdit: () => void;
  onRestoreAuto: () => void;
}

export function CumulativeTrackCard({
  studentPlan,
  cumApproved,
  setCumApproved,
  cumEditMode,
  setCumEditMode,
  cumMistakes,
  setCumMistakes,
  currentCumulativeSegment,
  currentCumulativeBlockName,
  manualCumStartSurah,
  setManualCumStartSurah,
  manualCumStartAyah,
  setManualCumStartAyah,
  manualCumEndSurah,
  setManualCumEndSurah,
  manualCumEndAyah,
  setManualCumEndAyah,
  onOpenMushaf,
  onStartNextHizb,
  onSaveEdit,
  onCancelEdit,
  onRestoreAuto,
}: CumulativeTrackCardProps) {
  return (
    <div
      className={`rounded-2xl overflow-hidden transition-all duration-300 ${
        !cumApproved
          ? 'bg-gradient-to-b from-rose-50/60 via-rose-50/20 to-white border-2 border-rose-300 shadow-sm shadow-rose-100 ring-2 ring-rose-100/50'
          : 'bg-white border border-slate-200/90 shadow-xs'
      }`}
    >
      {/* Header & Recitation Toggle */}
      <div
        className={`px-4 py-3 border-b flex flex-wrap items-center justify-between gap-2.5 transition-colors ${
          !cumApproved ? 'bg-rose-50/70 border-rose-200/80' : 'bg-slate-50/70 border-slate-100'
        }`}
      >
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-amber-500 text-white flex items-center justify-center font-black shrink-0">
            <Layers size={14} />
          </div>
          <h3 className="text-sm font-black text-slate-900 flex items-center gap-1.5 flex-wrap">
            <span>٢. التراكمي والتثبيت</span>
            <button
              type="button"
              onClick={() => setCumEditMode(!cumEditMode)}
              className={`p-1 rounded-md transition-colors cursor-pointer ${
                cumEditMode
                  ? 'bg-amber-100 text-amber-800'
                  : 'text-slate-400 hover:text-amber-700 hover:bg-slate-100'
              }`}
              title={cumEditMode ? 'إغلاق التعديل' : 'تعديل مقطع التراكمي يدوياً'}
            >
              <Edit3 size={13} />
            </button>
            <button
              type="button"
              onClick={onOpenMushaf}
              className="p-1 rounded-md text-slate-400 hover:text-amber-700 hover:bg-amber-50 transition-colors cursor-pointer"
              title="عرض المقطع في مصحف مجمع الملك فهد"
            >
              <Eye size={14} />
            </button>
            <span className="text-[10px] bg-amber-50 text-amber-900 border border-amber-200 px-1.5 py-0.5 rounded-md font-bold">
              {currentCumulativeBlockName}
            </span>
          </h3>
        </div>

        {/* Segmented Control */}
        <div className="flex items-center gap-2">
          <span className="text-xs font-bold text-slate-500 hidden sm:inline">حالة التسميع:</span>
          <div className="inline-flex p-0.5 bg-slate-200/80 rounded-xl">
            <button
              type="button"
              onClick={() => setCumApproved(true)}
              className={`px-2.5 sm:px-3 py-1 text-xs font-medium sm:font-bold rounded-lg transition-all cursor-pointer flex items-center gap-1 ${
                cumApproved
                  ? 'bg-amber-600 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Check size={13} />
              <span>سَمّع</span>
            </button>
            <button
              type="button"
              onClick={() => setCumApproved(false)}
              className={`px-2.5 sm:px-3 py-1 text-xs font-medium sm:font-bold rounded-lg transition-all cursor-pointer flex items-center gap-1 ${
                !cumApproved
                  ? 'bg-rose-600 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <X size={13} />
              <span>لم يُسمّع</span>
            </button>
          </div>
        </div>
      </div>

      {/* Subtle note if not recited */}
      {!cumApproved && (
        <div className="px-4 py-2 bg-rose-50/80 border-b border-rose-200/80 text-xs text-rose-700 font-bold flex items-center gap-1.5">
          <span>⚠️</span>
          <span>لم يُسمّع الطالب التراكمي اليوم: سيبقى مقطع التراكمي للجلسة القادمة دون ترحيل.</span>
        </div>
      )}

      <div className="p-4 space-y-3.5">
        {studentPlan.cumulativeFinished && !cumEditMode ? (
          <div className="bg-gradient-to-r from-amber-50 to-orange-50 rounded-2xl p-4 border border-amber-300 text-center space-y-2">
            <div className="w-10 h-10 rounded-xl bg-amber-500 text-white flex items-center justify-center mx-auto shadow-xs">
              <Award size={20} />
            </div>
            <h4 className="text-xs sm:text-sm font-black text-amber-950">
              🏆 سُدّت الفجوة بنجاح وترحلت للمراجعة!
            </h4>
            <div className="flex items-center justify-center gap-2 pt-1 flex-wrap">
              <button
                type="button"
                onClick={onStartNextHizb}
                className="px-3 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-black flex items-center gap-1 shadow-xs cursor-pointer transition-all active:scale-95"
              >
                <Sparkles size={13} />
                <span>بدء الحزب التالي</span>
              </button>

              <button
                type="button"
                onClick={() => setCumEditMode(true)}
                className="px-3 py-1.5 rounded-xl bg-white border border-amber-300 text-amber-900 hover:bg-amber-50 text-xs font-black flex items-center gap-1 cursor-pointer transition-all"
              >
                <Edit3 size={13} />
                <span>تعديل المقدار</span>
              </button>
            </div>
          </div>
        ) : !cumEditMode ? (
          <>
            {/* 1. المقطع المستهدف */}
            <div>
              <div className="text-[11px] text-slate-400 font-bold mb-0.5">المستهدف:</div>
              <div className="text-base sm:text-lg font-black text-slate-900 leading-tight">
                {currentCumulativeSegment.displayText}
              </div>
              <div className="flex items-center gap-2 mt-1.5 text-xs text-slate-600 font-bold flex-wrap">
                <span className="inline-flex items-center gap-1.5 text-amber-900 font-black">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0" />
                  <span>
                    {currentCumulativeSegment.pagesCount} وجه ({currentCumulativeSegment.linesCount} سطر)
                  </span>
                </span>
                {studentPlan.customCumulativeSegment && (
                  <span className="text-slate-400 font-normal">· معدل يدوياً</span>
                )}
              </div>
            </div>

            <div className="border-t border-slate-100" />

            {/* 2. عداد أخطاء التراكمي */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-black text-slate-700">الأخطاء:</span>
                  {studentPlan.customCumulativeSegment && (
                    <button
                      type="button"
                      onClick={onRestoreAuto}
                      className="text-[10px] text-slate-400 hover:text-amber-900 underline cursor-pointer"
                      title="استعادة حساب التراكمي التلقائي"
                    >
                      استعادة التلقائي
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200/90 rounded-xl px-1.5 py-1">
                  <button
                    type="button"
                    onClick={() => setCumMistakes(cumMistakes + 1)}
                    className="w-8 h-8 flex items-center justify-center rounded-lg bg-white border border-slate-200/80 text-slate-700 hover:bg-slate-100 active:scale-95 transition-all cursor-pointer font-bold"
                    title="زيادة خطأ"
                  >
                    <Plus size={14} />
                  </button>
                  <span
                    className={`w-16 text-center font-mono font-black text-xs ${
                      cumMistakes > 0 ? 'text-rose-600' : 'text-slate-800'
                    }`}
                  >
                    {cumMistakes}
                  </span>
                  <button
                    type="button"
                    onClick={() => setCumMistakes(Math.max(0, cumMistakes - 1))}
                    className="w-8 h-8 flex items-center justify-center rounded-lg bg-white border border-slate-200/80 text-slate-700 hover:bg-slate-100 active:scale-95 transition-all cursor-pointer font-bold"
                    title="نقصان خطأ"
                  >
                    <Minus size={14} />
                  </button>
                </div>
              </div>
            </div>
          </>
        ) : (
          /* Manual Cumulative Edit */
          <div className="bg-amber-50/50 rounded-2xl p-3.5 sm:p-4 border border-amber-200 space-y-3">
            <div className="text-xs font-black text-amber-900 flex items-center gap-1.5">
              <SlidersHorizontal size={14} />
              <span>تعديل مقطع التراكمي والتثبيت:</span>
            </div>

            <div className="space-y-2.5">
              {/* Row 1: من سورة + الآية */}
              <div className="flex items-center gap-2">
                <div className="flex-1 min-w-0">
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">من سورة</label>
                  <select
                    value={manualCumStartSurah}
                    onChange={(e) => setManualCumStartSurah(parseInt(e.target.value))}
                    className="w-full bg-white border border-slate-300 rounded-xl px-2.5 py-2 text-xs font-bold text-slate-800 outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 shadow-xs"
                  >
                    {QURAN_SURAHS.map((s) => (
                      <option key={s.number} value={s.number}>
                        {s.number}. {s.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="w-24 sm:w-28 shrink-0">
                  <label className="block text-[11px] font-bold text-slate-600 mb-1 text-center">الآية</label>
                  <input
                    type="number"
                    min="1"
                    value={manualCumStartAyah}
                    onChange={(e) => setManualCumStartAyah(Math.max(1, parseInt(e.target.value) || 1))}
                    className="w-full bg-white border border-slate-300 rounded-xl py-2 px-1 text-xs font-bold text-center text-slate-800 outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 shadow-xs"
                  />
                </div>
              </div>

              {/* Row 2: إلى سورة + الآية */}
              <div className="flex items-center gap-2">
                <div className="flex-1 min-w-0">
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">إلى سورة</label>
                  <select
                    value={manualCumEndSurah}
                    onChange={(e) => setManualCumEndSurah(parseInt(e.target.value))}
                    className="w-full bg-white border border-slate-300 rounded-xl px-2.5 py-2 text-xs font-bold text-slate-800 outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 shadow-xs"
                  >
                    {QURAN_SURAHS.map((s) => (
                      <option key={s.number} value={s.number}>
                        {s.number}. {s.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="w-24 sm:w-28 shrink-0">
                  <label className="block text-[11px] font-bold text-slate-600 mb-1 text-center">الآية</label>
                  <input
                    type="number"
                    min="1"
                    value={manualCumEndAyah}
                    onChange={(e) => setManualCumEndAyah(Math.max(1, parseInt(e.target.value) || 1))}
                    className="w-full bg-white border border-slate-300 rounded-xl py-2 px-1 text-xs font-bold text-center text-slate-800 outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 shadow-xs"
                  />
                </div>
              </div>
            </div>

            {/* Calculated Metric Banner */}
            <div className="bg-white/80 rounded-xl p-2 border border-amber-200/80 flex items-center justify-between text-xs">
              <span className="text-slate-600 font-bold">المقدار المحسوب:</span>
              <span className="text-amber-900 font-black">
                {currentCumulativeSegment.linesCount} سطراً ({currentCumulativeSegment.pagesCount} وجهاً)
              </span>
            </div>

            {/* Clean Aligned Action Buttons */}
            <div className="flex items-center justify-between gap-2 pt-1 border-t border-amber-200/80">
              <button
                type="button"
                onClick={onRestoreAuto}
                className="text-xs text-slate-500 hover:text-slate-800 px-1 py-1 font-bold underline cursor-pointer"
                title="استعادة حساب التراكمي التلقائي"
              >
                استعادة التلقائي
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onCancelEdit}
                  className="px-3.5 py-1.5 bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 rounded-xl text-xs font-bold cursor-pointer transition-all active:scale-95"
                >
                  إلغاء
                </button>

                <button
                  type="button"
                  onClick={onSaveEdit}
                  className="px-4 py-1.5 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-black flex items-center gap-1.5 shadow-xs active:scale-95 transition-all cursor-pointer"
                >
                  <Check size={14} />
                  <span>حفظ التعديل</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
