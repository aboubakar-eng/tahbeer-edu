/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * @module src/features/mushaf/services/mushafDataStore
 * مخزن بيانات المصحف العثماني المحلي (604 صفحات) مع التحميل الكسول والفهرسة الفورية داخل Map.
 */

import type { MushafAyah, MushafPageData } from '../types';

interface RawMushafAyah {
  surah: string;
  surahNumber: number;
  ayahNumber: number;
  text: string;
  words?: string[];
}

interface RawMushafPage {
  pageNumber: number;
  juzNumber: number;
  surahHeader: string;
  ayahs: RawMushafAyah[];
}

const MUSHAF_JSON_URL = '/mushaf/mushaf-uthmani-604.json';

let pagesMapCache: Map<number, MushafPageData> | null = null;
let loadingPromise: Promise<Map<number, MushafPageData>> | null = null;

function hydratePage(raw: RawMushafPage): MushafPageData {
  const ayahs: MushafAyah[] = (raw.ayahs || []).map((a) => ({
    surah: a.surah,
    surahNumber: a.surahNumber,
    ayahNumber: a.ayahNumber,
    text: a.text,
    words: Array.isArray(a.words) && a.words.length > 0 ? a.words : a.text.split(/\s+/).filter(Boolean),
  }));

  return {
    pageNumber: raw.pageNumber,
    juzNumber: raw.juzNumber,
    surahHeader: raw.surahHeader,
    ayahs,
  };
}

/**
 * يحمّل ملف الـ 604 صفحات محلياً (مرة واحدة فقط) ويفهرسه داخل Map<number, MushafPageData>.
 */
export async function loadMushafPagesMap(): Promise<Map<number, MushafPageData>> {
  if (pagesMapCache) return pagesMapCache;
  if (loadingPromise) return loadingPromise;

  loadingPromise = (async () => {
    const res = await fetch(MUSHAF_JSON_URL, { cache: 'force-cache' });
    if (!res.ok) {
      throw new Error(`تعذر تحميل بيانات المصحف المحلي (${res.status})`);
    }
    const rawPages = (await res.json()) as RawMushafPage[];
    const map = new Map<number, MushafPageData>();
    for (const raw of rawPages) {
      if (raw && typeof raw.pageNumber === 'number') {
        map.set(raw.pageNumber, hydratePage(raw));
      }
    }
    pagesMapCache = map;
    return map;
  })().catch((err) => {
    loadingPromise = null;
    throw err;
  });

  return loadingPromise;
}

/**
 * استرجاع صفحة مفردة (1 إلى 604) من الفهرس المحمّل في الذاكرة.
 */
export function getMushafPageSync(pageNumber: number): MushafPageData | undefined {
  if (!pagesMapCache) return undefined;
  const clamped = Math.max(1, Math.min(604, Math.floor(pageNumber)));
  return pagesMapCache.get(clamped);
}

/**
 * استخراج نطاق صفحات محدد [startPage, endPage] من المصحف المفهرس.
 */
export function getMushafPagesInRange(
  pagesMap: Map<number, MushafPageData>,
  startPage: number,
  endPage: number,
): MushafPageData[] {
  const from = Math.max(1, Math.min(604, Math.min(startPage, endPage)));
  const to = Math.max(1, Math.min(604, Math.max(startPage, endPage)));
  const result: MushafPageData[] = [];
  for (let p = from; p <= to; p++) {
    const page = pagesMap.get(p);
    if (page) result.push(page);
  }
  return result;
}

/**
 * البحث عن آية محددة برقم السورة ورقم الآية وإرجاع الصفحة والآية.
 */
export function findAyahInMushaf(
  pagesMap: Map<number, MushafPageData>,
  surahNumber: number,
  ayahNumber: number,
): { pageNumber: number; ayah: MushafAyah } | null {
  for (const [pageNumber, page] of pagesMap.entries()) {
    const found = page.ayahs.find(
      (a) => a.surahNumber === surahNumber && a.ayahNumber === ayahNumber,
    );
    if (found) {
      return { pageNumber, ayah: found };
    }
  }
  return null;
}

/**
 * استخراج قائمة السور المتوفرة داخل نطاق صفحات محدد مع أول صفحة لكل سورة في النطاق.
 */
export function getSurahsInPageRange(
  pagesMap: Map<number, MushafPageData>,
  minPage: number,
  maxPage: number,
): Array<{ surahNumber: number; surahName: string; firstPage: number }> {
  const seen = new Map<number, { surahNumber: number; surahName: string; firstPage: number }>();
  const pages = getMushafPagesInRange(pagesMap, minPage, maxPage);
  for (const page of pages) {
    for (const ayah of page.ayahs) {
      if (!seen.has(ayah.surahNumber)) {
        seen.set(ayah.surahNumber, {
          surahNumber: ayah.surahNumber,
          surahName: ayah.surah,
          firstPage: page.pageNumber,
        });
      }
    }
  }
  return Array.from(seen.values());
}
