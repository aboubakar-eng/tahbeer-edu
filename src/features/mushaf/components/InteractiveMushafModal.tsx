/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * @module src/features/mushaf/components/InteractiveMushafModal
 * نافذة المصحف التفاعلي للمعلم أثناء التسميع (متاحة دون إنترنت، تدعم 604 صفحات، تظليل المقرر،
 * تسجيل الأخطاء والتردد والتنبيهات، والقفز العشوائي وتعديل نطاق المقرر مباشرة).
 */

import React, { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Compass,
  Loader2,
  Moon,
  Shuffle,
  Sun,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  countScoringErrors,
  getTargetRangeAdjustmentInfo,
  toArabicIndicDigits,
} from '../engine/mushafEngine';
import {
  getSurahsInPageRange,
  loadMushafPagesMap,
} from '../services/mushafDataStore';
import type {
  MushafAyah,
  MushafNoteItem,
  MushafNoteType,
  MushafPageData,
  MushafTargetRange,
  MushafThemeMode,
  MushafTrackType,
} from '../types';
import { AyahNoteSheet } from './AyahNoteSheet';
import { MushafFontSizeLevel, MushafPageCanvas } from './MushafPageCanvas';

export interface InteractiveMushafModalProps {
  isOpen: boolean;
  onClose: () => void;
  studentName: string;
  title: string;
  subtitle?: string;
  trackType: MushafTrackType;
  initialPage: number;
  rangeStartPage?: number;
  rangeEndPage?: number;
  targetRange?: MushafTargetRange | null;
  notes: MushafNoteItem[];
  todayIsoDate: string;
  activeCycleId?: string;
  isReadOnly?: boolean;
  onAddNote: (note: Omit<MushafNoteItem, 'id' | 'timestamp'>) => void;
  onDeleteNote: (noteId: string) => void;
  onAdjustTargetRange?: (
    surahNumber: number,
    ayahNumber: number,
    kind: 'expand' | 'shrink',
  ) => void;
}

const THEME_STORAGE_KEY = 'tahbeer_mushaf_theme';
const FONT_SIZE_STORAGE_KEY = 'tahbeer_mushaf_font_size';

function readStoredTheme(): MushafThemeMode {
  try {
    const val = localStorage.getItem(THEME_STORAGE_KEY);
    if (val === 'warm' || val === 'light' || val === 'dark') return val;
  } catch {
    // ignore storage errors
  }
  return 'warm';
}

function readStoredFontSize(): MushafFontSizeLevel {
  try {
    const val = Number(localStorage.getItem(FONT_SIZE_STORAGE_KEY));
    if (val >= 0 && val <= 4) return val as MushafFontSizeLevel;
  } catch {
    // ignore storage errors
  }
  return 2;
}

export const InteractiveMushafModal: React.FC<InteractiveMushafModalProps> = ({
  isOpen,
  onClose,
  studentName,
  title,
  subtitle,
  trackType,
  initialPage,
  rangeStartPage,
  rangeEndPage,
  targetRange,
  notes,
  todayIsoDate,
  activeCycleId,
  isReadOnly = false,
  onAddNote,
  onDeleteNote,
  onAdjustTargetRange,
}) => {
  const [pagesMap, setPagesMap] = useState<Map<number, MushafPageData> | null>(null);
  const [loadingError, setLoadingError] = useState<string | null>(null);
  const [loadAttempt, setLoadAttempt] = useState<number>(0);
  const [currentPage, setCurrentPage] = useState<number>(() =>
    Math.max(1, Math.min(604, initialPage || 1)),
  );
  const [theme, setTheme] = useState<MushafThemeMode>(readStoredTheme);
  const [fontSizeLevel, setFontSizeLevel] = useState<MushafFontSizeLevel>(readStoredFontSize);
  const [selectedAyah, setSelectedAyah] = useState<MushafAyah | null>(null);

  const clampedRange = useMemo(() => {
    const a = Math.max(1, Math.min(604, rangeStartPage || initialPage || 1));
    const b = Math.max(1, Math.min(604, rangeEndPage || initialPage || 1));
    return { min: Math.min(a, b), max: Math.max(a, b) };
  }, [rangeStartPage, rangeEndPage, initialPage]);

  // مزامنة الصفحة الابتدائية عند فتح المصحف
  useEffect(() => {
    if (isOpen) {
      setCurrentPage(Math.max(1, Math.min(604, initialPage || 1)));
      setSelectedAyah(null);
    }
  }, [isOpen, initialPage]);

  // تحميل بيانات الـ 604 صفحات محلياً عند الحاجة
  useEffect(() => {
    if (!isOpen) return;
    let cancelled = false;
    setLoadingError(null);
    loadMushafPagesMap()
      .then((map) => {
        if (!cancelled) setPagesMap(map);
      })
      .catch((err) => {
        if (!cancelled) {
          setLoadingError(err instanceof Error ? err.message : 'تعذر تحميل بيانات المصحف');
        }
      });
    return () => {
      cancelled = true;
    };
  }, [isOpen, loadAttempt]);

  // اختصارات لوحة المفاتيح (يمين/يسار للتقليب و Escape للإغلاق)
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'TEXTAREA' || target.tagName === 'INPUT' || target.tagName === 'SELECT')) {
        return;
      }
      if (e.key === 'Escape') {
        if (selectedAyah) {
          setSelectedAyah(null);
        } else {
          onClose();
        }
      } else if (!selectedAyah && e.key === 'ArrowLeft') {
        setCurrentPage((p) => Math.min(604, p + 1));
      } else if (!selectedAyah && e.key === 'ArrowRight') {
        setCurrentPage((p) => Math.max(1, p - 1));
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, selectedAyah, onClose]);

  const handleThemeChange = (next: MushafThemeMode) => {
    setTheme(next);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, next);
    } catch {
      // ignore
    }
  };

  const handleFontSizeStep = (delta: -1 | 1) => {
    setFontSizeLevel((prev) => {
      const next = Math.max(0, Math.min(4, prev + delta)) as MushafFontSizeLevel;
      try {
        localStorage.setItem(FONT_SIZE_STORAGE_KEY, String(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const allSurahs = useMemo(() => {
    if (!pagesMap) return [];
    return getSurahsInPageRange(pagesMap, 1, 604);
  }, [pagesMap]);

  const currentPageData = pagesMap?.get(currentPage) ?? null;

  // دعم الجولة التفاعلية: اختيار آية مثال أو إغلاق نافذة الآية برمجياً
  useEffect(() => {
    if (!isOpen) return;
    const handleSelectDemoAyah = () => {
      if (!currentPageData || currentPageData.ayahs.length === 0) return;
      const adjustable = currentPageData.ayahs.find((a) => {
        const info = getTargetRangeAdjustmentInfo(a.surahNumber, a.ayahNumber, targetRange);
        return info.kind === 'shrink' || info.kind === 'expand';
      });
      const anyInfo =
        adjustable ||
        currentPageData.ayahs.find((a) => {
          const info = getTargetRangeAdjustmentInfo(a.surahNumber, a.ayahNumber, targetRange);
          return info.kind !== 'none';
        });
      setSelectedAyah(anyInfo || currentPageData.ayahs[0]);
    };
    const handleTourClose = () => {
      setSelectedAyah(null);
    };
    window.addEventListener('sms-tour-mushaf-select-demo-ayah', handleSelectDemoAyah);
    window.addEventListener('sms-tour-close-mushaf', handleTourClose);
    return () => {
      window.removeEventListener('sms-tour-mushaf-select-demo-ayah', handleSelectDemoAyah);
      window.removeEventListener('sms-tour-close-mushaf', handleTourClose);
    };
  }, [isOpen, currentPageData, targetRange]);

  const isOutsideTargetRange =
    currentPage < clampedRange.min || currentPage > clampedRange.max;

  const todayTrackNotes = useMemo(
    () => notes.filter((n) => n.date === todayIsoDate && n.trackType === trackType),
    [notes, todayIsoDate, trackType],
  );

  const todayErrorCount = useMemo(
    () => countScoringErrors(todayTrackNotes),
    [todayTrackNotes],
  );

  const todayVisualNotesCount = todayTrackNotes.length - todayErrorCount;

  const selectedAyahNotes = useMemo(() => {
    if (!selectedAyah) return [];
    return notes.filter(
      (n) =>
        n.surahNumber === selectedAyah.surahNumber &&
        n.ayah === selectedAyah.ayahNumber,
    );
  }, [notes, selectedAyah]);

  const handleRandomPageInRange = () => {
    const span = clampedRange.max - clampedRange.min + 1;
    if (span <= 1) {
      setCurrentPage(clampedRange.min);
      return;
    }
    let nextPage = currentPage;
    for (let attempt = 0; attempt < 8; attempt++) {
      const candidate =
        clampedRange.min + Math.floor(Math.random() * span);
      if (candidate !== currentPage) {
        nextPage = candidate;
        break;
      }
    }
    setCurrentPage(nextPage);
  };

  const handleSaveAyahNote = (payload: {
    type: MushafNoteType;
    selectedWords: string[];
    teacherComment: string;
  }) => {
    if (!selectedAyah) return;
    onAddNote({
      surah: selectedAyah.surah,
      surahNumber: selectedAyah.surahNumber,
      ayah: selectedAyah.ayahNumber,
      ayahText: selectedAyah.text,
      selectedWords: payload.selectedWords,
      teacherComment: payload.teacherComment,
      pageNumber: currentPage,
      type: payload.type,
      trackType,
      date: todayIsoDate,
      cycleId: activeCycleId,
    });
  };

  if (!isOpen) return null;

  const shellBgClass =
    theme === 'dark'
      ? 'bg-[#0B1120] text-slate-100'
      : theme === 'light'
        ? 'bg-slate-100 text-slate-900'
        : 'bg-[#F2EAD9] text-[#1F1A14]';

  const barClass =
    theme === 'dark'
      ? 'bg-[#0F172A]/95 border-slate-800'
      : theme === 'light'
        ? 'bg-white/95 border-slate-200'
        : 'bg-[#FAF5EA]/95 border-[#DFCFAF]';

  return (
    <div
      dir="rtl"
      className={`fixed inset-0 z-[120] flex h-[100dvh] w-full flex-col overflow-hidden transition-colors duration-200 ${shellBgClass}`}
    >
      {/* الشريط العلوي */}
      <header
        data-tour="mushaf-modal-header"
        className={`shrink-0 border-b px-3 py-2.5 sm:px-5 pt-[max(0.625rem,env(safe-area-inset-top))] backdrop-blur-md ${barClass}`}
      >
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#064E3B] text-white shadow-sm">
              <BookOpen className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                <h2 className="truncate text-sm sm:text-base font-bold">
                  {title}
                </h2>
                <span className="truncate text-xs opacity-70">
                  — {studentName}
                </span>
              </div>
              {subtitle && (
                <p className="truncate text-[11px] sm:text-xs opacity-75">
                  {subtitle}
                </p>
              )}
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            {/* عدّادات جلسة اليوم */}
            <div className="hidden md:flex items-center gap-1.5 text-xs font-bold tabular-nums">
              <span className="rounded-lg bg-rose-100 dark:bg-rose-950/60 px-2.5 py-1 text-rose-700 dark:text-rose-300">
                أخطاء اليوم: {toArabicIndicDigits(todayErrorCount)}
              </span>
              {todayVisualNotesCount > 0 && (
                <span className="rounded-lg bg-violet-100 dark:bg-violet-950/60 px-2.5 py-1 text-violet-700 dark:text-violet-300">
                  تردد/تنبيه: {toArabicIndicDigits(todayVisualNotesCount)}
                </span>
              )}
            </div>

            {/* حجم الخط */}
            <div className="hidden sm:flex items-center rounded-xl border border-current/15 overflow-hidden">
              <button
                type="button"
                onClick={() => handleFontSizeStep(-1)}
                disabled={fontSizeLevel <= 0}
                title="تصغير الخط"
                className="p-1.5 hover:bg-current/10 disabled:opacity-35 transition-colors"
              >
                <ZoomOut className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => handleFontSizeStep(1)}
                disabled={fontSizeLevel >= 4}
                title="تكبير الخط"
                className="border-s border-current/15 p-1.5 hover:bg-current/10 disabled:opacity-35 transition-colors"
              >
                <ZoomIn className="h-4 w-4" />
              </button>
            </div>

            {/* مبدّل السمة */}
            <div
              data-tour="mushaf-theme-switcher"
              className="flex items-center rounded-xl border border-current/15 p-0.5 text-[11px] font-bold"
            >
              <button
                type="button"
                onClick={() => handleThemeChange('warm')}
                title="الوضع الورقي الدافئ"
                className={`rounded-lg px-2 py-1 transition-colors ${
                  theme === 'warm'
                    ? 'bg-[#064E3B] text-white'
                    : 'opacity-70 hover:opacity-100'
                }`}
              >
                ورقي
              </button>
              <button
                type="button"
                onClick={() => handleThemeChange('light')}
                title="الوضع الفاتح"
                className={`rounded-lg p-1.5 transition-colors ${
                  theme === 'light'
                    ? 'bg-[#064E3B] text-white'
                    : 'opacity-70 hover:opacity-100'
                }`}
              >
                <Sun className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => handleThemeChange('dark')}
                title="الوضع الداكن"
                className={`rounded-lg p-1.5 transition-colors ${
                  theme === 'dark'
                    ? 'bg-emerald-500 text-slate-950'
                    : 'opacity-70 hover:opacity-100'
                }`}
              >
                <Moon className="h-3.5 w-3.5" />
              </button>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="إغلاق المصحف"
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-current/15 hover:bg-rose-500/15 hover:text-rose-600 transition-colors"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>

      {/* شريط دليل الألوان وعداد الجوال */}
      <div
        className={`shrink-0 border-b px-3 py-1.5 text-[11px] sm:px-5 ${barClass}`}
      >
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 opacity-85">
            <span className="inline-flex items-center gap-1">
              <span className="h-2.5 w-2.5 rounded-sm bg-emerald-600/50 border border-emerald-700" />
              نطاق المقرر
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="h-2.5 w-2.5 rounded-sm bg-rose-500" />
              خطأ (يُحسب)
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="h-2.5 w-2.5 rounded-sm bg-violet-500" />
              تردد
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="h-2.5 w-2.5 rounded-sm bg-sky-500" />
              تنبيه
            </span>
          </div>

          <div className="flex items-center gap-2">
            {isOutsideTargetRange && (
              <button
                type="button"
                onClick={() => setCurrentPage(clampedRange.min)}
                className="inline-flex items-center gap-1 rounded-lg bg-[#064E3B] px-2.5 py-0.5 text-[11px] font-bold text-white hover:bg-[#053f30]"
              >
                <Compass className="h-3 w-3" />
                <span>العودة للمقرر</span>
              </button>
            )}
            <span className="md:hidden font-bold tabular-nums text-rose-600 dark:text-rose-400">
              الأخطاء: {toArabicIndicDigits(todayErrorCount)}
            </span>
            <span className="hidden sm:inline opacity-70">
              انقر على أي آية لتسجيل خطأ أو تعديل المقرر
            </span>
          </div>
        </div>
      </div>

      {/* منطقة عرض الصفحة */}
      <main
        data-tour="mushaf-page-scroll"
        className="flex-1 overflow-y-auto px-2.5 py-3 sm:px-5 sm:py-5"
      >
        {loadingError ? (
          <div className="mx-auto mt-12 max-w-md rounded-2xl border border-rose-300 bg-rose-50 p-6 text-center text-rose-800 space-y-3">
            <p className="font-bold">تعذر تحميل المصحف المحلي</p>
            <p className="text-xs opacity-80">{loadingError}</p>
            <button
              type="button"
              onClick={() => setLoadAttempt((n) => n + 1)}
              className="inline-flex items-center justify-center rounded-xl bg-[#064E3B] px-4 py-2 text-xs font-bold text-white hover:bg-[#053f30] transition-colors cursor-pointer"
            >
              إعادة المحاولة
            </button>
          </div>
        ) : !currentPageData ? (
          <div className="flex h-full min-h-[260px] flex-col items-center justify-center gap-3 opacity-75">
            <Loader2 className="h-7 w-7 animate-spin text-[#064E3B] dark:text-emerald-400" />
            <p className="text-sm font-medium">جارٍ تجهيز المصحف العثماني...</p>
          </div>
        ) : (
          <MushafPageCanvas
            page={currentPageData}
            theme={theme}
            fontSizeLevel={fontSizeLevel}
            targetRange={targetRange}
            notes={notes}
            onSelectAyah={(ayah) => setSelectedAyah(ayah)}
          />
        )}
      </main>

      {/* شريط التنقل السفلي */}
      <footer
        data-tour="mushaf-modal-footer"
        className={`shrink-0 border-t px-3 py-2.5 sm:px-5 pb-[max(0.625rem,env(safe-area-inset-bottom))] backdrop-blur-md ${barClass}`}
      >
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-2">
          {/* أزرار التقليب */}
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              disabled={currentPage <= 1}
              className="inline-flex items-center gap-1 rounded-xl border border-current/15 px-3 py-2 text-xs sm:text-sm font-bold hover:bg-current/10 disabled:opacity-35 transition-colors"
            >
              <ChevronRight className="h-4 w-4" />
              <span>السابقة</span>
            </button>

            <div className="flex items-center gap-1 rounded-xl border border-current/15 px-2.5 py-1.5 text-xs sm:text-sm font-bold tabular-nums">
              <span>ص</span>
              <input
                type="number"
                min={1}
                max={604}
                value={currentPage}
                onChange={(e) => {
                  const v = Number(e.target.value);
                  if (!Number.isNaN(v) && v >= 1 && v <= 604) {
                    setCurrentPage(v);
                  }
                }}
                aria-label="رقم الصفحة"
                className="w-12 bg-transparent text-center font-bold focus:outline-none"
              />
              <span className="opacity-60">/ {toArabicIndicDigits(604)}</span>
            </div>

            <button
              type="button"
              onClick={() => setCurrentPage((p) => Math.min(604, p + 1))}
              disabled={currentPage >= 604}
              className="inline-flex items-center gap-1 rounded-xl border border-current/15 px-3 py-2 text-xs sm:text-sm font-bold hover:bg-current/10 disabled:opacity-35 transition-colors"
            >
              <span>التالية</span>
              <ChevronLeft className="h-4 w-4" />
            </button>
          </div>

          {/* الانتقال السريع للسور + وجه عشوائي */}
          <div className="flex items-center gap-2">
            {allSurahs.length > 0 && (
              <select
                value={currentPageData?.ayahs[0]?.surahNumber ?? ''}
                onChange={(e) => {
                  const surahNum = Number(e.target.value);
                  const found = allSurahs.find((s) => s.surahNumber === surahNum);
                  if (found) setCurrentPage(found.firstPage);
                }}
                aria-label="الانتقال إلى سورة"
                className={`max-w-[160px] sm:max-w-[200px] rounded-xl border border-current/15 px-2.5 py-2 text-xs sm:text-sm font-medium focus:outline-none ${
                  theme === 'dark' ? 'bg-slate-800 text-slate-100' : 'bg-white/80 text-slate-900'
                }`}
              >
                {allSurahs.map((s) => (
                  <option key={s.surahNumber} value={s.surahNumber}>
                    {toArabicIndicDigits(s.surahNumber)}. {s.surahName}
                  </option>
                ))}
              </select>
            )}

            {clampedRange.max > clampedRange.min && (
              <button
                type="button"
                onClick={handleRandomPageInRange}
                title="اختيار صفحة عشوائية من نطاق المقرر"
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#064E3B] px-3 py-2 text-xs sm:text-sm font-bold text-white hover:bg-[#053f30] transition-colors"
              >
                <Shuffle className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">وجه عشوائي</span>
              </button>
            )}
          </div>
        </div>
      </footer>

      {/* نافذة التفاعل مع الآية المختارة */}
      {selectedAyah && (
        <AyahNoteSheet
          ayah={selectedAyah}
          pageNumber={currentPage}
          trackType={trackType}
          targetRange={targetRange}
          existingNotes={selectedAyahNotes}
          isReadOnly={isReadOnly}
          onClose={() => setSelectedAyah(null)}
          onSaveNote={handleSaveAyahNote}
          onDeleteNote={onDeleteNote}
          onAdjustTargetRange={onAdjustTargetRange}
        />
      )}
    </div>
  );
};
