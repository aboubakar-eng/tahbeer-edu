/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * @module src/features/mushaf/components/StudentMushafReview
 * شاشة «مصحف الطالب» بنظام المراجعة على خطوتين (فهرس السور -> آيات السورة -> نافذة تفاصيل الملاحظات)،
 * معزولة بالكامل ضمن الدورة النشطة فقط.
 */

import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  Award,
  BookOpen,
  Calendar,
  ChevronLeft,
  Info,
  MessageSquareText,
  Trash2,
  X,
} from 'lucide-react';
import type { AcademicCycle, Student } from '../../../types';
import {
  buildStudentMushafSummary,
  extractWordFromKey,
  filterMushafNotesForCycle,
  formatAyahMarker,
  toArabicIndicDigits,
} from '../engine/mushafEngine';
import type {
  MushafNoteType,
  MushafTrackType,
  StudentAyahNoteGroup,
  StudentSurahNotesSummary,
} from '../types';

interface StudentMushafReviewProps {
  student: Student;
  activeCycle?: AcademicCycle | null;
  isReadOnly?: boolean;
  onDeleteNote?: (noteId: string) => void;
}

const TRACK_LABELS: Record<MushafTrackType, string> = {
  memorization: 'الحفظ الجديد',
  cumulative: 'التراكمي',
  review: 'المراجعة',
};

function getDominantCardStyles(type: MushafNoteType): {
  card: string;
  badge: string;
  label: string;
} {
  if (type === 'error') {
    return {
      card: 'border-rose-200 dark:border-rose-900/70 bg-rose-50/45 dark:bg-rose-950/20 hover:border-rose-300 dark:hover:border-rose-700',
      badge: 'bg-rose-100 text-rose-800 dark:bg-rose-950/70 dark:text-rose-300 border-rose-200 dark:border-rose-800',
      label: 'خطأ',
    };
  }
  if (type === 'hesitation') {
    return {
      card: 'border-violet-200 dark:border-violet-900/70 bg-violet-50/45 dark:bg-violet-950/20 hover:border-violet-300 dark:hover:border-violet-700',
      badge: 'bg-violet-100 text-violet-800 dark:bg-violet-950/70 dark:text-violet-300 border-violet-200 dark:border-violet-800',
      label: 'تردد',
    };
  }
  return {
    card: 'border-sky-200 dark:border-sky-900/70 bg-sky-50/45 dark:bg-sky-950/20 hover:border-sky-300 dark:hover:border-sky-700',
    badge: 'bg-sky-100 text-sky-800 dark:bg-sky-950/70 dark:text-sky-300 border-sky-200 dark:border-sky-800',
    label: 'تنبيه',
  };
}

function formatArabicTimestamp(iso: string): string {
  try {
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return iso;
    return date.toLocaleString('ar-SA', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return iso;
  }
}

export const StudentMushafReview: React.FC<StudentMushafReviewProps> = ({
  student,
  activeCycle,
  isReadOnly = false,
  onDeleteNote,
}) => {
  const [selectedSurahNumber, setSelectedSurahNumber] = useState<number | null>(null);
  const [selectedAyahKey, setSelectedAyahKey] = useState<string | null>(null);
  const [typeFilter, setTypeFilter] = useState<'all' | MushafNoteType>('all');

  // إعادة التهيئة عند تبديل الطالب أو الدورة
  useEffect(() => {
    setSelectedSurahNumber(null);
    setSelectedAyahKey(null);
    setTypeFilter('all');
  }, [student.id, activeCycle?.id]);

  const cycleNotes = useMemo(
    () => filterMushafNotesForCycle(student.mushafNotes, activeCycle),
    [student.mushafNotes, activeCycle],
  );

  const totals = useMemo(() => {
    let errors = 0;
    let hesitations = 0;
    let warnings = 0;
    for (const n of cycleNotes) {
      if (n.type === 'error') errors++;
      else if (n.type === 'hesitation') hesitations++;
      else warnings++;
    }
    return { errors, hesitations, warnings, total: cycleNotes.length };
  }, [cycleNotes]);

  const filteredNotes = useMemo(() => {
    if (typeFilter === 'all') return cycleNotes;
    return cycleNotes.filter((n) => n.type === typeFilter);
  }, [cycleNotes, typeFilter]);

  const surahSummaries: StudentSurahNotesSummary[] = useMemo(
    () => buildStudentMushafSummary(filteredNotes),
    [filteredNotes],
  );

  const activeSurah: StudentSurahNotesSummary | null = useMemo(() => {
    if (selectedSurahNumber === null) return null;
    return surahSummaries.find((s) => s.surahNumber === selectedSurahNumber) ?? null;
  }, [surahSummaries, selectedSurahNumber]);

  const activeAyahGroup: StudentAyahNoteGroup | null = useMemo(() => {
    if (!activeSurah || !selectedAyahKey) return null;
    return activeSurah.ayahGroups.find((g) => g.key === selectedAyahKey) ?? null;
  }, [activeSurah, selectedAyahKey]);

  return (
    <div dir="rtl" className="space-y-4">
      {/* ترويسة الملخص وعزل الدورة */}
      <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#064E3B]/10 text-[#064E3B] dark:bg-emerald-500/15 dark:text-emerald-300">
              <BookOpen className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
                مصحف الطالب — {student.fullName}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {activeCycle
                  ? `ملاحظات الدورة النشطة فقط: ${activeCycle.name}`
                  : 'ملاحظات التسميع المسجلة في المصحف التفاعلي'}
              </p>
            </div>
          </div>

          {totals.total > 0 && (
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: 'all', label: 'الكل' },
                  { id: 'error', label: 'أخطاء' },
                  { id: 'hesitation', label: 'تردد' },
                  { id: 'warning', label: 'تنبيهات' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setTypeFilter(tab.id)}
                  className={`rounded-xl px-3 py-1.5 text-xs font-bold transition-colors ${
                    typeFilter === tab.id
                      ? 'bg-[#064E3B] text-white'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* عدّادات إجمالية واضحة */}
        <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
          <div className="rounded-xl border border-rose-200/80 dark:border-rose-900/60 bg-rose-50/70 dark:bg-rose-950/25 p-3">
            <div className="flex items-center gap-1.5 text-rose-700 dark:text-rose-300 text-xs font-bold">
              <AlertCircle className="h-3.5 w-3.5" />
              <span>أخطاء</span>
            </div>
            <p className="mt-1 text-xl sm:text-2xl font-extrabold text-rose-800 dark:text-rose-200 tabular-nums">
              {toArabicIndicDigits(totals.errors)}
            </p>
            <p className="text-[10px] text-rose-600/80 dark:text-rose-400">
              تُحسب في عدّاد الأخطاء
            </p>
          </div>

          <div className="rounded-xl border border-violet-200/80 dark:border-violet-900/60 bg-violet-50/70 dark:bg-violet-950/25 p-3">
            <div className="flex items-center gap-1.5 text-violet-700 dark:text-violet-300 text-xs font-bold">
              <AlertTriangle className="h-3.5 w-3.5" />
              <span>تردد</span>
            </div>
            <p className="mt-1 text-xl sm:text-2xl font-extrabold text-violet-800 dark:text-violet-200 tabular-nums">
              {toArabicIndicDigits(totals.hesitations)}
            </p>
            <p className="text-[10px] text-violet-600/80 dark:text-violet-400">
              للمراجعة فقط (دون خصم)
            </p>
          </div>

          <div className="rounded-xl border border-sky-200/80 dark:border-sky-900/60 bg-sky-50/70 dark:bg-sky-950/25 p-3">
            <div className="flex items-center gap-1.5 text-sky-700 dark:text-sky-300 text-xs font-bold">
              <Info className="h-3.5 w-3.5" />
              <span>تنبيهات</span>
            </div>
            <p className="mt-1 text-xl sm:text-2xl font-extrabold text-sky-800 dark:text-sky-200 tabular-nums">
              {toArabicIndicDigits(totals.warnings)}
            </p>
            <p className="text-[10px] text-sky-600/80 dark:text-sky-400">
              توجيهات للمراجعة فقط
            </p>
          </div>
        </div>
      </div>

      {/* حالة الإتقان عند عدم وجود ملاحظات في الدورة */}
      {totals.total === 0 ? (
        <div className="rounded-2xl border border-emerald-200 dark:border-emerald-900/60 bg-gradient-to-br from-emerald-50/80 to-[#FAF9F6] dark:from-emerald-950/30 dark:to-slate-900 p-8 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#064E3B] text-white shadow-sm">
            <Award className="h-7 w-7" />
          </div>
          <h4 className="mt-3 text-base sm:text-lg font-bold text-[#064E3B] dark:text-emerald-300">
            أداء متقن في هذه الدورة
          </h4>
          <p className="mx-auto mt-1 max-w-md text-xs sm:text-sm text-slate-600 dark:text-slate-400">
            لا توجد أخطاء أو مواضع تردد أو تنبيهات مسجلة في مصحف هذا الطالب خلال الدورة النشطة حتى الآن.
          </p>
        </div>
      ) : surahSummaries.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 text-center text-sm text-slate-500 dark:text-slate-400">
          لا توجد ملاحظات مطابقة لهذا التصنيف في الدورة الحالية.
        </div>
      ) : !activeSurah ? (
        /* الخطوة 1: فهرس السور التي تحتوي على ملاحظات */
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {surahSummaries.map((surah) => (
            <button
              key={surah.surahNumber}
              type="button"
              onClick={() => setSelectedSurahNumber(surah.surahNumber)}
              className="group flex flex-col justify-between gap-3 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 text-start shadow-xs hover:border-[#064E3B]/50 hover:shadow-md transition-all"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#FAF5EA] dark:bg-slate-800 border border-[#E5D5B5] dark:border-slate-700 text-xs font-bold text-[#064E3B] dark:text-emerald-300 tabular-nums">
                    {toArabicIndicDigits(surah.surahNumber)}
                  </span>
                  <div>
                    <h4 className="font-['Amiri',serif] text-xl font-bold text-slate-900 dark:text-white leading-tight">
                      {surah.surahName}
                    </h4>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      {toArabicIndicDigits(surah.ayahGroups.length)}{' '}
                      {surah.ayahGroups.length === 1 ? 'آية بها ملاحظات' : 'آيات بها ملاحظات'}
                    </p>
                  </div>
                </div>
                <ChevronLeft className="h-4 w-4 text-slate-400 group-hover:-translate-x-0.5 group-hover:text-[#064E3B] transition-all" />
              </div>

              <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-bold tabular-nums">
                {surah.errorCount > 0 && (
                  <span className="rounded-lg bg-rose-100 dark:bg-rose-950/60 px-2 py-0.5 text-rose-700 dark:text-rose-300">
                    خطأ: {toArabicIndicDigits(surah.errorCount)}
                  </span>
                )}
                {surah.hesitationCount > 0 && (
                  <span className="rounded-lg bg-violet-100 dark:bg-violet-950/60 px-2 py-0.5 text-violet-700 dark:text-violet-300">
                    تردد: {toArabicIndicDigits(surah.hesitationCount)}
                  </span>
                )}
                {surah.warningCount > 0 && (
                  <span className="rounded-lg bg-sky-100 dark:bg-sky-950/60 px-2 py-0.5 text-sky-700 dark:text-sky-300">
                    تنبيه: {toArabicIndicDigits(surah.warningCount)}
                  </span>
                )}
              </div>
            </button>
          ))}
        </div>
      ) : (
        /* الخطوة 2: استعراض آيات السورة المختارة مرتبة تصاعدياً برقم الصفحة والآية */
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 py-3">
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setSelectedSurahNumber(null);
                  setSelectedAyahKey(null);
                }}
                className="inline-flex items-center gap-1 rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                <ArrowRight className="h-3.5 w-3.5" />
                <span>فهرس السور</span>
              </button>
              <h4 className="font-['Amiri',serif] text-xl font-bold text-slate-900 dark:text-white">
                {activeSurah.surahName}
              </h4>
            </div>

            <div className="flex items-center gap-1.5 text-[11px] font-bold tabular-nums">
              {activeSurah.errorCount > 0 && (
                <span className="rounded-lg bg-rose-100 dark:bg-rose-950/60 px-2 py-0.5 text-rose-700 dark:text-rose-300">
                  خطأ: {toArabicIndicDigits(activeSurah.errorCount)}
                </span>
              )}
              {activeSurah.hesitationCount > 0 && (
                <span className="rounded-lg bg-violet-100 dark:bg-violet-950/60 px-2 py-0.5 text-violet-700 dark:text-violet-300">
                  تردد: {toArabicIndicDigits(activeSurah.hesitationCount)}
                </span>
              )}
              {activeSurah.warningCount > 0 && (
                <span className="rounded-lg bg-sky-100 dark:bg-sky-950/60 px-2 py-0.5 text-sky-700 dark:text-sky-300">
                  تنبيه: {toArabicIndicDigits(activeSurah.warningCount)}
                </span>
              )}
            </div>
          </div>

          <div className="space-y-3">
            {activeSurah.ayahGroups.map((group) => {
              const meta = getDominantCardStyles(group.dominantType);
              const uniqueWords = Array.from(
                new Set(group.notes.flatMap((n) => n.selectedWords.map(extractWordFromKey))),
              );
              const latestComment = group.notes.find((n) => n.teacherComment)?.teacherComment;

              return (
                <button
                  key={group.key}
                  type="button"
                  onClick={() => setSelectedAyahKey(group.key)}
                  className={`w-full rounded-2xl border p-4 text-start transition-all ${meta.card}`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-current/10">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={`rounded-lg border px-2 py-0.5 text-xs font-bold ${meta.badge}`}>
                        {meta.label}
                      </span>
                      <span className="text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-100">
                        آية {toArabicIndicDigits(group.ayahNumber)}
                      </span>
                      <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                        • صفحة {toArabicIndicDigits(group.pageNumber)}
                      </span>
                    </div>
                    <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                      {toArabicIndicDigits(group.notes.length)}{' '}
                      {group.notes.length === 1 ? 'ملاحظة' : 'ملاحظات'}
                    </span>
                  </div>

                  {/* نص الآية */}
                  <p className="mt-3 font-['Amiri',serif] text-xl sm:text-2xl leading-[2.25] text-slate-900 dark:text-slate-100">
                    {group.ayahText}{' '}
                    <span className="text-[#064E3B] dark:text-amber-300">
                      {formatAyahMarker(group.ayahNumber)}
                    </span>
                  </p>

                  {/* الكلمات المحددة وتعليق المعلم */}
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    {uniqueWords.length > 0 ? (
                      uniqueWords.map((word, idx) => (
                        <span
                          key={`${word}-${idx}`}
                          className="rounded-lg bg-white/90 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-2.5 py-0.5 font-['Amiri',serif] text-base font-bold text-slate-800 dark:text-slate-100"
                        >
                          {word}
                        </span>
                      ))
                    ) : (
                      <span className="rounded-lg bg-white/80 dark:bg-slate-800/80 px-2.5 py-0.5 text-xs text-slate-600 dark:text-slate-300">
                        على كامل الآية
                      </span>
                    )}
                  </div>

                  {latestComment && (
                    <p className="mt-2.5 flex items-start gap-1.5 text-xs sm:text-sm text-slate-700 dark:text-slate-300">
                      <MessageSquareText className="mt-0.5 h-3.5 w-3.5 shrink-0 opacity-70" />
                      <span className="line-clamp-2">{latestComment}</span>
                    </p>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* نافذة تفاصيل الملاحظات على الآية المختارة */}
      {activeAyahGroup && (
        <div
          dir="rtl"
          className="fixed inset-0 z-[130] flex items-end sm:items-center justify-center bg-slate-950/55 backdrop-blur-[2px] p-0 sm:p-4"
          onClick={() => setSelectedAyahKey(null)}
        >
          <div
            className="w-full sm:max-w-lg max-h-[88dvh] flex flex-col rounded-t-3xl sm:rounded-2xl bg-[#FAF9F6] dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="shrink-0 flex items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 px-5 py-3.5">
              <div>
                <h4 className="text-base font-bold text-slate-900 dark:text-white">
                  {activeAyahGroup.surahName} — آية {toArabicIndicDigits(activeAyahGroup.ayahNumber)}
                </h4>
                <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                  صفحة {toArabicIndicDigits(activeAyahGroup.pageNumber)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedAyahKey(null)}
                aria-label="إغلاق"
                className="flex h-8 w-8 items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-4 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
              <div className="rounded-xl border border-[#E5D5B5] dark:border-slate-700 bg-[#FAF5EA] dark:bg-slate-800/70 p-4 text-center">
                <p className="font-['Amiri',serif] text-xl sm:text-2xl leading-[2.2] text-slate-900 dark:text-slate-100">
                  {activeAyahGroup.ayahText}{' '}
                  <span className="text-[#064E3B] dark:text-amber-300">
                    {formatAyahMarker(activeAyahGroup.ayahNumber)}
                  </span>
                </p>
              </div>

              <div className="space-y-2.5">
                {activeAyahGroup.notes.map((note) => {
                  const meta = getDominantCardStyles(note.type);
                  return (
                    <div
                      key={note.id}
                      className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-800/60 p-3.5 space-y-2"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className={`rounded-md border px-2 py-0.5 text-[11px] font-bold ${meta.badge}`}>
                            {meta.label}
                          </span>
                          <span className="rounded-md bg-slate-100 dark:bg-slate-700 px-2 py-0.5 text-[11px] font-medium text-slate-600 dark:text-slate-300">
                            {TRACK_LABELS[note.trackType]}
                          </span>
                        </div>
                        {!isReadOnly && onDeleteNote && (
                          <button
                            type="button"
                            onClick={() => onDeleteNote(note.id)}
                            aria-label="حذف الملاحظة"
                            className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40 dark:hover:text-rose-400 transition-colors"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        )}
                      </div>

                      {note.selectedWords.length > 0 ? (
                        <div className="flex flex-wrap gap-1.5">
                          {note.selectedWords.map((wk) => (
                            <span
                              key={wk}
                              className="rounded-lg bg-[#FAF5EA] dark:bg-slate-700 px-2.5 py-0.5 font-['Amiri',serif] text-base font-bold text-slate-900 dark:text-white"
                            >
                              {extractWordFromKey(wk)}
                            </span>
                          ))}
                        </div>
                      ) : (
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          على كامل الآية
                        </p>
                      )}

                      {note.teacherComment && (
                        <p className="rounded-lg bg-slate-50 dark:bg-slate-900/60 p-2.5 text-xs sm:text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
                          {note.teacherComment}
                        </p>
                      )}

                      <div className="flex items-center gap-1.5 text-[11px] text-slate-400 tabular-nums">
                        <Calendar className="h-3 w-3" />
                        <span>{formatArabicTimestamp(note.timestamp)}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
