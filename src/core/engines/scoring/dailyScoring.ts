/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Daily Student Composite Scoring Engine
 * Computes daily attendance, academic recitation (smart & classic), behavior, and composite scores.
 */

import { Student, AttendanceRecord, DailyProgressRecord, AttendanceStatus } from '../../../types';
import { calculateStudentWeeklyTarget, isMemorizationOffDay } from '../quran';
import {
  ScoringPenaltiesSettings,
  DailyScoreResult,
  loadScoringSettings,
  getStudentAttendanceForDateFast,
  getProgressRecordForDateFast,
} from './scoringConfigAndIndexes';

/**
 * Calculates a student's single daily composite score (0-100%) for a given date.
 */
export function calculateDailyStudentScore(
  student: Student,
  dateStr: string,
  attendanceRecords: AttendanceRecord[],
  progressRecords: DailyProgressRecord[] = [],
  customSettings?: ScoringPenaltiesSettings
): DailyScoreResult {
  const settings = customSettings ? { ...loadScoringSettings(), ...customSettings } : loadScoringSettings();

  const wAcad = settings.weightAcademic ?? 60;
  const wAtt = settings.weightAttendance ?? 25;
  const wBeh = settings.weightBehavior ?? 15;
  const totalWeight = (wAcad + wAtt + wBeh) || 100;

  if (student.enrollmentStatus === 'on_leave') {
    return {
      date: dateStr,
      academicScore: 100,
      attendanceScore: 100,
      behaviorScore: 100,
      compositeScore: 100,
      attendanceStatus: 'excused',
      hasRecitation: false,
      memPages: 0,
      cumPages: 0,
      revPages: 0,
      mistakes: 0,
    };
  }

  // 1. Attendance record (O(1) per-student-and-date lookup)
  const attRec = getStudentAttendanceForDateFast(attendanceRecords, student.id, dateStr);
  const status: AttendanceStatus | 'unrecorded' = attRec ? attRec.status : 'unrecorded';

  // 2. Recitation / Progress (O(1) date lookup)
  const targetProgList = (progressRecords && progressRecords.length > 0) ? progressRecords : student.dailyProgressRecords;
  const pRec = getProgressRecordForDateFast(targetProgList, dateStr);

  const memP = Number(pRec?.memorizationPages || 0);
  const cumP = Number(pRec?.cumulativePages || 0);
  const revP = Number(pRec?.reviewPages || 0);
  const mistakes = Number(pRec?.mistakesCount || 0);

  const hasProgressContent = Boolean(
    pRec &&
    !pRec.isAbsent &&
    ((pRec.totalPages || 0) > 0 ||
      memP > 0 ||
      cumP > 0 ||
      revP > 0 ||
      pRec.isApproved ||
      (pRec.memorizationDetails?.displayText && !pRec.memorizationDetails.displayText.includes('لم يُسمّع')))
  );

  const trackingEntry = student.manualTrackingData?.[dateStr] || student.trackingData?.[dateStr];
  const hasClassicContent = Boolean(trackingEntry);
  const hasRecitation = hasProgressContent || hasClassicContent;

  // 3. Attendance Score
  let attendanceScore = 0;
  if (status === 'present') {
    attendanceScore = 100;
  } else if (status === 'late') {
    attendanceScore = Math.max(0, 100 - (settings.penaltyLate ?? 2.5));
  } else if (status === 'excused') {
    attendanceScore = Math.max(0, 100 - (settings.penaltyExcused ?? 0));
  } else if (status === 'absent') {
    attendanceScore = 0;
  } else {
    // Unrecorded
    attendanceScore = hasRecitation ? 100 : 0;
  }

  // 4. Academic Score
  const isMemOffDay = isMemorizationOffDay(dateStr, student.circleId);
  const resolvedTarget = calculateStudentWeeklyTarget(student);
  const plan = student.smartPlan || {};
  const memTarget =
    plan.enableMemorization !== false && !isMemOffDay
      ? resolvedTarget.dailyMemorizationPages
      : 0;
  const cumTarget =
    plan.enableCumulative !== false && !isMemOffDay
      ? resolvedTarget.dailyCumulativePages
      : 0;
  const revTarget =
    plan.enableReview !== false
      ? typeof pRec?.tracks?.review?.targetPages === 'number' && pRec.tracks.review.targetPages > 0
        ? pRec.tracks.review.targetPages
        : resolvedTarget.dailyReviewPages
      : 0;

  let academicScore = 0;
  if (status === 'absent' && !hasRecitation) {
    academicScore = 0;
  } else if (hasProgressContent && pRec) {
    const calcTrack = (recited: number, target: number, trMistakes: number) => {
      if (target <= 0) return recited > 0 ? Math.max(0, 100 - trMistakes * (settings.penaltyMistake ?? 0.5)) : null;
      const ratio = recited >= target - 0.04 ? 1 : Math.min(1, recited / target);
      return Math.max(0, Math.min(100, Math.round(ratio * 100 - trMistakes * (settings.penaltyMistake ?? 0.5))));
    };

    const wMem = 40, wCum = 30, wRev = 30;
    let sum = 0, count = 0;

    const sMem = calcTrack(memP, memTarget, mistakes);
    if (sMem !== null) { sum += sMem * wMem; count += wMem; }

    if (plan.enableCumulative !== false && cumTarget > 0) {
      const sCum = calcTrack(cumP, cumTarget, 0);
      if (sCum !== null) { sum += sCum * wCum; count += wCum; }
    }

    if (plan.enableReview !== false && revTarget > 0) {
      const sRev = calcTrack(revP, revTarget, 0);
      if (sRev !== null) { sum += sRev * wRev; count += wRev; }
    }

    if (count > 0) {
      academicScore = Math.round(sum / count);
    } else {
      // Fallback to rating or 100 minus mistakes
      let baseRating = 100;
      if (pRec.rating === 'excellent') baseRating = 100;
      else if (pRec.rating === 'very_good') baseRating = 85;
      else if (pRec.rating === 'good') baseRating = 70;
      else if (pRec.rating === 'acceptable') baseRating = 60;
      academicScore = Math.max(0, baseRating - mistakes * (settings.penaltyMistake ?? 0.5));
    }
  } else if (hasClassicContent) {
    let score = 100;
    if (typeof trackingEntry === 'string') {
      if (trackingEntry.includes('ممتاز')) score = 100;
      else if (trackingEntry.includes('جيد جداً') || trackingEntry.includes('جيد جدا')) score = 85;
      else if (trackingEntry.includes('جيد')) score = 70;
      else if (trackingEntry.includes('مقبول')) score = 60;
    } else if (typeof trackingEntry === 'object' && trackingEntry !== null) {
      const entryObj = trackingEntry as any;
      if (entryObj.rating) {
        const r = entryObj.rating;
        if (r === 'excellent' || r === 'ممتاز') score = 100;
        else if (r === 'very_good' || r === 'جيد جداً') score = 85;
        else if (r === 'good' || r === 'جيد') score = 70;
        else if (r === 'acceptable' || r === 'مقبول') score = 60;
      }
      if (entryObj.mistakes) {
        score -= (Number(entryObj.mistakes) || 0) * (settings.penaltyMistake ?? 0.5);
      }
    }
    academicScore = Math.max(0, score);
  } else if (status === 'present' || status === 'late') {
    // If today is a memorization off-day and the student has no other active tracks, do not penalize
    if (isMemOffDay && cumTarget <= 0 && revTarget <= 0) {
      academicScore = 100;
    } else {
      academicScore = 0; // Present but did not recite
    }
  } else {
    academicScore = 0;
  }

  // 5. Behavior Score
  let behaviorScore = 100;
  if (status === 'absent' && !hasRecitation) {
    behaviorScore = 0;
  } else if (student.behaviorNotes && student.behaviorNotes.length > 0) {
    const dateNotes = student.behaviorNotes.filter((bn) => bn.date === dateStr);
    const totalDeduction = dateNotes.reduce((acc, bn) => acc + (bn.pointsDeducted || 0), 0);
    behaviorScore = Math.max(0, 100 - totalDeduction);
  }

  // 6. Composite Score
  if (status === 'absent' && !hasRecitation) {
    return {
      date: dateStr,
      academicScore: 0,
      attendanceScore: 0,
      behaviorScore: 0,
      compositeScore: 0,
      attendanceStatus: 'absent',
      hasRecitation: false,
      memPages: 0,
      cumPages: 0,
      revPages: 0,
      mistakes: 0,
    };
  }

  const rawComposite = (academicScore * wAcad + attendanceScore * wAtt + behaviorScore * wBeh) / totalWeight;
  const compositeScore = Math.min(100, Math.max(0, rawComposite));

  return {
    date: dateStr,
    academicScore: Math.round(academicScore * 10) / 10,
    attendanceScore: Math.round(attendanceScore * 10) / 10,
    behaviorScore: Math.round(behaviorScore * 10) / 10,
    compositeScore: Math.round(compositeScore * 10) / 10,
    attendanceStatus: status,
    hasRecitation,
    memPages: memP,
    cumPages: cumP,
    revPages: revP,
    mistakes,
  };
}
