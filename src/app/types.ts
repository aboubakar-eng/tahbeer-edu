import React from 'react';

export type AppViewId =
  | 'dashboard'
  | 'supervisorFollowup'
  | 'students'
  | 'studentTracking'
  | 'studentMushaf'
  | 'studentSheets'
  | 'studentTrackingDetail'
  | 'manualTracking'
  | 'teachers'
  | 'attendance'
  | 'teacherAttendance'
  | 'archives'
  | 'cycles'
  | 'statistics'
  | 'communications'
  | 'settings'
  | 'profile'
  | 'absences'
  | 'dataCorrection'
  | 'penalties'
  | 'fees'
  | 'expenses'
  | 'challenges'
  | 'programs'
  | 'circleTracks'
  | 'curriculumSetup'
  | 'recycleBin'
  | 'quickStats';

export type CircleActiveTab = 'students' | 'attendance' | 'schedules' | 'tracking' | 'tracks';

export type CommCenterTab =
  | 'instances'
  | 'absences'
  | 'reports'
  | 'schedules'
  | 'queue'
  | 'settings'
  | 'logs';

export type StudentDetailsTab = 'info' | 'curriculum' | 'attendance' | 'tracking' | 'mushaf' | 'notes' | 'evaluation' | 'followupSheet';

export interface ActiveUser {
  id: string;
  fullName: string;
  username: string;
  role: 'teacher' | 'supervisor' | 'admin';
  isSuperAdmin?: boolean;
}

export interface DeleteConfirmState {
  show: boolean;
  type: 'circle' | 'student' | 'teacher' | 'archive';
  id: string;
  title: string;
  message: string;
}

export interface DownloadDataFields {
  studentData: boolean;
  absences: boolean;
  lateness: boolean;
  excused: boolean;
  attendance: boolean;
  registrationDate: boolean;
  circleName: boolean;
  percentage: boolean;
  notes: boolean;
}

export interface MobileNavViewItem {
  id: string;
  label: string;
  shortLabel?: string;
  icon: React.ReactNode;
  teacherAllowed?: boolean;
  mobilePriority?: number;
}

export interface CircleMobileItem {
  id: string;
  label: string;
  shortLabel?: string;
  icon: React.ReactNode;
  active: boolean;
  onClick: () => void;
}
