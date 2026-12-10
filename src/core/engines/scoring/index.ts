/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Barrel export for Unified Results & Scoring Engines.
 */

export type {
  ScoringPenaltiesSettings,
  DailyScoreResult,
  WeekScoreResult,
  MonthScoreResult,
  UnifiedCohortSummary,
} from './scoringConfigAndIndexes';

export {
  aggregatePeriodScore,
  loadScoringSettings,
  clearScoringSettingsCache,
  getStudentAttendanceFast,
  getStudentAttendanceForDateFast,
  getProgressRecordForDateFast,
  getStudentStateSignature,
} from './scoringConfigAndIndexes';

export { calculateDailyStudentScore } from './dailyScoring';

export {
  calculateStudentWeekScore,
  calculateStudentMonthScore,
  calculateStudentYearScore,
  calculateStudentCycleWeekScore,
  calculateStudentCycleScore,
} from './periodScoring';

export {
  calculateCircleAverage,
  calculateUnifiedWeekCohortSummary,
  calculateUnifiedMonthCohortSummary,
  calculateUnifiedCycleWeekCohortSummary,
  calculateUnifiedCycleCohortSummary,
} from './cohortScoring';

export type {
  UnifiedPenaltiesSettings,
  UnifiedBehaviorEvent,
  UnifiedAttendanceDayPoint,
  UnifiedStudentPeriodEvaluation,
  UnifiedRankingCriterion,
  UnifiedCircleEvaluation,
  EvaluateUnifiedScopeContext,
  EvaluateUnifiedScopeOptions,
} from './unifiedEvaluation';

export {
  loadUnifiedPenaltiesSettings,
  getUnifiedPenaltiesSignature,
  getEffectiveStudentJoinDate,
  isStudentOnLeaveForDate,
  resolveBehaviorRangeSummary,
  evaluateStudentUnifiedPeriod,
  evaluateUnifiedCohortCircles,
} from './unifiedEvaluation';

export { formatLocalDate, isWeekendDay } from '../calendar';
