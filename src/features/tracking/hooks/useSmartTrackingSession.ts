/**
 * @module features/tracking/hooks/useSmartTrackingSession
 * الخطاف الرئيسي لإدارة حالة ومنطق جلسة الرصد الذكي (الحفظ، التراكمي، المراجعة، التقويم، الاعتماد، والتعديل).
 */

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CurriculumSegment,
  DailyProgressRecord,
  MushafNoteItem,
  QuranBlock,
  StudentSmartPlan,
} from '../../../types';
import { filterMushafNotesForCycle } from '../../mushaf';
import { useAttendance } from '../../../hooks/useAttendance';
import { useCircleSettings } from '../../../context/CircleSettingsContext';
import {
  calculateCumulativeSegment,
  calculateSegmentLines,
  calculateStudentWeeklyTarget,
  calculateTargetSegment,
  formatQuranSegmentText,
  getAyahCoordinate,
  getNextAyah,
  isMemorizationOffDay,
  linesToPages,
  resolveStudentSmartPlan,
  resolveWeeklyConsolidatedOldReviewBlock,
} from '../../../core/engines/quran';
import {
  extractUnifiedTracks,
  normalizeProgressDate,
} from '../../../core/engines/tracking';
import {
   getQuranBlocksByTrack,
  resolveCumulativeReviewStatus,
} from '../../../data/quranBlocks';
import { getSurahByNumber } from '../../../data/quranMetadata';
import {
  generateCycleWeeks,
  getActiveCycleWeekNumber,
  getCurrentAcademicWeek,
  resolveCycleWeekForDate,
} from '../../../core/engines/calendar';
import {
  AttendanceSessionStatus,
  MushafModalState,
  RecitationRating,
  SessionToastMessage,
  SmartTrackingSessionProps,
} from '../types';
import {
  buildApprovedSessionPayload,
  buildAutoAttendanceRecord,
  buildCompactCumulativeText,
  buildDeletedSessionPayload,
  buildEditedSessionPayload,
  computeWeeklyConsolidatedReview,
  formatLocalDateIso,
  getDisplayDateInfo,
  resolveEffectiveLinesTarget,
  resolveHistoricalDatePreview,
  resolveNearestWorkingDateIso,
  resolveTrackBadgeInfo,
  stepWorkingDateIso,
} from '../services/smartTrackingService';

export function useSmartTrackingSession({
  student,
  studentsList = [],
  onChangeStudent,
  onUpdateStudent,
  onBack,
  year,
  month,
  targetWeek,
  activeCycle = null,
  holidays = [],
  isReadOnlyArchive = false,
}: SmartTrackingSessionProps) {
  const {
    settings: circleSettings,
    toggleTrackingMode,
    getCircleTracks,
    getCircleGeneralSettings,
    updateCircleGeneralSettings,
  } = useCircleSettings();
  const { records: attendanceRecordsList, setRecords: setAttendanceRecordsList } = useAttendance({
    activeCycle,
    holidays,
    isReadOnly: isReadOnlyArchive,
  });

  const currentIndex = studentsList.findIndex((s) => s.id === student.id);
  const totalStudents = studentsList.length;

  const studentPlan: StudentSmartPlan = useMemo(() => {
    return resolveStudentSmartPlan(student, circleSettings);
  }, [student, circleSettings]);

  const isMemEnabled = studentPlan.enableMemorization !== false;
  const isCumEnabled = studentPlan.enableCumulative !== false;
  const isRevEnabled = studentPlan.enableReview !== false;

  const circleGeneral = useMemo(
    () => (student.circleId ? getCircleGeneralSettings(student.circleId) : null),
    [student.circleId, getCircleGeneralSettings],
  );

  const weeklyTarget = useMemo(() => {
    const circleTracks = getCircleTracks(student.circleId);
    const effectiveSettings = {
      ...circleSettings,
      workingDaysPerWeek: circleGeneral?.workingDaysPerWeek || circleSettings.workingDaysPerWeek || 5,
      weeklyWorkingDays: circleGeneral?.workingDaysPerWeek || circleSettings.weeklyWorkingDays || 5,
      trackingMode: circleGeneral?.trackingMode || circleSettings.trackingMode,
    };
    return calculateStudentWeeklyTarget(student, effectiveSettings, circleTracks);
  }, [student, circleSettings, getCircleTracks, circleGeneral]);

  const trackInfo = useMemo(
    () => resolveTrackBadgeInfo(studentPlan, getCircleTracks(student.circleId)),
    [studentPlan, student.circleId, getCircleTracks],
  );

  const effectiveLinesTarget = useMemo(
    () => resolveEffectiveLinesTarget(studentPlan, getCircleTracks(student.circleId), circleSettings),
    [studentPlan, student.circleId, getCircleTracks, circleSettings],
  );

  const mergedHolidays = useMemo(() => {
    const map = new Map<string, (typeof holidays)[number]>();
    for (const h of holidays || []) {
      const key = h.id || `${h.startDate}_${h.endDate}_${h.name}`;
      map.set(key, h);
    }
    for (const h of activeCycle?.holidays || []) {
      const key = h.id || `${h.startDate}_${h.endDate}_${h.name}`;
      map.set(key, h);
    }
    return Array.from(map.values());
  }, [holidays, activeCycle?.holidays]);

  const initialTodayIso = useMemo(
    () => resolveNearestWorkingDateIso(formatLocalDateIso(new Date()), mergedHolidays, student.circleId),
    [mergedHolidays, student.circleId],
  );
  const [selectedDateIso, setSelectedDateIsoState] = useState<string>(initialTodayIso);
  const setSelectedDateIso = (nextIso: string) => {
    setSelectedDateIsoState(resolveNearestWorkingDateIso(nextIso, mergedHolidays, student.circleId));
  };
  const [isEditingSession, setIsEditingSession] = useState<boolean>(false);
  const [showDeleteConfirmModal, setShowDeleteConfirmModal] = useState<boolean>(false);

  const [targetLines, setTargetLines] = useState<number>(effectiveLinesTarget);
  const [memEditMode, setMemEditMode] = useState<boolean>(false);
  const [quickMemEndAyah, setQuickMemEndAyah] = useState<number | null>(null);
  const [manualStartSurah, setManualStartSurah] = useState<number>(studentPlan.currentSurah || 78);
  const [manualStartAyah, setManualStartAyah] = useState<number>(studentPlan.currentAyah || 1);
  const [manualEndSurah, setManualEndSurah] = useState<number>(studentPlan.currentSurah || 78);
  const [manualEndAyah, setManualEndAyah] = useState<number>(1);
  const [memMistakes, setMemMistakes] = useState<number>(0);
  const [memRating, setMemRating] = useState<RecitationRating>('excellent');
  const [memApproved, setMemApproved] = useState<boolean>(true);
  const [justApproved, setJustApproved] = useState<boolean>(false);
  const [attendanceStatus, setAttendanceStatus] = useState<AttendanceSessionStatus>('present');

  const [mushafModalState, setMushafModalState] = useState<MushafModalState>({
    isOpen: false,
    title: '',
    displayText: '',
    startPage: 1,
    endPage: 1,
    trackType: 'memorization',
  });
  const skipNextMemMistakesResetRef = useRef(false);

  const activeCycleMushafNotes = useMemo(
    () => filterMushafNotesForCycle(student.mushafNotes, activeCycle),
    [student.mushafNotes, activeCycle],
  );

  const workingDays = circleGeneral?.workingDaysPerWeek || 5;
  const enableWeeklyConsolidation = Boolean(circleGeneral?.enableWeeklyConsolidation);

  useEffect(() => {
    setSelectedDateIsoState(initialTodayIso);
    setIsEditingSession(false);
    setQuickMemEndAyah(null);
  }, [student.id, initialTodayIso]);

  const selectedDateObj = useMemo(() => {
    const parts = selectedDateIso.split('-').map(Number);
    return new Date(parts[0], parts[1] - 1, parts[2]);
  }, [selectedDateIso]);

  const rawDayOfWeek = selectedDateObj.getDay();

  const isOffDay = useMemo(
    () =>
      isMemorizationOffDay(rawDayOfWeek, student.circleId, {
        workingDaysPerWeek: workingDays,
        enableWeeklyConsolidation,
      }),
    [enableWeeklyConsolidation, workingDays, rawDayOfWeek, student.circleId],
  );

  const weeklyConsolidatedReview = useMemo(
    () =>
      computeWeeklyConsolidatedReview(
        isOffDay,
        student.dailyProgressRecords || [],
        selectedDateObj,
        rawDayOfWeek,
        workingDays,
      ),
    [isOffDay, student.dailyProgressRecords, selectedDateObj, rawDayOfWeek, workingDays],
  );

  const historicalPreview = useMemo(
    () =>
      resolveHistoricalDatePreview({
        studentPlan,
        records: student.dailyProgressRecords || [],
        selectedDateIso,
        targetLines,
        isOffDay,
        isEditingSession,
      }),
    [studentPlan, student.dailyProgressRecords, selectedDateIso, targetLines, isOffDay, isEditingSession],
  );

  useEffect(() => {
    if (isEditingSession) return;
    const lines = effectiveLinesTarget;
    setTargetLines(lines);

    if (historicalPreview.isRetroactiveWithNewer && historicalPreview.suggestedMemorizationSegment) {
      setManualStartSurah(historicalPreview.suggestedMemorizationSegment.fromSurah);
      setManualStartAyah(historicalPreview.suggestedMemorizationSegment.fromAyah);
      setManualEndSurah(historicalPreview.suggestedMemorizationSegment.toSurah);
      setManualEndAyah(historicalPreview.suggestedMemorizationSegment.toAyah);
    } else if (studentPlan.customMemorizationSegment) {
      setManualStartSurah(studentPlan.customMemorizationSegment.fromSurah);
      setManualStartAyah(studentPlan.customMemorizationSegment.fromAyah);
      setManualEndSurah(studentPlan.customMemorizationSegment.toSurah);
      setManualEndAyah(studentPlan.customMemorizationSegment.toAyah);
    } else {
      const startS = studentPlan.currentSurah || 78;
      const startA = studentPlan.currentAyah || 1;
      setManualStartSurah(startS);
      setManualStartAyah(startA);

      const memDir = studentPlan.memorizationDirection || 'forward';
      const autoSeg = calculateTargetSegment(startS, startA, lines, memDir);
      setManualEndSurah(autoSeg.toSurah);
      setManualEndAyah(autoSeg.toAyah);
    }

    setMemEditMode(false);
    setQuickMemEndAyah(null);
    if (skipNextMemMistakesResetRef.current) {
      skipNextMemMistakesResetRef.current = false;
    } else {
      setMemMistakes(0);
    }
    setMemRating('excellent');
    setMemApproved(!isOffDay);
  }, [
    student.id,
    effectiveLinesTarget,
    studentPlan.currentSurah,
    studentPlan.currentAyah,
    studentPlan.memorizationDirection,
    studentPlan.customMemorizationSegment,
    historicalPreview,
    isEditingSession,
    isOffDay,
  ]);

  const plannedMemorizationSegment: CurriculumSegment = useMemo(() => {
    if (isOffDay) {
      return {
        fromSurah: studentPlan.currentSurah || 78,
        fromAyah: studentPlan.currentAyah || 1,
        toSurah: studentPlan.currentSurah || 78,
        toAyah: studentPlan.currentAyah || 1,
        linesCount: 0,
        pagesCount: 0,
        displayText: 'لا يوجد مقرر حفظ جديد اليوم (المطلوب: 0 — يوم المراجعة التجميعية الأسبوعية)',
        note: 'المقدار المطلوب في الحفظ: 0 — لا يحسب ولا ينقص أي درجة من الطالب',
      };
    }

    if (historicalPreview.isRetroactiveWithNewer && historicalPreview.suggestedMemorizationSegment) {
      return historicalPreview.suggestedMemorizationSegment;
    }

    if (studentPlan.customMemorizationSegment) {
      return studentPlan.customMemorizationSegment;
    }

    return calculateTargetSegment(
      studentPlan.currentSurah || 78,
      studentPlan.currentAyah || 1,
      targetLines,
      studentPlan.memorizationDirection || 'forward',
    );
  }, [
    isOffDay,
    historicalPreview,
    studentPlan.currentSurah,
    studentPlan.currentAyah,
    studentPlan.memorizationDirection,
    studentPlan.customMemorizationSegment,
    targetLines,
  ]);

  const currentMemorizationSegment: CurriculumSegment = useMemo(() => {
    if (isOffDay) {
      return plannedMemorizationSegment;
    }

    if (memEditMode) {
      const memDir =
        studentPlan.memorizationDirection ||
        (manualStartSurah > manualEndSurah ? 'backward' : 'forward');
      const lines = calculateSegmentLines(
        manualStartSurah,
        manualStartAyah,
        manualEndSurah,
        manualEndAyah,
        memDir,
      );
      const pages = linesToPages(lines);
      return {
        fromSurah: manualStartSurah,
        fromAyah: manualStartAyah,
        toSurah: manualEndSurah,
        toAyah: manualEndAyah,
        linesCount: lines,
        pagesCount: pages,
        displayText: formatQuranSegmentText(manualStartSurah, manualStartAyah, manualEndSurah, manualEndAyah),
        note: 'مقرر مخصص بتعديل يدوي من المعلم',
      };
    }

    if (quickMemEndAyah !== null && quickMemEndAyah !== plannedMemorizationSegment.toAyah) {
      const fromS = plannedMemorizationSegment.fromSurah;
      const fromA = plannedMemorizationSegment.fromAyah;
      const toS = plannedMemorizationSegment.toSurah;
      const toA = quickMemEndAyah;
      const memDir =
        studentPlan.memorizationDirection ||
        (fromS > toS ? 'backward' : 'forward');
      const lines = calculateSegmentLines(fromS, fromA, toS, toA, memDir);
      const pages = linesToPages(lines);
      return {
        fromSurah: fromS,
        fromAyah: fromA,
        toSurah: toS,
        toAyah: toA,
        linesCount: lines,
        pagesCount: pages,
        displayText: formatQuranSegmentText(fromS, fromA, toS, toA),
        note: 'تعديل سريع لآية التوقف من المعلم',
      };
    }

    return plannedMemorizationSegment;
  }, [
    isOffDay,
    memEditMode,
    quickMemEndAyah,
    plannedMemorizationSegment,
    studentPlan.memorizationDirection,
    manualStartSurah,
    manualStartAyah,
    manualEndSurah,
    manualEndAyah,
  ]);

  // 2. Cumulative State
  const [cumEditMode, setCumEditMode] = useState<boolean>(false);
  const [quickCumEndAyah, setQuickCumEndAyah] = useState<number | null>(null);
  const [cumMistakes, setCumMistakes] = useState<number>(0);
  const [cumApproved, setCumApproved] = useState<boolean>(true);
  const [manualCumStartSurah, setManualCumStartSurah] = useState<number>(
    studentPlan.cumulativeStartSurah || studentPlan.currentSurah || 78,
  );
  const [manualCumStartAyah, setManualCumStartAyah] = useState<number>(studentPlan.cumulativeStartAyah || 1);
  const [manualCumEndSurah, setManualCumEndSurah] = useState<number>(
    studentPlan.cumulativeEndSurah || studentPlan.currentSurah || 78,
  );
  const [manualCumEndAyah, setManualCumEndAyah] = useState<number>(
    studentPlan.cumulativeEndAyah || studentPlan.currentAyah || 1,
  );
  const [forceCloseGap, setForceCloseGap] = useState<boolean>(false);

  useEffect(() => {
    if (isEditingSession) return;
    setCumEditMode(false);
    setQuickCumEndAyah(null);
    setCumMistakes(0);
    setCumApproved(!isOffDay);
    setForceCloseGap(false);
  }, [student.id, selectedDateIso, isEditingSession, isOffDay]);

  useEffect(() => {
    if (isEditingSession || cumEditMode) return;
    if (studentPlan.customCumulativeSegment) {
      setManualCumStartSurah(studentPlan.customCumulativeSegment.fromSurah);
      setManualCumStartAyah(studentPlan.customCumulativeSegment.fromAyah);
      setManualCumEndSurah(studentPlan.customCumulativeSegment.toSurah);
      setManualCumEndAyah(
        quickCumEndAyah !== null ? quickCumEndAyah : studentPlan.customCumulativeSegment.toAyah,
      );
    } else {
      const autoCum = calculateCumulativeSegment(studentPlan, currentMemorizationSegment);
      setManualCumStartSurah(autoCum.fromSurah);
      setManualCumStartAyah(autoCum.fromAyah);
      setManualCumEndSurah(autoCum.toSurah);
      setManualCumEndAyah(quickCumEndAyah !== null ? quickCumEndAyah : autoCum.toAyah);
    }
  }, [student.id, studentPlan, currentMemorizationSegment, isEditingSession, cumEditMode, quickCumEndAyah]);

  const plannedCumulativeSegment: CurriculumSegment = useMemo(() => {
    if (isOffDay) {
      const startS = studentPlan.cumulativeStartSurah || studentPlan.currentSurah || 78;
      const startA = studentPlan.cumulativeStartAyah || 1;
      return {
        fromSurah: startS,
        fromAyah: startA,
        toSurah: startS,
        toAyah: startA,
        linesCount: 0,
        pagesCount: 0,
        displayText: 'لا يوجد مقرر تراكمي اليوم (المطلوب: 0 — يوم المراجعة التجميعية الأسبوعية)',
        note: 'المقدار المطلوب في التراكمي: 0 — لا يحسب ولا ينقص أي درجة من الطالب',
      };
    }
    if (historicalPreview.isRetroactiveWithNewer && historicalPreview.suggestedCumulativeSegment) {
      return historicalPreview.suggestedCumulativeSegment;
    }
    if (studentPlan.customCumulativeSegment) {
      return studentPlan.customCumulativeSegment;
    }
    return calculateCumulativeSegment(studentPlan, plannedMemorizationSegment);
  }, [isOffDay, historicalPreview, studentPlan, plannedMemorizationSegment]);

  const currentCumulativeSegment: CurriculumSegment = useMemo(() => {
    if (isOffDay) {
      return plannedCumulativeSegment;
    }
    if (cumEditMode) {
      const cumDir =
        studentPlan.cumulativeDirection ||
        studentPlan.memorizationDirection ||
        (manualCumStartSurah > manualCumEndSurah ? 'backward' : 'forward');
      const lines = calculateSegmentLines(
        manualCumStartSurah,
        manualCumStartAyah,
        manualCumEndSurah,
        manualCumEndAyah,
        cumDir,
      );
      return {
        fromSurah: manualCumStartSurah,
        fromAyah: manualCumStartAyah,
        toSurah: manualCumEndSurah,
        toAyah: manualCumEndAyah,
        linesCount: lines,
        pagesCount: linesToPages(lines),
        displayText: formatQuranSegmentText(manualCumStartSurah, manualCumStartAyah, manualCumEndSurah, manualCumEndAyah),
        note: 'مقرر تراكمي بتعديل يدوي من المعلم',
      };
    }
    const baseCumSeg =
      (historicalPreview.isRetroactiveWithNewer && historicalPreview.suggestedCumulativeSegment) ||
      studentPlan.customCumulativeSegment ||
      calculateCumulativeSegment(studentPlan, currentMemorizationSegment);
    if (quickCumEndAyah !== null && quickCumEndAyah !== baseCumSeg.toAyah) {
      const fromS = baseCumSeg.fromSurah;
      const fromA = baseCumSeg.fromAyah;
      const toS = baseCumSeg.toSurah;
      const toA = quickCumEndAyah;
      const cumDir =
        studentPlan.cumulativeDirection ||
        studentPlan.memorizationDirection ||
        (fromS > toS ? 'backward' : 'forward');
      const lines = calculateSegmentLines(fromS, fromA, toS, toA, cumDir);
      return {
        fromSurah: fromS,
        fromAyah: fromA,
        toSurah: toS,
        toAyah: toA,
        linesCount: lines,
        pagesCount: linesToPages(lines),
        displayText: formatQuranSegmentText(fromS, fromA, toS, toA),
        note: 'تعديل سريع لآية التوقف في التراكمي من المعلم',
      };
    }
    return baseCumSeg;
  }, [
    isOffDay,
    plannedCumulativeSegment,
    cumEditMode,
    quickCumEndAyah,
    studentPlan,
    currentMemorizationSegment,
    manualCumStartSurah,
    manualCumStartAyah,
    manualCumEndSurah,
    manualCumEndAyah,
  ]);

  const compactCumulativeText = useMemo(
    () => buildCompactCumulativeText(currentCumulativeSegment),
    [currentCumulativeSegment],
  );

  // 3. Old Review State
  const cumulativeReviewStatus = useMemo(
    () => resolveCumulativeReviewStatus(studentPlan),
    [
      studentPlan.cumulativeStartSurah,
      studentPlan.cumulativeStartAyah,
      studentPlan.cumulativeDirection,
      studentPlan.memorizationDirection,
      studentPlan.reviewTrack,
      studentPlan.reviewDirection,
      studentPlan.masteredReviewBlocks,
      studentPlan.cumulativeFinished,
    ],
  );

  const weeklyConsolidatedOldReviewBlock = useMemo(
    () =>
      isOffDay
        ? resolveWeeklyConsolidatedOldReviewBlock({
            studentPlan,
            records: student.dailyProgressRecords || [],
            selectedDateIso,
            workingDaysPerWeek: workingDays,
            enableWeeklyConsolidation,
          })
        : undefined,
    [
      isOffDay,
      studentPlan,
      student.dailyProgressRecords,
      selectedDateIso,
      workingDays,
      enableWeeklyConsolidation,
    ],
  );

  const availableReviewBlocks = useMemo(() => {
    if (historicalPreview.isRetroactiveWithNewer && !historicalPreview.wasReviewUnlockedOnDate) {
      return [];
    }
    const track = studentPlan.reviewTrack || 'half_juz';
    const dir = cumulativeReviewStatus.direction;
    const allBlocks = getQuranBlocksByTrack(track, dir);
    const masteredSet = new Set<string>([
      ...(studentPlan.masteredReviewBlocks || []),
      ...(cumulativeReviewStatus.masteredReviewBlocks || []),
    ]);
    const baseList = masteredSet.size === 0 ? [] : allBlocks.filter((b) => masteredSet.has(b.id));
    if (isOffDay && weeklyConsolidatedOldReviewBlock) {
      return [
        weeklyConsolidatedOldReviewBlock,
        ...baseList.filter((b) => b.id !== weeklyConsolidatedOldReviewBlock.id),
      ];
    }
    return baseList;
  }, [
    historicalPreview,
    studentPlan.reviewTrack,
    studentPlan.masteredReviewBlocks,
    cumulativeReviewStatus.direction,
    cumulativeReviewStatus.masteredReviewBlocks,
    isOffDay,
    weeklyConsolidatedOldReviewBlock,
  ]);

  const hasMasteredBlocks = availableReviewBlocks.length > 0;

  const [selectedReviewBlockId, setSelectedReviewBlockId] = useState<string>(
    isOffDay && weeklyConsolidatedOldReviewBlock
      ? weeklyConsolidatedOldReviewBlock.id
      : studentPlan.currentReviewBlockId && availableReviewBlocks.some((b) => b.id === studentPlan.currentReviewBlockId)
      ? studentPlan.currentReviewBlockId
      : availableReviewBlocks[0]?.id || '',
  );
  const [revEditMode, setRevEditMode] = useState<boolean>(false);
  const [revMistakes, setRevMistakes] = useState<number>(0);
  const [reviewApproved, setReviewApproved] = useState<boolean>(hasMasteredBlocks);

  useEffect(() => {
    if (isEditingSession) return;
    setReviewApproved(availableReviewBlocks.length > 0);
  }, [student.id, availableReviewBlocks.length]);

  useEffect(() => {
    if (isEditingSession) return;
    const preferredHistoricalId =
      historicalPreview.isRetroactiveWithNewer &&
      historicalPreview.suggestedReviewBlockId &&
      availableReviewBlocks.some((b) => b.id === historicalPreview.suggestedReviewBlockId)
        ? historicalPreview.suggestedReviewBlockId
        : undefined;
    const validBlockId =
      isOffDay && weeklyConsolidatedOldReviewBlock
        ? weeklyConsolidatedOldReviewBlock.id
        : preferredHistoricalId
        ? preferredHistoricalId
        : studentPlan.currentReviewBlockId && availableReviewBlocks.some((b) => b.id === studentPlan.currentReviewBlockId)
        ? studentPlan.currentReviewBlockId
        : availableReviewBlocks[0]?.id || '';

    setSelectedReviewBlockId(validBlockId);
    setRevEditMode(false);
    setRevMistakes(0);
    setReviewApproved(availableReviewBlocks.length > 0);
  }, [
    student.id,
    studentPlan.currentReviewBlockId,
    availableReviewBlocks,
    historicalPreview,
    isOffDay,
    weeklyConsolidatedOldReviewBlock,
  ]);

  const plannedReviewBlock: QuranBlock | undefined = useMemo(() => {
    if (isOffDay && weeklyConsolidatedOldReviewBlock) {
      return weeklyConsolidatedOldReviewBlock;
    }
    if (availableReviewBlocks.length === 0) return undefined;
    if (historicalPreview.isRetroactiveWithNewer && historicalPreview.suggestedReviewBlockId) {
      const matched = availableReviewBlocks.find((b) => b.id === historicalPreview.suggestedReviewBlockId);
      if (matched) return matched;
    }
    return (
      (studentPlan.currentReviewBlockId
        ? availableReviewBlocks.find((b) => b.id === studentPlan.currentReviewBlockId)
        : undefined) || availableReviewBlocks[0]
    );
  }, [
    isOffDay,
    weeklyConsolidatedOldReviewBlock,
    historicalPreview,
    studentPlan.currentReviewBlockId,
    availableReviewBlocks,
  ]);

  const currentReviewBlock: QuranBlock | undefined = useMemo(() => {
    if (availableReviewBlocks.length === 0) return undefined;
    return (
      availableReviewBlocks.find((b) => b.id === selectedReviewBlockId) ||
      (isOffDay && weeklyConsolidatedOldReviewBlock ? weeklyConsolidatedOldReviewBlock : availableReviewBlocks[0])
    );
  }, [selectedReviewBlockId, availableReviewBlocks, isOffDay, weeklyConsolidatedOldReviewBlock]);

  // Toast, submission, calendar & week state
  const [toastMessage, setToastMessage] = useState<SessionToastMessage | null>(null);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [showCalendarPicker, setShowCalendarPicker] = useState<boolean>(false);

  const cycleWeeks = useMemo(() => {
    if (!activeCycle) return [];
    return generateCycleWeeks(activeCycle.startDate, activeCycle.endDate, mergedHolidays, student.circleId);
  }, [activeCycle, mergedHolidays, student.circleId]);

  const dateCycleContext = useMemo(
    () => resolveCycleWeekForDate(selectedDateIso, activeCycle, mergedHolidays, student.circleId),
    [selectedDateIso, activeCycle, mergedHolidays, student.circleId],
  );

  const maxWeeks = cycleWeeks.length > 0 ? cycleWeeks.length : 4;

  const currentActualWeek = useMemo(() => {
    if (activeCycle) {
      return getActiveCycleWeekNumber(initialTodayIso, activeCycle, mergedHolidays) || 1;
    }
    return getCurrentAcademicWeek(year, month);
  }, [activeCycle, mergedHolidays, initialTodayIso, year, month]);

  const [selectedWeekNum, setSelectedWeekNum] = useState<number>(() => {
    if (targetWeek && targetWeek >= 1 && targetWeek <= maxWeeks) return targetWeek;
    return currentActualWeek;
  });

  useEffect(() => {
    if (targetWeek && targetWeek >= 1 && targetWeek <= maxWeeks) {
      setSelectedWeekNum(targetWeek);
    }
  }, [targetWeek, maxWeeks]);

  useEffect(() => {
    if (dateCycleContext.inCycle && dateCycleContext.cycleWeekNum) {
      setSelectedWeekNum(dateCycleContext.cycleWeekNum);
    }
  }, [dateCycleContext.inCycle, dateCycleContext.cycleWeekNum]);

  const todayDate = new Date();
  const [calNavYear, setCalNavYear] = useState<number>(todayDate.getFullYear());
  const [calNavMonth, setCalNavMonth] = useState<number>(todayDate.getMonth());

  const historyRecords = useMemo(() => student.dailyProgressRecords || [], [student.dailyProgressRecords]);

  const recordsByDateMap = useMemo(() => {
    const map = new Map<string, { record: DailyProgressRecord; index: number }>();
    historyRecords.forEach((rec, idx) => {
      const iso = normalizeProgressDate(rec.date);
      if (iso && !map.has(iso)) {
        map.set(iso, { record: rec, index: idx });
      }
    });
    return map;
  }, [historyRecords]);

  const recordForSelectedDate = useMemo(
    () => recordsByDateMap.get(selectedDateIso)?.record,
    [recordsByDateMap, selectedDateIso],
  );

  useEffect(() => {
    if (recordForSelectedDate) {
      if (
        recordForSelectedDate.attendanceStatus === 'excused' ||
        recordForSelectedDate.memorizationDetails?.displayText?.includes('غائب بعذر') ||
        recordForSelectedDate.notes?.includes('بعذر')
      ) {
        setAttendanceStatus('excused');
        setMemApproved(false);
        setCumApproved(false);
        setReviewApproved(false);
      } else if (
        recordForSelectedDate.attendanceStatus === 'absent' ||
        recordForSelectedDate.isAbsent ||
        recordForSelectedDate.memorizationDetails?.displayText?.includes('غائب') ||
        recordForSelectedDate.notes?.includes('الغياب')
      ) {
        setAttendanceStatus('absent');
        setMemApproved(false);
        setCumApproved(false);
        setReviewApproved(false);
      } else if (recordForSelectedDate.attendanceStatus === 'late') {
        setAttendanceStatus('late');
      } else {
        setAttendanceStatus('present');
      }
    } else {
      setAttendanceStatus('present');
    }
  }, [selectedDateIso, recordForSelectedDate]);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = setTimeout(() => setToastMessage(null), 3000);
    return () => clearTimeout(timer);
  }, [toastMessage]);

  const isSelectedToday = useMemo(
    () => selectedDateIso === initialTodayIso,
    [selectedDateIso, initialTodayIso],
  );

  const isSelectedFuture = useMemo(
    () => selectedDateIso > initialTodayIso,
    [selectedDateIso, initialTodayIso],
  );

  const currentDateInfo = useMemo(() => getDisplayDateInfo(selectedDateIso), [selectedDateIso]);

  const hasNewerDate = true;

  // Handlers
  const handleSwitchToClassicMode = () => {
    if (isReadOnlyArchive) return;
    if (student.circleId) {
      updateCircleGeneralSettings(student.circleId, { trackingMode: 'classic' });
    }
    toggleTrackingMode('classic');
  };

  const handleOpenMemorizationMushaf = () => {
    const startCoord = getAyahCoordinate(currentMemorizationSegment.fromSurah, currentMemorizationSegment.fromAyah);
    const endCoord = getAyahCoordinate(currentMemorizationSegment.toSurah, currentMemorizationSegment.toAyah);
    const memDir =
      studentPlan.memorizationDirection ||
      (currentMemorizationSegment.fromSurah > currentMemorizationSegment.toSurah ? 'backward' : 'forward');
    setMushafModalState({
      isOpen: true,
      title: 'مصحف التسميع — الحفظ الجديد',
      displayText: currentMemorizationSegment.displayText,
      startPage: Math.min(startCoord.page, endCoord.page),
      endPage: Math.max(startCoord.page, endCoord.page),
      initialPage: startCoord.page,
      trackType: 'memorization',
      highlightFromSurah: currentMemorizationSegment.fromSurah,
      highlightFromAyah: currentMemorizationSegment.fromAyah,
      highlightToSurah: currentMemorizationSegment.toSurah,
      highlightToAyah: currentMemorizationSegment.toAyah,
      direction: memDir,
      highlightText: `مقدار الحفظ الجديد: ${currentMemorizationSegment.displayText}`,
    });
  };

  const handleOpenCumulativeMushaf = () => {
    const startCoord = getAyahCoordinate(currentCumulativeSegment.fromSurah, currentCumulativeSegment.fromAyah);
    const endCoord = getAyahCoordinate(currentCumulativeSegment.toSurah, currentCumulativeSegment.toAyah);
    const cumDir =
      studentPlan.cumulativeDirection ||
      studentPlan.memorizationDirection ||
      (currentCumulativeSegment.fromSurah > currentCumulativeSegment.toSurah ? 'backward' : 'forward');
    setMushafModalState({
      isOpen: true,
      title: 'مصحف التسميع — التراكمي والتثبيت',
      displayText: currentCumulativeSegment.displayText,
      startPage: Math.min(startCoord.page, endCoord.page),
      endPage: Math.max(startCoord.page, endCoord.page),
      initialPage: startCoord.page,
      trackType: 'cumulative',
      highlightFromSurah: currentCumulativeSegment.fromSurah,
      highlightFromAyah: currentCumulativeSegment.fromAyah,
      highlightToSurah: currentCumulativeSegment.toSurah,
      highlightToAyah: currentCumulativeSegment.toAyah,
      direction: cumDir,
      highlightText: `مقرر التراكمي والتثبيت: ${currentCumulativeSegment.displayText}`,
      overallText: `نطاق التراكمي الكامل: ${currentCumulativeSegment.displayText}`,
    });
  };

  const handleOpenReviewMushaf = () => {
    if (!currentReviewBlock) return;
    const startPage = currentReviewBlock.startPage || 1;
    const endPage = currentReviewBlock.endPage || 1;
    setMushafModalState({
      isOpen: true,
      title: 'مصحف التسميع — المراجعة القديمة',
      displayText: currentReviewBlock.name,
      startPage: Math.min(startPage, endPage),
      endPage: Math.max(startPage, endPage),
      initialPage: startPage,
      trackType: 'review',
      highlightFromSurah: currentReviewBlock.startSurah,
      highlightFromAyah: currentReviewBlock.startAyah,
      highlightToSurah: currentReviewBlock.endSurah,
      highlightToAyah: currentReviewBlock.endAyah,
      direction: cumulativeReviewStatus.direction,
      highlightText: currentReviewBlock.name,
    });
  };

  const tourMushafHandlersRef = useRef({
    openBest: () => {},
    close: () => {},
  });
  tourMushafHandlersRef.current = {
    openBest: () => {
      if (isMemEnabled) {
        handleOpenMemorizationMushaf();
      } else if (isCumEnabled) {
        handleOpenCumulativeMushaf();
      } else if (currentReviewBlock) {
        handleOpenReviewMushaf();
      } else {
        handleOpenMemorizationMushaf();
      }
    },
    close: () => {
      setMushafModalState((prev) => (prev.isOpen ? { ...prev, isOpen: false } : prev));
    },
  };

  useEffect(() => {
    const onTourOpenMushaf = () => {
      tourMushafHandlersRef.current.openBest();
    };
    const onTourCloseMushaf = () => {
      tourMushafHandlersRef.current.close();
    };
    window.addEventListener('sms-tour-open-mushaf', onTourOpenMushaf);
    window.addEventListener('sms-tour-close-mushaf', onTourCloseMushaf);
    return () => {
      window.removeEventListener('sms-tour-open-mushaf', onTourOpenMushaf);
      window.removeEventListener('sms-tour-close-mushaf', onTourCloseMushaf);
    };
  }, []);

  const handleAddMushafNote = (notePayload: Omit<MushafNoteItem, 'id' | 'timestamp'>) => {
    if (isReadOnlyArchive) return;
    const nowIso = new Date().toISOString();
    const newNote: MushafNoteItem = {
      ...notePayload,
      id: `mn-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      cycleId: notePayload.cycleId ?? dateCycleContext.cycleId ?? activeCycle?.id,
      timestamp: nowIso,
    };
    const nextNotes = [...(student.mushafNotes || []), newNote];
    onUpdateStudent({
      ...student,
      mushafNotes: nextNotes,
      updatedAt: nowIso,
    });

    // الخطأ فقط يُحسب في عدّاد الأخطاء؛ أما التردد والتنبيه فهما للعرض في مصحف الطالب فقط
    if (newNote.type === 'error') {
      if (newNote.trackType === 'memorization') {
        setMemMistakes((prev) => prev + 1);
      } else if (newNote.trackType === 'cumulative') {
        setCumMistakes((prev) => prev + 1);
      } else if (newNote.trackType === 'review') {
        setRevMistakes((prev) => prev + 1);
      }
    }
  };

  const handleDeleteMushafNote = (noteId: string) => {
    if (isReadOnlyArchive) return;
    const existingNotes = student.mushafNotes || [];
    const target = existingNotes.find((n) => n.id === noteId);
    if (!target) return;

    const nowIso = new Date().toISOString();
    const nextNotes = existingNotes.filter((n) => n.id !== noteId);
    onUpdateStudent({
      ...student,
      mushafNotes: nextNotes,
      updatedAt: nowIso,
    });

    if (target.type === 'error' && target.date === selectedDateIso) {
      if (target.trackType === 'memorization') {
        setMemMistakes((prev) => Math.max(0, prev - 1));
      } else if (target.trackType === 'cumulative') {
        setCumMistakes((prev) => Math.max(0, prev - 1));
      } else if (target.trackType === 'review') {
        setRevMistakes((prev) => Math.max(0, prev - 1));
      }
    }
  };

  const handleAdjustMushafTargetRange = (
    targetSurah: number,
    targetAyah: number,
    kind: 'expand' | 'shrink',
  ) => {
    if (isReadOnlyArchive || isOffDay) return;
    const nowIso = new Date().toISOString();

    if (mushafModalState.trackType === 'memorization') {
      const fromSurah = currentMemorizationSegment.fromSurah;
      const fromAyah = currentMemorizationSegment.fromAyah;
      const memDir =
        studentPlan.memorizationDirection ||
        (fromSurah > targetSurah ? 'backward' : 'forward');
      const lines = calculateSegmentLines(fromSurah, fromAyah, targetSurah, targetAyah, memDir);
      const pages = linesToPages(lines);
      const displayText = formatQuranSegmentText(fromSurah, fromAyah, targetSurah, targetAyah);

      const customSeg: CurriculumSegment = {
        fromSurah,
        fromAyah,
        toSurah: targetSurah,
        toAyah: targetAyah,
        linesCount: lines,
        pagesCount: pages,
        displayText,
        note:
          kind === 'expand'
            ? 'تم توسيع نطاق التسميع مباشرة من المصحف'
            : 'تم تقليص نطاق التسميع مباشرة من المصحف',
      };

      const updatedPlan: StudentSmartPlan = {
        ...studentPlan,
        currentSurah: fromSurah,
        currentAyah: fromAyah,
        customMemorizationSegment: customSeg,
        updatedAt: nowIso,
      };

      skipNextMemMistakesResetRef.current = true;
      setManualStartSurah(fromSurah);
      setManualStartAyah(fromAyah);
      setManualEndSurah(targetSurah);
      setManualEndAyah(targetAyah);
      setQuickMemEndAyah(null);
      setMemEditMode(false);

      onUpdateStudent({
        ...student,
        smartPlan: updatedPlan,
        updatedAt: nowIso,
      });

      const startCoord = getAyahCoordinate(fromSurah, fromAyah);
      const endCoord = getAyahCoordinate(targetSurah, targetAyah);
      setMushafModalState((prev) => ({
        ...prev,
        displayText,
        startPage: Math.min(startCoord.page, endCoord.page),
        endPage: Math.max(startCoord.page, endCoord.page),
        highlightFromSurah: fromSurah,
        highlightFromAyah: fromAyah,
        highlightToSurah: targetSurah,
        highlightToAyah: targetAyah,
        direction: memDir,
        highlightText: `مقدار الحفظ الجديد: ${displayText}`,
      }));

      setToastMessage({
        text:
          kind === 'expand'
            ? 'تمت زيادة نطاق الحفظ من المصحف ✓'
            : 'تم تقليص مقرر الحفظ من المصحف ✓',
        subtext: `${displayText} (${pages} وجه)`,
        type: 'success',
      });
      return;
    }

    if (mushafModalState.trackType === 'cumulative') {
      const fromSurah = currentCumulativeSegment.fromSurah;
      const fromAyah = currentCumulativeSegment.fromAyah;
      const cumDir =
        studentPlan.cumulativeDirection ||
        studentPlan.memorizationDirection ||
        (fromSurah > targetSurah ? 'backward' : 'forward');
      const lines = calculateSegmentLines(fromSurah, fromAyah, targetSurah, targetAyah, cumDir);
      const pages = linesToPages(lines);
      const displayText = formatQuranSegmentText(fromSurah, fromAyah, targetSurah, targetAyah);

      const customSeg: CurriculumSegment = {
        fromSurah,
        fromAyah,
        toSurah: targetSurah,
        toAyah: targetAyah,
        linesCount: lines,
        pagesCount: pages,
        displayText,
        note:
          kind === 'expand'
            ? 'تم توسيع نطاق التراكمي مباشرة من المصحف'
            : 'تم تقليص نطاق التراكمي مباشرة من المصحف',
      };

      const updatedPlan: StudentSmartPlan = {
        ...studentPlan,
        cumulativeStartSurah: fromSurah,
        cumulativeStartAyah: fromAyah,
        cumulativeEndSurah: targetSurah,
        cumulativeEndAyah: targetAyah,
        cumulativeCurrentEndSurah: targetSurah,
        cumulativeCurrentEndAyah: targetAyah,
        customCumulativeSegment: customSeg,
        updatedAt: nowIso,
      };

      const cumStatus = resolveCumulativeReviewStatus(updatedPlan);
      const mergedMasteredBlocks = Array.from(
        new Set([...(studentPlan.masteredReviewBlocks || []), ...cumStatus.masteredReviewBlocks]),
      );
      const finalizedPlan: StudentSmartPlan = {
        ...updatedPlan,
        currentCumulativeBlockId: cumStatus.currentCumulativeBlockId,
        currentCumulativeBlockName: cumStatus.currentCumulativeBlockName,
        masteredReviewBlocks: mergedMasteredBlocks,
        currentReviewBlockId:
          studentPlan.currentReviewBlockId || cumStatus.masteredReviewBlocks[0] || undefined,
      };

      setManualCumStartSurah(fromSurah);
      setManualCumStartAyah(fromAyah);
      setManualCumEndSurah(targetSurah);
      setManualCumEndAyah(targetAyah);
      setQuickCumEndAyah(null);
      setCumEditMode(false);

      onUpdateStudent({
        ...student,
        smartPlan: finalizedPlan,
        updatedAt: nowIso,
      });

      const startCoord = getAyahCoordinate(fromSurah, fromAyah);
      const endCoord = getAyahCoordinate(targetSurah, targetAyah);
      setMushafModalState((prev) => ({
        ...prev,
        displayText,
        startPage: Math.min(startCoord.page, endCoord.page),
        endPage: Math.max(startCoord.page, endCoord.page),
        highlightFromSurah: fromSurah,
        highlightFromAyah: fromAyah,
        highlightToSurah: targetSurah,
        highlightToAyah: targetAyah,
        direction: cumDir,
        highlightText: `مقرر التراكمي والتثبيت: ${displayText}`,
      }));

      setToastMessage({
        text:
          kind === 'expand'
            ? 'تمت زيادة نطاق التراكمي من المصحف ✓'
            : 'تم تقليص مقرر التراكمي من المصحف ✓',
        subtext: `${displayText} (${pages} وجه)`,
        type: 'success',
      });
    }
  };

  const handleSaveMemorizationEdit = () => {
    if (isReadOnlyArchive) return;
    const memDir =
      studentPlan.memorizationDirection ||
      (manualStartSurah > manualEndSurah ? 'backward' : 'forward');
    const lines = calculateSegmentLines(
      manualStartSurah,
      manualStartAyah,
      manualEndSurah,
      manualEndAyah,
      memDir,
    );
    const pages = linesToPages(lines);
    const customSeg: CurriculumSegment = {
      fromSurah: manualStartSurah,
      fromAyah: manualStartAyah,
      toSurah: manualEndSurah,
      toAyah: manualEndAyah,
      linesCount: lines,
      pagesCount: pages,
      displayText: formatQuranSegmentText(manualStartSurah, manualStartAyah, manualEndSurah, manualEndAyah),
      note: 'مقرر مخصص بتعديل يدوي من المعلم (جاهز للتسميع)',
    };
    const updatedPlan: StudentSmartPlan = {
      ...studentPlan,
      currentSurah: manualStartSurah,
      currentAyah: manualStartAyah,
      customMemorizationSegment: customSeg,
      updatedAt: new Date().toISOString(),
    };
    onUpdateStudent({ ...student, smartPlan: updatedPlan, updatedAt: new Date().toISOString() });
    setMemEditMode(false);
    setJustApproved(false);
    setToastMessage({
      text: 'تم حفظ تعديل مقرر الحفظ بنجاح ✓',
      subtext: 'تم حفظ المقرر المخصص دون تسجيل إنجاز. المقرر محفوظ وجاهز للتسميع عند الاعتماد.',
      type: 'success',
    });
  };

  const handleCancelMemorizationEdit = () => {
    if (studentPlan.customMemorizationSegment) {
      setManualStartSurah(studentPlan.customMemorizationSegment.fromSurah);
      setManualStartAyah(studentPlan.customMemorizationSegment.fromAyah);
      setManualEndSurah(studentPlan.customMemorizationSegment.toSurah);
      setManualEndAyah(studentPlan.customMemorizationSegment.toAyah);
    } else {
      const startS = studentPlan.currentSurah || 78;
      const startA = studentPlan.currentAyah || 1;
      const autoSeg = calculateTargetSegment(startS, startA, targetLines, studentPlan.memorizationDirection || 'forward');
      setManualStartSurah(startS);
      setManualStartAyah(startA);
      setManualEndSurah(autoSeg.toSurah);
      setManualEndAyah(autoSeg.toAyah);
    }
    setMemEditMode(false);
  };

  const handleRestoreAutoMemorization = () => {
    if (isReadOnlyArchive) return;
    const lines = effectiveLinesTarget;
    setTargetLines(lines);
    const startS = studentPlan.currentSurah || 78;
    const startA = studentPlan.currentAyah || 1;
    const autoSeg = calculateTargetSegment(startS, startA, lines, studentPlan.memorizationDirection || 'forward');
    setManualStartSurah(startS);
    setManualStartAyah(startA);
    setManualEndSurah(autoSeg.toSurah);
    setManualEndAyah(autoSeg.toAyah);

    onUpdateStudent({
      ...student,
      smartPlan: { ...studentPlan, customMemorizationSegment: undefined, updatedAt: new Date().toISOString() },
      updatedAt: new Date().toISOString(),
    });
    setMemEditMode(false);
    setQuickMemEndAyah(null);
    setToastMessage({
      text: 'تم استعادة المقترح التلقائي بنجاح',
      subtext: 'تم احتساب المقرر تلقائياً بناءً على عدد أسطر المسار',
      type: 'info',
    });
  };

  const handleStepMemorizationEndAyah = (delta: number) => {
    if (isReadOnlyArchive || isOffDay) return;
    const toSurah = currentMemorizationSegment.toSurah;
    const fromSurah = currentMemorizationSegment.fromSurah;
    const fromAyah = currentMemorizationSegment.fromAyah;
    const maxAyah = getSurahByNumber(toSurah)?.numberOfAyahs || 1;
    const minAyah =
      fromSurah === toSurah
        ? Math.max(1, Math.min(fromAyah, currentMemorizationSegment.toAyah))
        : 1;
    const nextAyah = Math.max(
      minAyah,
      Math.min(maxAyah, currentMemorizationSegment.toAyah + delta),
    );
    if (nextAyah === plannedMemorizationSegment.toAyah) {
      setQuickMemEndAyah(null);
    } else {
      setQuickMemEndAyah(nextAyah);
    }
    setManualStartSurah(fromSurah);
    setManualStartAyah(fromAyah);
    setManualEndSurah(toSurah);
    setManualEndAyah(nextAyah);
  };

  const handleResetQuickMemorizationEndAyah = () => {
    if (isReadOnlyArchive) return;
    setQuickMemEndAyah(null);
    setManualEndAyah(plannedMemorizationSegment.toAyah);
  };

  const handleSaveCumulativeEdit = () => {
    if (isReadOnlyArchive) return;
    const cumDir =
      studentPlan.cumulativeDirection ||
      studentPlan.memorizationDirection ||
      (manualCumStartSurah > manualCumEndSurah ? 'backward' : 'forward');
    const lines = calculateSegmentLines(
      manualCumStartSurah,
      manualCumStartAyah,
      manualCumEndSurah,
      manualCumEndAyah,
      cumDir,
    );
    const pages = linesToPages(lines);
    const customSeg: CurriculumSegment = {
      fromSurah: manualCumStartSurah,
      fromAyah: manualCumStartAyah,
      toSurah: manualCumEndSurah,
      toAyah: manualCumEndAyah,
      linesCount: lines,
      pagesCount: pages,
      displayText: formatQuranSegmentText(manualCumStartSurah, manualCumStartAyah, manualCumEndSurah, manualCumEndAyah),
      note: 'مقرر تراكمي مخصص بتعديل يدوي من المعلم',
    };
    const updatedPlan: StudentSmartPlan = {
      ...studentPlan,
      cumulativeStartSurah: manualCumStartSurah,
      cumulativeStartAyah: manualCumStartAyah,
      cumulativeEndSurah: manualCumEndSurah,
      cumulativeEndAyah: manualCumEndAyah,
      cumulativeCurrentEndSurah: manualCumEndSurah,
      cumulativeCurrentEndAyah: manualCumEndAyah,
      customCumulativeSegment: customSeg,
      updatedAt: new Date().toISOString(),
    };
    const cumStatus = resolveCumulativeReviewStatus(updatedPlan);
    const mergedMasteredBlocks = Array.from(
      new Set([...(studentPlan.masteredReviewBlocks || []), ...cumStatus.masteredReviewBlocks]),
    );
    const finalizedPlan: StudentSmartPlan = {
      ...updatedPlan,
      currentCumulativeBlockId: cumStatus.currentCumulativeBlockId,
      currentCumulativeBlockName: cumStatus.currentCumulativeBlockName,
      masteredReviewBlocks: mergedMasteredBlocks,
      currentReviewBlockId: studentPlan.currentReviewBlockId || cumStatus.masteredReviewBlocks[0] || undefined,
    };
    onUpdateStudent({ ...student, smartPlan: finalizedPlan, updatedAt: new Date().toISOString() });
    setCumEditMode(false);
    setQuickCumEndAyah(null);
    setToastMessage({
      text: 'تم حفظ تعديل مقرر التراكمي بنجاح ✓',
      subtext: `المقرر المحفوظ: ${customSeg.displayText} (${pages} وجه).`,
      type: 'success',
    });
  };

  const handleCancelCumulativeEdit = () => {
    if (studentPlan.customCumulativeSegment) {
      setManualCumStartSurah(studentPlan.customCumulativeSegment.fromSurah);
      setManualCumStartAyah(studentPlan.customCumulativeSegment.fromAyah);
      setManualCumEndSurah(studentPlan.customCumulativeSegment.toSurah);
      setManualCumEndAyah(studentPlan.customCumulativeSegment.toAyah);
    } else {
      setManualCumStartSurah(studentPlan.cumulativeStartSurah || studentPlan.currentSurah || 78);
      setManualCumStartAyah(studentPlan.cumulativeStartAyah || 1);
      setManualCumEndSurah(studentPlan.currentSurah || 78);
      setManualCumEndAyah(studentPlan.currentAyah || 1);
    }
    setCumEditMode(false);
  };

  const handleRestoreAutoCumulative = () => {
    if (isReadOnlyArchive) return;
    onUpdateStudent({
      ...student,
      smartPlan: { ...studentPlan, customCumulativeSegment: undefined, updatedAt: new Date().toISOString() },
      updatedAt: new Date().toISOString(),
    });
    setCumEditMode(false);
    setQuickCumEndAyah(null);
    setToastMessage({ text: 'تم استعادة مقرر التراكمي التلقائي', type: 'info' });
  };

  const handleStepCumulativeEndAyah = (delta: number) => {
    if (isReadOnlyArchive || isOffDay) return;
    const toSurah = currentCumulativeSegment.toSurah;
    const fromSurah = currentCumulativeSegment.fromSurah;
    const fromAyah = currentCumulativeSegment.fromAyah;
    const maxAyah = getSurahByNumber(toSurah)?.numberOfAyahs || 1;
    const minAyah =
      fromSurah === toSurah
        ? Math.max(1, Math.min(fromAyah, currentCumulativeSegment.toAyah))
        : 1;
    const nextAyah = Math.max(
      minAyah,
      Math.min(maxAyah, currentCumulativeSegment.toAyah + delta),
    );
    const baseCum =
      studentPlan.customCumulativeSegment ||
      calculateCumulativeSegment(studentPlan, currentMemorizationSegment);
    if (nextAyah === baseCum.toAyah) {
      setQuickCumEndAyah(null);
    } else {
      setQuickCumEndAyah(nextAyah);
    }
    setManualCumStartSurah(fromSurah);
    setManualCumStartAyah(fromAyah);
    setManualCumEndSurah(toSurah);
    setManualCumEndAyah(nextAyah);
  };

  const handleResetQuickCumulativeEndAyah = () => {
    if (isReadOnlyArchive) return;
    const baseCum =
      studentPlan.customCumulativeSegment ||
      calculateCumulativeSegment(studentPlan, currentMemorizationSegment);
    setQuickCumEndAyah(null);
    setManualCumEndAyah(baseCum.toAyah);
  };

  const handleStartNextCumulativeHizb = () => {
    if (isReadOnlyArchive) return;
    const gapDir = studentPlan.cumulativeDirection || 'backward';
    const endS =
      studentPlan.cumulativeCurrentEndSurah || studentPlan.cumulativeEndSurah || (gapDir === 'backward' ? 78 : 114);
    const endA =
      studentPlan.cumulativeCurrentEndAyah || studentPlan.cumulativeEndAyah || (gapDir === 'backward' ? 40 : 6);
    const nextStart = getNextAyah(endS, endA, gapDir);
    const updatedPlan: StudentSmartPlan = {
      ...studentPlan,
      cumulativeStartSurah: nextStart.surah,
      cumulativeStartAyah: nextStart.ayah,
      cumulativeCurrentEndSurah: undefined,
      cumulativeCurrentEndAyah: undefined,
      cumulativeFinished: false,
      customCumulativeSegment: undefined,
    };
    onUpdateStudent({ ...student, smartPlan: updatedPlan });
    setToastMessage({ text: 'تم بدء الحزب التالي في مسار التراكمي بنجاح!', type: 'success' });
  };

  const handleSelectWeek = (w: number) => {
    setSelectedWeekNum(w);
    if (w !== currentActualWeek) {
      setToastMessage({
        text: `تنبيه: قمت بتغيير الأسبوع إلى (الأسبوع ${w})`,
        subtext: `الأسبوع الفعلي الحالي هو الأسبوع ${currentActualWeek}. اضغط على زر التنبيه للرجوع في أي وقت.`,
        type: 'info',
      });
    }
  };

  const handleMarkAttendanceStatus = (status: AttendanceSessionStatus) => {
    if (isReadOnlyArchive) return;
    setAttendanceStatus(status);
    if (status === 'absent' || status === 'excused') {
      setMemApproved(false);
      setCumApproved(false);
      setReviewApproved(false);
      setToastMessage({
        text: `تم تحديد الطالب كـ (${status === 'absent' ? 'غائب' : 'غائب بعذر'}) 🔴`,
        subtext: 'تلقائياً تم اختيار (لم يُسمّع) لكافة المقررات. اضغط على "اعتماد ورصد" لحفظ الجلسة.',
        type: 'info',
      });
    } else {
      setMemApproved(!isOffDay);
      setCumApproved(!isOffDay);
      setReviewApproved(true);
      setToastMessage({
        text: `تم تحديد الطالب كـ (${status === 'present' ? 'حاضر' : 'متأخر'}) 🟢`,
        type: 'success',
      });
    }
  };

  const goToOlderDate = () => {
    const prevIso = stepWorkingDateIso(selectedDateIso, -1, mergedHolidays, student.circleId);
    const parts = prevIso.split('-').map(Number);
    setSelectedDateIsoState(prevIso);
    setIsEditingSession(false);
    if (parts.length === 3) {
      setCalNavYear(parts[0]);
      setCalNavMonth(parts[1] - 1);
    }
    setShowCalendarPicker(false);
  };

  const goToNewerDate = () => {
    const nextIso = stepWorkingDateIso(selectedDateIso, 1, mergedHolidays, student.circleId);
    const parts = nextIso.split('-').map(Number);
    setSelectedDateIsoState(nextIso);
    setIsEditingSession(false);
    if (parts.length === 3) {
      setCalNavYear(parts[0]);
      setCalNavMonth(parts[1] - 1);
    }
    setShowCalendarPicker(false);
  };

  const goToTodayDate = () => {
    const parts = initialTodayIso.split('-').map(Number);
    setSelectedDateIsoState(initialTodayIso);
    setIsEditingSession(false);
    if (parts.length === 3) {
      setCalNavYear(parts[0]);
      setCalNavMonth(parts[1] - 1);
    }
    setShowCalendarPicker(false);
  };

  const handlePrevCalMonth = () => {
    if (calNavMonth === 0) {
      setCalNavMonth(11);
      setCalNavYear(calNavYear - 1);
    } else {
      setCalNavMonth(calNavMonth - 1);
    }
  };

  const handleNextCalMonth = () => {
    if (calNavMonth === 11) {
      setCalNavMonth(0);
      setCalNavYear(calNavYear + 1);
    } else {
      setCalNavMonth(calNavMonth + 1);
    }
  };

  const startEditingSession = (rec: DailyProgressRecord) => {
    if (isReadOnlyArchive) return;
    const unifiedTracks = extractUnifiedTracks(rec);
    if (rec.memorizationDetails) {
      setManualStartSurah(rec.memorizationDetails.fromSurah);
      setManualStartAyah(rec.memorizationDetails.fromAyah);
      setManualEndSurah(rec.memorizationDetails.toSurah);
      setManualEndAyah(rec.memorizationDetails.toAyah);
      setMemApproved(unifiedTracks.memorization.approved);
      setMemEditMode(true);
    } else {
      setMemApproved(unifiedTracks.memorization.approved);
      setMemEditMode(false);
    }
    if (rec.cumulativeDetails) {
      setManualCumStartSurah(rec.cumulativeDetails.fromSurah);
      setManualCumStartAyah(rec.cumulativeDetails.fromAyah);
      setManualCumEndSurah(rec.cumulativeDetails.toSurah);
      setManualCumEndAyah(rec.cumulativeDetails.toAyah);
      setCumApproved(unifiedTracks.cumulative.approved);
      setCumEditMode(true);
    } else {
      setCumApproved(unifiedTracks.cumulative.approved);
      setCumEditMode(false);
    }
    if (rec.reviewDetails?.blockId) {
      setSelectedReviewBlockId(rec.reviewDetails.blockId);
      setReviewApproved(unifiedTracks.review.approved);
    } else if (unifiedTracks.review.targetRange?.blockId) {
      setSelectedReviewBlockId(unifiedTracks.review.targetRange.blockId);
      setReviewApproved(false);
    } else {
      setReviewApproved(false);
    }

    const hasPerTrackMistakes =
      unifiedTracks.memorization.mistakes !== null ||
      unifiedTracks.cumulative.mistakes !== null ||
      unifiedTracks.review.mistakes !== null;
    if (hasPerTrackMistakes) {
      setMemMistakes(unifiedTracks.memorization.mistakes ?? 0);
      setCumMistakes(unifiedTracks.cumulative.mistakes ?? 0);
      setRevMistakes(unifiedTracks.review.mistakes ?? 0);
    } else {
      setMemMistakes(rec.mistakesCount || 0);
      setCumMistakes(0);
      setRevMistakes(0);
    }

    setMemRating(rec.rating || 'excellent');
    setIsEditingSession(true);
  };

  const syncAutoAttendance = (curYear: number, curMonth: number, nowIso: string) => {
    if (isReadOnlyArchive) return;
    try {
      const { newAttRecord, nextList } = buildAutoAttendanceRecord(
        attendanceRecordsList,
        student.id,
        selectedDateIso,
        attendanceStatus,
        curYear,
        curMonth,
        nowIso,
        {
          cycleId: dateCycleContext.cycleId ?? activeCycle?.id,
          cycleWeekNum: dateCycleContext.cycleWeekNum ?? selectedWeekNum,
        },
      );
      setAttendanceRecordsList(nextList);
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('sms-attendance-updated', { detail: newAttRecord }));
      }
    } catch (attErr) {
      console.warn('Could not auto-sync attendance record:', attErr);
    }
  };

  const handleSaveEditedSession = async () => {
    if (isReadOnlyArchive || !recordForSelectedDate || isSubmitting) return;
    setIsSubmitting(true);
    try {
      const { updatedStudent, curYear, curMonth, nowIso } = buildEditedSessionPayload({
        student,
        studentPlan,
        recordForSelectedDate,
        selectedDateIso,
        selectedWeekNum,
        cycleId: dateCycleContext.cycleId ?? activeCycle?.id ?? recordForSelectedDate.cycleId,
        cycleWeekNum:
          dateCycleContext.cycleWeekNum ??
          selectedWeekNum ??
          recordForSelectedDate.cycleWeekNum,
        year,
        month,
        attendanceStatus,
        isMemEnabled,
        isCumEnabled,
        isRevEnabled,
        memApproved,
        cumApproved,
        reviewApproved,
        memMistakes,
        cumMistakes,
        revMistakes,
        memRating,
        currentMemorizationSegment,
        currentCumulativeSegment,
        currentReviewBlock,
        plannedMemorizationSegment,
        plannedCumulativeSegment,
        plannedReviewBlock,
      });

      onUpdateStudent(updatedStudent);
      syncAutoAttendance(curYear, curMonth, nowIso);
      setIsEditingSession(false);
      setIsSubmitting(false);
      setToastMessage({
        text: `تم حفظ وتحديث رصد الطالب (${student.fullName}) بنجاح ✓`,
        subtext: 'تم تحديث السجل وحساب مقرر اليوم والغد بناءً على التعديل الجديد.',
        type: 'success',
      });
    } catch (err) {
      console.error('Error saving edited session:', err);
      setIsSubmitting(false);
    }
  };

  const handleDeleteSession = () => {
    if (isReadOnlyArchive || !recordForSelectedDate || isSubmitting) return;
    setShowDeleteConfirmModal(true);
  };

  const confirmDeleteSession = async () => {
    setShowDeleteConfirmModal(false);
    if (isReadOnlyArchive || !recordForSelectedDate || isSubmitting) return;
    setIsSubmitting(true);
    try {
      const updatedStudent = buildDeletedSessionPayload(
        student,
        recordForSelectedDate,
        selectedDateIso,
        selectedWeekNum,
        year,
        month,
      );

      setMemApproved(false);
      setCumApproved(false);
      setReviewApproved(false);
      setAttendanceStatus('present');
      setMemMistakes(0);
      setCumMistakes(0);
      setRevMistakes(0);
      setMemEditMode(false);
      setCumEditMode(false);
      setForceCloseGap(false);

      onUpdateStudent(updatedStudent);
      if (onChangeStudent) {
        onChangeStudent(updatedStudent);
      }
      setIsEditingSession(false);
      setIsSubmitting(false);
      setToastMessage({
        text: `تم حذف وإلغاء رصد الجلسة لتاريخ (${selectedDateIso}) بنجاح ✓`,
        subtext: 'تم إلغاء الرصد وعادت الجلسة غير مرصودة وكأنها لم تُسجل.',
        type: 'success',
      });
    } catch (err) {
      console.error('Error deleting session:', err);
      setIsSubmitting(false);
    }
  };

  const handleApproveSession = async (andNavigateNext: boolean = true) => {
    if (isReadOnlyArchive || isSubmitting) return;
    setIsSubmitting(true);
    try {
      const {
        updatedStudent,
        advanceResult,
        curYear,
        curMonth,
        nowIso,
        isAbsentSession,
      } = buildApprovedSessionPayload({
        student,
        studentPlan,
        selectedDateIso,
        selectedWeekNum,
        cycleId: dateCycleContext.cycleId ?? activeCycle?.id,
        cycleWeekNum: dateCycleContext.cycleWeekNum ?? selectedWeekNum,
        year,
        month,
        attendanceStatus,
        isMemEnabled,
        isCumEnabled,
        isRevEnabled,
        memApproved,
        cumApproved,
        reviewApproved,
        memMistakes,
        cumMistakes,
        revMistakes,
        memRating,
        forceCloseGap,
        currentMemorizationSegment,
        currentCumulativeSegment,
        currentReviewBlock,
        plannedMemorizationSegment,
        plannedCumulativeSegment,
        plannedReviewBlock,
        selectedReviewBlockId,
        availableReviewBlocks,
        weeklyTarget,
      });

      onUpdateStudent(updatedStudent);
      syncAutoAttendance(curYear, curMonth, nowIso);

      const nextRevBlock = advanceResult.updatedPlan.currentReviewBlockId
        ? availableReviewBlocks.find((b) => b.id === advanceResult.updatedPlan.currentReviewBlockId)
        : undefined;
      const reviewInfoText = nextRevBlock ? ` • المراجعة القادمة: ${nextRevBlock.name}` : '';

      const unrecitedList: string[] = [];
      if (!memApproved && !isOffDay && isMemEnabled) unrecitedList.push('الحفظ');
      if (!cumApproved && !isOffDay && isCumEnabled) unrecitedList.push('التراكمي');
      if (!reviewApproved && availableReviewBlocks.length > 0 && isRevEnabled) unrecitedList.push('المراجعة');

      let alertTitle = `تم رصد إنجاز الطالب (${student.fullName}) بنجاح!`;
      let alertSubtext =
        (advanceResult.consolidationMessage || 'تم ترحيل المؤشر لغد وتسجيل الإنجاز بنجاح ✨') + reviewInfoText;

      if (isAbsentSession) {
        alertTitle = `تم اعتماد ورصد غياب الطالب (${student.fullName}) كـ (لم يُسمّع) ✓`;
        alertSubtext = 'تم تسجيل حالة الغياب بنجاح، وسيبقى المقرر كما هو للجلسة القادمة دون ترحيل.';
      } else if (unrecitedList.length > 0) {
        alertTitle = `تم اعتماد جلسة (${student.fullName}) مع تثبيت ما لم يُسمّع ✓`;
        alertSubtext = `المقررات المحفوظة دون انتقال: (${unrecitedList.join(' و ')}). ستبقى كما هي في الجلسة القادمة.`;
      }

      setToastMessage({ text: alertTitle, subtext: alertSubtext, type: 'success' });

      if (advanceResult.updatedPlan.currentReviewBlockId) {
        setSelectedReviewBlockId(advanceResult.updatedPlan.currentReviewBlockId);
      }

      if (andNavigateNext && currentIndex < totalStudents - 1 && onChangeStudent) {
        const nextStudent = studentsList[currentIndex + 1];
        setToastMessage({
          text: `تم الاعتماد بنجاح، والانتقال للطالب: ${nextStudent.fullName}`,
          type: 'success',
        });
        setTimeout(() => {
          onChangeStudent(nextStudent);
          setIsSubmitting(false);
          setToastMessage(null);
        }, 750);
      } else {
        setTimeout(() => {
          setIsSubmitting(false);
          if (andNavigateNext && currentIndex === totalStudents - 1) {
            onBack();
          }
        }, 1200);
      }
    } catch (err) {
      console.error('Error approving session:', err);
      setIsSubmitting(false);
    }
  };

  const navigateTo = (direction: 'prev' | 'next') => {
    if (!studentsList || studentsList.length === 0 || !onChangeStudent) return;
    const targetIdx = direction === 'next' ? currentIndex + 1 : currentIndex - 1;
    if (targetIdx >= 0 && targetIdx < totalStudents) {
      onChangeStudent(studentsList[targetIdx]);
    }
  };

  return {
    currentIndex,
    totalStudents,
    studentPlan,
    isMemEnabled,
    isCumEnabled,
    isRevEnabled,
    weeklyTarget,
    trackInfo,
    effectiveLinesTarget,
    selectedDateIso,
    setSelectedDateIso,
    isEditingSession,
    setIsEditingSession,
    showDeleteConfirmModal,
    setShowDeleteConfirmModal,
    memEditMode,
    setMemEditMode,
    manualStartSurah,
    setManualStartSurah,
    manualStartAyah,
    setManualStartAyah,
    manualEndSurah,
    setManualEndSurah,
    manualEndAyah,
    setManualEndAyah,
    memMistakes,
    setMemMistakes,
    memApproved,
    setMemApproved,
    justApproved,
    attendanceStatus,
    mushafModalState,
    setMushafModalState,
    weeklyConsolidatedReview,
    plannedMemorizationSegment,
    currentMemorizationSegment,
    quickMemEndAyah,
    cumEditMode,
    setCumEditMode,
    cumMistakes,
    setCumMistakes,
    cumApproved,
    setCumApproved,
    manualCumStartSurah,
    setManualCumStartSurah,
    manualCumStartAyah,
    setManualCumStartAyah,
    manualCumEndSurah,
    setManualCumEndSurah,
    manualCumEndAyah,
    setManualCumEndAyah,
    plannedCumulativeSegment,
    currentCumulativeSegment,
    quickCumEndAyah,
    compactCumulativeText,
    cumulativeReviewStatus,
    availableReviewBlocks,
    selectedReviewBlockId,
    setSelectedReviewBlockId,
    revEditMode,
    setRevEditMode,
    revMistakes,
    setRevMistakes,
    reviewApproved,
    setReviewApproved,
    currentReviewBlock,
    toastMessage,
    setToastMessage,
    isSubmitting,
    showCalendarPicker,
    setShowCalendarPicker,
    currentActualWeek,
    selectedWeekNum,
    calNavYear,
    setCalNavYear,
    calNavMonth,
    setCalNavMonth,
    recordsByDateMap,
    recordForSelectedDate,
    isSelectedToday,
    isSelectedFuture,
    currentDateInfo,
    hasNewerDate,
    handleSwitchToClassicMode,
    handleOpenMemorizationMushaf,
    handleOpenCumulativeMushaf,
    handleOpenReviewMushaf,
    activeCycleMushafNotes,
    handleAddMushafNote,
    handleDeleteMushafNote,
    handleAdjustMushafTargetRange,
    handleSaveMemorizationEdit,
    handleCancelMemorizationEdit,
    handleRestoreAutoMemorization,
    handleStepMemorizationEndAyah,
    handleResetQuickMemorizationEndAyah,
    handleSaveCumulativeEdit,
    handleCancelCumulativeEdit,
    handleRestoreAutoCumulative,
    handleStepCumulativeEndAyah,
    handleResetQuickCumulativeEndAyah,
    handleStartNextCumulativeHizb,
    handleSelectWeek,
    handleMarkAttendanceStatus,
    goToOlderDate,
    goToNewerDate,
    goToTodayDate,
    handlePrevCalMonth,
    handleNextCalMonth,
    startEditingSession,
    handleSaveEditedSession,
    handleDeleteSession,
    confirmDeleteSession,
    handleApproveSession,
    navigateTo,
    cycleWeeks,
    dateCycleContext,
    isReadOnlyArchive,
    isOffDay,
    mergedHolidays,
    historicalPreview,
  };
}
