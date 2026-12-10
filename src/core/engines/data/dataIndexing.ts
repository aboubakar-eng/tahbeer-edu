/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Centralized Data Processing & Caching Engine ("Compute Once, Cache Often")
 * Eliminates O(N * M) linear scans across students, attendance records, and circles.
 */

import { Student, Circle, Teacher, AttendanceRecord } from '../../../types';
import { getStudentAttendanceFast } from '../scoring';

export interface AttendanceIndex {
  byStudentId: Map<string, AttendanceRecord[]>;
  byDate: Map<string, AttendanceRecord[]>;
  byStudentAndDate: Map<string, AttendanceRecord>;
}

const _attendanceIndexWeakMap = new WeakMap<AttendanceRecord[], AttendanceIndex>();
const _EMPTY_RECORDS: AttendanceRecord[] = [];

/**
 * Builds or retrieves a cached O(1) index for any AttendanceRecord[] reference.
 */
export function getAttendanceIndex(records: AttendanceRecord[]): AttendanceIndex {
  if (!records || records.length === 0) {
    return {
      byStudentId: new Map(),
      byDate: new Map(),
      byStudentAndDate: new Map(),
    };
  }

  let indexed = _attendanceIndexWeakMap.get(records);
  if (indexed) return indexed;

  const byStudentId = new Map<string, AttendanceRecord[]>();
  const byDate = new Map<string, AttendanceRecord[]>();
  const byStudentAndDate = new Map<string, AttendanceRecord>();

  for (let i = 0; i < records.length; i++) {
    const r = records[i];
    if (!r || r.isDeleted) continue;

    if (r.studentId) {
      let sList = byStudentId.get(r.studentId);
      if (!sList) {
        sList = [];
        byStudentId.set(r.studentId, sList);
      }
      sList.push(r);
    }

    if (r.date) {
      let dList = byDate.get(r.date);
      if (!dList) {
        dList = [];
        byDate.set(r.date, dList);
      }
      dList.push(r);
    }

    if (r.studentId && r.date) {
      byStudentAndDate.set(`${r.studentId}_${r.date}`, r);
    }
  }

  indexed = { byStudentId, byDate, byStudentAndDate };
  _attendanceIndexWeakMap.set(records, indexed);
  return indexed;
}

/**
 * Returns attendance records for a student in O(1) using WeakMap cache.
 */
export function getRecordsForStudentO1(records: AttendanceRecord[], studentId: string): AttendanceRecord[] {
  return getStudentAttendanceFast(records, studentId);
}

/**
 * Returns attendance records for a specific date in O(1) using WeakMap cache.
 */
export function getRecordsForDateO1(records: AttendanceRecord[], date: string): AttendanceRecord[] {
  if (!records || records.length === 0) return _EMPTY_RECORDS;
  return getAttendanceIndex(records).byDate.get(date) || _EMPTY_RECORDS;
}

/**
 * High-speed LRU-like in-memory cache for calculateStudentStats results.
 */
const _studentStatsCache = new Map<string, any>();
const MAX_STATS_CACHE_SIZE = 6000;

export function buildStudentStatsCacheKey(
  student: Student,
  studentAtt: AttendanceRecord[],
  period: string,
  year: number,
  month: number,
  week: number,
  dateStr: string,
  customStartDate?: string,
  archivesLen: number = 0,
  penaltiesSig: string = ''
): string {
  const progLen = student.dailyProgressRecords?.length || 0;
  const lastProgDate = progLen > 0 ? student.dailyProgressRecords![progLen - 1]?.date || '' : '';
  const attLen = studentAtt.length;
  const lastAtt = attLen > 0 ? `${studentAtt[0]?.date}_${studentAtt[0]?.status}_${studentAtt[attLen - 1]?.date}_${studentAtt[attLen - 1]?.status}` : '';
  const behLen = student.behaviorNotes?.length || 0;
  const trackKeysLen = student.trackingData ? Object.keys(student.trackingData).length : 0;

  return `${student.id}|${student.updatedAt || ''}|${student.enrollmentStatus || 'regular'}|${attLen}:${lastAtt}|${progLen}:${lastProgDate}|${behLen}|${trackKeysLen}|${period}|${year}|${month}|${week}|${dateStr}|${customStartDate || ''}|${archivesLen}|${penaltiesSig}`;
}

export function getCachedStudentStats(key: string): any | undefined {
  return _studentStatsCache.get(key);
}

export function setCachedStudentStats(key: string, value: any): void {
  if (_studentStatsCache.size >= MAX_STATS_CACHE_SIZE) {
    // Evict oldest 25% entries
    const keysToDelete = Array.from(_studentStatsCache.keys()).slice(0, 1500);
    for (let i = 0; i < keysToDelete.length; i++) {
      _studentStatsCache.delete(keysToDelete[i]);
    }
  }
  _studentStatsCache.set(key, value);
}

export function clearStudentStatsCache(): void {
  _studentStatsCache.clear();
}

let _statsCacheListenerRegistered = false;
if (typeof window !== 'undefined' && !_statsCacheListenerRegistered) {
  _statsCacheListenerRegistered = true;
  window.addEventListener('sms-penalties-settings-updated', () => {
    clearStudentStatsCache();
  });
}

/**
 * Builds fast lookup Maps for Circles and Teachers
 */
export function buildEntityMaps(circles: Circle[], teachers: Teacher[], students: Student[]) {
  const circleById = new Map<string, Circle>();
  const circleNameById = new Map<string, string>();
  const teacherById = new Map<string, Teacher>();
  const studentsByCircleId = new Map<string, Student[]>();

  for (let i = 0; i < circles.length; i++) {
    const c = circles[i];
    circleById.set(c.id, c);
    circleNameById.set(c.id, c.name);
  }

  for (let i = 0; i < teachers.length; i++) {
    const t = teachers[i];
    teacherById.set(t.id, t);
  }

  for (let i = 0; i < students.length; i++) {
    const s = students[i];
    const cId = s.circleId || '__unassigned__';
    let list = studentsByCircleId.get(cId);
    if (!list) {
      list = [];
      studentsByCircleId.set(cId, list);
    }
    list.push(s);
  }

  return {
    circleById,
    circleNameById,
    teacherById,
    studentsByCircleId,
  };
}
