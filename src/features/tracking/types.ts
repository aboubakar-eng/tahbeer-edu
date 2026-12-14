/**
 * @module features/tracking/types
 * أنواع وواجهات جلسة الرصد الذكي (SmartTrackingSession) دون أي تغيير في عقود البيانات.
 */

import { AcademicCycle, HolidayEntry, Student } from '../../types';

export interface SmartTrackingSessionProps {
  student: Student;
  studentsList?: Student[];
  onChangeStudent?: (s: Student) => void;
  onUpdateStudent: (s: Student) => void;
  onBack: () => void;
  year?: number;
  month?: number;
  targetWeek?: number;
  activeCycle?: AcademicCycle | null;
  holidays?: HolidayEntry[];
  isReadOnlyArchive?: boolean;
  onOpenCurriculumSetup?: (student: Student) => void;
}

export type AttendanceSessionStatus = 'present' | 'late' | 'absent' | 'excused';
export type RecitationRating = 'excellent' | 'very_good' | 'good' | 'acceptable';

export interface MushafModalState {
  isOpen: boolean;
  title: string;
  displayText?: string;
  startPage: number;
  endPage: number;
  initialPage?: number;
  trackType: 'memorization' | 'cumulative' | 'review';
  highlightFromSurah?: number;
  highlightFromAyah?: number;
  highlightToSurah?: number;
  highlightToAyah?: number;
  direction?: 'forward' | 'backward';
  highlightText?: string;
  overallText?: string;
}

export interface SessionToastMessage {
  text: string;
  subtext?: string;
  type: 'success' | 'info';
}

export interface TrackBadgeInfo {
  label: string;
  color: string;
  dot: string;
  desc: string;
}

export interface DisplayDateInfo {
  dayName: string;
  dayNum: number;
  monthShort: string;
  monthIdx: number;
  year: number;
  isoDate: string;
  fullDate: string;
}
