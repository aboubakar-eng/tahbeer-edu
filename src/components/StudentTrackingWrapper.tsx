import React from 'react';
import { AcademicCycle, CycleWeek, HolidayEntry, Student } from '../types';
import { useCircleSettings } from '../context/CircleSettingsContext';
import { StudentTrackingDetailView } from './AttendanceView';
import { SmartTrackingSession } from '../features/tracking';

export interface StudentTrackingWrapperProps {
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
  cycleWeeks?: CycleWeek[];
  isReadOnlyArchive?: boolean;
  onOpenCurriculumSetup?: (student: Student) => void;
}

/**
 * StudentTrackingWrapper:
 * Smart conditional router that renders either:
 * 1. Classic Manual Tracking (StudentTrackingDetailView) if trackingMode === 'classic'
 * 2. Automated Smart Session (SmartTrackingSession) if trackingMode === 'smart'
 */
export function StudentTrackingWrapper(props: StudentTrackingWrapperProps) {
  const { settings, isSmartMode, getCircleGeneralSettings } = useCircleSettings();

  const circleGeneral = props.student.circleId ? getCircleGeneralSettings(props.student.circleId) : null;
  const trackingMode = circleGeneral?.trackingMode || settings.trackingMode || (isSmartMode ? 'smart' : 'classic');

  if (trackingMode === 'smart') {
    return <SmartTrackingSession {...props} />;
  }

  return (
    <StudentTrackingDetailView
      student={props.student}
      studentsList={props.studentsList}
      onChangeStudent={props.onChangeStudent}
      onUpdateStudent={props.onUpdateStudent}
      onBack={props.onBack}
      year={props.year}
      month={props.month}
      cycleWeeks={props.cycleWeeks}
      isReadOnly={props.isReadOnlyArchive}
    />
  );
}
