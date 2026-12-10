/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Compatibility Facade for `src/utils/scoringEngine.ts` -> `src/core/engines/scoring`
 * Preserves 100% backward compatibility for all consumers importing from `src/utils/scoringEngine`.
 */

export type {
  ScoringPenaltiesSettings,
  DailyScoreResult,
  WeekScoreResult,
  MonthScoreResult,
  UnifiedCohortSummary,
  UnifiedPenaltiesSettings,
  UnifiedBehaviorEvent,
  UnifiedAttendanceDayPoint,
  UnifiedStudentPeriodEvaluation,
  UnifiedRankingCriterion,
  UnifiedCircleEvaluation,
} from '../core/engines/scoring';

export {
  aggregatePeriodScore,
  loadScoringSettings,
  clearScoringSettingsCache,
  getStudentAttendanceFast,
  getStudentAttendanceForDateFast,
  getProgressRecordForDateFast,
  getStudentStateSignature,
  formatLocalDate,
  isWeekendDay,
  calculateDailyStudentScore,
  calculateStudentWeekScore,
  calculateStudentMonthScore,
  calculateStudentYearScore,
  calculateCircleAverage,
  calculateUnifiedWeekCohortSummary,
  calculateUnifiedMonthCohortSummary,
  loadUnifiedPenaltiesSettings,
  getUnifiedPenaltiesSignature,
  getEffectiveStudentJoinDate,
  resolveBehaviorRangeSummary,
  evaluateStudentUnifiedPeriod,
  evaluateUnifiedCohortCircles,
} from '../core/engines/scoring';
