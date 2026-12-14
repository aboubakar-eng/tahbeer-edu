import { QuranBlock } from '../types';
import { getSurahByNumber, estimatePageForAyah, getSurahsForPageRange } from './quranMetadata';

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
 * Common Half-Juz Blocks (أنصاف الأجزاء - 10 أوجه لكل نصف)
 * Synthesizes all 60 half-juz blocks for the entire Quran (from Juz 1 to 30)
 * with special canonical names for popular circle segments.
 */
export const ALL_HALF_JUZ_BLOCKS: QuranBlock[] = QURAN_AJZAA.flatMap((juz) => {
  const midPage = juz.startPage + Math.floor((juz.endPage - juz.startPage) / 2);

  // Famous half-juz overrides with exact surah/ayah precision
  if (juz.juzNumber === 30) {
    return [
      {
        id: 'half-30-1',
        name: 'نصف عمّ الأول (النبأ إلى الطارق)',
        type: 'half_juz',
        juzNumber: 30,
        startSurah: 78,
        startAyah: 1,
        startPage: 582,
        endSurah: 86,
        endAyah: 17,
        endPage: 591,
        totalPages: 10,
      },
      {
        id: 'half-30-2',
        name: 'نصف عمّ الثاني (الأعلى إلى الناس)',
        type: 'half_juz',
        juzNumber: 30,
        startSurah: 87,
        startAyah: 1,
        startPage: 591,
        endSurah: 114,
        endAyah: 6,
        endPage: 604,
        totalPages: 13,
      },
    ];
  }

  if (juz.juzNumber === 29) {
    return [
      {
        id: 'half-29-1',
        name: 'نصف تبارك الأول (الملك إلى نوح)',
        type: 'half_juz',
        juzNumber: 29,
        startSurah: 67,
        startAyah: 1,
        startPage: 562,
        endSurah: 71,
        endAyah: 28,
        endPage: 571,
        totalPages: 10,
      },
      {
        id: 'half-29-2',
        name: 'نصف تبارك الثاني (الجن إلى المرسلات)',
        type: 'half_juz',
        juzNumber: 29,
        startSurah: 72,
        startAyah: 1,
        startPage: 572,
        endSurah: 77,
        endAyah: 50,
        endPage: 581,
        totalPages: 10,
      },
    ];
  }

  if (juz.juzNumber === 28) {
    return [
      {
        id: 'half-28-1',
        name: 'نصف قد سمع الأول (المجادلة إلى الصف)',
        type: 'half_juz',
        juzNumber: 28,
        startSurah: 58,
        startAyah: 1,
        startPage: 542,
        endSurah: 61,
        endAyah: 14,
        endPage: 552,
        totalPages: 11,
      },
      {
        id: 'half-28-2',
        name: 'نصف قد سمع الثاني (الجمعة إلى التحريم)',
        type: 'half_juz',
        juzNumber: 28,
        startSurah: 62,
        startAyah: 1,
        startPage: 553,
        endSurah: 66,
        endAyah: 12,
        endPage: 561,
        totalPages: 9,
      },
    ];
  }

  // Standard synthesized half-juz for all other parts (1 to 27)
  const hizb1Num = ((juz.juzNumber || 1) - 1) * 2 + 1;
  const hizb2Num = hizb1Num + 1;

  const surahs1 = getSurahsForPageRange(juz.startPage, midPage);
  const surahs2 = getSurahsForPageRange(midPage + 1, juz.endPage);

  const part1SurahsName =
    surahs1.startSurah.number === surahs1.endSurah.number
      ? `سورة ${surahs1.startSurah.name}`
      : `${surahs1.startSurah.name} إلى ${surahs1.endSurah.name}`;

  const part2SurahsName =
    surahs2.startSurah.number === surahs2.endSurah.number
      ? `سورة ${surahs2.startSurah.name}`
      : `${surahs2.startSurah.name} إلى ${surahs2.endSurah.name}`;

  const cleanJuzName = juz.name.replace(/\s*\([^)]*\)/g, '').trim();

  const half1: QuranBlock = {
    id: `half-${juz.juzNumber}-1`,
    name: `نصف ${cleanJuzName} الأول (${part1SurahsName})`,
    type: 'half_juz',
    juzNumber: juz.juzNumber,
    hizbNumber: hizb1Num,
    startSurah: surahs1.startSurah.number,
    startAyah: 1,
    startPage: juz.startPage,
    endSurah: surahs1.endSurah.number,
    endAyah: surahs1.endSurah.numberOfAyahs,
    endPage: midPage,
    totalPages: midPage - juz.startPage + 1,
  };

  const half2: QuranBlock = {
    id: `half-${juz.juzNumber}-2`,
    name: `نصف ${cleanJuzName} الثاني (${part2SurahsName})`,
    type: 'half_juz',
    juzNumber: juz.juzNumber,
    hizbNumber: hizb2Num,
    startSurah: surahs2.startSurah.number,
    startAyah: 1,
    startPage: midPage + 1,
    endSurah: surahs2.endSurah.number,
    endAyah: surahs2.endSurah.numberOfAyahs,
    endPage: juz.endPage,
    totalPages: juz.endPage - midPage,
  };

  return [half1, half2];
});

export const POPULAR_HALF_JUZ_BLOCKS = ALL_HALF_JUZ_BLOCKS;

/**
 * Standard 60 Ahzab (الأحزاب الستون)
 */
export const ALL_AHZAB_BLOCKS: QuranBlock[] = ALL_HALF_JUZ_BLOCKS.map((half, idx) => ({
  id: `hizb-${idx + 1}`,
  name: `الحزب ${idx + 1} (${half.name})`,
  type: 'hizb',
  hizbNumber: idx + 1,
  juzNumber: half.juzNumber,
  startSurah: half.startSurah,
  startAyah: half.startAyah,
  startPage: half.startPage,
  endSurah: half.endSurah,
  endAyah: half.endAyah,
  endPage: half.endPage,
  totalPages: half.totalPages,
}));

/**
 * Resolves the directional start and end (Surah, Ayah) for a QuranBlock
 * based on whether the student reviews in ascending ('forward': Al-Fatihah -> An-Nas)
 * or descending ('backward': An-Nas -> Al-Fatihah) order.
 */
export function getDirectionalBlockBounds(
  block: Pick<QuranBlock, 'startSurah' | 'startAyah' | 'endSurah' | 'endAyah'>,
  direction: 'forward' | 'backward' = 'forward',
): { startSurah: number; startAyah: number; endSurah: number; endAyah: number } {
  const minS = Math.min(block.startSurah, block.endSurah);
  const maxS = Math.max(block.startSurah, block.endSurah);

  if (minS === maxS) {
    const minA = Math.min(block.startAyah || 1, block.endAyah || 1);
    const maxA = Math.max(block.startAyah || 1, block.endAyah || 1);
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
      endAyah: minSurahMeta?.numberOfAyahs || block.endAyah || 1,
    };
  }

  const maxSurahMeta = getSurahByNumber(maxS);
  return {
    startSurah: minS,
    startAyah: block.startSurah === minS ? block.startAyah || 1 : 1,
    endSurah: maxS,
    endAyah:
      block.endSurah === maxS
        ? block.endAyah || maxSurahMeta?.numberOfAyahs || 1
        : maxSurahMeta?.numberOfAyahs || 1,
  };
}

/**
 * Helper to format block titles and verse bounds in backward/descending mode (from An-Nas upwards to Al-Fatihah)
 */
export function formatBackwardBlock(block: QuranBlock): QuranBlock {
  const minS = Math.min(block.startSurah, block.endSurah);
  const maxS = Math.max(block.startSurah, block.endSurah);
  const startSurahMeta = getSurahByNumber(minS);
  const endSurahMeta = getSurahByNumber(maxS);
  const dirBounds = getDirectionalBlockBounds(block, 'backward');
  const backwardBase: QuranBlock = {
    ...block,
    ...dirBounds,
  };

  // Well-known half-juz names in descending direction (from An-Nas upwards):
  if (block.id === 'half-30-2') {
    return { ...backwardBase, name: 'نصف عمّ الثاني (الناس إلى الأعلى)' };
  }
  if (block.id === 'half-30-1') {
    return { ...backwardBase, name: 'نصف عمّ الأول (الطارق إلى النبأ)' };
  }
  if (block.id === 'half-29-2') {
    return { ...backwardBase, name: 'نصف تبارك الثاني (المرسلات إلى الجن)' };
  }
  if (block.id === 'half-29-1') {
    return { ...backwardBase, name: 'نصف تبارك الأول (نوح إلى الملك)' };
  }
  if (block.id === 'half-28-2') {
    return { ...backwardBase, name: 'نصف قد سمع الثاني (التحريم إلى الجمعة)' };
  }
  if (block.id === 'half-28-1') {
    return { ...backwardBase, name: 'نصف قد سمع الأول (الصف إلى المجادلة)' };
  }

  // Well-known Ahzab in descending direction:
  if (block.id === 'hizb-60') {
    return { ...backwardBase, name: 'الحزب 60 (الناس إلى الأعلى)' };
  }
  if (block.id === 'hizb-59') {
    return { ...backwardBase, name: 'الحزب 59 (الطارق إلى النبأ)' };
  }
  if (block.id === 'hizb-58') {
    return { ...backwardBase, name: 'الحزب 58 (المرسلات إلى الجن)' };
  }
  if (block.id === 'hizb-57') {
    return { ...backwardBase, name: 'الحزب 57 (نوح إلى الملك)' };
  }
  if (block.id === 'hizb-56') {
    return { ...backwardBase, name: 'الحزب 56 (التحريم إلى الجمعة)' };
  }
  if (block.id === 'hizb-55') {
    return { ...backwardBase, name: 'الحزب 55 (الصف إلى المجادلة)' };
  }

  // For full Ajzaa in descending mode:
  if (block.type === 'juz') {
    if (startSurahMeta && endSurahMeta && minS !== maxS) {
      const cleanName = block.name.replace(/\s*\([^)]*\)/g, '').trim();
      return {
        ...backwardBase,
        name: `${cleanName} (${endSurahMeta.name} إلى ${startSurahMeta.name})`,
      };
    }
    return backwardBase;
  }

  // For any other half-juz or hizb with multi-surahs:
  if (startSurahMeta && endSurahMeta && minS !== maxS) {
    const halfSuffix = block.id.endsWith('-2') ? 'الثاني' : block.id.endsWith('-1') ? 'الأول' : '';
    const cleanTitle = block.name.replace(/\s*\([^)]*\)/g, '').trim();
    const formattedTitle = halfSuffix && !cleanTitle.includes(halfSuffix) ? `${cleanTitle} ${halfSuffix}` : cleanTitle;
    return {
      ...backwardBase,
      name: `${formattedTitle} (${endSurahMeta.name} إلى ${startSurahMeta.name})`,
    };
  }

  if (startSurahMeta && minS === maxS) {
    const halfSuffix = block.id.endsWith('-2') ? 'الثاني' : block.id.endsWith('-1') ? 'الأول' : '';
    const cleanTitle = block.name.replace(/\s*\([^)]*\)/g, '').trim();
    const formattedTitle = halfSuffix && !cleanTitle.includes(halfSuffix) ? `${cleanTitle} ${halfSuffix}` : cleanTitle;
    return {
      ...backwardBase,
      name: `${formattedTitle} (سورة ${startSurahMeta.name})`,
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
  return (
    QURAN_AJZAA.find((b) => b.id === blockId) ||
    ALL_HALF_JUZ_BLOCKS.find((b) => b.id === blockId) ||
    ALL_AHZAB_BLOCKS.find((b) => b.id === blockId)
  );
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

  const p1 = estimatePageForAyah(fromSurah, fromAyah || 1);
  const p2 = estimatePageForAyah(toSurah, toAyah || 1);
  const minPage = Math.min(p1, p2);
  const maxPage = Math.max(p1, p2);

  const minRangeSurah = Math.min(fromSurah, toSurah);
  const maxRangeSurah = Math.max(fromSurah, toSurah);

  for (const block of allTrackBlocks) {
    const minBlockSurah = Math.min(block.startSurah, block.endSurah);
    const maxBlockSurah = Math.max(block.startSurah, block.endSurah);

    // Check 1: By page span (allowing ±1 page tolerance for juz edge boundaries)
    const coversByPage = minPage <= (block.startPage + 1) && maxPage >= (block.endPage - 1);

    // Check 2: By Surah coverage span
    const coversBySurah = minRangeSurah <= minBlockSurah && maxRangeSurah >= maxBlockSurah;

    if (coversByPage || coversBySurah) {
      coveredBlocks.push(block);
    }
  }

  return coveredBlocks;
}

/**
 * Finds which Quran block contains a specific (surah, ayah) given a track type and direction.
 * Matches by Surah range first to eliminate page-boundary collisions, with page/ayah refinement for multi-block Surahs.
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

  // Fast path: exactly one block contains this surah (true for almost all Surahs)
  if (candidates.length === 1) {
    return candidates[0];
  }

  const targetPage = estimatePageForAyah(surah, ayah || 1);

  // Multi-block Surahs (e.g. Al-Baqarah spanning multiple ajzaa)
  if (candidates.length > 1) {
    for (const c of candidates) {
      if (c.block.startSurah === surah && c.block.endSurah === surah) {
        const minA = Math.min(c.block.startAyah || 1, c.block.endAyah || 999);
        const maxA = Math.max(c.block.startAyah || 1, c.block.endAyah || 999);
        if (ayah >= minA && ayah <= maxA) {
          return c;
        }
      }
    }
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

