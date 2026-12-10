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
  getBlockById,
  getBlocksCoveredByRange,
  resolveCumulativeReviewStatus,
} from '../data/quranBlocks';
import { calculateLinesBetween, linesToPages } from "../core/engines/quran";
import { useCircleSettings } from '../context/CircleSettingsContext';

interface StudentSmartSetupProps {
  plan: StudentSmartPlan;
  onChange: (updatedPlan: StudentSmartPlan) => void;
  circleId?: string;
  studentName?: string;
  onSave?: (planToSave?: StudentSmartPlan) => void;
  isSaving?: boolean;
  hideSaveButton?: boolean;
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
  circleId,
  studentName,
  onSave,
  isSaving = false,
  hideSaveButton = false,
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
    if (plan.cumulativeGapDailyPagesDisplay !== undefined) return plan.cumulativeGapDailyPagesDisplay;
    const lines = plan.cumulativeGapDailyLines || 15;
    return Number((lines / 15).toFixed(2));
  });

  // Unit toggle state: 'pages' | 'lines'
  const [unit, setUnit] = useState<'pages' | 'lines'>(() => {
    if (plan.targetUnit) return plan.targetUnit;
    const lines = plan.targetLinesPerDay || 15;
    return lines % 15 === 0 || lines === 8 ? 'pages' : 'lines';
  });

  // Accordion open/collapse state for the 4 core sections
  const [openSections, setOpenSections] = useState<{
    track: boolean;
    memorization: boolean;
    cumulative: boolean;
    review: boolean;
  }>({
    track: true,
    memorization: true,
    cumulative: true,
    review: true,
  });

  const toggleSection = (key: 'track' | 'memorization' | 'cumulative' | 'review') => {
    setOpenSections((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const expandAll = () => {
    setOpenSections({ track: true, memorization: true, cumulative: true, review: true });
  };

  const collapseAll = () => {
    setOpenSections({ track: false, memorization: false, cumulative: false, review: false });
  };

  // State for temporary save animation and toast notification
  const [isSavedRecently, setIsSavedRecently] = useState(false);
  // Track if user has made any unsaved modifications
  const [hasUserModified, setHasUserModified] = useState(false);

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
    if (plan.targetPagesDisplay !== undefined) return plan.targetPagesDisplay;
    const lines = plan.targetLinesPerDay || 15;
    return Number((lines / 15).toFixed(2));
  });

  // Draft string states so mobile users can delete digits freely without the field snapping back to 1 while typing
  const [currentAyahDraft, setCurrentAyahDraft] = useState<string>(() =>
    String(plan.currentAyah || 1)
  );
  const [pagesDraft, setPagesDraft] = useState<string>(() =>
    String(
      plan.targetPagesDisplay !== undefined
        ? plan.targetPagesDisplay
        : Number(((plan.targetLinesPerDay || 15) / 15).toFixed(2))
    )
  );
  const [linesDraft, setLinesDraft] = useState<string>(() =>
    String(plan.targetLinesPerDay || 15)
  );
  const [cumStartAyahDraft, setCumStartAyahDraft] = useState<string>(() =>
    String(plan.cumulativeStartAyah || 1)
  );
  const [cumEndAyahDraft, setCumEndAyahDraft] = useState<string>(() =>
    String(plan.cumulativeTargetEndAyah || plan.cumulativeEndAyah || 40)
  );
  const [gapPagesDraft, setGapPagesDraft] = useState<string>(() =>
    String(
      plan.cumulativeGapDailyPagesDisplay !== undefined
        ? plan.cumulativeGapDailyPagesDisplay
        : Number(((plan.cumulativeGapDailyLines || 15) / 15).toFixed(2))
    )
  );
  const [gapLinesDraft, setGapLinesDraft] = useState<string>(() =>
    String(plan.cumulativeGapDailyLines || 15)
  );

  // Selected current surah meta
  const currentSurahMeta = useMemo(() => {
    return getSurahByNumber(plan.currentSurah || 78) || QURAN_SURAHS[77];
  }, [plan.currentSurah]);

  // Cumulative weak gap surahs meta
  const gapStartSurahMeta = useMemo(() => {
    return getSurahByNumber(plan.cumulativeStartSurah || 78) || QURAN_SURAHS[77];
  }, [plan.cumulativeStartSurah]);

  const gapEndSurahMeta = useMemo(() => {
    return getSurahByNumber(plan.cumulativeEndSurah || plan.currentSurah || 78) || QURAN_SURAHS[77];
  }, [plan.cumulativeEndSurah, plan.currentSurah]);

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

  // Unified reactive updater that preserves manual review selections and syncs cumulative positions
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
    
    // Preserve manually configured masteredReviewBlocks if user already set them
    const hasExistingMastered = merged.masteredReviewBlocks !== undefined && merged.masteredReviewBlocks !== null;
    const finalMastered = partial.masteredReviewBlocks !== undefined
      ? partial.masteredReviewBlocks
      : (hasExistingMastered ? merged.masteredReviewBlocks! : status.masteredReviewBlocks);

    const finalCurrentReviewBlockId = partial.currentReviewBlockId !== undefined
      ? partial.currentReviewBlockId
      : (merged.currentReviewBlockId || (finalMastered && finalMastered[0]) || undefined);

    const finalPlan: StudentSmartPlan = {
      ...merged,
      reviewDirection: status.direction,
      currentCumulativeBlockId: status.currentCumulativeBlockId,
      currentCumulativeBlockName: status.currentCumulativeBlockName,
      masteredReviewBlocks: finalMastered,
      currentReviewBlockId: finalCurrentReviewBlockId,
    };
    onChange(finalPlan);
  };

  // Initial sync check on mount only if properties are missing
  useEffect(() => {
    if (!plan.currentCumulativeBlockId || plan.masteredReviewBlocks === undefined || !plan.reviewDirection) {
      updatePlanAndSync({});
    }
  }, []);

  // Review block manager UI states
  const [searchReviewQuery, setSearchReviewQuery] = useState<string>('');
  const [showAllBlocksGrid, setShowAllBlocksGrid] = useState<boolean>(true);

  // 1. Auto-activate up to a specific block (including all prior blocks in track direction)
  const handleActivateUpToBlock = (targetBlockId: string) => {
    const targetIdx = reviewBlocks.findIndex((b) => b.id === targetBlockId);
    if (targetIdx !== -1) {
      const priorBlockIds = reviewBlocks.slice(0, targetIdx + 1).map((b) => b.id);
      const newMastered = Array.from(new Set([...(plan.masteredReviewBlocks || []), ...priorBlockIds]));
      updatePlanAndSync({
        masteredReviewBlocks: newMastered,
        currentReviewBlockId: targetBlockId,
      });
    }
  };

  // 2. Toggle a single block on or off freely
  const handleToggleBlock = (blockId: string) => {
    const currentMastered = plan.masteredReviewBlocks || [];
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
      if (!nextCurrentBlockId) {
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
      currentReviewBlockId: plan.currentReviewBlockId || allIds[0],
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

  // Calculated gap lines if in gap_bridging mode
  const gapCalculated = useMemo(() => {
    if (plan.cumulativeMode !== 'gap_bridging') return null;
    const s1 = plan.cumulativeStartSurah || 78;
    const a1 = plan.cumulativeStartAyah || 1;
    const s2 = plan.cumulativeEndSurah || plan.currentSurah || 78;
    const a2 = plan.cumulativeEndAyah || plan.currentAyah || 1;
    const dir = plan.cumulativeDirection || plan.memorizationDirection || 'forward';

    const lines = calculateLinesBetween(s1, a1, s2, a2);
    const pages = linesToPages(lines);
    const dailyP = plan.cumulativeGapDailyPagesDisplay || (plan.cumulativeGapDailyLines ? Number((plan.cumulativeGapDailyLines / 15).toFixed(2)) : 1);
    const estDays = Math.max(1, Math.ceil(pages / Math.max(0.2, dailyP)));

    return { lines, pages, dailyP, estDays };
  }, [
    plan.cumulativeMode,
    plan.cumulativeStartSurah,
    plan.cumulativeStartAyah,
    plan.cumulativeEndSurah,
    plan.cumulativeEndAyah,
    plan.cumulativeDirection,
    plan.memorizationDirection,
    plan.cumulativeGapDailyLines,
    plan.cumulativeGapDailyPagesDisplay,
  ]);

  // Handle Gap Pages Input Change (allows empty/free typing; clamps underlying plan to >= 1)
  const handleGapPagesInputChange = (rawText: string) => {
    setGapPagesDraft(rawText);
    setHasUserModified(true);
    const parsed = parseFloat(rawText);
    const safePages = Number.isFinite(parsed) && parsed >= 1 ? parsed : 1;
    setGapPagesInput(safePages);
    const computedLines = Math.max(1, Math.round(safePages * 15));
    setGapLinesDraft(String(computedLines));
    updatePlanAndSync({
      cumulativeGapDailyLines: computedLines,
      cumulativeGapDailyUnit: 'pages',
      cumulativeGapDailyPagesDisplay: safePages,
      cumulativeCurrentEndSurah: undefined,
      cumulativeCurrentEndAyah: undefined,
      customCumulativeSegment: undefined,
    });
  };

  // Handle Gap Lines Input Change (allows empty/free typing; clamps underlying plan to >= 1)
  const handleGapLinesInputChange = (rawText: string) => {
    setGapLinesDraft(rawText);
    setHasUserModified(true);
    const parsed = parseInt(rawText, 10);
    const safeLines = Number.isFinite(parsed) && parsed >= 1 ? parsed : 1;
    const equivPages = Number((safeLines / 15).toFixed(2));
    setGapPagesInput(equivPages);
    setGapPagesDraft(String(equivPages));
    updatePlanAndSync({
      cumulativeGapDailyLines: safeLines,
      cumulativeGapDailyUnit: 'lines',
      cumulativeGapDailyPagesDisplay: equivPages,
      cumulativeCurrentEndSurah: undefined,
      cumulativeCurrentEndAyah: undefined,
      customCumulativeSegment: undefined,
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
      const pVal = Number((found.linesPerDay / 15).toFixed(2));
      const dir = found.defaultDirection || 'forward';
      const cumLines = found.cumulativeDailyLines || found.linesPerDay;
      const cumPages = found.cumulativeDailyPages !== undefined ? found.cumulativeDailyPages : Number((cumLines / 15).toFixed(2));
      const cumUnit = found.cumulativeUnit || 'pages';

      setPagesInput(pVal);
      setPagesDraft(String(pVal));
      setLinesDraft(String(found.linesPerDay));
      setGapPagesInput(cumPages);
      setGapPagesDraft(String(cumPages));
      setGapLinesDraft(String(cumLines));
      setGapUnit(cumUnit);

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
        cumulativeDirection: dir,
        reviewDirection: dir,
        cumulativeCurrentEndSurah: undefined,
        cumulativeCurrentEndAyah: undefined,
        customMemorizationSegment: undefined,
        customCumulativeSegment: undefined,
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

  // Handle Pages Input Change (allows empty/free typing; clamps underlying plan to >= 1)
  const handlePagesInputChange = (rawText: string) => {
    setPagesDraft(rawText);
    setHasUserModified(true);
    const parsed = parseFloat(rawText);
    const safePages = Number.isFinite(parsed) && parsed >= 1 ? parsed : 1;
    setPagesInput(safePages);
    const computedLines = Math.max(1, Math.round(safePages * 15));
    setLinesDraft(String(computedLines));
    updatePlanAndSync({
      targetLinesPerDay: computedLines,
      targetUnit: 'pages',
      targetPagesDisplay: safePages,
      customTarget: {
        isCustom: true,
        targetLinesPerDay: computedLines,
      },
    });
  };

  // Handle Lines Input Change (allows empty/free typing; clamps underlying plan to >= 1)
  const handleLinesInputChange = (rawText: string) => {
    setLinesDraft(rawText);
    setHasUserModified(true);
    const parsed = parseInt(rawText, 10);
    const safeLines = Number.isFinite(parsed) && parsed >= 1 ? parsed : 1;
    const equivPages = Number((safeLines / 15).toFixed(2));
    setPagesInput(equivPages);
    setPagesDraft(String(equivPages));
    updatePlanAndSync({
      targetLinesPerDay: safeLines,
      targetUnit: 'lines',
      targetPagesDisplay: equivPages,
      customTarget: {
        isCustom: true,
        targetLinesPerDay: safeLines,
      },
    });
  };

  // Normalize all numeric draft fields on Save (any value < 1 or empty is automatically adjusted to 1)
  const handleCommitSave = () => {
    const rawCurAyah = parseInt(currentAyahDraft, 10);
    const safeCurAyah = Math.min(
      currentSurahMeta.numberOfAyahs,
      Math.max(1, Number.isFinite(rawCurAyah) && rawCurAyah >= 1 ? rawCurAyah : 1)
    );
    setCurrentAyahDraft(String(safeCurAyah));

    let safeMemLines = plan.targetLinesPerDay || 15;
    let safeMemPages = pagesInput;
    if (unit === 'pages') {
      const rawP = parseFloat(pagesDraft);
      safeMemPages = Number.isFinite(rawP) && rawP >= 1 ? rawP : 1;
      safeMemLines = Math.max(1, Math.round(safeMemPages * 15));
      setPagesInput(safeMemPages);
      setPagesDraft(String(safeMemPages));
      setLinesDraft(String(safeMemLines));
    } else {
      const rawL = parseInt(linesDraft, 10);
      safeMemLines = Number.isFinite(rawL) && rawL >= 1 ? rawL : 1;
      safeMemPages = Number((safeMemLines / 15).toFixed(2));
      setPagesInput(safeMemPages);
      setLinesDraft(String(safeMemLines));
      setPagesDraft(String(safeMemPages));
    }

    const rawCumStartAyah = parseInt(cumStartAyahDraft, 10);
    const safeCumStartAyah = Math.min(
      gapStartSurahMeta.numberOfAyahs,
      Math.max(1, Number.isFinite(rawCumStartAyah) && rawCumStartAyah >= 1 ? rawCumStartAyah : 1)
    );
    setCumStartAyahDraft(String(safeCumStartAyah));

    const rawCumEndAyah = parseInt(cumEndAyahDraft, 10);
    const safeCumEndAyah = Math.min(
      gapEndSurahMeta.numberOfAyahs,
      Math.max(1, Number.isFinite(rawCumEndAyah) && rawCumEndAyah >= 1 ? rawCumEndAyah : 1)
    );
    setCumEndAyahDraft(String(safeCumEndAyah));

    let safeGapLines = plan.cumulativeGapDailyLines || 15;
    let safeGapPages = gapPagesInput;
    if (gapUnit === 'pages') {
      const rawGapP = parseFloat(gapPagesDraft);
      safeGapPages = Number.isFinite(rawGapP) && rawGapP >= 1 ? rawGapP : 1;
      safeGapLines = Math.max(1, Math.round(safeGapPages * 15));
      setGapPagesInput(safeGapPages);
      setGapPagesDraft(String(safeGapPages));
      setGapLinesDraft(String(safeGapLines));
    } else {
      const rawGapL = parseInt(gapLinesDraft, 10);
      safeGapLines = Number.isFinite(rawGapL) && rawGapL >= 1 ? rawGapL : 1;
      safeGapPages = Number((safeGapLines / 15).toFixed(2));
      setGapPagesInput(safeGapPages);
      setGapLinesDraft(String(safeGapLines));
      setGapPagesDraft(String(safeGapPages));
    }

    const normalizedPlan: StudentSmartPlan = {
      ...plan,
      currentAyah: safeCurAyah,
      targetLinesPerDay: safeMemLines,
      targetUnit: unit,
      targetPagesDisplay: safeMemPages,
      cumulativeStartAyah: safeCumStartAyah,
      ...(plan.cumulativeHasTargetEnd
        ? {
            cumulativeEndAyah: safeCumEndAyah,
            cumulativeTargetEndAyah: safeCumEndAyah,
          }
        : {}),
      cumulativeGapDailyLines: safeGapLines,
      cumulativeGapDailyUnit: gapUnit,
      cumulativeGapDailyPagesDisplay: safeGapPages,
      customTarget: plan.customTarget?.isCustom
        ? {
            isCustom: true,
            targetLinesPerDay: safeMemLines,
          }
        : plan.customTarget,
    };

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
      {/* SECTION 2: إعداد مقرر الحفظ                                              */}
      {/* ========================================================================= */}
      <div className={`bg-white rounded-2xl border shadow-2xs overflow-hidden transition-all ${
        plan.enableMemorization === false
          ? 'border-slate-300 opacity-90'
          : 'border-emerald-200/90'
      }`}>
        {/* Accordion Header */}
        <div className={`w-full p-3.5 sm:p-4 flex items-center justify-between gap-3 text-right transition-colors ${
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
        <div className="p-3 rounded-xl bg-emerald-50/50 border border-emerald-100/90 space-y-1.5">
          <div className="flex items-center justify-between">
            <label className="text-xs font-black text-slate-800">
              اتجاه مسار الحفظ
            </label>

            {/* Small Segmented Switch */}
            <div className="flex items-center bg-white p-0.5 rounded-lg border border-emerald-200 text-xs font-black">
              <button
                type="button"
                onClick={() =>
                  updatePlanAndSync({
                    memorizationDirection: 'forward',
                    cumulativeDirection: 'forward',
                    reviewDirection: 'forward',
                  })
                }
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
                  const nextSurah = plan.currentSurah === 1 ? 78 : (plan.currentSurah || 78);
                  updatePlanAndSync({
                    memorizationDirection: 'backward',
                    cumulativeDirection: 'backward',
                    reviewDirection: 'backward',
                    currentSurah: nextSurah,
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

        {/* Starting Seed Surah & Ayah */}
        <div className="flex items-center gap-2.5">
          <div className="flex-1 min-w-0">
            <label className="block text-xs font-black text-slate-700 mb-1.5">
              السورة الحالية (التي يقف عليها الطالب) <span className="text-rose-500">*</span>
            </label>
            <div className="relative">
              <select
                className="w-full px-3 py-2 text-xs font-black bg-slate-50 border border-slate-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-emerald-500 text-slate-800"
                value={plan.currentSurah || 78}
                onChange={(e) => {
                  const sNum = parseInt(e.target.value) || 1;
                  setCurrentAyahDraft('1');
                  updatePlanAndSync({
                    currentSurah: sNum,
                    currentAyah: 1, // Reset to 1 when changing surah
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

          <div className="w-24 shrink-0">
            <label className="block text-xs font-black text-slate-700 mb-1.5 text-center">
              الآية <span className="text-rose-500">*</span>
            </label>
            <input
              type="number"
              inputMode="numeric"
              className="w-full px-2 py-2 text-xs font-black bg-slate-50 border border-slate-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-emerald-500 text-slate-800 text-center"
              value={currentAyahDraft}
              onChange={(e) => {
                const raw = e.target.value;
                setCurrentAyahDraft(raw);
                setHasUserModified(true);
                const parsed = parseInt(raw, 10);
                const aNum = Math.min(
                  currentSurahMeta.numberOfAyahs,
                  Math.max(1, Number.isFinite(parsed) && parsed >= 1 ? parsed : 1)
                );
                updatePlanAndSync({
                  currentAyah: aNum,
                });
              }}
            />
          </div>
        </div>

        {/* Daily Memorization Target Input (Unit Toggle: [ أسطر | أوجه ]) */}
        <div className="p-3 rounded-xl bg-emerald-50/50 border border-emerald-100/90 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-black text-slate-800">
              مقدار الحفظ اليومي
            </span>

            {/* Small Toggle unit: [ أوجه | أسطر ] */}
            <div className="flex items-center bg-white p-0.5 rounded-lg border border-emerald-200 text-xs font-black">
              <button
                type="button"
                onClick={() => {
                  setUnit('pages');
                  setPagesDraft(String(pagesInput));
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
                  setUnit('lines');
                  setLinesDraft(String(plan.targetLinesPerDay || 15));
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

          {unit === 'pages' ? (
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  step="any"
                  inputMode="decimal"
                  className="w-24 px-2.5 py-1.5 text-xs font-black bg-white border border-emerald-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-emerald-500 text-center"
                  value={pagesDraft}
                  onChange={(e) => handlePagesInputChange(e.target.value)}
                />
                <span className="text-xs font-black text-emerald-950">وجه يومياً</span>
              </div>
              <p className="text-[11px] font-bold text-emerald-800 pt-0.5">
                💡 يعادل تقريباً: <strong className="font-black text-emerald-950">{plan.targetLinesPerDay || Math.round(pagesInput * 15)} سطراً</strong>
              </p>
            </div>
          ) : (
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  inputMode="numeric"
                  className="w-24 px-2.5 py-1.5 text-xs font-black bg-white border border-emerald-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-emerald-500 text-center"
                  value={linesDraft}
                  onChange={(e) => handleLinesInputChange(e.target.value)}
                />
                <span className="text-xs font-black text-emerald-950">سطراً يومياً</span>
              </div>
              <p className="text-[11px] font-bold text-emerald-800 pt-0.5">
                💡 يعادل تقريباً: <strong className="font-black text-emerald-950">{((plan.targetLinesPerDay || 15) / 15).toFixed(2)} وجه</strong>
              </p>
            </div>
          )}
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
        <div className={`w-full p-3.5 sm:p-4 flex items-center justify-between gap-3 text-right transition-colors ${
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
                      {plan.cumulativeHasTargetEnd ? 'سد فجوة ضعف' : 'تراكمي مستمر'}
                    </span>
                    <span className="text-[10px] font-black px-2 py-0.5 rounded-md bg-amber-100/70 text-amber-950 border border-amber-200">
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
        <div className="p-3 rounded-xl bg-amber-50/50 border border-amber-200/90 space-y-1.5">
          <div className="flex items-center justify-between">
            <label className="text-xs font-black text-slate-800">
              اتجاه مسار التراكمي
            </label>

            {/* Small Segmented Switch */}
            <div className="flex items-center bg-white p-0.5 rounded-lg border border-amber-300 text-xs font-black">
              <button
                type="button"
                onClick={() =>
                  updatePlanAndSync({
                    cumulativeDirection: 'forward',
                    reviewDirection: 'forward',
                    customCumulativeSegment: undefined,
                  })
                }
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
                onClick={() =>
                  updatePlanAndSync({
                    cumulativeDirection: 'backward',
                    reviewDirection: 'backward',
                    customCumulativeSegment: undefined,
                  })
                }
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

        {/* Mode Selector: Open Continuous vs Target Milestone */}
        <div className="p-3 bg-amber-50/50 rounded-xl border border-amber-200/90 space-y-2">
          <label className="block text-xs font-black text-slate-800">
            طبيعة مسار التراكمي
          </label>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() =>
                onChange({
                  ...plan,
                  cumulativeHasTargetEnd: false,
                  cumulativeFinished: false,
                  customCumulativeSegment: undefined,
                })
              }
              className={`p-2.5 rounded-xl border text-right transition-all cursor-pointer ${
                !plan.cumulativeHasTargetEnd
                  ? 'bg-amber-600 text-white border-amber-600 shadow-xs'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
              }`}
            >
              <div className="flex items-center justify-between mb-1">
                <span className="text-xs font-black">تراكمي مستمر وتلقائي (مفتوح)</span>
                <span className="text-xs">🔄</span>
              </div>
              <p className={`text-[10px] leading-tight ${!plan.cumulativeHasTargetEnd ? 'text-amber-100' : 'text-slate-500'}`}>
                يتراكم كل 10 أوجه (حزب) ويرحلها للمراجعة تلقائياً ويواصل للحزب التالي.
              </p>
            </button>

            <button
              type="button"
              onClick={() =>
                onChange({
                  ...plan,
                  cumulativeHasTargetEnd: true,
                  cumulativeTargetEndSurah: plan.cumulativeTargetEndSurah || plan.cumulativeEndSurah || (plan.cumulativeDirection === 'forward' ? 114 : 78),
                  cumulativeTargetEndAyah: plan.cumulativeTargetEndAyah || plan.cumulativeEndAyah || (plan.cumulativeDirection === 'forward' ? 6 : 40),
                  cumulativeFinished: false,
                  customCumulativeSegment: undefined,
                })
              }
              className={`p-2.5 rounded-xl border text-right transition-all cursor-pointer ${
                plan.cumulativeHasTargetEnd
                  ? 'bg-amber-600 text-white border-amber-600 shadow-xs'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
              }`}
            >
              <div className="flex items-center justify-between mb-1">
                <span className="text-xs font-black">سد فجوة ضعف محددة (محطة توقف)</span>
                <span className="text-xs">🎯</span>
              </div>
              <p className={`text-[10px] leading-tight ${plan.cumulativeHasTargetEnd ? 'text-amber-100' : 'text-slate-500'}`}>
                يتوقف المسار فور الوصول للهدف المحدد ويعلن إنجاز الفجوة ويرحلها للمراجعة.
              </p>
            </button>
          </div>
        </div>

        {/* Range Inputs: From (Start of cycle) To (Target/End of gap) */}
        <div className="p-4 bg-amber-50/60 rounded-xl border border-amber-200 space-y-3">
          <div className="flex items-center gap-1.5 text-xs font-black text-amber-900">
            <ArrowRightLeft size={15} />
            <span>{plan.cumulativeHasTargetEnd ? 'نطاق الفجوة المحددة:' : 'نقطة انطلاق التراكمي:'}</span>
          </div>

          <div className={`grid grid-cols-1 ${plan.cumulativeHasTargetEnd ? 'sm:grid-cols-2' : ''} gap-3`}>
            {/* From Surah & Ayah */}
            <div className="space-y-2 p-2.5 bg-white rounded-xl border border-amber-200">
              <span className="text-[11px] font-black text-amber-800 block">من (نقطة بدء التراكمي):</span>
              <div className="flex items-center gap-2">
                <div className="flex-1 min-w-0">
                  <label className="block text-[10px] text-slate-500 font-bold mb-1">السورة</label>
                  <select
                    className="w-full px-2.5 py-1.5 text-xs font-bold bg-slate-50 border border-slate-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-amber-500 text-slate-800"
                    value={plan.cumulativeStartSurah || (plan.cumulativeDirection === 'forward' ? 1 : 114)}
                    onChange={(e) => {
                      const newS = parseInt(e.target.value) || 1;
                      const endS = plan.cumulativeEndSurah || 78;
                      const cumDir = plan.cumulativeHasTargetEnd ? (newS > endS ? 'backward' : 'forward') : (plan.cumulativeDirection || plan.memorizationDirection || 'forward');
                      updatePlanAndSync({
                        cumulativeMode: 'gap_bridging',
                        cumulativeStartSurah: newS,
                        cumulativeDirection: cumDir,
                        cumulativeCurrentEndSurah: undefined,
                        cumulativeCurrentEndAyah: undefined,
                        customCumulativeSegment: undefined,
                        cumulativeFinished: false,
                      });
                    }}
                  >
                    {QURAN_SURAHS.map((s) => (
                      <option key={`gap-from-${s.number}`} value={s.number}>
                        {s.number}. {s.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="w-20 shrink-0">
                  <label className="block text-[10px] text-slate-500 font-bold mb-1 text-center">الآية</label>
                  <input
                    type="number"
                    inputMode="numeric"
                    className="w-full px-2 py-1.5 text-xs font-bold bg-slate-50 border border-slate-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-amber-500 text-slate-800 text-center"
                    value={cumStartAyahDraft}
                    onChange={(e) => {
                      const raw = e.target.value;
                      setCumStartAyahDraft(raw);
                      setHasUserModified(true);
                      const parsed = parseInt(raw, 10);
                      const newA = Math.min(
                        gapStartSurahMeta.numberOfAyahs,
                        Math.max(1, Number.isFinite(parsed) && parsed >= 1 ? parsed : 1)
                      );
                      updatePlanAndSync({
                        cumulativeMode: 'gap_bridging',
                        cumulativeStartAyah: newA,
                        cumulativeCurrentEndSurah: undefined,
                        cumulativeCurrentEndAyah: undefined,
                        customCumulativeSegment: undefined,
                        cumulativeFinished: false,
                      });
                    }}
                  />
                </div>
              </div>
            </div>

            {/* To Surah & Ayah (only if target milestone mode is enabled) */}
            {plan.cumulativeHasTargetEnd && (
              <div className="space-y-2 p-2.5 bg-white rounded-xl border border-amber-200">
                <span className="text-[11px] font-black text-amber-800 block">إلى (نهاية الفجوة/محطة التوقف):</span>
                <div className="flex items-center gap-2">
                  <div className="flex-1 min-w-0">
                    <label className="block text-[10px] text-slate-500 font-bold mb-1">السورة</label>
                    <select
                      className="w-full px-2.5 py-1.5 text-xs font-bold bg-slate-50 border border-slate-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-amber-500 text-slate-800"
                      value={plan.cumulativeTargetEndSurah || plan.cumulativeEndSurah || 78}
                      onChange={(e) => {
                        const newEndS = parseInt(e.target.value) || 1;
                        const startS = plan.cumulativeStartSurah || 114;
                        updatePlanAndSync({
                          cumulativeMode: 'gap_bridging',
                          cumulativeEndSurah: newEndS,
                          cumulativeTargetEndSurah: newEndS,
                          cumulativeDirection: startS > newEndS ? 'backward' : 'forward',
                          customCumulativeSegment: undefined,
                          cumulativeFinished: false,
                        });
                      }}
                    >
                      {QURAN_SURAHS.map((s) => (
                        <option key={`gap-to-${s.number}`} value={s.number}>
                          {s.number}. {s.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="w-20 shrink-0">
                    <label className="block text-[10px] text-slate-500 font-bold mb-1 text-center">الآية</label>
                    <input
                      type="number"
                      inputMode="numeric"
                      className="w-full px-2 py-1.5 text-xs font-bold bg-slate-50 border border-slate-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-amber-500 text-slate-800 text-center"
                      value={cumEndAyahDraft}
                      onChange={(e) => {
                        const raw = e.target.value;
                        setCumEndAyahDraft(raw);
                        setHasUserModified(true);
                        const parsed = parseInt(raw, 10);
                        const newEndA = Math.min(
                          gapEndSurahMeta.numberOfAyahs,
                          Math.max(1, Number.isFinite(parsed) && parsed >= 1 ? parsed : 1)
                        );
                        updatePlanAndSync({
                          cumulativeMode: 'gap_bridging',
                          cumulativeEndAyah: newEndA,
                          cumulativeTargetEndAyah: newEndA,
                          customCumulativeSegment: undefined,
                          cumulativeFinished: false,
                        });
                      }}
                    />
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Daily Gap Recitation Quota (مقدار التراكمي اليومي) */}
          <div className="p-3 bg-white rounded-xl border border-amber-200/90 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-black text-slate-800">
                مقدار التراكمي اليومي
              </span>

              {/* Small Toggle unit: [ أوجه | أسطر ] */}
              <div className="flex items-center bg-amber-50 p-0.5 rounded-lg border border-amber-300 text-xs font-black">
                <button
                  type="button"
                  onClick={() => {
                    setGapUnit('pages');
                    setGapPagesDraft(String(gapPagesInput));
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
                    setGapUnit('lines');
                    setGapLinesDraft(String(plan.cumulativeGapDailyLines || 15));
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

            {gapUnit === 'pages' ? (
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    step="any"
                    inputMode="decimal"
                    className="w-24 px-2.5 py-1.5 text-xs font-black bg-slate-50 border border-amber-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-amber-500 text-center"
                    value={gapPagesDraft}
                    onChange={(e) => handleGapPagesInputChange(e.target.value)}
                  />
                  <span className="text-xs font-black text-amber-950">وجه يومياً</span>
                </div>
                <p className="text-[11px] font-bold text-amber-900 pt-0.5">
                  💡 يعادل تقريباً: <strong className="font-black text-amber-950">{plan.cumulativeGapDailyLines || Math.round(gapPagesInput * 15)} سطراً</strong>
                </p>
              </div>
            ) : (
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    inputMode="numeric"
                    className="w-24 px-2.5 py-1.5 text-xs font-black bg-slate-50 border border-amber-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-amber-500 text-center"
                    value={gapLinesDraft}
                    onChange={(e) => handleGapLinesInputChange(e.target.value)}
                  />
                  <span className="text-xs font-black text-amber-950">سطراً يومياً</span>
                </div>
                <p className="text-[11px] font-bold text-amber-900 pt-0.5">
                  💡 يعادل تقريباً: <strong className="font-black text-amber-950">{((plan.cumulativeGapDailyLines || 15) / 15).toFixed(2)} وجه</strong>
                </p>
              </div>
            )}
          </div>

          {gapCalculated && (
            <div className="text-[11px] font-bold text-amber-950 bg-white/95 p-3 rounded-xl border border-amber-300 space-y-1.5">
              <div className="flex items-center justify-between">
                <span>إجمالي نطاق التراكمي:</span>
                <span className="font-black text-amber-900">
                  {gapUnit === 'pages' ? `${gapCalculated.pages} وجه` : `${gapCalculated.lines} سطر`}
                </span>
              </div>
              <div className="flex items-center justify-between text-amber-900">
                <span>المقدار:</span>
                <span className="font-black text-emerald-800">
                  {gapUnit === 'pages' ? `${gapPagesInput} وجه يومياً` : `${plan.cumulativeGapDailyLines || 15} سطر يومياً`}
                </span>
              </div>
              <div className="flex items-center justify-between text-indigo-950 pt-1 border-t border-amber-100">
                <span>مدة الانتهاء المتوقعة:</span>
                <span className="font-black bg-amber-100 text-amber-900 px-2 py-0.5 rounded-md">
                  📅 قرابة {gapCalculated.estDays} يوماً
                </span>
              </div>
            </div>
          )}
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
        <div className={`w-full p-3.5 sm:p-4 flex items-center justify-between gap-3 text-right transition-colors ${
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
                      cumulativeReviewStatus.isReviewActive
                        ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                        : 'bg-slate-100 text-slate-600 border-slate-200'
                    }`}>
                      {cumulativeReviewStatus.isReviewActive ? `${cumulativeReviewStatus.masteredReviewBlocks.length} أحزاب مفعلة` : 'مقفلة مؤقتاً 🔒'}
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
          <div>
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
          <div>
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

        {/* Mastered / Unlocked Ahzab Manager for Old Review */}
        <div className="p-3.5 sm:p-4 bg-indigo-50/60 rounded-2xl border border-indigo-200 space-y-3">
          <div className="space-y-2 border-b border-indigo-100 pb-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 min-w-0">
                <CheckCircle2 size={16} className="text-emerald-600 shrink-0" />
                <span className="text-xs font-black text-indigo-950 truncate">
                  الأحزاب المعتمدة للمراجعة القديمة
                </span>
              </div>

              <span className="text-[10px] bg-emerald-100 text-emerald-800 border border-emerald-300 px-2 py-0.5 rounded-md font-black shrink-0">
                {(plan.masteredReviewBlocks || []).length} من أصل {reviewBlocks.length} حزباً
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
                const isMastered = (plan.masteredReviewBlocks || []).includes(block.id);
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

          <p className="text-[10px] text-indigo-900/80 font-bold leading-relaxed">
            💡 <strong>ميزة التفعيل الذكي:</strong> عند الضغط على <code>تفعيل حتى هنا ⚡</code> لأي حزب (مثل: المرسلات إلى الجن)، سيقوم النظام تلقائياً بتفعيل كافة الأحزاب السابقة له في مسار السير (مثل: الناس للأعلى، والطارق للنبأ).
          </p>
        </div>

        {/* Current Review Block (Where the student begins rotation) */}
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="text-xs font-black text-slate-700">
              نقطة بداية دوران المراجعة (الحزب الذي عليه الدور اليوم) <span className="text-rose-500">*</span>
            </label>
            <span className="text-[10px] font-bold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded-md border border-indigo-100">
              {cumulativeReviewStatus.direction === 'backward' ? 'الكتل مرتبة تنازلياً بدءاً من جزء عمّ 🔽' : 'الكتل مرتبة تصاعدياً بدءاً من جزء الم 🔼'}
            </span>
          </div>
          <div className="relative">
            <select
              className="w-full px-3.5 py-2.5 text-xs font-black bg-slate-50 border border-slate-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-indigo-500 text-slate-800"
              value={cumulativeReviewStatus.isReviewActive ? (plan.currentReviewBlockId && cumulativeReviewStatus.masteredReviewBlocks.includes(plan.currentReviewBlockId) ? plan.currentReviewBlockId : cumulativeReviewStatus.masteredReviewBlocks[0] || '') : ''}
              onChange={(e) => {
                const val = e.target.value;
                if (!val) {
                  updatePlanAndSync({
                    currentReviewBlockId: undefined,
                  });
                  return;
                }
                const targetIdx = reviewBlocks.findIndex((b) => b.id === val);
                if (targetIdx !== -1) {
                  const priorIds = reviewBlocks.slice(0, targetIdx + 1).map((b) => b.id);
                  const updatedMastered = Array.from(new Set([...cumulativeReviewStatus.masteredReviewBlocks, ...priorIds]));
                  updatePlanAndSync({
                    currentReviewBlockId: val,
                    masteredReviewBlocks: updatedMastered,
                  });
                } else {
                  updatePlanAndSync({
                    currentReviewBlockId: val,
                  });
                }
              }}
            >
              {cumulativeReviewStatus.masteredReviewBlocks.length === 0 && (
                <option value="">
                  🔒 مقفلة تلقائياً (ما في مراجعة - الطالب لا يزال بالحزب الأول للتراكمي)
                </option>
              )}
              {reviewBlocks.map((b) => {
                const isMastered = cumulativeReviewStatus.masteredReviewBlocks.includes(b.id);
                return (
                  <option key={b.id} value={b.id}>
                    {isMastered ? '✓ ' : ''}{b.name} ({b.totalPages} أوجه){!isMastered ? ' (مغلق - سيُفتح تلقائياً فور وصول التراكمي)' : ''}
                  </option>
                );
              })}
            </select>
          </div>
          <p className="text-[10px] text-slate-500 font-bold mt-1.5">
            ✨ يطبق نظام الدوران التلقائي: عند اختيارك لحزب معين (مثلاً: المرسلات إلى الجن)، سيتم تفعيله تلقائياً مع كافة الأحزاب السابقة له، وستدور المراجعة يومياً بين هذه الأحزاب المعتمدة فقط.
          </p>
        </div>
            </div>
          </div>
        )}
      </div>

      {/* Main Bottom Save Action Bar (In Page Flow) */}
      {!hideSaveButton && onSave && (
        <div ref={mainSaveRef} className="pt-4 -mx-1 sm:-mx-2">
          <div className="p-3 sm:p-3.5 bg-white/95 backdrop-blur-md border border-slate-200/90 shadow-md rounded-2xl flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0 flex-1">
              <div className="p-2 rounded-xl bg-indigo-50 text-indigo-700 shrink-0">
                <Compass size={18} />
              </div>
              <div className="min-w-0">
                <span className="text-xs font-black text-slate-800 block truncate">
                  {studentName ? `خطة الطالب: ${studentName}` : 'خطة ومقرر الطالب'}
                </span>
                <span className="text-[10px] font-bold text-slate-500 block truncate">
                  {assignedTrackId === 'none' || !assignedTrackId
                    ? 'بدون مسار (مقرر مخصص حر)'
                    : `مسار الحلقة: ${circleTracks.find((t) => t.id === assignedTrackId)?.name || 'مسار محدد'}`}
                </span>
              </div>
            </div>

            <motion.button
              type="button"
              disabled={isSaving}
              onClick={handleCommitSave}
              whileTap={{ scale: 0.96 }}
              className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-black shadow-md transition-all cursor-pointer ${
                isSavedRecently
                  ? 'bg-emerald-600 text-white shadow-emerald-500/25 ring-2 ring-emerald-400'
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
        </div>
      )}

      {/* Floating Dynamic Save Button (Appears ONLY when changes were made AND main button is scrolled out of view) */}
      <AnimatePresence>
        {!hideSaveButton && onSave && !isMainSaveInView && hasUserModified && (
          <motion.div
            initial={{ opacity: 0, y: 30, scale: 0.85 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 30, scale: 0.85 }}
            transition={{ type: 'spring', damping: 18, stiffness: 220 }}
            className="fixed bottom-24 sm:bottom-28 left-4 sm:left-8 z-50 flex items-center shadow-2xl"
          >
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
