/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * @module src/hooks/useAcademicCycles
 * خطاف إدارة الدورات الأكاديمية المستقلة، الإجازات (الجمعة والسبت + المجمع/الحلقات)، والإغلاق الآمن للدورة.
 */

import { useState, useEffect, useMemo, useCallback } from 'react';
import { io as socketIO } from 'socket.io-client';
import type {
  AcademicCycle,
  CycleDurationMethod,
  CycleDurationPreset,
  CycleWeek,
  HolidayEntry,
  HolidayScope,
  MonthArchive,
} from '../types';
import {
  generateCycleWeeks,
  resolveCycleWeekForDate,
  type ResolvedCycleDateContext,
} from '../core/engines/calendar';
import { apiFetch } from '../utils/api';
import { getStoredServerUrl } from '../utils/localAuth';
import { setLocalCacheForCollection } from '../services/offlineSyncQueue';
import { markManyDirty } from '../services/dirtyQueue';

const CYCLES_CACHE_KEY = 'sms_cycles_cache';
const HOLIDAYS_CACHE_KEY = 'sms_holidays_cache';

function readCachedArray<T>(key: string): T[] {
  if (typeof localStorage === 'undefined') return [];
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeCachedArray<T>(key: string, items: T[]): void {
  if (typeof localStorage === 'undefined') return;
  try {
    localStorage.setItem(key, JSON.stringify(items));
    if (key === CYCLES_CACHE_KEY) {
      setLocalCacheForCollection('cycles', items as any[]);
    } else if (key === HOLIDAYS_CACHE_KEY) {
      setLocalCacheForCollection('holidays', items as any[]);
    }
  } catch {
    // ignore storage quota errors
  }
}

export interface UseAcademicCyclesOptions {
  isComplexActivated?: boolean;
  isReadOnly?: boolean;
}

export interface CreateCycleInput {
  name: string;
  startDate: string;
  durationMethod?: CycleDurationMethod;
  weeksCount?: number;
  durationPreset?: CycleDurationPreset;
  endDate?: string;
  replaceActive?: boolean;
}

export interface UpdateCycleInput {
  name?: string;
  startDate?: string;
  durationMethod?: CycleDurationMethod;
  weeksCount?: number;
  durationPreset?: CycleDurationPreset;
  endDate?: string;
}

export interface AddHolidayInput {
  name: string;
  startDate: string;
  endDate?: string;
  scope: HolidayScope;
  circleId?: string;
  cycleId?: string;
}

export interface CloseCyclePayload {
  archiveName?: string;
  studentsSnapshot?: any[];
  attendanceSnapshot?: any[];
  circlesSnapshot?: any[];
  teachersSnapshot?: any[];
  circleSettingsSnapshot?: any;
  overallPerformanceSnapshot?: number;
  nextCycle?: {
    name: string;
    startDate: string;
    durationMethod?: CycleDurationMethod;
    weeksCount?: number;
    durationPreset?: CycleDurationPreset;
    endDate?: string;
  };
}

export function useAcademicCycles(options?: UseAcademicCyclesOptions) {
  const isReadOnly = Boolean(options?.isReadOnly);
  const [cycles, setCycles] = useState<AcademicCycle[]>(() => readCachedArray<AcademicCycle>(CYCLES_CACHE_KEY));
  const [holidays, setHolidays] = useState<HolidayEntry[]>(() => readCachedArray<HolidayEntry>(HOLIDAYS_CACHE_KEY));
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const applyServerState = useCallback((payload: any) => {
    if (!payload) return;
    const token = typeof localStorage !== 'undefined' ? localStorage.getItem('sms_auth_token') : null;

    if (Array.isArray(payload.cycles)) {
      const serverCycles = payload.cycles.filter((c: any) => c && !c.isDeleted);
      const cachedCycles = readCachedArray<AcademicCycle>(CYCLES_CACHE_KEY).filter((c) => c && !c.isDeleted);
      const serverIds = new Set(serverCycles.map((c: AcademicCycle) => c.id));

      // Only self-heal from browser cache when the server's cycles.json did NOT exist before migration (container restart)
      const missingCachedCycles =
        payload.serverCyclesInitialized === false
          ? cachedCycles.filter((c) => c.id && !serverIds.has(c.id))
          : [];

      if (missingCachedCycles.length > 0) {
        const mergedCycles = [...missingCachedCycles, ...serverCycles].sort((a, b) =>
          (b.startDate || '').localeCompare(a.startDate || ''),
        );
        setCycles(mergedCycles);
        writeCachedArray(CYCLES_CACHE_KEY, mergedCycles);
        if (token) {
          apiFetch('/api/data/cycles', {
            method: 'PATCH',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({ upserts: missingCachedCycles, deletes: [] }),
          }).catch(() => {});
        }
      } else {
        setCycles(serverCycles);
        writeCachedArray(CYCLES_CACHE_KEY, serverCycles);
      }
    }

    if (Array.isArray(payload.holidays)) {
      const serverHolidays = payload.holidays.filter((h: any) => h && !h.isDeleted);
      const cachedHolidays = readCachedArray<HolidayEntry>(HOLIDAYS_CACHE_KEY).filter((h) => h && !h.isDeleted);
      const serverHolIds = new Set(serverHolidays.map((h: HolidayEntry) => h.id));

      const missingCachedHolidays =
        payload.serverHolidaysInitialized === false
          ? cachedHolidays.filter((h) => h.id && !serverHolIds.has(h.id))
          : [];

      if (missingCachedHolidays.length > 0) {
        const mergedHolidays = [...missingCachedHolidays, ...serverHolidays].sort((a, b) =>
          (a.startDate || '').localeCompare(b.startDate || ''),
        );
        setHolidays(mergedHolidays);
        writeCachedArray(HOLIDAYS_CACHE_KEY, mergedHolidays);
        if (token) {
          apiFetch('/api/data/holidays', {
            method: 'PATCH',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({ upserts: missingCachedHolidays, deletes: [] }),
          }).catch(() => {});
        }
      } else {
        setHolidays(serverHolidays);
        writeCachedArray(HOLIDAYS_CACHE_KEY, serverHolidays);
      }
    }
  }, []);

  const refreshCycles = useCallback(async () => {
    if (typeof window === 'undefined') return;
    const token = localStorage.getItem('sms_auth_token');
    if (!token) return;
    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch('/api/cycles');
      if (res.ok) {
        const json = await res.json();
        applyServerState(json);
      } else if (res.status !== 401) {
        const errJson = await res.json().catch(() => null);
        setError(errJson?.error || 'تعذر تحميل بيانات الدورات.');
      }
    } catch {
      // Keep local cache silently when offline
    } finally {
      setLoading(false);
    }
  }, [applyServerState]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    refreshCycles();

    const handleRefreshEvent = () => {
      refreshCycles();
    };
    window.addEventListener('sms-login-success', handleRefreshEvent);
    window.addEventListener('sms-complex-activated', handleRefreshEvent);

    const serverUrl = getStoredServerUrl();
    const socket = serverUrl
      ? socketIO(serverUrl, { transports: ['websocket', 'polling'] })
      : socketIO({ transports: ['websocket', 'polling'] });

    const onCyclesUpdate = (state: any) => applyServerState(state);
    const onHolidaysUpdate = (state: any) => applyServerState(state);

    socket.on('cycles-update', onCyclesUpdate);
    socket.on('holidays-update', onHolidaysUpdate);

    return () => {
      window.removeEventListener('sms-login-success', handleRefreshEvent);
      window.removeEventListener('sms-complex-activated', handleRefreshEvent);
      socket.off('cycles-update', onCyclesUpdate);
      socket.off('holidays-update', onHolidaysUpdate);
      socket.disconnect();
    };
  }, [refreshCycles, applyServerState]);

  const activeCycles = useMemo(
    () => cycles.filter((c) => c && !c.isDeleted),
    [cycles],
  );

  const activeCycle = useMemo<AcademicCycle | null>(
    () => activeCycles.find((c) => c.status === 'active') || null,
    [activeCycles],
  );

  const closedCycles = useMemo<AcademicCycle[]>(
    () => activeCycles.filter((c) => c.status === 'closed'),
    [activeCycles],
  );

  const activeCycleWeeks = useMemo<CycleWeek[]>(() => {
    if (!activeCycle) return [];
    return generateCycleWeeks(activeCycle.startDate, activeCycle.endDate, holidays);
  }, [activeCycle, holidays]);

  useEffect(() => {
    if (isReadOnly || typeof localStorage === 'undefined') return;
    if (activeCycle?.startDate) {
      try {
        localStorage.setItem('sms_academic_month_start_date', activeCycle.startDate);
      } catch {
        // ignore storage quota errors
      }
    }
  }, [activeCycle?.startDate, isReadOnly]);

  const resolveDateContext = useCallback(
    (dateStr: string, circleId?: string): ResolvedCycleDateContext => {
      return resolveCycleWeekForDate(dateStr, activeCycle, holidays, circleId);
    },
    [activeCycle, holidays],
  );

  const createCycle = useCallback(
    async (
      input: CreateCycleInput,
    ): Promise<{ ok: boolean; error?: string; cycle?: AcademicCycle }> => {
      if (isReadOnly) {
        return { ok: false, error: 'أنت في وضع استعراض الأرشيف التاريخي (للقراءة فقط).' };
      }
      try {
        const res = await apiFetch('/api/cycles', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(input),
        });
        const json = await res.json().catch(() => null);
        if (!res.ok) {
          return { ok: false, error: json?.error || 'فشل إنشاء الدورة الأكاديمية.' };
        }
        applyServerState(json);
        if (json?.cycle?.id) {
          markManyDirty('cycles', [{ id: String(json.cycle.id), op: 'upsert' }]);
        }
        return { ok: true, cycle: json?.cycle };
      } catch (err: any) {
        return { ok: false, error: err?.message || 'تعذر الاتصال بالخادم.' };
      }
    },
    [isReadOnly, applyServerState],
  );

  const updateCycle = useCallback(
    async (
      cycleId: string,
      input: UpdateCycleInput,
    ): Promise<{ ok: boolean; error?: string; cycle?: AcademicCycle }> => {
      if (isReadOnly) {
        return { ok: false, error: 'أنت في وضع استعراض الأرشيف التاريخي (للقراءة فقط).' };
      }
      try {
        const res = await apiFetch(`/api/cycles/${encodeURIComponent(cycleId)}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(input),
        });
        const json = await res.json().catch(() => null);
        if (!res.ok) {
          return { ok: false, error: json?.error || 'فشل تحديث الدورة الأكاديمية.' };
        }
        applyServerState(json);
        markManyDirty('cycles', [{ id: String(json?.cycle?.id || cycleId), op: 'upsert' }]);
        return { ok: true, cycle: json?.cycle };
      } catch (err: any) {
        return { ok: false, error: err?.message || 'تعذر الاتصال بالخادم.' };
      }
    },
    [isReadOnly, applyServerState],
  );

  const closeCycle = useCallback(
    async (
      cycleId: string,
      payload: CloseCyclePayload = {},
    ): Promise<{
      ok: boolean;
      error?: string;
      archive?: MonthArchive;
      closedCycle?: AcademicCycle;
      nextCycle?: AcademicCycle | null;
      safetySnapshotId?: string;
    }> => {
      if (isReadOnly) {
        return { ok: false, error: 'أنت في وضع استعراض الأرشيف التاريخي (للقراءة فقط).' };
      }
      try {
        const res = await apiFetch(`/api/cycles/${encodeURIComponent(cycleId)}/close`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        const json = await res.json().catch(() => null);
        if (!res.ok) {
          return { ok: false, error: json?.error || 'فشل إغلاق وأرشفة الدورة.' };
        }
        applyServerState(json);
        const dirtyCycles: { id: string; op: 'upsert' }[] = [
          { id: String(json?.closedCycle?.id || cycleId), op: 'upsert' },
        ];
        if (json?.nextCycle?.id) {
          dirtyCycles.push({ id: String(json.nextCycle.id), op: 'upsert' });
        }
        markManyDirty('cycles', dirtyCycles);
        if (json?.archive?.id) {
          markManyDirty('archives', [{ id: String(json.archive.id), op: 'upsert' }]);
        }
        return {
          ok: true,
          archive: json?.archive,
          closedCycle: json?.closedCycle,
          nextCycle: json?.nextCycle ?? null,
          safetySnapshotId: json?.safetySnapshotId,
        };
      } catch (err: any) {
        return { ok: false, error: err?.message || 'تعذر الاتصال بالخادم.' };
      }
    },
    [isReadOnly, applyServerState],
  );

  const addHoliday = useCallback(
    async (
      input: AddHolidayInput,
    ): Promise<{ ok: boolean; error?: string; holiday?: HolidayEntry }> => {
      if (isReadOnly) {
        return { ok: false, error: 'أنت في وضع استعراض الأرشيف التاريخي (للقراءة فقط).' };
      }
      try {
        const res = await apiFetch('/api/holidays', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(input),
        });
        const json = await res.json().catch(() => null);
        if (!res.ok) {
          return { ok: false, error: json?.error || 'فشل إضافة الإجازة.' };
        }
        applyServerState(json);
        if (json?.holiday?.id) {
          markManyDirty('holidays', [{ id: String(json.holiday.id), op: 'upsert' }]);
        }
        return { ok: true, holiday: json?.holiday };
      } catch (err: any) {
        return { ok: false, error: err?.message || 'تعذر الاتصال بالخادم.' };
      }
    },
    [isReadOnly, applyServerState],
  );

  const deleteHoliday = useCallback(
    async (holidayId: string): Promise<{ ok: boolean; error?: string }> => {
      if (isReadOnly) {
        return { ok: false, error: 'أنت في وضع استعراض الأرشيف التاريخي (للقراءة فقط).' };
      }
      try {
        const res = await apiFetch(`/api/holidays/${encodeURIComponent(holidayId)}`, {
          method: 'DELETE',
        });
        const json = await res.json().catch(() => null);
        if (!res.ok) {
          return { ok: false, error: json?.error || 'فشل حذف الإجازة.' };
        }
        applyServerState(json);
        markManyDirty('holidays', [{ id: String(holidayId), op: 'delete' }]);
        return { ok: true };
      } catch (err: any) {
        return { ok: false, error: err?.message || 'تعذر الاتصال بالخادم.' };
      }
    },
    [isReadOnly, applyServerState],
  );

  return {
    cycles: activeCycles,
    activeCycle,
    closedCycles,
    activeCycleWeeks,
    holidays,
    loading,
    error,
    refreshCycles,
    resolveDateContext,
    createCycle,
    updateCycle,
    closeCycle,
    addHoliday,
    deleteHoliday,
  };
}
