/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * @module src/features/supervision/types
 * أنواع البيانات الخاصة بشاشة "متابعة المشرف" (مبنية مباشرة فوق مخرجات المحرك الموحد دون أي محرك حسابي جديد).
 */

import type {
  AttendanceStatus,
  Circle,
  DailyProgressRecord,
  Student,
  Teacher,
} from '../../types';
import type {
  UnifiedCircleEvaluation,
  UnifiedStudentPeriodEvaluation,
} from '../../core/engines/scoring';

export type SupervisionScope = 'daily' | 'week' | 'cycle';
export type SupervisionTab = 'circles' | 'progress' | 'struggling' | 'notes';
export type DeficitDisplayUnit = 'both' | 'pages' | 'lines';

export type StudentDailyStatus =
  | 'completed'
  | 'partial'
  | 'present_no_recitation'
  | 'absent'
  | 'excused'
  | 'unrecorded';

export type StruggleCategory =
  | 'all'
  | 'mem_deficit'
  | 'cum_deficit'
  | 'rev_deficit'
  | 'present_no_recitation'
  | 'absent_issue'
  | 'high_mistakes'
  | 'unconfigured_plan';

export type SupervisionNoteSource = 'all' | 'session' | 'behavior' | 'mushaf';

export interface SupervisorCircleRow {
  circle: Circle;
  teacher?: Teacher;
  teacherStatus: AttendanceStatus | 'unrecorded';
  teacherNote?: string;
  teacherPresentDays: number;
  teacherLateDays: number;
  teacherAbsentDays: number;
  teacherExcusedDays: number;
  totalStudents: number;
  attendanceRecordedCount: number;
  attendanceRecordingPct: number;
  presentCount: number;
  lateCount: number;
  absentCount: number;
  excusedCount: number;
  unrecordedAttendanceCount: number;
  recitationEligibleCount: number;
  recitationRecordedCount: number;
  recitationRecordingPct: number;
  presentNoRecitationCount: number;
  strugglingCount: number;
  notesCount: number;
  lastRecordedAt?: string;
  unifiedCircle: UnifiedCircleEvaluation;
}

export interface SupervisorStudentRow {
  student: Student;
  circleName: string;
  teacherName: string;
  evaluation: UnifiedStudentPeriodEvaluation;
  dailyRecord?: DailyProgressRecord;
  attendanceStatus: AttendanceStatus | 'unrecorded';
  attendanceNote?: string;
  status: StudentDailyStatus;
  memDeficitPages: number;
  memDeficitLines: number;
  cumDeficitPages: number;
  cumDeficitLines: number;
  revDeficitPages: number;
  revDeficitLines: number;
  totalDeficitPages: number;
  totalDeficitLines: number;
  struggleTags: Exclude<StruggleCategory, 'all'>[];
  notesCount: number;
  hasConfiguredPlan: boolean;
}

export interface SupervisorNoteItem {
  id: string;
  rawNoteId?: string;
  source: Exclude<SupervisionNoteSource, 'all'>;
  date: string;
  student: Student;
  circleName: string;
  teacherName: string;
  title: string;
  body: string;
  sentiment?: 'positive' | 'negative' | 'neutral';
  pointsDelta?: number;
}

export interface SupervisorPulseSummary {
  totalTeachers: number;
  teachersPresent: number;
  teachersLate: number;
  teachersAbsent: number;
  teachersExcused: number;
  teachersUnrecorded: number;
  totalCircles: number;
  circlesWithAttendance: number;
  circlesWithRecitation: number;
  totalStudents: number;
  attendanceRecordedCount: number;
  attendanceRecordingPct: number;
  presentCount: number;
  lateCount: number;
  absentCount: number;
  excusedCount: number;
  recitationEligibleCount: number;
  recitationRecordedCount: number;
  recitationRecordingPct: number;
  presentNoRecitationCount: number;
  memCompletedPages: number;
  memExpectedPages: number;
  cumCompletedPages: number;
  cumExpectedPages: number;
  revCompletedPages: number;
  revExpectedPages: number;
  strugglingStudentsCount: number;
  totalDeficitPages: number;
  totalDeficitLines: number;
  totalNotesCount: number;
}
