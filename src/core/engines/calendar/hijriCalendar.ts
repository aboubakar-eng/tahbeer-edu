/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Hijri & Gregorian Calendar Engine (Umm al-Qura)
 * Pure date formatting and Hijri/Gregorian conversion with memoized lookup caches.
 */

export const ACADEMIC_MONTHS = ['محرم', 'صفر', 'ربيع الأول', 'ربيع الآخر', 'جمادى الأولى', 'جمادى الآخرة', 'رجب', 'شعبان', 'رمضان', 'شوال', 'ذو القعدة', 'ذو الحجة'];

// Shared singleton formatter for high performance
const hijriFormatter = new Intl.DateTimeFormat('en-US-u-ca-islamic-umalqura', { 
  timeZone: 'Asia/Riyadh', 
  calendar: 'islamic-umalqura',
  day: 'numeric',
  month: 'numeric',
  year: 'numeric'
});

// Cache for date calculations
const hijriPartsCache = new Map<string, { day: number; month: number; year: number }>();
const gregorianFromHijriCache = new Map<string, Date>();

/**
 * Formats a Date instance into local YYYY-MM-DD string.
 */
export function formatLocalDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/**
 * Checks whether a YYYY-MM-DD date falls on a weekend day (Friday=5 or Saturday=6).
 */
export function isWeekendDay(dateStr: string): boolean {
  if (!dateStr) return false;
  try {
    const parts = dateStr.split("T")[0].split("-").map(Number);
    if (parts.length === 3) {
      const dt = new Date(parts[0], parts[1] - 1, parts[2]);
      const day = dt.getDay(); // 0=Sun, 1=Mon, 2=Tue, 3=Wed, 4=Thu, 5=Fri, 6=Sat
      return day === 5 || day === 6;
    }
  } catch (e) {
    // fallback
  }
  return false;
}

/**
 * Extracts 0-indexed Hijri month, day, and year using Umm al-Qura calendar.
 */
export function getHijriParts(date: string | Date | number) {
  try {
    const key = typeof date === 'string' ? date : (date instanceof Date ? date.toISOString().split('T')[0] : String(date));
    if (hijriPartsCache.has(key)) {
      return hijriPartsCache.get(key)!;
    }

    const d = new Date(date);
    if (isNaN(d.getTime())) return { day: 1, month: 0, year: 1447 };
    
    const parts = hijriFormatter.formatToParts(d);
    
    const normalizeDigits = (str: string) => {
      return str.replace(/[٠-٩]/g, (digit) => (digit.charCodeAt(0) - 0x0660).toString()).replace(/[^0-9]/g, '');
    };
    
    let dayStr = parts.find(p => p.type === 'day')?.value || '1';
    let monthStr = parts.find(p => p.type === 'month')?.value || '1';
    let yearStr = parts.find(p => p.type === 'year')?.value || '1447';
    
    let day = parseInt(normalizeDigits(dayStr)) || 1;
    let month = parseInt(normalizeDigits(monthStr)) || 1; // 1 to 12
    let year = parseInt(normalizeDigits(yearStr)) || 1447;
    
    const result = { day, month: month - 1, year }; // 0-indexed month
    if (key) hijriPartsCache.set(key, result);
    return result;
  } catch (e) {
    return { day: 1, month: 0, year: 1447 };
  }
}

/**
 * Approximates and resolves the exact Gregorian Date for a given Hijri (year, 0-indexed month, day).
 */
export function getGregorianFromHijri(year: number, month: number, day: number): Date {
  const cacheKey = `${year}-${month}-${day}`;
  if (gregorianFromHijriCache.has(cacheKey)) {
    return new Date(gregorianFromHijriCache.get(cacheKey)!);
  }

  // Approximation brute-force to quickly find the date.
  let guess = new Date();
  const currentHijri = getHijriParts(guess);
  const yearDiff = year - currentHijri.year;
  const monthDiff = month - currentHijri.month;
  const totalDaysDiff = (yearDiff * 354) + (monthDiff * 29.5);
  guess.setDate(guess.getDate() + Math.round(totalDaysDiff));

  for (let i = 0; i < 400; i++) {
    const parts = getHijriParts(guess);
    if (parts.year === year && parts.month === month && parts.day === day) {
      gregorianFromHijriCache.set(cacheKey, new Date(guess));
      return new Date(guess);
    }
    if (parts.year > year || (parts.year === year && parts.month > month) || (parts.year === year && parts.month === month && parts.day > day)) {
      guess.setDate(guess.getDate() - 1);
    } else {
      guess.setDate(guess.getDate() + 1);
    }
  }
  gregorianFromHijriCache.set(cacheKey, new Date(guess));
  return guess; 
}
