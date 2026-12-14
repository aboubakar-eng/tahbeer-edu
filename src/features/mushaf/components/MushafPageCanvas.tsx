/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * @module src/features/mushaf/components/MushafPageCanvas
 * مكون عرض صفحة المصحف العثماني بنمط مصحف المدينة المتصل (RTL) مع تظليل نطاق المقرر وألوان الملاحظات.
 */

import React, { useMemo } from 'react';
import {
  BASMALAH_TEXT,
  formatAyahInlineParts,
  getDominantNoteType,
  groupPageAyahsBySurah,
  isAyahInTargetRange,
  toArabicIndicDigits,
} from '../engine/mushafEngine';
import type {
  MushafAyah,
  MushafNoteItem,
  MushafNoteType,
  MushafPageData,
  MushafTargetRange,
  MushafThemeMode,
} from '../types';

export type MushafFontSizeLevel = 0 | 1 | 2 | 3 | 4;

interface MushafPageCanvasProps {
  page: MushafPageData;
  theme: MushafThemeMode;
  fontSizeLevel: MushafFontSizeLevel;
  targetRange?: MushafTargetRange | null;
  notes: MushafNoteItem[];
  onSelectAyah: (ayah: MushafAyah) => void;
}

const FONT_SIZE_CLASSES: Record<MushafFontSizeLevel, string> = {
  0: 'text-[19px] sm:text-[21px] leading-[2.4]',
  1: 'text-[22px] sm:text-[25px] leading-[2.45]',
  2: 'text-[25px] sm:text-[29px] leading-[2.5]',
  3: 'text-[29px] sm:text-[33px] leading-[2.55]',
  4: 'text-[33px] sm:text-[38px] leading-[2.6]',
};

const THEME_STYLES: Record<
  MushafThemeMode,
  {
    outerFrame: string;
    innerBorder: string;
    headerBar: string;
    headerText: string;
    surahBanner: string;
    surahBannerText: string;
    basmalahText: string;
    ayahText: string;
    ayahHover: string;
    ayahMarker: string;
    targetHighlight: string;
    targetBoundaryPill: string;
    footerBar: string;
  }
> = {
  warm: {
    outerFrame: 'bg-[#FAF5EA] border-[#D9C7A3] shadow-[0_8px_32px_rgba(20,69,53,0.08)]',
    innerBorder: 'border-[#E5D5B5]',
    headerBar: 'border-b border-[#E5D5B5] text-[#5C4B32]',
    headerText: 'text-[#144535]',
    surahBanner:
      'bg-gradient-to-l from-[#144535]/10 via-[#C5A46D]/18 to-[#144535]/10 border border-[#C5A46D]/60',
    surahBannerText: 'text-[#144535]',
    basmalahText: 'text-[#1E3A2F]',
    ayahText: 'text-[#1F1A14]',
    ayahHover: 'hover:bg-[#E7DCC4]/60',
    ayahMarker: 'text-[#064E3B]',
    targetHighlight: 'bg-emerald-800/[0.10] border-b-2 border-emerald-700/40',
    targetBoundaryPill: 'bg-[#064E3B] text-[#FAF9F6]',
    footerBar: 'border-t border-[#E5D5B5] text-[#6B5A40]',
  },
  light: {
    outerFrame: 'bg-white border-slate-200 shadow-sm',
    innerBorder: 'border-slate-100',
    headerBar: 'border-b border-slate-200 text-slate-600',
    headerText: 'text-[#064E3B]',
    surahBanner:
      'bg-gradient-to-l from-emerald-50 via-amber-50/70 to-emerald-50 border border-emerald-200/80',
    surahBannerText: 'text-[#064E3B]',
    basmalahText: 'text-slate-800',
    ayahText: 'text-slate-900',
    ayahHover: 'hover:bg-slate-100/90',
    ayahMarker: 'text-emerald-700',
    targetHighlight: 'bg-emerald-500/[0.11] border-b-2 border-emerald-600/40',
    targetBoundaryPill: 'bg-emerald-700 text-white',
    footerBar: 'border-t border-slate-200 text-slate-500',
  },
  dark: {
    outerFrame: 'bg-[#111827] border-slate-700/80 shadow-xl',
    innerBorder: 'border-slate-800',
    headerBar: 'border-b border-slate-800 text-slate-400',
    headerText: 'text-emerald-300',
    surahBanner:
      'bg-gradient-to-l from-emerald-950/80 via-[#C5A46D]/15 to-emerald-950/80 border border-emerald-700/50',
    surahBannerText: 'text-emerald-200',
    basmalahText: 'text-amber-100/90',
    ayahText: 'text-slate-100',
    ayahHover: 'hover:bg-slate-800/80',
    ayahMarker: 'text-amber-300/90',
    targetHighlight: 'bg-emerald-400/[0.15] border-b-2 border-emerald-400/50',
    targetBoundaryPill: 'bg-emerald-500 text-slate-950',
    footerBar: 'border-t border-slate-800 text-slate-400',
  },
};

function getNoteHighlightClass(type: MushafNoteType, theme: MushafThemeMode): string {
  if (theme === 'dark') {
    if (type === 'error') return 'bg-rose-500/25 border-b-2 border-rose-400 text-rose-50';
    if (type === 'hesitation') return 'bg-violet-500/25 border-b-2 border-violet-400 text-violet-50';
    return 'bg-sky-500/25 border-b-2 border-sky-400 text-sky-50';
  }
  if (type === 'error') return 'bg-rose-200/75 border-b-2 border-rose-500';
  if (type === 'hesitation') return 'bg-violet-200/75 border-b-2 border-violet-500';
  return 'bg-sky-200/75 border-b-2 border-sky-500';
}

function getNoteDotClass(type: MushafNoteType): string {
  if (type === 'error') return 'bg-rose-600 text-white';
  if (type === 'hesitation') return 'bg-violet-600 text-white';
  return 'bg-sky-600 text-white';
}

export const MushafPageCanvas: React.FC<MushafPageCanvasProps> = ({
  page,
  theme,
  fontSizeLevel,
  targetRange,
  notes,
  onSelectAyah,
}) => {
  const styles = THEME_STYLES[theme];
  const surahGroups = useMemo(() => groupPageAyahsBySurah(page), [page]);

  const notesByAyahKey = useMemo(() => {
    const map = new Map<string, MushafNoteItem[]>();
    for (const note of notes) {
      const key = `${note.surahNumber}:${note.ayah}`;
      const existing = map.get(key);
      if (existing) {
        existing.push(note);
      } else {
        map.set(key, [note]);
      }
    }
    return map;
  }, [notes]);

  return (
    <div
      dir="rtl"
      data-tour="mushaf-page-canvas"
      className={`mx-auto w-full max-w-[760px] rounded-2xl border p-2.5 sm:p-4 transition-colors duration-200 ${styles.outerFrame}`}
    >
      <div className={`rounded-xl border px-3 py-3 sm:px-7 sm:py-5 ${styles.innerBorder}`}>
        {/* ترويسة الصفحة */}
        <div
          className={`mb-4 flex items-center justify-between pb-2.5 text-xs sm:text-sm font-medium ${styles.headerBar}`}
        >
          <span className={`font-semibold ${styles.headerText}`}>
            {page.surahHeader}
          </span>
          <span className="tabular-nums opacity-85">
            الجزء {toArabicIndicDigits(page.juzNumber)}
          </span>
        </div>

        {/* مجموعات السور داخل الصفحة */}
        <div className="space-y-4">
          {surahGroups.map((group, groupIdx) => (
            <section key={`${group.surahNumber}-${groupIdx}`} className="space-y-2.5">
              {group.startsAtAyahOne && (
                <div
                  className={`flex items-center justify-center rounded-xl px-4 py-2 text-center ${styles.surahBanner}`}
                >
                  <h3
                    className={`font-['Amiri',serif] text-xl sm:text-2xl font-bold tracking-wide ${styles.surahBannerText}`}
                  >
                    {group.surahName}
                  </h3>
                </div>
              )}

              {group.showBasmalah && (
                <p
                  className={`text-center font-['Amiri',serif] text-xl sm:text-2xl leading-[2.1] select-none ${styles.basmalahText}`}
                >
                  {BASMALAH_TEXT}
                </p>
              )}

              <p
                dir="rtl"
                className={`font-['Amiri',serif] text-justify [text-align-last:center] [word-spacing:0.1em] ${FONT_SIZE_CLASSES[fontSizeLevel]} ${styles.ayahText}`}
              >
                {group.ayahs.map((ayah) => {
                  const key = `${ayah.surahNumber}:${ayah.ayahNumber}`;
                  const ayahNotes = notesByAyahKey.get(key) || [];
                  const dominantType = getDominantNoteType(ayahNotes);
                  const inTarget = isAyahInTargetRange(ayah.surahNumber, ayah.ayahNumber, targetRange);
                  const isTargetStart = Boolean(
                    targetRange &&
                      ayah.surahNumber === targetRange.fromSurah &&
                      ayah.ayahNumber === targetRange.fromAyah,
                  );
                  const isTargetEnd = Boolean(
                    targetRange &&
                      ayah.surahNumber === targetRange.toSurah &&
                      ayah.ayahNumber === targetRange.toAyah,
                  );

                  const { bodyText, lastWordWithMarker } = formatAyahInlineParts(ayah);

                  const highlightClass = dominantType
                    ? getNoteHighlightClass(dominantType, theme)
                    : inTarget
                      ? styles.targetHighlight
                      : styles.ayahHover;

                  return (
                    <React.Fragment key={key}>
                      {isTargetStart && (
                        <span
                          className={`mx-1 inline-flex align-middle rounded-md px-1.5 py-0.5 font-sans text-[10px] font-bold leading-none select-none ${styles.targetBoundaryPill}`}
                        >
                          بداية المقرر
                        </span>
                      )}

                      <span
                        role="button"
                        tabIndex={0}
                        onClick={() => onSelectAyah(ayah)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            onSelectAyah(ayah);
                          }
                        }}
                        title={`${ayah.surah} — آية ${ayah.ayahNumber}${inTarget ? ' (ضمن مقرر اليوم)' : ''}`}
                        className={`cursor-pointer rounded-md px-1 py-0.5 transition-colors duration-150 box-decoration-clone [-webkit-box-decoration-break:clone] focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 ${highlightClass}`}
                      >
                        {bodyText ? `${bodyText} ` : ''}
                        <span className="whitespace-nowrap">
                          {lastWordWithMarker.split('\u00A0')[0]}
                          {'\u00A0'}
                          <span className={`font-normal ${styles.ayahMarker}`}>
                            {lastWordWithMarker.split('\u00A0')[1]}
                          </span>
                        </span>
                        {dominantType && ayahNotes.length > 0 && (
                          <span
                            className={`ms-1 inline-flex h-4 min-w-[16px] items-center justify-center rounded-full px-1 align-super font-sans text-[10px] font-bold leading-none tabular-nums ${getNoteDotClass(dominantType)}`}
                          >
                            {toArabicIndicDigits(ayahNotes.length)}
                          </span>
                        )}
                      </span>{' '}

                      {isTargetEnd && (
                        <span
                          className={`mx-1 inline-flex align-middle rounded-md px-1.5 py-0.5 font-sans text-[10px] font-bold leading-none select-none ${styles.targetBoundaryPill}`}
                        >
                          نهاية المقرر
                        </span>
                      )}
                    </React.Fragment>
                  );
                })}
              </p>
            </section>
          ))}
        </div>

        {/* تذييل الصفحة */}
        <div
          className={`mt-5 flex items-center justify-center pt-2.5 text-xs sm:text-sm font-medium tabular-nums ${styles.footerBar}`}
        >
          <span>— {toArabicIndicDigits(page.pageNumber)} —</span>
        </div>
      </div>
    </div>
  );
};
