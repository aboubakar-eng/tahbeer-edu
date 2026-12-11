/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Weekly Targets & Smart Track Quotas Engine
 * Resolves circle recitation settings, memorization off-days, weekly page targets,
 * and smart achievement ratios.
 */

import { getBlockById } from '../../../data/quranBlocks';
import {
  DailyProgressRecord,
  CircleTrackingSettings,
  Student,
  TrackTier,
  TrackDefinition,
} from '../../../types';
import { linesToPages } from './mushafLines';

export interface StudentWeeklyTargetResult {
  isCustom: boolean;
  assignedTrack: TrackTier;
  trackName: string;
  workingDays: number;
  dailyMemorizationLines: number;
  dailyMemorizationPages: number;
  dailyCumulativePages: number;
  dailyReviewPages: number;
  weeklyMemorizationTargetPages: number;
  weeklyCumulativeTargetPages: number;
  weeklyReviewTargetPages: number;
  weeklyTotalTargetPages: number;
}

// Fast in-memory TTL cache for localStorage circle settings & tracks to prevent thousands of synchronous JSON.parse calls in loops
let _localStorageCacheTime = 0;
const _circleSettingsMemCache = new Map<string, { workingDaysPerWeek: number; enableWeeklyConsolidation: boolean; trackingMode: 'smart' | 'classic' }>();
const _circleTracksMemCache = new Map<string, TrackDefinition[] | undefined>();

function ensureFreshLocalStorageCache() {
  const now = Date.now();
  if (now - _localStorageCacheTime > 1000) {
    _circleSettingsMemCache.clear();
    _circleTracksMemCache.clear();
    _localStorageCacheTime = now;
  }
}

/**
 * Helper to resolve a circle's recitation days and weekly consolidation protocol
 * from passed settings or localStorage (`sms_circle_settings_${circleId}`).
 */
export function getCircleRecitationSettings(
  circleId?: string,
  passedSettings?: any
): {
  workingDaysPerWeek: number;
  enableWeeklyConsolidation: boolean;
  trackingMode: 'smart' | 'classic';
} {
  ensureFreshLocalStorageCache();
  const cacheKey = `${circleId || '__global__'}|${passedSettings?.workingDaysPerWeek ?? ''}|${passedSettings?.weeklyWorkingDays ?? ''}|${passedSettings?.enableWeeklyConsolidation ?? ''}|${passedSettings?.trackingMode ?? ''}`;
  const cached = _circleSettingsMemCache.get(cacheKey);
  if (cached) return cached;

  let workingDays =
    typeof passedSettings?.workingDaysPerWeek === 'number'
      ? passedSettings.workingDaysPerWeek
      : typeof passedSettings?.weeklyWorkingDays === 'number'
      ? passedSettings.weeklyWorkingDays
      : 5;
  let enableConsolidation =
    typeof passedSettings?.enableWeeklyConsolidation === 'boolean'
      ? passedSettings.enableWeeklyConsolidation
      : undefined;
  let trackingMode: 'smart' | 'classic' =
    passedSettings?.trackingMode === 'classic' ? 'classic' : 'smart';

  if (typeof localStorage !== 'undefined') {
    if (circleId) {
      try {
        const raw = localStorage.getItem(`sms_circle_settings_${circleId}`);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (typeof parsed.workingDaysPerWeek === 'number') {
            workingDays = parsed.workingDaysPerWeek;
          }
          if (typeof parsed.enableWeeklyConsolidation === 'boolean' && enableConsolidation === undefined) {
            enableConsolidation = parsed.enableWeeklyConsolidation;
          }
          if (parsed.trackingMode === 'classic' || parsed.trackingMode === 'smart') {
            trackingMode = parsed.trackingMode;
          }
        }
      } catch {}
    }
    if (workingDays === 5 && !passedSettings?.workingDaysPerWeek) {
      try {
        const globalRaw = localStorage.getItem('sms_circle_tracking_settings');
        if (globalRaw) {
          const gParsed = JSON.parse(globalRaw);
          if (!circleId && typeof gParsed.workingDaysPerWeek === 'number') {
            workingDays = gParsed.workingDaysPerWeek;
          }
        }
      } catch {}
    }
  }

  const res = {
    workingDaysPerWeek: workingDays || 5,
    enableWeeklyConsolidation: Boolean(enableConsolidation),
    trackingMode,
  };
  _circleSettingsMemCache.set(cacheKey, res);
  return res;
}

/**
 * Determines whether a given date (YYYY-MM-DD) or weekday index (0=Sun .. 4=Thu)
 * is an off-day for NEW MEMORIZATION ONLY (e.g., Thursday when workingDaysPerWeek=4
 * and enableWeeklyConsolidation is enabled for the circle).
 */
export function isMemorizationOffDay(
  dateOrDayIndex: string | number,
  circleId?: string,
  passedSettings?: any
): boolean {
  const { workingDaysPerWeek, enableWeeklyConsolidation } = getCircleRecitationSettings(
    circleId,
    passedSettings
  );

  if (!enableWeeklyConsolidation) {
    return false;
  }

  let dayOfWeek = -1;
  if (typeof dateOrDayIndex === 'number') {
    dayOfWeek = dateOrDayIndex;
  } else if (typeof dateOrDayIndex === 'string' && dateOrDayIndex.trim()) {
    const clean = dateOrDayIndex.split('T')[0];
    const parts = clean.split('-').map(Number);
    if (parts.length === 3 && !isNaN(parts[0]) && !isNaN(parts[1]) && !isNaN(parts[2])) {
      dayOfWeek = new Date(parts[0], parts[1] - 1, parts[2]).getDay();
    } else {
      const dt = new Date(dateOrDayIndex);
      if (!isNaN(dt.getTime())) dayOfWeek = dt.getDay();
    }
  }

  // Sunday = 0, Monday = 1, Tuesday = 2, Wednesday = 3, Thursday = 4
  // When enableWeeklyConsolidation is active, Thursday (4) is always a consolidation day (max 4 mem/cum days)
  const effectiveMemWorkingDays = Math.min(4, workingDaysPerWeek);
  return dayOfWeek >= effectiveMemWorkingDays && dayOfWeek <= 4;
}

/**
 * Weekly Target Resolver:
 * Calculates the exact weekly target for a student based on:
 * 1. Custom Override (if student has custom target configured)
 * 2. Assigned Track (advanced, general, or support from circleSettings)
 * 3. Default circle general track as fallback
 */
export function calculateStudentWeeklyTarget(
  student: Student,
  circleSettings?: CircleTrackingSettings & { enableWeeklyConsolidation?: boolean },
  customCircleTracks?: TrackDefinition[]
): StudentWeeklyTargetResult {
  const recConfig = getCircleRecitationSettings(student.circleId, circleSettings);
  const workingDays = recConfig.workingDaysPerWeek;
  const memWorkingDays = recConfig.enableWeeklyConsolidation ? Math.min(4, workingDays) : workingDays;
  const cumWorkingDays = recConfig.enableWeeklyConsolidation ? Math.min(4, workingDays) : workingDays;
  const revWorkingDays =
    recConfig.enableWeeklyConsolidation && workingDays < 5 ? 5 : workingDays;

  let resolvedCustomTracks = customCircleTracks;
  if (!resolvedCustomTracks && student.circleId && typeof localStorage !== 'undefined') {
    ensureFreshLocalStorageCache();
    if (_circleTracksMemCache.has(student.circleId)) {
      resolvedCustomTracks = _circleTracksMemCache.get(student.circleId);
    } else {
      try {
        const rawTracks = localStorage.getItem(`sms_circle_tracks_${student.circleId}`);
        if (rawTracks) {
          const parsedTracks = JSON.parse(rawTracks);
          if (Array.isArray(parsedTracks)) resolvedCustomTracks = parsedTracks;
        }
      } catch {}
      _circleTracksMemCache.set(student.circleId, resolvedCustomTracks);
    }
  }

  const tracks = circleSettings?.circleTracks;
  const smartPlan = student.smartPlan;
  const assignedTrack: TrackTier = smartPlan?.assignedTrack || (smartPlan?.customTarget?.isCustom ? 'custom' : 'general');

  // Case 1: Custom Override
  if (assignedTrack === 'custom' || assignedTrack === 'none' || (smartPlan?.customTarget?.isCustom)) {
    const custom = smartPlan?.customTarget;
    const dailyLines = custom?.targetLinesPerDay ?? smartPlan?.targetLinesPerDay ?? 15;
    const dailyMemPages = linesToPages(dailyLines);
    const memEnabled = smartPlan?.enableMemorization !== false;
    const cumEnabled = smartPlan?.enableCumulative !== false;
    const revEnabled = smartPlan?.enableReview !== false;

    const weeklyMemPages = memEnabled ? (custom?.weeklyMemorizationPages ?? Number((dailyMemPages * memWorkingDays).toFixed(2))) : 0;
    
    // Daily Cumulative
    const dailyCumPages = cumEnabled ? (smartPlan?.cumulativeDailyPages ?? 
      (smartPlan?.cumulativeGapDailyLines ? linesToPages(smartPlan.cumulativeGapDailyLines) : 
      (smartPlan?.cumulativeDailyLines ? linesToPages(smartPlan.cumulativeDailyLines) : dailyMemPages))) : 0;
    const weeklyCumPages = cumEnabled ? Number((dailyCumPages * cumWorkingDays).toFixed(2)) : 0;

    const assignedRevBlockPages = smartPlan?.currentReviewBlockId
      ? getBlockById(smartPlan.currentReviewBlockId)?.totalPages
      : undefined;
    const dailyRevPages = revEnabled
      ? (custom?.dailyReviewPages ?? (custom?.weeklyReviewPages ? custom.weeklyReviewPages / revWorkingDays : (assignedRevBlockPages || 10)))
      : 0;
    const weeklyRevPages = revEnabled ? (custom?.weeklyReviewPages ?? Number((dailyRevPages * revWorkingDays).toFixed(2))) : 0;

    return {
      isCustom: true,
      assignedTrack: 'custom',
      trackName: smartPlan?.assignedTrackName || 'مسار مخصص للطالب',
      workingDays,
      dailyMemorizationLines: memEnabled ? dailyLines : 0,
      dailyMemorizationPages: memEnabled ? dailyMemPages : 0,
      dailyCumulativePages: cumEnabled ? dailyCumPages : 0,
      dailyReviewPages: revEnabled ? dailyRevPages : 0,
      weeklyMemorizationTargetPages: weeklyMemPages,
      weeklyCumulativeTargetPages: weeklyCumPages,
      weeklyReviewTargetPages: weeklyRevPages,
      weeklyTotalTargetPages: Number((weeklyMemPages + weeklyCumPages + weeklyRevPages).toFixed(2)),
    };
  }

  // Case 2: Circle Track (check custom tracks list first, then standard keys)
  let foundTrack = resolvedCustomTracks?.find((t) => t.id === assignedTrack);
  if (!foundTrack && tracks) {
    foundTrack = tracks[assignedTrack];
  }

  const trackKey = (assignedTrack === 'advanced' || assignedTrack === 'support') ? assignedTrack : 'general';
  const trackConfig: TrackDefinition = foundTrack || tracks?.[trackKey] || {
    id: trackKey,
    name: trackKey === 'advanced' ? 'المسار المتقدم' : trackKey === 'support' ? 'مسار الدعم' : 'المسار العام (المتوسط)',
    description: '',
    linesPerDay: trackKey === 'advanced' ? 30 : trackKey === 'support' ? 8 : 15,
    cumulativeDailyLines: trackKey === 'advanced' ? 30 : trackKey === 'support' ? 8 : 15,
    reviewPagesPerDay: trackKey === 'advanced' ? 20 : trackKey === 'support' ? 5 : 10,
    reviewTrackType: trackKey === 'advanced' ? 'juz' : trackKey === 'support' ? 'hizb' : 'half_juz',
  };

  const hasRevAssignment = Boolean(
    smartPlan?.currentReviewBlockId ||
    (smartPlan?.masteredReviewBlocks && smartPlan.masteredReviewBlocks.length > 0) ||
    smartPlan?.customTarget?.dailyReviewPages ||
    smartPlan?.customTarget?.weeklyReviewPages
  );

  const memEnabled = smartPlan?.enableMemorization !== false;
  const cumEnabled = smartPlan?.enableCumulative !== false;
  const revEnabled = (smartPlan?.enableReview !== false) && hasRevAssignment;

  const dailyLines = memEnabled ? (smartPlan?.targetLinesPerDay || trackConfig.linesPerDay) : 0;
  const dailyMemPages = memEnabled ? linesToPages(dailyLines) : 0;

  const dailyCumPages = cumEnabled ? (smartPlan?.cumulativeDailyPages ||
    (smartPlan?.cumulativeGapDailyLines ? linesToPages(smartPlan.cumulativeGapDailyLines) :
    (smartPlan?.cumulativeDailyLines ? linesToPages(smartPlan.cumulativeDailyLines) :
    (trackConfig.cumulativeDailyPages || (trackConfig.cumulativeDailyLines ? linesToPages(trackConfig.cumulativeDailyLines) : dailyMemPages))))) : 0;

  const assignedRevBlockPages = smartPlan?.currentReviewBlockId
    ? getBlockById(smartPlan.currentReviewBlockId)?.totalPages
    : undefined;
  const dailyRevPages = revEnabled
    ? (smartPlan?.customTarget?.dailyReviewPages || assignedRevBlockPages || trackConfig.reviewPagesPerDay)
    : 0;

  const weeklyMemPages = Number((dailyMemPages * memWorkingDays).toFixed(2));
  const weeklyCumPages = Number((dailyCumPages * cumWorkingDays).toFixed(2));
  const weeklyRevPages = Number((dailyRevPages * revWorkingDays).toFixed(2));

  return {
    isCustom: false,
    assignedTrack: assignedTrack,
    trackName: smartPlan?.assignedTrackName || trackConfig.name,
    workingDays,
    dailyMemorizationLines: dailyLines,
    dailyMemorizationPages: dailyMemPages,
    dailyCumulativePages: dailyCumPages,
    dailyReviewPages: dailyRevPages,
    weeklyMemorizationTargetPages: weeklyMemPages,
    weeklyCumulativeTargetPages: weeklyCumPages,
    weeklyReviewTargetPages: weeklyRevPages,
    weeklyTotalTargetPages: Number((weeklyMemPages + weeklyCumPages + weeklyRevPages).toFixed(2)),
  };
}

/**
 * Computes weekly student target and achievement statistics.
 */
export function calculateStudentSmartStats(
  student: Student,
  weeklyRecords: DailyProgressRecord[],
  circleSettings?: CircleTrackingSettings
): {
  weeklyMemorizationTarget: number;
  weeklyReviewTarget: number;
  actualMemorizedPages: number;
  actualReviewedPages: number;
  memorizationRatio: number;
  reviewRatio: number;
  totalScore: number;
  status: 'ممتاز' | 'جيد جداً' | 'جيد' | 'يحتاج متابعة';
} {
  const resolvedTarget = calculateStudentWeeklyTarget(student, circleSettings);
  const weeklyMemorizationTarget = resolvedTarget.weeklyMemorizationTargetPages;
  const weeklyReviewTarget = resolvedTarget.weeklyReviewTargetPages;

  const memEnabled = student.smartPlan?.enableMemorization !== false;
  const cumEnabled = student.smartPlan?.enableCumulative !== false;
  const revEnabled = student.smartPlan?.enableReview !== false;

  const actualMemorizedPages = memEnabled ? Number(
    weeklyRecords.reduce((sum, r) => sum + (r.memorizationPages || 0), 0).toFixed(2)
  ) : 0;
  const actualReviewedPages = Number(
    weeklyRecords.reduce((sum, r) => {
      const rev = revEnabled ? (r.reviewPages || 0) : 0;
      const cum = cumEnabled ? (r.cumulativePages || 0) : 0;
      return sum + rev + cum;
    }, 0).toFixed(2)
  );

  const memorizationRatio = memEnabled
    ? (weeklyMemorizationTarget > 0 ? Math.min(100, Math.round((actualMemorizedPages / weeklyMemorizationTarget) * 100)) : 100)
    : 100;

  const reviewRatio = (revEnabled || cumEnabled)
    ? (weeklyReviewTarget > 0 ? Math.min(100, Math.round((actualReviewedPages / weeklyReviewTarget) * 100)) : 100)
    : 100;

  let totalScore = 100;
  if (memEnabled && (revEnabled || cumEnabled)) {
    totalScore = Math.round(memorizationRatio * 0.6 + reviewRatio * 0.4);
  } else if (memEnabled) {
    totalScore = memorizationRatio;
  } else if (revEnabled || cumEnabled) {
    totalScore = reviewRatio;
  }

  let status: 'ممتاز' | 'جيد جداً' | 'جيد' | 'يحتاج متابعة' = 'يحتاج متابعة';
  if (totalScore >= 90) status = 'ممتاز';
  else if (totalScore >= 75) status = 'جيد جداً';
  else if (totalScore >= 50) status = 'جيد';

  return {
    weeklyMemorizationTarget,
    weeklyReviewTarget,
    actualMemorizedPages,
    actualReviewedPages,
    memorizationRatio,
    reviewRatio,
    totalScore,
    status,
  };
}
