/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Academic Cycle & School Weeks Engine
 * Manages 4-week academic cycles, start-date inference, active week calculation,
 * and current cycle record reset. Ready for Independent Academic Cycles (AcademicCycle).
 */

const schoolWeeksCache = new Map<string, any[]>();

/**
 * Clears the memoized school weeks cache when cycle start date changes.
 */
export function clearSchoolWeeksCache() {
  schoolWeeksCache.clear();
}

/**
 * Computes 4 consecutive 7-day school weeks starting from startDateStr.
 */
export function getSchoolWeeksFromDate(startDateStr: string) {
  let weeks = [];
  
  let currentGroupStart: Date;
  if (startDateStr.includes('-')) {
    const parts = startDateStr.split('-');
    currentGroupStart = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]), 0, 0, 0, 0);
  } else {
    currentGroupStart = new Date(startDateStr);
    currentGroupStart.setHours(0, 0, 0, 0);
  }

  for (let i = 0; i < 4; i++) {
      let schoolEnd = new Date(currentGroupStart);
      schoolEnd.setDate(schoolEnd.getDate() + 6);
      schoolEnd.setHours(23, 59, 59, 999);
      
      weeks.push({
          weekNum: i + 1,
          start: new Date(currentGroupStart),
          end: new Date(schoolEnd)
      });
      
      currentGroupStart.setDate(currentGroupStart.getDate() + 7);
  }
  return weeks;
}

/**
 * Resolves the 4 academic weeks for a given cycle/month using explicit customStartDate or saved start date.
 */
export function getSchoolWeeksInMonth(year: number, month: number, customStartDate?: string) {
  // Always prioritize explicit customStartDate (e.g., from an archive or prop), otherwise use saved cycle start date
  let effectiveStartDate = customStartDate && customStartDate.trim() ? customStartDate.trim() : undefined;
  if (!effectiveStartDate && typeof window !== 'undefined') {
    try {
      const savedStartDate = localStorage.getItem('sms_academic_month_start_date');
      if (savedStartDate && savedStartDate.trim()) {
        effectiveStartDate = savedStartDate.trim();
      }
    } catch (e) {
      // Ignore localStorage errors
    }
  }

  // Wait for the user to set the actual cycle start date rather than guessing from Hijri calendar
  if (!effectiveStartDate) {
    return [];
  }

  const cacheKey = `${year}-${month}-${effectiveStartDate}`;
  if (schoolWeeksCache.has(cacheKey)) {
    return schoolWeeksCache.get(cacheKey)!;
  }

  const weeks = getSchoolWeeksFromDate(effectiveStartDate);
  schoolWeeksCache.set(cacheKey, weeks);
  return weeks;
}

/**
 * Infers the Sunday start date (YYYY-MM-DD) from the earliest attendance record in a snapshot.
 */
export function inferStartDateFromAttendance(attendance: any[]): string | undefined {
  if (!attendance || attendance.length === 0) return undefined;
  
  const dates = attendance.map(a => {
    if (!a.date || typeof a.date !== 'string') return NaN;
    const [y, m, d] = a.date.split('-');
    return new Date(Number(y), Number(m) - 1, Number(d)).getTime();
  }).filter(t => !isNaN(t));
  
  if (dates.length === 0) return undefined;

  const minDate = new Date(Math.min(...dates));
  const dayOfWeek = minDate.getDay(); // 0 is Sunday
  minDate.setDate(minDate.getDate() - dayOfWeek);
  
  // Format to YYYY-MM-DD local time
  const y = minDate.getFullYear();
  const m = String(minDate.getMonth() + 1).padStart(2, '0');
  const d = String(minDate.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Returns the current academic week number (1, 2, 3, or 4)
 * dynamically calculated based on today's date and the configured academic month start date.
 */
export function getCurrentAcademicWeek(_year?: number, _month?: number, customStartDate?: string): number {
  const now = new Date();
  let savedStartDate = customStartDate && customStartDate.trim() ? customStartDate.trim() : undefined;
  if (!savedStartDate && typeof localStorage !== 'undefined') {
    try {
      const fromStorage = localStorage.getItem('sms_academic_month_start_date');
      if (fromStorage && fromStorage.trim()) {
        savedStartDate = fromStorage.trim();
      }
    } catch (e) {}
  }

  // Compute directly and deterministically from the user-configured cycle start date
  if (savedStartDate) {
    const schoolWeeks = getSchoolWeeksFromDate(savedStartDate);
    if (!schoolWeeks || schoolWeeks.length === 0) return 1;
    const nowTime = now.getTime();
    for (const w of schoolWeeks) {
      const startT = new Date(w.start).getTime();
      const endT = new Date(w.end).getTime();
      if (nowTime >= startT && nowTime <= endT) {
        return w.weekNum;
      }
    }
    // If date is before first week start
    if (nowTime < new Date(schoolWeeks[0].start).getTime()) {
      return 1;
    }
    // If date is after last week
    return schoolWeeks[schoolWeeks.length - 1].weekNum;
  }

  return 1;
}

/**
 * Resets a student's memorization, cumulative, and review records for the current 4-week academic cycle,
 * without affecting any archived records (MonthArchive) or other months.
 */
export function resetStudentCurrentMonthRecords(
  student: any,
  year: number,
  month: number,
  customStartDate?: string
): any {
  const weeks = getSchoolWeeksInMonth(year, month, customStartDate);
  const cycleStartMs = weeks[0]?.start.getTime() ?? 0;
  const cycleEndMs = (weeks[weeks.length - 1]?.end.getTime() ?? Infinity) + 86400000;

  // 1. Filter dailyProgressRecords
  const existingDaily = student.dailyProgressRecords || [];
  const filteredDaily = existingDaily.filter((rec: any) => {
    if (!rec.date) return true;
    const parts = rec.date.split('T')[0].split('-').map(Number);
    if (parts.length === 3) {
      const recMs = new Date(parts[0], parts[1] - 1, parts[2]).getTime();
      // If within current cycle, remove it!
      if (recMs >= cycleStartMs && recMs <= cycleEndMs) {
        return false;
      }
    }
    return true;
  });

  // 2. Clean trackingData for weeks 1-4
  const existingTracking = { ...(student.trackingData || {}) };
  Object.keys(existingTracking).forEach((k) => {
    if (/^[1-4]-/.test(k) || k === 'monthTracking' || k.startsWith('monthTracking')) {
      delete existingTracking[k];
    }
  });

  // 3. Clean manualTrackingData for this year-month
  const existingManual = { ...(student.manualTrackingData || {}) };
  Object.keys(existingManual).forEach((k) => {
    if (k.startsWith(`${year}-${month}-`)) {
      delete existingManual[k];
    }
  });

  return {
    ...student,
    dailyProgressRecords: filteredDaily,
    trackingData: existingTracking,
    manualTrackingData: existingManual,
  };
}
