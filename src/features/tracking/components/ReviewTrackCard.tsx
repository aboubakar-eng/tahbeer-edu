import React from 'react';
import { Check, Edit3, Eye, History, Lock, Minus, Plus, X } from 'lucide-react';
import { QuranBlock } from '../../../types';
import { SessionToastMessage } from '../types';

export interface ReviewTrackCardProps {
  availableReviewBlocks: QuranBlock[];
  currentReviewBlock?: QuranBlock;
  currentCumulativeBlockName: string;
  selectedReviewBlockId: string;
  setSelectedReviewBlockId: (id: string) => void;
  reviewApproved: boolean;
  setReviewApproved: (value: boolean) => void;
  revEditMode: boolean;
  setRevEditMode: (value: boolean) => void;
  revMistakes: number;
  setRevMistakes: (value: number) => void;
  onOpenMushaf: () => void;
  onNotifyToast: (msg: SessionToastMessage) => void;
}

export function ReviewTrackCard({
  availableReviewBlocks,
  currentReviewBlock,
  currentCumulativeBlockName,
  selectedReviewBlockId,
  setSelectedReviewBlockId,
  reviewApproved,
  setReviewApproved,
  revEditMode,
  setRevEditMode,
  revMistakes,
  setRevMistakes,
  onOpenMushaf,
  onNotifyToast,
}: ReviewTrackCardProps) {
  return (
    <div
      className={`rounded-2xl overflow-hidden transition-all duration-300 ${
        availableReviewBlocks.length > 0 && !reviewApproved
          ? 'bg-gradient-to-b from-rose-50/60 via-rose-50/20 to-white border-2 border-rose-300 shadow-sm shadow-rose-100 ring-2 ring-rose-100/50'
          : 'bg-white border border-slate-200/90 shadow-xs'
      }`}
    >
      {/* Header & Recitation Toggle */}
      <div
        className={`px-4 py-3 border-b flex flex-wrap items-center justify-between gap-2.5 transition-colors ${
          availableReviewBlocks.length > 0 && !reviewApproved
            ? 'bg-rose-50/70 border-rose-200/80'
            : 'bg-slate-50/70 border-slate-100'
        }`}
      >
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-indigo-600 text-white flex items-center justify-center font-black shrink-0">
            <History size={14} />
          </div>
          <h3 className="text-sm font-black text-slate-900 flex items-center gap-1.5">
            <span>٣. المراجعة القديمة</span>
            {availableReviewBlocks.length > 0 && (
              <button
                type="button"
                onClick={() => setRevEditMode(!revEditMode)}
                className={`p-1 rounded-md transition-colors cursor-pointer ${
                  revEditMode
                    ? 'bg-indigo-100 text-indigo-800'
                    : 'text-slate-400 hover:text-indigo-700 hover:bg-slate-100'
                }`}
                title={revEditMode ? 'إغلاق التعديل' : 'تغيير كتلة المراجعة'}
              >
                <Edit3 size={13} />
              </button>
            )}
            {availableReviewBlocks.length > 0 && (
              <button
                type="button"
                data-tour="smart-mushaf-eye-fallback"
                onClick={onOpenMushaf}
                className="p-1 rounded-md text-slate-400 hover:text-indigo-700 hover:bg-indigo-50 transition-colors cursor-pointer"
                title="عرض المقطع في مصحف مجمع الملك فهد"
              >
                <Eye size={14} />
              </button>
            )}
          </h3>
        </div>

        {availableReviewBlocks.length > 0 && (
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-slate-500 hidden sm:inline">حالة التسميع:</span>
            <div className="inline-flex p-0.5 bg-slate-200/80 rounded-xl">
              <button
                type="button"
                onClick={() => setReviewApproved(true)}
                className={`px-2.5 sm:px-3 py-1 text-xs font-medium sm:font-bold rounded-lg transition-all cursor-pointer flex items-center gap-1 ${
                  reviewApproved
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Check size={13} />
                <span>سَمّع</span>
              </button>
              <button
                type="button"
                onClick={() => setReviewApproved(false)}
                className={`px-2.5 sm:px-3 py-1 text-xs font-medium sm:font-bold rounded-lg transition-all cursor-pointer flex items-center gap-1 ${
                  !reviewApproved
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
      {availableReviewBlocks.length > 0 && !reviewApproved && (
        <div className="px-4 py-2 bg-rose-50/80 border-b border-rose-200/80 text-xs text-rose-700 font-bold flex items-center gap-1.5">
          <span>⚠️</span>
          <span>
            لم تُسمّع المراجعة القديمة اليوم: ستبقى هذه الكتلة ({currentReviewBlock?.name}) للجلسة القادمة دون انتقال.
          </span>
        </div>
      )}

      <div className="p-4 space-y-3.5">
        {availableReviewBlocks.length === 0 ? (
          <div className="bg-slate-50 rounded-xl p-3 sm:p-4 border border-slate-200 text-center space-y-1">
            <div className="text-xs font-black text-slate-700 flex items-center justify-center gap-1.5">
              <Lock size={14} className="text-amber-600" />
              <span>المراجعة القديمة غير مفعلة حالياً (ما في مراجعة)</span>
            </div>
            <p className="text-[11px] text-slate-500 font-bold max-w-md mx-auto leading-relaxed">
              الطالب ما زال في الحزب الأول للتراكمي والتثبيت (
              <strong className="text-slate-800">{currentCumulativeBlockName}</strong>). ستُفتح المراجعة القديمة
              تلقائياً فور إتمامه والانتقال للحزب التالي.
            </p>
          </div>
        ) : !revEditMode ? (
          <>
            {/* 1. المقطع المستهدف */}
            <div>
              <div className="text-[11px] text-slate-400 font-bold mb-0.5">المقرر الدوري لليوم:</div>
              <div className="text-base sm:text-lg font-black text-slate-900 leading-tight">
                {currentReviewBlock?.name || 'غير محدد'}
              </div>
              <div className="flex items-center gap-2 mt-1.5 text-xs text-slate-600 font-bold flex-wrap">
                <span className="inline-flex items-center gap-1.5 text-indigo-900 font-black">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0" />
                  <span>{currentReviewBlock?.totalPages || 10} أوجه</span>
                </span>
                <span className="text-slate-400 font-normal">
                  (ص {currentReviewBlock?.startPage} إلى {currentReviewBlock?.endPage})
                </span>
              </div>
            </div>

            <div className="border-t border-slate-100" />

            {/* 2. عداد أخطاء المراجعة */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-black text-slate-700">الأخطاء:</span>

                <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200/90 rounded-xl px-1.5 py-1">
                  <button
                    type="button"
                    onClick={() => setRevMistakes(revMistakes + 1)}
                    className="w-8 h-8 flex items-center justify-center rounded-lg bg-white border border-slate-200/80 text-slate-700 hover:bg-slate-100 active:scale-95 transition-all cursor-pointer font-bold"
                    title="زيادة خطأ"
                  >
                    <Plus size={14} />
                  </button>
                  <span
                    className={`w-16 text-center font-mono font-black text-xs ${
                      revMistakes > 0 ? 'text-rose-600' : 'text-slate-800'
                    }`}
                  >
                    {revMistakes}
                  </span>
                  <button
                    type="button"
                    onClick={() => setRevMistakes(Math.max(0, revMistakes - 1))}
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
          /* Select Different Block */
          <div className="bg-indigo-50/50 rounded-2xl p-3.5 sm:p-4 border border-indigo-200 space-y-3">
            <div>
              <label className="block text-xs font-black text-slate-700 mb-1.5">
                اختر كتلة المراجعة المقررة للطالب:
              </label>
              <select
                value={selectedReviewBlockId}
                onChange={(e) => setSelectedReviewBlockId(e.target.value)}
                className="w-full bg-white border border-slate-300 rounded-xl px-2.5 py-2 text-xs font-bold text-slate-800 outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 shadow-xs"
              >
                {availableReviewBlocks.map((b) => (
                  <option key={b.id} value={b.id}>
                    ✓ {b.name} ({b.totalPages} أوجه)
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center justify-end gap-2 pt-1 border-t border-indigo-200/80">
              <button
                type="button"
                onClick={() => setRevEditMode(false)}
                className="px-3.5 py-1.5 bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 rounded-xl text-xs font-bold cursor-pointer transition-all active:scale-95"
              >
                إلغاء
              </button>
              <button
                type="button"
                onClick={() => {
                  setRevEditMode(false);
                  onNotifyToast({
                    text: `تم اختيار كتلة المراجعة: ${currentReviewBlock?.name}`,
                    type: 'success',
                  });
                }}
                className="px-4 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-black flex items-center gap-1.5 shadow-xs active:scale-95 transition-all cursor-pointer"
              >
                <Check size={14} />
                <span>تأكيد الاختيار</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
