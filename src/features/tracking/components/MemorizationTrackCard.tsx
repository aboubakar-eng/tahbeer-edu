import React from 'react';
import {
  Ban,
  BookOpen,
  Check,
  Edit3,
  Eye,
  Minus,
  Plus,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { CurriculumSegment, StudentSmartPlan } from '../../../types';
import { QURAN_SURAHS, getSurahByNumber } from '../../../data/quranMetadata';

export interface MemorizationTrackCardProps {
  studentPlan: StudentSmartPlan;
  isMemEnabled: boolean;
  memApproved: boolean;
  setMemApproved: (value: boolean) => void;
  memEditMode: boolean;
  setMemEditMode: (value: boolean) => void;
  memMistakes: number;
  setMemMistakes: (value: number) => void;
  currentMemorizationSegment: CurriculumSegment;
  plannedEndAyah?: number;
  quickEndAyah?: number | null;
  onStepEndAyah?: (delta: number) => void;
  onResetQuickEndAyah?: () => void;
  manualStartSurah: number;
  setManualStartSurah: (value: number) => void;
  manualStartAyah: number;
  setManualStartAyah: (value: number) => void;
  manualEndSurah: number;
  setManualEndSurah: (value: number) => void;
  manualEndAyah: number;
  setManualEndAyah: (value: number) => void;
  onOpenMushaf: () => void;
  onSaveEdit: () => void;
  onCancelEdit: () => void;
  onRestoreAuto: () => void;
}

export function MemorizationTrackCard({
  studentPlan,
  isMemEnabled,
  memApproved,
  setMemApproved,
  memEditMode,
  setMemEditMode,
  memMistakes,
  setMemMistakes,
  currentMemorizationSegment,
  plannedEndAyah,
  quickEndAyah,
  onStepEndAyah,
  onResetQuickEndAyah,
  manualStartSurah,
  setManualStartSurah,
  manualStartAyah,
  setManualStartAyah,
  manualEndSurah,
  setManualEndSurah,
  manualEndAyah,
  setManualEndAyah,
  onOpenMushaf,
  onSaveEdit,
  onCancelEdit,
  onRestoreAuto,
}: MemorizationTrackCardProps) {
  const isConsolidationZeroTarget = isMemEnabled && currentMemorizationSegment.linesCount === 0 && !memEditMode;
  const endSurahMeta = getSurahByNumber(currentMemorizationSegment.toSurah);
  const maxEndAyah = endSurahMeta?.numberOfAyahs || 1;
  const minEndAyah =
    currentMemorizationSegment.fromSurah === currentMemorizationSegment.toSurah
      ? Math.max(1, Math.min(currentMemorizationSegment.fromAyah, currentMemorizationSegment.toAyah))
      : 1;
  const isQuickAyahModified =
    quickEndAyah !== null &&
    quickEndAyah !== undefined &&
    plannedEndAyah !== undefined &&
    quickEndAyah !== plannedEndAyah;

  return (
    <div
      data-tour="smart-mem-card"
      className={`rounded-2xl overflow-hidden transition-all duration-300 ${
        !isMemEnabled || isConsolidationZeroTarget
          ? 'bg-slate-50/70 border border-slate-200/90 shadow-2xs opacity-95'
          : !memApproved
            ? 'bg-gradient-to-b from-rose-50/60 via-rose-50/20 to-white border-2 border-rose-300 shadow-sm shadow-rose-100 ring-2 ring-rose-100/50'
            : 'bg-white border border-slate-200/90 shadow-xs'
      }`}
    >
      {/* Header & Recitation Toggle */}
      <div
        className={`px-4 py-3 border-b flex flex-wrap items-center justify-between gap-2.5 transition-colors ${
          !isMemEnabled || isConsolidationZeroTarget
            ? 'bg-slate-100/70 border-slate-200'
            : !memApproved
              ? 'bg-rose-50/70 border-rose-200/80'
              : 'bg-slate-50/70 border-slate-100'
        }`}
      >
        <div className="flex items-center gap-2">
          <div
            className={`w-7 h-7 rounded-lg flex items-center justify-center font-black shrink-0 ${
              !isMemEnabled ? 'bg-slate-400 text-white' : 'bg-emerald-600 text-white'
            }`}
          >
            <BookOpen size={14} />
          </div>
          <h3 className="text-sm font-black text-slate-900 flex items-center gap-1.5 flex-wrap">
            <span>١. الحفظ الجديد</span>
            {!isMemEnabled ? (
              <span className="text-[10px] bg-slate-200 text-slate-700 border border-slate-300 px-2 py-0.5 rounded-full font-black flex items-center gap-1">
                <Ban size={10} className="text-rose-500" />
                <span>ليس لديه مقرر (معطّل)</span>
              </span>
            ) : isConsolidationZeroTarget ? (
              <span className="text-[10px] bg-emerald-50 text-emerald-800 border border-emerald-200 px-2 py-0.5 rounded-full font-black">
                المقدار المطلوب: 0 (يوم مراجعة تجميعية)
              </span>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => setMemEditMode(!memEditMode)}
                  className={`p-1 rounded-md transition-colors cursor-pointer ${
                    memEditMode
                      ? 'bg-emerald-100 text-emerald-800'
                      : 'text-slate-400 hover:text-emerald-700 hover:bg-slate-100'
                  }`}
                  title={memEditMode ? 'إغلاق التعديل' : 'تعديل مقطع الحفظ يدوياً'}
                >
                  <Edit3 size={13} />
                </button>
                <button
                  type="button"
                  data-tour="smart-mem-mushaf-eye"
                  onClick={onOpenMushaf}
                  className="p-1 rounded-md text-slate-400 hover:text-emerald-700 hover:bg-emerald-50 transition-colors cursor-pointer"
                  title="عرض المقطع في مصحف مجمع الملك فهد"
                >
                  <Eye size={14} />
                </button>
                {(studentPlan.customMemorizationSegment || isQuickAyahModified) && (
                  <span className="text-[10px] text-amber-700 font-bold bg-amber-50 border border-amber-200 px-1.5 py-0.5 rounded-md">
                    معدّل
                  </span>
                )}
              </>
            )}
          </h3>
        </div>

        {/* Segmented Control */}
        {!isMemEnabled ? (
          <span className="text-[11px] font-bold text-slate-400">معفى من الحفظ</span>
        ) : isConsolidationZeroTarget ? (
          <span className="text-[11px] font-black text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-lg">
            لا يُخصم أي درجة (المطلوب: 0)
          </span>
        ) : (
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-slate-500 hidden sm:inline">حالة التسميع:</span>
            <div
              data-tour="smart-mem-status"
              className="inline-flex p-0.5 bg-slate-200/80 rounded-xl"
            >
              <button
                type="button"
                onClick={() => setMemApproved(true)}
                className={`px-2.5 sm:px-3 py-1 text-xs font-medium sm:font-bold rounded-lg transition-all cursor-pointer flex items-center gap-1 ${
                  memApproved
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Check size={13} />
                <span>سَمّع</span>
              </button>
              <button
                type="button"
                onClick={() => setMemApproved(false)}
                className={`px-2.5 sm:px-3 py-1 text-xs font-medium sm:font-bold rounded-lg transition-all cursor-pointer flex items-center gap-1 ${
                  !memApproved
                    ? 'bg-rose-600 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <X size={13} />
                <span>لم يُسمّع</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Subtle note if not recited */}
      {isMemEnabled && !isConsolidationZeroTarget && !memApproved && (
        <div className="px-4 py-2 bg-rose-50/80 border-b border-rose-200/80 text-xs text-rose-700 font-bold flex items-center gap-1.5">
          <span>⚠️</span>
          <span>لم يُسمّع الطالب الحفظ اليوم: سيبقى نفس هذا المقرر للجلسة القادمة دون ترحيل.</span>
        </div>
      )}

      {!isMemEnabled ? (
        <div className="p-4 sm:p-5">
          <div className="bg-slate-100/70 border border-slate-200 rounded-2xl p-4 text-center space-y-1.5">
            <div className="text-xs font-black text-slate-700 flex items-center justify-center gap-1.5">
              <Ban size={14} className="text-rose-500" />
              <span>مقرر الحفظ الجديد معطّل لهذا الطالب (ليس لديه مقرر)</span>
            </div>
            <p className="text-[11px] text-slate-500 font-bold max-w-md mx-auto leading-relaxed">
              تم إيقاف مسار الحفظ الجديد من إعداد المقررات، لن يُطلب منه تسميع هذا المسار ولن يؤثر ذلك على تقييمه أو
              إحصاءاته.
            </p>
          </div>
        </div>
      ) : isConsolidationZeroTarget ? (
        <div className="p-4">
          <div className="bg-emerald-50/60 border border-emerald-200/80 rounded-2xl p-3.5 text-right space-y-1">
            <div className="text-xs sm:text-sm font-black text-emerald-950">
              {currentMemorizationSegment.displayText}
            </div>
            <p className="text-[11px] text-emerald-800 font-bold leading-relaxed">
              تم تفعيل بروتوكول المراجعة التجميعية الأسبوعية لهذا اليوم: المقدار المطلوب في الحفظ الجديد (0)، ولا يُحسب أو يُنقص أي درجة من الطالب.
            </p>
          </div>
        </div>
      ) : (
        <div className="p-4 space-y-3.5">
          {!memEditMode ? (
            <>
              {/* 1. المقطع المستهدف */}
              <div data-tour="smart-mem-target" className="rounded-xl">
                <div className="flex items-center justify-between mb-0.5">
                  <div className="text-[11px] text-slate-400 font-bold">المستهدف:</div>
                  {studentPlan.customMemorizationSegment && (
                    <button
                      type="button"
                      onClick={onRestoreAuto}
                      className="text-[10px] text-slate-400 hover:text-emerald-700 underline cursor-pointer"
                      title="استعادة الحساب التلقائي بالأسطر"
                    >
                      استعادة التلقائي
                    </button>
                  )}
                </div>
                <div className="text-base sm:text-lg font-black text-slate-900 leading-tight">
                  {currentMemorizationSegment.displayText}
                </div>
                <div className="flex items-center gap-2 mt-1.5 text-xs text-slate-600 font-bold flex-wrap">
                  <span className="inline-flex items-center gap-1.5 text-emerald-800 font-black">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0" />
                    <span>
                      {currentMemorizationSegment.pagesCount} وجه ({currentMemorizationSegment.linesCount} سطر)
                    </span>
                  </span>
                  {currentMemorizationSegment.basmalahOffsetApplied && (
                    <span className="text-slate-400 font-normal">· +2 سطر للبسملة</span>
                  )}
                  {currentMemorizationSegment.snappedToEndOfSurah && (
                    <span className="text-slate-400 font-normal">· إكمال السورة للوقف</span>
                  )}
                </div>
              </div>

              <div className="border-t border-slate-100" />

              {/* 2. تعديل سريع لآية التوقف (النهاية) + عداد الأخطاء */}
              <div className="space-y-2.5">
                {onStepEndAyah && (
                  <div
                    data-tour="smart-ayah-stepper"
                    className="flex items-center justify-between rounded-xl px-1.5 py-1"
                  >
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="text-xs font-black text-slate-700">إلى الآية:</span>
                      <span className="text-[10px] text-slate-400 font-bold">
                        (من {maxEndAyah} في سورة {endSurahMeta?.name || ''})
                      </span>
                      {isQuickAyahModified && onResetQuickEndAyah && (
                        <button
                          type="button"
                          onClick={onResetQuickEndAyah}
                          className="text-[10px] text-emerald-700 hover:text-emerald-900 bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 rounded-md font-bold cursor-pointer transition-colors"
                          title="إرجاع الآية إلى الهدف الأصلي"
                        >
                          استعادة ({plannedEndAyah})
                        </button>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200/90 rounded-xl px-1.5 py-1">
                      <button
                        type="button"
                        disabled={currentMemorizationSegment.toAyah >= maxEndAyah}
                        onClick={() => onStepEndAyah(1)}
                        className="w-8 h-8 flex items-center justify-center rounded-lg bg-white border border-slate-200/80 text-slate-700 hover:bg-slate-100 active:scale-95 transition-all cursor-pointer font-bold disabled:opacity-40 disabled:cursor-not-allowed"
                        title="زيادة آية النهاية"
                      >
                        <Plus size={14} />
                      </button>
                      <span
                        className={`w-16 text-center font-mono font-black text-xs tabular-nums ${
                          isQuickAyahModified ? 'text-emerald-700' : 'text-slate-800'
                        }`}
                      >
                        {currentMemorizationSegment.toAyah}
                      </span>
                      <button
                        type="button"
                        disabled={currentMemorizationSegment.toAyah <= minEndAyah}
                        onClick={() => onStepEndAyah(-1)}
                        className="w-8 h-8 flex items-center justify-center rounded-lg bg-white border border-slate-200/80 text-slate-700 hover:bg-slate-100 active:scale-95 transition-all cursor-pointer font-bold disabled:opacity-40 disabled:cursor-not-allowed"
                        title="إنقاص آية النهاية"
                      >
                        <Minus size={14} />
                      </button>
                    </div>
                  </div>
                )}

                <div
                  data-tour="smart-mem-mistakes"
                  className="flex items-center justify-between rounded-xl px-1.5 py-1"
                >
                  <span className="text-xs font-black text-slate-700">الأخطاء:</span>

                  <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200/90 rounded-xl px-1.5 py-1">
                    <button
                      type="button"
                      onClick={() => setMemMistakes(memMistakes + 1)}
                      className="w-8 h-8 flex items-center justify-center rounded-lg bg-white border border-slate-200/80 text-slate-700 hover:bg-slate-100 active:scale-95 transition-all cursor-pointer font-bold"
                      title="زيادة خطأ"
                    >
                      <Plus size={14} />
                    </button>
                    <span
                      className={`w-16 text-center font-mono font-black text-xs ${
                        memMistakes > 0 ? 'text-rose-600' : 'text-slate-800'
                      }`}
                    >
                      {memMistakes}
                    </span>
                    <button
                      type="button"
                      onClick={() => setMemMistakes(Math.max(0, memMistakes - 1))}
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
            /* Manual Segment Override Form */
            <div className="bg-amber-50/50 rounded-2xl p-3.5 sm:p-4 border border-amber-200 space-y-3">
              <div className="text-xs font-black text-amber-900 flex items-center gap-1.5">
                <SlidersHorizontal size={14} />
                <span>تعديل مقطع الحفظ الجديد:</span>
              </div>

              <div className="space-y-2.5">
                {/* Row 1: من سورة + الآية */}
                <div className="flex items-center gap-2">
                  <div className="flex-1 min-w-0">
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">من سورة</label>
                    <select
                      value={manualStartSurah}
                      onChange={(e) => {
                        const sNum = parseInt(e.target.value);
                        setManualStartSurah(sNum);
                        setManualStartAyah(1);
                      }}
                      className="w-full bg-white border border-slate-300 rounded-xl px-2.5 py-2 text-xs font-bold text-slate-800 outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 shadow-xs"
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
                      max={getSurahByNumber(manualStartSurah)?.numberOfAyahs || 1}
                      value={manualStartAyah}
                      onChange={(e) => setManualStartAyah(Math.max(1, parseInt(e.target.value) || 1))}
                      className="w-full bg-white border border-slate-300 rounded-xl py-2 px-1 text-xs font-bold text-center text-slate-800 outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 shadow-xs"
                    />
                  </div>
                </div>

                {/* Row 2: إلى سورة + الآية */}
                <div className="flex items-center gap-2">
                  <div className="flex-1 min-w-0">
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">إلى سورة</label>
                    <select
                      value={manualEndSurah}
                      onChange={(e) => {
                        const sNum = parseInt(e.target.value);
                        setManualEndSurah(sNum);
                        setManualEndAyah(1);
                      }}
                      className="w-full bg-white border border-slate-300 rounded-xl px-2.5 py-2 text-xs font-bold text-slate-800 outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 shadow-xs"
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
                      max={getSurahByNumber(manualEndSurah)?.numberOfAyahs || 1}
                      value={manualEndAyah}
                      onChange={(e) => setManualEndAyah(Math.max(1, parseInt(e.target.value) || 1))}
                      className="w-full bg-white border border-slate-300 rounded-xl py-2 px-1 text-xs font-bold text-center text-slate-800 outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 shadow-xs"
                    />
                  </div>
                </div>
              </div>

              {/* Calculated Metric Banner */}
              <div className="bg-white/80 rounded-xl p-2 border border-amber-200/80 flex items-center justify-between text-xs">
                <span className="text-slate-600 font-bold">المقدار المحسوب:</span>
                <span className="text-emerald-800 font-black">
                  {currentMemorizationSegment.linesCount} سطراً ({currentMemorizationSegment.pagesCount} وجهاً)
                </span>
              </div>

              {/* Clean Aligned Action Buttons */}
              <div className="flex items-center justify-between gap-2 pt-1 border-t border-amber-200/80">
                <button
                  type="button"
                  onClick={onRestoreAuto}
                  className="text-xs text-slate-500 hover:text-slate-800 px-1 py-1 font-bold underline cursor-pointer"
                  title="استعادة الحساب التلقائي بالأسطر"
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
                    className="px-4 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-black flex items-center gap-1.5 shadow-xs active:scale-95 transition-all cursor-pointer"
                  >
                    <Check size={14} />
                    <span>حفظ التعديل</span>
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
