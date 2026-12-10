/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Compatibility Facade for `src/utils/quranLinesEngine.ts` -> `src/core/engines/quran`
 * Preserves 100% backward compatibility for all consumers importing from `src/utils/quranLinesEngine`.
 */

export type {
  AyahCoordinate,
  StudentWeeklyTargetResult,
} from '../core/engines/quran';

export {
  getAyahCoordinate,
  calculateLinesBetween,
  linesToPages,
  getNextAyah,
  formatQuranSegmentText,
  calculateSegmentLines,
  calculateTargetSegment,
  calculateCumulativeSegment,
  getQuranBlockEnd,
  advanceStudentPlan,
  getNextReviewBlock,
  createDefaultSmartPlan,
  getCircleRecitationSettings,
  isMemorizationOffDay,
  calculateStudentWeeklyTarget,
  calculateStudentSmartStats,
} from '../core/engines/quran';
