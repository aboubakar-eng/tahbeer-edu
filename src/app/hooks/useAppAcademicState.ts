import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  AcademicCycle,
  AttendanceRecord,
  AttendanceStatus,
  Circle,
  CycleDurationMethod,
  CycleDurationPreset,
  DailyProgressRecord,
  HolidayEntry,
  MonthArchive,
  Student,
  Teacher,
  TeacherAttendanceRecord,
} from '../../types';
import { AppViewId } from '../types';
import {
  getHijriParts,
  clearSchoolWeeksCache,
  inferStartDateFromAttendance,
  resolveCycleWeekForDate,
} from '../../core/engines/calendar';
import { calculateUnifiedMonthCohortSummary } from '../../core/engines/scoring';
import {
  buildUnifiedDailyProgressRecord,
  normalizeProgressDate,
  removeDailyProgressRecord,
  upsertDailyProgressRecord,
} from '../../core/engines/tracking';
import {
  saveAcademicSettings,
  loadAcademicSettings,
  subscribeToAcademicSettings,
} from '../../services/academicCalendarSync';
import { getComplexId } from '../../utils/complexManager';
import { apiFetch } from '../../utils/api';
import { resolveStudentStats, StudentStatsOptions } from '../services/studentStatsResolver';

export interface UseAppAcademicStateOptions {
  students: Student[];
  studentRecords: AttendanceRecord[];
  teacherRecords: TeacherAttendanceRecord[];
  archives: MonthArchive[];
  circles?: Circle[];
  teachers?: Teacher[];
  activeCycle?: AcademicCycle | null;
  holidays?: HolidayEntry[];
  isArchiveMode?: boolean;
  onCloseActiveCycleOnServer?: (
    cycleId: string,
    payload: {
      archiveName?: string;
      studentsSnapshot?: any[];
      attendanceSnapshot?: any[];
      circlesSnapshot?: any[];
      teachersSnapshot?: any[];
      circleSettingsSnapshot?: any;
      nextCycle?: {
        name: string;
        startDate: string;
        durationMethod?: CycleDurationMethod;
        weeksCount?: number;
        durationPreset?: CycleDurationPreset;
        endDate?: string;
      };
    },
  ) => Promise<{
    ok: boolean;
    error?: string;
    archive?: MonthArchive;
    closedCycle?: AcademicCycle;
    nextCycle?: AcademicCycle | null;
  }>;
  isComplexActivated: boolean;
  globalCircleSettings: any;
  getCircleTracks: (circleId: string) => any;
  getCircleGeneralSettings: (circleId: string) => any;
  updateStudent: (student: Student) => void;
  updateMultipleStudents: (students: Student[]) => void;
  rawMarkStudentAttendance: (date: string, studentId: string, status: AttendanceStatus, note?: string) => void;
  rawBulkMarkStudentAttendance: (date: string, studentIds: string[], status: AttendanceStatus, note?: string) => void;
  clearStudentAttendance: (start?: string, end?: string) => void;
  clearTeacherAttendance: (start?: string, end?: string) => void;
  resetAllTrackingData: (resetPlan?: boolean, newCycleKey?: string) => void;
  addArchive: (archive: any) => void;
  onCloseMonthComplete: (targetView: AppViewId) => void;
}

export function useAppAcademicState(options: UseAppAcademicStateOptions) {
  const {
    students,
    studentRecords,
    teacherRecords,
    archives,
    circles,
    teachers,
    activeCycle = null,
    holidays = [],
    isArchiveMode = false,
    onCloseActiveCycleOnServer,
    isComplexActivated,
    globalCircleSettings,
    getCircleTracks,
    getCircleGeneralSettings,
    updateStudent,
    updateMultipleStudents,
    rawMarkStudentAttendance,
    rawBulkMarkStudentAttendance,
    clearStudentAttendance,
    clearTeacherAttendance,
    resetAllTrackingData,
    addArchive,
    onCloseMonthComplete,
  } = options;

  const [statsPeriod, setStatsPeriod] = useState<'week' | 'month' | 'year'>('month');
  const [activeTrackingYear, setActiveTrackingYearState] = useState<number>(() => {
    const saved = localStorage.getItem('sms_active_tracking_year');
    return saved ? parseInt(saved) : 1447;
  });
  const [activeTrackingMonth, setActiveTrackingMonthState] = useState<number>(() => {
    const saved = localStorage.getItem('sms_active_tracking_month');
    return saved ? parseInt(saved) : 0;
  });
  const [academicMonthStartDate, setAcademicMonthStartDateState] = useState<string | undefined>(() => {
    return localStorage.getItem('sms_academic_month_start_date') || undefined;
  });
  const [systemHijriDate, setSystemHijriDate] = useState<any>(null);
  const [manualTrackingEnabled, setManualTrackingEnabled] = useState(
    () => localStorage.getItem('sms_manual_tracking_enabled') === 'true',
  );

  useEffect(() => {
    localStorage.setItem('sms_manual_tracking_enabled', manualTrackingEnabled.toString());
  }, [manualTrackingEnabled]);

  const setAcademicMonthStartDate = useCallback((dateStr: string | undefined) => {
    const clean = dateStr && dateStr.trim() ? dateStr.trim() : undefined;
    setAcademicMonthStartDateState(clean);
    if (typeof localStorage !== 'undefined') {
      if (clean) {
        localStorage.setItem('sms_academic_month_start_date', clean);
      } else {
        localStorage.removeItem('sms_academic_month_start_date');
      }
    }
    clearSchoolWeeksCache();
  }, []);

  useEffect(() => {
    apiFetch('/api/time/hijri')
      .then((res) => res.json())
      .then((data) => {
        if (data && data.success && data.data) {
          setSystemHijriDate(data.data);
        }
      })
      .catch((err) => console.error('Failed to fetch Hijri date from server:', err));
  }, []);

  const handleSetActiveTrackingYear = useCallback(
    (yr: number) => {
      if (isArchiveMode) return;
      setActiveTrackingYearState(yr);
      const effStartDate =
        (typeof localStorage !== 'undefined'
          ? localStorage.getItem('sms_academic_month_start_date') || undefined
          : undefined) || academicMonthStartDate;
      const effMonth =
        (typeof localStorage !== 'undefined' && localStorage.getItem('sms_active_tracking_month') !== null
          ? Number(localStorage.getItem('sms_active_tracking_month'))
          : undefined) ?? activeTrackingMonth;
      saveAcademicSettings({
        academicMonthStartDate: effStartDate,
        activeTrackingMonth: effMonth,
        activeTrackingYear: yr,
        complexId: getComplexId(),
      });
    },
    [academicMonthStartDate, activeTrackingMonth, isArchiveMode],
  );

  const handleSetActiveTrackingMonth = useCallback(
    (m: number) => {
      if (isArchiveMode) return;
      setActiveTrackingMonthState(m);
      const effStartDate =
        (typeof localStorage !== 'undefined'
          ? localStorage.getItem('sms_academic_month_start_date') || undefined
          : undefined) || academicMonthStartDate;
      const effYear =
        (typeof localStorage !== 'undefined' && localStorage.getItem('sms_active_tracking_year') !== null
          ? Number(localStorage.getItem('sms_active_tracking_year'))
          : undefined) ?? activeTrackingYear;
      saveAcademicSettings({
        academicMonthStartDate: effStartDate,
        activeTrackingMonth: m,
        activeTrackingYear: effYear,
        complexId: getComplexId(),
      });
    },
    [academicMonthStartDate, activeTrackingYear, isArchiveMode],
  );

  // Multi-Device Real-Time Sync for Academic Calendar
  useEffect(() => {
    loadAcademicSettings().then((settings) => {
      if (settings) {
        if (settings.academicMonthStartDate !== undefined) {
          setAcademicMonthStartDateState(settings.academicMonthStartDate || undefined);
        }
        if (settings.activeTrackingMonth !== undefined && settings.activeTrackingMonth !== null) {
          setActiveTrackingMonthState(Number(settings.activeTrackingMonth));
        }
        if (settings.activeTrackingYear !== undefined && settings.activeTrackingYear !== null) {
          setActiveTrackingYearState(Number(settings.activeTrackingYear));
        }
      }
    });

    const unsubscribe = subscribeToAcademicSettings((newSettings) => {
      if (newSettings.academicMonthStartDate !== undefined) {
        setAcademicMonthStartDateState(newSettings.academicMonthStartDate || undefined);
      }
      if (newSettings.activeTrackingMonth !== undefined && newSettings.activeTrackingMonth !== null) {
        setActiveTrackingMonthState(Number(newSettings.activeTrackingMonth));
      }
      if (newSettings.activeTrackingYear !== undefined && newSettings.activeTrackingYear !== null) {
        setActiveTrackingYearState(Number(newSettings.activeTrackingYear));
      }
    });

    const handleLocalUpdate = (e: any) => {
      const s = e.detail;
      if (s) {
        if (s.academicMonthStartDate !== undefined) {
          setAcademicMonthStartDateState(s.academicMonthStartDate || undefined);
        }
        if (s.activeTrackingMonth !== undefined && s.activeTrackingMonth !== null) {
          setActiveTrackingMonthState(Number(s.activeTrackingMonth));
        }
        if (s.activeTrackingYear !== undefined && s.activeTrackingYear !== null) {
          setActiveTrackingYearState(Number(s.activeTrackingYear));
        }
      }
    };
    window.addEventListener('sms-academic-settings-updated', handleLocalUpdate);

    return () => {
      unsubscribe();
      window.removeEventListener('sms-academic-settings-updated', handleLocalUpdate);
    };
  }, [isComplexActivated]);

  const allStudentRecords = useMemo(() => {
    const currentHijri = getHijriParts(new Date().toISOString());
    const liveYear = activeTrackingYear ?? currentHijri.year;
    const liveMonth = activeTrackingMonth ?? currentHijri.month;

    const currentStudentById = new Map<string, Student>();
    const currentStudentByName = new Map<string, Student>();
    students.forEach((s) => {
      if (s && s.id) {
        currentStudentById.set(String(s.id), s);
        if (s.fullName) currentStudentByName.set(s.fullName.trim(), s);
      }
    });

    const recordMap = new Map<string, any>();

    archives.forEach((a) => {
      if (a && Array.isArray(a.attendanceSnapshot)) {
        const dHijri = {
          year: a.trackingYear ?? getHijriParts(a.timestamp).year,
          month: a.trackingMonth ?? getHijriParts(a.timestamp).month,
        };
        const snapStudentById = new Map<string, any>();
        if (Array.isArray(a.studentsSnapshot)) {
          a.studentsSnapshot.forEach((s: any) => {
            if (s && s.id) snapStudentById.set(String(s.id), s);
          });
        }

        a.attendanceSnapshot.forEach((r: any) => {
          if (r && r.date && r.studentId && !r.isDeleted) {
            const cleanDate = String(r.date).split('T')[0].trim();
            const rawSid = String(r.studentId);
            const baseRec = {
              ...r,
              date: cleanDate,
              isDeleted: false,
              trackingYear: r.trackingYear ?? dHijri.year,
              trackingMonth: r.trackingMonth ?? dHijri.month,
            };
            recordMap.set(`${cleanDate}_${rawSid}`, baseRec);

            if (!currentStudentById.has(rawSid)) {
              const snapStu = snapStudentById.get(rawSid);
              if (snapStu?.fullName) {
                const matchedCurr = currentStudentByName.get(String(snapStu.fullName).trim());
                if (matchedCurr) {
                  recordMap.set(`${cleanDate}_${matchedCurr.id}`, {
                    ...baseRec,
                    studentId: matchedCurr.id,
                  });
                }
              }
            }
          }
        });
      }
    });

    studentRecords.forEach((r) => {
      if (r && r.date && r.studentId && !(r as any).isDeleted) {
        const cleanDate = String(r.date).split('T')[0].trim();
        const key = `${cleanDate}_${r.studentId}`;
        recordMap.set(key, {
          ...r,
          date: cleanDate,
          trackingYear: (r as any).trackingYear ?? liveYear,
          trackingMonth: (r as any).trackingMonth ?? liveMonth,
        });
      }
    });

    return Array.from(recordMap.values());
  }, [studentRecords, archives, students, activeTrackingYear, activeTrackingMonth]);

  const allTeacherRecords = useMemo(() => {
    return [...teacherRecords];
  }, [teacherRecords, archives]);

  const calculateStudentStats = useCallback(
    (
      student: Student,
      targetPeriod: 'daily' | 'week' | 'month' | 'year',
      statsOptions?: StudentStatsOptions,
    ) =>
      resolveStudentStats(
        {
          studentRecords,
          archives,
          activeTrackingYear,
          activeTrackingMonth,
          globalCircleSettings,
          getCircleTracks,
          getCircleGeneralSettings,
        },
        student,
        targetPeriod,
        {
          ...statsOptions,
          unified: statsOptions?.unified ?? true,
        },
      ),
    [
      studentRecords,
      archives,
      activeTrackingYear,
      activeTrackingMonth,
      globalCircleSettings,
      getCircleTracks,
      getCircleGeneralSettings,
    ],
  );

  // Auto-Record Session "لم يسمع" on Student Absence or Excused Absence
  const markStudentAttendance = useCallback(
    (date: string, studentId: string, status: AttendanceStatus, note?: string) => {
      if (isArchiveMode) return;
      const normalizedDate = normalizeProgressDate(date) || date;
      const existingAttendance = studentRecords.find(
        (r) =>
          r.id === `${normalizedDate}_${studentId}` ||
          (normalizeProgressDate(r.date) === normalizedDate && r.studentId === studentId),
      );
      const isTogglingOff = existingAttendance && existingAttendance.status === status;

      rawMarkStudentAttendance(normalizedDate, studentId, status, note);

      const targetStudent = students.find((s) => s.id === studentId);
      if (!targetStudent) return;

      const hijri = getHijriParts(normalizedDate);
      const curYear = activeTrackingYear ?? hijri.year;
      const curMonth = activeTrackingMonth ?? hijri.month;
      const cycleCtx = activeCycle
        ? resolveCycleWeekForDate(normalizedDate, activeCycle, holidays, targetStudent.circleId)
        : null;
      const now = new Date().toISOString();

      const existingRecords = targetStudent.dailyProgressRecords || [];
      const existingRec = existingRecords.find(
        (r) => normalizeProgressDate(r.date) === normalizedDate,
      );
      const effectiveStatus = isTogglingOff ? null : status;

      if (effectiveStatus === 'absent' || effectiveStatus === 'excused') {
        const statusLabel =
          effectiveStatus === 'absent' ? 'لم يُسمّع (غائب)' : 'لم يُسمّع (غائب بعذر)';
        const currentSurah = targetStudent.smartPlan?.currentSurah || 78;
        const currentAyah = targetStudent.smartPlan?.currentAyah || 1;
        const cumSurah = targetStudent.smartPlan?.cumulativeStartSurah || currentSurah;
        const cumAyah = targetStudent.smartPlan?.cumulativeStartAyah || currentAyah;

        const absenceRecord = buildUnifiedDailyProgressRecord({
          id: existingRec?.id,
          studentId,
          date: normalizedDate,
          trackingYear: curYear,
          trackingMonth: curMonth,
          cycleId: cycleCtx?.cycleId ?? activeCycle?.id ?? existingRec?.cycleId,
          cycleWeekNum: cycleCtx?.cycleWeekNum ?? existingRec?.cycleWeekNum,
          trackingMode: targetStudent.smartPlan ? 'smart' : 'classic',
          attendanceStatus: effectiveStatus,
          isAbsent: true,
          statusLabel,
          isMemEnabled: targetStudent.smartPlan?.enableMemorization !== false,
          memApproved: false,
          memMistakes: 0,
          plannedMemSegment: {
            fromSurah: currentSurah,
            fromAyah: currentAyah,
            toSurah: currentSurah,
            toAyah: currentAyah,
            linesCount: 0,
            pagesCount: 0,
            displayText: statusLabel,
          },
          isCumEnabled: targetStudent.smartPlan?.enableCumulative !== false,
          cumApproved: false,
          cumMistakes: 0,
          plannedCumSegment: {
            fromSurah: cumSurah,
            fromAyah: cumAyah,
            toSurah: cumSurah,
            toAyah: cumAyah,
            linesCount: 0,
            pagesCount: 0,
            displayText: statusLabel,
          },
          isRevEnabled: targetStudent.smartPlan?.enableReview !== false,
          reviewApproved: false,
          revMistakes: 0,
          existingTargets: existingRec?.tracks,
          rating: 'acceptable',
          notes:
            note ||
            (effectiveStatus === 'absent' ? 'لم يسمع بسبب الغياب' : 'لم يسمع بسبب الغياب بعذر'),
          createdAt: existingRec?.createdAt || now,
          updatedAt: now,
        });

        const updatedRecords = upsertDailyProgressRecord(existingRecords, absenceRecord);

        updateStudent({
          ...targetStudent,
          dailyProgressRecords: updatedRecords,
          updatedAt: now,
        });
      } else if (existingRec) {
        if (
          existingRec.totalPages === 0 &&
          (existingRec.isAbsent ||
            existingRec.attendanceStatus === 'absent' ||
            existingRec.attendanceStatus === 'excused' ||
            existingRec.memorizationDetails?.displayText?.includes('غائب') ||
            existingRec.notes?.includes('بسبب الغياب') ||
            existingRec.notes?.includes('الغياب'))
        ) {
          const updatedRecords = removeDailyProgressRecord(
            existingRecords,
            existingRec.id,
            normalizedDate,
          );
          updateStudent({
            ...targetStudent,
            dailyProgressRecords: updatedRecords,
            updatedAt: now,
          });
        }
      }
    },
    [
      isArchiveMode,
      students,
      studentRecords,
      rawMarkStudentAttendance,
      activeTrackingYear,
      activeTrackingMonth,
      activeCycle,
      holidays,
      updateStudent,
    ],
  );

  const bulkMarkStudentAttendance = useCallback(
    (date: string, studentIds: string[], status: AttendanceStatus, note?: string) => {
      if (isArchiveMode) return;
      const normalizedDate = normalizeProgressDate(date) || date;
      rawBulkMarkStudentAttendance(normalizedDate, studentIds, status, note);

      if (studentIds.length === 0) return;

      const hijri = getHijriParts(normalizedDate);
      const curYear = activeTrackingYear ?? hijri.year;
      const curMonth = activeTrackingMonth ?? hijri.month;
      const now = new Date().toISOString();

      if (status === 'absent' || status === 'excused') {
        const statusLabel = status === 'absent' ? 'لم يُسمّع (غائب)' : 'لم يُسمّع (غائب بعذر)';

        const updatedStudentsList = students
          .filter((s) => studentIds.includes(s.id))
          .map((student) => {
            const existingRecords = student.dailyProgressRecords || [];
            const existingRec = existingRecords.find(
              (r) => normalizeProgressDate(r.date) === normalizedDate,
            );
            const cycleCtx = activeCycle
              ? resolveCycleWeekForDate(normalizedDate, activeCycle, holidays, student.circleId)
              : null;
            const currentSurah = student.smartPlan?.currentSurah || 78;
            const currentAyah = student.smartPlan?.currentAyah || 1;
            const cumSurah = student.smartPlan?.cumulativeStartSurah || currentSurah;
            const cumAyah = student.smartPlan?.cumulativeStartAyah || currentAyah;

            const absenceRecord = buildUnifiedDailyProgressRecord({
              id: existingRec?.id,
              studentId: student.id,
              date: normalizedDate,
              trackingYear: curYear,
              trackingMonth: curMonth,
              cycleId: cycleCtx?.cycleId ?? activeCycle?.id ?? existingRec?.cycleId,
              cycleWeekNum: cycleCtx?.cycleWeekNum ?? existingRec?.cycleWeekNum,
              trackingMode: student.smartPlan ? 'smart' : 'classic',
              attendanceStatus: status,
              isAbsent: true,
              statusLabel,
              isMemEnabled: student.smartPlan?.enableMemorization !== false,
              memApproved: false,
              memMistakes: 0,
              plannedMemSegment: {
                fromSurah: currentSurah,
                fromAyah: currentAyah,
                toSurah: currentSurah,
                toAyah: currentAyah,
                linesCount: 0,
                pagesCount: 0,
                displayText: statusLabel,
              },
              isCumEnabled: student.smartPlan?.enableCumulative !== false,
              cumApproved: false,
              cumMistakes: 0,
              plannedCumSegment: {
                fromSurah: cumSurah,
                fromAyah: cumAyah,
                toSurah: cumSurah,
                toAyah: cumAyah,
                linesCount: 0,
                pagesCount: 0,
                displayText: statusLabel,
              },
              isRevEnabled: student.smartPlan?.enableReview !== false,
              reviewApproved: false,
              revMistakes: 0,
              existingTargets: existingRec?.tracks,
              rating: 'acceptable',
              notes:
                note || (status === 'absent' ? 'لم يسمع بسبب الغياب' : 'لم يسمع بسبب الغياب بعذر'),
              createdAt: existingRec?.createdAt || now,
              updatedAt: now,
            });

            const updatedRecords = upsertDailyProgressRecord(existingRecords, absenceRecord);

            return {
              ...student,
              dailyProgressRecords: updatedRecords,
              updatedAt: now,
            };
          });

        if (updatedStudentsList.length > 0) {
          updateMultipleStudents(updatedStudentsList);
        }
      } else if (status === 'present' || status === 'late') {
        const updatedStudentsList = students
          .filter((s) => studentIds.includes(s.id))
          .map((student) => {
            const existingRecords = student.dailyProgressRecords || [];
            const existingRec = existingRecords.find(
              (r) => normalizeProgressDate(r.date) === normalizedDate,
            );
            if (
              existingRec &&
              existingRec.totalPages === 0 &&
              (existingRec.isAbsent ||
                existingRec.attendanceStatus === 'absent' ||
                existingRec.attendanceStatus === 'excused' ||
                existingRec.memorizationDetails?.displayText?.includes('غائب') ||
                existingRec.notes?.includes('بسبب الغياب') ||
                existingRec.notes?.includes('الغياب'))
            ) {
              return {
                ...student,
                dailyProgressRecords: removeDailyProgressRecord(
                  existingRecords,
                  existingRec.id,
                  normalizedDate,
                ),
                updatedAt: now,
              };
            }
            return null;
          })
          .filter(Boolean) as Student[];

        if (updatedStudentsList.length > 0) {
          updateMultipleStudents(updatedStudentsList);
        }
      }
    },
    [
      isArchiveMode,
      students,
      rawBulkMarkStudentAttendance,
      activeTrackingYear,
      activeTrackingMonth,
      activeCycle,
      holidays,
      updateMultipleStudents,
    ],
  );

  const handleCloseMonth = async (
    monthName: string,
    isResetOnly: boolean,
    newStartDate: string,
    newTrackingMonth: number,
    newTrackingYear: number,
  ) => {
    if (isArchiveMode) return;
    if (!isResetOnly) {
      const currentYear = activeTrackingYear;
      const currentMonth = activeTrackingMonth;
      const resolvedStartDate =
        academicMonthStartDate ||
        (typeof localStorage !== 'undefined'
          ? localStorage.getItem('sms_academic_month_start_date') || undefined
          : undefined) ||
        inferStartDateFromAttendance(studentRecords);

      const unifiedCohort = calculateUnifiedMonthCohortSummary({
        year: currentYear,
        month: currentMonth,
        students,
        attendanceRecords: studentRecords,
        customStartDate: resolvedStartDate,
      });

      const overallPerformanceSnapshot = unifiedCohort.allStudentsScore;
      const tsCode = Date.now().toString(36).toUpperCase();
      const rndCode =
        typeof crypto !== 'undefined' && crypto.randomUUID
          ? crypto.randomUUID().split('-')[0].toUpperCase()
          : Math.random().toString(36).substring(2, 10).toUpperCase();
      const archiveId = `ARC-${tsCode}-${rndCode}`;
      const archiveIso = new Date().toISOString();

      const compactStudentsSnapshot = JSON.parse(JSON.stringify(students)).map((s: any) => {
        if (s && typeof s.photoUrl === 'string' && s.photoUrl.length > 500) {
          const { photoUrl, ...rest } = s;
          return rest;
        }
        return s;
      });

      const archivePayload = {
        id: archiveId,
        timestamp: archiveIso,
        name: monthName,
        studentsSnapshot: compactStudentsSnapshot,
        attendanceSnapshot: JSON.parse(JSON.stringify(studentRecords)),
        overallPerformanceSnapshot,
        trackingYear: currentYear,
        trackingMonth: currentMonth,
        startDate: resolvedStartDate,
        isDeleted: false,
        updatedAt: archiveIso,
      };

      try {
        const res = await apiFetch('/api/admin/archive-month', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ archive: archivePayload }),
        });

        if (!res.ok) {
          let errMsg = 'فشل حفظ الأرشيف الشهري في الخادم المركزي.';
          try {
            const errJson = await res.json();
            if (errJson?.error) errMsg = errJson.error;
          } catch (e) {}
          window.dispatchEvent(
            new CustomEvent('sms-server-save-error', {
              detail: { collection: 'archives', status: res.status, message: errMsg },
            }),
          );
          return;
        }

        addArchive(archivePayload);
      } catch (srvErr: any) {
        console.error('[Archive Month] Central archive-month endpoint failed:', srvErr);
        window.dispatchEvent(
          new CustomEvent('sms-server-save-error', {
            detail: {
              collection: 'archives',
              status: 503,
              message: 'تعذر الاتصال بالخادم المركزي لحفظ الأرشيف الشهري.',
            },
          }),
        );
        return;
      }

      resetAllTrackingData(true, `${newTrackingYear}-${newTrackingMonth}`);
      clearStudentAttendance();
      clearTeacherAttendance();
    } else {
      try {
        const timeStr = new Date().toLocaleTimeString('ar-SA', { hour: '2-digit', minute: '2-digit' });
        const dateStr = new Date().toLocaleDateString('ar-SA');
        await apiFetch('/api/admin/system/snapshots', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: `نسخة أمان تلقائية قبل تصفير الشهر (${dateStr} ${timeStr})`,
          }),
        });
      } catch (e) {}

      resetAllTrackingData(true, `${newTrackingYear}-${newTrackingMonth}`);
      clearStudentAttendance();
      clearTeacherAttendance();
    }

    const effectiveNewStart =
      newStartDate && newStartDate.trim() ? newStartDate.trim() : academicMonthStartDate;
    if (effectiveNewStart) {
      setAcademicMonthStartDate(effectiveNewStart);
    }
    setActiveTrackingMonthState(newTrackingMonth);
    setActiveTrackingYearState(newTrackingYear);
    saveAcademicSettings({
      academicMonthStartDate: effectiveNewStart,
      activeTrackingMonth: newTrackingMonth,
      activeTrackingYear: newTrackingYear,
      complexId: getComplexId(),
    });

    onCloseMonthComplete(!isResetOnly ? 'archives' : 'dashboard');
  };

  const handleCloseActiveCycle = async (payload: {
    archiveName: string;
    nextCycle?: {
      name: string;
      startDate: string;
      durationMethod?: CycleDurationMethod;
      weeksCount?: number;
      durationPreset?: CycleDurationPreset;
      endDate?: string;
    };
  }) => {
    if (isArchiveMode || !activeCycle || !onCloseActiveCycleOnServer) return;
    const compactStudentsSnapshot = JSON.parse(JSON.stringify(students)).map((s: any) => {
      if (s && typeof s.photoUrl === 'string' && s.photoUrl.length > 500) {
        const { photoUrl, ...rest } = s;
        return rest;
      }
      return s;
    });
    const res = await onCloseActiveCycleOnServer(activeCycle.id, {
      archiveName: payload.archiveName,
      studentsSnapshot: compactStudentsSnapshot,
      attendanceSnapshot: JSON.parse(JSON.stringify(studentRecords)),
      circlesSnapshot: circles ? JSON.parse(JSON.stringify(circles)) : undefined,
      teachersSnapshot: teachers ? JSON.parse(JSON.stringify(teachers)) : undefined,
      circleSettingsSnapshot: {
        global: globalCircleSettings,
      },
      nextCycle: payload.nextCycle,
    });

    if (!res.ok) {
      window.dispatchEvent(
        new CustomEvent('sms-server-save-error', {
          detail: {
            collection: 'archives',
            status: 500,
            message: res.error || 'فشل إغلاق وأرشفة الدورة الأكاديمية.',
          },
        }),
      );
      return;
    }

    if (res.archive) {
      addArchive(res.archive);
    }
    if (res.nextCycle?.startDate) {
      setAcademicMonthStartDate(res.nextCycle.startDate);
    }
    onCloseMonthComplete('archives');
  };

  return {
    statsPeriod,
    setStatsPeriod,
    activeTrackingYear,
    activeTrackingMonth,
    academicMonthStartDate,
    setAcademicMonthStartDate,
    handleSetActiveTrackingYear,
    handleSetActiveTrackingMonth,
    systemHijriDate,
    manualTrackingEnabled,
    setManualTrackingEnabled,
    allStudentRecords,
    allTeacherRecords,
    calculateStudentStats,
    markStudentAttendance,
    bulkMarkStudentAttendance,
    handleCloseMonth,
    handleCloseActiveCycle,
  };
}
