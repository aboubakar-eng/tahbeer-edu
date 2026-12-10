/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useMemo, useCallback } from 'react';
import { TeacherAttendanceRecord, AttendanceStatus } from '../types';
import { useSharedDB } from './useSharedDB';

const EMPTY_TEACHER_RECORDS: TeacherAttendanceRecord[] = [];

export function useTeacherAttendance() {
  const { data: records, setData: setRecords, loading } = useSharedDB<TeacherAttendanceRecord>('teacher_attendance', []);

  const activeRecords = useMemo(
    () => records.filter((item: any) => !item.isDeleted),
    [records]
  );

  const recordsByDate = useMemo(() => {
    const byDate = new Map<string, TeacherAttendanceRecord[]>();
    for (let i = 0; i < activeRecords.length; i++) {
      const r = activeRecords[i];
      if (r.date) {
        let list = byDate.get(r.date);
        if (!list) {
          list = [];
          byDate.set(r.date, list);
        }
        list.push(r);
      }
    }
    return byDate;
  }, [activeRecords]);

  const markAttendance = (date: string, teacherId: string, status: AttendanceStatus, note?: string) => {
    const recordId = `${date}_${teacherId}`;
    const existing = records.find(r => r.id === recordId || (r.date === date && r.teacherId === teacherId));

    if (existing && existing.status === status) {
      if (note !== undefined && note !== existing.note) {
        const updatedRecord: TeacherAttendanceRecord = {
          ...existing,
          note
        };
        setRecords(records.map(r => r.id === existing.id ? updatedRecord : r));
        return;
      }
      // Toggle off (cancel attendance record)
      setRecords(records.filter(r => r.id !== existing.id));
      return;
    }

    const newRecord: TeacherAttendanceRecord = {
      id: recordId,
      date,
      teacherId,
      status,
      note
    };

    const filtered = records.filter(r => r.id !== recordId && !(r.date === date && r.teacherId === teacherId));
    setRecords([{...newRecord, updatedAt: new Date().toISOString()}, ...filtered]);
  };

  const getAttendanceForDate = useCallback((date: string) => {
    return recordsByDate.get(date) || EMPTY_TEACHER_RECORDS;
  }, [recordsByDate]);

  const clearAttendance = (startDate?: string, endDate?: string) => {
    if (!startDate && !endDate) {
      setRecords([]);
      return;
    }
    setRecords(records.filter(record => {
      const d = record.date;
      if (startDate && endDate) {
        return d < startDate || d > endDate;
      }
      if (startDate) {
        return d < startDate;
      }
      if (endDate) {
        return d > endDate;
      }
      return true;
    }));
  };

  const bulkMarkAttendance = (date: string, teacherIds: string[], status: AttendanceStatus, note?: string) => {
    if (teacherIds.length === 0) return;

    const idSet = new Set(teacherIds);
    const updatedRecords = records.filter(
      r => !(r.date === date && idSet.has(r.teacherId))
    );

    const newRecords: TeacherAttendanceRecord[] = teacherIds.map(teacherId => ({
      id: `${date}_${teacherId}`,
      date,
      teacherId,
      status,
      note
    }));

    setRecords([...updatedRecords, ...newRecords]);
  };

  return {
    records: activeRecords,
    loading,
    markAttendance,
    bulkMarkAttendance,
    getAttendanceForDate,
    clearAttendance
  };
}
