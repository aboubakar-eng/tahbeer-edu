import React from 'react';
import { motion } from 'motion/react';
import { TOUR_TIMINGS } from '../tourConfig';
import { TahbeerStarMark } from './TahbeerStarMark';

export interface TourHoleRect {
  top: number;
  left: number;
  right: number;
  bottom: number;
  width: number;
  height: number;
}

export interface StarFlightState {
  id: string;
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
}

export type CoachmarkPlacement = 'below' | 'above' | 'left' | 'right' | 'center';

export interface CoachmarkLayout {
  top: number;
  left: number;
  width: number;
  /** Maximum outer height allowed inside the live viewport safe area */
  maxHeight: number;
  placement: CoachmarkPlacement;
  /** Caret offset (px) along the edge facing the highlighted element */
  arrowOffset: number;
  /** Only render the directional caret when the card edge is actually adjacent to the spotlight */
  showCaret: boolean;
}

export function resolveCoachmarkWidth(viewportW: number): number {
  const isDesktop = viewportW >= 768;
  const margin = isDesktop ? 20 : 12;
  return Math.round(
    isDesktop
      ? Math.min(392, Math.max(320, viewportW - margin * 2))
      : Math.min(372, Math.max(260, viewportW - margin * 2)),
  );
}

/**
 * يحسب أفضل موضع لبطاقة التوجيه على الجوال والكمبيوتر دون حجب العنصر المستهدف
 * أو زر التخطّي العلوي، مع ضمان بقاء البطاقة بالكامل داخل حدود الشاشة المرئية.
 */
export function computeCoachmarkLayout(params: {
  hole: TourHoleRect | null;
  viewportW: number;
  viewportH: number;
  popoverHeight: number;
}): CoachmarkLayout {
  const { hole, viewportW, viewportH, popoverHeight } = params;
  const isDesktop = viewportW >= 768;
  const margin = isDesktop ? 20 : 12;
  const safeTopMargin = isDesktop ? 64 : 58;
  const safeBottomMargin = isDesktop ? 20 : 16;
  const gap = isDesktop ? 18 : 14;
  const fitBuffer = 10;
  const popWidth = resolveCoachmarkWidth(viewportW);
  const maxHeight = Math.max(160, Math.floor(viewportH - safeTopMargin - safeBottomMargin));
  const effectiveHeight = Math.min(Math.max(40, Math.ceil(popoverHeight)), maxHeight);

  const clampTop = (rawTop: number) => {
    const maxTop = Math.max(safeTopMargin, viewportH - effectiveHeight - safeBottomMargin);
    return Math.round(Math.min(maxTop, Math.max(safeTopMargin, rawTop)));
  };

  const clampLeft = (rawLeft: number) => {
    const maxLeft = Math.max(margin, viewportW - popWidth - margin);
    return Math.round(Math.min(maxLeft, Math.max(margin, rawLeft)));
  };

  if (!hole) {
    return {
      top: clampTop((viewportH - effectiveHeight) / 2),
      left: clampLeft((viewportW - popWidth) / 2),
      width: popWidth,
      maxHeight,
      placement: 'center',
      arrowOffset: Math.round(popWidth / 2),
      showCaret: false,
    };
  }

  const targetCenterX = hole.left + hole.width / 2;
  const targetCenterY = hole.top + hole.height / 2;
  const spaceLeft = hole.left - margin;
  const spaceRight = viewportW - hole.right - margin;
  const spaceBelow = viewportH - hole.bottom - safeBottomMargin;
  const spaceAbove = hole.top - safeTopMargin;

  // On desktop, dock cleanly to the side when targeting narrow vertical/sidebar controls
  const isSidebarLikeTarget =
    isDesktop && hole.width <= 320 && (hole.left > viewportW * 0.58 || hole.right < viewportW * 0.42);

  if (isSidebarLikeTarget && spaceLeft >= popWidth + gap) {
    const clampedTop = clampTop(targetCenterY - effectiveHeight / 2);
    const arrowOffset = Math.min(
      Math.max(24, targetCenterY - clampedTop),
      Math.max(24, effectiveHeight - 24),
    );
    return {
      top: clampedTop,
      left: clampLeft(hole.left - popWidth - gap),
      width: popWidth,
      maxHeight,
      placement: 'left',
      arrowOffset: Math.round(arrowOffset),
      showCaret: true,
    };
  }

  if (isSidebarLikeTarget && spaceRight >= popWidth + gap) {
    const clampedTop = clampTop(targetCenterY - effectiveHeight / 2);
    const arrowOffset = Math.min(
      Math.max(24, targetCenterY - clampedTop),
      Math.max(24, effectiveHeight - 24),
    );
    return {
      top: clampedTop,
      left: clampLeft(hole.right + gap),
      width: popWidth,
      maxHeight,
      placement: 'right',
      arrowOffset: Math.round(arrowOffset),
      showCaret: true,
    };
  }

  // Standard above / below docking (prefer comfortable clearance with fitBuffer before exact fit)
  let placement: CoachmarkPlacement = 'below';
  let top = safeTopMargin;

  if (spaceBelow >= effectiveHeight + gap + fitBuffer) {
    placement = 'below';
    top = clampTop(hole.bottom + gap);
  } else if (spaceAbove >= effectiveHeight + gap + fitBuffer) {
    placement = 'above';
    top = clampTop(hole.top - effectiveHeight - gap);
  } else if (spaceBelow >= effectiveHeight + gap) {
    placement = 'below';
    top = clampTop(hole.bottom + gap);
  } else if (spaceAbove >= effectiveHeight + gap) {
    placement = 'above';
    top = clampTop(hole.top - effectiveHeight - gap);
  } else if (isDesktop && spaceLeft >= popWidth + gap) {
    const clampedTop = clampTop(targetCenterY - effectiveHeight / 2);
    return {
      top: clampedTop,
      left: clampLeft(hole.left - popWidth - gap),
      width: popWidth,
      maxHeight,
      placement: 'left',
      arrowOffset: Math.round(
        Math.min(Math.max(24, targetCenterY - clampedTop), Math.max(24, effectiveHeight - 24)),
      ),
      showCaret: true,
    };
  } else if (isDesktop && spaceRight >= popWidth + gap) {
    const clampedTop = clampTop(targetCenterY - effectiveHeight / 2);
    return {
      top: clampedTop,
      left: clampLeft(hole.right + gap),
      width: popWidth,
      maxHeight,
      placement: 'right',
      arrowOffset: Math.round(
        Math.min(Math.max(24, targetCenterY - clampedTop), Math.max(24, effectiveHeight - 24)),
      ),
      showCaret: true,
    };
  } else if (spaceAbove >= spaceBelow) {
    placement = 'above';
    top = clampTop(hole.top - effectiveHeight - gap);
  } else {
    placement = 'below';
    top = clampTop(hole.bottom + gap);
  }

  const left = clampLeft(targetCenterX - popWidth / 2);
  const arrowOffset = Math.round(
    Math.min(Math.max(26, targetCenterX - left), Math.max(26, popWidth - 26)),
  );
  const showCaret =
    placement === 'below'
      ? top >= hole.bottom - 2 && top <= hole.bottom + gap + 6
      : top + effectiveHeight <= hole.top + 2 && top + effectiveHeight >= hole.top - gap - 6;

  return {
    top,
    left,
    width: popWidth,
    maxHeight,
    placement,
    arrowOffset,
    showCaret,
  };
}

/**
 * مسار ضوئي ذهبي مقوّس + نجمة تحبير المنزلقة التي تقود عين المعلم
 * بسلاسة من موضع الخطوة السابقة إلى الخطوة الجديدة دون تحريك عناصر الواجهة نفسها.
 */
export const TourGuidedEyePath: React.FC<{
  flight: StarFlightState;
  viewportW: number;
  viewportH: number;
}> = ({ flight, viewportW, viewportH }) => {
  const dx = flight.toX - flight.fromX;
  const dy = flight.toY - flight.fromY;
  const distance = Math.hypot(dx, dy);

  // Subtle organic curve arching slightly upward/sideways to lead the eye naturally
  const arcLift = Math.min(82, Math.max(24, distance * 0.2));
  const ctrlX = (flight.fromX + flight.toX) / 2;
  const ctrlY = Math.max(36, (flight.fromY + flight.toY) / 2 - arcLift);

  // Midpoint on quadratic Bezier at t = 0.5: 0.25*P0 + 0.5*C + 0.25*P1
  const curveMidX = 0.25 * flight.fromX + 0.5 * ctrlX + 0.25 * flight.toX;
  const curveMidY = 0.25 * flight.fromY + 0.5 * ctrlY + 0.25 * flight.toY;

  const durationSec = TOUR_TIMINGS.starFlightMs / 1000;
  const pathD = `M ${Math.round(flight.fromX)} ${Math.round(flight.fromY)} Q ${Math.round(ctrlX)} ${Math.round(ctrlY)} ${Math.round(flight.toX)} ${Math.round(flight.toY)}`;

  return (
    <div
      data-testid="tour-traveling-star"
      aria-hidden="true"
      className="fixed inset-0 z-40 pointer-events-none overflow-hidden"
    >
      {/* Delicate Curved Golden Sightline Path */}
      {distance > 36 && (
        <svg
          width={viewportW}
          height={viewportH}
          viewBox={`0 0 ${viewportW} ${viewportH}`}
          fill="none"
          className="fixed inset-0 w-full h-full"
        >
          <defs>
            <linearGradient
              id={`tourPathGrad-${flight.id}`}
              x1={flight.fromX}
              y1={flight.fromY}
              x2={flight.toX}
              y2={flight.toY}
              gradientUnits="userSpaceOnUse"
            >
              <stop offset="0%" stopColor="#C5A46D" stopOpacity="0.15" />
              <stop offset="55%" stopColor="#F6E2A5" stopOpacity="0.72" />
              <stop offset="100%" stopColor="#FFF4CC" stopOpacity="0.95" />
            </linearGradient>
          </defs>

          <motion.path
            d={pathD}
            stroke={`url(#tourPathGrad-${flight.id})`}
            strokeWidth={2}
            strokeLinecap="round"
            strokeDasharray="5 6"
            initial={{ pathLength: 0, opacity: 0.15 }}
            animate={{
              pathLength: [0, 1, 1],
              opacity: [0.2, 0.85, 0],
            }}
            transition={{
              duration: durationSec + 0.24,
              times: [0, 0.72, 1],
              ease: [0.22, 1, 0.36, 1],
            }}
          />
        </svg>
      )}

      {/* Soft Trailing Gold Echo */}
      <motion.div
        key={`${flight.id}-trail-1`}
        initial={{ x: flight.fromX - 9, y: flight.fromY - 9, scale: 0.4, opacity: 0 }}
        animate={{
          x: [flight.fromX - 9, curveMidX - 9, flight.toX - 9],
          y: [flight.fromY - 9, curveMidY - 9, flight.toY - 9],
          scale: [0.42, 0.88, 0.18],
          opacity: [0, 0.55, 0],
        }}
        transition={{
          duration: durationSec,
          delay: 0.05,
          times: [0, 0.5, 1],
          ease: [0.22, 1, 0.36, 1],
        }}
        className="fixed top-0 left-0 w-[18px] h-[18px] rounded-full bg-[#F6E2A5] blur-[4px]"
      />

      {/* Main Gliding Tahbeer Star */}
      <motion.div
        key={`${flight.id}-star`}
        initial={{
          x: flight.fromX - 22,
          y: flight.fromY - 22,
          scale: 0.62,
          rotate: -25,
          opacity: 0.25,
        }}
        animate={{
          x: [flight.fromX - 22, curveMidX - 22, flight.toX - 22],
          y: [flight.fromY - 22, curveMidY - 22, flight.toY - 22],
          scale: [0.65, 1.08, 0.92, 0.32],
          rotate: [-25, 95, 200, 290],
          opacity: [0.35, 1, 1, 0],
        }}
        transition={{
          duration: durationSec + 0.12,
          times: [0, 0.48, 0.82, 1],
          ease: [0.22, 1, 0.36, 1],
        }}
        className="fixed top-0 left-0 w-11 h-11 flex items-center justify-center drop-shadow-[0_0_14px_rgba(248,231,185,0.92)]"
      >
        <TahbeerStarMark size={40} />
      </motion.div>

      {/* Crisp Golden Arrival Ring at Destination */}
      <motion.span
        key={`${flight.id}-ripple`}
        initial={{
          x: flight.toX - 26,
          y: flight.toY - 26,
          scale: 0.28,
          opacity: 0,
        }}
        animate={{
          scale: [0.28, 1.85],
          opacity: [0, 0.88, 0],
        }}
        transition={{
          duration: 0.48,
          delay: Math.max(0.08, durationSec - 0.15),
          ease: [0.16, 1, 0.3, 1],
        }}
        className="fixed top-0 left-0 w-[52px] h-[52px] rounded-full border-2 border-[#FFF4CC] shadow-[0_0_18px_rgba(248,231,185,0.72)]"
      />
    </div>
  );
};
