import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ArrowLeft, X } from 'lucide-react';
import {
  TOUR_TIMINGS,
  TourUpdateMessage,
  getTourUpdateMessages,
} from '../tourConfig';
import { GoldenSparkBurst, TahbeerStarMark } from './TahbeerStarMark';

export interface TourOpeningStageProps {
  firstName?: string;
  reducedMotion: boolean;
  messages?: TourUpdateMessage[];
  onCompleteOpening: () => void;
  onSkip: () => void;
}

type OpeningPhase = 'star_intro' | 'line_draw' | 'messages' | 'ready' | 'bursting';

export const TourOpeningStage: React.FC<TourOpeningStageProps> = ({
  firstName,
  reducedMotion,
  messages,
  onCompleteOpening,
  onSkip,
}) => {
  const updateMessages = messages && messages.length > 0 ? messages : getTourUpdateMessages();

  const [phase, setPhase] = useState<OpeningPhase>(reducedMotion ? 'messages' : 'star_intro');
  const [messageIndex, setMessageIndex] = useState<number>(0);
  const burstTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (burstTimerRef.current !== null) {
        window.clearTimeout(burstTimerRef.current);
        burstTimerRef.current = null;
      }
    };
  }, []);

  // Sequenced star -> crisp golden line reveal -> update messages -> ready CTA
  useEffect(() => {
    if (reducedMotion) {
      if (phase === 'star_intro' || phase === 'line_draw') {
        setPhase('messages');
      }
      return;
    }

    if (phase === 'star_intro') {
      const timer = window.setTimeout(() => setPhase('line_draw'), TOUR_TIMINGS.starIntroMs);
      return () => window.clearTimeout(timer);
    }

    if (phase === 'line_draw') {
      const timer = window.setTimeout(() => setPhase('messages'), TOUR_TIMINGS.goldLineDrawMs);
      return () => window.clearTimeout(timer);
    }
  }, [phase, reducedMotion]);

  // Step through update phrases one by one with comfortable reading time
  useEffect(() => {
    if (phase !== 'messages') return;
    if (updateMessages.length === 0) {
      setPhase('ready');
      return;
    }

    const timer = window.setTimeout(() => {
      if (messageIndex < updateMessages.length - 1) {
        setMessageIndex((prev) => prev + 1);
      } else {
        setPhase('ready');
      }
    }, TOUR_TIMINGS.messageReadMs);

    return () => window.clearTimeout(timer);
  }, [phase, messageIndex, updateMessages.length]);

  const handleAdvanceMessage = () => {
    if (phase !== 'messages') return;
    if (messageIndex < updateMessages.length - 1) {
      setMessageIndex((prev) => prev + 1);
    } else {
      setPhase('ready');
    }
  };

  const handleStartTour = () => {
    if (phase === 'bursting') return;
    if (reducedMotion) {
      onCompleteOpening();
      return;
    }
    setPhase('bursting');
    if (burstTimerRef.current !== null) {
      window.clearTimeout(burstTimerRef.current);
    }
    burstTimerRef.current = window.setTimeout(() => {
      burstTimerRef.current = null;
      onCompleteOpening();
    }, TOUR_TIMINGS.sparkBurstMs);
  };

  // Desktop keyboard support: Escape skips, Enter/Space advances message or starts tour
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onSkip();
        return;
      }
      if (e.key === 'Enter' || e.key === ' ') {
        const activeTag = document.activeElement?.tagName?.toLowerCase();
        if (activeTag === 'button') return;
        if (phase === 'messages') {
          e.preventDefault();
          if (messageIndex < updateMessages.length - 1) {
            setMessageIndex((prev) => prev + 1);
          } else {
            setPhase('ready');
          }
        } else if (phase === 'ready') {
          e.preventDefault();
          if (reducedMotion) {
            onCompleteOpening();
          } else {
            setPhase('bursting');
            if (burstTimerRef.current !== null) {
              window.clearTimeout(burstTimerRef.current);
            }
            burstTimerRef.current = window.setTimeout(() => {
              burstTimerRef.current = null;
              onCompleteOpening();
            }, TOUR_TIMINGS.sparkBurstMs);
          }
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [phase, messageIndex, updateMessages.length, reducedMotion, onCompleteOpening, onSkip]);

  const currentMessage = updateMessages[messageIndex];
  const isLineVisible = phase !== 'star_intro';
  const showHeadline = phase !== 'star_intro' || reducedMotion;

  const ambientParticles = [
    { top: '12%', left: '14%', size: 4, delay: 0.1, duration: 4.8 },
    { top: '18%', left: '82%', size: 5, delay: 0.8, duration: 5.4 },
    { top: '28%', left: '24%', size: 3.5, delay: 1.4, duration: 4.2 },
    { top: '25%', left: '72%', size: 4.5, delay: 2.1, duration: 5.8 },
    { top: '38%', left: '8%', size: 5, delay: 0.4, duration: 6.1 },
    { top: '42%', left: '90%', size: 4, delay: 1.7, duration: 5.0 },
    { top: '55%', left: '16%', size: 3.5, delay: 2.6, duration: 4.6 },
    { top: '58%', left: '84%', size: 5.5, delay: 0.9, duration: 5.5 },
    { top: '70%', left: '22%', size: 4, delay: 1.2, duration: 5.2 },
    { top: '74%', left: '76%', size: 4.5, delay: 2.3, duration: 4.9 },
    { top: '84%', left: '12%', size: 5, delay: 0.5, duration: 5.7 },
    { top: '86%', left: '86%', size: 4, delay: 1.9, duration: 4.4 },
    { top: '16%', left: '48%', size: 3.5, delay: 1.1, duration: 5.3 },
    { top: '82%', left: '52%', size: 4.5, delay: 2.8, duration: 5.9 },
  ];

  const ambientCornerStars = [
    { top: '16%', left: '20%', size: 14, delay: 0.3, duration: 5.2 },
    { top: '20%', left: '78%', size: 12, delay: 1.5, duration: 6.0 },
    { top: '76%', left: '18%', size: 13, delay: 2.2, duration: 5.6 },
    { top: '78%', left: '80%', size: 15, delay: 0.9, duration: 6.4 },
  ];

  return (
    <motion.div
      data-testid="tour-opening-stage"
      dir="rtl"
      initial={{ opacity: reducedMotion ? 1 : 0 }}
      animate={{ opacity: phase === 'bursting' ? 0 : 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: reducedMotion ? 0.01 : 0.45, ease: [0.16, 1, 0.3, 1] }}
      className="fixed inset-0 z-[10000] flex flex-col items-center justify-center p-5 sm:p-8 text-white select-none overflow-hidden"
      style={{
        background:
          'radial-gradient(circle at 50% 40%, rgba(16, 42, 46, 0.96) 0%, rgba(15, 23, 42, 0.985) 52%, rgba(7, 11, 18, 0.995) 100%)',
      }}
    >
      {/* 1. Animated Emerald & Muted Gold Breathing Ambient Aura Orbs */}
      <motion.div
        aria-hidden="true"
        animate={
          reducedMotion
            ? undefined
            : {
                scale: [1, 1.08, 1],
                opacity: [0.85, 1, 0.85],
              }
        }
        transition={{ duration: 7.5, repeat: Infinity, ease: 'easeInOut' }}
        className="pointer-events-none absolute top-[40%] left-1/2 -translate-x-1/2 -translate-y-1/2 w-[26rem] h-[26rem] sm:w-[40rem] sm:h-[40rem] rounded-full"
        style={{
          background:
            'radial-gradient(circle, rgba(197, 164, 109, 0.18) 0%, rgba(6, 78, 59, 0.22) 42%, rgba(0, 0, 0, 0) 72%)',
        }}
      />

      {!reducedMotion && (
        <>
          {/* Secondary Drifting Emerald & Gold Nebulae */}
          <motion.div
            aria-hidden="true"
            animate={{ x: [0, 26, -18, 0], y: [0, -22, 14, 0], opacity: [0.35, 0.6, 0.35] }}
            transition={{ duration: 13, repeat: Infinity, ease: 'easeInOut' }}
            className="pointer-events-none absolute -top-24 -right-24 w-80 h-80 sm:w-[28rem] sm:h-[28rem] rounded-full"
            style={{
              background:
                'radial-gradient(circle, rgba(16, 185, 129, 0.16) 0%, rgba(6, 78, 59, 0.08) 48%, rgba(0, 0, 0, 0) 74%)',
            }}
          />
          <motion.div
            aria-hidden="true"
            animate={{ x: [0, -24, 18, 0], y: [0, 18, -20, 0], opacity: [0.3, 0.55, 0.3] }}
            transition={{ duration: 15, repeat: Infinity, ease: 'easeInOut' }}
            className="pointer-events-none absolute -bottom-28 -left-24 w-80 h-80 sm:w-[28rem] sm:h-[28rem] rounded-full"
            style={{
              background:
                'radial-gradient(circle, rgba(246, 226, 165, 0.14) 0%, rgba(197, 164, 109, 0.07) 48%, rgba(0, 0, 0, 0) 74%)',
            }}
          />

          {/* 2. Slow Counter-Rotating Tahbeer Celestial Geometric Rings (Crisp Vector SVG) */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[22rem] h-[22rem] sm:w-[36rem] sm:h-[36rem] opacity-75"
          >
            <motion.svg
              viewBox="0 0 400 400"
              fill="none"
              animate={{ rotate: 360 }}
              transition={{ duration: 54, repeat: Infinity, ease: 'linear' }}
              className="absolute inset-0 w-full h-full"
            >
              <circle
                cx="200"
                cy="200"
                r="184"
                stroke="rgba(231, 194, 125, 0.14)"
                strokeWidth="1"
                strokeDasharray="4 10"
              />
              <rect
                x="78"
                y="78"
                width="244"
                height="244"
                rx="18"
                stroke="rgba(197, 164, 109, 0.11)"
                strokeWidth="1"
                transform="rotate(45 200 200)"
              />
            </motion.svg>

            <motion.svg
              viewBox="0 0 400 400"
              fill="none"
              animate={{ rotate: -360 }}
              transition={{ duration: 72, repeat: Infinity, ease: 'linear' }}
              className="absolute inset-0 w-full h-full"
            >
              <circle
                cx="200"
                cy="200"
                r="142"
                stroke="rgba(246, 226, 165, 0.1)"
                strokeWidth="1"
                strokeDasharray="2 12"
              />
              <rect
                x="104"
                y="104"
                width="192"
                height="192"
                rx="14"
                stroke="rgba(16, 185, 129, 0.14)"
                strokeWidth="1"
              />
            </motion.svg>
          </div>

          {/* 3. Subtle Architectural Golden Corner Brackets Framing the Page */}
          <div aria-hidden="true" className="pointer-events-none fixed inset-4 sm:inset-7 z-0">
            <span className="absolute top-0 right-0 w-7 h-7 border-t border-r border-[#C5A46D]/30 rounded-tr-xl" />
            <span className="absolute bottom-0 right-0 w-7 h-7 border-b border-r border-[#C5A46D]/25 rounded-br-xl" />
            <span className="absolute bottom-0 left-0 w-7 h-7 border-b border-l border-[#C5A46D]/25 rounded-bl-xl" />
          </div>

          {/* 4. Gently Rising Twinkling Golden Dust Motes Across the Viewport */}
          <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
            {ambientParticles.map((p, idx) => (
              <motion.span
                key={`mote-${idx}`}
                style={{
                  top: p.top,
                  left: p.left,
                  width: p.size,
                  height: p.size,
                }}
                initial={{ opacity: 0, y: 8, scale: 0.5 }}
                animate={{
                  opacity: [0, 0.8, 0.25, 0.9, 0],
                  y: [8, -14, -26],
                  scale: [0.5, 1.15, 0.65],
                }}
                transition={{
                  duration: p.duration,
                  delay: p.delay,
                  repeat: Infinity,
                  ease: 'easeInOut',
                }}
                className="absolute rounded-full bg-gradient-to-tr from-[#C5A46D] via-[#F6E2A5] to-white shadow-[0_0_8px_rgba(246,226,165,0.8)]"
              />
            ))}

            {/* Twinkling Miniature Tahbeer Stars Around the Stage */}
            {ambientCornerStars.map((st, idx) => (
              <motion.span
                key={`cstar-${idx}`}
                style={{ top: st.top, left: st.left }}
                initial={{ opacity: 0.12, scale: 0.7, rotate: 0 }}
                animate={{
                  opacity: [0.16, 0.68, 0.16],
                  scale: [0.75, 1.08, 0.75],
                  rotate: [0, 45, 90],
                }}
                transition={{
                  duration: st.duration,
                  delay: st.delay,
                  repeat: Infinity,
                  ease: 'easeInOut',
                }}
                className="absolute inline-flex"
              >
                <TahbeerStarMark size={st.size} />
              </motion.span>
            ))}
          </div>
        </>
      )}

      {/* Persistent Skip Button from the very first moment */}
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

      {/* Center Stage Content */}
      <div className="relative z-10 w-full max-w-xl mx-auto flex flex-col items-center text-center">
        {/* Top Star Stage (Rotates smoothly then descends to draw the golden line) */}
        <div className="relative h-20 sm:h-24 flex items-center justify-center mb-2">
          <AnimatePresence>
            {(phase === 'star_intro' || reducedMotion) && (
              <motion.div
                key="intro-star"
                initial={
                  reducedMotion
                    ? { opacity: 1, scale: 1 }
                    : { opacity: 0, scale: 0.55, rotate: -40 }
                }
                animate={
                  reducedMotion
                    ? { opacity: 1, scale: 1, rotate: 0 }
                    : { opacity: 1, scale: 1, rotate: 180 }
                }
                exit={
                  reducedMotion
                    ? { opacity: 0 }
                    : { opacity: 0, y: 54, scale: 0.45, transition: { duration: 0.35 } }
                }
                transition={{ duration: reducedMotion ? 0.01 : 1.05, ease: [0.16, 1, 0.3, 1] }}
              >
                <TahbeerStarMark size={reducedMotion ? 56 : 72} />
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Optional Personalized First Name Kicker (Clean unboxed typography) */}
        {showHeadline && firstName && (
          <motion.p
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: reducedMotion ? 0.01 : 0.45 }}
            className="text-xs sm:text-sm text-[#E7C27D] font-medium mb-2 tracking-wide"
          >
            حيّاك الله يا {firstName}
          </motion.p>
        )}

        {/* Main Hero Title */}
        <motion.h1
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: showHeadline ? 1 : 0, y: showHeadline ? 0 : 12 }}
          transition={{ duration: reducedMotion ? 0.01 : 0.5, ease: [0.16, 1, 0.3, 1] }}
          className="text-2xl sm:text-4xl font-semibold text-white leading-snug tracking-tight max-w-lg"
          style={{ textWrap: 'balance' }}
        >
          أهلًا بك في تحبير بحلّته الجديدة
        </motion.h1>

        {/* RTL Crisp Golden Underline Track drawn via clipPath (zero scaleX pixelation) */}
        <div className="relative w-64 sm:w-80 h-8 mt-3 mb-7 flex items-center justify-center">
          <motion.div
            initial={{
              clipPath: reducedMotion ? 'inset(0 0 0 0%)' : 'inset(0 0 0 100%)',
              opacity: reducedMotion ? 1 : 0.5,
            }}
            animate={{
              clipPath: isLineVisible ? 'inset(0 0 0 0%)' : 'inset(0 0 0 100%)',
              opacity: isLineVisible ? 1 : 0,
            }}
            transition={{
              duration: reducedMotion ? 0.01 : 0.85,
              ease: [0.22, 1, 0.36, 1],
            }}
            className="w-full h-[2.5px] rounded-full bg-gradient-to-l from-[#C5A46D] via-[#F6E2A5] to-[#C5A46D]/70 shadow-[0_0_14px_rgba(197,164,109,0.5)]"
          />

          {/* Gliding Star Tip moving smoothly from Right (0%) to Left (100%) */}
          {!reducedMotion && isLineVisible && (
            <motion.div
              initial={{ right: '0%', opacity: 1, rotate: 0, scale: 0.95 }}
              animate={{
                right: '100%',
                opacity: phase === 'line_draw' ? 1 : 0.85,
                rotate: -360,
                scale: phase === 'line_draw' ? 0.9 : 0.68,
              }}
              transition={{
                duration: 0.85,
                ease: [0.22, 1, 0.36, 1],
              }}
              className="absolute top-1/2 -translate-y-1/2 translate-x-1/2 pointer-events-none"
            >
              <TahbeerStarMark size={26} />
            </motion.div>
          )}
        </div>

        {/* Sequential Update Messages OR Ready CTA */}
        <div className="w-full min-h-[188px] sm:min-h-[200px] flex flex-col items-center justify-center">
          <AnimatePresence mode="wait">
            {phase === 'messages' && currentMessage && (
              <motion.div
                key={currentMessage.id}
                data-testid="tour-opening-message"
                initial={reducedMotion ? { opacity: 1 } : { opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reducedMotion ? { opacity: 0 } : { opacity: 0, y: -10 }}
                transition={{ duration: reducedMotion ? 0.01 : 0.42, ease: [0.16, 1, 0.3, 1] }}
                onClick={handleAdvanceMessage}
                className="relative w-full max-w-md cursor-pointer px-3 py-2 space-y-2.5"
              >
                {!reducedMotion && (
                  <>
                    {/* Soft Featherlight Golden Glow Behind the Floating Copy */}
                    <motion.span
                      aria-hidden="true"
                      initial={{ opacity: 0, scale: 0.9 }}
                      animate={{ opacity: [0.45, 0.75, 0.45], scale: [0.96, 1.04, 0.96] }}
                      transition={{ duration: 4.4, repeat: Infinity, ease: 'easeInOut' }}
                      className="pointer-events-none absolute -inset-x-6 -inset-y-4 -z-10 rounded-full"
                      style={{
                        background:
                          'radial-gradient(ellipse at center, rgba(197, 164, 109, 0.14) 0%, rgba(16, 185, 129, 0.06) 45%, rgba(0, 0, 0, 0) 72%)',
                      }}
                    />

                    {/* Soft Floating Stars & Sparkles Gently Drifting Around the Copy */}
                    <motion.span
                      aria-hidden="true"
                      animate={{ y: [-4, 4, -4], rotate: [0, 28, 0], opacity: [0.45, 0.95, 0.45] }}
                      transition={{ duration: 3.6, repeat: Infinity, ease: 'easeInOut' }}
                      className="pointer-events-none absolute -top-2 -left-1 sm:-left-4 inline-flex"
                    >
                      <TahbeerStarMark size={16} />
                    </motion.span>
                    <motion.span
                      aria-hidden="true"
                      animate={{ y: [4, -4, 4], rotate: [0, -32, 0], opacity: [0.35, 0.85, 0.35] }}
                      transition={{ duration: 4.0, delay: 0.5, repeat: Infinity, ease: 'easeInOut' }}
                      className="pointer-events-none absolute bottom-4 -right-1 sm:-right-4 inline-flex"
                    >
                      <TahbeerStarMark size={14} />
                    </motion.span>
                    <motion.span
                      aria-hidden="true"
                      animate={{ y: [0, -10, 0], opacity: [0.2, 0.85, 0.2], scale: [0.7, 1.2, 0.7] }}
                      transition={{ duration: 2.8, delay: 0.2, repeat: Infinity, ease: 'easeInOut' }}
                      className="pointer-events-none absolute top-1/2 -right-3 sm:-right-6 w-1.5 h-1.5 rounded-full bg-[#F6E2A5] shadow-[0_0_8px_rgba(246,226,165,0.9)]"
                    />
                    <motion.span
                      aria-hidden="true"
                      animate={{ y: [0, 10, 0], opacity: [0.2, 0.8, 0.2], scale: [0.7, 1.15, 0.7] }}
                      transition={{ duration: 3.1, delay: 0.7, repeat: Infinity, ease: 'easeInOut' }}
                      className="pointer-events-none absolute top-1/3 -left-3 sm:-left-6 w-1.5 h-1.5 rounded-full bg-[#6EE7B7] shadow-[0_0_8px_rgba(110,231,183,0.85)]"
                    />
                  </>
                )}

                <p className="text-base sm:text-xl font-semibold text-[#F6E2A5] leading-snug drop-shadow-[0_2px_12px_rgba(0,0,0,0.45)]">
                  {currentMessage.headline}
                </p>
                <p className="text-sm sm:text-base text-slate-200 leading-relaxed drop-shadow-[0_1px_10px_rgba(0,0,0,0.4)]">
                  {currentMessage.detail}
                </p>

                {/* Quiet Reading Progress Indicators with Crisp ClipPath Fill */}
                <div className="pt-2.5 flex items-center justify-center gap-1.5">
                  {updateMessages.map((msg, idx) => (
                    <button
                      key={msg.id}
                      type="button"
                      aria-label={`التحديث ${idx + 1}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        setMessageIndex(idx);
                      }}
                      className="min-h-[34px] px-1 flex items-center justify-center cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F6E2A5] rounded-lg"
                    >
                      <span
                        className={`relative block h-1.5 rounded-full overflow-hidden transition-all duration-300 ${
                          idx === messageIndex
                            ? 'w-9 bg-white/20'
                            : idx < messageIndex
                              ? 'w-3 bg-[#C5A46D]/75'
                              : 'w-3 bg-white/20'
                        }`}
                      >
                        {idx === messageIndex && (
                          <motion.span
                            key={`prog-${msg.id}`}
                            initial={{
                              clipPath: reducedMotion ? 'inset(0 0 0 0%)' : 'inset(0 0 0 100%)',
                            }}
                            animate={{ clipPath: 'inset(0 0 0 0%)' }}
                            transition={{
                              duration: reducedMotion ? 0.01 : TOUR_TIMINGS.messageReadMs / 1000,
                              ease: 'linear',
                            }}
                            className="absolute inset-0 bg-gradient-to-l from-[#C5A46D] via-[#F6E2A5] to-[#FFF4CC] rounded-full"
                          />
                        )}
                      </span>
                    </button>
                  ))}
                </div>

                <p className="text-[11px] text-slate-400">اضغط للانتقال للتحديث التالي</p>
              </motion.div>
            )}

            {(phase === 'ready' || phase === 'bursting') && (
              <motion.div
                key="ready-cta"
                initial={reducedMotion ? { opacity: 1 } : { opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: reducedMotion ? 0.01 : 0.44, ease: [0.16, 1, 0.3, 1] }}
                className="flex flex-col items-center gap-6"
              >
                <motion.p
                  initial={reducedMotion ? { opacity: 1 } : { opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: reducedMotion ? 0.01 : 0.38 }}
                  className="text-xl sm:text-2xl font-semibold text-white"
                >
                  جاهز تجرّب الجديد؟
                </motion.p>

                <div className="relative inline-flex items-center justify-center py-2">
                  {/* Triple Staggered Expanding Golden Shockwave Rings */}
                  {!reducedMotion && phase === 'ready' && (
                    <>
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-x-0 inset-y-2 rounded-2xl border-2 border-[#FFF4CC]/85 tahbeer-tour-pulse-ring"
                      />
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-x-0 inset-y-2 rounded-2xl border-2 border-[#E7C27D]/70 tahbeer-tour-pulse-ring-delayed"
                      />
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-x-0 inset-y-2 rounded-2xl border border-[#C5A46D]/60 tahbeer-tour-pulse-ring-third"
                      />

                      {/* Floating Golden Sparks Orbiting Around the Button */}
                      {[
                        { x: -78, y: -22, delay: 0, size: 5 },
                        { x: 82, y: -18, delay: 0.35, size: 6 },
                        { x: -64, y: 26, delay: 0.7, size: 4.5 },
                        { x: 68, y: 24, delay: 1.05, size: 5 },
                        { x: 0, y: -36, delay: 0.5, size: 5.5 },
                        { x: -24, y: 34, delay: 0.9, size: 4 },
                      ].map((sp, i) => (
                        <motion.span
                          key={i}
                          aria-hidden="true"
                          initial={{ x: sp.x * 0.7, y: sp.y * 0.7, opacity: 0, scale: 0.4 }}
                          animate={{
                            x: [sp.x * 0.75, sp.x * 1.15, sp.x * 0.85],
                            y: [sp.y * 0.75, sp.y * 1.25 - 6, sp.y * 0.85],
                            opacity: [0, 1, 0],
                            scale: [0.4, 1.25, 0.3],
                          }}
                          transition={{
                            duration: 1.8,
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

                  <GoldenSparkBurst active={phase === 'bursting'} reducedMotion={reducedMotion} />

                  <motion.button
                    type="button"
                    data-testid="tour-opening-next-btn"
                    onClick={handleStartTour}
                    whileHover={reducedMotion ? undefined : { scale: 1.04 }}
                    whileTap={reducedMotion ? undefined : { scale: 0.95 }}
                    animate={
                      phase === 'bursting'
                        ? { scale: [1, 1.18, 0.86], opacity: [1, 1, 0] }
                        : { scale: 1, opacity: 1 }
                    }
                    transition={{ duration: phase === 'bursting' ? 0.35 : 0.2 }}
                    className={`relative z-10 overflow-hidden inline-flex items-center justify-center gap-3 min-h-[52px] px-10 py-3.5 rounded-2xl bg-gradient-to-l from-[#B98D43] via-[#F2D791] to-[#C5A46D] text-[#0F172A] text-base sm:text-lg font-semibold border border-[#FFF4CC]/80 cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFF4CC] ${
                      !reducedMotion && phase === 'ready' ? 'tahbeer-cta-glow' : ''
                    }`}
                  >
                    {/* Continuous Metallic Light Sheen Sweep */}
                    {!reducedMotion && phase === 'ready' && (
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-y-0 left-0 w-16 bg-gradient-to-r from-transparent via-white/75 to-transparent tahbeer-cta-sheen"
                      />
                    )}
                    <span className="relative z-10">التالي</span>
                    <motion.span
                      className="relative z-10 inline-flex"
                      animate={
                        reducedMotion || phase !== 'ready'
                          ? undefined
                          : { x: [0, -5, 0] }
                      }
                      transition={{ duration: 1.15, repeat: Infinity, ease: 'easeInOut' }}
                    >
                      <ArrowLeft size={19} />
                    </motion.span>
                  </motion.button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </motion.div>
  );
};
