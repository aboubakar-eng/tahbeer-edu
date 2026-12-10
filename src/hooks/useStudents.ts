/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useMemo } from 'react';
import { Student } from '../types';
import { useSharedDB } from './useSharedDB';
import { getComplexId } from '../utils/complexManager';
import { apiFetch } from '../utils/api';
import {
  getHijriParts,
  normalizeStudentJoinAndHistory,
  recordStudentCircleMembershipChange,
  resetStudentCurrentMonthRecords,
} from '../core/engines/calendar';

export interface UseStudentsOptions {
  getCircleName?: (circleId?: string) => string | undefined;
  isReadOnly?: boolean;
}

const TEMPLATE_STUDENTS: Student[] = [
  {
    id: 'STU-1024',
    fullName: 'أحمد محمد علي',
    age: 22,
    gradeLevel: 'السنة الثالثة',
    language: 'العربية',
    nationality: 'مصري',
    idNumber: '123456789',
    phone: '01234567890',
    guardianName: 'محمد علي',
    guardianPhone: '01011111111',
    guardianRelation: 'أب',
    emergencyPhone: '0100000000',
    emergencyRelation: 'أب',
    receiveMessages: true,
    guardianReceiveMessages: true,
    status: 'active',
    registrationDate: new Date().toISOString()
  },
  {
    id: 'STU-1025',
    fullName: 'سارة خالد حسن',
    age: 20,
    gradeLevel: 'السنة الثانية',
    language: 'العربية',
    nationality: 'سعودية',
    idNumber: '987654321',
    phone: '0567891234',
    guardianName: 'خالد حسن',
    guardianPhone: '0500000000',
    guardianRelation: 'أب',
    emergencyPhone: '0555555555',
    emergencyRelation: 'أب',
    receiveMessages: true,
    guardianReceiveMessages: true,
    status: 'active',
    registrationDate: new Date().toISOString()
  }
];

/**
 * Helper to auto-attach new students to all active competitions / challenges in the system
 */
async function autoEnrollNewStudentsInChallenges(newStudentIds: string[]) {
  if (!newStudentIds || newStudentIds.length === 0) return;
  try {
    const token = typeof localStorage !== 'undefined' ? localStorage.getItem('sms_auth_token') : null;
    const res = await apiFetch('/api/data/challenges', {
      headers: {
        ...(token ? { Authorization: `Bearer ${token}` } : {})
      }
    });
    if (res.ok) {
      const challenges = await res.json();
      if (Array.isArray(challenges) && challenges.length > 0) {
        let modified = false;
        const updatedChallenges = challenges.map((ch: any) => {
          if (!ch || ch.isDeleted) return ch;
          const currentList: string[] = Array.isArray(ch.studentIds) ? ch.studentIds : [];
          const missing = newStudentIds.filter(id => !currentList.includes(id));
          if (missing.length > 0) {
            modified = true;
            return {
              ...ch,
              studentIds: [...currentList, ...missing],
              updatedAt: new Date().toISOString()
            };
          }
          return ch;
        });

        if (modified) {
          await apiFetch('/api/data/challenges', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              ...(token ? { Authorization: `Bearer ${token}` } : {})
            },
            body: JSON.stringify(updatedChallenges)
          });
          if (typeof window !== 'undefined') {
            window.dispatchEvent(new CustomEvent('sms-challenges-updated', { detail: { challenges: updatedChallenges } }));
          }
        }
      }
    }
  } catch (err) {
    console.warn('[Auto-Challenge] Failed to auto-enroll new students in challenges:', err);
  }
}

function applyCircleHistoryOnUpdate(
  prevStudent: Student,
  nextStudent: Student,
  getCircleName?: (circleId?: string) => string | undefined,
): Student {
  if (prevStudent.circleId !== nextStudent.circleId) {
    const prevHistoryLen = Array.isArray(prevStudent.circleHistory) ? prevStudent.circleHistory.length : 0;
    const nextHistory = Array.isArray(nextStudent.circleHistory) ? nextStudent.circleHistory : [];
    const lastNext = nextHistory.length > 0 ? nextHistory[nextHistory.length - 1] : null;
    const callerAlreadyRecorded =
      nextHistory.length > prevHistoryLen &&
      Boolean(lastNext && lastNext.circleId === nextStudent.circleId && !lastNext.endDate);

    if (!callerAlreadyRecorded) {
      const membership = recordStudentCircleMembershipChange(prevStudent, nextStudent.circleId, {
        previousCircleName: getCircleName?.(prevStudent.circleId),
        nextCircleName: getCircleName?.(nextStudent.circleId),
        nextPeriod: nextStudent.period,
        changeDate: nextStudent.joinCircleDate,
        reason: 'transfer',
      });
      return {
        ...nextStudent,
        circleId: membership.circleId,
        joinCircleDate: membership.joinCircleDate,
        circleHistory: membership.circleHistory,
        period: membership.period,
      };
    }
    return nextStudent;
  }

  if (nextStudent.circleId && (!nextStudent.joinCircleDate || !Array.isArray(nextStudent.circleHistory) || nextStudent.circleHistory.length === 0)) {
    return normalizeStudentJoinAndHistory(nextStudent, {
      circleName: getCircleName?.(nextStudent.circleId),
    });
  }
  return nextStudent;
}

export function useStudents(options?: UseStudentsOptions) {
  const { data: students, setData: setStudents, loading } = useSharedDB<Student>('students', TEMPLATE_STUDENTS);
  const isReadOnly = Boolean(options?.isReadOnly);

  const addStudent = (student: Omit<Student, 'id' | 'registrationDate' | 'status' | 'receiveMessages' | 'guardianReceiveMessages'>) => {
    if (isReadOnly) {
      console.warn('Forbidden: Archive mode is read-only.');
      return;
    }
    const userJson = typeof localStorage !== 'undefined' ? (localStorage.getItem('active_user') || localStorage.getItem('user')) : null;
    if (userJson) {
      try {
        const u = JSON.parse(userJson);
        if (u && u.role === 'teacher') {
          console.warn('Forbidden: Teachers cannot add new students.');
          return;
        }
      } catch (e) {}
    }

    const timestamp = Date.now().toString(36).toUpperCase();
    const randomStr = typeof crypto !== "undefined" && crypto.randomUUID ? crypto.randomUUID().split("-")[0].toUpperCase() : Math.random().toString(36).substring(2, 10).toUpperCase();
    
    const activeComplexId = getComplexId() || undefined;
    const studentId = `STU-${timestamp}-${randomStr}`;
    const baseStudent: Student = {
      ...student,
      id: studentId,
      complexId: activeComplexId,
      registrationDate: new Date().toISOString(),
      status: 'active',
      isNew: true,
      receiveMessages: true,
      guardianReceiveMessages: true,
      behaviorNotes: [],
      trackingData: {}
    };
    const newStudent = normalizeStudentJoinAndHistory(baseStudent, {
      circleName: options?.getCircleName?.(baseStudent.circleId),
    });
    setStudents([{...newStudent, updatedAt: new Date().toISOString()}, ...students]);
    
    // Auto-enroll student into active challenges & competitions
    autoEnrollNewStudentsInChallenges([studentId]);
    return newStudent;
  };

  const addMultipleStudents = (newStudentsData: Array<Partial<Student> & { fullName: string; guardianPhone?: string }>) => {
    if (isReadOnly) {
      console.warn('Forbidden: Archive mode is read-only.');
      return [];
    }
    const activeComplexId = getComplexId() || 'moga_mtnslh14_3yzr_3610fdce';
    const nowIso = new Date().toISOString();
    const createdIds: string[] = [];
    
    const preparedList: Student[] = newStudentsData.map((item, idx) => {
      const timestamp = (Date.now() + idx).toString(36).toUpperCase();
      const randomStr = typeof crypto !== "undefined" && crypto.randomUUID 
        ? crypto.randomUUID().split("-")[0].toUpperCase() 
        : Math.random().toString(36).substring(2, 8).toUpperCase();
      const studentId = `STU-${timestamp}-${randomStr}`;
      createdIds.push(studentId);

      const base = {
        id: studentId,
        complexId: activeComplexId,
        fullName: item.fullName.trim(),
        guardianPhone: item.guardianPhone?.trim() || '',
        phone: item.phone?.trim() || item.guardianPhone?.trim() || '',
        idNumber: item.idNumber?.trim() || '',
        age: item.age || 0,
        gradeLevel: item.gradeLevel || '',
        circleId: item.circleId || undefined,
        status: 'active',
        isNew: true,
        receiveMessages: true,
        guardianReceiveMessages: true,
        registrationDate: nowIso,
        updatedAt: nowIso,
        behaviorNotes: [],
        trackingData: {},
        ...item
      } as Student;

      return normalizeStudentJoinAndHistory(base, {
        circleName: options?.getCircleName?.(base.circleId),
      });
    });

    setStudents([...preparedList, ...students]);

    // Auto-enroll all newly created students into active challenges
    if (createdIds.length > 0) {
      autoEnrollNewStudentsInChallenges(createdIds);
    }
    return preparedList;
  };

  const updateStudent = (updatedStudent: Student) => {
    if (isReadOnly) return;
    setStudents(students.map(s => {
      if (s.id === updatedStudent.id) {
        let finalStudent = { ...updatedStudent };
        // If student moved to another circle, preserve their exact track settings as a custom plan
        if (s.circleId !== updatedStudent.circleId && finalStudent.smartPlan) {
          const plan = finalStudent.smartPlan;
          if (plan.assignedTrack && plan.assignedTrack !== 'none' && plan.assignedTrack !== 'custom') {
            finalStudent.smartPlan = {
              ...plan,
              assignedTrack: 'none',
              assignedTrackName: undefined,
              customTarget: {
                isCustom: true,
                targetLinesPerDay: plan.targetLinesPerDay || 15,
              },
            };
          }
        }
        finalStudent = applyCircleHistoryOnUpdate(s, finalStudent, options?.getCircleName);
        return { ...finalStudent, updatedAt: new Date().toISOString() };
      }
      return s;
    }));
  };

  const updateMultipleStudents = (updatedStudents: Student[]) => {
    if (isReadOnly) return;
    const updatedMap = new Map(updatedStudents.map(s => [s.id, s]));
    setStudents(students.map(s => {
      if (updatedMap.has(s.id)) {
        let finalStudent = { ...updatedMap.get(s.id)! };
        // If student moved to another circle, preserve their exact track settings as a custom plan
        if (s.circleId !== finalStudent.circleId && finalStudent.smartPlan) {
          const plan = finalStudent.smartPlan;
          if (plan.assignedTrack && plan.assignedTrack !== 'none' && plan.assignedTrack !== 'custom') {
            finalStudent.smartPlan = {
              ...plan,
              assignedTrack: 'none',
              assignedTrackName: undefined,
              customTarget: {
                isCustom: true,
                targetLinesPerDay: plan.targetLinesPerDay || 15,
              },
            };
          }
        }
        finalStudent = applyCircleHistoryOnUpdate(s, finalStudent, options?.getCircleName);
        return { ...finalStudent, updatedAt: new Date().toISOString() };
      }
      return s;
    }));
  };

  const deleteStudent = (id: string) => {
    if (isReadOnly) return;
    setStudents(students.map(s => s.id === id ? { ...s, isDeleted: true, updatedAt: new Date().toISOString() } : s));
  };

  const permanentDeleteStudent = (id: string) => {
    if (isReadOnly) return;
    setStudents(students.filter(s => s.id !== id));
  };

  const toggleStatus = (id: string) => {
    if (isReadOnly) return;
    setStudents(students.map(s => 
      s.id === id ? { ...s, status: s.status === 'active' ? 'inactive' : 'active' } : s
    ));
  };

  const resetAllTrackingData = (comprehensive: boolean = false, nextPeriodKey?: string) => {
    if (isReadOnly) return;
    setStudents(students.map(s => {
      let updatedStudent = { ...s };
      if (comprehensive) {
        updatedStudent = {
          ...updatedStudent,
          trackingData: {},
          behaviorNotes: []
        };
      } else {
        updatedStudent = {
          ...updatedStudent,
          trackingData: {}
        };
      }
      
      if (comprehensive && nextPeriodKey && updatedStudent.advanceFeeMonths && updatedStudent.advanceFeeMonths > 0) {
        updatedStudent.advanceFeeMonths -= 1;
        if (!updatedStudent.fees) {
          updatedStudent.fees = {};
        }
        updatedStudent.fees[nextPeriodKey] = {
          amount: 0, // Recorded as 0 so it doesn't double-count in total revenue, but still marks as paid
          date: new Date().toISOString()
        };
      }
      return updatedStudent;
    }));
  };

  /**
   * Reset points / recitation tracking data for all circles, selected circles, or selected students
   */
  const resetTrackingDataForCircles = (
    circleIds: string[] | 'all',
    options?: {
      clearBehaviorNotes?: boolean;
      studentIds?: string[];
      year?: number;
      month?: number;
    }
  ) => {
    if (isReadOnly) return;
    const curHijri = getHijriParts(new Date().toISOString());
    const liveYear = options?.year ?? curHijri.year;
    const liveMonth = options?.month ?? curHijri.month;
    const hasStudentFilter = Array.isArray(options?.studentIds) && options.studentIds.length > 0;

    const updated = students.map(s => {
      if (hasStudentFilter) {
        if (!options!.studentIds!.includes(s.id)) {
          return s;
        }
      } else if (circleIds !== 'all') {
        if (!s.circleId || !circleIds.includes(s.circleId)) {
          return s;
        }
      }

      const monthReset = resetStudentCurrentMonthRecords(s, liveYear, liveMonth);
      return {
        ...monthReset,
        trackingData: {},
        ...(options?.clearBehaviorNotes ? { behaviorNotes: [] } : {}),
        updatedAt: new Date().toISOString()
      };
    });

    setStudents(updated);
  };

  const activeStudents = useMemo(
    () => students.filter((item: any) => !item.isDeleted),
    [students]
  );

  return {
    students: activeStudents,
    rawStudents: students,
    loading,
    addStudent,
    addMultipleStudents,
    updateStudent,
    updateMultipleStudents,
    deleteStudent,
    permanentDeleteStudent,
    toggleStatus,
    resetAllTrackingData,
    resetTrackingDataForCircles
  };
}
