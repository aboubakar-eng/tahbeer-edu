import React, { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ArrowLeft, Minus, Plus, X } from 'lucide-react';
import { TOUR_TIMINGS } from '../tourConfig';
import { TahbeerStarMark, TourTypewriterText } from './TahbeerStarMark';
import {
  CoachmarkLayout,
  StarFlightState,
  TourGuidedEyePath,
  TourHoleRect,
  computeCoachmarkLayout,
  resolveCoachmarkWidth,
} from './TourGuidePath';

export interface SpotlightStepPresentation {
  stepKey: string;
  /** CSS selectors in priority order (first visible matching element wins) */
  selectors: string[];
  /** Display centered coachmark over a soft dim backdrop without spotlighting any specific element */
  noSpotlight?: boolean;
  /** Optional scroll container selector for nested scrollable panes (e.g. SmartTrackingSession) */
  scrollContainerSelector?: string;
  /** Short clear title/copy displayed to the teacher */
  message: string;
  /** Optional supporting subtext */
  subtext?: string;
  /** Animate the main message with a smooth calming typewriter effect */
  typewriterMessage?: boolean;
  /** Show a subtle guiding star indicator for calm automated navigation */
  isAutopilotStep?: boolean;
  /** Allow the teacher to click directly on the highlighted real element */
  allowTargetClick: boolean;
  /** Apply refined golden breathing halo on the overlay frame (real target stays 100% unscaled & crisp) */
  emphasizeTarget?: boolean;
  /** Apply crisp golden viewfinder corner brackets on the overlay frame (real target stays 100% unscaled & crisp) */
  zoomTarget?: boolean;
  /** Show the interactive/animated Ayah +/- visual demo inside the coachmark */
  showAyahStepperDemo?: boolean;
  /** Show the primary "متابعة الجولة" button */
  primaryActionLabel?: string;
  /** Show a subtle instruction hint when waiting for teacher click */
  clickHint?: string;
  /** Padding around the target cutout in px */
  spotlightPadding?: number;
  /** Step progress indicator text e.g. "٢ / ٥" */
  stageIndicator?: string;
  /** Numeric stage (1..5) for the subtle 5-segment progress track */
  stageNumber?: number;
}

export interface SpotlightCoachmarkLayerProps {
  step: SpotlightStepPresentation;
  reducedMotion: boolean;
  onPrimaryAction?: () => void;
  onSkip: () => void;
  /** Called if no matching visible element becomes ready within timeout */
  onTargetUnavailable?: () => void;
  readyTimeoutMs?: number;
}

interface TargetRect {
  stepKey: string;
  top: number;
  left: number;
  width: number;
  height: number;
  right: number;
  bottom: number;
  borderRadius: number;
}

interface RawRectSnapshot {
  top: number;
  left: number;
  width: number;
  height: number;
}

export function findFirstVisibleElement(selectors: string[]): HTMLElement | null {
  if (typeof document === 'undefined') return null;
  for (const selector of selectors) {
    const matches = Array.from(document.querySelectorAll<HTMLElement>(selector));
    for (const el of matches) {
      const style = window.getComputedStyle(el);
      if (style.display === 'none' || style.visibility === 'hidden' || style.opacity === '0') {
        continue;
      }
      const rect = el.getBoundingClientRect();
      if (rect.width > 4 && rect.height > 4) {
        return el;
      }
    }
  }
  return null;
}

function getLiveViewportSize(): { w: number; h: number } {
  if (typeof window === 'undefined') return { w: 1280, h: 800 };
  const docEl = typeof document !== 'undefined' ? document.documentElement : null;
  const vv = window.visualViewport;
  const w = Math.floor(
    Math.min(
      window.innerWidth || 1280,
      docEl?.clientWidth || window.innerWidth || 1280,
      vv?.width || window.innerWidth || 1280,
    ),
  );
  const h = Math.floor(
    Math.min(
      window.innerHeight || 800,
      docEl?.clientHeight || window.innerHeight || 800,
      vv?.height || window.innerHeight || 800,
    ),
  );
  return { w: Math.max(280, w), h: Math.max(320, h) };
}

function isRectMeaningfullyInViewport(r: DOMRect, vw: number, vh: number): boolean {
  const visLeft = Math.max(0, r.left);
  const visRight = Math.min(vw, r.right);
  const visTop = Math.max(0, r.top);
  const visBottom = Math.min(vh, r.bottom);
  const visW = visRight - visLeft;
  const visH = visBottom - visTop;
  if (visW < 8 || visH < 8) return false;
  // For compact controls (buttons, tabs, bottom-sheet tiles), wait until at least 80% is inside viewport
  if (r.height <= vh * 0.45 && visH < r.height * 0.8) {
    return false;
  }
  if (r.width <= vw * 0.8 && visW < r.width * 0.8) {
    return false;
  }
  return true;
}

function resolveStageNumber(step: SpotlightStepPresentation): number {
  if (typeof step.stageNumber === 'number' && step.stageNumber >= 1 && step.stageNumber <= 5) {
    return step.stageNumber;
  }
  if (!step.stageIndicator) return 2;
  const arabicDigits = '٠١٢٣٤٥٦٧٨٩';
  const normalized = step.stageIndicator.replace(/[٠-٩]/g, (d) =>
    String(arabicDigits.indexOf(d)),
  );
  const match = normalized.match(/(\d+)/);
  if (!match) return 2;
  return Math.min(5, Math.max(1, Number(match[1])));
}

/**
 * Interactive visual demonstration of the Quick End-Ayah (+/-) stepper inside the tour popover.
 * Runs entirely in local state — never modifies any real student record.
 */
const AyahStepperVisualDemo: React.FC<{
  reducedMotion: boolean;
  isMeasureOnly?: boolean;
}> = ({ reducedMotion, isMeasureOnly = false }) => {
  const [demoAyah, setDemoAyah] = useState<number>(4);
  const [userInteracted, setUserInteracted] = useState<boolean>(false);

  useEffect(() => {
    if (isMeasureOnly || reducedMotion || userInteracted) return;
    const sequence = [4, 5, 6, 7, 7, 4, 3, 3];
    let idx = 0;
    const interval = window.setInterval(() => {
      idx = (idx + 1) % sequence.length;
      setDemoAyah(sequence[idx]);
    }, 1050);
    return () => window.clearInterval(interval);
  }, [isMeasureOnly, reducedMotion, userInteracted]);

  const statusText = isMeasureOnly
    ? 'توقّف الطالب قبل النهاية (عند آية 3) ← خفّض بـ «−»'
    : demoAyah > 4
      ? `سمّع الطالب أكثر من المقرر (إلى آية ${demoAyah}) ← ارفع بـ «+»`
      : demoAyah < 4
        ? `توقّف الطالب قبل النهاية (عند آية ${demoAyah}) ← خفّض بـ «−»`
        : 'المقرر الأصلي اليوم: من آية ٢ إلى آية ٤';

  return (
    <div
      data-testid={isMeasureOnly ? undefined : 'tour-ayah-demo'}
      className="mt-3.5 pt-3 border-t border-white/10 space-y-2.5"
    >
      <div className="flex items-center justify-between gap-2 text-xs">
        <span className="text-slate-300 font-medium">مثال تفاعلي (من ٢ إلى ٤):</span>
        <div className="flex items-center gap-1.5 bg-[#080F1A] border border-white/15 rounded-xl p-1">
          <button
            type="button"
            tabIndex={isMeasureOnly ? -1 : undefined}
            aria-label="تجربة زيادة الآية"
            onClick={
              isMeasureOnly
                ? undefined
                : () => {
                    setUserInteracted(true);
                    setDemoAyah((prev) => Math.min(10, prev + 1));
                  }
            }
            className={`w-9 h-9 sm:w-8 sm:h-8 rounded-lg flex items-center justify-center transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F6E2A5] ${
              demoAyah > 4
                ? 'bg-[#C5A46D] text-[#0F172A]'
                : 'bg-white/10 text-white hover:bg-white/20'
            }`}
          >
            <Plus size={14} />
          </button>
          <span className="w-9 text-center font-mono font-semibold text-sm text-[#F6E2A5] tabular-nums">
            {demoAyah}
          </span>
          <button
            type="button"
            tabIndex={isMeasureOnly ? -1 : undefined}
            aria-label="تجربة إنقاص الآية"
            onClick={
              isMeasureOnly
                ? undefined
                : () => {
                    setUserInteracted(true);
                    setDemoAyah((prev) => Math.max(2, prev - 1));
                  }
            }
            className={`w-9 h-9 sm:w-8 sm:h-8 rounded-lg flex items-center justify-center transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F6E2A5] ${
              demoAyah < 4
                ? 'bg-amber-400 text-[#0F172A]'
                : 'bg-white/10 text-white hover:bg-white/20'
            }`}
          >
            <Minus size={14} />
          </button>
        </div>
      </div>

      <p className="text-xs text-[#E7C27D] leading-relaxed min-h-[2.75em]">{statusText}</p>
    </div>
  );
};

/**
 * محتوى بطاقة التوجيه المشترك بين البطاقة المرئية ومسبار القياس المسبق لضمان
 * تطابق الارتفاع بدقة بكسل واحد قبل أول إطار ظهور (بدون أي قفز أو إعادة تموضع).
 */
const CoachmarkCardInner: React.FC<{
  step: SpotlightStepPresentation;
  stageNum: number;
  reducedMotion: boolean;
  onPrimaryAction?: () => void;
  isMeasureOnly?: boolean;
}> = ({ step, stageNum, reducedMotion, onPrimaryAction, isMeasureOnly = false }) => {
  return (
    <>
      {/* Quiet Editorial Header + 5-Stage Hairline Progress Track */}
      <div className="flex items-center justify-between gap-3 mb-2">
        <span className="inline-flex items-center gap-1.5 text-[11px] sm:text-xs text-[#E7C27D] font-medium">
          {step.isAutopilotStep && !reducedMotion && !isMeasureOnly && (
            <motion.span
              animate={{ rotate: 360 }}
              transition={{ duration: 4.5, repeat: Infinity, ease: 'linear' }}
              className="inline-flex"
            >
              <TahbeerStarMark size={15} />
            </motion.span>
          )}
          <span>جولة جديد تحبير</span>
        </span>

        <div className="flex items-center gap-2.5 shrink-0">
          <div className="flex items-center gap-1" aria-hidden="true">
            {[1, 2, 3, 4, 5].map((idx) => (
              <span
                key={idx}
                className={`h-[3px] rounded-full transition-colors duration-300 ${
                  idx === stageNum
                    ? 'w-5 bg-[#F6E2A5]'
                    : idx < stageNum
                      ? 'w-2.5 bg-[#C5A46D]/75'
                      : 'w-2.5 bg-white/15'
                }`}
              />
            ))}
          </div>
          {step.stageIndicator && (
            <span className="text-[11px] font-mono tabular-nums text-slate-400">
              {step.stageIndicator}
            </span>
          )}
        </div>
      </div>

      <p className="text-sm sm:text-[15px] font-semibold text-white leading-relaxed min-h-[1.6em]">
        {step.typewriterMessage && !isMeasureOnly ? (
          <TourTypewriterText
            text={step.message}
            reducedMotion={reducedMotion}
            speedMs={30}
            startDelayMs={140}
          />
        ) : (
          step.message
        )}
      </p>

      {step.subtext && (
        <p className="text-xs text-slate-300 leading-relaxed mt-1.5">{step.subtext}</p>
      )}

      {step.showAyahStepperDemo && (
        <AyahStepperVisualDemo reducedMotion={reducedMotion} isMeasureOnly={isMeasureOnly} />
      )}

      {/* Footer Action Row */}
      {(step.clickHint || (step.primaryActionLabel && onPrimaryAction)) && (
        <div className="mt-4 pt-3 border-t border-white/10 flex items-center justify-between gap-3">
          {step.clickHint ? (
            <span className="text-xs font-medium text-[#E7C27D] leading-snug">
              {step.clickHint}
            </span>
          ) : (
            <span />
          )}

          {step.primaryActionLabel && onPrimaryAction && (
            <motion.button
              type="button"
              tabIndex={isMeasureOnly ? -1 : undefined}
              data-testid={isMeasureOnly ? undefined : 'tour-continue-btn'}
              onClick={isMeasureOnly ? undefined : onPrimaryAction}
              whileHover={isMeasureOnly || reducedMotion ? undefined : { scale: 1.02 }}
              whileTap={isMeasureOnly || reducedMotion ? undefined : { scale: 0.97 }}
              className="inline-flex items-center justify-center gap-1.5 min-h-[44px] sm:min-h-[40px] px-4 py-2 rounded-xl bg-gradient-to-l from-[#C5A46D] via-[#E5C88B] to-[#C5A46D] text-[#0F172A] text-xs sm:text-sm font-semibold hover:brightness-105 transition-all cursor-pointer whitespace-nowrap shrink-0 shadow-[0_6px_18px_rgba(197,164,109,0.28)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFF4CC]"
            >
              <span>{step.primaryActionLabel}</span>
              <ArrowLeft size={14} />
            </motion.button>
          )}
        </div>
      )}
    </>
  );
};

/**
 * سهم توجيهي دقيق مرتبط ببطاقة الشرح يشير مباشرةً إلى العنصر المستهدف
 * ليقود عين المعلم فورًا على الجوال والكمبيوتر.
 */
const CoachmarkCaret: React.FC<{ layout: CoachmarkLayout }> = ({ layout }) => {
  if (!layout.showCaret || layout.placement === 'center') return null;

  const baseClass =
    'pointer-events-none absolute w-3 h-3 bg-[#0F172A] rotate-45 border-[#C5A46D]/60';

  if (layout.placement === 'below') {
    return (
      <span
        aria-hidden="true"
        className={`${baseClass} -top-[7px] border-t border-l`}
        style={{ left: layout.arrowOffset - 6 }}
      />
    );
  }
  if (layout.placement === 'above') {
    return (
      <span
        aria-hidden="true"
        className={`${baseClass} -bottom-[7px] border-b border-r`}
        style={{ left: layout.arrowOffset - 6 }}
      />
    );
  }
  if (layout.placement === 'left') {
    return (
      <span
        aria-hidden="true"
        className={`${baseClass} -right-[7px] border-t border-r`}
        style={{ top: layout.arrowOffset - 6 }}
      />
    );
  }
  return (
    <span
      aria-hidden="true"
      className={`${baseClass} -left-[7px] border-b border-l`}
      style={{ top: layout.arrowOffset - 6 }}
    />
  );
};

export const SpotlightCoachmarkLayer: React.FC<SpotlightCoachmarkLayerProps> = ({
  step,
  reducedMotion,
  onPrimaryAction,
  onSkip,
  onTargetUnavailable,
  readyTimeoutMs = 3200,
}) => {
  const rawMaskId = useId();
  const maskId = `tahbeer-spotlight-mask-${rawMaskId.replace(/[^a-zA-Z0-9_-]/g, '')}`;

  const [targetRect, setTargetRect] = useState<TargetRect | null>(null);
  const [viewport, setViewport] = useState<{ w: number; h: number }>(() => getLiveViewportSize());

  // Guided eye-path star flight -> smooth coachmark reveal per step
  const [activeFlight, setActiveFlight] = useState<StarFlightState | null>(null);
  const [coachmarkReadyKey, setCoachmarkReadyKey] = useState<string>(
    reducedMotion ? step.stepKey : '',
  );

  // Pre-measured exact height of the current step's coachmark card BEFORE first visible paint
  const expectedPopWidth = useMemo(() => resolveCoachmarkWidth(viewport.w), [viewport.w]);
  const [measuredHeight, setMeasuredHeight] = useState<{
    key: string;
    width: number;
    height: number;
  }>({ key: '', width: 0, height: 184 });

  const prevCenterRef = useRef<{ x: number; y: number } | null>(null);
  const flightTriggeredForStepRef = useRef<string>('');
  const flightTimersRef = useRef<number[]>([]);

  const hasScrolledForStepRef = useRef<string>('');
  const stepSettledRef = useRef<string>('');
  const lastSampleRef = useRef<{
    stepKey: string;
    rect: RawRectSnapshot | null;
    stableHits: number;
    firstSeenAt: number;
  }>({ stepKey: '', rect: null, stableHits: 0, firstSeenAt: 0 });

  const measureProbeRef = useRef<HTMLDivElement | null>(null);
  const popoverRef = useRef<HTMLDivElement | null>(null);

  const clearFlightTimers = useCallback(() => {
    for (const id of flightTimersRef.current) {
      window.clearTimeout(id);
    }
    flightTimersRef.current = [];
  }, []);

  const syncTargetRect = useCallback(() => {
    const el = findFirstVisibleElement(step.selectors);
    if (!el) {
      lastSampleRef.current = { stepKey: step.stepKey, rect: null, stableHits: 0, firstSeenAt: 0 };
      return false;
    }

    const liveViewport = getLiveViewportSize();
    const vw = liveViewport.w;
    const vh = liveViewport.h;
    setViewport((prev) => (prev.w === vw && prev.h === vh ? prev : liveViewport));

    // Scroll into comfortable view ONCE per step ONLY if actually outside comfortable zone
    if (hasScrolledForStepRef.current !== step.stepKey) {
      hasScrolledForStepRef.current = step.stepKey;

      if (step.scrollContainerSelector) {
        const scroller = document.querySelector<HTMLElement>(step.scrollContainerSelector);
        if (scroller) {
          const scrollerRect = scroller.getBoundingClientRect();
          const elRect = el.getBoundingClientRect();
          const outOfScrollerComfort =
            elRect.top < scrollerRect.top + 44 || elRect.bottom > scrollerRect.bottom - 96;
          if (outOfScrollerComfort) {
            const relativeTop = elRect.top - scrollerRect.top + scroller.scrollTop;
            const desiredScrollTop = Math.max(
              0,
              relativeTop - Math.round(scroller.clientHeight * 0.24),
            );
            scroller.scrollTo({
              top: desiredScrollTop,
              behavior: reducedMotion ? 'auto' : 'smooth',
            });
          }
        } else {
          const elRect = el.getBoundingClientRect();
          if (elRect.top < 76 || elRect.bottom > vh - 104) {
            el.scrollIntoView({
              behavior: reducedMotion ? 'auto' : 'smooth',
              block: 'center',
              inline: 'nearest',
            });
          }
        }
      } else {
        const rectCheck = el.getBoundingClientRect();
        const isOutOfComfortZone = rectCheck.top < 76 || rectCheck.bottom > vh - 104;
        if (isOutOfComfortZone) {
          el.scrollIntoView({
            behavior: reducedMotion ? 'auto' : 'smooth',
            block: 'center',
            inline: 'nearest',
          });
        }
      }
    }

    const r = el.getBoundingClientRect();
    const inView = isRectMeaningfullyInViewport(r, vw, vh);
    const now = performance.now();

    // Before locking a new step, wait until moving bottom sheets / sidebars / smooth scroll settle!
    if (stepSettledRef.current !== step.stepKey) {
      if (!inView) {
        lastSampleRef.current = {
          stepKey: step.stepKey,
          rect: null,
          stableHits: 0,
          firstSeenAt: lastSampleRef.current.stepKey === step.stepKey ? lastSampleRef.current.firstSeenAt || now : now,
        };
        return true; // Element exists, just still sliding into viewport
      }

      const prevSample = lastSampleRef.current;
      const isSameStep = prevSample.stepKey === step.stepKey;
      const firstSeenAt = isSameStep && prevSample.firstSeenAt > 0 ? prevSample.firstSeenAt : now;
      const moved =
        !isSameStep ||
        !prevSample.rect ||
        Math.abs(prevSample.rect.top - r.top) > 1.2 ||
        Math.abs(prevSample.rect.left - r.left) > 1.2 ||
        Math.abs(prevSample.rect.width - r.width) > 1.2 ||
        Math.abs(prevSample.rect.height - r.height) > 1.2;

      const stableHits = moved ? 1 : prevSample.stableHits + 1;
      lastSampleRef.current = {
        stepKey: step.stepKey,
        rect: { top: r.top, left: r.left, width: r.width, height: r.height },
        stableHits,
        firstSeenAt,
      };

      const waitedLongEnough = now - firstSeenAt >= 520;
      if (!reducedMotion && stableHits < 3 && !waitedLongEnough) {
        return true; // Still animating/scrolling; wait until geometry settles
      }

      stepSettledRef.current = step.stepKey;
    }

    const computedRadius = Number.parseFloat(window.getComputedStyle(el).borderRadius || '14');
    const safeRadius = Number.isFinite(computedRadius)
      ? Math.min(24, Math.max(10, Math.round(computedRadius) + 4))
      : 16;

    // Integer-pixel snapping prevents half-pixel seams and edge aliasing around the cutout
    const nextRect: TargetRect = {
      stepKey: step.stepKey,
      top: Math.max(0, Math.floor(r.top)),
      left: Math.max(0, Math.floor(r.left)),
      right: Math.min(vw, Math.ceil(r.right)),
      bottom: Math.min(vh, Math.ceil(r.bottom)),
      width: Math.max(0, Math.ceil(r.width)),
      height: Math.max(0, Math.ceil(r.height)),
      borderRadius: safeRadius,
    };

    setTargetRect((prev) => {
      if (
        prev &&
        prev.stepKey === nextRect.stepKey &&
        prev.top === nextRect.top &&
        prev.left === nextRect.left &&
        prev.width === nextRect.width &&
        prev.height === nextRect.height &&
        prev.borderRadius === nextRect.borderRadius
      ) {
        return prev;
      }
      return nextRect;
    });

    return true;
  }, [step.stepKey, step.selectors, step.scrollContainerSelector, reducedMotion]);

  // Reset settlement & reveal state cleanly whenever step changes
  useEffect(() => {
    clearFlightTimers();
    stepSettledRef.current = '';
    hasScrolledForStepRef.current = '';
    lastSampleRef.current = { stepKey: step.stepKey, rect: null, stableHits: 0, firstSeenAt: 0 };

    if (reducedMotion || step.noSpotlight) {
      setActiveFlight(null);
      if (step.noSpotlight) {
        const live = getLiveViewportSize();
        prevCenterRef.current = { x: live.w / 2, y: live.h / 2 };
      }
      setCoachmarkReadyKey(step.stepKey);
      return;
    }
    setCoachmarkReadyKey('');
    return clearFlightTimers;
  }, [step.stepKey, step.noSpotlight, reducedMotion, clearFlightTimers]);

  // Measure exact popover height synchronously BEFORE showing the visible card (eliminates first-frame jump)
  // Note: NEVER read popoverRef while !isCoachmarkVisible, because AnimatePresence keeps the previous step's
  // exiting popoverRef mounted for 160ms during exit and would otherwise overwrite the new step's taller height!
  const needsMeasurement =
    measuredHeight.key !== step.stepKey || measuredHeight.width !== expectedPopWidth;

  const activeStepRect =
    step.noSpotlight ? null : targetRect && targetRect.stepKey === step.stepKey ? targetRect : null;
  const isHeightReady =
    measuredHeight.key === step.stepKey && measuredHeight.width === expectedPopWidth;
  const isCoachmarkVisible =
    (Boolean(step.noSpotlight) || Boolean(activeStepRect)) &&
    isHeightReady &&
    (reducedMotion || coachmarkReadyKey === step.stepKey);

  useLayoutEffect(() => {
    const node = needsMeasurement
      ? measureProbeRef.current
      : isCoachmarkVisible && popoverRef.current?.dataset.stepKey === step.stepKey
        ? popoverRef.current
        : null;
    if (!node) return;
    const h = Math.ceil(node.getBoundingClientRect().height);
    if (h > 40) {
      setMeasuredHeight((prev) =>
        prev.key === step.stepKey && prev.width === expectedPopWidth && prev.height === h
          ? prev
          : { key: step.stepKey, width: expectedPopWidth, height: h },
      );
    }
  }, [
    needsMeasurement,
    isCoachmarkVisible,
    step.stepKey,
    step.message,
    step.subtext,
    step.showAyahStepperDemo,
    step.clickHint,
    step.primaryActionLabel,
    expectedPopWidth,
  ]);

  // Continuously track actual rendered height of the active coachmark (fonts, dynamic wrapping, demo changes)
  useEffect(() => {
    if (!isCoachmarkVisible || typeof ResizeObserver === 'undefined') return;
    const node = popoverRef.current;
    if (!node || node.dataset.stepKey !== step.stepKey) return;

    const updateFromNode = () => {
      if (node.dataset.stepKey !== step.stepKey) return;
      const h = Math.ceil(node.getBoundingClientRect().height);
      if (h > 40) {
        setMeasuredHeight((prev) =>
          prev.key === step.stepKey && prev.width === expectedPopWidth && prev.height === h
            ? prev
            : { key: step.stepKey, width: expectedPopWidth, height: h },
        );
      }
    };

    updateFromNode();
    const ro = new ResizeObserver(updateFromNode);
    ro.observe(node);
    return () => ro.disconnect();
  }, [isCoachmarkVisible, step.stepKey, expectedPopWidth]);

  // Trigger the graceful Tahbeer Star sightline flight ONLY once the current step's rect has settled

  useEffect(() => {
    if (!activeStepRect) return;
    const toX = activeStepRect.left + activeStepRect.width / 2;
    const toY = activeStepRect.top + activeStepRect.height / 2;

    if (reducedMotion) {
      prevCenterRef.current = { x: toX, y: toY };
      setCoachmarkReadyKey(step.stepKey);
      return;
    }

    if (flightTriggeredForStepRef.current === step.stepKey) {
      prevCenterRef.current = { x: toX, y: toY };
      return;
    }

    flightTriggeredForStepRef.current = step.stepKey;

    const from = prevCenterRef.current ?? {
      x: viewport.w / 2,
      y: Math.min(viewport.h * 0.42, 340),
    };
    prevCenterRef.current = { x: toX, y: toY };

    const flightId = `${step.stepKey}-${Date.now()}`;
    setActiveFlight({
      id: flightId,
      fromX: from.x,
      fromY: from.y,
      toX,
      toY,
    });

    const revealTimer = window.setTimeout(() => {
      setCoachmarkReadyKey(step.stepKey);
    }, TOUR_TIMINGS.coachmarkRevealDelayMs);

    const endFlightTimer = window.setTimeout(() => {
      setActiveFlight((curr) => (curr?.id === flightId ? null : curr));
    }, TOUR_TIMINGS.starFlightMs + 340);

    flightTimersRef.current.push(revealTimer, endFlightTimer);
  }, [step.stepKey, activeStepRect, reducedMotion, viewport.w, viewport.h]);

  // Continuously observe DOM, scroll (capture), resize, and rapid settlement polling
  useEffect(() => {
    if (step.noSpotlight) {
      const handleResize = () => {
        const next = getLiveViewportSize();
        setViewport((prev) => (prev.w === next.w && prev.h === next.h ? prev : next));
      };
      handleResize();
      window.addEventListener('resize', handleResize, { passive: true });
      window.visualViewport?.addEventListener('resize', handleResize, { passive: true });
      return () => {
        window.removeEventListener('resize', handleResize);
        window.visualViewport?.removeEventListener('resize', handleResize);
      };
    }

    let rafId = 0;
    let found = syncTargetRect();

    const scheduleSync = () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      rafId = window.requestAnimationFrame(() => {
        if (syncTargetRect()) {
          found = true;
        }
      });
    };

    const handleResize = () => {
      const next = getLiveViewportSize();
      setViewport((prev) => (prev.w === next.w && prev.h === next.h ? prev : next));
      scheduleSync();
    };

    window.addEventListener('resize', handleResize, { passive: true });
    window.visualViewport?.addEventListener('resize', handleResize, { passive: true });
    window.addEventListener('scroll', scheduleSync, { capture: true, passive: true });

    const mutationObserver = new MutationObserver(scheduleSync);
    mutationObserver.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['class', 'style', 'data-tour'],
    });

    // Fast 40ms cadence while settling moving sheets/scrolls; lightweight after settled
    const pollInterval = window.setInterval(scheduleSync, 45);

    const timeoutId = window.setTimeout(() => {
      if (!found && !syncTargetRect()) {
        onTargetUnavailable?.();
      }
    }, readyTimeoutMs);

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.clearInterval(pollInterval);
      window.clearTimeout(timeoutId);
      window.removeEventListener('resize', handleResize);
      window.visualViewport?.removeEventListener('resize', handleResize);
      window.removeEventListener('scroll', scheduleSync, { capture: true });
      mutationObserver.disconnect();
    };
  }, [step.stepKey, step.noSpotlight, syncTargetRect, onTargetUnavailable, readyTimeoutMs]);

  // Desktop keyboard navigation: Escape to skip, Enter/Space to advance passive steps
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onSkip();
        return;
      }
      if (
        (e.key === 'Enter' || e.key === ' ') &&
        step.primaryActionLabel &&
        onPrimaryAction &&
        coachmarkReadyKey === step.stepKey
      ) {
        const activeTag = document.activeElement?.tagName?.toLowerCase();
        if (activeTag === 'button' || activeTag === 'input' || activeTag === 'textarea') {
          return;
        }
        e.preventDefault();
        onPrimaryAction();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onSkip, onPrimaryAction, step.primaryActionLabel, step.stepKey, coachmarkReadyKey]);

  const pad = step.spotlightPadding ?? 8;
  const hole: TourHoleRect | null = useMemo(() => {
    if (!activeStepRect) return null;
    const top = Math.max(0, Math.floor(activeStepRect.top - pad));
    const left = Math.max(0, Math.floor(activeStepRect.left - pad));
    const right = Math.min(viewport.w, Math.ceil(activeStepRect.right + pad));
    const bottom = Math.min(viewport.h, Math.ceil(activeStepRect.bottom + pad));
    return {
      top,
      left,
      right,
      bottom,
      width: Math.max(0, right - left),
      height: Math.max(0, bottom - top),
    };
  }, [activeStepRect, pad, viewport.w, viewport.h]);

  const holeRadius = activeStepRect?.borderRadius ?? 16;

  const layout = useMemo(
    () =>
      computeCoachmarkLayout({
        hole,
        viewportW: viewport.w,
        viewportH: viewport.h,
        popoverHeight: measuredHeight.height,
      }),
    [hole, viewport.w, viewport.h, measuredHeight.height],
  );

  const stageNum = resolveStageNumber(step);

  const motionTransition = reducedMotion
    ? { duration: 0.01 }
    : { duration: 0.44, ease: [0.22, 1, 0.36, 1] as const };

  const entryOffset =
    layout.placement === 'above'
      ? { x: 0, y: 12 }
      : layout.placement === 'below'
        ? { x: 0, y: -12 }
        : layout.placement === 'left'
          ? { x: 14, y: 0 }
          : layout.placement === 'right'
            ? { x: -14, y: 0 }
            : { x: 0, y: 10 };

  return (
    <div
      data-testid={`tour-spotlight-${step.stepKey}`}
      dir="rtl"
      className="fixed inset-0 z-[10000] pointer-events-none select-none"
    >
      {/* 0. Hidden 1-Tick Height Measurement Probe (guarantees exact placement on Frame 1 with zero jump) */}
      {needsMeasurement && (
        <div
          ref={measureProbeRef}
          aria-hidden="true"
          style={{ width: expectedPopWidth }}
          className="fixed -top-[9999px] left-0 invisible pointer-events-none rounded-2xl border border-[#C5A46D]/60"
        >
          <div className="p-4 sm:p-5">
            <CoachmarkCardInner
              step={step}
              stageNum={stageNum}
              reducedMotion={reducedMotion}
              onPrimaryAction={onPrimaryAction}
              isMeasureOnly
            />
          </div>
        </div>
      )}

      {/* 1. Seamless Single-Pass SVG Spotlight Scrim (Rounded cutout glides cleanly without seams or blur) */}
      <svg
        aria-hidden="true"
        width={viewport.w}
        height={viewport.h}
        viewBox={`0 0 ${viewport.w} ${viewport.h}`}
        className="fixed inset-0 w-full h-full pointer-events-none"
      >
        <defs>
          <mask id={maskId}>
            <rect x="0" y="0" width={viewport.w} height={viewport.h} fill="white" />
            {hole && (
              <motion.rect
                initial={false}
                animate={{
                  x: hole.left,
                  y: hole.top,
                  width: hole.width,
                  height: hole.height,
                  rx: holeRadius,
                  ry: holeRadius,
                }}
                transition={motionTransition}
                fill="black"
              />
            )}
          </mask>
        </defs>
        <rect
          x="0"
          y="0"
          width={viewport.w}
          height={viewport.h}
          fill="rgba(7, 12, 20, 0.74)"
          mask={`url(#${maskId})`}
        />
      </svg>

      {/* 2. Transparent Hit-Test Shields leaving the exact spotlight cutout unobstructed for native clicks */}
      {hole ? (
        <>
          <div
            className="fixed left-0 right-0 top-0 pointer-events-auto"
            style={{ height: hole.top }}
          />
          <div
            className="fixed left-0 right-0 bottom-0 pointer-events-auto"
            style={{ top: hole.bottom }}
          />
          <div
            className="fixed left-0 pointer-events-auto"
            style={{ top: hole.top, width: hole.left, height: hole.height }}
          />
          <div
            className="fixed right-0 pointer-events-auto"
            style={{ top: hole.top, left: hole.right, height: hole.height }}
          />

          {/* Protective click blocker on passive steps (e.g. Ayah stepper & Approve button) */}
          {!step.allowTargetClick && (
            <div
              data-testid="tour-target-click-shield"
              className="fixed pointer-events-auto cursor-default"
              style={{
                top: hole.top,
                left: hole.left,
                width: hole.width,
                height: hole.height,
                borderRadius: holeRadius,
              }}
            />
          )}

          {/* 3. Crisp Gliding Golden Spotlight Frame (Overlay-only: underlying Tahbeer UI stays 100% static & sharp) */}
          <motion.div
            aria-hidden="true"
            initial={false}
            animate={{
              top: hole.top,
              left: hole.left,
              width: hole.width,
              height: hole.height,
              borderRadius: holeRadius,
            }}
            transition={motionTransition}
            className={`fixed pointer-events-none border-2 ${
              step.emphasizeTarget || step.zoomTarget
                ? 'border-[#F6E2A5] tahbeer-tour-spotlight-ring'
                : 'border-[#E7C27D] tahbeer-tour-spotlight-ring'
            }`}
          >
            {/* Precision Golden Viewfinder Corners for focused controls */}
            {step.zoomTarget && (
              <>
                <span className="absolute -top-2 -right-2 w-5 h-5 border-t-[3px] border-r-[3px] border-[#FFF4CC] rounded-tr-lg" />
                <span className="absolute -top-2 -left-2 w-5 h-5 border-t-[3px] border-l-[3px] border-[#FFF4CC] rounded-tl-lg" />
                <span className="absolute -bottom-2 -right-2 w-5 h-5 border-b-[3px] border-r-[3px] border-[#FFF4CC] rounded-br-lg" />
                <span className="absolute -bottom-2 -left-2 w-5 h-5 border-b-[3px] border-l-[3px] border-[#FFF4CC] rounded-bl-lg" />
              </>
            )}

            {/* Subtle Corner Tap Beacon on Interactive Steps */}
            {step.allowTargetClick && !reducedMotion && (
              <span className="absolute -top-2 -left-2 flex items-center justify-center w-4 h-4">
                <span className="absolute inset-0 rounded-full bg-[#FFF4CC]/70 tahbeer-tour-click-beacon" />
                <span className="relative w-2.5 h-2.5 rounded-full bg-[#FFF4CC] border border-[#0F172A] shadow-[0_0_10px_rgba(255,244,204,0.95)]" />
              </span>
            )}
          </motion.div>
        </>
      ) : (
        <div className="fixed inset-0 pointer-events-auto" />
      )}

      {/* 4. Curved Golden Sightline + Traveling Tahbeer Star leading the teacher's eye */}
      {!reducedMotion && activeFlight && (
        <TourGuidedEyePath
          flight={activeFlight}
          viewportW={viewport.w}
          viewportH={viewport.h}
        />
      )}

      {/* 5. Persistent Accessible Skip Button (Touch target >= 42px on mobile) */}
      <div className="fixed top-3 left-3 sm:top-5 sm:left-5 z-20 pointer-events-auto pt-safe">
        <button
          type="button"
          data-testid="tour-skip-btn"
          onClick={onSkip}
          className="inline-flex items-center gap-1.5 min-h-[42px] sm:min-h-[38px] px-3.5 py-2 rounded-xl text-xs sm:text-[13px] font-medium text-slate-200 hover:text-white bg-[#0F172A]/95 hover:bg-[#1E293B] border border-white/15 shadow-lg transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F6E2A5]"
        >
          <span>تخطّي الجولة</span>
          <X size={14} />
        </button>
      </div>

      {/* 6. Floating RTL Editorial Coachmark Card — guaranteed exact position & viewport bounds from Frame 1 */}
      <AnimatePresence mode="wait">
        {isCoachmarkVisible && (
          <motion.div
            ref={popoverRef}
            data-step-key={step.stepKey}
            key={step.stepKey}
            role="dialog"
            aria-modal="false"
            aria-label="جولة جديد تحبير"
            initial={
              reducedMotion
                ? { opacity: 1 }
                : {
                    opacity: 0,
                    x: entryOffset.x,
                    y: entryOffset.y,
                  }
            }
            animate={{ opacity: 1, x: 0, y: 0 }}
            exit={
              reducedMotion
                ? { opacity: 0 }
                : { opacity: 0, y: -6, transition: { duration: 0.16 } }
            }
            transition={{
              duration: reducedMotion ? 0.01 : 0.38,
              ease: [0.16, 1, 0.3, 1],
            }}
            style={{
              top: layout.top,
              left: layout.left,
              width: layout.width,
            }}
            className="fixed z-30 pointer-events-auto rounded-2xl bg-[#0F172A] text-white border border-[#C5A46D]/60 shadow-[0_24px_56px_rgba(0,0,0,0.62)]"
          >
            {/* Directional Pointer Caret toward the highlighted Tahbeer element */}
            <CoachmarkCaret layout={layout} />

            {/* Subtle Top Gold Hairline Arrival Sweep */}
            {!reducedMotion && (
              <div className="pointer-events-none absolute top-0 inset-x-4 h-[2px] overflow-hidden rounded-full">
                <motion.span
                  aria-hidden="true"
                  initial={{ x: '110%', opacity: 0.95 }}
                  animate={{ x: '-110%', opacity: 0 }}
                  transition={{ duration: 0.9, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
                  className="block w-full h-full bg-gradient-to-l from-transparent via-[#FFF4CC] to-transparent"
                />
              </div>
            )}

            <div
              style={{ maxHeight: Math.max(150, layout.maxHeight - 2) }}
              className="overflow-y-auto overscroll-contain p-4 sm:p-5"
            >
              <CoachmarkCardInner
                step={step}
                stageNum={stageNum}
                reducedMotion={reducedMotion}
                onPrimaryAction={onPrimaryAction}
              />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
