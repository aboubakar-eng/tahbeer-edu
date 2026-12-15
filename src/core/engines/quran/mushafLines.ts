/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Madinah Mushaf 15-Line Layout & Physical Line Counting Engine
 * Calculates exact physical line counts, ayah coordinates, and passage text formatting.
 */

import {
  QURAN_SURAHS,
  getSurahByNumber,
  LINES_PER_PAGE,
} from '../../../data/quranMetadata';
import {
  getAyahLayout,
  getSurahHeaderLines,
} from '../../../data/quranLayout';

export interface AyahCoordinate {
  surah: number;
  ayah: number;
  page: number;
  line: number; // 1 to 15
}

/**
 * Returns physical page and line coordinate for any given Ayah
 * in the 15-line Madinah Mushaf.
 */
export function getAyahCoordinate(surahNumber: number, ayahNumber: number): AyahCoordinate {
  const layout = getAyahLayout(surahNumber, ayahNumber);
  if (layout) {
    return {
      surah: surahNumber,
      ayah: ayahNumber,
      page: layout.p,
      line: layout.sl,
    };
  }

  // Fallback to metadata if ayah layout is missing
  const surah = getSurahByNumber(surahNumber) || QURAN_SURAHS[0];
  const safeAyah = Math.max(1, Math.min(surah.numberOfAyahs, ayahNumber));
  return {
    surah: surah.number,
    ayah: safeAyah,
    page: surah.startPage,
    line: 1,
  };
}

/**
 * Calculates the exact physical line count between two Ayah coordinates
 * using the unique lines Set algorithm.
 * Automatically accounts for:
 * 1. Physical text lines occupied by each verse.
 * 2. Surah header and Basmalah lines whenever a surah starts at Ayah 1.
 */
export function calculateLinesBetween(
  fromSurah: number,
  fromAyah: number,
  toSurah: number,
  toAyah: number
): number {
  if (
    fromSurah > toSurah ||
    (fromSurah === toSurah && fromAyah > toAyah)
  ) {
    // Reverse order correction
    return calculateLinesBetween(toSurah, toAyah, fromSurah, fromAyah);
  }

  // Fast path: identical ayah
  if (fromSurah === toSurah && fromAyah === toAyah) {
    const layout = getAyahLayout(fromSurah, fromAyah);
    if (!layout) return 1;
    if (fromAyah === 1) {
      const header = getSurahHeaderLines(fromSurah);
      const linesSet = new Set<string>();
      header?.lines.forEach((ln) => linesSet.add(`${header.page}_${ln}`));
      layout.lines.forEach((ln) => linesSet.add(`${layout.p}_${ln}`));
      return Math.max(1, linesSet.size);
    }
    return Math.max(1, layout.lines.length);
  }

  const linesSet = new Set<string>();

  // Iterate from fromSurah:fromAyah to toSurah:toAyah
  let curS = fromSurah;
  let curA = fromAyah;

  while (true) {
    const surahMeta = getSurahByNumber(curS);
    if (!surahMeta) break;

    // If starting or crossing into Ayah 1, account for physical header & basmalah
    if (curA === 1) {
      const header = getSurahHeaderLines(curS);
      if (header) {
        header.lines.forEach((ln) => linesSet.add(`${header.page}_${ln}`));
      }
    }

    const layout = getAyahLayout(curS, curA);
    if (layout) {
      layout.lines.forEach((ln) => linesSet.add(`${layout.p}_${ln}`));
    }

    if (curS === toSurah && curA === toAyah) {
      break;
    }

    // Advance to next ayah
    if (curA < surahMeta.numberOfAyahs) {
      curA++;
    } else {
      if (curS < 114) {
        curS++;
        curA = 1;
      } else {
        break;
      }
    }
  }

  return Math.max(1, linesSet.size);
}

/**
 * Converts lines count to Mushaf pages (15 lines = 1 page).
 */
export function linesToPages(lines: number): number {
  return Number((lines / LINES_PER_PAGE).toFixed(2));
}

/**
 * Converts Mushaf pages (including fractional pages like 0.25, 0.5, 1.5, 5) to lines (15 lines = 1 page).
 * Notably 0.5 page -> Math.round(7.5) = 8 lines (half page in 15-line Madinah Mushaf).
 */
export function pagesToLines(pages: number): number {
  if (!Number.isFinite(pages) || pages <= 0) return LINES_PER_PAGE;
  return Math.max(1, Math.round(pages * LINES_PER_PAGE));
}

/**
 * Normalizes Arabic-Indic/Persian numerals and comma decimal separators before parsing a decimal input.
 * Supports values like "0.5", ".5", "0,5", "٠.٥", "٠،٥".
 */
export function parseArabicDecimalInput(raw: string): number {
  if (!raw) return NaN;
  const normalized = raw
    .trim()
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0))
    .replace(/[٫،,]/g, '.');
  return parseFloat(normalized);
}

/**
 * Converts a Mushaf line count to a clean teacher-friendly page display value so standard
 * rounded fractions round-trip cleanly (e.g. 8 lines -> 0.5, 23 lines -> 1.5, 4 lines -> 0.25, 11 lines -> 0.75)
 * instead of displaying 0.53 or 1.53 in curriculum setup inputs.
 */
export function linesToFriendlyPages(lines: number): number {
  if (!Number.isFinite(lines) || lines <= 0) return 0;
  const safeLines = Math.round(lines);
  const whole = Math.floor(safeLines / LINES_PER_PAGE);
  const rem = safeLines % LINES_PER_PAGE;
  if (rem === 0) return whole;
  if (rem === 8) return Number((whole + 0.5).toFixed(2));
  if (rem === 4) return Number((whole + 0.25).toFixed(2));
  if (rem === 11) return Number((whole + 0.75).toFixed(2));
  return linesToPages(safeLines);
}

/**
 * Returns the next contiguous Ayah in the Quran according to direction:
 * 'forward' = تصاعدي: من الفاتحة إلى الناس (سورة 1 إلى 114)
 * 'backward' = تنازلي: من الناس إلى الفاتحة (سورة 114 إلى 1)
 */
export function getNextAyah(
  surahNumber: number,
  ayahNumber: number,
  direction: 'forward' | 'backward' = 'forward'
): { surah: number; ayah: number } {
  const currentSurah = getSurahByNumber(surahNumber);
  if (!currentSurah) return { surah: 1, ayah: 1 };

  if (ayahNumber < currentSurah.numberOfAyahs) {
    return { surah: surahNumber, ayah: ayahNumber + 1 };
  }

  // Current surah finished -> advance to next surah based on direction
  if (direction === 'backward') {
    if (surahNumber > 1) {
      return { surah: surahNumber - 1, ayah: 1 };
    }
    // Wrap around to Surah 114 (An-Nas)
    return { surah: 114, ayah: 1 };
  } else {
    if (surahNumber < 114) {
      return { surah: surahNumber + 1, ayah: 1 };
    }
    // Wrap around to Surah 1 (Al-Fatiha)
    return { surah: 1, ayah: 1 };
  }
}

/**
 * Returns a human-friendly Arabic text for a Quran passage.
 */
export function formatQuranSegmentText(
  fromSurah: number,
  fromAyah: number,
  toSurah: number,
  toAyah: number
): string {
  const surah1 = getSurahByNumber(fromSurah)?.name || `سورة ${fromSurah}`;
  const surah2 = getSurahByNumber(toSurah)?.name || `سورة ${toSurah}`;

  if (fromSurah === toSurah) {
    if (fromAyah === toAyah) {
      return `سورة ${surah1} (آية ${fromAyah})`;
    }
    return `سورة ${surah1} (${fromAyah} - ${toAyah})`;
  }

  return `من ${surah1} (${fromAyah}) إلى ${surah2} (${toAyah})`;
}

const FULL_SURAH_LINES_CACHE = new Map<number, number>();

function getFullSurahLinesCached(surahNumber: number): number {
  const cached = FULL_SURAH_LINES_CACHE.get(surahNumber);
  if (cached !== undefined) return cached;
  const meta = getSurahByNumber(surahNumber);
  if (!meta) return 0;
  const lines = calculateLinesBetween(surahNumber, 1, surahNumber, meta.numberOfAyahs);
  FULL_SURAH_LINES_CACHE.set(surahNumber, lines);
  return lines;
}

/**
 * Calculates continuous recited lines between two points taking into account progression direction.
 */
export function calculateSegmentLines(
  startSurah: number,
  startAyah: number,
  currSurah: number,
  currAyah: number,
  _direction: 'forward' | 'backward' = 'forward'
): number {
  if (startSurah === currSurah) {
    const minAyah = Math.min(startAyah, currAyah);
    const maxAyah = Math.max(startAyah, currAyah);
    return calculateLinesBetween(startSurah, minAyah, startSurah, maxAyah);
  }

  if (startSurah < currSurah) {
    return calculateLinesBetween(startSurah, startAyah, currSurah, currAyah);
  }

  // Descending direction across surahs (e.g. 114:1 -> 112:4):
  // Student recited startSurah from startAyah to end of startSurah,
  // then intermediate surahs in full, then currSurah from 1 to currAyah.
  const startMeta = getSurahByNumber(startSurah);
  const linesInStart =
    startAyah <= 1
      ? getFullSurahLinesCached(startSurah)
      : startMeta
        ? calculateLinesBetween(startSurah, startAyah, startSurah, startMeta.numberOfAyahs)
        : 15;

  let intermediateLines = 0;
  for (let s = startSurah - 1; s > currSurah; s--) {
    intermediateLines += getFullSurahLinesCached(s);
  }

  const linesInCurr = calculateLinesBetween(currSurah, 1, currSurah, currAyah);
  return Math.max(1, linesInStart + intermediateLines + linesInCurr);
}
