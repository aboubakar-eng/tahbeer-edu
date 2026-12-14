/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * @module src/features/mushaf/components/AyahNoteSheet
 * نافذة التفاعل مع الآية المختارة: تحديد الكلمات، إضافة خطأ/تردد/تنبيه وملاحظة المعلم،
 * وتوسيع أو تقليص نطاق التسميع مباشرة من الآية.
 */

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  ArrowDownLeft,
  ArrowUpLeft,
  Check,
  CheckCircle2,
  Info,
  MessageSquareText,
  Trash2,
  X,
} from 'lucide-react';
import {
  buildWordKey,
  extractWordFromKey,
  formatAyahMarker,
  getTargetRangeAdjustmentInfo,
  toArabicIndicDigits,
} from '../engine/mushafEngine';
import type {
  MushafAyah,
  MushafNoteItem,
  MushafNoteType,
  MushafTargetRange,
  MushafTrackType,
} from '../types';

interface AyahNoteSheetProps {
  ayah: MushafAyah;
  pageNumber: number;
  trackType: MushafTrackType;
  targetRange?: MushafTargetRange | null;
  existingNotes: MushafNoteItem[];
  isReadOnly?: boolean;
  onClose: () => void;
  onSaveNote: (payload: {
    type: MushafNoteType;
    selectedWords: string[];
    teacherComment: string;
  }) => void;
  onDeleteNote: (noteId: string) => void;
  onAdjustTargetRange?: (
    surahNumber: number,
    ayahNumber: number,
    kind: 'expand' | 'shrink',
  ) => void;
}

const NOTE_TYPE_OPTIONS: Array<{
  type: MushafNoteType;
  label: string;
  helper: string;
  activeClass: string;
  idleClass: string;
  icon: React.FC<{ className?: string }>;
}> = [
  {
    type: 'error',
    label: 'خطأ',
    helper: 'يُحسب في عدّاد الأخطاء',
    activeClass:
      'bg-rose-600 text-white border-rose-600 shadow-sm ring-2 ring-rose-500/25',
    idleClass:
      'bg-rose-50/70 dark:bg-rose-950/30 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-900/60 hover:bg-rose-100/70',
    icon: AlertCircle,
  },
  {
    type: 'hesitation',
    label: 'تردد',
    helper: 'عرض فقط (لا يُحسب)',
    activeClass:
      'bg-violet-600 text-white border-violet-600 shadow-sm ring-2 ring-violet-500/25',
    idleClass:
      'bg-violet-50/70 dark:bg-violet-950/30 text-violet-700 dark:text-violet-300 border-violet-200 dark:border-violet-900/60 hover:bg-violet-100/70',
    icon: AlertTriangle,
  },
  {
    type: 'warning',
    label: 'تنبيه',
    helper: 'عرض فقط (لا يُحسب)',
    activeClass:
      'bg-sky-600 text-white border-sky-600 shadow-sm ring-2 ring-sky-500/25',
    idleClass:
      'bg-sky-50/70 dark:bg-sky-950/30 text-sky-700 dark:text-sky-300 border-sky-200 dark:border-sky-900/60 hover:bg-sky-100/70',
    icon: Info,
  },
];

const TRACK_LABELS: Record<MushafTrackType, string> = {
  memorization: 'الحفظ الجديد',
  cumulative: 'التراكمي',
  review: 'المراجعة',
};

function getNoteBadgeMeta(type: MushafNoteType): { label: string; className: string } {
  if (type === 'error') {
    return {
      label: 'خطأ',
      className: 'bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300 border-rose-200 dark:border-rose-800',
    };
  }
  if (type === 'hesitation') {
    return {
      label: 'تردد',
      className: 'bg-violet-100 text-violet-800 dark:bg-violet-950/60 dark:text-violet-300 border-violet-200 dark:border-violet-800',
    };
  }
  return {
    label: 'تنبيه',
    className: 'bg-sky-100 text-sky-800 dark:bg-sky-950/60 dark:text-sky-300 border-sky-200 dark:border-sky-800',
  };
}

export const AyahNoteSheet: React.FC<AyahNoteSheetProps> = ({
  ayah,
  pageNumber,
  targetRange,
  existingNotes,
  isReadOnly = false,
  onClose,
  onSaveNote,
  onDeleteNote,
  onAdjustTargetRange,
}) => {
  const [noteType, setNoteType] = useState<MushafNoteType>('error');
  const [selectedWordKeys, setSelectedWordKeys] = useState<string[]>([]);
  const [teacherComment, setTeacherComment] = useState('');

  const words = useMemo(
    () => (ayah.words.length > 0 ? ayah.words : ayah.text.split(/\s+/).filter(Boolean)),
    [ayah],
  );

  const adjustment = useMemo(
    () => getTargetRangeAdjustmentInfo(ayah.surahNumber, ayah.ayahNumber, targetRange),
    [ayah.surahNumber, ayah.ayahNumber, targetRange],
  );

  const toggleWord = (wordKey: string) => {
    setSelectedWordKeys((prev) =>
      prev.includes(wordKey) ? prev.filter((k) => k !== wordKey) : [...prev, wordKey],
    );
  };

  const handleSave = () => {
    onSaveNote({
      type: noteType,
      selectedWords: selectedWordKeys,
      teacherComment: teacherComment.trim(),
    });
    setSelectedWordKeys([]);
    setTeacherComment('');
    if (typeof window !== 'undefined') {
      window.dispatchEvent(
        new CustomEvent('sms-tour-mushaf-note-saved', {
          detail: { type: noteType },
        }),
      );
    }
  };

  const handleSaveRef = useRef(handleSave);
  handleSaveRef.current = handleSave;

  useEffect(() => {
    if (isReadOnly) return;
    const onTourTriggerSave = () => {
      handleSaveRef.current();
    };
    window.addEventListener('sms-tour-mushaf-trigger-save', onTourTriggerSave);
    return () => {
      window.removeEventListener('sms-tour-mushaf-trigger-save', onTourTriggerSave);
    };
  }, [isReadOnly]);

  return (
    <div
      dir="rtl"
      className="fixed inset-0 z-[130] flex items-end sm:items-center justify-center bg-slate-950/55 backdrop-blur-[2px] p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-xl max-h-[90dvh] flex flex-col rounded-t-3xl sm:rounded-2xl bg-[#FAF9F6] dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* مقبض سحب مرئي للجوال + ترويسة */}
        <div className="shrink-0 border-b border-slate-200/80 dark:border-slate-800 px-4 pt-3 pb-3 sm:px-5">
          <div className="mx-auto mb-2.5 h-1.5 w-11 rounded-full bg-slate-300 dark:bg-slate-700 sm:hidden" />
          <div className="flex items-center justify-between gap-3">
            <div>
              <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
                {ayah.surah} — آية {toArabicIndicDigits(ayah.ayahNumber)}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                صفحة {toArabicIndicDigits(pageNumber)}
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="إغلاق"
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* المحتوى القابل للتمرير */}
        <div
          data-tour="ayah-sheet-body"
          className="flex-1 overflow-y-auto px-4 py-4 sm:px-5 space-y-4 pb-[max(1.25rem,env(safe-area-inset-bottom))]"
        >
          {/* شريط تعديل نطاق المقرر الذكي */}
          {!isReadOnly && onAdjustTargetRange && adjustment.kind !== 'none' && (
            <div
              data-tour="ayah-sheet-range-adjust"
              className={`rounded-xl border p-3 ${
                adjustment.kind === 'expand'
                  ? 'bg-emerald-50/90 dark:bg-emerald-950/35 border-emerald-200 dark:border-emerald-800/70'
                  : adjustment.kind === 'shrink'
                    ? 'bg-amber-50/90 dark:bg-amber-950/35 border-amber-200 dark:border-amber-800/70'
                    : 'bg-slate-100/80 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700'
              }`}
            >
              {adjustment.kind === 'current_end' ? (
                <div className="flex items-center gap-2 text-xs sm:text-sm font-medium text-emerald-800 dark:text-emerald-300">
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                  <span>{adjustment.label}</span>
                </div>
              ) : (
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                  <div className="text-xs text-slate-700 dark:text-slate-200">
                    <p className="font-bold">
                      {adjustment.kind === 'expand'
                        ? 'هذه الآية خارج نطاق المقرر الحالي'
                        : 'هذه الآية ضمن نطاق المقرر الحالي'}
                    </p>
                    <p className="text-slate-500 dark:text-slate-400 mt-0.5">
                      {adjustment.kind === 'expand'
                        ? 'يمكنك تمديد مقرر التسميع ليصل إلى هذه الآية مباشرة.'
                        : 'يمكنك إيقاف مقرر التسميع عند هذه الآية وتقليص المقدار.'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      onAdjustTargetRange(
                        adjustment.targetSurah,
                        adjustment.targetAyah,
                        adjustment.kind as 'expand' | 'shrink',
                      );
                      onClose();
                    }}
                    className={`shrink-0 inline-flex items-center justify-center gap-1.5 rounded-xl px-3.5 py-2 text-xs sm:text-sm font-bold text-white shadow-sm transition-colors ${
                      adjustment.kind === 'expand'
                        ? 'bg-[#064E3B] hover:bg-[#053f30]'
                        : 'bg-amber-600 hover:bg-amber-700'
                    }`}
                  >
                    {adjustment.kind === 'expand' ? (
                      <ArrowUpLeft className="h-4 w-4" />
                    ) : (
                      <ArrowDownLeft className="h-4 w-4" />
                    )}
                    <span>{adjustment.label}</span>
                  </button>
                </div>
              )}
            </div>
          )}

          {/* نص الآية بالخط العثماني */}
          <div
            data-tour="ayah-sheet-ayah-text"
            className="rounded-xl border border-[#E5D5B5] dark:border-slate-700 bg-[#FAF5EA] dark:bg-slate-800/70 px-4 py-3 text-center"
          >
            <p className="font-['Amiri',serif] text-xl sm:text-2xl leading-[2.2] text-slate-900 dark:text-slate-100">
              {ayah.text}{' '}
              <span className="text-[#064E3B] dark:text-amber-300">
                {formatAyahMarker(ayah.ayahNumber)}
              </span>
            </p>
          </div>

          {/* نموذج إضافة ملاحظة جديدة */}
          {!isReadOnly && (
            <div className="space-y-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/80 p-3.5 sm:p-4">
              {/* اختيار الكلمات */}
              <div data-tour="ayah-sheet-words" className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <label className="text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-100">
                    تحديد الكلمة (اختياري)
                  </label>
                  {selectedWordKeys.length > 0 ? (
                    <button
                      type="button"
                      onClick={() => setSelectedWordKeys([])}
                      className="text-xs font-medium text-rose-600 hover:underline"
                    >
                      إلغاء التحديد ({toArabicIndicDigits(selectedWordKeys.length)})
                    </button>
                  ) : (
                    <span className="text-[11px] text-slate-500 dark:text-slate-400">
                      بدون تحديد = كامل الآية
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {words.map((word, idx) => {
                    const key = buildWordKey(idx, word);
                    const isSelected = selectedWordKeys.includes(key);
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => toggleWord(key)}
                        className={`rounded-lg border px-2.5 py-1 font-['Amiri',serif] text-lg leading-snug transition-all ${
                          isSelected
                            ? 'bg-[#064E3B] text-white border-[#064E3B] shadow-sm'
                            : 'bg-[#FAF9F6] dark:bg-slate-800 text-slate-800 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-emerald-500/60'
                        }`}
                      >
                        {word}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* نوع الملاحظة */}
              <div data-tour="ayah-sheet-note-types" className="space-y-2">
                <label className="block text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-100">
                  نوع الملاحظة
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {NOTE_TYPE_OPTIONS.map((opt) => {
                    const Icon = opt.icon;
                    const active = noteType === opt.type;
                    return (
                      <button
                        key={opt.type}
                        type="button"
                        onClick={() => setNoteType(opt.type)}
                        className={`flex flex-col items-center justify-center rounded-xl border px-2 py-2.5 text-center transition-all ${
                          active ? opt.activeClass : opt.idleClass
                        }`}
                      >
                        <Icon className="h-4 w-4 mb-1" />
                        <span className="text-xs sm:text-sm font-bold">{opt.label}</span>
                        <span
                          className={`mt-0.5 text-[10px] leading-tight ${
                            active ? 'opacity-90' : 'opacity-75'
                          }`}
                        >
                          {opt.helper}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* تعليق المعلم */}
              <div data-tour="ayah-sheet-comment" className="space-y-1.5">
                <label className="flex items-center gap-1.5 text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-100">
                  <MessageSquareText className="h-4 w-4 text-slate-500" />
                  <span>ملاحظة المعلم (اختياري)</span>
                </label>
                <textarea
                  value={teacherComment}
                  onChange={(e) => setTeacherComment(e.target.value)}
                  rows={2}
                  placeholder="مثال: انتبه للتشكيل أو موضع متشابه مع سورة أخرى..."
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-[#FAF9F6] dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:border-[#064E3B] focus:outline-none focus:ring-2 focus:ring-[#064E3B]/20"
                />
              </div>

              {/* زر الحفظ */}
              <button
                type="button"
                data-tour="ayah-sheet-save-btn"
                onClick={handleSave}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#064E3B] px-4 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-[#053f30] active:scale-[0.99] transition-all"
              >
                <Check className="h-4 w-4" />
                <span>
                  {noteType === 'error'
                    ? 'تسجيل خطأ (+١ في العدّاد)'
                    : noteType === 'hesitation'
                      ? 'حفظ تردد في مصحف الطالب'
                      : 'حفظ تنبيه في مصحف الطالب'}
                </span>
              </button>
            </div>
          )}

          {/* الملاحظات المسجلة مسبقاً على هذه الآية في الدورة الحالية */}
          {existingNotes.length > 0 && (
            <div data-tour="ayah-sheet-existing-notes" className="space-y-2">
              <h4 className="text-xs sm:text-sm font-bold text-slate-700 dark:text-slate-200">
                الملاحظات المسجلة على هذه الآية ({toArabicIndicDigits(existingNotes.length)})
              </h4>
              <div className="space-y-2">
                {existingNotes.map((note) => {
                  const badge = getNoteBadgeMeta(note.type);
                  return (
                    <div
                      key={note.id}
                      className="flex items-start justify-between gap-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-800/60 p-3"
                    >
                      <div className="min-w-0 flex-1 space-y-1.5">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span
                            className={`rounded-md border px-2 py-0.5 text-[11px] font-bold ${badge.className}`}
                          >
                            {badge.label}
                          </span>
                          <span className="text-[11px] text-slate-500 dark:text-slate-400">
                            {TRACK_LABELS[note.trackType]} • {note.date}
                          </span>
                        </div>

                        {note.selectedWords.length > 0 ? (
                          <div className="flex flex-wrap gap-1">
                            {note.selectedWords.map((wk) => (
                              <span
                                key={wk}
                                className="rounded-md bg-slate-100 dark:bg-slate-700 px-2 py-0.5 font-['Amiri',serif] text-base text-slate-800 dark:text-slate-100"
                              >
                                {extractWordFromKey(wk)}
                              </span>
                            ))}
                          </div>
                        ) : (
                          <span className="inline-block text-xs text-slate-500 dark:text-slate-400">
                            على كامل الآية
                          </span>
                        )}

                        {note.teacherComment && (
                          <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
                            {note.teacherComment}
                          </p>
                        )}
                      </div>

                      {!isReadOnly && (
                        <button
                          type="button"
                          data-tour="ayah-sheet-delete-note-btn"
                          onClick={() => onDeleteNote(note.id)}
                          aria-label="حذف الملاحظة"
                          className="shrink-0 rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40 dark:hover:text-rose-400 transition-colors"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
