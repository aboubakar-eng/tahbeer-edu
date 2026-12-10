/**
 * Quran Physical Layout Data & Coordinates
 * Loaded from King Fahd Complex 15-line Madinah Mushaf dataset.
 */
import rawLayout from './quranLayout.json';

export interface VerseLayoutEntry {
  p: number;      // Page (1 - 604)
  sl: number;     // Start Line on page (1 - 15)
  el: number;     // End Line on page (1 - 15)
  lines: number[]; // All lines touched by this verse on the page
}

export const QURAN_LAYOUT: Record<string, VerseLayoutEntry> = rawLayout as Record<string, VerseLayoutEntry>;

/**
 * Header and Basmalah lines for each surah start in the physical Mushaf.
 * - Surah 1 (Al-Fatiha): Header is Line 1, Ayah 1 (Basmalah) is Line 2.
 * - Surah 9 (At-Tawbah): Header is Line 1, Ayah 1 is Line 2 (No Basmalah).
 * - All other 112 surahs: Header and Basmalah precede Ayah 1 (sl - 2, sl - 1).
 */
export function getSurahHeaderLines(surah: number): { page: number; lines: number[] } | undefined {
  const ayah1 = QURAN_LAYOUT[`${surah}:1`];
  if (!ayah1) return undefined;

  if (surah === 1 || surah === 9) {
    return { page: ayah1.p, lines: [1] };
  }

  const sl = ayah1.sl;
  const lines: number[] = [];
  if (sl >= 3) {
    lines.push(sl - 2, sl - 1);
  } else if (sl === 2) {
    lines.push(1);
  }

  return { page: ayah1.p, lines };
}

/**
 * Returns physical layout entry for given surah and ayah.
 */
export function getAyahLayout(surah: number, ayah: number): VerseLayoutEntry | undefined {
  return QURAN_LAYOUT[`${surah}:${ayah}`];
}
