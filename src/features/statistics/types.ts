/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * @module src/features/statistics/types
 * الأنواع المشتركة لصفحة الإحصاءات والترتيب والمتابعة في تحبير 2.0.
 */

import type {
  AcademicCycle,
  AttendanceStatus,
  Circle,
  CycleWeek,
  MonthArchive,
  Student,
} from '../../types';
import type {
  UnifiedBehaviorEvent,
  UnifiedCircleEvaluation,
  UnifiedRankingCriterion,
  UnifiedStudentPeriodEvaluation,
} from '../../core/engines/scoring';

export type StatisticsTimeScope = 'day' | 'week' | 'cycle' | 'year';

export type MonitoringSubSection = 'academic' | 'attendance' | 'behavior';

export type AcademicTrackFilter = 'all' | 'mem' | 'cum' | 'rev';

export type CohortCalculationMode = 'all_students' | 'attendees_only';

export type RankingsEntityMode = 'students' | 'circles';

export type StatisticsMainTab =
  | 'students'
  | 'circles'
  | 'charts'
  | 'summary'
  | 'teacherRecording'
  | 'daily'
  | 'fees';

export type { UnifiedRankingCriterion };

export interface CycleDirectoryEntry {
  cycle: AcademicCycle;
  archive?: MonthArchive;
  actualYear: number;
  weeks: CycleWeek[];
  isActive: boolean;
}

export interface RankedStudentRow {
  student: Student;
  circleName: string;
  evaluation: UnifiedStudentPeriodEvaluation;
  scoresByCriterion: Record<UnifiedRankingCriterion, number>;
  ranksByCriterion: Record<UnifiedRankingCriterion, number>;
  activeScore: number;
  activeRank: number;
}

export interface RankedCircleRow {
  circle: Circle;
  teacherName: string;
  evaluation: UnifiedCircleEvaluation;
  activeScore: number;
  allStudentsScore: number;
  attendeesOnlyScore: number;
  activeRank: number;
  isTied: boolean;
  studentsInCircle: RankedStudentRow[];
}

export interface SemiDonutTrackSegment {
  key: 'mem' | 'cum' | 'rev';
  name: string;
  facesDone: number;
  facesExpected: number;
  completionPct: number;
  score: number | null;
  mistakes: number;
  fill: string;
}

export interface AcademicTimeSeriesPoint {
  label: string;
  subLabel?: string;
  memDone: number;
  memExpected: number;
  cumDone: number;
  cumExpected: number;
  revDone: number;
  revExpected: number;
  totalDone: number;
  totalExpected: number;
  completionPct: number;
  memPct: number;
  cumPct: number;
  revPct: number;
}

export interface CircleAttendanceComparisonPoint {
  circleId: string;
  circleName: string;
  present: number;
  late: number;
  excused: number;
  absent: number;
  attendanceRate: number;
  totalEvaluatedDays: number;
}

export interface StudentStreakPoint {
  date: string;
  shortDate: string;
  status: AttendanceStatus;
  statusLabel: string;
  score: number;
  streakCount: number;
  note?: string;
}

export interface BehaviorChartEventPoint {
  id: string;
  date: string;
  shortDate: string;
  studentId: string;
  studentName: string;
  circleName: string;
  title: string;
  description: string;
  type: 'positive' | 'negative';
  delta: number;
  absDelta: number;
  scoreAfter: number;
}

export interface StatisticsComputedDataset {
  scopeLabel: string;
  studentRows: RankedStudentRow[];
  circleRows: RankedCircleRow[];
  summary: {
    studentsCount: number;
    circlesCount: number;
    teachersCount: number;
    supervisorsCount: number;
    avgAllStudents: number;
    avgAttendeesOnly: number;
    memDone: number;
    memExpected: number;
    cumDone: number;
    cumExpected: number;
    revDone: number;
    revExpected: number;
    presentCount: number;
    lateCount: number;
    excusedCount: number;
    absentCount: number;
    totalMistakes: number;
    behaviorNotesCount: number;
  };
  evaluationsByStudentId: Map<string, UnifiedStudentPeriodEvaluation>;
  behaviorEventsByStudentId: Map<string, UnifiedBehaviorEvent[]>;
}
