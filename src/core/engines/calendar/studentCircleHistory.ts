/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * @module src/core/engines/calendar/studentCircleHistory
 * محرك توثيق تاريخ انضمام الطالب للحلقة وسجل انتقالاته بين الحلقات عبر الفترات والدورات.
 */

import type { Student, StudentCircleHistoryEntry } from '../../../types';
import { addDaysToIsoDate, normalizeIsoDateOnly } from './cyclesEngine';

function makeHistoryId(): string {
  const ts = Date.now().toString(36).toUpperCase();
  const rnd = Math.random().toString(36).substring(2, 7).toUpperCase();
  return `CH-${ts}-${rnd}`;
}

function getTodayIso(now: Date = new Date()): string {
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

/**
 * يضمن وجود `joinCircleDate` وسجل انضمام مبدئي إذا كان الطالب منضماً لحلقة عند الإنشاء.
 */
export function normalizeStudentJoinAndHistory(
  student: Student,
  options?: { circleName?: string; fallbackDate?: string; now?: Date },
): Student {
  const now = options?.now || new Date();
  const nowIso = now.toISOString();
  const fallbackIso =
    normalizeIsoDateOnly(options?.fallbackDate || '') ||
    normalizeIsoDateOnly(student.registrationDate || '') ||
    getTodayIso(now);

  const existingHistory = Array.isArray(student.circleHistory) ? [...student.circleHistory] : [];

  if (!student.circleId) {
    return {
      ...student,
      circleHistory: existingHistory,
    };
  }

  const effectiveJoinDate =
    normalizeIsoDateOnly(student.joinCircleDate || '') || fallbackIso;

  if (existingHistory.length === 0) {
    const initialEntry: StudentCircleHistoryEntry = {
      id: makeHistoryId(),
      studentId: student.id,
      circleId: student.circleId,
      ...(options?.circleName ? { circleName: options.circleName } : {}),
      ...(student.period ? { period: student.period } : {}),
      startDate: effectiveJoinDate,
      reason: 'enrollment',
      createdAt: nowIso,
    };
    return {
      ...student,
      joinCircleDate: effectiveJoinDate,
      circleHistory: [initialEntry],
    };
  }

  return {
    ...student,
    joinCircleDate: effectiveJoinDate,
    circleHistory: existingHistory,
  };
}

/**
 * يسجل انتقال الطالب بين الحلقات (إغلاق الفترة السابقة بتاريخ اليوم السابق للانتقال وفتح سجل جديد).
 */
export function recordStudentCircleMembershipChange(
  previousStudent: Student,
  nextCircleId: string | undefined,
  options?: {
    nextCircleName?: string;
    previousCircleName?: string;
    nextPeriod?: string;
    changeDate?: string;
    reason?: 'enrollment' | 'transfer' | 'manual_edit' | 'cycle_sync';
    notes?: string;
    now?: Date;
  },
): Pick<Student, 'circleId' | 'joinCircleDate' | 'circleHistory' | 'period'> {
  const now = options?.now || new Date();
  const nowIso = now.toISOString();
  const effectiveDate =
    normalizeIsoDateOnly(options?.changeDate || '') || getTodayIso(now);

  const normalizedPrev = normalizeStudentJoinAndHistory(previousStudent, {
    circleName: options?.previousCircleName,
    now,
  });

  const cleanNextCircleId = nextCircleId && nextCircleId !== 'none' ? nextCircleId : undefined;
  const prevCircleId = normalizedPrev.circleId || undefined;

  // إذا لم تتغير الحلقة فعلياً، احتفظ بالسجل كما هو مع تحديث joinCircleDate فقط إذا كان مفقوداً
  if (prevCircleId === cleanNextCircleId) {
    return {
      circleId: cleanNextCircleId,
      joinCircleDate: normalizedPrev.joinCircleDate,
      circleHistory: normalizedPrev.circleHistory,
      period: options?.nextPeriod !== undefined ? options.nextPeriod : normalizedPrev.period,
    };
  }

  const closedEndDateCandidate = addDaysToIsoDate(effectiveDate, -1);
  const updatedHistory: StudentCircleHistoryEntry[] = (normalizedPrev.circleHistory || []).map(
    (entry) => {
      if (!entry.endDate) {
        const closedEnd =
          closedEndDateCandidate && closedEndDateCandidate >= entry.startDate
            ? closedEndDateCandidate
            : entry.startDate;
        return { ...entry, endDate: closedEnd };
      }
      return entry;
    },
  );

  if (cleanNextCircleId) {
    updatedHistory.push({
      id: makeHistoryId(),
      studentId: previousStudent.id,
      circleId: cleanNextCircleId,
      ...(options?.nextCircleName ? { circleName: options.nextCircleName } : {}),
      ...(options?.nextPeriod !== undefined
        ? { period: options.nextPeriod }
        : previousStudent.period
          ? { period: previousStudent.period }
          : {}),
      startDate: effectiveDate,
      reason: options?.reason || (prevCircleId ? 'transfer' : 'enrollment'),
      ...(options?.notes ? { notes: options.notes } : {}),
      createdAt: nowIso,
    });
  }

  return {
    circleId: cleanNextCircleId,
    joinCircleDate: cleanNextCircleId ? effectiveDate : normalizedPrev.joinCircleDate,
    circleHistory: updatedHistory,
    period: options?.nextPeriod !== undefined ? options.nextPeriod : normalizedPrev.period,
  };
}

/**
 * يحدد الحلقة التي كان ينتمي إليها الطالب في تاريخ محدد بدقة استناداً إلى سجل انتقالاته.
 */
export function resolveStudentCircleAtDate(
  student: Pick<Student, 'circleId' | 'joinCircleDate' | 'registrationDate' | 'circleHistory'>,
  dateStr: string,
): string | undefined {
  const targetDate = normalizeIsoDateOnly(dateStr);
  if (!targetDate) return student.circleId;

  const history = student.circleHistory;
  if (Array.isArray(history) && history.length > 0) {
    // ابحث عن أحدث فترة تغطي التاريخ المحدد
    for (let i = history.length - 1; i >= 0; i--) {
      const entry = history[i];
      if (!entry || !entry.startDate) continue;
      const afterStart = targetDate >= entry.startDate;
      const beforeEnd = !entry.endDate || targetDate <= entry.endDate;
      if (afterStart && beforeEnd) {
        return entry.circleId;
      }
    }
    // إذا كان التاريخ قبل أقدم انضمام مسجل، نعيد undefined لأن الطالب لم يكن منضماً بعد
    const sorted = [...history].sort((a, b) => a.startDate.localeCompare(b.startDate));
    if (sorted[0] && targetDate < sorted[0].startDate) {
      return undefined;
    }
  }

  const joinDate = normalizeIsoDateOnly(student.joinCircleDate || '');
  if (joinDate && targetDate < joinDate) {
    return undefined;
  }

  return student.circleId;
}

export function getStudentCircleIntervalsInRange(
  student: Pick<Student, 'id' | 'circleId' | 'joinCircleDate' | 'circleHistory' | 'period'>,
  startDate: string,
  endDate: string,
): StudentCircleHistoryEntry[] {
  const start = normalizeIsoDateOnly(startDate);
  const end = normalizeIsoDateOnly(endDate);
  if (!start || !end || start > end) return [];

  if (Array.isArray(student.circleHistory) && student.circleHistory.length > 0) {
    return student.circleHistory.filter((entry) => {
      const entryEnd = entry.endDate || '9999-12-31';
      return entry.startDate <= end && entryEnd >= start;
    });
  }

  if (!student.circleId) return [];
  const join = normalizeIsoDateOnly(student.joinCircleDate || '') || start;
  if (join > end) return [];
  return [
    {
      id: `VIRTUAL-${student.id}-${student.circleId}`,
      studentId: student.id,
      circleId: student.circleId,
      period: student.period,
      startDate: join,
      reason: 'enrollment',
      createdAt: join,
    },
  ];
}
