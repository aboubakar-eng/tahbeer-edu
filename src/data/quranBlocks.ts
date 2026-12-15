import { QuranBlock } from '../types';
import { getSurahByNumber, estimatePageForAyah } from './quranMetadata';

/**
 * Standard Ajza' (30 Parts) of the Holy Quran
 * Each Juz is roughly 20 pages in the Madinah 15-line Mushaf.
 */
export const QURAN_AJZAA: QuranBlock[] = [
  {
    id: 'juz-1',
    name: 'الجزء الأول (الم)',
    type: 'juz',
    juzNumber: 1,
    startSurah: 1,
    startAyah: 1,
    startPage: 1,
    endSurah: 2,
    endAyah: 141,
    endPage: 21,
    totalPages: 21,
  },
  {
    id: 'juz-2',
    name: 'الجزء الثاني (سيقول)',
    type: 'juz',
    juzNumber: 2,
    startSurah: 2,
    startAyah: 142,
    startPage: 22,
    endSurah: 2,
    endAyah: 252,
    endPage: 41,
    totalPages: 20,
  },
  {
    id: 'juz-3',
    name: 'الجزء الثالث (تلك الرسل)',
    type: 'juz',
    juzNumber: 3,
    startSurah: 2,
    startAyah: 253,
    startPage: 42,
    endSurah: 3,
    endAyah: 92,
    endPage: 61,
    totalPages: 20,
  },
  {
    id: 'juz-4',
    name: 'الجزء الرابع (لن تنالوا)',
    type: 'juz',
    juzNumber: 4,
    startSurah: 3,
    startAyah: 93,
    startPage: 62,
    endSurah: 4,
    endAyah: 23,
    endPage: 81,
    totalPages: 20,
  },
  {
    id: 'juz-5',
    name: 'الجزء الخامس (والمحصنات)',
    type: 'juz',
    juzNumber: 5,
    startSurah: 4,
    startAyah: 24,
    startPage: 82,
    endSurah: 4,
    endAyah: 147,
    endPage: 101,
    totalPages: 20,
  },
  {
    id: 'juz-6',
    name: 'الجزء السادس (لا يحب الله)',
    type: 'juz',
    juzNumber: 6,
    startSurah: 4,
    startAyah: 148,
    startPage: 102,
    endSurah: 5,
    endAyah: 81,
    endPage: 121,
    totalPages: 20,
  },
  {
    id: 'juz-7',
    name: 'الجزء السابع (وإذا سمعوا)',
    type: 'juz',
    juzNumber: 7,
    startSurah: 5,
    startAyah: 82,
    startPage: 122,
    endSurah: 6,
    endAyah: 110,
    endPage: 141,
    totalPages: 20,
  },
  {
    id: 'juz-8',
    name: 'الجزء الثامن (ولو أننا)',
    type: 'juz',
    juzNumber: 8,
    startSurah: 6,
    startAyah: 111,
    startPage: 142,
    endSurah: 7,
    endAyah: 87,
    endPage: 161,
    totalPages: 20,
  },
  {
    id: 'juz-9',
    name: 'الجزء التاسع (قال الملأ)',
    type: 'juz',
    juzNumber: 9,
    startSurah: 7,
    startAyah: 88,
    startPage: 162,
    endSurah: 8,
    endAyah: 40,
    endPage: 181,
    totalPages: 20,
  },
  {
    id: 'juz-10',
    name: 'الجزء العاشر (واعلموا)',
    type: 'juz',
    juzNumber: 10,
    startSurah: 8,
    startAyah: 41,
    startPage: 182,
    endSurah: 9,
    endAyah: 92,
    endPage: 201,
    totalPages: 20,
  },
  {
    id: 'juz-11',
    name: 'الجزء الحادي عشر (يعتذرون)',
    type: 'juz',
    juzNumber: 11,
    startSurah: 9,
    startAyah: 93,
    startPage: 202,
    endSurah: 11,
    endAyah: 5,
    endPage: 221,
    totalPages: 20,
  },
  {
    id: 'juz-12',
    name: 'الجزء الثاني عشر (وما من دابة)',
    type: 'juz',
    juzNumber: 12,
    startSurah: 11,
    startAyah: 6,
    startPage: 222,
    endSurah: 12,
    endAyah: 52,
    endPage: 241,
    totalPages: 20,
  },
  {
    id: 'juz-13',
    name: 'الجزء الثالث عشر (وما أبرئ)',
    type: 'juz',
    juzNumber: 13,
    startSurah: 12,
    startAyah: 53,
    startPage: 242,
    endSurah: 14,
    endAyah: 52,
    endPage: 261,
    totalPages: 20,
  },
  {
    id: 'juz-14',
    name: 'الجزء الرابع عشر (ربما)',
    type: 'juz',
    juzNumber: 14,
    startSurah: 15,
    startAyah: 1,
    startPage: 262,
    endSurah: 16,
    endAyah: 128,
    endPage: 281,
    totalPages: 20,
  },
  {
    id: 'juz-15',
    name: 'الجزء الخامس عشر (سبحان الذي)',
    type: 'juz',
    juzNumber: 15,
    startSurah: 17,
    startAyah: 1,
    startPage: 282,
    endSurah: 18,
    endAyah: 74,
    endPage: 301,
    totalPages: 20,
  },
  {
    id: 'juz-16',
    name: 'الجزء السادس عشر (قال ألم)',
    type: 'juz',
    juzNumber: 16,
    startSurah: 18,
    startAyah: 75,
    startPage: 302,
    endSurah: 20,
    endAyah: 135,
    endPage: 321,
    totalPages: 20,
  },
  {
    id: 'juz-17',
    name: 'الجزء السابع عشر (اقترب للناس)',
    type: 'juz',
    juzNumber: 17,
    startSurah: 21,
    startAyah: 1,
    startPage: 322,
    endSurah: 22,
    endAyah: 78,
    endPage: 341,
    totalPages: 20,
  },
  {
    id: 'juz-18',
    name: 'الجزء الثامن عشر (قد أفلح)',
    type: 'juz',
    juzNumber: 18,
    startSurah: 23,
    startAyah: 1,
    startPage: 342,
    endSurah: 25,
    endAyah: 20,
    endPage: 361,
    totalPages: 20,
  },
  {
    id: 'juz-19',
    name: 'الجزء التاسع عشر (وقال الذين)',
    type: 'juz',
    juzNumber: 19,
    startSurah: 25,
    startAyah: 21,
    startPage: 362,
    endSurah: 27,
    endAyah: 55,
    endPage: 381,
    totalPages: 20,
  },
  {
    id: 'juz-20',
    name: 'الجزء العشرون (فما كان جواب)',
    type: 'juz',
    juzNumber: 20,
    startSurah: 27,
    startAyah: 56,
    startPage: 382,
    endSurah: 29,
    endAyah: 45,
    endPage: 401,
    totalPages: 20,
  },
  {
    id: 'juz-21',
    name: 'الجزء الحادي والعشرون (ولا تجادلوا)',
    type: 'juz',
    juzNumber: 21,
    startSurah: 29,
    startAyah: 46,
    startPage: 402,
    endSurah: 33,
    endAyah: 30,
    endPage: 421,
    totalPages: 20,
  },
  {
    id: 'juz-22',
    name: 'الجزء الثاني والعشرون (ومن يقنت)',
    type: 'juz',
    juzNumber: 22,
    startSurah: 33,
    startAyah: 31,
    startPage: 422,
    endSurah: 36,
    endAyah: 27,
    endPage: 441,
    totalPages: 20,
  },
  {
    id: 'juz-23',
    name: 'الجزء الثالث والعشرون (وما أنزلنا)',
    type: 'juz',
    juzNumber: 23,
    startSurah: 36,
    startAyah: 28,
    startPage: 442,
    endSurah: 39,
    endAyah: 31,
    endPage: 461,
    totalPages: 20,
  },
  {
    id: 'juz-24',
    name: 'الجزء الرابع والعشرون (فمن أظلم)',
    type: 'juz',
    juzNumber: 24,
    startSurah: 39,
    startAyah: 32,
    startPage: 462,
    endSurah: 41,
    endAyah: 46,
    endPage: 481,
    totalPages: 20,
  },
  {
    id: 'juz-25',
    name: 'الجزء الخامس والعشرون (إليه يرد)',
    type: 'juz',
    juzNumber: 25,
    startSurah: 41,
    startAyah: 47,
    startPage: 482,
    endSurah: 45,
    endAyah: 37,
    endPage: 501,
    totalPages: 20,
  },
  {
    id: 'juz-26',
    name: 'الجزء السادس والعشرون (حم)',
    type: 'juz',
    juzNumber: 26,
    startSurah: 46,
    startAyah: 1,
    startPage: 502,
    endSurah: 51,
    endAyah: 30,
    endPage: 521,
    totalPages: 20,
  },
  {
    id: 'juz-27',
    name: 'الجزء السابع والعشرون (قال فما خطبكم)',
    type: 'juz',
    juzNumber: 27,
    startSurah: 51,
    startAyah: 31,
    startPage: 522,
    endSurah: 57,
    endAyah: 29,
    endPage: 541,
    totalPages: 20,
  },
  {
    id: 'juz-28',
    name: 'الجزء الثامن والعشرون (قد سمع)',
    type: 'juz',
    juzNumber: 28,
    startSurah: 58,
    startAyah: 1,
    startPage: 542,
    endSurah: 66,
    endAyah: 12,
    endPage: 561,
    totalPages: 20,
  },
  {
    id: 'juz-29',
    name: 'الجزء التاسع والعشرون (تبارك)',
    type: 'juz',
    juzNumber: 29,
    startSurah: 67,
    startAyah: 1,
    startPage: 562,
    endSurah: 77,
    endAyah: 50,
    endPage: 581,
    totalPages: 20,
  },
  {
    id: 'juz-30',
    name: 'الجزء الثلاثون (عمّ)',
    type: 'juz',
    juzNumber: 30,
    startSurah: 78,
    startAyah: 1,
    startPage: 582,
    endSurah: 114,
    endAyah: 6,
    endPage: 604,
    totalPages: 23,
  },
];

/**
 * Canonical 60 Ahzab / Half-Juz specifications:
 * [hizbNumber, juzNumber, startSurah, startAyah, endSurah, endAyah, startPage, endPage, totalPages]
 *
 * Follows the official King Fahd Madinah Mushaf 60-Hizb division by exact Surah & Ayah,
 * with agreed whole-surah alignment on Hizbs 51–53 (الأحقاف–محمد، الفتح–ق، الذاريات–القمر)
 * so the final 5 Ajza' (Hizbs 51–60) are 100% whole-surah blocks without mid-surah splits.
 */
type CanonicalHizbSpec = readonly [
  hizbNumber: number,
  juzNumber: number,
  startSurah: number,
  startAyah: number,
  endSurah: number,
  endAyah: number,
  startPage: number,
  endPage: number,
  totalPages: number,
];

const CANONICAL_HIZB_SPECS: readonly CanonicalHizbSpec[] = [
  // الجزء 1
  [1, 1, 1, 1, 2, 74, 1, 11, 9.7],
  [2, 1, 2, 75, 2, 141, 11, 21, 10.3],
  // الجزء 2
  [3, 2, 2, 142, 2, 202, 22, 31, 10],
  [4, 2, 2, 203, 2, 252, 32, 41, 10],
  // الجزء 3
  [5, 3, 2, 253, 3, 14, 42, 51, 9.8],
  [6, 3, 3, 15, 3, 92, 51, 62, 10.4],
  // الجزء 4
  [7, 4, 3, 93, 3, 170, 62, 72, 10.6],
  [8, 4, 3, 171, 4, 23, 72, 81, 9.4],
  // الجزء 5
  [9, 5, 4, 24, 4, 87, 82, 92, 10.1],
  [10, 5, 4, 88, 4, 147, 92, 101, 9.9],
  // الجزء 6
  [11, 6, 4, 148, 5, 26, 102, 112, 10.3],
  [12, 6, 5, 27, 5, 81, 112, 121, 9.3],
  // الجزء 7
  [13, 7, 5, 82, 6, 35, 121, 131, 10.5],
  [14, 7, 6, 36, 6, 110, 132, 141, 10],
  // الجزء 8
  [15, 8, 6, 111, 6, 165, 142, 150, 9],
  [16, 8, 7, 1, 7, 87, 151, 161, 11],
  // الجزء 9
  [17, 9, 7, 88, 7, 170, 162, 172, 11],
  [18, 9, 7, 171, 8, 40, 173, 181, 9],
  // الجزء 10
  [19, 10, 8, 41, 9, 33, 182, 192, 10.3],
  [20, 10, 9, 34, 9, 92, 192, 201, 9.7],
  // الجزء 11
  [21, 11, 9, 93, 10, 25, 201, 211, 10.2],
  [22, 11, 10, 26, 11, 5, 212, 221, 10],
  // الجزء 12
  [23, 12, 11, 6, 11, 83, 222, 231, 9.2],
  [24, 12, 11, 84, 12, 52, 231, 241, 10.9],
  // الجزء 13
  [25, 13, 12, 53, 13, 18, 242, 251, 10],
  [26, 13, 13, 19, 14, 52, 252, 261, 10],
  // الجزء 14
  [27, 14, 15, 1, 16, 50, 262, 272, 10.7],
  [28, 14, 16, 51, 16, 128, 272, 281, 9.3],
  // الجزء 15
  [29, 15, 17, 1, 17, 98, 282, 292, 10.3],
  [30, 15, 17, 99, 18, 74, 292, 301, 9.7],
  // الجزء 16
  [31, 16, 18, 75, 19, 98, 302, 312, 10.3],
  [32, 16, 20, 1, 20, 135, 312, 321, 9.7],
  // الجزء 17
  [33, 17, 21, 1, 21, 112, 322, 331, 10],
  [34, 17, 22, 1, 22, 78, 332, 341, 10],
  // الجزء 18
  [35, 18, 23, 1, 24, 20, 342, 351, 10],
  [36, 18, 24, 21, 25, 20, 352, 361, 10],
  // الجزء 19
  [37, 19, 25, 21, 26, 110, 362, 371, 10],
  [38, 19, 26, 111, 27, 55, 371, 381, 10.1],
  // الجزء 20
  [39, 20, 27, 56, 28, 50, 382, 391, 10],
  [40, 20, 28, 51, 29, 45, 392, 401, 10],
  // الجزء 21
  [41, 21, 29, 46, 31, 21, 402, 413, 11.3],
  [42, 21, 31, 22, 33, 30, 413, 421, 8.7],
  // الجزء 22
  [43, 22, 33, 31, 34, 23, 422, 431, 9.1],
  [44, 22, 34, 24, 36, 27, 431, 441, 10.9],
  // الجزء 23
  [45, 23, 36, 28, 37, 144, 442, 451, 9.7],
  [46, 23, 37, 145, 39, 31, 451, 461, 10.4],
  // الجزء 24
  [47, 24, 39, 32, 40, 40, 462, 471, 10],
  [48, 24, 40, 41, 41, 46, 472, 481, 10],
  // الجزء 25
  [49, 25, 41, 47, 43, 23, 482, 491, 9.1],
  [50, 25, 43, 24, 45, 37, 491, 502, 11.3],
  // الجزء 26 (سور كاملة: الأحقاف–محمد | الفتح–ق)
  [51, 26, 46, 1, 47, 38, 502, 510, 8.6],
  [52, 26, 48, 1, 50, 45, 511, 520, 9.7],
  // الجزء 27 (سور كاملة: الذاريات–القمر | الرحمن–الحديد)
  [53, 27, 51, 1, 54, 55, 520, 531, 10.5],
  [54, 27, 55, 1, 57, 29, 531, 541, 10.7],
  // الجزء 28 (قد سمع)
  [55, 28, 58, 1, 61, 14, 542, 552, 11],
  [56, 28, 62, 1, 66, 12, 553, 561, 9],
  // الجزء 29 (تبارك)
  [57, 29, 67, 1, 71, 28, 562, 571, 10],
  [58, 29, 72, 1, 77, 50, 572, 581, 10],
  // الجزء 30 (عمّ)
  [59, 30, 78, 1, 86, 17, 582, 591, 10],
  [60, 30, 87, 1, 114, 6, 591, 604, 13],
] as const;

function formatCanonicalRangeLabel(
  startSurah: number,
  startAyah: number,
  endSurah: number,
  endAyah: number,
  direction: 'forward' | 'backward' = 'forward',
): string {
  const sMeta = getSurahByNumber(startSurah);
  const eMeta = getSurahByNumber(endSurah);
  if (!sMeta || !eMeta) return '';

  if (startSurah === endSurah) {
    if (startAyah === 1 && endAyah === sMeta.numberOfAyahs) {
      return `سورة ${sMeta.name}`;
    }
    return `${sMeta.name} (${startAyah}–${endAyah})`;
  }

  const startPart = startAyah === 1 ? sMeta.name : `${sMeta.name} (${startAyah})`;
  const endPart = endAyah === eMeta.numberOfAyahs ? eMeta.name : `${eMeta.name} (${endAyah})`;

  return direction === 'backward' ? `${endPart} إلى ${startPart}` : `${startPart} إلى ${endPart}`;
}

function getCleanJuzTitle(juzNumber: number): string {
  if (juzNumber === 30) return 'عمّ';
  if (juzNumber === 29) return 'تبارك';
  if (juzNumber === 28) return 'قد سمع';
  const juz = QURAN_AJZAA.find((j) => j.juzNumber === juzNumber);
  return juz ? juz.name.replace(/\s*\([^)]*\)/g, '').trim() : `الجزء ${juzNumber}`;
}

/**
 * Common Half-Juz Blocks (أنصاف الأجزاء - 60 حزباً بالآية الدقيقة)
 * Built directly from CANONICAL_HIZB_SPECS with exact Surah & Ayah precision.
 */
export const ALL_HALF_JUZ_BLOCKS: QuranBlock[] = CANONICAL_HIZB_SPECS.map(
  ([hizbNumber, juzNumber, startSurah, startAyah, endSurah, endAyah, startPage, endPage, totalPages]) => {
    const isFirstHalf = hizbNumber % 2 === 1;
    const halfOrder = isFirstHalf ? 'الأول' : 'الثاني';
    const cleanJuzName = getCleanJuzTitle(juzNumber);
    const rangeLabel = formatCanonicalRangeLabel(startSurah, startAyah, endSurah, endAyah, 'forward');

    return {
      id: `half-${juzNumber}-${isFirstHalf ? 1 : 2}`,
      name: `نصف ${cleanJuzName} ${halfOrder} (${rangeLabel})`,
      type: 'half_juz',
      juzNumber,
      hizbNumber,
      startSurah,
      startAyah,
      startPage,
      endSurah,
      endAyah,
      endPage,
      totalPages,
    };
  },
);

export const POPULAR_HALF_JUZ_BLOCKS = ALL_HALF_JUZ_BLOCKS;

/**
 * Standard 60 Ahzab (الأحزاب الستون)
 */
export const ALL_AHZAB_BLOCKS: QuranBlock[] = CANONICAL_HIZB_SPECS.map(
  ([hizbNumber, juzNumber, startSurah, startAyah, endSurah, endAyah, startPage, endPage, totalPages]) => {
    const rangeLabel = formatCanonicalRangeLabel(startSurah, startAyah, endSurah, endAyah, 'forward');
    return {
      id: `hizb-${hizbNumber}`,
      name: `الحزب ${hizbNumber} (${rangeLabel})`,
      type: 'hizb',
      hizbNumber,
      juzNumber,
      startSurah,
      startAyah,
      startPage,
      endSurah,
      endAyah,
      endPage,
      totalPages,
    };
  },
);

const CANONICAL_BLOCK_MAP = new Map<string, QuranBlock>([
  ...QURAN_AJZAA.map((b) => [b.id, b] as const),
  ...ALL_HALF_JUZ_BLOCKS.map((b) => [b.id, b] as const),
  ...ALL_AHZAB_BLOCKS.map((b) => [b.id, b] as const),
]);

function compareAyahPos(s1: number, a1: number, s2: number, a2: number): number {
  if (s1 !== s2) return s1 - s2;
  return a1 - a2;
}

function isAyahInsideCanonicalBlock(block: QuranBlock, surah: number, ayah: number): boolean {
  const canon = CANONICAL_BLOCK_MAP.get(block.id) || block;
  const startS = Math.min(canon.startSurah, canon.endSurah);
  const endS = Math.max(canon.startSurah, canon.endSurah);
  const startA = canon.startSurah <= canon.endSurah ? canon.startAyah || 1 : canon.endAyah || 1;
  const endA =
    canon.startSurah <= canon.endSurah
      ? canon.endAyah || getSurahByNumber(endS)?.numberOfAyahs || 1
      : canon.startAyah || getSurahByNumber(endS)?.numberOfAyahs || 1;

  return (
    compareAyahPos(surah, ayah, startS, startA) >= 0 &&
    compareAyahPos(surah, ayah, endS, endA) <= 0
  );
}

/**
 * Resolves the directional start and end (Surah, Ayah) for a QuranBlock
 * based on whether the student reviews in ascending ('forward': Al-Fatihah -> An-Nas)
 * or descending ('backward': An-Nas -> Al-Fatihah) order.
 */
export function getDirectionalBlockBounds(
  block: Pick<QuranBlock, 'startSurah' | 'startAyah' | 'endSurah' | 'endAyah'> & { id?: string },
  direction: 'forward' | 'backward' = 'forward',
): { startSurah: number; startAyah: number; endSurah: number; endAyah: number } {
  const canon = block.id ? CANONICAL_BLOCK_MAP.get(block.id) || block : block;
  const minS = Math.min(canon.startSurah, canon.endSurah);
  const maxS = Math.max(canon.startSurah, canon.endSurah);

  if (minS === maxS) {
    const minA = Math.min(canon.startAyah || 1, canon.endAyah || 1);
    const maxA = Math.max(canon.startAyah || 1, canon.endAyah || 1);
    return {
      startSurah: minS,
      startAyah: minA,
      endSurah: maxS,
      endAyah: maxA,
    };
  }

  if (direction === 'backward') {
    const minSurahMeta = getSurahByNumber(minS);
    return {
      startSurah: maxS,
      startAyah: 1,
      endSurah: minS,
      endAyah: minSurahMeta?.numberOfAyahs || canon.endAyah || 1,
    };
  }

  const maxSurahMeta = getSurahByNumber(maxS);
  return {
    startSurah: minS,
    startAyah: canon.startSurah === minS ? canon.startAyah || 1 : 1,
    endSurah: maxS,
    endAyah:
      canon.endSurah === maxS
        ? canon.endAyah || maxSurahMeta?.numberOfAyahs || 1
        : maxSurahMeta?.numberOfAyahs || 1,
  };
}

/**
 * Helper to format block titles and verse bounds in backward/descending mode (from An-Nas upwards to Al-Fatihah)
 */
export function formatBackwardBlock(block: QuranBlock): QuranBlock {
  const canon = CANONICAL_BLOCK_MAP.get(block.id) || block;
  const minS = Math.min(canon.startSurah, canon.endSurah);
  const maxS = Math.max(canon.startSurah, canon.endSurah);
  const dirBounds = getDirectionalBlockBounds(canon, 'backward');
  const backwardBase: QuranBlock = {
    ...canon,
    ...dirBounds,
  };

  const backwardRangeLabel = formatCanonicalRangeLabel(
    canon.startSurah,
    canon.startAyah,
    canon.endSurah,
    canon.endAyah,
    'backward',
  );

  // For full Ajzaa in descending mode:
  if (canon.type === 'juz') {
    const startSurahMeta = getSurahByNumber(minS);
    const endSurahMeta = getSurahByNumber(maxS);
    if (startSurahMeta && endSurahMeta && minS !== maxS) {
      const cleanName = canon.name.replace(/\s*\([^)]*\)/g, '').trim();
      return {
        ...backwardBase,
        name: `${cleanName} (${endSurahMeta.name} إلى ${startSurahMeta.name})`,
      };
    }
    return backwardBase;
  }

  if (canon.type === 'hizb' && canon.hizbNumber) {
    return {
      ...backwardBase,
      name: `الحزب ${canon.hizbNumber} (${backwardRangeLabel})`,
    };
  }

  if (canon.type === 'half_juz' && canon.juzNumber) {
    const isFirstHalf = canon.id.endsWith('-1');
    const halfOrder = isFirstHalf ? 'الأول' : 'الثاني';
    const cleanJuzName = getCleanJuzTitle(canon.juzNumber);
    return {
      ...backwardBase,
      name: `نصف ${cleanJuzName} ${halfOrder} (${backwardRangeLabel})`,
    };
  }

  return backwardBase;
}

const TRACK_BLOCKS_CACHE = new Map<string, QuranBlock[]>();
const SURAH_BLOCK_INDEX_CACHE = new Map<
  string,
  Map<number, { block: QuranBlock; index: number }[]>
>();

/**
 * Helper to fetch blocks by track type with direction awareness (cached once per track+direction for O(1) reuse):
 * 'forward' = تصاعدي: من الفاتحة إلى الناس (جزء 1 إلى 30)
 * 'backward' = تنازلي: من الناس إلى الفاتحة (جزء 30 إلى 1)
 */
export function getQuranBlocksByTrack(
  trackType: 'juz' | 'half_juz' | 'hizb' | 'rub' = 'half_juz',
  direction: 'forward' | 'backward' = 'forward'
): QuranBlock[] {
  const cacheKey = `${trackType}:${direction}`;
  const cached = TRACK_BLOCKS_CACHE.get(cacheKey);
  if (cached) return cached;

  let computed: QuranBlock[];
  if (direction === 'backward') {
    if (trackType === 'juz') {
      computed = [...QURAN_AJZAA].reverse().map(formatBackwardBlock);
    } else if (trackType === 'hizb' || trackType === 'rub') {
      const result: QuranBlock[] = [];
      for (let j = 30; j >= 1; j--) {
        const juzAhzab = ALL_AHZAB_BLOCKS.filter((b) => b.juzNumber === j);
        result.push(...[...juzAhzab].reverse().map(formatBackwardBlock));
      }
      computed = result;
    } else {
      const result: QuranBlock[] = [];
      for (let j = 30; j >= 1; j--) {
        const juzHalves = ALL_HALF_JUZ_BLOCKS.filter((b) => b.juzNumber === j);
        result.push(...[...juzHalves].reverse().map(formatBackwardBlock));
      }
      computed = result;
    }
  } else {
    if (trackType === 'juz') {
      computed = QURAN_AJZAA;
    } else if (trackType === 'hizb' || trackType === 'rub') {
      computed = ALL_AHZAB_BLOCKS;
    } else {
      computed = ALL_HALF_JUZ_BLOCKS;
    }
  }

  TRACK_BLOCKS_CACHE.set(cacheKey, computed);
  return computed;
}

function getSurahBlockIndex(
  trackType: 'juz' | 'half_juz' | 'hizb' | 'rub',
  direction: 'forward' | 'backward'
): Map<number, { block: QuranBlock; index: number }[]> {
  const cacheKey = `${trackType}:${direction}`;
  const cached = SURAH_BLOCK_INDEX_CACHE.get(cacheKey);
  if (cached) return cached;

  const blocks = getQuranBlocksByTrack(trackType, direction);
  const indexMap = new Map<number, { block: QuranBlock; index: number }[]>();
  for (let i = 0; i < blocks.length; i++) {
    const b = blocks[i];
    const minS = Math.min(b.startSurah, b.endSurah);
    const maxS = Math.max(b.startSurah, b.endSurah);
    for (let s = minS; s <= maxS; s++) {
      let list = indexMap.get(s);
      if (!list) {
        list = [];
        indexMap.set(s, list);
      }
      list.push({ block: b, index: i });
    }
  }

  SURAH_BLOCK_INDEX_CACHE.set(cacheKey, indexMap);
  return indexMap;
}

/**
 * Find block by ID across all Quran blocks
 */
export function getBlockById(blockId: string): QuranBlock | undefined {
  return CANONICAL_BLOCK_MAP.get(blockId);
}

/**
 * Automatically discovers all Quran review blocks (Half-Juz / Ahzab) that have been
 * completed/covered by a cumulative recited range [fromSurah:fromAyah -> toSurah:toAyah].
 *
 * Works seamlessly whether the student started from Surah An-Nas or anywhere in the middle of the Mushaf.
 */
export function getBlocksCoveredByRange(
  fromSurah: number,
  fromAyah: number,
  toSurah: number,
  toAyah: number,
  direction: 'forward' | 'backward' = 'forward',
  trackType: 'juz' | 'half_juz' | 'hizb' | 'rub' = 'half_juz'
): QuranBlock[] {
  const allTrackBlocks = getQuranBlocksByTrack(trackType, direction);
  const coveredBlocks: QuranBlock[] = [];

  const aStartS = fromSurah;
  const aStartA = fromAyah || 1;
  const aEndS = toSurah;
  const aEndA = toAyah || 1;

  // Normalize range in canonical ascending Surah:Ayah order:
  // Note: when descending across distinct surahs (e.g. An-Nas 1 -> Al-A'la 19),
  // the recited span covers from (minS, 1) up to (maxS, end of maxS).
  let minS: number;
  let minA: number;
  let maxS: number;
  let maxA: number;
  if (aStartS === aEndS) {
    minS = aStartS;
    maxS = aEndS;
    minA = Math.min(aStartA, aEndA);
    maxA = Math.max(aStartA, aEndA);
  } else if (aStartS < aEndS) {
    minS = aStartS;
    minA = aStartA;
    maxS = aEndS;
    maxA = aEndA;
  } else {
    minS = aEndS;
    minA = 1;
    maxS = aStartS;
    maxA = getSurahByNumber(aStartS)?.numberOfAyahs || aStartA;
  }

  for (const block of allTrackBlocks) {
    const canon = CANONICAL_BLOCK_MAP.get(block.id) || block;
    const coversByAyah =
      compareAyahPos(minS, minA, canon.startSurah, canon.startAyah) <= 0 &&
      compareAyahPos(maxS, maxA, canon.endSurah, canon.endAyah) >= 0;

    if (coversByAyah) {
      coveredBlocks.push(block);
    }
  }

  return coveredBlocks;
}

/**
 * Finds which Quran block contains a specific (surah, ayah) given a track type and direction.
 * Matches by exact canonical (Surah, Ayah) containment first, eliminating split-surah ambiguity.
 */
export function findBlockContainingAyah(
  surah: number,
  ayah: number = 1,
  trackType: 'juz' | 'half_juz' | 'hizb' | 'rub' = 'half_juz',
  direction: 'forward' | 'backward' = 'forward'
): { block: QuranBlock; index: number } | undefined {
  // 1. O(1) indexed Surah lookup
  const surahIndex = getSurahBlockIndex(trackType, direction);
  const candidates = surahIndex.get(surah) || [];

  // Fast path: exactly one block contains this surah
  if (candidates.length === 1) {
    return candidates[0];
  }

  // Multi-block Surahs (e.g. Al-Baqarah, Al-Imran, Az-Zukhruf): exact canonical Ayah containment
  if (candidates.length > 1) {
    const safeAyah = Math.max(1, ayah || 1);
    for (const c of candidates) {
      if (isAyahInsideCanonicalBlock(c.block, surah, safeAyah)) {
        return c;
      }
    }
    const targetPage = estimatePageForAyah(surah, safeAyah);
    for (const c of candidates) {
      const minP = Math.min(c.block.startPage, c.block.endPage);
      const maxP = Math.max(c.block.startPage, c.block.endPage);
      if (targetPage >= minP && targetPage <= maxP) {
        return c;
      }
    }
    return candidates[0];
  }

  // 2. Fallback check by page across cached blocks
  const targetPage = estimatePageForAyah(surah, ayah || 1);
  const blocks = getQuranBlocksByTrack(trackType, direction);
  for (let i = 0; i < blocks.length; i++) {
    const b = blocks[i];
    const minPage = Math.min(b.startPage, b.endPage);
    const maxPage = Math.max(b.startPage, b.endPage);
    if (targetPage >= minPage && targetPage <= maxPage) {
      return { block: b, index: i };
    }
  }

  return blocks.length > 0 ? { block: blocks[0], index: 0 } : undefined;
}

/**
 * Resolves the student's exact cumulative block and all unlocked review blocks.
 *
 * Rules:
 * 1. Checks where the cumulative is currently located (currentCumulativeBlock).
 * 2. Determines progression direction canonically:
 *    - Descending ('backward'): Journey begins at Surah 114 (An-Nas) / Juz 30.
 *      If cumulative is at Hizb 60 (from An-Nas up to Al-A'la), 0 blocks are finished -> Old Review is INACTIVE!
 *      If cumulative moves to Hizb 59 (At-Tariq to An-Naba), Hizb 60 is finished and unlocked in Old Review!
 *      If cumulative is moved to e.g. Surah 46 (Al-Ahqaf), all blocks from An-Nas to Al-Ahqaf are unlocked!
 *    - Ascending ('forward'): Journey begins at Surah 1 (Al-Fatihah) / Juz 1.
 *      If cumulative is at Hizb 1, 0 blocks are finished -> Old Review is INACTIVE!
 *      If cumulative moves to Hizb 2, Hizb 1 is unlocked!
 * 3. The current cumulative block is NOT available in old review yet (because the student is still inside it!),
 *    unless the plan indicates this block is already completed (cumulativeFinished: true).
 */
export function resolveCumulativeReviewStatus(plan: {
  cumulativeStartSurah?: number;
  cumulativeStartAyah?: number;
  cumulativeCurrentEndSurah?: number;
  cumulativeCurrentEndAyah?: number;
  cumulativeDirection?: 'forward' | 'backward';
  memorizationDirection?: 'forward' | 'backward';
  reviewTrack?: 'juz' | 'half_juz' | 'hizb' | 'rub';
  reviewDirection?: 'forward' | 'backward';
  masteredReviewBlocks?: string[];
  cumulativeFinished?: boolean;
}): {
  currentCumulativeBlock: QuranBlock;
  currentCumulativeBlockId: string;
  currentCumulativeBlockName: string;
  currentIndex: number;
  priorBlocks: QuranBlock[];
  masteredReviewBlocks: string[];
  isReviewActive: boolean;
  direction: 'forward' | 'backward';
} {
  const track = plan.reviewTrack || 'half_juz';
  
  // Direction resolution:
  // Honor explicit reviewDirection first, otherwise follow memorization or cumulative direction
  const dir: 'forward' | 'backward' =
    plan.reviewDirection ||
    plan.memorizationDirection ||
    plan.cumulativeDirection ||
    'forward';

  const allBlocks = getQuranBlocksByTrack(track, dir);

  const startS = plan.cumulativeStartSurah ?? (dir === 'backward' ? 114 : 1);
  const startA = plan.cumulativeStartAyah ?? (dir === 'backward' ? 1 : 1);

  const found = findBlockContainingAyah(startS, startA, track, dir);
  const currentIndex = found ? found.index : 0;
  const currentBlock = found ? found.block : allBlocks[0];

  // Strictly prior blocks in the traversal direction:
  // If currentIndex is 0, priorBlocks is [] -> ZERO blocks completed!
  const priorBlocks = allBlocks.slice(0, currentIndex);
  const validMasteredIds = priorBlocks.map((b) => b.id);

  // The current block is only included if explicitly completed (cumulativeFinished: true)
  if (plan.cumulativeFinished && !validMasteredIds.includes(currentBlock.id)) {
    validMasteredIds.push(currentBlock.id);
  }

  return {
    currentCumulativeBlock: currentBlock,
    currentCumulativeBlockId: currentBlock.id,
    currentCumulativeBlockName: currentBlock.name,
    currentIndex,
    priorBlocks,
    masteredReviewBlocks: validMasteredIds,
    isReviewActive: validMasteredIds.length > 0,
    direction: dir,
  };
}

