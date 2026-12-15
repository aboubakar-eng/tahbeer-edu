import React, { useState, useEffect, useMemo, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Sparkles,
  BookOpen,
  Layers,
  Award,
  Sliders,
  Compass,
  ArrowRightLeft,
  Info,
  CheckCircle2,
  Calendar,
  ChevronDown,
  RotateCw,
  HelpCircle,
  Save,
  Zap,
  Trash2,
  CheckSquare,
  Square,
  Search,
  Lock,
  Eye,
  EyeOff,
  Check,
  Power,
  PowerOff,
  Ban,
  AlertTriangle,
  RotateCcw,
} from 'lucide-react';
import {
  StudentSmartPlan,
  TrackDefinition,
  ReviewTrackType,
  CurriculumSegment,
  TrackTier
} from '../types';
import { QURAN_SURAHS, getSurahByNumber } from '../data/quranMetadata';
import {
  getQuranBlocksByTrack,
  resolveCumulativeReviewStatus,
} from '../data/quranBlocks';
import {
  linesToFriendlyPages,
  pagesToLines,
  parseArabicDecimalInput,
  calculateTargetSegment,
  calculateCumulativeSegment,
  clampDirectMemorizationStart,
} from "../core/engines/quran";
import { useCircleSettings } from '../context/CircleSettingsContext';

interface StudentSmartSetupProps {
  plan: StudentSmartPlan;
  onChange: (updatedPlan: StudentSmartPlan) => void;
  studentId?: string;
  circleId?: string;
  studentName?: string;
  onSave?: (planToSave?: StudentSmartPlan) => void;
  isSaving?: boolean;
  hideSaveButton?: boolean;
  onDirtyChange?: (isDirty: boolean) => void;
  onDiscard?: () => void;
  showDiscardButton?: boolean;
  initialDirty?: boolean;
  unsavedAlertTrigger?: number;
  unsavedAlertMessage?: string;
}

interface TrackToggleSwitchProps {
  enabled: boolean;
  onToggle: () => void;
  trackName: string;
  activeColor: 'emerald' | 'amber' | 'indigo';
}

const TrackToggleSwitch: React.FC<TrackToggleSwitchProps> = ({
  enabled,
  onToggle,
  trackName,
  activeColor,
}) => {
  const colorMap = {
    emerald: {
      bg: 'bg-emerald-600',
      activeText: 'text-emerald-700',
    },
    amber: {
      bg: 'bg-amber-600',
      activeText: 'text-amber-800',
    },
    indigo: {
      bg: 'bg-indigo-600',
      activeText: 'text-indigo-800',
    },
  }[activeColor];

  return (
    <button
      type="button"
      role="switch"
      aria-checked={enabled}
      onClick={(e) => {
        e.stopPropagation();
        onToggle();
      }}
      className={`relative inline-flex items-center gap-2 px-2.5 py-1.5 sm:px-3 sm:py-1.5 rounded-xl text-xs font-black transition-all cursor-pointer select-none border shadow-2xs active:scale-95 ${
        enabled
          ? 'bg-white border-slate-200/90 hover:border-slate-300 text-slate-800'
          : 'bg-rose-50/70 border-rose-200/90 text-rose-700 hover:bg-rose-100/70'
      }`}
      title={enabled ? `اضغط لتعطيل ${trackName}` : `اضغط لتفعيل ${trackName}`}
    >
      {/* Switch Track & Knob */}
      <div
        className={`w-9 h-5 rounded-full transition-colors relative flex items-center p-0.5 ${
          enabled ? colorMap.bg : 'bg-slate-300'
        }`}
      >
        <div
          className={`w-4 h-4 rounded-full bg-white shadow-xs flex items-center justify-center transition-transform duration-200 ease-out ${
            enabled ? 'translate-x-0' : '-translate-x-4'
          }`}
        >
          {enabled ? (
            <Check size={10} strokeWidth={3} className={colorMap.activeText} />
          ) : (
            <Ban size={10} strokeWidth={2.5} className="text-rose-500" />
          )}
        </div>
      </div>

      {/* Label Text */}
      <span className="text-[11px] sm:text-xs font-black flex items-center gap-1">
        {enabled ? (
          <span className="text-slate-800">مفعّل</span>
        ) : (
          <span className="text-rose-600">معطّل</span>
        )}
      </span>
    </button>
  );
};

export const StudentSmartSetup: React.FC<StudentSmartSetupProps> = ({
  plan,
  onChange,
  studentId,
  circleId,
  studentName,
  onSave,
  isSaving = false,
  hideSaveButton = false,
  onDirtyChange,
  onDiscard,
  showDiscardButton = false,
  initialDirty = false,
  unsavedAlertTrigger = 0,
  unsavedAlertMessage = 'احفظ التغييرات أولاً قبل المغادرة',
}) => {
  const { getCircleTracks, settings: circleSettings } = useCircleSettings();

  // Load tracks available in the student's circle
  const circleTracks = useMemo(() => {
    return getCircleTracks(circleId);
  }, [circleId, getCircleTracks]);

  // Active track selection: if assigned track does not exist in current circle tracks, treat as 'none' (custom plan)
  const isAssignedTrackInCircle = useMemo(() => {
    if (!plan.assignedTrack || plan.assignedTrack === 'none' || plan.assignedTrack === 'custom') return true;
    return circleTracks.some((t) => t.id === plan.assignedTrack);
  }, [plan.assignedTrack, circleTracks]);

  const assignedTrackId = isAssignedTrackInCircle ? (plan.assignedTrack || 'none') : 'none';
  const isNoTrackSelected = !assignedTrackId || assignedTrackId === 'none' || assignedTrackId === 'custom';

  // Gap Daily Quota Unit toggle state: 'pages' | 'lines'
  const [gapUnit, setGapUnit] = useState<'pages' | 'lines'>(() => {
    if (plan.cumulativeGapDailyUnit) return plan.cumulativeGapDailyUnit;
    const lines = plan.cumulativeGapDailyLines || 15;
    return lines % 15 === 0 || lines === 8 ? 'pages' : 'lines';
  });

  // Gap Daily Pages state
  const [gapPagesInput, setGapPagesInput] = useState<number>(() => {
    if (plan.cumulativeGapDailyPagesDisplay !== undefined && plan.cumulativeGapDailyPagesDisplay > 0) {
      return plan.cumulativeGapDailyPagesDisplay;
    }
    return linesToFriendlyPages(plan.cumulativeGapDailyLines || 15);
  });

  // Unit toggle state: 'pages' | 'lines'
  const [unit, setUnit] = useState<'pages' | 'lines'>(() => {
    if (plan.targetUnit) return plan.targetUnit;
    const lines = plan.targetLinesPerDay || 15;
    return lines % 15 === 0 || lines === 8 ? 'pages' : 'lines';
  });

  // Accordion open/collapse state for the 4 core sections (collapsed by default; opening one closes others)
  const [openSections, setOpenSections] = useState<{
    track: boolean;
    memorization: boolean;
    cumulative: boolean;
    review: boolean;
  }>({
    track: false,
    memorization: false,
    cumulative: false,
    review: false,
  });

  const [showAdvancedReviewBlocks, setShowAdvancedReviewBlocks] = useState<boolean>(false);

  const toggleSection = (key: 'track' | 'memorization' | 'cumulative' | 'review') => {
    setOpenSections((prev) => {
      const willOpen = !prev[key];
      if (key !== 'review' || !willOpen) {
        setShowAdvancedReviewBlocks(false);
      }
      if (typeof window !== 'undefined') {
        window.dispatchEvent(
          new CustomEvent('sms-tour-curriculum-section-toggled', {
            detail: { section: key, open: willOpen },
          })
        );
      }
      return {
        track: false,
        memorization: false,
        cumulative: false,
        review: false,
        [key]: willOpen,
      };
    });
  };

  // Allow the interactive Curriculum Tour to open or collapse a specific accordion section cleanly
  useEffect(() => {
    const handleTourSectionControl = (evt: Event) => {
      const detail = (evt as CustomEvent<{ section: 'track' | 'memorization' | 'cumulative' | 'review' | null }>).detail;
      const target = detail?.section ?? null;
      if (target !== 'review') {
        setShowAdvancedReviewBlocks(false);
      }
      setOpenSections({
        track: target === 'track',
        memorization: target === 'memorization',
        cumulative: target === 'cumulative',
        review: target === 'review',
      });
    };
    window.addEventListener('sms-tour-curriculum-section', handleTourSectionControl);
    return () => window.removeEventListener('sms-tour-curriculum-section', handleTourSectionControl);
  }, []);

  const expandAll = () => {
    setOpenSections({ track: true, memorization: true, cumulative: true, review: true });
  };

  const collapseAll = () => {
    setShowAdvancedReviewBlocks(false);
    setOpenSections({ track: false, memorization: false, cumulative: false, review: false });
  };

  // State for temporary save animation and toast notification
  const [isSavedRecently, setIsSavedRecently] = useState(false);
  // Track if user has made any unsaved modifications
  const [hasUserModified, setHasUserModified] = useState<boolean>(initialDirty);
  // Red shake alert state triggered when user attempts to leave/switch with unsaved edits
  const [isAlertShaking, setIsAlertShaking] = useState(false);
  // Track last plan emitted by this component to distinguish external updates (student switch, discard, Smart Tracking sync)
  const lastEmittedPlanRef = useRef<StudentSmartPlan | null>(null);
  const lastStudentIdRef = useRef<string | undefined>(studentId);

  const prefersReducedMotion =
    typeof window !== 'undefined' &&
    Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);

  useEffect(() => {
    onDirtyChange?.(hasUserModified);
    if (!hasUserModified) {
      setIsAlertShaking(false);
    }
  }, [hasUserModified, onDirtyChange]);

  useEffect(() => {
    if (!unsavedAlertTrigger) return;
    setIsAlertShaking(true);
    const timer = window.setTimeout(() => setIsAlertShaking(false), 850);
    return () => window.clearTimeout(timer);
  }, [unsavedAlertTrigger]);

  // Observer to track if the main bottom save bar is in view
  const mainSaveRef = useRef<HTMLDivElement>(null);
  const [isMainSaveInView, setIsMainSaveInView] = useState(true);

  useEffect(() => {
    if (!mainSaveRef.current) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        setIsMainSaveInView(entry.isIntersecting);
      },
      { threshold: 0.1 }
    );

    observer.observe(mainSaveRef.current);
    return () => observer.disconnect();
  }, [hideSaveButton, onSave]);

  // Pages state for the UI
  const [pagesInput, setPagesInput] = useState<number>(() => {
    if (plan.targetPagesDisplay !== undefined && plan.targetPagesDisplay > 0) {
      return plan.targetPagesDisplay;
    }
    return linesToFriendlyPages(plan.targetLinesPerDay || 15);
  });

  // Draft string states so users can delete digits freely without snapping while typing
  const [currentAyahDraft, setCurrentAyahDraft] = useState<string>(() =>
    String(plan.currentAyah || 1)
  );
  const [pagesDraft, setPagesDraft] = useState<string>(() =>
    String(
      plan.targetPagesDisplay !== undefined && plan.targetPagesDisplay > 0
        ? plan.targetPagesDisplay
        : linesToFriendlyPages(plan.targetLinesPerDay || 15)
    )
  );
  const [linesDraft, setLinesDraft] = useState<string>(() =>
    String(plan.targetLinesPerDay || 15)
  );
  const defaultCumAnchorSurah =
    plan.cumulativeAnchorSurah ||
    plan.cumulativeCurrentEndSurah ||
    plan.cumulativeStartSurah ||
    ((plan.cumulativeDirection || plan.memorizationDirection) === 'forward' ? 1 : 114);
  const [cumAnchorSurah, setCumAnchorSurah] = useState<number>(() => defaultCumAnchorSurah);
  const [cumAnchorAyahDraft, setCumAnchorAyahDraft] = useState<string>(() =>
    String(
      plan.cumulativeAnchorAyah ||
        (plan.cumulativeCurrentEndSurah
          ? plan.cumulativeCurrentEndAyah || 1
          : plan.cumulativeStartAyah || 1)
    )
  );
  const hasModifiedCumulativeRef = useRef<boolean>(false);
  const [gapPagesDraft, setGapPagesDraft] = useState<string>(() =>
    String(
      plan.cumulativeGapDailyPagesDisplay !== undefined && plan.cumulativeGapDailyPagesDisplay > 0
        ? plan.cumulativeGapDailyPagesDisplay
        : linesToFriendlyPages(plan.cumulativeGapDailyLines || 15)
    )
  );
  const [gapLinesDraft, setGapLinesDraft] = useState<string>(() =>
    String(plan.cumulativeGapDailyLines || 15)
  );

  // Sync local draft states whenever studentId changes or plan is updated externally (e.g. Smart Tracking advance or Discard)
  useEffect(() => {
    const studentChanged = lastStudentIdRef.current !== studentId;
    if (!studentChanged && plan === lastEmittedPlanRef.current) {
      return;
    }
    lastStudentIdRef.current = studentId;

    const memLines = Math.max(1, plan.targetLinesPerDay || 15);
    const memPages =
      plan.targetPagesDisplay !== undefined && plan.targetPagesDisplay > 0
        ? plan.targetPagesDisplay
        : linesToFriendlyPages(memLines);
    const nextUnit: 'pages' | 'lines' =
      plan.targetUnit || (memLines % 15 === 0 || memLines === 8 ? 'pages' : 'lines');

    const gLines = Math.max(1, plan.cumulativeGapDailyLines || 15);
    const gPages =
      plan.cumulativeGapDailyPagesDisplay !== undefined && plan.cumulativeGapDailyPagesDisplay > 0
        ? plan.cumulativeGapDailyPagesDisplay
        : linesToFriendlyPages(gLines);
    const nextGapUnit: 'pages' | 'lines' =
      plan.cumulativeGapDailyUnit || (gLines % 15 === 0 || gLines === 8 ? 'pages' : 'lines');

    const nextCumDir = plan.cumulativeDirection || plan.memorizationDirection || 'backward';
    const nextCumAnchorSurah =
      plan.cumulativeAnchorSurah ||
      plan.cumulativeCurrentEndSurah ||
      plan.cumulativeStartSurah ||
      (nextCumDir === 'forward' ? 1 : 114);
    const nextCumAnchorAyah =
      plan.cumulativeAnchorAyah ||
      (plan.cumulativeCurrentEndSurah
        ? plan.cumulativeCurrentEndAyah || 1
        : plan.cumulativeStartAyah || 1);

    setCurrentAyahDraft(String(plan.currentAyah || 1));
    setUnit(nextUnit);
    setPagesInput(memPages);
    setPagesDraft(String(memPages));
    setLinesDraft(String(memLines));
    setGapUnit(nextGapUnit);
    setGapPagesInput(gPages);
    setGapPagesDraft(String(gPages));
    setGapLinesDraft(String(gLines));
    setCumAnchorSurah(nextCumAnchorSurah);
    setCumAnchorAyahDraft(String(nextCumAnchorAyah));
    hasModifiedCumulativeRef.current = false;

    if (studentChanged) {
      setHasUserModified(Boolean(initialDirty));
      setIsSavedRecently(false);
    }
  }, [plan, studentId, initialDirty]);

  // Selected current surah meta (direct starting point in tracking)
  const currentSurahMeta = useMemo(() => {
    return getSurahByNumber(plan.currentSurah || 78) || QURAN_SURAHS[77];
  }, [plan.currentSurah]);

  // Live preview of today's memorization target segment calculated directly from the unified engine
  const memorizationPreview = useMemo(() => {
    return calculateTargetSegment(
      plan.currentSurah || 78,
      plan.currentAyah || 1,
      Math.max(1, plan.targetLinesPerDay || 15),
      plan.memorizationDirection || 'forward'
    );
  }, [plan.currentSurah, plan.currentAyah, plan.targetLinesPerDay, plan.memorizationDirection]);

  // Cumulative anchor surah meta (selected by teacher to determine Hizb start + daily end)
  const cumAnchorSurahMeta = useMemo(() => {
    return getSurahByNumber(cumAnchorSurah || 78) || QURAN_SURAHS[77];
  }, [cumAnchorSurah]);

  // Live preview of today's cumulative segment calculated directly from the unified new engine
  const cumulativePreview = useMemo(() => {
    return calculateCumulativeSegment(plan, memorizationPreview);
  }, [plan, memorizationPreview]);

  // Delegates directly to the unified engine (single source of truth for Hizb start + daily end)
  const buildCumulativePatchFromHizb = (
    anchorSurah: number,
    anchorAyah: number,
    dailyLines: number,
    cumDir: 'forward' | 'backward'
  ): Partial<StudentSmartPlan> => {
    const clamped = clampDirectMemorizationStart(anchorSurah, anchorAyah);
    const computed = calculateCumulativeSegment(
      {
        ...plan,
        cumulativeMode: 'accumulative',
        cumulativeHasTargetEnd: false,
        cumulativeDirection: cumDir,
        cumulativeStartSurah: clamped.currentSurah,
        cumulativeStartAyah: clamped.currentAyah,
        cumulativeAnchorSurah: clamped.currentSurah,
        cumulativeAnchorAyah: clamped.currentAyah,
        cumulativeCurrentEndSurah: undefined,
        cumulativeCurrentEndAyah: undefined,
        cumulativeGapDailyLines: Math.max(1, dailyLines),
        cumulativeFinished: false,
      },
      memorizationPreview
    );

    return {
      cumulativeMode: 'accumulative',
      cumulativeHasTargetEnd: false,
      cumulativeDirection: cumDir,
      cumulativeStartSurah: computed.fromSurah,
      cumulativeStartAyah: computed.fromAyah,
      cumulativeAnchorSurah: clamped.currentSurah,
      cumulativeAnchorAyah: clamped.currentAyah,
      cumulativeCurrentEndSurah: computed.toSurah,
      cumulativeCurrentEndAyah: computed.toAyah,
      customCumulativeSegment: undefined,
      cumulativeFinished: false,
    };
  };

  // Reactive resolution of cumulative and review status based on current plan
  const cumulativeReviewStatus = useMemo(() => {
    return resolveCumulativeReviewStatus(plan);
  }, [
    plan.cumulativeStartSurah,
    plan.cumulativeStartAyah,
    plan.cumulativeCurrentEndSurah,
    plan.cumulativeCurrentEndAyah,
    plan.cumulativeDirection,
    plan.memorizationDirection,
    plan.reviewTrack,
    plan.reviewDirection,
    plan.cumulativeFinished,
  ]);

  // Available Quran blocks for the selected review track and canonical direction
  const reviewBlocks = useMemo(() => {
    return getQuranBlocksByTrack(plan.reviewTrack || 'half_juz', cumulativeReviewStatus.direction);
  }, [plan.reviewTrack, cumulativeReviewStatus.direction]);

  // Single canonical list of active/mastered review blocks valid for the current review track
  const effectiveMasteredReviewBlocks = useMemo(() => {
    const validIds = new Set(reviewBlocks.map((b) => b.id));
    const rawIds =
      plan.masteredReviewBlocks !== undefined && plan.masteredReviewBlocks !== null
        ? plan.masteredReviewBlocks
        : cumulativeReviewStatus.masteredReviewBlocks;
    const rawSet = new Set(rawIds.filter((id) => validIds.has(id)));
    return reviewBlocks.filter((b) => rawSet.has(b.id));
  }, [plan.masteredReviewBlocks, cumulativeReviewStatus.masteredReviewBlocks, reviewBlocks]);

  const effectiveMasteredIds = useMemo(
    () => effectiveMasteredReviewBlocks.map((b) => b.id),
    [effectiveMasteredReviewBlocks]
  );

  // Unified reactive updater: auto-syncs review blocks when cumulative or review settings change,
  // while preserving explicit manual overrides from Advanced Options
  const updatePlanAndSync = (partial: Partial<StudentSmartPlan>) => {
    if (Object.keys(partial).length > 0) {
      setHasUserModified(true);
    }
    const merged: StudentSmartPlan = { ...plan, ...partial };

    // Explicit direction propagation:
    // If memorization or cumulative or review direction was updated or set, sync them
    const explicitDir = partial.reviewDirection || partial.memorizationDirection || partial.cumulativeDirection;
    if (explicitDir) {
      merged.memorizationDirection = partial.memorizationDirection || merged.memorizationDirection || explicitDir;
      merged.cumulativeDirection = partial.cumulativeDirection || merged.cumulativeDirection || explicitDir;
      merged.reviewDirection = partial.reviewDirection || explicitDir;
    } else {
      const activeDir = merged.memorizationDirection || merged.cumulativeDirection || merged.reviewDirection || 'forward';
      merged.reviewDirection = activeDir;
    }

    const status = resolveCumulativeReviewStatus(merged);
    const trackBlockIds = new Set(
      getQuranBlocksByTrack(merged.reviewTrack || 'half_juz', status.direction).map((b) => b.id)
    );

    const shouldAutoSyncMastered =
      partial.masteredReviewBlocks === undefined &&
      (
        partial.cumulativeStartSurah !== undefined ||
        partial.cumulativeStartAyah !== undefined ||
        partial.cumulativeCurrentEndSurah !== undefined ||
        partial.cumulativeCurrentEndAyah !== undefined ||
        partial.cumulativeDirection !== undefined ||
        partial.cumulativeFinished !== undefined ||
        partial.reviewTrack !== undefined ||
        partial.reviewDirection !== undefined
      );

    const hasExistingMastered = merged.masteredReviewBlocks !== undefined && merged.masteredReviewBlocks !== null;
    const rawFinalMastered =
      partial.masteredReviewBlocks !== undefined
        ? partial.masteredReviewBlocks
        : shouldAutoSyncMastered || !hasExistingMastered
          ? status.masteredReviewBlocks
          : merged.masteredReviewBlocks!;

    const finalMastered = rawFinalMastered.filter((id) => trackBlockIds.has(id));

    const validExistingCurrent =
      merged.currentReviewBlockId && finalMastered.includes(merged.currentReviewBlockId)
        ? merged.currentReviewBlockId
        : finalMastered[0] || undefined;

    const finalCurrentReviewBlockId =
      partial.currentReviewBlockId !== undefined
        ? (partial.currentReviewBlockId && finalMastered.includes(partial.currentReviewBlockId)
            ? partial.currentReviewBlockId
            : undefined)
        : validExistingCurrent;

    const finalPlan: StudentSmartPlan = {
      ...merged,
      cumulativeHasTargetEnd: false,
      reviewDirection: status.direction,
      currentCumulativeBlockId: status.currentCumulativeBlockId,
      currentCumulativeBlockName: status.currentCumulativeBlockName,
      masteredReviewBlocks: finalMastered,
      currentReviewBlockId: finalCurrentReviewBlockId,
    };
    lastEmittedPlanRef.current = finalPlan;
    onChange(finalPlan);
  };

  // Review block manager UI states
  const [searchReviewQuery, setSearchReviewQuery] = useState<string>('');
  const [showAllBlocksGrid, setShowAllBlocksGrid] = useState<boolean>(true);

  // 1. Auto-activate up to a specific block (including all prior blocks in track direction)
  const handleActivateUpToBlock = (targetBlockId: string) => {
    const targetIdx = reviewBlocks.findIndex((b) => b.id === targetBlockId);
    if (targetIdx !== -1) {
      const priorBlockIds = reviewBlocks.slice(0, targetIdx + 1).map((b) => b.id);
      const newMastered = Array.from(new Set([...effectiveMasteredIds, ...priorBlockIds]));
      updatePlanAndSync({
        masteredReviewBlocks: newMastered,
        currentReviewBlockId: targetBlockId,
      });
    }
  };

  // 2. Toggle a single block on or off freely
  const handleToggleBlock = (blockId: string) => {
    const currentMastered = effectiveMasteredIds;
    const isSelected = currentMastered.includes(blockId);
    let newMastered: string[];
    let nextCurrentBlockId = plan.currentReviewBlockId;

    if (isSelected) {
      newMastered = currentMastered.filter((id) => id !== blockId);
      if (nextCurrentBlockId === blockId) {
        nextCurrentBlockId = newMastered[0] || undefined;
      }
    } else {
      newMastered = [...currentMastered, blockId];
      if (!nextCurrentBlockId || !newMastered.includes(nextCurrentBlockId)) {
        nextCurrentBlockId = blockId;
      }
    }

    updatePlanAndSync({
      masteredReviewBlocks: newMastered,
      currentReviewBlockId: nextCurrentBlockId,
    });
  };

  // 3. Activate all blocks (full Quran)
  const handleActivateAllBlocks = () => {
    const allIds = reviewBlocks.map((b) => b.id);
    updatePlanAndSync({
      masteredReviewBlocks: allIds,
      currentReviewBlockId:
        plan.currentReviewBlockId && allIds.includes(plan.currentReviewBlockId)
          ? plan.currentReviewBlockId
          : allIds[0],
    });
  };

  // 4. Clear all blocks
  const handleClearAllBlocks = () => {
    updatePlanAndSync({
      masteredReviewBlocks: [],
      currentReviewBlockId: undefined,
    });
  };

  // 5. Smart auto-detect covered blocks from cumulative progress and overall memorization
  const handleAutoSyncCumulativeBlocks = () => {
    const status = resolveCumulativeReviewStatus(plan);
    updatePlanAndSync({
      masteredReviewBlocks: status.masteredReviewBlocks,
      currentReviewBlockId: status.masteredReviewBlocks[0] || undefined,
    });
  };

  // Filtered review blocks for display
  const filteredReviewBlocks = useMemo(() => {
    if (!searchReviewQuery.trim()) return reviewBlocks;
    const q = searchReviewQuery.trim().toLowerCase();
    return reviewBlocks.filter(
      (b) =>
        b.name.toLowerCase().includes(q) ||
        (b.juzNumber && `جزء ${b.juzNumber}`.includes(q)) ||
        (b.hizbNumber && `حزب ${b.hizbNumber}`.includes(q))
    );
  }, [reviewBlocks, searchReviewQuery]);

  // Handle Gap Pages Input Change (supports fractional pages > 0 and Arabic numerals/commas without snapping to 1)
  const handleGapPagesInputChange = (rawText: string) => {
    setGapPagesDraft(rawText);
    setHasUserModified(true);
    hasModifiedCumulativeRef.current = true;
    if (rawText.trim() === '') return;
    const parsed = parseArabicDecimalInput(rawText);
    if (!Number.isFinite(parsed) || parsed <= 0) return;
    const safePages = Number(parsed.toFixed(2));
    setGapPagesInput(safePages);
    const computedLines = pagesToLines(safePages);
    setGapLinesDraft(String(computedLines));
    const cumDir = plan.cumulativeDirection || plan.memorizationDirection || 'backward';
    const rawAnchorAyah = parseInt(cumAnchorAyahDraft, 10);
    const anchorAyah = Number.isFinite(rawAnchorAyah) && rawAnchorAyah >= 1 ? rawAnchorAyah : 1;
    updatePlanAndSync({
      ...buildCumulativePatchFromHizb(cumAnchorSurah, anchorAyah, computedLines, cumDir),
      cumulativeGapDailyLines: computedLines,
      cumulativeGapDailyUnit: 'pages',
      cumulativeGapDailyPagesDisplay: safePages,
    });
  };

  // Handle Gap Lines Input Change (allows empty/free typing without snapping to 1)
  const handleGapLinesInputChange = (rawText: string) => {
    setGapLinesDraft(rawText);
    setHasUserModified(true);
    hasModifiedCumulativeRef.current = true;
    if (rawText.trim() === '') return;
    const parsed = parseInt(rawText, 10);
    if (!Number.isFinite(parsed) || parsed < 1) return;
    const equivPages = linesToFriendlyPages(parsed);
    setGapPagesInput(equivPages);
    setGapPagesDraft(String(equivPages));
    const cumDir = plan.cumulativeDirection || plan.memorizationDirection || 'backward';
    const rawAnchorAyah = parseInt(cumAnchorAyahDraft, 10);
    const anchorAyah = Number.isFinite(rawAnchorAyah) && rawAnchorAyah >= 1 ? rawAnchorAyah : 1;
    updatePlanAndSync({
      ...buildCumulativePatchFromHizb(cumAnchorSurah, anchorAyah, parsed, cumDir),
      cumulativeGapDailyLines: parsed,
      cumulativeGapDailyUnit: 'lines',
      cumulativeGapDailyPagesDisplay: equivPages,
    });
  };

  // Handle Track Selection
  const handleSelectTrack = (trackId: string) => {
    if (trackId === 'none' || trackId === 'custom') {
      updatePlanAndSync({
        assignedTrack: 'custom',
        assignedTrackName: 'مسار مخصص',
        customTarget: {
          isCustom: true,
          targetLinesPerDay: plan.targetLinesPerDay || 15,
        },
      });
      return;
    }

    const found = circleTracks.find((t) => t.id === trackId);
    if (found) {
      const pVal = linesToFriendlyPages(found.linesPerDay);
      const dir = found.defaultDirection || 'forward';
      const cumLines = found.cumulativeDailyLines || found.linesPerDay;
      const cumPages =
        found.cumulativeDailyPages !== undefined
          ? found.cumulativeDailyPages
          : linesToFriendlyPages(cumLines);
      const cumUnit = found.cumulativeUnit || 'pages';

      setPagesInput(pVal);
      setPagesDraft(String(pVal));
      setLinesDraft(String(found.linesPerDay));
      setGapPagesInput(cumPages);
      setGapPagesDraft(String(cumPages));
      setGapLinesDraft(String(cumLines));
      setGapUnit(cumUnit);
      hasModifiedCumulativeRef.current = true;

      const rawAnchorAyah = parseInt(cumAnchorAyahDraft, 10);
      const anchorAyah = Number.isFinite(rawAnchorAyah) && rawAnchorAyah >= 1 ? rawAnchorAyah : 1;

      updatePlanAndSync({
        assignedTrack: found.id,
        assignedTrackName: found.name,
        targetLinesPerDay: found.linesPerDay,
        targetUnit: unit,
        targetPagesDisplay: pVal,
        reviewTrack: found.reviewTrackType,
        cumulativeCapPages: found.cumulativeCapPages || 10,
        cumulativeGapDailyLines: cumLines,
        cumulativeGapDailyPagesDisplay: cumPages,
        cumulativeGapDailyUnit: cumUnit,
        memorizationDirection: dir,
        reviewDirection: dir,
        ...buildCumulativePatchFromHizb(cumAnchorSurah, anchorAyah, cumLines, dir),
        customMemorizationSegment: undefined,
        customTarget: {
          isCustom: false,
          targetLinesPerDay: found.linesPerDay,
        },
      });
    } else {
      updatePlanAndSync({
        assignedTrack: trackId as any,
        customTarget: {
          isCustom: true,
          targetLinesPerDay: plan.targetLinesPerDay || 15,
        },
      });
    }
  };

  // Handle Pages Input Change (supports fractional pages > 0 and Arabic numerals/commas without snapping to 1)
  const handlePagesInputChange = (rawText: string) => {
    setPagesDraft(rawText);
    setHasUserModified(true);
    if (rawText.trim() === '') return;
    const parsed = parseArabicDecimalInput(rawText);
    if (!Number.isFinite(parsed) || parsed <= 0) return;
    const safePages = Number(parsed.toFixed(2));
    setPagesInput(safePages);
    const computedLines = pagesToLines(safePages);
    setLinesDraft(String(computedLines));
    updatePlanAndSync({
      targetLinesPerDay: computedLines,
      targetUnit: 'pages',
      targetPagesDisplay: safePages,
      customMemorizationSegment: undefined,
      customTarget: {
        isCustom: true,
        targetLinesPerDay: computedLines,
      },
    });
  };

  // Handle Lines Input Change (allows empty/free typing without snapping to 1)
  const handleLinesInputChange = (rawText: string) => {
    setLinesDraft(rawText);
    setHasUserModified(true);
    if (rawText.trim() === '') return;
    const parsed = parseInt(rawText, 10);
    if (!Number.isFinite(parsed) || parsed < 1) return;
    const equivPages = linesToFriendlyPages(parsed);
    setPagesInput(equivPages);
    setPagesDraft(String(equivPages));
    updatePlanAndSync({
      targetLinesPerDay: parsed,
      targetUnit: 'lines',
      targetPagesDisplay: equivPages,
      customMemorizationSegment: undefined,
      customTarget: {
        isCustom: true,
        targetLinesPerDay: parsed,
      },
    });
  };

  // Normalize all numeric draft fields on Save
  const handleCommitSave = () => {
    const rawStartAyah = parseInt(currentAyahDraft, 10);
    const clampedStart = clampDirectMemorizationStart(
      plan.currentSurah || 78,
      Number.isFinite(rawStartAyah) && rawStartAyah >= 1 ? rawStartAyah : (plan.currentAyah || 1)
    );
    setCurrentAyahDraft(String(clampedStart.currentAyah));

    let safeMemLines = Math.max(1, plan.targetLinesPerDay || 15);
    let safeMemPages = pagesInput > 0 ? pagesInput : linesToFriendlyPages(safeMemLines);
    if (unit === 'pages') {
      const rawP = parseArabicDecimalInput(pagesDraft);
      safeMemPages = Number.isFinite(rawP) && rawP > 0 ? Number(rawP.toFixed(2)) : safeMemPages;
      safeMemLines = pagesToLines(safeMemPages);
      setPagesInput(safeMemPages);
      setPagesDraft(String(safeMemPages));
      setLinesDraft(String(safeMemLines));
    } else {
      const rawL = parseInt(linesDraft, 10);
      safeMemLines = Number.isFinite(rawL) && rawL >= 1 ? rawL : safeMemLines;
      safeMemPages =
        pagesToLines(pagesInput) === safeMemLines ? pagesInput : linesToFriendlyPages(safeMemLines);
      setPagesInput(safeMemPages);
      setLinesDraft(String(safeMemLines));
      setPagesDraft(String(safeMemPages));
    }

    let safeGapLines = Math.max(1, plan.cumulativeGapDailyLines || 15);
    let safeGapPages = gapPagesInput > 0 ? gapPagesInput : linesToFriendlyPages(safeGapLines);
    if (gapUnit === 'pages') {
      const rawGapP = parseArabicDecimalInput(gapPagesDraft);
      safeGapPages = Number.isFinite(rawGapP) && rawGapP > 0 ? Number(rawGapP.toFixed(2)) : safeGapPages;
      safeGapLines = pagesToLines(safeGapPages);
      setGapPagesInput(safeGapPages);
      setGapPagesDraft(String(safeGapPages));
      setGapLinesDraft(String(safeGapLines));
    } else {
      const rawGapL = parseInt(gapLinesDraft, 10);
      safeGapLines = Number.isFinite(rawGapL) && rawGapL >= 1 ? rawGapL : safeGapLines;
      safeGapPages =
        pagesToLines(gapPagesInput) === safeGapLines ? gapPagesInput : linesToFriendlyPages(safeGapLines);
      setGapPagesInput(safeGapPages);
      setGapLinesDraft(String(safeGapLines));
      setGapPagesDraft(String(safeGapPages));
    }

    const cumDir = plan.cumulativeDirection || plan.memorizationDirection || 'backward';
    const rawCumAnchorAyah = parseInt(cumAnchorAyahDraft, 10);
    const clampedCumAnchor = clampDirectMemorizationStart(
      cumAnchorSurah,
      Number.isFinite(rawCumAnchorAyah) && rawCumAnchorAyah >= 1 ? rawCumAnchorAyah : 1
    );
    setCumAnchorAyahDraft(String(clampedCumAnchor.currentAyah));

    const needsLegacyCumulativeNormalization =
      !hasModifiedCumulativeRef.current &&
      (!plan.cumulativeCurrentEndSurah ||
        !plan.cumulativeCurrentEndAyah ||
        !plan.cumulativeAnchorSurah ||
        !plan.cumulativeAnchorAyah ||
        plan.cumulativeStartSurah !== cumulativePreview.fromSurah ||
        plan.cumulativeStartAyah !== cumulativePreview.fromAyah);

    const cumulativePatch: Partial<StudentSmartPlan> = hasModifiedCumulativeRef.current
      ? buildCumulativePatchFromHizb(
          clampedCumAnchor.currentSurah,
          clampedCumAnchor.currentAyah,
          safeGapLines,
          cumDir
        )
      : needsLegacyCumulativeNormalization
        ? {
            cumulativeMode: 'accumulative',
            cumulativeHasTargetEnd: false,
            cumulativeDirection: cumDir,
            cumulativeStartSurah: cumulativePreview.fromSurah,
            cumulativeStartAyah: cumulativePreview.fromAyah,
            cumulativeAnchorSurah: clampedCumAnchor.currentSurah,
            cumulativeAnchorAyah: clampedCumAnchor.currentAyah,
            cumulativeCurrentEndSurah: cumulativePreview.toSurah,
            cumulativeCurrentEndAyah: cumulativePreview.toAyah,
          }
        : {};

    const normalizedDraft: StudentSmartPlan = {
      ...plan,
      ...cumulativePatch,
      isConfigured: true,
      currentSurah: clampedStart.currentSurah,
      currentAyah: clampedStart.currentAyah,
      targetLinesPerDay: safeMemLines,
      targetUnit: unit,
      targetPagesDisplay: safeMemPages,
      customMemorizationSegment: undefined,
      cumulativeHasTargetEnd: false,
      cumulativeFinished: false,
      cumulativeGapDailyLines: safeGapLines,
      cumulativeGapDailyUnit: gapUnit,
      cumulativeGapDailyPagesDisplay: safeGapPages,
      customCumulativeSegment: undefined,
      updatedAt: new Date().toISOString(),
      customTarget: plan.customTarget?.isCustom
        ? {
            isCustom: true,
            targetLinesPerDay: safeMemLines,
          }
        : plan.customTarget,
    };

    const status = resolveCumulativeReviewStatus(normalizedDraft);
    const validTrackIds = new Set(
      getQuranBlocksByTrack(normalizedDraft.reviewTrack || 'half_juz', status.direction).map((b) => b.id)
    );
    const hasExistingMastered =
      normalizedDraft.masteredReviewBlocks !== undefined &&
      normalizedDraft.masteredReviewBlocks !== null;
    const rawFinalMastered =
      hasModifiedCumulativeRef.current || !hasExistingMastered
        ? status.masteredReviewBlocks
        : normalizedDraft.masteredReviewBlocks!;
    const finalMastered = rawFinalMastered.filter((id) => validTrackIds.has(id));
    const finalCurrentReviewBlockId =
      normalizedDraft.currentReviewBlockId && finalMastered.includes(normalizedDraft.currentReviewBlockId)
        ? normalizedDraft.currentReviewBlockId
        : finalMastered[0] || undefined;

    const normalizedPlan: StudentSmartPlan = {
      ...normalizedDraft,
      reviewDirection: status.direction,
      currentCumulativeBlockId: status.currentCumulativeBlockId,
      currentCumulativeBlockName: status.currentCumulativeBlockName,
      masteredReviewBlocks: finalMastered,
      currentReviewBlockId: finalCurrentReviewBlockId,
    };

    hasModifiedCumulativeRef.current = false;
    lastEmittedPlanRef.current = normalizedPlan;
    onChange(normalizedPlan);
    onSave?.(normalizedPlan);
    setHasUserModified(false);
    setIsSavedRecently(true);
    setTimeout(() => setIsSavedRecently(false), 3000);
  };

  return (
    <div className="space-y-5 text-right" dir="rtl">
      {/* Accordion Global Controls */}
      <div className="flex items-center justify-between px-1">
        <span className="text-xs font-black text-slate-700 flex items-center gap-1.5">
          <Sliders size={14} className="text-indigo-600" />
          <span>أقسام إعداد وتخصيص المقرر القرآني</span>
        </span>
        <div className="flex items-center gap-1.5 text-[11px] font-black">
          <button
            type="button"
            onClick={expandAll}
            className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors cursor-pointer"
          >
            فتح الكل
          </button>
          <button
            type="button"
            onClick={collapseAll}
            className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors cursor-pointer"
          >
            طي الكل
          </button>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* SECTION 1: المسار العام للحلقة (Assigned Track)                           */}
      {/* ========================================================================= */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden transition-all">
        {/* Accordion Header */}
        <button
          type="button"
          onClick={() => toggleSection('track')}
          className="w-full p-3.5 sm:p-4 flex items-center justify-between gap-3 text-right bg-slate-50/60 hover:bg-slate-50 transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-2.5 flex-1 min-w-0">
            <div className="p-2 rounded-xl bg-indigo-50 text-indigo-700 shrink-0">
              <Sliders size={18} />
            </div>
            <div className="min-w-0 flex-1">
              <h4 className="text-xs font-black text-slate-900 mb-1">
                1. مسار الطالب في الحلقة
              </h4>
              <div className="flex flex-wrap items-center gap-1.5">
                <span className={`text-[10px] font-black px-2 py-0.5 rounded-md border ${
                  isNoTrackSelected
                    ? 'bg-indigo-50 text-indigo-700 border-indigo-200'
                    : 'bg-indigo-50 text-indigo-700 border-indigo-200'
                }`}>
                  {isNoTrackSelected
                    ? (plan.assignedTrack === 'custom' || plan.customTarget?.isCustom ? 'مسار مخصص (مقرر حر)' : 'بدون مسار (مقرر حر)')
                    : (circleTracks.find((t) => t.id === assignedTrackId)?.name || 'مسار محدد')}
                </span>
                {!isNoTrackSelected && (
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-slate-50 text-slate-600 border border-slate-200">
                    حفظ {circleTracks.find((t) => t.id === assignedTrackId)?.linesPerDay || 15} س
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <span className="text-[10px] font-bold text-slate-400 hidden sm:inline">
              {openSections.track ? 'طي' : 'تعديل'}
            </span>
            <div className={`p-1 rounded-lg bg-white border border-slate-200 text-slate-600 transition-transform duration-200 ${openSections.track ? 'rotate-180' : ''}`}>
              <ChevronDown size={15} />
            </div>
          </div>
        </button>

        {/* Accordion Body */}
        {openSections.track && (
          <div className="p-3.5 sm:p-4 pt-0 border-t border-slate-100 space-y-2 mt-2.5">
            <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-2.5">
              {/* Option: No Track (Custom Plan) */}
              <button
                type="button"
                onClick={() => handleSelectTrack('none')}
                className={`p-2.5 sm:p-3 rounded-xl border text-right transition-all cursor-pointer relative flex flex-col justify-between min-h-[76px] ${
                  isNoTrackSelected
                    ? 'border-indigo-600 ring-2 ring-indigo-500/20 bg-indigo-50/70 shadow-2xs'
                    : 'border-slate-200 bg-white hover:bg-slate-50'
                }`}
              >
                <div className="flex items-start justify-between gap-1 w-full">
                  <div className="min-w-0 flex-1">
                    <span className="font-black text-xs text-slate-900 block truncate">
                      بدون مسار
                    </span>
                    <span className="text-[10px] text-slate-500 font-bold block truncate">
                      خطة ومقرر حر
                    </span>
                  </div>
                  {isNoTrackSelected ? (
                    <CheckCircle2 size={15} className="text-indigo-600 shrink-0 mt-0.5" />
                  ) : (
                    <span className="text-xs shrink-0 opacity-60">🎯</span>
                  )}
                </div>

                <div className="mt-2 pt-1.5 border-t border-slate-200/70 flex items-center justify-between text-[10px] font-black text-indigo-700">
                  <span>مقرر مخصص</span>
                  <span>حر</span>
                </div>
              </button>

              {circleTracks.map((tr) => {
                const isSelected = assignedTrackId === tr.id;
                return (
                  <button
                    key={tr.id}
                    type="button"
                    onClick={() => handleSelectTrack(tr.id)}
                    className={`p-2.5 sm:p-3 rounded-xl border text-right transition-all cursor-pointer relative flex flex-col justify-between min-h-[76px] ${
                      isSelected
                        ? 'border-indigo-600 ring-2 ring-indigo-500/20 bg-indigo-50/70 shadow-2xs'
                        : 'border-slate-200 bg-white hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-1 w-full">
                      <div className="min-w-0 flex-1">
                        <span className="font-black text-xs text-slate-900 block truncate">
                          {tr.name}
                        </span>
                        <span className="text-[10px] text-slate-500 font-bold block truncate">
                          {tr.description || 'مسار معتمد'}
                        </span>
                      </div>
                      {isSelected && (
                        <CheckCircle2 size={15} className="text-indigo-600 shrink-0 mt-0.5" />
                      )}
                    </div>

                    <div className="mt-2 pt-1.5 border-t border-slate-200/70 flex items-center justify-between text-[10px] font-black text-slate-600">
                      <span>حفظ: {tr.linesPerDay}س</span>
                      <span>مراجعة: {tr.reviewPagesPerDay}و</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* ========================================================================= */}
      {/* SECTIONS 2-4: أقسام المقررات الثلاثة (الحفظ، التراكمي، المراجعة القديمة) */}
      {/* ========================================================================= */}
      <div data-tour="curriculum-tracks-sections" className="space-y-5 rounded-2xl">
      {/* ========================================================================= */}
      {/* SECTION 2: إعداد مقرر الحفظ                                              */}
      {/* ========================================================================= */}
      <div className={`bg-white rounded-2xl border shadow-2xs overflow-hidden transition-all ${
        plan.enableMemorization === false
          ? 'border-slate-300 opacity-90'
          : 'border-emerald-200/90'
      }`}>
        {/* Accordion Header */}
        <div
          data-tour="curriculum-mem-header"
          className={`w-full p-3.5 sm:p-4 flex items-center justify-between gap-3 text-right transition-colors ${
          plan.enableMemorization === false
            ? 'bg-slate-100/70 border-b border-slate-200'
            : 'bg-emerald-50/40 hover:bg-emerald-50/70'
        }`}>
          <div
            onClick={() => toggleSection('memorization')}
            className="flex items-center gap-2.5 flex-1 min-w-0 cursor-pointer"
          >
            <div className={`p-2 rounded-xl shrink-0 ${
              plan.enableMemorization === false
                ? 'bg-slate-200 text-slate-500'
                : 'bg-emerald-100 text-emerald-700'
            }`}>
              <BookOpen size={18} />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 mb-1 flex-wrap">
                <h4 className="text-xs font-black text-slate-900">
                  2. إعداد مقرر الحفظ
                </h4>
                {plan.enableMemorization === false && (
                  <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-slate-200 text-slate-600 border border-slate-300 flex items-center gap-1">
                    <Ban size={10} />
                    معطّل (معفى من الحفظ)
                  </span>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                {plan.enableMemorization !== false ? (
                  <>
                    <span className="text-[10px] font-black px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-800 border border-emerald-200">
                      {currentSurahMeta.name} ({plan.currentAyah || 1})
                    </span>
                    <span className="text-[10px] font-black px-2 py-0.5 rounded-md bg-emerald-100/70 text-emerald-900 border border-emerald-200">
                      {unit === 'lines' ? `${plan.targetLinesPerDay || 15} سطر` : `${pagesInput} وجه`}
                    </span>
                    <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-white text-slate-600 border border-slate-200">
                      {(plan.memorizationDirection || 'forward') === 'backward' ? 'تنازلي 🔽' : 'تصاعدي 🔼'}
                    </span>
                  </>
                ) : (
                  <span className="text-[10px] font-bold text-slate-500">
                    تم إيقاف الحفظ لهذا الطالب (لن يطالب به في الرصد ولا في الإحصاءات)
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {/* Toggle Enable/Disable Switch Component */}
            <div data-tour="curriculum-track-toggle" className="inline-flex rounded-xl">
              <TrackToggleSwitch
                enabled={plan.enableMemorization !== false}
                trackName="مقرر الحفظ الجديد"
                activeColor="emerald"
                onToggle={() => {
                  const currentVal = plan.enableMemorization !== false;
                  updatePlanAndSync({
                    enableMemorization: !currentVal,
                  });
                }}
              />
            </div>

            <button
              type="button"
              onClick={() => toggleSection('memorization')}
              className="p-1 rounded-lg bg-white border border-slate-200 text-slate-600 hover:bg-slate-50 transition-transform duration-200 cursor-pointer"
            >
              <div className={openSections.memorization ? 'rotate-180' : ''}>
                <ChevronDown size={15} />
              </div>
            </button>
          </div>
        </div>

        {/* Accordion Body */}
        {openSections.memorization && (
          <div className="p-4 sm:p-5 pt-0 border-t border-emerald-100 space-y-4 mt-3">
            {plan.enableMemorization === false && (
              <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-2xl text-center space-y-1.5">
                <div className="flex items-center justify-center gap-1.5 text-xs font-black text-slate-700">
                  <Ban size={14} className="text-rose-500" />
                  <span>مسار الحفظ الجديد معطّل لهذا الطالب</span>
                </div>
                <p className="text-[11px] font-bold text-slate-500 max-w-md mx-auto">
                  تم إعفاء الطالب من مقرر الحفظ الجديد. لن يُطلب منه تسميع هذا المسار في الرصد الذكي ولن يؤثر ذلك على إحصاءاته أو نسبة إنجازه.
                </p>
                <button
                  type="button"
                  onClick={() => updatePlanAndSync({ enableMemorization: true })}
                  className="mt-1 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white text-xs font-black rounded-xl shadow-2xs transition-all cursor-pointer inline-flex items-center gap-1.5"
                >
                  <Power size={13} />
                  <span>إعادة تفعيل مقرر الحفظ</span>
                </button>
              </div>
            )}

            <div className={`space-y-4 transition-opacity ${plan.enableMemorization === false ? 'opacity-40 pointer-events-none' : ''}`}>

        {/* Memorization Direction (تصاعدي أم تنازلي كـ سويتش صغير ومبسط) */}
        <div
          data-tour="curriculum-mem-direction"
          className="p-3 rounded-xl bg-emerald-50/50 border border-emerald-100/90 space-y-1.5"
        >
          <div className="flex items-center justify-between">
            <label className="text-xs font-black text-slate-800">
              اتجاه مسار الحفظ
            </label>

            {/* Small Segmented Switch */}
            <div className="flex items-center bg-white p-0.5 rounded-lg border border-emerald-200 text-xs font-black">
              <button
                type="button"
                onClick={() => {
                  updatePlanAndSync({
                    memorizationDirection: 'forward',
                    cumulativeDirection: 'forward',
                    reviewDirection: 'forward',
                    customMemorizationSegment: undefined,
                  });
                }}
                className={`px-3 py-1 rounded-md transition-all cursor-pointer flex items-center gap-1 text-[11px] ${
                  (plan.memorizationDirection || 'forward') === 'forward'
                    ? 'bg-emerald-600 text-white shadow-2xs font-black'
                    : 'text-emerald-800 hover:bg-emerald-50 font-bold'
                }`}
              >
                <span>تصاعدي</span>
                <span>🔼</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  updatePlanAndSync({
                    memorizationDirection: 'backward',
                    cumulativeDirection: 'backward',
                    reviewDirection: 'backward',
                    customMemorizationSegment: undefined,
                  });
                }}
                className={`px-3 py-1 rounded-md transition-all cursor-pointer flex items-center gap-1 text-[11px] ${
                  plan.memorizationDirection === 'backward'
                    ? 'bg-emerald-600 text-white shadow-2xs font-black'
                    : 'text-emerald-800 hover:bg-emerald-50 font-bold'
                }`}
              >
                <span>تنازلي</span>
                <span>🔽</span>
              </button>
            </div>
          </div>

          {/* Note below the switch */}
          <p className="text-[11px] font-bold text-emerald-800 flex items-center gap-1">
            <span>💡</span>
            <span>
              {(plan.memorizationDirection || 'forward') === 'backward'
                ? 'من الناس إلى الفاتحة (114 ➔ 1)'
                : 'من الفاتحة إلى الناس (1 ➔ 114)'}
            </span>
          </p>
        </div>

        {/* Direct Start Surah & Ayah Input */}
        <div className="space-y-2">
          <div className="flex items-center gap-2.5">
            <div data-tour="curriculum-mem-surah" className="flex-1 min-w-0 rounded-xl">
              <label className="block text-xs font-black text-slate-700 mb-1.5">
                السورة الحالية (بداية التسميع) <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <select
                  className="w-full px-3 py-2 text-xs font-black bg-slate-50 border border-slate-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-emerald-500 text-slate-800"
                  value={plan.currentSurah || 78}
                  onChange={(e) => {
                    const sNum = parseInt(e.target.value, 10) || 1;
                    setCurrentAyahDraft('1');
                    updatePlanAndSync({
                      currentSurah: sNum,
                      currentAyah: 1,
                      customMemorizationSegment: undefined,
                    });
                  }}
                >
                  {QURAN_SURAHS.map((s) => (
                    <option key={`surah-${s.number}`} value={s.number}>
                      {s.number}. سورة {s.name} ({s.numberOfAyahs} آية)
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div data-tour="curriculum-mem-ayah" className="w-24 shrink-0 rounded-xl">
              <label className="block text-xs font-black text-slate-700 mb-1.5 text-center">
                من آية <span className="text-rose-500">*</span>
              </label>
              <input
                type="number"
                inputMode="numeric"
                min={1}
                max={currentSurahMeta.numberOfAyahs}
                className="w-full px-2 py-2 text-xs font-black bg-slate-50 border border-slate-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-emerald-500 text-slate-800 text-center tabular-nums"
                value={currentAyahDraft}
                onChange={(e) => {
                  const raw = e.target.value;
                  setCurrentAyahDraft(raw);
                  setHasUserModified(true);
                  if (raw.trim() === '') return;
                  const parsed = parseInt(raw, 10);
                  if (!Number.isFinite(parsed) || parsed < 1) return;
                  const clamped = clampDirectMemorizationStart(plan.currentSurah || 78, parsed);
                  updatePlanAndSync({
                    currentSurah: clamped.currentSurah,
                    currentAyah: clamped.currentAyah,
                    customMemorizationSegment: undefined,
                  });
                }}
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-xl bg-emerald-50/70 border border-emerald-200/80 text-[11px] font-bold text-emerald-900">
            <span className="flex items-center gap-1.5">
              <BookOpen size={13} className="text-emerald-700 shrink-0" />
              <span>مقرر اليوم المتوقع في المتابعة:</span>
              <strong className="font-black text-emerald-950">{memorizationPreview.displayText}</strong>
            </span>
            <span className="font-mono text-[10px] font-black text-emerald-700 bg-white px-2 py-0.5 rounded-md border border-emerald-200 tabular-nums">
              {memorizationPreview.pagesCount} وجه · {memorizationPreview.linesCount} سطر
            </span>
          </div>
        </div>

        {/* Daily Memorization Target Input (Unit Toggle: [ أسطر | أوجه ]) */}
        <div className="p-3 rounded-xl bg-emerald-50/50 border border-emerald-100/90 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-black text-slate-800">
              مقدار الحفظ اليومي
            </span>

            {/* Small Toggle unit: [ أوجه | أسطر ] */}
            <div
              data-tour="curriculum-mem-unit"
              className="flex items-center bg-white p-0.5 rounded-lg border border-emerald-200 text-xs font-black"
            >
              <button
                type="button"
                onClick={() => {
                  const currentLines = Math.max(1, plan.targetLinesPerDay || 15);
                  const nextPages =
                    pagesToLines(pagesInput) === currentLines
                      ? pagesInput
                      : linesToFriendlyPages(currentLines);
                  setUnit('pages');
                  setPagesInput(nextPages);
                  setPagesDraft(String(nextPages));
                  if (unit !== 'pages') {
                    updatePlanAndSync({
                      targetUnit: 'pages',
                      targetPagesDisplay: nextPages,
                      targetLinesPerDay: currentLines,
                    });
                  }
                }}
                className={`px-2.5 py-1 rounded-md transition-all cursor-pointer text-[11px] ${
                  unit === 'pages'
                    ? 'bg-emerald-600 text-white shadow-2xs font-black'
                    : 'text-emerald-800 hover:bg-emerald-50 font-bold'
                }`}
              >
                أوجه
              </button>
              <button
                type="button"
                onClick={() => {
                  const currentLines = Math.max(1, plan.targetLinesPerDay || pagesToLines(pagesInput));
                  setUnit('lines');
                  setLinesDraft(String(currentLines));
                  if (unit !== 'lines') {
                    updatePlanAndSync({
                      targetUnit: 'lines',
                      targetLinesPerDay: currentLines,
                      targetPagesDisplay: pagesInput,
                    });
                  }
                }}
                className={`px-2.5 py-1 rounded-md transition-all cursor-pointer text-[11px] ${
                  unit === 'lines'
                    ? 'bg-emerald-600 text-white shadow-2xs font-black'
                    : 'text-emerald-800 hover:bg-emerald-50 font-bold'
                }`}
              >
                أسطر
              </button>
            </div>
          </div>

          <div data-tour="curriculum-mem-amount" className="rounded-lg">
            {unit === 'pages' ? (
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    dir="ltr"
                    inputMode="decimal"
                    placeholder="0.5"
                    className="w-24 px-2.5 py-1.5 text-xs font-black bg-white border border-emerald-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-emerald-500 text-center tabular-nums"
                    value={pagesDraft}
                    onChange={(e) => handlePagesInputChange(e.target.value)}
                  />
                  <span className="text-xs font-black text-emerald-950">وجه يومياً</span>
                </div>
                <p className="text-[11px] font-bold text-emerald-800 pt-0.5 tabular-nums">
                  💡 يعادل تقريباً: <strong className="font-black text-emerald-950">{plan.targetLinesPerDay || pagesToLines(pagesInput)} سطراً</strong>
                </p>
              </div>
            ) : (
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min={1}
                    inputMode="numeric"
                    className="w-24 px-2.5 py-1.5 text-xs font-black bg-white border border-emerald-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-emerald-500 text-center tabular-nums"
                    value={linesDraft}
                    onChange={(e) => handleLinesInputChange(e.target.value)}
                  />
                  <span className="text-xs font-black text-emerald-950">سطراً يومياً</span>
                </div>
                <p className="text-[11px] font-bold text-emerald-800 pt-0.5 tabular-nums">
                  💡 يعادل تقريباً: <strong className="font-black text-emerald-950">{linesToFriendlyPages(plan.targetLinesPerDay || 15)} وجه</strong>
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
          </div>
        )}
      </div>

      {/* ========================================================================= */}
      {/* SECTION 3: إعداد مقرر التراكمي والتثبيت                                   */}
      {/* ========================================================================= */}
      <div className={`bg-white rounded-2xl border shadow-2xs overflow-hidden transition-all ${
        plan.enableCumulative === false
          ? 'border-slate-300 opacity-90'
          : 'border-amber-200/90'
      }`}>
        {/* Accordion Header */}
        <div
          data-tour="curriculum-cum-header"
          className={`w-full p-3.5 sm:p-4 flex items-center justify-between gap-3 text-right transition-colors ${
          plan.enableCumulative === false
            ? 'bg-slate-100/70 border-b border-slate-200'
            : 'bg-amber-50/40 hover:bg-amber-50/70'
        }`}>
          <div
            onClick={() => toggleSection('cumulative')}
            className="flex items-center gap-2.5 flex-1 min-w-0 cursor-pointer"
          >
            <div className={`p-2 rounded-xl shrink-0 ${
              plan.enableCumulative === false
                ? 'bg-slate-200 text-slate-500'
                : 'bg-amber-100 text-amber-700'
            }`}>
              <Layers size={18} />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 mb-1 flex-wrap">
                <h4 className="text-xs font-black text-slate-900">
                  3. إعداد مقرر التراكمي والتثبيت
                </h4>
                {plan.enableCumulative === false && (
                  <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-slate-200 text-slate-600 border border-slate-300 flex items-center gap-1">
                    <Ban size={10} />
                    معطّل (معفى من التراكمي)
                  </span>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                {plan.enableCumulative !== false ? (
                  <>
                    <span className="text-[10px] font-black px-2 py-0.5 rounded-md bg-amber-50 text-amber-900 border border-amber-200">
                      {cumulativePreview.displayText}
                    </span>
                    <span className="text-[10px] font-black px-2 py-0.5 rounded-md bg-amber-100/70 text-amber-950 border border-amber-200 tabular-nums">
                      {gapUnit === 'lines' ? `${plan.cumulativeGapDailyLines || 15} سطر/يومياً` : `${gapPagesInput} وجه/يومياً`}
                    </span>
                    <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-white text-slate-600 border border-slate-200">
                      سقف {plan.cumulativeCapPages || 10} أوجه
                    </span>
                  </>
                ) : (
                  <span className="text-[10px] font-bold text-slate-500">
                    تم إيقاف التراكمي لهذا الطالب (لن يطالب به في الرصد ولا في الإحصاءات)
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {/* Toggle Enable/Disable Switch Component */}
            <TrackToggleSwitch
              enabled={plan.enableCumulative !== false}
              trackName="مقرر التراكمي والتثبيت"
              activeColor="amber"
              onToggle={() => {
                const currentVal = plan.enableCumulative !== false;
                updatePlanAndSync({
                  enableCumulative: !currentVal,
                });
              }}
            />

            <button
              type="button"
              onClick={() => toggleSection('cumulative')}
              className="p-1 rounded-lg bg-white border border-slate-200 text-slate-600 hover:bg-slate-50 transition-transform duration-200 cursor-pointer"
            >
              <div className={openSections.cumulative ? 'rotate-180' : ''}>
                <ChevronDown size={15} />
              </div>
            </button>
          </div>
        </div>

        {/* Accordion Body */}
        {openSections.cumulative && (
          <div className="p-4 sm:p-5 pt-0 border-t border-amber-100 space-y-4 mt-3">
            {plan.enableCumulative === false && (
              <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-2xl text-center space-y-1.5">
                <div className="flex items-center justify-center gap-1.5 text-xs font-black text-slate-700">
                  <Ban size={14} className="text-amber-600" />
                  <span>مسار التراكمي والتثبيت معطّل لهذا الطالب</span>
                </div>
                <p className="text-[11px] font-bold text-slate-500 max-w-md mx-auto">
                  تم إعفاء الطالب من مقرر التراكمي (ليس لديه تراكمي). لن يُطلب منه تسميع تراكمي في الرصد الذكي ولن يؤثر ذلك على إحصاءاته أو نسبة إنجازه.
                </p>
                <button
                  type="button"
                  onClick={() => updatePlanAndSync({ enableCumulative: true })}
                  className="mt-1 px-3 py-1.5 bg-amber-600 hover:bg-amber-700 active:scale-95 text-white text-xs font-black rounded-xl shadow-2xs transition-all cursor-pointer inline-flex items-center gap-1.5"
                >
                  <Power size={13} />
                  <span>إعادة تفعيل مقرر التراكمي</span>
                </button>
              </div>
            )}

            <div className={`space-y-4 transition-opacity ${plan.enableCumulative === false ? 'opacity-40 pointer-events-none' : ''}`}>

        {/* Cumulative Direction (اتجاه مسار التراكمي كـ سويتش صغير ومبسط في البداية) */}
        <div
          data-tour="curriculum-cum-direction"
          className="p-3 rounded-xl bg-amber-50/50 border border-amber-200/90 space-y-1.5"
        >
          <div className="flex items-center justify-between">
            <label className="text-xs font-black text-slate-800">
              اتجاه مسار التراكمي
            </label>

            {/* Small Segmented Switch */}
            <div className="flex items-center bg-white p-0.5 rounded-lg border border-amber-300 text-xs font-black">
              <button
                type="button"
                onClick={() => {
                  hasModifiedCumulativeRef.current = true;
                  const rawAnchorAyah = parseInt(cumAnchorAyahDraft, 10);
                  const anchorAyah = Number.isFinite(rawAnchorAyah) && rawAnchorAyah >= 1 ? rawAnchorAyah : 1;
                  const dailyLines = Math.max(1, plan.cumulativeGapDailyLines || 15);
                  updatePlanAndSync({
                    reviewDirection: 'forward',
                    ...buildCumulativePatchFromHizb(cumAnchorSurah, anchorAyah, dailyLines, 'forward'),
                  });
                }}
                className={`px-3 py-1 rounded-md transition-all cursor-pointer flex items-center gap-1 text-[11px] ${
                  (plan.cumulativeDirection || 'backward') === 'forward'
                    ? 'bg-amber-600 text-white shadow-2xs font-black'
                    : 'text-amber-900 hover:bg-amber-50 font-bold'
                }`}
              >
                <span>تصاعدي</span>
                <span>🔼</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  hasModifiedCumulativeRef.current = true;
                  const rawAnchorAyah = parseInt(cumAnchorAyahDraft, 10);
                  const anchorAyah = Number.isFinite(rawAnchorAyah) && rawAnchorAyah >= 1 ? rawAnchorAyah : 1;
                  const dailyLines = Math.max(1, plan.cumulativeGapDailyLines || 15);
                  updatePlanAndSync({
                    reviewDirection: 'backward',
                    ...buildCumulativePatchFromHizb(cumAnchorSurah, anchorAyah, dailyLines, 'backward'),
                  });
                }}
                className={`px-3 py-1 rounded-md transition-all cursor-pointer flex items-center gap-1 text-[11px] ${
                  (plan.cumulativeDirection || 'backward') === 'backward'
                    ? 'bg-amber-600 text-white shadow-2xs font-black'
                    : 'text-amber-900 hover:bg-amber-50 font-bold'
                }`}
              >
                <span>تنازلي</span>
                <span>🔽</span>
              </button>
            </div>
          </div>

          {/* Note below the switch */}
          <p className="text-[11px] font-bold text-amber-900 flex items-center gap-1">
            <span>💡</span>
            <span>
              {(plan.cumulativeDirection || 'backward') === 'backward'
                ? 'من الناس إلى الفاتحة (114 ➔ 1)'
                : 'من الفاتحة إلى الناس (1 ➔ 114)'}
            </span>
          </p>
        </div>

        {/* Range Input: Hizb-anchored cumulative position (starts automatically from Hizb start up to chosen Surah/Ayah + daily quota) */}
        <div className="p-4 bg-amber-50/60 rounded-xl border border-amber-200 space-y-3">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-1.5 text-xs font-black text-amber-900">
              <ArrowRightLeft size={15} />
              <span>موضع التراكمي داخل الحزب:</span>
            </div>
            <span className="text-[10px] font-black px-2 py-0.5 rounded-md bg-white text-amber-900 border border-amber-200">
              {cumulativeReviewStatus.currentCumulativeBlockName}
            </span>
          </div>

          <div className="grid grid-cols-1 gap-3">
            {/* Target Surah & Ayah inside the current Hizb */}
            <div className="space-y-2 p-2.5 bg-white rounded-xl border border-amber-200">
              <span className="text-[11px] font-black text-amber-800 block">
                السورة والآية التي يبدأ منها التراكمي القادم (يبدأ تلقائياً من أول الحزب ويحسب النهاية حسب المقدار):
              </span>
              <div className="flex items-center gap-2">
                <div data-tour="curriculum-cum-surah" className="flex-1 min-w-0 rounded-xl">
                  <label className="block text-[10px] text-slate-500 font-bold mb-1">السورة</label>
                  <select
                    className="w-full px-2.5 py-1.5 text-xs font-bold bg-slate-50 border border-slate-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-amber-500 text-slate-800"
                    value={cumAnchorSurah}
                    onChange={(e) => {
                      const newS = parseInt(e.target.value, 10) || 1;
                      const cumDir = plan.cumulativeDirection || plan.memorizationDirection || 'backward';
                      const dailyLines = Math.max(1, plan.cumulativeGapDailyLines || 15);
                      setCumAnchorSurah(newS);
                      setCumAnchorAyahDraft('1');
                      hasModifiedCumulativeRef.current = true;
                      updatePlanAndSync(buildCumulativePatchFromHizb(newS, 1, dailyLines, cumDir));
                    }}
                  >
                    {QURAN_SURAHS.map((s) => (
                      <option key={`gap-from-${s.number}`} value={s.number}>
                        {s.number}. {s.name} ({s.numberOfAyahs} آية)
                      </option>
                    ))}
                  </select>
                </div>
                <div data-tour="curriculum-cum-ayah" className="w-20 shrink-0 rounded-xl">
                  <label className="block text-[10px] text-slate-500 font-bold mb-1 text-center">من آية</label>
                  <input
                    type="number"
                    min={1}
                    max={cumAnchorSurahMeta.numberOfAyahs}
                    inputMode="numeric"
                    className="w-full px-2 py-1.5 text-xs font-bold bg-slate-50 border border-slate-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-amber-500 text-slate-800 text-center tabular-nums"
                    value={cumAnchorAyahDraft}
                    onChange={(e) => {
                      const raw = e.target.value;
                      setCumAnchorAyahDraft(raw);
                      setHasUserModified(true);
                      hasModifiedCumulativeRef.current = true;
                      if (raw.trim() === '') return;
                      const parsed = parseInt(raw, 10);
                      if (!Number.isFinite(parsed) || parsed < 1) return;
                      const cumDir = plan.cumulativeDirection || plan.memorizationDirection || 'backward';
                      const dailyLines = Math.max(1, plan.cumulativeGapDailyLines || 15);
                      updatePlanAndSync(
                        buildCumulativePatchFromHizb(cumAnchorSurah, parsed, dailyLines, cumDir)
                      );
                    }}
                  />
                </div>
              </div>

              {/* Live preview directly from calculateCumulativeSegment */}
              <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-xl bg-amber-50/80 border border-amber-200/90 text-[11px] font-bold text-amber-950">
                <span className="flex items-center gap-1.5">
                  <Layers size={13} className="text-amber-700 shrink-0" />
                  <span>مقرر التراكمي اليومي في المتابعة:</span>
                  <strong className="font-black text-amber-950">{cumulativePreview.displayText}</strong>
                </span>
                <span className="font-mono text-[10px] font-black text-amber-800 bg-white px-2 py-0.5 rounded-md border border-amber-200 tabular-nums">
                  {cumulativePreview.pagesCount} وجه · {cumulativePreview.linesCount} سطر
                </span>
              </div>
            </div>
          </div>

          {/* Daily Gap Recitation Quota (مقدار التراكمي اليومي) */}
          <div className="p-3 bg-white rounded-xl border border-amber-200/90 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-black text-slate-800">
                مقدار التراكمي اليومي
              </span>

              {/* Small Toggle unit: [ أوجه | أسطر ] */}
              <div
                data-tour="curriculum-cum-unit"
                className="flex items-center bg-amber-50 p-0.5 rounded-lg border border-amber-300 text-xs font-black"
              >
                <button
                  type="button"
                  onClick={() => {
                    const currentLines = Math.max(1, plan.cumulativeGapDailyLines || 15);
                    const nextPages =
                      pagesToLines(gapPagesInput) === currentLines
                        ? gapPagesInput
                        : linesToFriendlyPages(currentLines);
                    setGapUnit('pages');
                    setGapPagesInput(nextPages);
                    setGapPagesDraft(String(nextPages));
                    if (gapUnit !== 'pages') {
                      updatePlanAndSync({
                        cumulativeGapDailyUnit: 'pages',
                        cumulativeGapDailyPagesDisplay: nextPages,
                        cumulativeGapDailyLines: currentLines,
                      });
                    }
                  }}
                  className={`px-2.5 py-1 rounded-md transition-all cursor-pointer text-[11px] ${
                    gapUnit === 'pages'
                      ? 'bg-amber-600 text-white shadow-2xs font-black'
                      : 'text-amber-900 hover:bg-amber-100 font-bold'
                  }`}
                >
                  أوجه
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const currentLines = Math.max(
                      1,
                      plan.cumulativeGapDailyLines || pagesToLines(gapPagesInput)
                    );
                    setGapUnit('lines');
                    setGapLinesDraft(String(currentLines));
                    if (gapUnit !== 'lines') {
                      updatePlanAndSync({
                        cumulativeGapDailyUnit: 'lines',
                        cumulativeGapDailyLines: currentLines,
                        cumulativeGapDailyPagesDisplay: gapPagesInput,
                      });
                    }
                  }}
                  className={`px-2.5 py-1 rounded-md transition-all cursor-pointer text-[11px] ${
                    gapUnit === 'lines'
                      ? 'bg-amber-600 text-white shadow-2xs font-black'
                      : 'text-amber-900 hover:bg-amber-100 font-bold'
                  }`}
                >
                  أسطر
                </button>
              </div>
            </div>

            <div data-tour="curriculum-cum-amount" className="rounded-lg">
              {gapUnit === 'pages' ? (
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      dir="ltr"
                      inputMode="decimal"
                      placeholder="0.5"
                      className="w-24 px-2.5 py-1.5 text-xs font-black bg-slate-50 border border-amber-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-amber-500 text-center tabular-nums"
                      value={gapPagesDraft}
                      onChange={(e) => handleGapPagesInputChange(e.target.value)}
                    />
                    <span className="text-xs font-black text-amber-950">وجه يومياً</span>
                  </div>
                  <p className="text-[11px] font-bold text-amber-900 pt-0.5 tabular-nums">
                    💡 يعادل تقريباً: <strong className="font-black text-amber-950">{plan.cumulativeGapDailyLines || pagesToLines(gapPagesInput)} سطراً</strong>
                  </p>
                </div>
              ) : (
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      min={1}
                      inputMode="numeric"
                      className="w-24 px-2.5 py-1.5 text-xs font-black bg-slate-50 border border-amber-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-amber-500 text-center tabular-nums"
                      value={gapLinesDraft}
                      onChange={(e) => handleGapLinesInputChange(e.target.value)}
                    />
                    <span className="text-xs font-black text-amber-950">سطراً يومياً</span>
                  </div>
                  <p className="text-[11px] font-bold text-amber-900 pt-0.5 tabular-nums">
                    💡 يعادل تقريباً: <strong className="font-black text-amber-950">{linesToFriendlyPages(plan.cumulativeGapDailyLines || 15)} وجه</strong>
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
            </div>
          </div>
        )}
      </div>

      {/* ========================================================================= */}
      {/* SECTION 4: إعداد المراجعة القديمة                                         */}
      {/* ========================================================================= */}
      <div className={`bg-white rounded-2xl border shadow-2xs overflow-hidden transition-all ${
        plan.enableReview === false
          ? 'border-slate-300 opacity-90'
          : 'border-indigo-200/90'
      }`}>
        {/* Accordion Header */}
        <div
          data-tour="curriculum-rev-header"
          className={`w-full p-3.5 sm:p-4 flex items-center justify-between gap-3 text-right transition-colors ${
          plan.enableReview === false
            ? 'bg-slate-100/70 border-b border-slate-200'
            : 'bg-indigo-50/40 hover:bg-indigo-50/70'
        }`}>
          <div
            onClick={() => toggleSection('review')}
            className="flex items-center gap-2.5 flex-1 min-w-0 cursor-pointer"
          >
            <div className={`p-2 rounded-xl shrink-0 ${
              plan.enableReview === false
                ? 'bg-slate-200 text-slate-500'
                : 'bg-indigo-100 text-indigo-700'
            }`}>
              <Award size={18} />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 mb-1 flex-wrap">
                <h4 className="text-xs font-black text-slate-900">
                  4. إعداد المراجعة القديمة
                </h4>
                {plan.enableReview === false && (
                  <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-slate-200 text-slate-600 border border-slate-300 flex items-center gap-1">
                    <Ban size={10} />
                    معطّل (معفى من المراجعة القديمة)
                  </span>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                {plan.enableReview !== false ? (
                  <>
                    <span className="text-[10px] font-black px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-800 border border-indigo-200">
                      {plan.reviewTrack === 'juz' ? 'مسار جزء (20 وجه)' : 'مسار حزب (10 أوجه)'}
                    </span>
                    <span className={`text-[10px] font-black px-2 py-0.5 rounded-md border ${
                      effectiveMasteredReviewBlocks.length > 0
                        ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                        : 'bg-slate-100 text-slate-600 border-slate-200'
                    }`}>
                      {effectiveMasteredReviewBlocks.length > 0
                        ? `${effectiveMasteredReviewBlocks.length} ${plan.reviewTrack === 'juz' ? 'أجزاء مفعلة' : 'أحزاب مفعلة'}`
                        : 'مقفلة مؤقتاً 🔒'}
                    </span>
                    <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-white text-slate-600 border border-slate-200">
                      {cumulativeReviewStatus.direction === 'backward' ? 'تنازلي 🔽' : 'تصاعدي 🔼'}
                    </span>
                  </>
                ) : (
                  <span className="text-[10px] font-bold text-slate-500">
                    تم إيقاف المراجعة القديمة لهذا الطالب (لن يطالب بها في الرصد ولا في الإحصاءات)
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {/* Toggle Enable/Disable Switch Component */}
            <TrackToggleSwitch
              enabled={plan.enableReview !== false}
              trackName="مقرر المراجعة القديمة"
              activeColor="indigo"
              onToggle={() => {
                const currentVal = plan.enableReview !== false;
                updatePlanAndSync({
                  enableReview: !currentVal,
                });
              }}
            />

            <button
              type="button"
              onClick={() => toggleSection('review')}
              className="p-1 rounded-lg bg-white border border-slate-200 text-slate-600 hover:bg-slate-50 transition-transform duration-200 cursor-pointer"
            >
              <div className={openSections.review ? 'rotate-180' : ''}>
                <ChevronDown size={15} />
              </div>
            </button>
          </div>
        </div>

        {/* Accordion Body */}
        {openSections.review && (
          <div className="p-4 sm:p-5 pt-0 border-t border-indigo-100 space-y-4 mt-3">
            {plan.enableReview === false && (
              <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-2xl text-center space-y-1.5">
                <div className="flex items-center justify-center gap-1.5 text-xs font-black text-slate-700">
                  <Ban size={14} className="text-indigo-600" />
                  <span>مسار المراجعة القديمة معطّل لهذا الطالب</span>
                </div>
                <p className="text-[11px] font-bold text-slate-500 max-w-md mx-auto">
                  تم إعفاء الطالب من مسار المراجعة القديمة (ليس لديه مراجعة). لن يُطلب منه تسميع مراجعة في الرصد الذكي ولن يؤثر ذلك على إحصاءاته أو نسبة إنجازه.
                </p>
                <button
                  type="button"
                  onClick={() => updatePlanAndSync({ enableReview: true })}
                  className="mt-1 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 active:scale-95 text-white text-xs font-black rounded-xl shadow-2xs transition-all cursor-pointer inline-flex items-center gap-1.5"
                >
                  <Power size={13} />
                  <span>إعادة تفعيل مقرر المراجعة</span>
                </button>
              </div>
            )}

            <div className={`space-y-4 transition-opacity ${plan.enableReview === false ? 'opacity-40 pointer-events-none' : ''}`}>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {/* Review Track Type */}
          <div data-tour="curriculum-rev-track" className="rounded-xl">
            <label className="block text-xs font-black text-slate-700 mb-1.5">
              مسار المراجعة الدورية
            </label>
            <select
              className="w-full px-3.5 py-2.5 text-xs font-black bg-slate-50 border border-slate-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-indigo-500 text-slate-800"
              value={plan.reviewTrack === 'juz' ? 'juz' : 'half_juz'}
              onChange={(e) => {
                const newTrack = e.target.value as ReviewTrackType;
                updatePlanAndSync({
                  reviewTrack: newTrack,
                });
              }}
            >
              <option value="half_juz">مسار حزب (10 أوجه)</option>
              <option value="juz">مسار جزء (20 وجهاً)</option>
            </select>
          </div>

          {/* Direction */}
          <div data-tour="curriculum-rev-direction" className="rounded-xl">
            <label className="block text-xs font-black text-slate-700 mb-1.5">
              اتجاه دوران المراجعة (الدوران)
            </label>
            <select
              className="w-full px-3.5 py-2.5 text-xs font-black bg-slate-50 border border-slate-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-indigo-500 text-slate-800"
              value={cumulativeReviewStatus.direction}
              onChange={(e) => {
                const newDir = e.target.value as 'forward' | 'backward';
                updatePlanAndSync({
                  reviewDirection: newDir,
                });
              }}
            >
              <option value="forward">تصاعدي (من الفاتحة إلى الناس: جزء 1 ➔ 30) 🔼</option>
              <option value="backward">تنازلي (من الناس إلى الفاتحة: جزء 30 ➔ 1) 🔽</option>
            </select>
          </div>
        </div>

        {/* Current Review Block (Rotation Start — ONLY activated/mastered blocks) */}
        <div data-tour="curriculum-rev-start" className="rounded-xl">
          <label className="block text-xs font-black text-slate-700 mb-1.5">
            نقطة بداية الدوران <span className="text-rose-500">*</span>
          </label>
          <div className="relative">
            <select
              className={`w-full px-3.5 py-2.5 text-xs font-black border rounded-xl focus:outline-hidden focus:ring-2 focus:ring-indigo-500 ${
                effectiveMasteredReviewBlocks.length === 0
                  ? 'bg-slate-100 border-slate-200 text-slate-500 cursor-not-allowed'
                  : 'bg-slate-50 border-slate-200 text-slate-800'
              }`}
              disabled={effectiveMasteredReviewBlocks.length === 0}
              value={
                effectiveMasteredReviewBlocks.length > 0
                  ? (plan.currentReviewBlockId && effectiveMasteredIds.includes(plan.currentReviewBlockId)
                      ? plan.currentReviewBlockId
                      : effectiveMasteredIds[0] || '')
                  : ''
              }
              onChange={(e) => {
                const val = e.target.value;
                updatePlanAndSync({
                  currentReviewBlockId: val || undefined,
                });
              }}
            >
              {effectiveMasteredReviewBlocks.length === 0 ? (
                <option value="">
                  مقفلة تلقائياً (لا توجد أحزاب مفعلة بعد بناءً على التراكمي)
                </option>
              ) : (
                effectiveMasteredReviewBlocks.map((b) => (
                  <option key={b.id} value={b.id}>
                    ✓ {b.name} ({b.totalPages} أوجه)
                  </option>
                ))
              )}
            </select>
          </div>
        </div>

        {/* Advanced Options Checkbox Gate for Mastered Ahzab */}
        <div className="pt-1 space-y-3">
          <button
            type="button"
            role="checkbox"
            aria-checked={showAdvancedReviewBlocks}
            data-testid="review-advanced-options-toggle"
            onClick={() => setShowAdvancedReviewBlocks((prev) => !prev)}
            className={`w-full px-3.5 py-2.5 rounded-xl border text-xs font-black flex items-center justify-between gap-2 transition-all cursor-pointer ${
              showAdvancedReviewBlocks
                ? 'bg-indigo-50/80 border-indigo-300 text-indigo-950'
                : 'bg-slate-50/80 border-slate-200 text-slate-700 hover:bg-slate-100/80'
            }`}
          >
            <span className="flex items-center gap-2.5">
              <span
                className={`w-5 h-5 rounded-md flex items-center justify-center border transition-all shrink-0 ${
                  showAdvancedReviewBlocks
                    ? 'bg-indigo-600 border-indigo-600 text-white'
                    : 'bg-white border-slate-300 text-transparent'
                }`}
              >
                <Check size={12} strokeWidth={3} />
              </span>
              <span>تفعيل الخيارات المتقدمة</span>
            </span>
            <span className="text-[10px] font-bold text-slate-500">
              {plan.reviewTrack === 'juz' ? 'الأجزاء المعتمدة' : 'الأحزاب المعتمدة'} ({effectiveMasteredReviewBlocks.length}/{reviewBlocks.length})
            </span>
          </button>

          {showAdvancedReviewBlocks && (
            <div className="p-3.5 sm:p-4 bg-indigo-50/60 rounded-2xl border border-indigo-200 space-y-3">
              <div className="space-y-2 border-b border-indigo-100 pb-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <CheckCircle2 size={16} className="text-emerald-600 shrink-0" />
                    <span className="text-xs font-black text-indigo-950 truncate">
                      {plan.reviewTrack === 'juz' ? 'الأجزاء المعتمدة للمراجعة القديمة' : 'الأحزاب المعتمدة للمراجعة القديمة'}
                    </span>
                  </div>

                  <span className="text-[10px] bg-emerald-100 text-emerald-800 border border-emerald-300 px-2 py-0.5 rounded-md font-black shrink-0">
                    {effectiveMasteredReviewBlocks.length} من أصل {reviewBlocks.length} {plan.reviewTrack === 'juz' ? 'جزءاً' : 'حزباً'}
                  </span>
                </div>

                {/* Action Buttons arranged cleanly for mobile */}
                <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                  <button
                    type="button"
                    onClick={handleAutoSyncCumulativeBlocks}
                    className="flex-1 min-w-[140px] py-1.5 px-2.5 bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300 rounded-lg text-[11px] font-black flex items-center justify-center gap-1.5 cursor-pointer transition-all shadow-2xs"
                    title="تحديد وتفعيل الأحزاب تلقائياً بناءً على مسار التراكمي"
                  >
                    <RotateCw size={12} className="text-amber-700 shrink-0" />
                    <span>تحديد المراجعة تلقائياً</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleActivateAllBlocks}
                    className="flex-1 min-w-[90px] py-1.5 px-2 bg-white hover:bg-emerald-50 text-emerald-800 border border-emerald-300 rounded-lg text-[11px] font-black flex items-center justify-center gap-1.5 cursor-pointer transition-all shadow-2xs"
                    title="تفعيل جميع الأحزاب (كامل القرآن)"
                  >
                    <Zap size={12} className="text-amber-500 shrink-0" />
                    <span>تفعيل الكل</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleClearAllBlocks}
                    className="py-1.5 px-2.5 bg-white hover:bg-rose-50 text-rose-700 border border-rose-200 rounded-lg text-[11px] font-black flex items-center justify-center gap-1 cursor-pointer transition-all shadow-2xs shrink-0"
                    title="مسح وتفريغ كل الأحزاب"
                  >
                    <Trash2 size={12} className="text-rose-600 shrink-0" />
                    <span>مسح الكل</span>
                  </button>
                </div>
              </div>

              {/* Search / Filter input */}
              <div className="flex items-center gap-2">
                <div className="relative flex-1">
                  <Search size={13} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={searchReviewQuery}
                    onChange={(e) => setSearchReviewQuery(e.target.value)}
                    placeholder="ابحث عن حزب أو سورة لتفعيلها..."
                    className="w-full pl-3 pr-8 py-1.5 bg-white border border-indigo-200 rounded-xl text-xs font-bold text-slate-800 placeholder-slate-400 outline-none focus:ring-1 focus:ring-indigo-500"
                  />
                </div>
                {searchReviewQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchReviewQuery('')}
                    className="px-2.5 py-1.5 bg-white border border-slate-200 rounded-xl text-[10px] font-bold text-slate-600 hover:bg-slate-50 cursor-pointer"
                  >
                    مسح البحث
                  </button>
                )}
              </div>

              {/* Block Grid List */}
              <div className="max-h-72 overflow-y-auto space-y-2 p-1 bg-white/70 rounded-xl border border-indigo-100">
                {filteredReviewBlocks.length === 0 ? (
                  <div className="p-4 text-center text-xs text-slate-500 font-bold">
                    لا توجد أحزاب مطابقة لبحثك.
                  </div>
                ) : (
                  filteredReviewBlocks.map((block) => {
                    const isMastered = effectiveMasteredIds.includes(block.id);
                    const isCurrent = plan.currentReviewBlockId === block.id;

                    return (
                      <div
                        key={`review-block-${block.id}`}
                        className={`p-2.5 sm:p-3 rounded-xl border text-xs transition-all relative ${
                          isMastered
                            ? isCurrent
                              ? 'bg-emerald-50/90 border-emerald-400 shadow-2xs'
                              : 'bg-emerald-50/40 border-emerald-200'
                            : 'bg-white border-slate-200 opacity-75 hover:opacity-100 hover:border-slate-300'
                        }`}
                      >
                        {/* Top Row: Checkbox + Full Block Name + Top Corner Star Badge */}
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-2 min-w-0 flex-1">
                            <button
                              type="button"
                              onClick={() => handleToggleBlock(block.id)}
                              className={`w-5 h-5 rounded-md flex items-center justify-center cursor-pointer transition-all shrink-0 ${
                                isMastered
                                  ? 'bg-emerald-600 text-white shadow-2xs'
                                  : 'bg-slate-100 border border-slate-300 text-transparent hover:border-emerald-500'
                              }`}
                              title={isMastered ? 'حذف هذا الحزب من المراجعة' : 'إضافة هذا الحزب للمراجعة'}
                            >
                              <Check size={12} strokeWidth={3} />
                            </button>

                            <div className="min-w-0 flex-1">
                              <div className="flex items-baseline gap-1.5 flex-wrap">
                                <span className={`text-[11px] sm:text-xs font-black leading-snug ${isMastered ? 'text-emerald-950' : 'text-slate-800'}`}>
                                  {block.name}
                                </span>
                                <span className="text-[10px] text-slate-500 font-bold">
                                  ({block.totalPages} أوجه)
                                </span>
                              </div>
                            </div>
                          </div>

                          {/* Today's Turn Star Badge (Top Corner) */}
                          {isCurrent && (
                            <span className="shrink-0 text-[9px] bg-indigo-600 text-white font-black px-2 py-0.5 rounded-full flex items-center gap-1 shadow-2xs">
                              <span>⭐</span>
                              <span>دور اليوم</span>
                            </span>
                          )}
                        </div>

                        {/* Bottom Row: Status + Quick Action (Activate up to here) on the left */}
                        <div className="flex items-center justify-between pt-1.5 mt-1.5 border-t border-slate-100/90">
                          <span className={`text-[10px] font-bold ${isMastered ? 'text-emerald-700' : 'text-slate-400'}`}>
                            {isMastered ? '✓ مفعل بالمراجعة' : 'غير مفعل'}
                          </span>

                          <button
                            type="button"
                            onClick={() => handleActivateUpToBlock(block.id)}
                            className="px-2 py-0.5 rounded-md bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 text-[10px] font-bold flex items-center gap-1 cursor-pointer transition-all"
                            title="تفعيل هذا الحزب وجميع الأحزاب السابقة له في اتجاه السير تلقائياً"
                          >
                            <Zap size={10} className="text-amber-500" />
                            <span>تفعيل حتى هنا</span>
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          )}
        </div>
            </div>
          </div>
        )}
      </div>
      </div>

      {/* Subtle Crimson Screen-Edge Flash when user tries to leave/switch without saving */}
      <AnimatePresence>
        {isAlertShaking && hasUserModified && (
          <motion.div
            key={`unsaved-screen-pulse-${unsavedAlertTrigger}`}
            initial={{ opacity: 0.9 }}
            animate={{ opacity: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: prefersReducedMotion ? 0.25 : 0.72, ease: 'easeOut' }}
            className="pointer-events-none fixed inset-0 z-40 border-[3px] border-rose-500/80 shadow-[inset_0_0_52px_rgba(225,29,72,0.3)]"
            aria-hidden="true"
          />
        )}
      </AnimatePresence>

      {/* Main Bottom Save Action Bar (In Page Flow) */}
      {!hideSaveButton && onSave && (
        <div ref={mainSaveRef} className="pt-4 -mx-1 sm:-mx-2">
          <motion.div
            key={`docked-save-bar-${unsavedAlertTrigger}`}
            animate={
              isAlertShaking && hasUserModified && !prefersReducedMotion
                ? { x: [0, -10, 10, -8, 8, -4, 4, 0] }
                : { x: 0 }
            }
            transition={{ duration: 0.46, ease: 'easeInOut' }}
            className={`p-3 sm:p-3.5 backdrop-blur-md rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-colors duration-200 ${
              isAlertShaking && hasUserModified
                ? 'bg-rose-600 text-white border-2 border-rose-400 shadow-xl shadow-rose-600/35 ring-4 ring-rose-500/30'
                : showDiscardButton && hasUserModified
                  ? 'bg-rose-50/95 text-slate-900 border-2 border-rose-400 shadow-lg shadow-rose-500/15'
                  : 'bg-white/95 text-slate-900 border border-slate-200/90 shadow-md'
            }`}
          >
            <div className="flex items-center gap-2.5 min-w-0 flex-1">
              <div
                className={`p-2 rounded-xl shrink-0 transition-colors ${
                  isAlertShaking && hasUserModified
                    ? 'bg-white/20 text-white'
                    : showDiscardButton && hasUserModified
                      ? 'bg-rose-100 text-rose-600'
                      : 'bg-indigo-50 text-indigo-700'
                }`}
              >
                {showDiscardButton && hasUserModified ? (
                  <AlertTriangle size={18} />
                ) : (
                  <Compass size={18} />
                )}
              </div>
              <div className="min-w-0">
                {showDiscardButton && hasUserModified ? (
                  <>
                    <span
                      className={`text-xs font-black block truncate ${
                        isAlertShaking ? 'text-white' : 'text-rose-800'
                      }`}
                    >
                      احفظ أولاً — لديك تعديلات غير محفوظة!
                    </span>
                    <span
                      className={`text-[10px] font-bold block truncate ${
                        isAlertShaking ? 'text-rose-100' : 'text-rose-600'
                      }`}
                    >
                      {unsavedAlertMessage}
                    </span>
                  </>
                ) : (
                  <>
                    <span className="text-xs font-black text-slate-800 block truncate">
                      {studentName ? `خطة الطالب: ${studentName}` : 'خطة ومقرر الطالب'}
                    </span>
                    <span className="text-[10px] font-bold text-slate-500 block truncate">
                      {assignedTrackId === 'none' || !assignedTrackId
                        ? 'بدون مسار (مقرر مخصص حر)'
                        : `مسار الحلقة: ${circleTracks.find((t) => t.id === assignedTrackId)?.name || 'مسار محدد'}`}
                    </span>
                  </>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0 justify-end">
              {showDiscardButton && hasUserModified && onDiscard && (
                <motion.button
                  type="button"
                  disabled={isSaving}
                  onClick={onDiscard}
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  whileTap={{ scale: 0.96 }}
                  className={`flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl text-xs font-black transition-all cursor-pointer disabled:opacity-50 ${
                    isAlertShaking
                      ? 'bg-white/15 hover:bg-white/25 text-white border border-white/40'
                      : 'bg-white hover:bg-rose-100 text-rose-700 border border-rose-300 shadow-2xs'
                  }`}
                >
                  <RotateCcw size={14} />
                  <span>تجاهل التغييرات</span>
                </motion.button>
              )}

              <motion.button
                type="button"
                data-tour="curriculum-save-btn"
                disabled={isSaving}
                onClick={handleCommitSave}
                whileTap={{ scale: 0.96 }}
                className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-black shadow-md transition-all cursor-pointer ${
                  isSavedRecently
                    ? 'bg-emerald-600 text-white shadow-emerald-500/25 ring-2 ring-emerald-400'
                    : showDiscardButton && hasUserModified
                      ? 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-emerald-600/30 ring-2 ring-white/30 active:scale-95'
                      : 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-indigo-500/20 active:scale-95'
                } disabled:opacity-50`}
              >
                {isSavedRecently ? (
                  <>
                    <motion.div
                      initial={{ scale: 0, rotate: -45 }}
                      animate={{ scale: 1, rotate: 0 }}
                      transition={{ type: 'spring', damping: 10 }}
                    >
                      <CheckCircle2 size={16} className="text-white" />
                    </motion.div>
                    <span>تم حفظ المقرر بنجاح ✓</span>
                  </>
                ) : (
                  <>
                    <Save size={15} />
                    <span>{isSaving ? 'جارٍ الحفظ...' : 'حفظ المقرر'}</span>
                  </>
                )}
              </motion.button>
            </div>
          </motion.div>
        </div>
      )}

      {/* Floating Dynamic Save & Unsaved Alert Bar (Appears when changes exist AND main bottom bar is scrolled out of view) */}
      <AnimatePresence>
        {!hideSaveButton && onSave && !isMainSaveInView && hasUserModified && (
          <motion.div
            initial={{ opacity: 0, y: 30, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 30, scale: 0.9 }}
            transition={{ type: 'spring', damping: 20, stiffness: 260 }}
            className={
              showDiscardButton
                ? 'fixed bottom-24 sm:bottom-28 inset-x-3 sm:inset-x-auto sm:left-1/2 sm:-translate-x-1/2 z-50 flex justify-center pointer-events-none'
                : 'fixed bottom-24 sm:bottom-28 left-4 sm:left-8 z-50 flex items-center'
            }
          >
            {showDiscardButton ? (
              <motion.div
                key={`floating-alert-bar-${unsavedAlertTrigger}`}
                animate={
                  isAlertShaking && !prefersReducedMotion
                    ? { x: [0, -10, 10, -8, 8, -4, 4, 0] }
                    : { x: 0 }
                }
                transition={{ duration: 0.46, ease: 'easeInOut' }}
                role="alert"
                className={`pointer-events-auto w-full sm:w-auto max-w-xl px-3.5 py-2.5 sm:px-4 sm:py-3 rounded-2xl border-2 backdrop-blur-md shadow-2xl flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5 sm:gap-4 transition-colors duration-200 ${
                  isAlertShaking
                    ? 'bg-rose-600 text-white border-rose-300 shadow-rose-600/50 ring-4 ring-rose-500/35'
                    : 'bg-[#0F172A]/95 text-white border-rose-500 shadow-rose-600/30 ring-2 ring-rose-500/20'
                }`}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <div
                    className={`p-1.5 rounded-xl shrink-0 ${
                      isAlertShaking ? 'bg-white/20 text-white' : 'bg-rose-500/20 text-rose-400'
                    }`}
                  >
                    <AlertTriangle size={16} />
                  </div>
                  <div className="min-w-0 text-right">
                    <span className="text-xs font-black block leading-tight">
                      احفظ أولاً!
                    </span>
                    <span
                      className={`text-[11px] font-bold block truncate ${
                        isAlertShaking ? 'text-rose-100' : 'text-slate-300'
                      }`}
                    >
                      {unsavedAlertMessage}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0 justify-end">
                  {onDiscard && (
                    <motion.button
                      type="button"
                      disabled={isSaving}
                      onClick={onDiscard}
                      whileTap={{ scale: 0.95 }}
                      className={`flex-1 sm:flex-initial flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-black transition-all cursor-pointer disabled:opacity-50 ${
                        isAlertShaking
                          ? 'bg-white/15 hover:bg-white/25 text-white border border-white/40'
                          : 'bg-white/10 hover:bg-rose-500/25 text-rose-200 hover:text-white border border-rose-400/40'
                      }`}
                    >
                      <RotateCcw size={14} />
                      <span>تجاهل التغييرات</span>
                    </motion.button>
                  )}

                  <motion.button
                    type="button"
                    disabled={isSaving}
                    onClick={handleCommitSave}
                    whileHover={{ scale: 1.03 }}
                    whileTap={{ scale: 0.95 }}
                    className="flex-1 sm:flex-initial flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl text-xs font-black bg-emerald-600 hover:bg-emerald-500 text-white shadow-lg shadow-emerald-600/35 border border-emerald-400/50 transition-all cursor-pointer disabled:opacity-50"
                  >
                    <Save size={15} />
                    <span>{isSaving ? 'جارٍ الحفظ...' : 'حفظ المقرر'}</span>
                  </motion.button>
                </div>
              </motion.div>
            ) : (
              <motion.button
                type="button"
                disabled={isSaving}
                onClick={handleCommitSave}
                whileHover={{ scale: 1.04 }}
                whileTap={{ scale: 0.95 }}
                className={`flex items-center gap-2.5 px-5 py-3 rounded-2xl text-xs font-black shadow-2xl transition-all cursor-pointer border ${
                  isSavedRecently
                    ? 'bg-emerald-600 text-white border-emerald-400 shadow-emerald-600/40 ring-4 ring-emerald-400/30'
                    : 'bg-indigo-600 hover:bg-indigo-700 text-white border-indigo-400/40 shadow-indigo-600/40 ring-4 ring-indigo-500/20'
                } disabled:opacity-50 backdrop-blur-md`}
              >
                {isSavedRecently ? (
                  <>
                    <motion.div
                      initial={{ scale: 0, rotate: -45 }}
                      animate={{ scale: 1, rotate: 0 }}
                      transition={{ type: 'spring', damping: 10 }}
                    >
                      <CheckCircle2 size={18} className="text-white" />
                    </motion.div>
                    <span>تم حفظ المقرر بنجاح ✓</span>
                  </>
                ) : (
                  <>
                    <Save size={16} />
                    <span>{isSaving ? 'جارٍ الحفظ...' : 'حفظ المقرر'}</span>
                    <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                  </>
                )}
              </motion.button>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Floating Save Toast Notification */}
      <AnimatePresence>
        {isSavedRecently && (
          <motion.div
            initial={{ opacity: 0, y: 30, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 30, scale: 0.9 }}
            transition={{ duration: 0.25 }}
            className="fixed bottom-24 sm:bottom-28 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 bg-emerald-600 text-white font-black text-xs rounded-2xl shadow-2xl border border-emerald-400 flex items-center gap-2"
          >
            <Sparkles size={16} className="text-amber-300" />
            <span>تم حفظ وتحديث مقرر الطالب بنجاح! ✨</span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
