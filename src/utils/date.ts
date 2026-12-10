/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Compatibility Facade for `src/utils/date.ts` -> `src/core/engines/calendar`
 * Preserves 100% backward compatibility for all consumers importing from `src/utils/date`.
 */

export {
  ACADEMIC_MONTHS,
  formatLocalDate,
  isWeekendDay,
  getHijriParts,
  getGregorianFromHijri,
  clearSchoolWeeksCache,
  getSchoolWeeksFromDate,
  getSchoolWeeksInMonth,
  inferStartDateFromAttendance,
  getCurrentAcademicWeek,
  resetStudentCurrentMonthRecords,
} from '../core/engines/calendar';
