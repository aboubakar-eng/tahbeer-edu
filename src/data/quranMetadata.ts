/**
 * Canonical metadata for the 114 Surahs of the Holy Quran
 * Based on the standard Madinah Mushaf (King Fahd Complex - 15 lines per page, 604 pages).
 */

export interface SurahMeta {
  number: number;
  name: string;
  englishName: string;
  numberOfAyahs: number;
  startPage: number;
  endPage: number;
  revelationType: 'Meccan' | 'Medinan';
}

export const QURAN_SURAHS: SurahMeta[] = [
  { number: 1, name: 'الفاتحة', englishName: 'Al-Faatiha', numberOfAyahs: 7, startPage: 1, endPage: 1, revelationType: 'Meccan' },
  { number: 2, name: 'البقرة', englishName: 'Al-Baqara', numberOfAyahs: 286, startPage: 2, endPage: 49, revelationType: 'Medinan' },
  { number: 3, name: 'آل عمران', englishName: 'Aal-i-Imraan', numberOfAyahs: 200, startPage: 50, endPage: 76, revelationType: 'Medinan' },
  { number: 4, name: 'النساء', englishName: 'An-Nisaa', numberOfAyahs: 176, startPage: 77, endPage: 106, revelationType: 'Medinan' },
  { number: 5, name: 'المائدة', englishName: 'Al-Maaida', numberOfAyahs: 120, startPage: 106, endPage: 127, revelationType: 'Medinan' },
  { number: 6, name: 'الأنعام', englishName: 'Al-An\'aam', numberOfAyahs: 165, startPage: 128, endPage: 150, revelationType: 'Meccan' },
  { number: 7, name: 'الأعراف', englishName: 'Al-A\'raaf', numberOfAyahs: 206, startPage: 151, endPage: 176, revelationType: 'Meccan' },
  { number: 8, name: 'الأنفال', englishName: 'Al-Anfaal', numberOfAyahs: 75, startPage: 177, endPage: 186, revelationType: 'Medinan' },
  { number: 9, name: 'التوبة', englishName: 'At-Tawba', numberOfAyahs: 129, startPage: 187, endPage: 207, revelationType: 'Medinan' },
  { number: 10, name: 'يونس', englishName: 'Yunus', numberOfAyahs: 109, startPage: 208, endPage: 221, revelationType: 'Meccan' },
  { number: 11, name: 'هود', englishName: 'Hud', numberOfAyahs: 123, startPage: 221, endPage: 235, revelationType: 'Meccan' },
  { number: 12, name: 'يوسف', englishName: 'Yusuf', numberOfAyahs: 111, startPage: 235, endPage: 248, revelationType: 'Meccan' },
  { number: 13, name: 'الرعد', englishName: 'Ar-Ra\'d', numberOfAyahs: 43, startPage: 249, endPage: 255, revelationType: 'Medinan' },
  { number: 14, name: 'إبراهيم', englishName: 'Ibrahim', numberOfAyahs: 52, startPage: 255, endPage: 261, revelationType: 'Meccan' },
  { number: 15, name: 'الحجر', englishName: 'Al-Hijr', numberOfAyahs: 99, startPage: 262, endPage: 267, revelationType: 'Meccan' },
  { number: 16, name: 'النحل', englishName: 'An-Nahl', numberOfAyahs: 128, startPage: 267, endPage: 281, revelationType: 'Meccan' },
  { number: 17, name: 'الإسراء', englishName: 'Al-Israa', numberOfAyahs: 111, startPage: 282, endPage: 293, revelationType: 'Meccan' },
  { number: 18, name: 'الكهف', englishName: 'Al-Kahf', numberOfAyahs: 110, startPage: 293, endPage: 304, revelationType: 'Meccan' },
  { number: 19, name: 'مريم', englishName: 'Maryam', numberOfAyahs: 98, startPage: 305, endPage: 312, revelationType: 'Meccan' },
  { number: 20, name: 'طه', englishName: 'Taa-Haa', numberOfAyahs: 135, startPage: 312, endPage: 321, revelationType: 'Meccan' },
  { number: 21, name: 'الأنبياء', englishName: 'Al-Anbiyaa', numberOfAyahs: 112, startPage: 322, endPage: 331, revelationType: 'Meccan' },
  { number: 22, name: 'الحج', englishName: 'Al-Hajj', numberOfAyahs: 78, startPage: 332, endPage: 341, revelationType: 'Medinan' },
  { number: 23, name: 'المؤمنون', englishName: 'Al-Mu\'minoon', numberOfAyahs: 118, startPage: 342, endPage: 349, revelationType: 'Meccan' },
  { number: 24, name: 'النور', englishName: 'An-Noor', numberOfAyahs: 64, startPage: 350, endPage: 359, revelationType: 'Medinan' },
  { number: 25, name: 'الفرقان', englishName: 'Al-Furqaan', numberOfAyahs: 77, startPage: 359, endPage: 366, revelationType: 'Meccan' },
  { number: 26, name: 'الشعراء', englishName: 'Ash-Shu\'araa', numberOfAyahs: 227, startPage: 367, endPage: 376, revelationType: 'Meccan' },
  { number: 27, name: 'النمل', englishName: 'An-Naml', numberOfAyahs: 93, startPage: 377, endPage: 385, revelationType: 'Meccan' },
  { number: 28, name: 'القصص', englishName: 'Al-Qasas', numberOfAyahs: 88, startPage: 385, endPage: 396, revelationType: 'Meccan' },
  { number: 29, name: 'العنكبوت', englishName: 'Al-\'Ankaboot', numberOfAyahs: 69, startPage: 396, endPage: 404, revelationType: 'Meccan' },
  { number: 30, name: 'الروم', englishName: 'Ar-Room', numberOfAyahs: 60, startPage: 404, endPage: 410, revelationType: 'Meccan' },
  { number: 31, name: 'لقمان', englishName: 'Luqman', numberOfAyahs: 34, startPage: 411, endPage: 414, revelationType: 'Meccan' },
  { number: 32, name: 'السجدة', englishName: 'As-Sajda', numberOfAyahs: 30, startPage: 415, endPage: 417, revelationType: 'Meccan' },
  { number: 33, name: 'الأحزاب', englishName: 'Al-Ahzaab', numberOfAyahs: 73, startPage: 418, endPage: 427, revelationType: 'Medinan' },
  { number: 34, name: 'سبأ', englishName: 'Saba', numberOfAyahs: 54, startPage: 428, endPage: 434, revelationType: 'Meccan' },
  { number: 35, name: 'فاطر', englishName: 'Faatir', numberOfAyahs: 45, startPage: 434, endPage: 440, revelationType: 'Meccan' },
  { number: 36, name: 'يس', englishName: 'Yaseen', numberOfAyahs: 83, startPage: 440, endPage: 445, revelationType: 'Meccan' },
  { number: 37, name: 'الصافات', englishName: 'As-Saaffaat', numberOfAyahs: 182, startPage: 446, endPage: 452, revelationType: 'Meccan' },
  { number: 38, name: 'ص', englishName: 'Saad', numberOfAyahs: 88, startPage: 453, endPage: 458, revelationType: 'Meccan' },
  { number: 39, name: 'الزمر', englishName: 'Az-Zumar', numberOfAyahs: 75, startPage: 458, endPage: 467, revelationType: 'Meccan' },
  { number: 40, name: 'غافر', englishName: 'Ghafir', numberOfAyahs: 85, startPage: 467, endPage: 476, revelationType: 'Meccan' },
  { number: 41, name: 'فصلت', englishName: 'Fussilat', numberOfAyahs: 54, startPage: 477, endPage: 482, revelationType: 'Meccan' },
  { number: 42, name: 'الشورى', englishName: 'Ash-Shura', numberOfAyahs: 53, startPage: 483, endPage: 489, revelationType: 'Meccan' },
  { number: 43, name: 'الزخرف', englishName: 'Az-Zukhruf', numberOfAyahs: 89, startPage: 489, endPage: 495, revelationType: 'Meccan' },
  { number: 44, name: 'الدخان', englishName: 'Ad-Dukhaan', numberOfAyahs: 59, startPage: 496, endPage: 498, revelationType: 'Meccan' },
  { number: 45, name: 'الجاثية', englishName: 'Al-Jaathiya', numberOfAyahs: 37, startPage: 499, endPage: 502, revelationType: 'Meccan' },
  { number: 46, name: 'الأحقاف', englishName: 'Al-Ahqaaf', numberOfAyahs: 35, startPage: 502, endPage: 506, revelationType: 'Meccan' },
  { number: 47, name: 'محمد', englishName: 'Muhammad', numberOfAyahs: 38, startPage: 507, endPage: 510, revelationType: 'Medinan' },
  { number: 48, name: 'الفتح', englishName: 'Al-Fath', numberOfAyahs: 29, startPage: 511, endPage: 515, revelationType: 'Medinan' },
  { number: 49, name: 'الحجرات', englishName: 'Al-Hujuraat', numberOfAyahs: 18, startPage: 515, endPage: 517, revelationType: 'Medinan' },
  { number: 50, name: 'ق', englishName: 'Qaaf', numberOfAyahs: 45, startPage: 518, endPage: 520, revelationType: 'Meccan' },
  { number: 51, name: 'الذاريات', englishName: 'Adh-Dhaariyaat', numberOfAyahs: 60, startPage: 520, endPage: 523, revelationType: 'Meccan' },
  { number: 52, name: 'الطور', englishName: 'At-Toor', numberOfAyahs: 49, startPage: 523, endPage: 525, revelationType: 'Meccan' },
  { number: 53, name: 'النجم', englishName: 'An-Najm', numberOfAyahs: 62, startPage: 526, endPage: 528, revelationType: 'Meccan' },
  { number: 54, name: 'القمر', englishName: 'Al-Qamar', numberOfAyahs: 55, startPage: 528, endPage: 531, revelationType: 'Meccan' },
  { number: 55, name: 'الرحمن', englishName: 'Ar-Rahmaan', numberOfAyahs: 78, startPage: 531, endPage: 534, revelationType: 'Medinan' },
  { number: 56, name: 'الواقعة', englishName: 'Al-Waaqia', numberOfAyahs: 96, startPage: 534, endPage: 537, revelationType: 'Meccan' },
  { number: 57, name: 'الحديد', englishName: 'Al-Hadid', numberOfAyahs: 29, startPage: 537, endPage: 541, revelationType: 'Medinan' },
  { number: 58, name: 'المجادلة', englishName: 'Al-Mujaadila', numberOfAyahs: 22, startPage: 542, endPage: 545, revelationType: 'Medinan' },
  { number: 59, name: 'الحشر', englishName: 'Al-Hashr', numberOfAyahs: 24, startPage: 545, endPage: 548, revelationType: 'Medinan' },
  { number: 60, name: 'الممتحنة', englishName: 'Al-Mumtahana', numberOfAyahs: 13, startPage: 549, endPage: 551, revelationType: 'Medinan' },
  { number: 61, name: 'الصف', englishName: 'As-Saff', numberOfAyahs: 14, startPage: 551, endPage: 552, revelationType: 'Medinan' },
  { number: 62, name: 'الجمعة', englishName: 'Al-Jumu\'a', numberOfAyahs: 11, startPage: 553, endPage: 554, revelationType: 'Medinan' },
  { number: 63, name: 'المنافقون', englishName: 'Al-Munaafiqoon', numberOfAyahs: 11, startPage: 554, endPage: 555, revelationType: 'Medinan' },
  { number: 64, name: 'التغابن', englishName: 'At-Taghaabun', numberOfAyahs: 18, startPage: 556, endPage: 557, revelationType: 'Medinan' },
  { number: 65, name: 'الطلاق', englishName: 'At-Talaaq', numberOfAyahs: 12, startPage: 558, endPage: 559, revelationType: 'Medinan' },
  { number: 66, name: 'التحريم', englishName: 'At-Tahrim', numberOfAyahs: 12, startPage: 560, endPage: 561, revelationType: 'Medinan' },
  { number: 67, name: 'الملك', englishName: 'Al-Mulk', numberOfAyahs: 30, startPage: 562, endPage: 564, revelationType: 'Meccan' },
  { number: 68, name: 'القلم', englishName: 'Al-Qalam', numberOfAyahs: 52, startPage: 564, endPage: 566, revelationType: 'Meccan' },
  { number: 69, name: 'الحاقة', englishName: 'Al-Haaqqa', numberOfAyahs: 52, startPage: 566, endPage: 568, revelationType: 'Meccan' },
  { number: 70, name: 'المعارج', englishName: 'Al-Ma\'aarij', numberOfAyahs: 44, startPage: 568, endPage: 570, revelationType: 'Meccan' },
  { number: 71, name: 'نوح', englishName: 'Nooh', numberOfAyahs: 28, startPage: 570, endPage: 571, revelationType: 'Meccan' },
  { number: 72, name: 'الجن', englishName: 'Al-Jinn', numberOfAyahs: 28, startPage: 572, endPage: 573, revelationType: 'Meccan' },
  { number: 73, name: 'المزمل', englishName: 'Al-Muzzammil', numberOfAyahs: 20, startPage: 574, endPage: 575, revelationType: 'Meccan' },
  { number: 74, name: 'المدثر', englishName: 'Al-Muddaththir', numberOfAyahs: 56, startPage: 575, endPage: 577, revelationType: 'Meccan' },
  { number: 75, name: 'القيامة', englishName: 'Al-Qiyaama', numberOfAyahs: 40, startPage: 577, endPage: 578, revelationType: 'Meccan' },
  { number: 76, name: 'الإنسان', englishName: 'Al-Insaan', numberOfAyahs: 31, startPage: 578, endPage: 580, revelationType: 'Medinan' },
  { number: 77, name: 'المرسلات', englishName: 'Al-Mursalaat', numberOfAyahs: 50, startPage: 580, endPage: 581, revelationType: 'Meccan' },
  { number: 78, name: 'النبأ', englishName: 'An-Naba', numberOfAyahs: 40, startPage: 582, endPage: 583, revelationType: 'Meccan' },
  { number: 79, name: 'النازعات', englishName: 'An-Naazi\'aat', numberOfAyahs: 46, startPage: 583, endPage: 584, revelationType: 'Meccan' },
  { number: 80, name: 'عبس', englishName: '\'Abasa', numberOfAyahs: 42, startPage: 585, endPage: 586, revelationType: 'Meccan' },
  { number: 81, name: 'التكوير', englishName: 'At-Takwir', numberOfAyahs: 29, startPage: 586, endPage: 586, revelationType: 'Meccan' },
  { number: 82, name: 'الانفطار', englishName: 'Al-Infitaar', numberOfAyahs: 19, startPage: 587, endPage: 587, revelationType: 'Meccan' },
  { number: 83, name: 'المطففين', englishName: 'Al-Mutaffifin', numberOfAyahs: 36, startPage: 587, endPage: 589, revelationType: 'Meccan' },
  { number: 84, name: 'الانشقاق', englishName: 'Al-Inshiqaaq', numberOfAyahs: 25, startPage: 589, endPage: 590, revelationType: 'Meccan' },
  { number: 85, name: 'البروج', englishName: 'Al-Burooj', numberOfAyahs: 22, startPage: 590, endPage: 590, revelationType: 'Meccan' },
  { number: 86, name: 'الطارق', englishName: 'At-Taariq', numberOfAyahs: 17, startPage: 591, endPage: 591, revelationType: 'Meccan' },
  { number: 87, name: 'الأعلى', englishName: 'Al-A\'laa', numberOfAyahs: 19, startPage: 591, endPage: 592, revelationType: 'Meccan' },
  { number: 88, name: 'الغاشية', englishName: 'Al-Ghaashiya', numberOfAyahs: 26, startPage: 592, endPage: 593, revelationType: 'Meccan' },
  { number: 89, name: 'الفجر', englishName: 'Al-Fajr', numberOfAyahs: 30, startPage: 593, endPage: 594, revelationType: 'Meccan' },
  { number: 90, name: 'البلد', englishName: 'Al-Balad', numberOfAyahs: 20, startPage: 594, endPage: 595, revelationType: 'Meccan' },
  { number: 91, name: 'الشمس', englishName: 'Ash-Shams', numberOfAyahs: 15, startPage: 595, endPage: 595, revelationType: 'Meccan' },
  { number: 92, name: 'الليل', englishName: 'Al-Layl', numberOfAyahs: 21, startPage: 595, endPage: 596, revelationType: 'Meccan' },
  { number: 93, name: 'الضحى', englishName: 'Ad-Dhuhaa', numberOfAyahs: 11, startPage: 596, endPage: 596, revelationType: 'Meccan' },
  { number: 94, name: 'الشرح', englishName: 'Ash-Sharh', numberOfAyahs: 8, startPage: 596, endPage: 596, revelationType: 'Meccan' },
  { number: 95, name: 'التين', englishName: 'At-Teen', numberOfAyahs: 8, startPage: 597, endPage: 597, revelationType: 'Meccan' },
  { number: 96, name: 'العلق', englishName: 'Al-\'Alaq', numberOfAyahs: 19, startPage: 597, endPage: 598, revelationType: 'Meccan' },
  { number: 97, name: 'القدر', englishName: 'Al-Qadr', numberOfAyahs: 5, startPage: 598, endPage: 598, revelationType: 'Meccan' },
  { number: 98, name: 'البينة', englishName: 'Al-Bayyina', numberOfAyahs: 8, startPage: 598, endPage: 599, revelationType: 'Medinan' },
  { number: 99, name: 'الزلزلة', englishName: 'Az-Zalzala', numberOfAyahs: 8, startPage: 599, endPage: 599, revelationType: 'Medinan' },
  { number: 100, name: 'العاديات', englishName: 'Al-\'Aadiyaat', numberOfAyahs: 11, startPage: 599, endPage: 600, revelationType: 'Meccan' },
  { number: 101, name: 'القارعة', englishName: 'Al-Qaari\'a', numberOfAyahs: 11, startPage: 600, endPage: 600, revelationType: 'Meccan' },
  { number: 102, name: 'التكاثر', englishName: 'At-Takaathur', numberOfAyahs: 8, startPage: 600, endPage: 600, revelationType: 'Meccan' },
  { number: 103, name: 'العصر', englishName: 'Al-\'Asr', numberOfAyahs: 3, startPage: 601, endPage: 601, revelationType: 'Meccan' },
  { number: 104, name: 'الهمزة', englishName: 'Al-Humaza', numberOfAyahs: 9, startPage: 601, endPage: 601, revelationType: 'Meccan' },
  { number: 105, name: 'الفيل', englishName: 'Al-Feel', numberOfAyahs: 5, startPage: 601, endPage: 601, revelationType: 'Meccan' },
  { number: 106, name: 'قريش', englishName: 'Quraish', numberOfAyahs: 4, startPage: 602, endPage: 602, revelationType: 'Meccan' },
  { number: 107, name: 'الماعون', englishName: 'Al-Maa\'oon', numberOfAyahs: 7, startPage: 602, endPage: 602, revelationType: 'Meccan' },
  { number: 108, name: 'الكوثر', englishName: 'Al-Kawthar', numberOfAyahs: 3, startPage: 602, endPage: 602, revelationType: 'Meccan' },
  { number: 109, name: 'الكافرون', englishName: 'Al-Kaafiroon', numberOfAyahs: 6, startPage: 603, endPage: 603, revelationType: 'Meccan' },
  { number: 110, name: 'النصر', englishName: 'An-Nasr', numberOfAyahs: 3, startPage: 603, endPage: 603, revelationType: 'Medinan' },
  { number: 111, name: 'المسد', englishName: 'Al-Masad', numberOfAyahs: 5, startPage: 603, endPage: 603, revelationType: 'Meccan' },
  { number: 112, name: 'الإخلاص', englishName: 'Al-Ikhlaas', numberOfAyahs: 4, startPage: 604, endPage: 604, revelationType: 'Meccan' },
  { number: 113, name: 'الفلق', englishName: 'Al-Falaq', numberOfAyahs: 5, startPage: 604, endPage: 604, revelationType: 'Meccan' },
  { number: 114, name: 'الناس', englishName: 'An-Naas', numberOfAyahs: 6, startPage: 604, endPage: 604, revelationType: 'Meccan' }
];

export const TOTAL_QURAN_PAGES = 604;
export const LINES_PER_PAGE = 15;

/**
 * Returns Surah metadata by surah number (1-114).
 */
export function getSurahByNumber(surahNumber: number): SurahMeta | undefined {
  return QURAN_SURAHS.find((s) => s.number === surahNumber);
}

/**
 * Validates if surah and ayah are within canonical range.
 */
export function isValidSurahAndAyah(surahNumber: number, ayahNumber: number): boolean {
  const surah = getSurahByNumber(surahNumber);
  if (!surah) return false;
  return ayahNumber >= 1 && ayahNumber <= surah.numberOfAyahs;
}

/**
 * High-accuracy estimation of the page in Madinah Mushaf for any given Ayah.
 */
export function estimatePageForAyah(surahNumber: number, ayahNumber: number): number {
  const surah = getSurahByNumber(surahNumber);
  if (!surah) return 1;
  if (surah.startPage === surah.endPage) return surah.startPage;

  const totalPagesInSurah = surah.endPage - surah.startPage + 1;
  const progressRatio = Math.max(0, Math.min(1, (ayahNumber - 1) / (surah.numberOfAyahs - 1 || 1)));
  const estimated = surah.startPage + Math.floor(progressRatio * totalPagesInSurah);
  return Math.max(surah.startPage, Math.min(surah.endPage, estimated));
}

/**
 * Returns the start and end Surah metadata that overlap with a given page range.
 */
export function getSurahsForPageRange(startPage: number, endPage: number): {
  startSurah: SurahMeta;
  endSurah: SurahMeta;
} {
  const matching = QURAN_SURAHS.filter(
    (s) => s.startPage <= endPage && s.endPage >= startPage
  );

  if (matching.length === 0) {
    return {
      startSurah: QURAN_SURAHS[0],
      endSurah: QURAN_SURAHS[QURAN_SURAHS.length - 1],
    };
  }

  return {
    startSurah: matching[0],
    endSurah: matching[matching.length - 1],
  };
}
