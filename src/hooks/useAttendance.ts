/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useMemo, useCallback } from 'react';
import { AcademicCycle, AttendanceRecord, AttendanceStatus, HolidayEntry } from '../types';
import { useSharedDB } from './useSharedDB';
import { resolveCycleWeekForDate } from '../core/engines/calendar';
import { isProtectedGeneralSupervisor } from '../utils/adminPermissionsGuard';

const EMPTY_RECORDS: AttendanceRecord[] = [];

export interface UseAttendanceOptions {
  activeCycle?: AcademicCycle | null;
  holidays?: HolidayEntry[];
  isReadOnly?: boolean;
  getStudentCircleId?: (studentId: string) => string | undefined;
}

export function useAttendance(options?: UseAttendanceOptions) {
  const { data: records, setData: setRecords, loading } = useSharedDB<AttendanceRecord>('attendance', []);
  const isReadOnly = Boolean(options?.isReadOnly);

  const safeSetRecords: typeof setRecords = useCallback(
    (val) => {
      if (isReadOnly) return;
      setRecords(val);
    },
    [isReadOnly, setRecords],
  );

  const activeRecords = useMemo(
    () => records.filter((item: any) => !item.isDeleted),
    [records]
  );

  // Pre-indexed O(1) maps by date and studentId
  const { recordsByDate, recordsByStudentId } = useMemo(() => {
    const byDate = new Map<string, AttendanceRecord[]>();
    const byStudent = new Map<string, AttendanceRecord[]>();

    for (let i = 0; i < activeRecords.length; i++) {
      const r = activeRecords[i];
      if (r.date) {
        let dateList = byDate.get(r.date);
        if (!dateList) {
          dateList = [];
          byDate.set(r.date, dateList);
        }
        dateList.push(r);
      }
      if (r.studentId) {
        let studentList = byStudent.get(r.studentId);
        if (!studentList) {
          studentList = [];
          byStudent.set(r.studentId, studentList);
        }
        studentList.push(r);
      }
    }

    return { recordsByDate: byDate, recordsByStudentId: byStudent };
  }, [activeRecords]);

  const isAttendanceAllowed = () => {
    try {
      const userJson =
        typeof localStorage !== 'undefined'
          ? localStorage.getItem('sms_logged_in_user') || localStorage.getItem('active_user') || localStorage.getItem('user')
          : null;
      if (!userJson) return true;
      const u = JSON.parse(userJson);
      if (!u || isProtectedGeneralSupervisor(u)) return true;

      const permsJson = typeof localStorage !== 'undefined' ? (localStorage.getItem('sms_permissions') || localStorage.getItem('db_permissions')) : null;
      if (permsJson) {
        const perms = JSON.parse(permsJson);
        if (Array.isArray(perms)) {
          const userPerm = perms.find((p: any) => p && String(p.id) === String(u.id));
          if (userPerm && Array.isArray(userPerm.views)) {
            return userPerm.views.includes('attendance');
          }
          const roleId = u.role === 'supervisor' ? 'global_supervisor' : 'global_teacher';
          const rolePerm = perms.find((p: any) => p && p.id === roleId);
          if (rolePerm && Array.isArray(rolePerm.views)) {
            return rolePerm.views.includes('attendance');
          }
        }
      }
    } catch (e) {}
    return true;
  };

  const getActiveTrackingPeriod = () => {
    try {
      if (typeof localStorage !== 'undefined') {
        const yr = localStorage.getItem('sms_active_tracking_year');
        const mo = localStorage.getItem('sms_active_tracking_month');
        return {
          trackingYear: yr !== null && yr !== '' ? Number(yr) : undefined,
          trackingMonth: mo !== null && mo !== '' ? Number(mo) : undefined,
        };
      }
    } catch (e) {}
    return { trackingYear: undefined, trackingMonth: undefined };
  };

  const resolveCycleMeta = (date: string, studentId: string) => {
    if (!options?.activeCycle) return {};
    const ctx = resolveCycleWeekForDate(
      date,
      options.activeCycle,
      options.holidays || [],
      options.getStudentCircleId?.(studentId),
    );
    return {
      ...(ctx.cycleId ? { cycleId: ctx.cycleId } : { cycleId: options.activeCycle.id }),
      ...(ctx.cycleWeekNum ? { cycleWeekNum: ctx.cycleWeekNum } : {}),
    };
  };

  const markAttendance = (date: string, studentId: string, status: AttendanceStatus, note?: string) => {
    if (isReadOnly) return;
    if (!isAttendanceAllowed()) {
      console.warn('Forbidden: Attendance permission is disabled in system settings.');
      return;
    }
    const recordId = `${date}_${studentId}`;
    const existing = records.find(r => r.id === recordId || (r.date === date && r.studentId === studentId));

    if (existing && existing.status === status) {
      if (note !== undefined && note !== existing.note) {
        const cycleMeta = resolveCycleMeta(date, studentId);
        const updatedRecord: AttendanceRecord = {
          ...existing,
          ...cycleMeta,
          note
        };
        setRecords(records.map(r => r.id === existing.id ? updatedRecord : r));
        return;
      }
      // Toggle off (cancel attendance record)
      setRecords(records.filter(r => r.id !== existing.id));
      return;
    }

    const { trackingYear, trackingMonth } = getActiveTrackingPeriod();
    const cycleMeta = resolveCycleMeta(date, studentId);
    const newRecord: AttendanceRecord = {
      id: recordId,
      date,
      studentId,
      status,
      note,
      ...(trackingYear !== undefined ? { trackingYear } : {}),
      ...(trackingMonth !== undefined ? { trackingMonth } : {}),
      ...cycleMeta,
    };

    const filtered = records.filter(r => r.id !== recordId && !(r.date === date && r.studentId === studentId));
    setRecords([{...newRecord, updatedAt: new Date().toISOString()}, ...filtered]);
  };

  const getAttendanceForDate = useCallback((date: string) => {
    return recordsByDate.get(date) || EMPTY_RECORDS;
  }, [recordsByDate]);

  const getStudentAttendance = useCallback((studentId: string) => {
    return recordsByStudentId.get(studentId) || EMPTY_RECORDS;
  }, [recordsByStudentId]);

  const clearAttendance = (startDate?: string, endDate?: string) => {
    if (isReadOnly) return;
    if (!isAttendanceAllowed()) {
      console.warn('Forbidden: Attendance permission is disabled in system settings.');
      return;
    }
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

  const bulkMarkAttendance = (date: string, studentIds: string[], status: AttendanceStatus, note?: string) => {
    if (isReadOnly) return;
    if (!isAttendanceAllowed()) {
      console.warn('Forbidden: Attendance permission is disabled in system settings.');
      return;
    }
    if (studentIds.length === 0) return;

    const idSet = new Set(studentIds);
    const updatedRecords = records.filter(
      r => !(r.date === date && idSet.has(r.studentId))
    );

    const { trackingYear, trackingMonth } = getActiveTrackingPeriod();
    const newRecords: AttendanceRecord[] = studentIds.map(studentId => ({
      id: `${date}_${studentId}`,
      date,
      studentId,
      status,
      note,
      ...(trackingYear !== undefined ? { trackingYear } : {}),
      ...(trackingMonth !== undefined ? { trackingMonth } : {}),
      ...resolveCycleMeta(date, studentId),
    }));

    setRecords([...updatedRecords, ...newRecords]);
  };

  return {
    records: activeRecords,
    recordsByDate,
    recordsByStudentId,
    loading,
    setRecords: safeSetRecords,
    markAttendance,
    bulkMarkAttendance,
    getAttendanceForDate,
    getStudentAttendance,
    clearAttendance
  };
}
