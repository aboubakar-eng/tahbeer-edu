/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Barrel export for Quran Lines, Curriculum, Plan Progression, and Weekly Targets Engines.
 */

export type { AyahCoordinate } from './mushafLines';
export {
  getAyahCoordinate,
  calculateLinesBetween,
  linesToPages,
  linesToFriendlyPages,
  pagesToLines,
  parseArabicDecimalInput,
  getNextAyah,
  formatQuranSegmentText,
  calculateSegmentLines,
} from './mushafLines';

export {
  calculateTargetSegment,
  calculateCumulativeSegment,
  getQuranBlockEnd,
} from './curriculumSegments';

export {
  advanceStudentPlan,
  getNextReviewBlock,
  createDefaultSmartPlan,
  resolveWeeklyConsolidatedOldReviewBlock,
  resolveNextMemorizationStart,
  deriveLastReachedFromPlan,
  hasConfiguredSmartPlan,
  resolveStudentSmartPlan,
  clampDirectMemorizationStart,
} from './planProgression';

export type { StudentWeeklyTargetResult } from './weeklyTargets';
export {
  getCircleRecitationSettings,
  isMemorizationOffDay,
  calculateStudentWeeklyTarget,
  calculateStudentSmartStats,
} from './weeklyTargets';
