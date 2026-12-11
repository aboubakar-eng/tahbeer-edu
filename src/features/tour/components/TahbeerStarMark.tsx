import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { ArrowLeft, X } from 'lucide-react';
import { TOUR_TIMINGS, TourTransitionCopy } from '../tourConfig';

export interface TahbeerStarMarkProps {
  className?: string;
  size?: number;
}

/**
 * نجمة تحبير الهندسية (SVG محلي يعمل بالكامل بدون إنترنت).
 */
export const TahbeerStarMark: React.FC<TahbeerStarMarkProps> = ({
  className = '',
  size = 64,
}) => {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 80 80"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient
          id="tahbeerStarGold"
          x1="10"
          y1="8"
          x2="70"
          y2="72"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#FFF4CC" />
          <stop offset="48%" stopColor="#D6B16A" />
          <stop offset="100%" stopColor="#9E7634" />
        </linearGradient>
        <radialGradient id="tahbeerStarCore" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#FFFDF2" />
          <stop offset="62%" stopColor="#E6C378" />
          <stop offset="100%" stopColor="#B68B42" />
        </radialGradient>
      </defs>

      {/* Outer 8-point geometric Islamic star (two rotated squares) */}
      <rect
        x="18"
        y="18"
        width="44"
        height="44"
        rx="4"
        fill="url(#tahbeerStarGold)"
        fillOpacity="0.18"
        stroke="url(#tahbeerStarGold)"
        strokeWidth="2.2"
      />
      <rect
        x="18"
        y="18"
        width="44"
        height="44"
        rx="4"
        transform="rotate(45 40 40)"
        fill="url(#tahbeerStarGold)"
        fillOpacity="0.24"
        stroke="url(#tahbeerStarGold)"
        strokeWidth="2.2"
      />

      {/* Inner luminous facet star */}
      <path
        d="M40 16 L45.5 34.5 L64 40 L45.5 45.5 L40 64 L34.5 45.5 L16 40 L34.5 34.5 Z"
        fill="url(#tahbeerStarCore)"
      />
      <circle cx="40" cy="40" r="4.5" fill="#0F172A" stroke="#FFF4CC" strokeWidth="1.5" />
    </svg>
  );
};

export interface TourTypewriterTextProps {
  text: string;
  reducedMotion?: boolean;
  speedMs?: number;
  startDelayMs?: number;
  className?: string;
}

/**
 * نص يظهر بالكتابة التدريجية السلسة لإضفاء طمأنينة وهدوء أثناء التنقل التلقائي.
 */
export const TourTypewriterText: React.FC<TourTypewriterTextProps> = ({
  text,
  reducedMotion = false,
  speedMs = 34,
  startDelayMs = 120,
  className = '',
}) => {
  const [visibleCount, setVisibleCount] = useState<number>(reducedMotion ? text.length : 0);

  useEffect(() => {
    if (reducedMotion) {
      setVisibleCount(text.length);
      return;
    }

    setVisibleCount(0);
    let intervalId = 0;
    const delayId = window.setTimeout(() => {
      intervalId = window.setInterval(() => {
        setVisibleCount((prev) => {
          if (prev >= text.length) {
            window.clearInterval(intervalId);
            return text.length;
          }
          return prev + 1;
        });
      }, speedMs);
    }, startDelayMs);

    return () => {
      window.clearTimeout(delayId);
      if (intervalId) window.clearInterval(intervalId);
    };
  }, [text, reducedMotion, speedMs, startDelayMs]);

  const isTyping = !reducedMotion && visibleCount < text.length;

  return (
    <span className={className} aria-label={text}>
      <span>{text.slice(0, visibleCount)}</span>
      {!reducedMotion && (
        <span
          aria-hidden="true"
          className={`inline-block align-middle w-[2px] h-[1.05em] ms-1 rounded-full bg-[#F6E2A5] ${
            isTyping ? 'opacity-100' : 'opacity-60 animate-pulse'
          }`}
        />
      )}
    </span>
  );
};

export interface GoldenSparkBurstProps {
  active: boolean;
  reducedMotion?: boolean;
}

/**
 * انفجار شرارات ذهبية متعدد الطبقات مع موجة ضوئية متسعة عند ضغط أزرار المتابعة.
 */
export const GoldenSparkBurst: React.FC<GoldenSparkBurstProps> = ({
  active,
  reducedMotion = false,
}) => {
  const streaks = useMemo(
    () =>
      Array.from({ length: 14 }, (_, idx) => {
        const angle = (idx * 360) / 14;
        const distance = 115 + (idx % 3) * 42;
        const length = idx % 2 === 0 ? 22 : 14;
        return { id: `streak-${idx}`, angle, distance, length };
      }),
    [],
  );

  const embers = useMemo(
    () =>
      Array.from({ length: 18 }, (_, idx) => {
        const angle = (idx * 360) / 18 + 10;
        const distance = 76 + (idx % 4) * 36;
        const size = idx % 3 === 0 ? 8 : idx % 2 === 0 ? 6 : 4;
        return { id: `ember-${idx}`, angle, distance, size };
      }),
    [],
  );

  if (!active || reducedMotion) return null;

  return (
    <div
      className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-visible"
      aria-hidden="true"
    >
      {/* Expanding Shockwave Ring */}
      <motion.span
        initial={{ scale: 0.65, opacity: 0.95 }}
        animate={{ scale: 4.8, opacity: 0 }}
        transition={{ duration: 0.62, ease: [0.16, 1, 0.3, 1] }}
        className="absolute w-24 h-24 rounded-full border-2 border-[#F8E7B9] shadow-[0_0_28px_rgba(248,231,185,0.85)]"
      />

      {/* Secondary Warm Shockwave Ring */}
      <motion.span
        initial={{ scale: 0.5, opacity: 0.8 }}
        animate={{ scale: 3.4, opacity: 0 }}
        transition={{ duration: 0.52, delay: 0.05, ease: [0.16, 1, 0.3, 1] }}
        className="absolute w-20 h-20 rounded-full border border-[#C5A46D]"
      />

      {/* Central Golden Flash Bloom */}
      <motion.span
        initial={{ scale: 0.4, opacity: 0.95 }}
        animate={{ scale: 3.2, opacity: 0 }}
        transition={{ duration: 0.46, ease: 'easeOut' }}
        className="absolute w-24 h-24 rounded-full"
        style={{
          background:
            'radial-gradient(circle, rgba(255,248,220,0.95) 0%, rgba(214,177,106,0.55) 45%, rgba(214,177,106,0) 75%)',
        }}
      />

      {/* Radial Golden Streak Shards */}
      {streaks.map((s) => {
        const rad = (s.angle * Math.PI) / 180;
        const tx = Math.cos(rad) * s.distance;
        const ty = Math.sin(rad) * s.distance;
        return (
          <motion.span
            key={s.id}
            initial={{ x: 0, y: 0, scaleX: 0.3, opacity: 1, rotate: s.angle }}
            animate={{ x: tx, y: ty, scaleX: 1.25, opacity: 0, rotate: s.angle }}
            transition={{ duration: 0.58, ease: [0.16, 1, 0.3, 1] }}
            style={{ width: s.length, height: 3 }}
            className="absolute rounded-full bg-gradient-to-r from-[#C5A46D] via-[#FFF4CC] to-white shadow-[0_0_12px_rgba(248,231,185,0.9)]"
          />
        );
      })}

      {/* Outer Glowing Gold Embers */}
      {embers.map((e) => {
        const rad = (e.angle * Math.PI) / 180;
        const tx = Math.cos(rad) * e.distance;
        const ty = Math.sin(rad) * e.distance;
        return (
          <motion.span
            key={e.id}
            initial={{ x: 0, y: 0, scale: 0.5, opacity: 1 }}
            animate={{ x: tx, y: ty, scale: 0, opacity: 0 }}
            transition={{ duration: 0.64, delay: 0.03, ease: [0.16, 1, 0.3, 1] }}
            style={{ width: e.size, height: e.size }}
            className="absolute rounded-full bg-gradient-to-tr from-[#B68B42] via-[#F6E2A5] to-white shadow-[0_0_12px_rgba(246,226,165,0.95)]"
          />
        );
      })}
    </div>
  );
};

export interface TourStageTransitionBannerProps {
  testId: string;
  copy: TourTransitionCopy;
  reducedMotion: boolean;
  /** Optional smooth countdown duration (ms). Omit to wait patiently until the user taps «متابعة». */
  autoAdvanceMs?: number;
  onContinue: () => void;
  onSkip: () => void;
}

/**
 * فاصل حركي سينمائي هادئ بين المحطات الكبرى مع زر «متابعة» متوهج ينطلق بشرارات ذهبية عند الضغط.
 */
export const TourStageTransitionBanner: React.FC<TourStageTransitionBannerProps> = ({
  testId,
  copy,
  reducedMotion,
  autoAdvanceMs,
  onContinue,
  onSkip,
}) => {
  const [isBursting, setIsBursting] = useState(false);
  const burstTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (burstTimerRef.current) {
        window.clearTimeout(burstTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onSkip();
      } else if (e.key === 'Enter' || e.key === ' ') {
        const activeTag = document.activeElement?.tagName?.toLowerCase();
        if (activeTag === 'button') return;
        e.preventDefault();
        if (isBursting) return;
        if (reducedMotion) {
          onContinue();
          return;
        }
        setIsBursting(true);
        burstTimerRef.current = window.setTimeout(() => {
          onContinue();
        }, TOUR_TIMINGS.sparkBurstMs);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isBursting, reducedMotion, onContinue, onSkip]);

  const handleSparkContinue = () => {
    if (isBursting) return;
    if (reducedMotion) {
      onContinue();
      return;
    }
    setIsBursting(true);
    burstTimerRef.current = window.setTimeout(() => {
      onContinue();
    }, TOUR_TIMINGS.sparkBurstMs);
  };

  const embers = useMemo(
    () =>
      Array.from({ length: 12 }, (_, idx) => ({
        id: idx,
        x: (idx - 5.5) * 34,
        yStart: 36 + (idx % 3) * 18,
        yEnd: -68 - (idx % 4) * 22,
        delay: (idx % 5) * 0.16,
        size: idx % 3 === 0 ? 5 : 3.5,
      })),
    [],
  );

  return (
    <motion.div
      data-testid={testId}
      dir="rtl"
      initial={{ opacity: reducedMotion ? 1 : 0 }}
      animate={{ opacity: isBursting ? 0 : 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: reducedMotion ? 0.01 : isBursting ? 0.52 : 0.42, ease: [0.16, 1, 0.3, 1] }}
      className="fixed inset-0 z-[10000] flex flex-col items-center justify-center p-6 text-center text-white select-none overflow-hidden"
      style={{
        background:
          'radial-gradient(circle at 50% 44%, rgba(16, 42, 46, 0.96) 0%, rgba(15, 23, 42, 0.985) 56%, rgba(6, 9, 14, 0.995) 100%)',
      }}
    >
      {/* Persistent Skip Button */}
      <div className="fixed top-3 left-3 sm:top-6 sm:left-6 z-20 pt-safe">
        <button
          type="button"
          data-testid="tour-skip-btn"
          onClick={onSkip}
          className="inline-flex items-center gap-1.5 min-h-[42px] sm:min-h-[38px] px-3.5 py-2 rounded-xl text-xs sm:text-sm font-medium text-slate-300 hover:text-white bg-white/8 hover:bg-white/14 border border-white/12 transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F6E2A5]"
        >
          <span>تخطّي الجولة</span>
          <X size={14} />
        </button>
      </div>

      {/* Central Ambient Golden Flare */}
      <motion.div
        aria-hidden="true"
        initial={reducedMotion ? { opacity: 0.45 } : { scale: 0.68, opacity: 0 }}
        animate={
          reducedMotion
            ? { opacity: 0.45 }
            : { scale: [0.88, 1.1, 0.98], opacity: [0.24, 0.5, 0.36] }
        }
        transition={{ duration: 2.2, ease: [0.16, 1, 0.3, 1] }}
        className="pointer-events-none absolute w-[24rem] h-[24rem] sm:w-[34rem] sm:h-[34rem] rounded-full"
        style={{
          background:
            'radial-gradient(circle, rgba(214,177,106,0.22) 0%, rgba(6,78,59,0.18) 45%, rgba(0,0,0,0) 72%)',
        }}
      />

      {/* Rising Golden Embers */}
      {!reducedMotion && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          {embers.map((e) => (
            <motion.span
              key={e.id}
              initial={{ x: e.x, y: e.yStart, opacity: 0, scale: 0.4 }}
              animate={{ x: e.x * 1.15, y: e.yEnd, opacity: [0, 0.85, 0], scale: [0.4, 1.1, 0] }}
              transition={{ duration: 2.1, delay: e.delay, repeat: Infinity, repeatDelay: 0.6, ease: 'easeOut' }}
              style={{ width: e.size, height: e.size }}
              className="absolute rounded-full bg-gradient-to-t from-[#C5A46D] to-[#FFF4CC] shadow-[0_0_10px_rgba(248,231,185,0.85)]"
            />
          ))}
        </div>
      )}

      {/* Main Kinetic Content */}
      <div className="relative z-10 max-w-lg mx-auto flex flex-col items-center">
        {/* Spinning Tahbeer Star Flare */}
        <motion.div
          initial={reducedMotion ? { opacity: 1 } : { scale: 0.48, rotate: -90, opacity: 0 }}
          animate={{ scale: 1, rotate: 0, opacity: 1 }}
          transition={{ duration: reducedMotion ? 0.01 : 0.68, ease: [0.16, 1, 0.3, 1] }}
          className="mb-4"
        >
          <TahbeerStarMark size={58} />
        </motion.div>

        {/* Quiet Kicker */}
        <motion.p
          initial={reducedMotion ? { opacity: 1 } : { opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: reducedMotion ? 0.01 : 0.42, delay: reducedMotion ? 0 : 0.1 }}
          className="text-xs sm:text-sm font-medium text-[#E7C27D] mb-2 tracking-wide"
        >
          {copy.kicker}
        </motion.p>

        {/* Bold Kinetic Headline */}
        <motion.h2
          initial={reducedMotion ? { opacity: 1 } : { opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{
            duration: reducedMotion ? 0.01 : 0.5,
            delay: reducedMotion ? 0 : 0.18,
            ease: [0.16, 1, 0.3, 1],
          }}
          className="text-xl sm:text-3xl font-semibold text-white leading-snug"
          style={{ textWrap: 'balance' }}
        >
          {copy.headline}
        </motion.h2>

        {/* Sweeping Golden Flare Line via clipPath (zero scaleX pixelation) */}
        <motion.div
          initial={{
            clipPath: reducedMotion ? 'inset(0 0 0 0%)' : 'inset(0 0 0 100%)',
            opacity: 0.85,
          }}
          animate={{ clipPath: 'inset(0 0 0 0%)', opacity: 1 }}
          transition={{
            duration: reducedMotion ? 0.01 : 0.76,
            delay: reducedMotion ? 0 : 0.26,
            ease: [0.22, 1, 0.36, 1],
          }}
          className="w-48 sm:w-64 h-[2px] my-4 rounded-full bg-gradient-to-l from-[#C5A46D] via-[#FFF4CC] to-transparent shadow-[0_0_14px_rgba(248,231,185,0.72)]"
        />

        {/* Supporting Line */}
        <motion.p
          initial={reducedMotion ? { opacity: 1 } : { opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: reducedMotion ? 0.01 : 0.45, delay: reducedMotion ? 0 : 0.34 }}
          className="text-xs sm:text-base text-slate-300 leading-relaxed max-w-md"
        >
          {copy.detail}
        </motion.p>

        {/* Sparkly Explosive Continue Button */}
        <motion.div
          initial={reducedMotion ? { opacity: 1 } : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: reducedMotion ? 0.01 : 0.45, delay: reducedMotion ? 0 : 0.44 }}
          className="relative mt-8 inline-flex items-center justify-center py-2"
        >
          {!reducedMotion && !isBursting && (
            <>
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 inset-y-2 rounded-2xl border-2 border-[#FFF4CC]/80 tahbeer-tour-pulse-ring"
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 inset-y-2 rounded-2xl border-2 border-[#E7C27D]/65 tahbeer-tour-pulse-ring-delayed"
              />
              {[
                { x: -64, y: -18, delay: 0, size: 5 },
                { x: 68, y: -16, delay: 0.4, size: 5.5 },
                { x: -54, y: 22, delay: 0.8, size: 4.5 },
                { x: 56, y: 22, delay: 1.15, size: 4.5 },
              ].map((sp, i) => (
                <motion.span
                  key={i}
                  aria-hidden="true"
                  initial={{ x: sp.x * 0.75, y: sp.y * 0.75, opacity: 0, scale: 0.4 }}
                  animate={{
                    x: [sp.x * 0.8, sp.x * 1.15, sp.x * 0.85],
                    y: [sp.y * 0.8, sp.y * 1.2 - 5, sp.y * 0.85],
                    opacity: [0, 1, 0],
                    scale: [0.4, 1.2, 0.3],
                  }}
                  transition={{
                    duration: 2.0,
                    delay: sp.delay,
                    repeat: Infinity,
                    ease: 'easeInOut',
                  }}
                  style={{ width: sp.size, height: sp.size }}
                  className="pointer-events-none absolute rounded-full bg-gradient-to-tr from-[#C5A46D] via-[#FFF4CC] to-white shadow-[0_0_10px_rgba(255,244,204,0.95)]"
                />
              ))}
            </>
          )}

          <GoldenSparkBurst active={isBursting} reducedMotion={reducedMotion} />

          <motion.button
            type="button"
            data-testid="tour-transition-continue-btn"
            onClick={handleSparkContinue}
            whileHover={reducedMotion ? undefined : { scale: 1.04 }}
            whileTap={reducedMotion ? undefined : { scale: 0.95 }}
            animate={
              isBursting
                ? { scale: [1, 1.16, 0.86], opacity: [1, 1, 0] }
                : { scale: 1, opacity: 1 }
            }
            transition={{ duration: isBursting ? 0.35 : 0.2 }}
            className={`relative z-10 overflow-hidden inline-flex items-center justify-center gap-2.5 min-h-[48px] px-8 py-3 rounded-2xl bg-gradient-to-l from-[#B98D43] via-[#F2D791] to-[#C5A46D] text-[#0F172A] text-sm sm:text-base font-semibold border border-[#FFF4CC]/80 cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFF4CC] ${
              !reducedMotion && !isBursting ? 'tahbeer-cta-glow' : ''
            }`}
          >
            {!reducedMotion && !isBursting && (
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 left-0 w-16 bg-gradient-to-r from-transparent via-white/75 to-transparent tahbeer-cta-sheen"
              />
            )}
            <span className="relative z-10">{copy.actionLabel || 'متابعة'}</span>
            <motion.span
              className="relative z-10 inline-flex"
              animate={reducedMotion || isBursting ? undefined : { x: [0, -4, 0] }}
              transition={{ duration: 1.25, repeat: Infinity, ease: 'easeInOut' }}
            >
              <ArrowLeft size={17} />
            </motion.span>
          </motion.button>
        </motion.div>

        {/* Crisp Progress Bar via clipPath (zero scaleX stretching or edge pixelation) */}
        {autoAdvanceMs && !reducedMotion && !isBursting && (
          <div className="mt-5 w-40 h-1 rounded-full bg-white/12 overflow-hidden">
            <motion.div
              initial={{ clipPath: 'inset(0 0 0 100%)' }}
              animate={{ clipPath: 'inset(0 0 0 0%)' }}
              transition={{ duration: autoAdvanceMs / 1000, ease: 'linear' }}
              className="w-full h-full rounded-full bg-gradient-to-l from-[#C5A46D] to-[#FFF4CC]"
            />
          </div>
        )}
      </div>
    </motion.div>
  );
};

export interface TourStarOutroProps {
  reducedMotion: boolean;
}

/**
 * ختام الجولة: تظهر نجمة تحبير بوضوح في المنتصف، ثم تدور بنعومة وتصغر حتى تختفي مع شرارات خفيفة ويزول التعتيم.
 */
export const TourStarOutro: React.FC<TourStarOutroProps> = ({ reducedMotion }) => {
  const dust = useMemo(
    () =>
      Array.from({ length: 12 }, (_, idx) => {
        const angle = (idx * 360) / 12;
        const dist = 54 + (idx % 2) * 26;
        return { id: idx, angle, dist };
      }),
    [],
  );

  if (reducedMotion) {
    return (
      <div
        data-testid="tour-closing-star-outro"
        dir="rtl"
        className="fixed inset-0 z-[10000] flex items-center justify-center bg-[#070C14]/50 pointer-events-none select-none"
      >
        <TahbeerStarMark size={76} />
      </div>
    );
  }

  return (
    <motion.div
      data-testid="tour-closing-star-outro"
      dir="rtl"
      initial={{ opacity: 0.78 }}
      animate={{ opacity: [0.78, 0.72, 0] }}
      transition={{ duration: 1.58, times: [0, 0.58, 1], ease: [0.22, 1, 0.36, 1] }}
      className="fixed inset-0 z-[10000] flex items-center justify-center bg-[#070C14]/78 pointer-events-none select-none overflow-hidden"
    >
      {/* Golden Halo Behind the Star */}
      <motion.div
        aria-hidden="true"
        initial={{ scale: 0.3, opacity: 0 }}
        animate={{ scale: [0.3, 1.35, 0.1], opacity: [0, 0.85, 0] }}
        transition={{ duration: 1.5, times: [0, 0.38, 1], ease: [0.22, 1, 0.36, 1] }}
        className="absolute w-44 h-44 rounded-full"
        style={{
          background:
            'radial-gradient(circle, rgba(248,231,185,0.45) 0%, rgba(197,164,109,0.22) 45%, rgba(0,0,0,0) 72%)',
        }}
      />

      {/* Golden Dust Ring Released as Star Spins & Shrinks */}
      {dust.map((d) => {
        const rad = (d.angle * Math.PI) / 180;
        const tx = Math.cos(rad) * d.dist;
        const ty = Math.sin(rad) * d.dist;
        return (
          <motion.span
            key={d.id}
            initial={{ x: 0, y: 0, scale: 0, opacity: 0 }}
            animate={{ x: [0, tx], y: [0, ty], scale: [0, 1.1, 0], opacity: [0, 0.95, 0] }}
            transition={{ duration: 0.95, delay: 0.48, ease: 'easeOut' }}
            className="absolute w-1.5 h-1.5 rounded-full bg-[#FFF4CC] shadow-[0_0_10px_rgba(248,231,185,0.9)]"
          />
        );
      })}

      {/* Tahbeer Star: Phase 1 (Pop-in clearly) -> Phase 2 (Spin 540deg & Shrink to 0) */}
      <motion.div
        initial={{ scale: 0.3, rotate: -45, opacity: 0 }}
        animate={{
          scale: [0.3, 1.22, 1.05, 0],
          rotate: [-45, 0, 90, 540],
          opacity: [0, 1, 1, 0],
        }}
        transition={{
          duration: 1.55,
          times: [0, 0.28, 0.46, 1],
          ease: [0.22, 1, 0.36, 1],
        }}
      >
        <TahbeerStarMark size={92} />
      </motion.div>
    </motion.div>
  );
};
