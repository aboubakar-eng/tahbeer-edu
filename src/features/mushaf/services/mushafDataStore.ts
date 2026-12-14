/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * @module src/features/mushaf/services/mushafDataStore
 * مخزن بيانات المصحف العثماني المحلي (604 صفحات) مع التحميل الكسول والفهرسة الفورية داخل Map
 * وإعادة المحاولة التلقائية عبر عدة مسارات لضمان العمل الموثوق على الجوال واللابتوب.
 */

import type { MushafAyah, MushafPageData } from '../types';
import { getStoredServerUrl } from '../../../utils/localAuth';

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

const MUSHAF_RELATIVE_PATH = 'mushaf/mushaf-uthmani-604.json';
const MUSHAF_ROOT_URL = '/mushaf/mushaf-uthmani-604.json';
const MUSHAF_API_URL = '/api/mushaf/pages';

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

function buildMushafCandidateUrls(): string[] {
  const urls: string[] = [];
  const pushUnique = (u: string) => {
    if (u && !urls.includes(u)) urls.push(u);
  };

  // 1. المسار النسبي المرتبط بعنوان الصفحة الحالية (يعمل في الجذر أو أي مسار فرعي)
  if (typeof window !== 'undefined' && window.location?.href) {
    try {
      const baseUri = typeof document !== 'undefined' && document.baseURI ? document.baseURI : window.location.href;
      if (!baseUri.startsWith('about:')) {
        pushUnique(new URL(MUSHAF_RELATIVE_PATH, baseUri).toString());
      }
    } catch {
      // ignore invalid base URI
    }
  }

  // 2. المسار الثابت الجذري ثم مسار الخادم الاحتياطي
  pushUnique(MUSHAF_ROOT_URL);
  pushUnique(MUSHAF_API_URL);

  // 3. في حال ربط اللابتوب/التطبيق بخادم مخصص (LAN أو سحابي)
  try {
    const serverUrl = getStoredServerUrl();
    if (serverUrl) {
      const cleanBase = serverUrl.replace(/\/+$/, '');
      pushUnique(`${cleanBase}${MUSHAF_ROOT_URL}`);
      pushUnique(`${cleanBase}${MUSHAF_API_URL}`);
    }
  } catch {
    // ignore storage errors
  }

  return urls;
}

async function fetchRawPagesFromUrl(url: string, bypassCache: boolean): Promise<RawMushafPage[]> {
  const targetUrl = bypassCache
    ? `${url}${url.includes('?') ? '&' : '?'}t=${Date.now()}`
    : url;

  const res = await fetch(targetUrl, {
    credentials: 'same-origin',
    cache: bypassCache ? 'no-store' : 'default',
    headers: { Accept: 'application/json' },
  });

  if (!res.ok) {
    throw new Error(`HTTP ${res.status}`);
  }

  const contentType = res.headers.get('content-type') || '';
  if (contentType.includes('text/html')) {
    throw new Error('Unexpected HTML response');
  }

  const parsed = (await res.json()) as unknown;
  if (!Array.isArray(parsed) || parsed.length === 0) {
    throw new Error('Empty or invalid Mushaf JSON payload');
  }

  return parsed as RawMushafPage[];
}

/**
 * يحمّل ملف الـ 604 صفحات محلياً (مرة واحدة فقط) ويفهرسه داخل Map<number, MushafPageData>.
 * يتجاوز أخطاء الكاش العالق أو المسارات الفرعية عبر إعادة المحاولة التلقائية.
 */
export async function loadMushafPagesMap(): Promise<Map<number, MushafPageData>> {
  if (pagesMapCache) return pagesMapCache;
  if (loadingPromise) return loadingPromise;

  loadingPromise = (async () => {
    const candidates = buildMushafCandidateUrls();
    let rawPages: RawMushafPage[] | null = null;
    let lastError: unknown = null;

    for (const url of candidates) {
      try {
        rawPages = await fetchRawPagesFromUrl(url, false);
        break;
      } catch (firstErr) {
        lastError = firstErr;
        try {
          // إعادة المحاولة مع تجاوز كاش المتصفح و Service Worker
          rawPages = await fetchRawPagesFromUrl(url, true);
          break;
        } catch (retryErr) {
          lastError = retryErr;
        }
      }
    }

    if (!rawPages) {
      const reason = lastError instanceof Error ? lastError.message : 'تعذر الاتصال بملف المصحف';
      throw new Error(`تعذر تحميل بيانات المصحف المحلي (${reason})`);
    }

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
