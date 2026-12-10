/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Barrel export for Data Indexing & Caching Engines.
 */

export type { AttendanceIndex } from './dataIndexing';
export {
  getAttendanceIndex,
  getRecordsForStudentO1,
  getRecordsForDateO1,
  buildStudentStatsCacheKey,
  getCachedStudentStats,
  setCachedStudentStats,
  clearStudentStatsCache,
  buildEntityMaps,
} from './dataIndexing';
