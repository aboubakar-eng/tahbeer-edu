/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * @module src/features/supervision/hooks/useSupervisorFollowupData
 * يجمع بيانات شاشة "متابعة المشرف" بالاعتماد الكامل على المحرك الموحد الموجود
 * (evaluateStudentUnifiedPeriod و evaluateUnifiedCohortCircles) دون أي معادلات درجات جديدة.
 */

import { useMemo } from 'react';
import type {
  AcademicCycle,
  AttendanceRecord,
  AttendanceStatus,
  Circle,
  CycleWeek,
  HolidayEntry,
  Student,
  Teacher,
  TeacherAttendanceRecord,
  TrackDefinition,
} from '../../../types';
import {
  evaluateStudentUnifiedPeriod,
  evaluateUnifiedCohortCircles,
  getProgressRecordForDateFast,
  getStudentAttendanceForDateFast,
  loadUnifiedPenaltiesSettings,
  type EvaluateUnifiedScopeContext,
  type EvaluateUnifiedScopeOptions,
  type UnifiedCircleEvaluation,
  type UnifiedStudentPeriodEvaluation,
} from '../../../core/engines/scoring';
import { hasConfiguredSmartPlan, pagesToLines } from '../../../core/engines/quran';
import {
  formatLocalDate,
  generateCycleWeeks,
  getActiveCycleWeekNumber,
  getHijriParts,
} from '../../../core/engines/calendar';
import type {
  StruggleCategory,
  StudentDailyStatus,
  SupervisionScope,
  SupervisorCircleRow,
  SupervisorNoteItem,
  SupervisorPulseSummary,
  SupervisorStudentRow,
} from '../types';

export interface UseSupervisorFollowupDataParams {
  students: Student[];
  circles: Circle[];
  teachers: Teacher[];
  attendanceRecords: AttendanceRecord[];
  teacherRecords: TeacherAttendanceRecord[];
  activeCycle?: AcademicCycle | null;
  activeCycleWeeks?: CycleWeek[];
  holidays?: HolidayEntry[];
  trackingYear?: number;
  trackingMonth?: number;
  academicMonthStartDate?: string;
  globalCircleSettings?: any;
  getCircleTracks?: (circleId: string) => TrackDefinition[] | undefined;
  getCircleGeneralSettings?: (circleId: string) => any;
  manualTrackingEnabled?: boolean;
  scope: SupervisionScope;
  selectedDate: string;
  selectedCircleId: string;
}

function round2(n: number): number {
  return Math.round((Number(n) || 0) * 100) / 100;
}

function normalizeDateOnly(raw?: string): string {
  if (!raw) return '';
  return raw.split('T')[0];
}

function resolveDateRangeForNotes(
  scope: SupervisionScope,
  selectedDate: string,
  activeCycle?: AcademicCycle | null,
  activeCycleWeeks?: CycleWeek[],
): { startDate: string; endDate: string } {
  if (scope === 'daily') {
    return { startDate: selectedDate, endDate: selectedDate };
  }
  if (scope === 'week') {
    if (activeCycleWeeks && activeCycleWeeks.length > 0) {
      const matched = activeCycleWeeks.find(
        (w) => selectedDate >= w.startDate && selectedDate <= w.endDate,
      );
      if (matched) {
        return { startDate: matched.startDate, endDate: matched.endDate };
      }
      const weekNum = getActiveCycleWeekNumber(selectedDate, activeCycle);
      const byNum = activeCycleWeeks.find((w) => w.weekNumber === weekNum);
      if (byNum) {
        return { startDate: byNum.startDate, endDate: byNum.endDate };
      }
    }
    const base = new Date(`${selectedDate}T12:00:00`);
    const dayOfWeek = base.getDay(); // 0 = Sun
    const start = new Date(base);
    start.setDate(base.getDate() - dayOfWeek);
    const end = new Date(start);
    end.setDate(start.getDate() + 4);
    return {
      startDate: formatLocalDate(start),
      endDate: formatLocalDate(end),
    };
  }
  if (activeCycle?.startDate && activeCycle?.endDate) {
    return { startDate: activeCycle.startDate, endDate: activeCycle.endDate };
  }
  if (activeCycleWeeks && activeCycleWeeks.length > 0) {
    return {
      startDate: activeCycleWeeks[0].startDate,
      endDate: activeCycleWeeks[activeCycleWeeks.length - 1].endDate,
    };
  }
  return { startDate: selectedDate, endDate: selectedDate };
}

export function useSupervisorFollowupData(params: UseSupervisorFollowupDataParams) {
  const {
    students,
    circles,
    teachers,
    attendanceRecords,
    teacherRecords,
    activeCycle,
    activeCycleWeeks,
    holidays = [],
    trackingYear,
    trackingMonth,
    academicMonthStartDate,
    globalCircleSettings,
    getCircleTracks,
    getCircleGeneralSettings,
    manualTrackingEnabled,
    scope,
    selectedDate,
    selectedCircleId,
  } = params;

  return useMemo(() => {
    const activeStudents = (students || []).filter((s) => s && !s.isDeleted);
    const activeCircles = (circles || []).filter((c) => c && !c.isDeleted);
    const activeTeachers = (teachers || []).filter((t) => t && !t.isDeleted);

    const circleMap = new Map(activeCircles.map((c) => [c.id, c]));
    const teacherMap = new Map(activeTeachers.map((t) => [t.id, t]));

    const effectiveWeeks: CycleWeek[] =
      activeCycleWeeks && activeCycleWeeks.length > 0
        ? activeCycleWeeks
        : activeCycle?.startDate && activeCycle?.endDate
          ? generateCycleWeeks(activeCycle.startDate, activeCycle.endDate, holidays)
          : [];

    const noteWindow = resolveDateRangeForNotes(
      scope,
      selectedDate,
      activeCycle,
      effectiveWeeks,
    );

    const curHijri = getHijriParts(new Date(`${selectedDate}T12:00:00`));
    const effYear = trackingYear ?? curHijri.year;
    const effMonth = trackingMonth ?? curHijri.month;
    const activeWeekNum = activeCycle
      ? getActiveCycleWeekNumber(selectedDate, activeCycle, holidays)
      : 1;

    const penalties = loadUnifiedPenaltiesSettings();

    const evalContext: EvaluateUnifiedScopeContext = {
      attendanceRecords,
      holidays,
      globalCircleSettings,
      getCircleTracks,
      getCircleGeneralSettings,
      activeTrackingYear: effYear,
      activeTrackingMonth: effMonth,
      todayIso: formatLocalDate(new Date()),
      penaltiesOverride: penalties,
      manualTrackingEnabled,
    };

    const evalOptions: EvaluateUnifiedScopeOptions =
      scope === 'daily'
        ? {
            period: 'daily',
            date: selectedDate,
            year: effYear,
            month: effMonth,
            cycle: activeCycle || undefined,
            cycleId: activeCycle?.id,
            cycleWeeks: effectiveWeeks,
            holidays,
          }
        : scope === 'week'
          ? {
              period: 'week',
              week: activeWeekNum,
              date: selectedDate,
              year: effYear,
              month: effMonth,
              archiveStartDate: academicMonthStartDate,
              cycle: activeCycle || undefined,
              cycleId: activeCycle?.id,
              cycleWeeks: effectiveWeeks,
              holidays,
            }
          : {
              period: 'month',
              year: effYear,
              month: effMonth,
              archiveStartDate: academicMonthStartDate,
              cycle: activeCycle || undefined,
              cycleId: activeCycle?.id,
              cycleWeeks: effectiveWeeks,
              holidays,
            };

    // 1. Evaluate every student ONCE via the single unified engine
    const evalByStudentId = new Map<string, UnifiedStudentPeriodEvaluation>();
    for (const student of activeStudents) {
      evalByStudentId.set(
        student.id,
        evaluateStudentUnifiedPeriod(evalContext, student, evalOptions),
      );
    }

    // 2. Evaluate circles via the unified cohort aggregator
    const unifiedCircles = evaluateUnifiedCohortCircles({
      circles: activeCircles,
      students: activeStudents,
      evaluationsByStudentId: evalByStudentId,
    });
    const unifiedCircleMap = new Map<string, UnifiedCircleEvaluation>(
      unifiedCircles.map((uc) => [uc.circleId, uc]),
    );

    // 3. Collect teacher attendance for selected date / window
    const teacherRecByDate = new Map<string, TeacherAttendanceRecord>();
    const teacherPeriodCounts = new Map<
      string,
      { present: number; late: number; absent: number; excused: number }
    >();
    for (const rec of teacherRecords || []) {
      if (!rec || rec.isDeleted) continue;
      const d = normalizeDateOnly(rec.date);
      if (d === selectedDate) {
        teacherRecByDate.set(rec.teacherId, rec);
      }
      if (d >= noteWindow.startDate && d <= noteWindow.endDate) {
        const cur = teacherPeriodCounts.get(rec.teacherId) || {
          present: 0,
          late: 0,
          absent: 0,
          excused: 0,
        };
        if (rec.status === 'present') cur.present++;
        else if (rec.status === 'late') cur.late++;
        else if (rec.status === 'absent') cur.absent++;
        else if (rec.status === 'excused') cur.excused++;
        teacherPeriodCounts.set(rec.teacherId, cur);
      }
    }

    // 4. Build unified student rows & notes list (all derived from unified evaluation + raw notes)
    const allNotes: SupervisorNoteItem[] = [];
    const notesCountByStudent = new Map<string, number>();
    const allStudentRows: SupervisorStudentRow[] = [];

    for (const student of activeStudents) {
      const evalData = evalByStudentId.get(student.id)!;
      const circle = student.circleId ? circleMap.get(student.circleId) : undefined;
      const teacher = circle?.teacherId ? teacherMap.get(circle.teacherId) : undefined;
      const circleName = circle?.name || 'بدون حلقة';
      const teacherName = teacher?.fullName || 'غير محدد';

      const dailyRecord =
        scope === 'daily'
          ? getProgressRecordForDateFast(student.dailyProgressRecords, selectedDate)
          : undefined;
      const attRec =
        scope === 'daily'
          ? getStudentAttendanceForDateFast(attendanceRecords, student.id, selectedDate)
          : undefined;

      // Collect notes for this student within the active window
      let studentNotesCount = 0;

      // 4a. Session notes (dailyProgressRecords[].notes)
      for (const rec of student.dailyProgressRecords || []) {
        const d = normalizeDateOnly(rec.date);
        const text = (rec.notes || '').trim();
        if (!text || d < noteWindow.startDate || d > noteWindow.endDate) continue;
        studentNotesCount++;
        allNotes.push({
          id: `session_${student.id}_${rec.id || d}`,
          source: 'session',
          date: d,
          student,
          circleName,
          teacherName,
          title: 'ملاحظة جلسة تسميع',
          body: text,
          sentiment: 'neutral',
        });
      }

      // 4b. Behavior notes (student.behaviorNotes) — عرض الملاحظات الواردة فقط (غير المحددة كـ تم التعامل)
      for (const note of student.behaviorNotes || []) {
        if (note.handled) continue;
        const d = normalizeDateOnly(note.date);
        if (!d || d < noteWindow.startDate || d > noteWindow.endDate) continue;
        studentNotesCount++;
        const delta = Number(note.pointsDeducted || 0);
        const sentiment: 'positive' | 'negative' | 'neutral' =
          note.type === 'positive' || delta > 0
            ? 'positive'
            : note.type === 'negative' || delta < 0
              ? 'negative'
              : 'neutral';
        allNotes.push({
          id: `behavior_${student.id}_${note.id}`,
          rawNoteId: note.id,
          source: 'behavior',
          date: d,
          student,
          circleName,
          teacherName,
          title: note.title || (sentiment === 'positive' ? 'ملاحظة إيجابية' : 'ملاحظة سلوكية'),
          body: (note.description || note.title || '').trim(),
          sentiment,
          pointsDelta: delta,
        });
      }

      // 4c. Mushaf notes (student.mushafNotes) — عرض الملاحظات الواردة فقط
      for (const mNote of student.mushafNotes || []) {
        if (mNote.handled) continue;
        const d = normalizeDateOnly(mNote.date || mNote.timestamp);
        if (!d || d < noteWindow.startDate || d > noteWindow.endDate) continue;
        studentNotesCount++;
        const surahLabel = mNote.surah ? `${mNote.surah} (${mNote.ayah})` : `آية ${mNote.ayah}`;
        const kindLabel =
          mNote.type === 'error'
            ? 'خطأ حفظ'
            : mNote.type === 'hesitation'
              ? 'تردد'
              : 'تنبيه مصحف';
        allNotes.push({
          id: `mushaf_${student.id}_${mNote.id}`,
          rawNoteId: mNote.id,
          source: 'mushaf',
          date: d,
          student,
          circleName,
          teacherName,
          title: `${kindLabel} • ${surahLabel}`,
          body: (mNote.teacherComment || mNote.ayahText || `ملاحظة على ${surahLabel}`).trim(),
          sentiment: mNote.type === 'error' ? 'negative' : 'neutral',
        });
      }

      notesCountByStudent.set(student.id, studentNotesCount);

      // Attendance status for daily view (or dominant status in period)
      let attendanceStatus: AttendanceStatus | 'unrecorded' = 'unrecorded';
      if (scope === 'daily') {
        if (attRec) attendanceStatus = attRec.status;
        else if (dailyRecord?.attendanceStatus) attendanceStatus = dailyRecord.attendanceStatus;
        else if (dailyRecord?.isAbsent) attendanceStatus = 'absent';
        else if (evalData.hasAcademicData) attendanceStatus = 'present';
      } else {
        if (evalData.purePresentCount > 0) attendanceStatus = 'present';
        else if (evalData.lateCount > 0) attendanceStatus = 'late';
        else if (evalData.excusedCount > 0) attendanceStatus = 'excused';
        else if (evalData.absentCount > 0) attendanceStatus = 'absent';
      }

      // Exact deficit derived directly from the unified engine outputs
      const memDeficitPages = round2(
        Math.max(0, evalData.totalMemTarget - evalData.totalMemAmount),
      );
      const cumDeficitPages = round2(
        Math.max(0, evalData.totalCumTarget - evalData.totalCumAmount),
      );
      const revDeficitPages = round2(
        Math.max(0, evalData.totalRevTarget - evalData.totalRevAmount),
      );
      const totalDeficitPages = round2(
        memDeficitPages + cumDeficitPages + revDeficitPages,
      );

      const memDeficitLines = pagesToLines(memDeficitPages);
      const cumDeficitLines = pagesToLines(cumDeficitPages);
      const revDeficitLines = pagesToLines(revDeficitPages);
      const totalDeficitLines = pagesToLines(totalDeficitPages);

      const hasAnyRecitationAmount =
        evalData.totalMemAmount > 0 ||
        evalData.totalCumAmount > 0 ||
        evalData.totalRevAmount > 0;
      const hasAnyExpectedTarget =
        evalData.totalMemTarget > 0 ||
        evalData.totalCumTarget > 0 ||
        evalData.totalRevTarget > 0;

      const isPresentOrLate =
        attendanceStatus === 'present' || attendanceStatus === 'late';

      // Determine student status cleanly
      let status: StudentDailyStatus = 'unrecorded';
      if (attendanceStatus === 'excused' && !hasAnyRecitationAmount) {
        status = 'excused';
      } else if (attendanceStatus === 'absent' && !hasAnyRecitationAmount) {
        status = 'absent';
      } else if (hasAnyRecitationAmount) {
        status = totalDeficitPages <= 0.05 ? 'completed' : 'partial';
      } else if (isPresentOrLate) {
        status = hasAnyExpectedTarget ? 'present_no_recitation' : 'completed';
      } else if (evalData.hasAttendanceData || evalData.hasAcademicData) {
        status = totalDeficitPages <= 0.05 ? 'completed' : 'partial';
      }

      const planConfigured = hasConfiguredSmartPlan(student);

      // Classify struggle categories cleanly (so supervisor can filter by exact type without mixing)
      const struggleTags: Exclude<StruggleCategory, 'all'>[] = [];
      const isExcusedOnly = attendanceStatus === 'excused' && !hasAnyRecitationAmount;

      if (!isExcusedOnly) {
        if (memDeficitPages > 0.05) struggleTags.push('mem_deficit');
        if (cumDeficitPages > 0.05) struggleTags.push('cum_deficit');
        if (revDeficitPages > 0.05) struggleTags.push('rev_deficit');
      }

      if (status === 'present_no_recitation') {
        struggleTags.push('present_no_recitation');
      }

      const absentThreshold = scope === 'daily' ? 1 : 2;
      if (evalData.absentCount >= absentThreshold) {
        struggleTags.push('absent_issue');
      }

      const mistakesThreshold = scope === 'daily' ? 4 : scope === 'week' ? 8 : 14;
      if (evalData.totalMistakes >= mistakesThreshold) {
        struggleTags.push('high_mistakes');
      }

      if (!planConfigured) {
        struggleTags.push('unconfigured_plan');
      }

      allStudentRows.push({
        student,
        circleName,
        teacherName,
        evaluation: evalData,
        dailyRecord,
        attendanceStatus,
        attendanceNote: attRec?.note,
        status,
        memDeficitPages,
        memDeficitLines,
        cumDeficitPages,
        cumDeficitLines,
        revDeficitPages,
        revDeficitLines,
        totalDeficitPages,
        totalDeficitLines,
        struggleTags,
        notesCount: studentNotesCount,
        hasConfiguredPlan: planConfigured,
      });
    }

    // 5. Build Circle & Teacher Monitoring Rows
    const studentsByCircle = new Map<string, SupervisorStudentRow[]>();
    for (const row of allStudentRows) {
      const cid = row.student.circleId || '__unassigned__';
      const list = studentsByCircle.get(cid) || [];
      list.push(row);
      studentsByCircle.set(cid, list);
    }

    const circleRows: SupervisorCircleRow[] = activeCircles.map((circle) => {
      const rows = studentsByCircle.get(circle.id) || [];
      const teacher = circle.teacherId ? teacherMap.get(circle.teacherId) : undefined;
      const teacherAtt = teacher ? teacherRecByDate.get(teacher.id) : undefined;
      const teacherCounts = teacher
        ? teacherPeriodCounts.get(teacher.id) || { present: 0, late: 0, absent: 0, excused: 0 }
        : { present: 0, late: 0, absent: 0, excused: 0 };

      const totalStudents = rows.length;
      let attendanceRecordedCount = 0;
      let presentCount = 0;
      let lateCount = 0;
      let absentCount = 0;
      let excusedCount = 0;
      let recitationEligibleCount = 0;
      let recitationRecordedCount = 0;
      let presentNoRecitationCount = 0;
      let strugglingCount = 0;
      let notesCount = 0;
      let lastRecordedAt: string | undefined;

      for (const r of rows) {
        notesCount += r.notesCount;
        if (r.struggleTags.length > 0) strugglingCount++;

        if (scope === 'daily') {
          if (r.attendanceStatus !== 'unrecorded') {
            attendanceRecordedCount++;
          }
          if (r.attendanceStatus === 'present') presentCount++;
          else if (r.attendanceStatus === 'late') lateCount++;
          else if (r.attendanceStatus === 'absent') absentCount++;
          else if (r.attendanceStatus === 'excused') excusedCount++;

          const isEligibleForRecitation =
            r.attendanceStatus === 'present' ||
            r.attendanceStatus === 'late' ||
            (r.attendanceStatus === 'unrecorded' &&
              (r.evaluation.totalMemAmount > 0 ||
                r.evaluation.totalCumAmount > 0 ||
                r.evaluation.totalRevAmount > 0));

          if (isEligibleForRecitation) {
            recitationEligibleCount++;
            const hasRec =
              Boolean(r.dailyRecord && !r.dailyRecord.isAbsent) ||
              r.evaluation.totalMemAmount > 0 ||
              r.evaluation.totalCumAmount > 0 ||
              r.evaluation.totalRevAmount > 0;
            if (hasRec) {
              recitationRecordedCount++;
            }
          }
          if (r.status === 'present_no_recitation') {
            presentNoRecitationCount++;
          }
          const recTime = r.dailyRecord?.updatedAt || r.dailyRecord?.createdAt;
          if (recTime && (!lastRecordedAt || recTime > lastRecordedAt)) {
            lastRecordedAt = recTime;
          }
        } else {
          // Period mode (week/cycle): use unified counts directly
          if (r.evaluation.hasAttendanceData) attendanceRecordedCount++;
          presentCount += r.evaluation.purePresentCount;
          lateCount += r.evaluation.lateCount;
          absentCount += r.evaluation.absentCount;
          excusedCount += r.evaluation.excusedCount;

          if (r.evaluation.purePresentCount + r.evaluation.lateCount > 0 || r.evaluation.hasAcademicData) {
            recitationEligibleCount++;
            if (r.evaluation.hasAcademicData) {
              recitationRecordedCount++;
            }
          }
          if (r.status === 'present_no_recitation') {
            presentNoRecitationCount++;
          }
        }
      }

      const attendanceRecordingPct =
        totalStudents > 0 ? Math.round((attendanceRecordedCount / totalStudents) * 100) : 0;
      const recitationDenominator =
        recitationEligibleCount > 0 ? recitationEligibleCount : totalStudents;
      const recitationRecordingPct =
        recitationDenominator > 0
          ? Math.round((recitationRecordedCount / recitationDenominator) * 100)
          : 0;

      const unifiedCircle: UnifiedCircleEvaluation =
        unifiedCircleMap.get(circle.id) || {
          circleId: circle.id,
          circleName: circle.name,
          totalStudentsCount: totalStudents,
          activeStudentsCount: totalStudents,
          attendeesCount: presentCount + lateCount,
          allStudents: {
            overall: 0,
            academic: 0,
            mem: 0,
            cum: 0,
            rev: 0,
            behavior: 100,
            attendance: 0,
          },
          attendeesOnly: {
            overall: 0,
            academic: 0,
            mem: 0,
            cum: 0,
            rev: 0,
            behavior: 100,
            attendance: 0,
          },
          memAmount: 0,
          memExpected: 0,
          cumAmount: 0,
          cumExpected: 0,
          revAmount: 0,
          revExpected: 0,
          presentCount,
          lateCount,
          absentCount,
          excusedCount,
          totalMistakes: 0,
        };

      return {
        circle,
        teacher,
        teacherStatus: teacherAtt ? teacherAtt.status : 'unrecorded',
        teacherNote: teacherAtt?.note,
        teacherPresentDays: teacherCounts.present,
        teacherLateDays: teacherCounts.late,
        teacherAbsentDays: teacherCounts.absent,
        teacherExcusedDays: teacherCounts.excused,
        totalStudents,
        attendanceRecordedCount,
        attendanceRecordingPct,
        presentCount,
        lateCount,
        absentCount,
        excusedCount,
        unrecordedAttendanceCount: Math.max(0, totalStudents - attendanceRecordedCount),
        recitationEligibleCount,
        recitationRecordedCount,
        recitationRecordingPct,
        presentNoRecitationCount,
        strugglingCount,
        notesCount,
        lastRecordedAt,
        unifiedCircle,
      };
    });

    // Apply circle filter for scoped views
    const scopedCircleRows =
      selectedCircleId === 'all'
        ? circleRows
        : circleRows.filter((c) => c.circle.id === selectedCircleId);

    const scopedStudentRows =
      selectedCircleId === 'all'
        ? allStudentRows
        : allStudentRows.filter((s) => s.student.circleId === selectedCircleId);

    const scopedNotes = (
      selectedCircleId === 'all'
        ? allNotes
        : allNotes.filter((n) => n.student.circleId === selectedCircleId)
    ).sort((a, b) => b.date.localeCompare(a.date));

    const strugglingRows = scopedStudentRows
      .filter((r) => r.struggleTags.length > 0)
      .sort((a, b) => {
        if (b.totalDeficitPages !== a.totalDeficitPages) {
          return b.totalDeficitPages - a.totalDeficitPages;
        }
        return b.struggleTags.length - a.struggleTags.length;
      });

    // 6. Build Top Pulse Summary for scoped selection
    const teacherIdsInScope = new Set(
      scopedCircleRows
        .map((c) => c.teacher?.id)
        .filter((id): id is string => Boolean(id)),
    );
    const teachersListForSummary =
      selectedCircleId === 'all'
        ? activeTeachers
        : activeTeachers.filter((t) => teacherIdsInScope.has(t.id));

    let teachersPresent = 0;
    let teachersLate = 0;
    let teachersAbsent = 0;
    let teachersExcused = 0;
    let teachersUnrecorded = 0;

    for (const t of teachersListForSummary) {
      const rec = teacherRecByDate.get(t.id);
      if (!rec) teachersUnrecorded++;
      else if (rec.status === 'present') teachersPresent++;
      else if (rec.status === 'late') teachersLate++;
      else if (rec.status === 'absent') teachersAbsent++;
      else if (rec.status === 'excused') teachersExcused++;
    }

    let attendanceRecordedCount = 0;
    let presentCount = 0;
    let lateCount = 0;
    let absentCount = 0;
    let excusedCount = 0;
    let recitationEligibleCount = 0;
    let recitationRecordedCount = 0;
    let presentNoRecitationCount = 0;
    let memCompletedPages = 0;
    let memExpectedPages = 0;
    let cumCompletedPages = 0;
    let cumExpectedPages = 0;
    let revCompletedPages = 0;
    let revExpectedPages = 0;
    let totalDeficitPages = 0;

    for (const r of scopedStudentRows) {
      memCompletedPages += r.evaluation.totalMemAmount;
      memExpectedPages += r.evaluation.totalMemTarget;
      cumCompletedPages += r.evaluation.totalCumAmount;
      cumExpectedPages += r.evaluation.totalCumTarget;
      revCompletedPages += r.evaluation.totalRevAmount;
      revExpectedPages += r.evaluation.totalRevTarget;
      totalDeficitPages += r.totalDeficitPages;
    }

    for (const c of scopedCircleRows) {
      attendanceRecordedCount += c.attendanceRecordedCount;
      presentCount += c.presentCount;
      lateCount += c.lateCount;
      absentCount += c.absentCount;
      excusedCount += c.excusedCount;
      recitationEligibleCount += c.recitationEligibleCount;
      recitationRecordedCount += c.recitationRecordedCount;
      presentNoRecitationCount += c.presentNoRecitationCount;
    }

    const totalStudents = scopedStudentRows.length;
    const recDenom = recitationEligibleCount > 0 ? recitationEligibleCount : totalStudents;

    const summary: SupervisorPulseSummary = {
      totalTeachers: teachersListForSummary.length,
      teachersPresent,
      teachersLate,
      teachersAbsent,
      teachersExcused,
      teachersUnrecorded,
      totalCircles: scopedCircleRows.length,
      circlesWithAttendance: scopedCircleRows.filter((c) => c.attendanceRecordedCount > 0).length,
      circlesWithRecitation: scopedCircleRows.filter((c) => c.recitationRecordedCount > 0).length,
      totalStudents,
      attendanceRecordedCount,
      attendanceRecordingPct:
        totalStudents > 0 ? Math.round((attendanceRecordedCount / totalStudents) * 100) : 0,
      presentCount,
      lateCount,
      absentCount,
      excusedCount,
      recitationEligibleCount,
      recitationRecordedCount,
      recitationRecordingPct:
        recDenom > 0 ? Math.round((recitationRecordedCount / recDenom) * 100) : 0,
      presentNoRecitationCount,
      memCompletedPages: round2(memCompletedPages),
      memExpectedPages: round2(memExpectedPages),
      cumCompletedPages: round2(cumCompletedPages),
      cumExpectedPages: round2(cumExpectedPages),
      revCompletedPages: round2(revCompletedPages),
      revExpectedPages: round2(revExpectedPages),
      strugglingStudentsCount: strugglingRows.length,
      totalDeficitPages: round2(totalDeficitPages),
      totalDeficitLines: pagesToLines(round2(totalDeficitPages)),
      totalNotesCount: scopedNotes.length,
    };

    return {
      circleRows: scopedCircleRows,
      allCircles: activeCircles,
      studentRows: scopedStudentRows,
      strugglingRows,
      notes: scopedNotes,
      summary,
      noteWindow,
    };
  }, [
    students,
    circles,
    teachers,
    attendanceRecords,
    teacherRecords,
    activeCycle,
    activeCycleWeeks,
    holidays,
    trackingYear,
    trackingMonth,
    academicMonthStartDate,
    globalCircleSettings,
    getCircleTracks,
    getCircleGeneralSettings,
    manualTrackingEnabled,
    scope,
    selectedDate,
    selectedCircleId,
  ]);
}
