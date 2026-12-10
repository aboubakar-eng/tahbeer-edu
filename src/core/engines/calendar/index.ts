/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Barrel export for Calendar & Academic Cycles Engines.
 */

export {
  ACADEMIC_MONTHS,
  formatLocalDate,
  isWeekendDay,
  getHijriParts,
  getGregorianFromHijri,
} from './hijriCalendar';

export {
  clearSchoolWeeksCache,
  getSchoolWeeksFromDate,
  getSchoolWeeksInMonth,
  inferStartDateFromAttendance,
  getCurrentAcademicWeek,
  resetStudentCurrentMonthRecords,
} from './academicCycles';

export {
  CYCLE_DURATION_METHODS,
  CYCLE_DURATION_PRESETS,
  normalizeIsoDateOnly,
  parseIsoDateLocal,
  formatIsoDateLocal,
  addDaysToIsoDate,
  enumerateIsoDates,
  isFridayOrSaturday,
  computeCycleEndDateFromWeeks,
  inferWeeksCountFromRange,
  mapWeeksCountToPreset,
  inferWeeksCountFromPreset,
  computeCycleEndDateFromPreset,
  resolveCycleEndDate,
  getCycleWeeksCount,
  getCycleActualYear,
  getArchiveActualYear,
  sortCyclesOldestFirst,
  sortArchivesOldestFirst,
  validateCycleDateRange,
  doesHolidayApplyToDate,
  getHolidayForDate,
  getDayOffReason,
  isCycleWorkingDay,
  generateCycleWeeks,
  resolveCycleWeekForDate,
  getActiveCycleWeekNumber,
  createAcademicCycleRecord,
} from './cyclesEngine';
export type {
  CycleDurationMethodOption,
  CycleDurationPresetOption,
  ResolvedCycleDateContext,
} from './cyclesEngine';

export {
  normalizeStudentJoinAndHistory,
  recordStudentCircleMembershipChange,
  resolveStudentCircleAtDate,
  getStudentCircleIntervalsInRange,
} from './studentCircleHistory';

export {
  buildCycleArchiveSnapshot,
  resolveArchiveViewProjection,
} from './cycleArchiveBuilder';
export type { BuildCycleArchiveParams, ArchiveReadOnlyProjection } from './cycleArchiveBuilder';

export {
  inferLegacyArchiveDateRange,
  migrateLegacyArchivesAndCycles,
} from './legacyArchiveMigration';
export type {
  LegacyArchiveMigrationInput,
  LegacyArchiveMigrationResult,
} from './legacyArchiveMigration';

