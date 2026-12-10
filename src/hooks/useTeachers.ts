/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useMemo } from 'react';
import { Teacher } from '../types';
import { useSharedDB } from './useSharedDB';
import { getComplexId } from '../utils/complexManager';

const TEMPLATE_TEACHERS: Teacher[] = [
  {
    id: 'TCH-2001',
    fullName: 'محمد إبراهيم',
    idNumber: '111111111',
    phone: '0500000001',
    receiveMessages: true,
    specialization: 'لغة عربية',
    status: 'active',
    registrationDate: new Date().toISOString()
  }
];

export function useTeachers() {
  const { data: teachers, setData: setTeachers, loading } = useSharedDB<Teacher>('teachers', TEMPLATE_TEACHERS);

  const activeTeachers = useMemo(
    () => teachers.filter((item: any) => !item.isDeleted),
    [teachers]
  );

  const addTeacher = (teacher: Omit<Teacher, 'id' | 'registrationDate' | 'status' | 'receiveMessages'>) => {
    const timestamp = Date.now().toString(36).toUpperCase();
    const randomStr = typeof crypto !== "undefined" && crypto.randomUUID ? crypto.randomUUID().split("-")[0].toUpperCase() : Math.random().toString(36).substring(2, 10).toUpperCase();
    
    const activeComplexId = getComplexId() || undefined;
    const newTeacher: Teacher = {
      ...teacher,
      id: `TCH-${timestamp}-${randomStr}`,
      complexId: activeComplexId,
      registrationDate: new Date().toISOString(),
      status: 'active',
      receiveMessages: true,
      hasAccount: false
    };
    setTeachers([{...newTeacher, updatedAt: new Date().toISOString()}, ...teachers]);
    return newTeacher;
  };

  const updateTeacher = (updatedTeacher: Teacher) => {
    setTeachers(teachers.map(t => t.id === updatedTeacher.id ? { ...updatedTeacher, updatedAt: new Date().toISOString() } : t));
  };

  const deleteTeacher = (id: string) => {
    const teacherToDelete = teachers.find(t => t.id === id);
    if (teacherToDelete && (teacherToDelete.username === 'admin' || teacherToDelete.email === 'aboubakarmahamat.h@gmail.com')) {
      console.error("Cannot delete the main administrator account.");
      return false;
    }
    setTeachers(teachers.map(t => t.id === id ? { ...t, isDeleted: true, updatedAt: new Date().toISOString() } : t));
    return true;
  };

  const toggleStatus = (id: string) => {
    setTeachers(teachers.map(t => t.id === id ? { ...t, status: t.status === 'active' ? 'inactive' : 'active', updatedAt: new Date().toISOString() } : t));
  };

  return {
    teachers: activeTeachers,
    rawTeachers: teachers,
    loading,
    addTeacher,
    updateTeacher,
    deleteTeacher,
    permanentDeleteTeacher: (id: string) => setTeachers(teachers.filter(t => t.id !== id)),
    toggleStatus
  };
}
