/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Hook providing memoized entity maps, role-filtered collections, and O(1) attendance indexes.
 */

import { useMemo } from 'react';
import { Student, Circle, Teacher, AttendanceRecord } from '../types';
import { buildEntityMaps, getAttendanceIndex } from "../core/engines/data";

interface UseComputedDataParams {
  students: Student[];
  circles: Circle[];
  teachers: Teacher[];
  studentRecords: AttendanceRecord[];
  activeViewRole: 'admin' | 'supervisor' | 'teacher';
  currentUserId?: string;
}

export function useComputedData({
  students,
  circles,
  teachers,
  studentRecords,
  activeViewRole,
  currentUserId,
}: UseComputedDataParams) {
  // 1. Role-filtered circles (memoized)
  const circlesToDisplay = useMemo(() => {
    if (activeViewRole === 'teacher' && currentUserId) {
      return circles.filter((c) => c.teacherId === currentUserId);
    }
    return circles;
  }, [circles, activeViewRole, currentUserId]);

  // 2. Set of visible circle IDs for O(1) membership checks
  const visibleCircleIdsSet = useMemo(() => {
    return new Set(circlesToDisplay.map((c) => c.id));
  }, [circlesToDisplay]);

  // 3. Role-filtered students (memoized with O(1) Set lookup instead of O(N*C) .includes)
  const studentsToDisplay = useMemo(() => {
    if (activeViewRole === 'teacher') {
      return students.filter(
        (s) => s.circleId && visibleCircleIdsSet.has(s.circleId)
      );
    }
    return students;
  }, [students, activeViewRole, visibleCircleIdsSet]);

  // 4. Set of visible student IDs for O(1) attendance filtering
  const visibleStudentIdsSet = useMemo(() => {
    return new Set(studentsToDisplay.map((s) => s.id));
  }, [studentsToDisplay]);

  // 5. Entity lookup maps (circleById, circleNameById, teacherById, studentsByCircleId)
  const entityMaps = useMemo(() => {
    return buildEntityMaps(circlesToDisplay, teachers, studentsToDisplay);
  }, [circlesToDisplay, teachers, studentsToDisplay]);

  // 6. O(1) Attendance Index
  const attendanceIndex = useMemo(() => {
    return getAttendanceIndex(studentRecords);
  }, [studentRecords]);

  return {
    circlesToDisplay,
    visibleCircleIdsSet,
    studentsToDisplay,
    visibleStudentIdsSet,
    ...entityMaps,
    attendanceIndex,
  };
}
