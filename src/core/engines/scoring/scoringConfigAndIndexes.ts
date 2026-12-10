/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Scoring Settings & Fast O(1) WeakMap Record Indexing Engine
 * Provides scoring weights/penalties loading and WeakMap-backed O(1) lookups
 * for student attendance and daily progress records.
 */

import { Student, AttendanceRecord, DailyProgressRecord, AttendanceStatus } from '../../../types';

export interface ScoringPenaltiesSettings {
  weightAcademic?: number;    // default 60
  weightAttendance?: number;  // default 25
  weightBehavior?: number;    // default 15
  penaltyLate?: number;        // default 2.5
  penaltyExcused?: number;     // default 0
  penaltyUnexcused?: number;   // default 5
  penaltyMistake?: number;     // default 0.5
}

export interface DailyScoreResult {
  date: string;
  academicScore: number;    // 0 to 100
  attendanceScore: number;  // 0 to 100
  behaviorScore: number;    // 0 to 100
  compositeScore: number;   // 0 to 100
  attendanceStatus: AttendanceStatus | 'unrecorded';
  hasRecitation: boolean;
  memPages: number;
  cumPages: number;
  revPages: number;
  mistakes: number;
}

export interface WeekScoreResult {
  weekNum: number;
  week: number;
  startDateIso: string;
  endDateIso: string;
  start: Date;
  end: Date;
  compositeScore: number;
  totalWeeklyAvg: number;
  academicScore: number;
  academicAverage: number;
  attendanceScore: number;
  behaviorScore: number;
  memAmount: number;
  cumAmount: number;
  revAmount: number;
  memTotal: number;
  cumTotal: number;
  revTotal: number;
  memScore: number;
  cumScore: number;
  revScore: number;
  mistakes: number;
  presentDays: number;
  lateDays: number;
  absentDays: number;
  excusedDays: number;
  presentCount: number;
  validSchoolDays: number;
  totalWorkingDays: number;
  hasData: boolean;
}

export interface MonthScoreResult {
  year: number;
  month: number;
  compositeScore: number;
  academicScore: number;
  attendanceScore: number;
  behaviorScore: number;
  weeks: WeekScoreResult[];
  totalMemAmount: number;
  totalCumAmount: number;
  totalRevAmount: number;
  totalMistakes: number;
  presentDays: number;
  lateDays: number;
  absentDays: number;
  excusedDays: number;
  hasData: boolean;
}

export interface UnifiedCohortSummary {
  allStudentsScore: number;      // النسبة لكل الحلقة / لكل الطلاب
  attendeesOnlyScore: number;    // النسبة للحضور فقط
  totalStudentsCount: number;    // إجمالي طلاب الفئة
  attendeesCount: number;        // عدد الحضور الفعلي (من لديهم بيانات رصد)
  memAmount: number;
  cumAmount: number;
  revAmount: number;
  mistakes: number;
  memExpected: number;
  cumExpected: number;
  revExpected: number;
}

/**
 * Calculates the rounded arithmetic mean of valid numeric scores.
 */
export function aggregatePeriodScore(scores: number[]): number {
  if (!scores || scores.length === 0) return 0;
  const valid = scores.filter((s) => s !== null && s !== undefined && !isNaN(s));
  if (valid.length === 0) return 0;
  return Math.round(valid.reduce((a, b) => a + b, 0) / valid.length);
}

let _cachedScoringSettings: ScoringPenaltiesSettings | null = null;
let _cachedScoringSettingsAt = 0;
let _scoringListenerRegistered = false;

export function clearScoringSettingsCache(): void {
  _cachedScoringSettings = null;
  _cachedScoringSettingsAt = 0;
}

if (typeof window !== 'undefined' && !_scoringListenerRegistered) {
  _scoringListenerRegistered = true;
  window.addEventListener('sms-penalties-settings-updated', () => {
    clearScoringSettingsCache();
  });
}

/**
 * Loads scoring weights and penalty settings with a 1.5s TTL cache.
 */
export function loadScoringSettings(): ScoringPenaltiesSettings {
  if (typeof localStorage === "undefined") {
    return {
      weightAcademic: 60,
      weightAttendance: 25,
      weightBehavior: 15,
      penaltyLate: 2.5,
      penaltyExcused: 0,
      penaltyUnexcused: 5,
      penaltyMistake: 0.5,
    };
  }

  const now = Date.now();
  if (_cachedScoringSettings && now - _cachedScoringSettingsAt < 1500) {
    return _cachedScoringSettings;
  }

  _cachedScoringSettings = {
    weightAcademic: parseFloat(localStorage.getItem("sms_weight_academic") || "60"),
    weightAttendance: parseFloat(localStorage.getItem("sms_weight_attendance") || "25"),
    weightBehavior: parseFloat(localStorage.getItem("sms_weight_behavior") || "15"),
    penaltyLate: parseFloat(localStorage.getItem("sms_penalty_late") || "2.5"),
    penaltyExcused: parseFloat(localStorage.getItem("sms_penalty_excused") || "0"),
    penaltyUnexcused: parseFloat(localStorage.getItem("sms_penalty_unexcused") || "5"),
    penaltyMistake: parseFloat(localStorage.getItem("sms_penalty_mistake") || "0.5"),
  };
  _cachedScoringSettingsAt = now;
  return _cachedScoringSettings;
}

const _attendanceByStudentWeakMap = new WeakMap<AttendanceRecord[], Map<string, AttendanceRecord[]>>();
const _attendanceByStudentDateWeakMap = new WeakMap<AttendanceRecord[], Map<string, Map<string, AttendanceRecord>>>();
const _progressByDateWeakMap = new WeakMap<DailyProgressRecord[], Map<string, DailyProgressRecord>>();
const _EMPTY_ATTENDANCE: AttendanceRecord[] = [];

/**
 * Retrieves attendance records for a specific student using O(1) WeakMap indexing.
 * Note: Preserves exact baseline behavior (early return when length <= 35 and all records match studentId).
 */
export function getStudentAttendanceFast(
  attendanceRecords: AttendanceRecord[],
  studentId: string
): AttendanceRecord[] {
  if (!attendanceRecords || attendanceRecords.length === 0) return _EMPTY_ATTENDANCE;
  if (attendanceRecords.length <= 35 && attendanceRecords[0]?.studentId === studentId) {
    const allSame = attendanceRecords.every((r) => r.studentId === studentId);
    if (allSame) return attendanceRecords;
  }

  let map = _attendanceByStudentWeakMap.get(attendanceRecords);
  if (!map) {
    map = new Map<string, AttendanceRecord[]>();
    const dateMap = new Map<string, Map<string, AttendanceRecord>>();
    for (let i = 0; i < attendanceRecords.length; i++) {
      const r = attendanceRecords[i];
      if (!r || r.isDeleted || !r.studentId) continue;
      let list = map.get(r.studentId);
      if (!list) {
        list = [];
        map.set(r.studentId, list);
      }
      list.push(r);

      if (r.date) {
        let sDateMap = dateMap.get(r.studentId);
        if (!sDateMap) {
          sDateMap = new Map<string, AttendanceRecord>();
          dateMap.set(r.studentId, sDateMap);
        }
        sDateMap.set(r.date, r);
      }
    }
    _attendanceByStudentWeakMap.set(attendanceRecords, map);
    _attendanceByStudentDateWeakMap.set(attendanceRecords, dateMap);
  }
  return map.get(studentId) || _EMPTY_ATTENDANCE;
}

/**
 * Retrieves a student's attendance record for a specific YYYY-MM-DD date in O(1).
 */
export function getStudentAttendanceForDateFast(
  attendanceRecords: AttendanceRecord[],
  studentId: string,
  dateStr: string
): AttendanceRecord | undefined {
  if (!attendanceRecords || attendanceRecords.length === 0) return undefined;
  let dateMap = _attendanceByStudentDateWeakMap.get(attendanceRecords);
  if (!dateMap) {
    getStudentAttendanceFast(attendanceRecords, studentId);
    dateMap = _attendanceByStudentDateWeakMap.get(attendanceRecords);
  }
  return dateMap?.get(studentId)?.get(dateStr);
}

/**
 * Retrieves a progress record for a specific YYYY-MM-DD date in O(1).
 */
export function getProgressRecordForDateFast(
  progressRecords: DailyProgressRecord[] | undefined,
  dateStr: string
): DailyProgressRecord | undefined {
  if (!progressRecords || progressRecords.length === 0) return undefined;
  let map = _progressByDateWeakMap.get(progressRecords);
  if (!map) {
    map = new Map<string, DailyProgressRecord>();
    for (let i = 0; i < progressRecords.length; i++) {
      const pr = progressRecords[i];
      if (pr && pr.date) {
        map.set(pr.date, pr);
      }
    }
    _progressByDateWeakMap.set(progressRecords, map);
  }
  return map.get(dateStr);
}

/**
 * Builds a deterministic cache signature for a student's current scoring state.
 */
export function getStudentStateSignature(
  student: Student,
  studentAtt: AttendanceRecord[],
  progressRecords?: DailyProgressRecord[],
  customStartDate?: string
): string {
  const progList = (progressRecords && progressRecords.length > 0) ? progressRecords : student.dailyProgressRecords;
  const progLen = progList?.length || 0;
  const lastProg = progLen > 0 ? `${progList![progLen - 1]?.date}_${progList![progLen - 1]?.totalPages}_${progList![progLen - 1]?.mistakesCount}` : '';
  const attLen = studentAtt.length;
  const lastAtt = attLen > 0 ? `${studentAtt[0]?.date}_${studentAtt[0]?.status}_${studentAtt[attLen - 1]?.date}_${studentAtt[attLen - 1]?.status}` : '';
  const behLen = student.behaviorNotes?.length || 0;
  const startD = customStartDate || (typeof localStorage !== 'undefined' ? localStorage.getItem('sms_academic_month_start_date') || '' : '');
  const settings = loadScoringSettings();
  const sSig = `${settings.weightAcademic}_${settings.weightAttendance}_${settings.weightBehavior}_${settings.penaltyLate}_${settings.penaltyMistake}`;
  return `${student.id}|${student.updatedAt || ''}|${student.enrollmentStatus || 'regular'}|${attLen}:${lastAtt}|${progLen}:${lastProg}|${behLen}|${startD}|${sSig}`;
}
