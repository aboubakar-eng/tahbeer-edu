/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * @module src/features/mushaf/engine/mushafEngine
 * محرك دوال نقية للمصحف: تنسيق الأرقام والأسطر، تجميع السور، تحديد نطاق المقرر وتوسيعه/تقليصه،
 * أولوية ألوان الملاحظات، وعزل الملاحظات بدقة ضمن الدورة النشطة فقط.
 */

import type { AcademicCycle } from '../../../types';
import type {
  MushafAyah,
  MushafNoteItem,
  MushafNoteType,
  MushafPageData,
  MushafSurahGroup,
  MushafTargetRange,
  StudentAyahNoteGroup,
  StudentSurahNotesSummary,
  TargetRangeAdjustmentInfo,
} from '../types';

export const BASMALAH_TEXT = 'بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ';

const ARABIC_INDIC_DIGITS = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];

/**
 * يحوّل الأرقام الإنجليزية إلى أرقام عربية هندية.
 */
export function toArabicIndicDigits(value: number | string): string {
  return String(value).replace(/\d/g, (d) => ARABIC_INDIC_DIGITS[Number(d)] ?? d);
}

/**
 * يعيد رقم الآية داخل قوس قرآني مزخرف مثل ﴿١﴾.
 */
export function formatAyahMarker(ayahNumber: number): string {
  return `﴿${toArabicIndicDigits(ayahNumber)}﴾`;
}

/**
 * يزيل علامات التشكيل والضبط العثماني لحساب طول الحروف الأصلية للكلمة.
 */
function stripArabicDiacritics(word: string): string {
  return word.replace(/[\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, '').trim();
}

/**
 * يبني نص الآية المنسّق مع معالجة كسر الأسطر:
 * - يربط الكلمة الأولى القصيرة جداً (<= 3 أحرف أصلية) بالثانية عبر \u00A0 في الآيات ذات 4 كلمات فأكثر.
 * - يربط رقم الآية المزخرف ﴿١﴾ بآخر كلمة في الآية عبر \u00A0 لمنع انفصاله لبداية السطر التالي.
 */
export function formatAyahInlineParts(ayah: MushafAyah): {
  bodyText: string;
  lastWordWithMarker: string;
} {
  const words = ayah.words.length > 0 ? ayah.words : ayah.text.split(/\s+/).filter(Boolean);
  const marker = formatAyahMarker(ayah.ayahNumber);

  if (words.length === 0) {
    return { bodyText: '', lastWordWithMarker: marker };
  }

  if (words.length === 1) {
    return { bodyText: '', lastWordWithMarker: `${words[0]}\u00A0${marker}` };
  }

  const headWords = words.slice(0, -1);
  const lastWord = words[words.length - 1];

  let bodyText = '';
  if (words.length >= 4 && stripArabicDiacritics(headWords[0]).length <= 3) {
    const firstJoined = `${headWords[0]}\u00A0${headWords[1]}`;
    const rest = headWords.slice(2);
    bodyText = rest.length > 0 ? `${firstJoined} ${rest.join(' ')}` : firstJoined;
  } else {
    bodyText = headWords.join(' ');
  }

  return {
    bodyText,
    lastWordWithMarker: `${lastWord}\u00A0${marker}`,
  };
}

/**
 * يجمّع آيات الصفحة الواحدة في مجموعات متتالية حسب السورة مع تحديد موضع شريط السورة والبسملة.
 */
export function groupPageAyahsBySurah(page: MushafPageData): MushafSurahGroup[] {
  const groups: MushafSurahGroup[] = [];

  for (const ayah of page.ayahs) {
    const prev = groups[groups.length - 1];
    if (prev && prev.surahNumber === ayah.surahNumber) {
      prev.ayahs.push(ayah);
    } else {
      const startsAtAyahOne = ayah.ayahNumber === 1;
      groups.push({
        surahNumber: ayah.surahNumber,
        surahName: ayah.surah,
        startsAtAyahOne,
        showBasmalah: startsAtAyahOne && ayah.surahNumber !== 1 && ayah.surahNumber !== 9,
        ayahs: [ayah],
      });
    }
  }

  return groups;
}

/**
 * مقارنة ترتيب آيتين وفق اتجاه السير (تصاعدي 1->114، أو تنازلي بالسور 114->1 مع تصاعد الآيات داخل السورة).
 */
export function compareAyahInDirection(
  aSurah: number,
  aAyah: number,
  bSurah: number,
  bAyah: number,
  direction: 'forward' | 'backward',
): number {
  if (aSurah !== bSurah) {
    return direction === 'backward' ? bSurah - aSurah : aSurah - bSurah;
  }
  return aAyah - bAyah;
}

/**
 * يتحقق هل الآية تقع ضمن نطاق مقرر الطالب المحدد لليوم.
 */
export function isAyahInTargetRange(
  surahNumber: number,
  ayahNumber: number,
  range?: MushafTargetRange | null,
): boolean {
  if (!range) return false;
  const cmpFrom = compareAyahInDirection(
    surahNumber,
    ayahNumber,
    range.fromSurah,
    range.fromAyah,
    range.direction,
  );
  const cmpTo = compareAyahInDirection(
    surahNumber,
    ayahNumber,
    range.toSurah,
    range.toAyah,
    range.direction,
  );
  return cmpFrom >= 0 && cmpTo <= 0;
}

/**
 * يحدد الإجراء الذكي لتعديل نطاق التسميع عند النقر على آية في المصحف:
 * - إذا كانت الآية خارج المقرر (بعد نهايته): «زيادة نطاق التسميع إلى هنا».
 * - إذا كانت الآية داخل المقرر (وقبل نهايته): «تقليص المقرر إلى هذه الآية».
 * - إذا كانت هي نفسها نهاية المقرر الحالية: «نهاية المقرر الحالي».
 */
export function getTargetRangeAdjustmentInfo(
  surahNumber: number,
  ayahNumber: number,
  range?: MushafTargetRange | null,
): TargetRangeAdjustmentInfo {
  if (!range) {
    return { kind: 'none', label: '', targetSurah: surahNumber, targetAyah: ayahNumber };
  }

  const cmpFrom = compareAyahInDirection(
    surahNumber,
    ayahNumber,
    range.fromSurah,
    range.fromAyah,
    range.direction,
  );
  const cmpTo = compareAyahInDirection(
    surahNumber,
    ayahNumber,
    range.toSurah,
    range.toAyah,
    range.direction,
  );

  if (cmpFrom < 0) {
    return {
      kind: 'none',
      label: '',
      targetSurah: surahNumber,
      targetAyah: ayahNumber,
    };
  }

  if (cmpTo === 0) {
    return {
      kind: 'current_end',
      label: 'هذه الآية هي نهاية المقرر الحالي',
      targetSurah: surahNumber,
      targetAyah: ayahNumber,
    };
  }

  if (cmpTo < 0) {
    return {
      kind: 'shrink',
      label: 'تقليص المقرر إلى هذه الآية',
      targetSurah: surahNumber,
      targetAyah: ayahNumber,
    };
  }

  return {
    kind: 'expand',
    label: 'زيادة نطاق التسميع إلى هنا',
    targetSurah: surahNumber,
    targetAyah: ayahNumber,
  };
}

/**
 * أولوية لون تظليل الآية: خطأ (3) ثم تردد (2) ثم تنبيه (1).
 */
const NOTE_TYPE_PRIORITY: Record<MushafNoteType, number> = {
  error: 3,
  hesitation: 2,
  warning: 1,
};

export function getDominantNoteType(notes: MushafNoteItem[]): MushafNoteType | null {
  if (!notes || notes.length === 0) return null;
  let best: MushafNoteType = notes[0].type;
  for (let i = 1; i < notes.length; i++) {
    if (NOTE_TYPE_PRIORITY[notes[i].type] > NOTE_TYPE_PRIORITY[best]) {
      best = notes[i].type;
    }
  }
  return best;
}

/**
 * يعزل ملاحظات المصحف بحيث لا تظهر إلا الملاحظات المنتمية للدورة النشطة الحالية فقط.
 */
export function filterMushafNotesForCycle(
  notes: MushafNoteItem[] | undefined,
  activeCycle?: AcademicCycle | null,
): MushafNoteItem[] {
  if (!Array.isArray(notes) || notes.length === 0) return [];
  if (!activeCycle) {
    // في حال عدم وجود دورة مفعّلة، استبعد فقط الملاحظات المرتبطة بدورات أخرى مغلقة
    return notes.filter((n) => !n.cycleId);
  }

  const startDate = activeCycle.startDate || '';
  const endDate = activeCycle.endDate || '';

  return notes.filter((note) => {
    if (note.cycleId) {
      return note.cycleId === activeCycle.id;
    }
    if (!note.date) return false;
    if (startDate && note.date < startDate) return false;
    if (endDate && note.date > endDate) return false;
    return true;
  });
}

/**
 * يبني مفتاحاً فريداً للكلمة داخل الآية `${idx}:${word}` ويستخرج نص الكلمة منه.
 */
export function buildWordKey(index: number, word: string): string {
  return `${index}:${word}`;
}

export function extractWordFromKey(wordKey: string): string {
  const sep = wordKey.indexOf(':');
  return sep >= 0 ? wordKey.slice(sep + 1) : wordKey;
}

/**
 * يفهرس ملاحظات الطالب حسب السورة ثم يرتب مواضع الأخطاء تصاعدياً برقم الصفحة ثم رقم الآية.
 */
export function buildStudentMushafSummary(
  notes: MushafNoteItem[],
): StudentSurahNotesSummary[] {
  const surahMap = new Map<
    number,
    {
      surahNumber: number;
      surahName: string;
      errorCount: number;
      hesitationCount: number;
      warningCount: number;
      ayahMap: Map<string, MushafNoteItem[]>;
    }
  >();

  for (const note of notes) {
    let entry = surahMap.get(note.surahNumber);
    if (!entry) {
      entry = {
        surahNumber: note.surahNumber,
        surahName: note.surah,
        errorCount: 0,
        hesitationCount: 0,
        warningCount: 0,
        ayahMap: new Map(),
      };
      surahMap.set(note.surahNumber, entry);
    }

    if (note.type === 'error') entry.errorCount++;
    else if (note.type === 'hesitation') entry.hesitationCount++;
    else entry.warningCount++;

    const ayahKey = `${note.surahNumber}:${note.ayah}`;
    const list = entry.ayahMap.get(ayahKey) || [];
    list.push(note);
    entry.ayahMap.set(ayahKey, list);
  }

  const summaries: StudentSurahNotesSummary[] = [];

  for (const entry of surahMap.values()) {
    const ayahGroups: StudentAyahNoteGroup[] = [];
    for (const [key, ayahNotes] of entry.ayahMap.entries()) {
      const sortedNotes = [...ayahNotes].sort(
        (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime(),
      );
      const first = sortedNotes[0];
      ayahGroups.push({
        key,
        surahNumber: first.surahNumber,
        surahName: first.surah,
        ayahNumber: first.ayah,
        ayahText: first.ayahText,
        pageNumber: first.pageNumber,
        dominantType: getDominantNoteType(sortedNotes) || 'error',
        notes: sortedNotes,
      });
    }

    ayahGroups.sort((a, b) =>
      a.pageNumber !== b.pageNumber ? a.pageNumber - b.pageNumber : a.ayahNumber - b.ayahNumber,
    );

    summaries.push({
      surahNumber: entry.surahNumber,
      surahName: entry.surahName,
      errorCount: entry.errorCount,
      hesitationCount: entry.hesitationCount,
      warningCount: entry.warningCount,
      totalNotes: entry.errorCount + entry.hesitationCount + entry.warningCount,
      ayahGroups,
    });
  }

  summaries.sort((a, b) => a.surahNumber - b.surahNumber);
  return summaries;
}

/**
 * يحسب عدّاد الأخطاء الفعلية (`error` فقط) ضمن قائمة ملاحظات، بينما التردد والتنبيه للعرض فقط.
 */
export function countScoringErrors(notes: MushafNoteItem[]): number {
  return notes.reduce((acc, n) => acc + (n.type === 'error' ? 1 : 0), 0);
}
