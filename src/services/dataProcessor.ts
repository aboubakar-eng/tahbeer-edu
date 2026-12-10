/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Compatibility Facade for `src/services/dataProcessor.ts` -> `src/core/engines/data`
 * Preserves 100% backward compatibility for all consumers importing from `src/services/dataProcessor`.
 */

export type { AttendanceIndex } from '../core/engines/data';

export {
  getAttendanceIndex,
  getRecordsForStudentO1,
  getRecordsForDateO1,
  buildStudentStatsCacheKey,
  getCachedStudentStats,
  setCachedStudentStats,
  clearStudentStatsCache,
  buildEntityMaps,
} from '../core/engines/data';
