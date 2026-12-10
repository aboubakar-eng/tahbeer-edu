import React, { useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Sparkles, ArrowLeft, CheckCircle2, Star, BookOpen, Award } from 'lucide-react';
import { BaraaLogo } from './BrandComponents';

const STORAGE_ENABLED_KEY = 'sms_welcome_return_enabled';
const STORAGE_COHORT_KEY = 'sms_welcome_return_cohort_v';
const STORAGE_FRESH_LOGIN_KEY = 'sms_welcome_return_fresh_login';

const TITLE_PREFIXES = new Set([
  'أ.',
  'أ/',
  'أ',
  'استاذ',
  'أستاذ',
  'الأستاذ',
  'الاستاذ',
  'شيخ',
  'الشيخ',
  'د.',
  'د/',
  'المعلم',
  'معلم',
]);

/**
 * Extracts the teacher/user's first name cleanly (e.g. "محمد عبدالله" -> "محمد").
 */
export function extractUserFirstName(rawName?: string | null): string {
  if (!rawName || typeof rawName !== 'string') return '';
  const cleaned = rawName.trim();
  if (!cleaned) return '';

  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '';

  if (parts.length > 1 && TITLE_PREFIXES.has(parts[0])) {
    return parts[1];
  }
  return parts[0];
}

export function isWelcomeReturnCelebrationEnabled(): boolean {
  if (typeof window === 'undefined') return true;
  const val = localStorage.getItem(STORAGE_ENABLED_KEY);
  return val === null ? true : val === 'true';
}

export function setWelcomeReturnCelebrationEnabled(enabled: boolean): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(STORAGE_ENABLED_KEY, enabled ? 'true' : 'false');
  window.dispatchEvent(
    new CustomEvent('sms-welcome-celebration-config-changed', {
      detail: { enabled },
    }),
  );
}

export function getWelcomeReturnCohortVersion(): string {
  if (typeof window === 'undefined') return '1';
  return localStorage.getItem(STORAGE_COHORT_KEY) || '1';
}

export function resetWelcomeReturnCelebrationForAllUsers(): void {
  if (typeof window === 'undefined') return;
  const current = parseInt(getWelcomeReturnCohortVersion(), 10) || 1;
  const next = String(current + 1);
  localStorage.setItem(STORAGE_COHORT_KEY, next);
  window.dispatchEvent(
    new CustomEvent('sms-welcome-celebration-config-changed', {
      detail: { cohort: next },
    }),
  );
}

export function markFreshLoginForWelcomeCelebration(): void {
  if (typeof window === 'undefined') return;
  sessionStorage.setItem(STORAGE_FRESH_LOGIN_KEY, 'true');
}

export function consumeFreshLoginForWelcomeCelebration(): boolean {
  if (typeof window === 'undefined') return false;
  const val = sessionStorage.getItem(STORAGE_FRESH_LOGIN_KEY);
  if (val === 'true') {
    sessionStorage.removeItem(STORAGE_FRESH_LOGIN_KEY);
    return true;
  }
  return false;
}

export function hasUserSeenWelcomeReturn(userKey: string): boolean {
  if (typeof window === 'undefined' || !userKey) return false;
  const cohort = getWelcomeReturnCohortVersion();
  return localStorage.getItem(`sms_welcome_return_seen_v${cohort}_${userKey}`) === 'true';
}

export function markWelcomeReturnSeenForUser(userKey: string): void {
  if (typeof window === 'undefined' || !userKey) return;
  const cohort = getWelcomeReturnCohortVersion();
  localStorage.setItem(`sms_welcome_return_seen_v${cohort}_${userKey}`, 'true');
}

export interface WelcomeReturnCelebrationModalProps {
  isOpen: boolean;
  userFullName?: string;
  siteName?: string;
  onClose: () => void;
}

export const WelcomeReturnCelebrationModal: React.FC<
  WelcomeReturnCelebrationModalProps
> = ({ isOpen, userFullName, siteName = 'تحبير', onClose }) => {
  const firstName = useMemo(
    () => extractUserFirstName(userFullName),
    [userFullName],
  );

  const particles = useMemo(
    () =>
      Array.from({ length: 18 }, (_, i) => ({
        id: i,
        angle: (i * 360) / 18,
        distance: 110 + (i % 3) * 45,
        size: i % 2 === 0 ? 6 : 4,
        delay: (i % 6) * 0.08,
        duration: 2.6 + (i % 4) * 0.4,
      })),
    [],
  );

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.35 }}
          className="fixed inset-0 z-[10000] flex items-center justify-center p-4 bg-[#07111E]/85 backdrop-blur-md overflow-hidden select-none"
          dir="rtl"
          onClick={onClose}
        >
          {/* Ambient radial glow */}
          <motion.div
            initial={{ scale: 0.6, opacity: 0 }}
            animate={{ scale: [0.9, 1.15, 1], opacity: [0.25, 0.45, 0.35] }}
            transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
            className="absolute w-[34rem] h-[34rem] rounded-full bg-gradient-to-tr from-[#064E3B]/40 via-[#C5A46D]/25 to-[#304B68]/40 blur-3xl pointer-events-none"
          />

          {/* Rotating Islamic Geometric Ring */}
          <motion.div
            animate={{ rotate: 360 }}
            transition={{ duration: 90, repeat: Infinity, ease: 'linear' }}
            className="absolute w-[30rem] h-[30rem] sm:w-[38rem] sm:h-[38rem] text-[#C5A46D]/15 pointer-events-none"
          >
            <svg viewBox="0 0 200 200" className="w-full h-full" fill="none">
              <circle
                cx="100"
                cy="100"
                r="92"
                stroke="currentColor"
                strokeWidth="0.8"
                strokeDasharray="4 4"
              />
              <circle cx="100" cy="100" r="78" stroke="currentColor" strokeWidth="0.6" />
              <g transform="translate(100 100)" stroke="currentColor" strokeWidth="0.9">
                <rect x="-52" y="-52" width="104" height="104" />
                <rect x="-52" y="-52" width="104" height="104" transform="rotate(45)" />
                <rect x="-52" y="-52" width="104" height="104" transform="rotate(22.5)" opacity="0.5" />
                <rect x="-52" y="-52" width="104" height="104" transform="rotate(67.5)" opacity="0.5" />
              </g>
            </svg>
          </motion.div>

          {/* Celebratory Golden Burst Particles */}
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            {particles.map((p) => {
              const rad = (p.angle * Math.PI) / 180;
              const tx = Math.cos(rad) * p.distance;
              const ty = Math.sin(rad) * p.distance;
              return (
                <motion.div
                  key={p.id}
                  initial={{ x: 0, y: 0, scale: 0, opacity: 0 }}
                  animate={{
                    x: [0, tx, tx * 1.15],
                    y: [0, ty, ty * 1.15],
                    scale: [0, 1.3, 0],
                    opacity: [0, 0.95, 0],
                  }}
                  transition={{
                    duration: p.duration,
                    delay: p.delay,
                    repeat: Infinity,
                    repeatDelay: 0.8,
                    ease: 'easeOut',
                  }}
                  style={{ width: p.size, height: p.size }}
                  className="absolute rounded-full bg-gradient-to-r from-[#FDE68A] to-[#D9952C] shadow-[0_0_12px_#D9952C]"
                />
              );
            })}
          </div>

          {/* Main Celebration Card */}
          <motion.div
            initial={{ opacity: 0, scale: 0.86, y: 28 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 16 }}
            transition={{ type: 'spring', stiffness: 260, damping: 22 }}
            onClick={(e) => e.stopPropagation()}
            className="relative z-10 w-full max-w-lg rounded-3xl bg-gradient-to-b from-[#0F172A] via-[#132238] to-[#0B1524] border border-[#C5A46D]/40 shadow-[0_25px_70px_rgba(0,0,0,0.65)] p-6 sm:p-8 text-center text-white overflow-hidden"
          >
            {/* Top decorative gold bar */}
            <div className="absolute top-0 inset-x-0 h-1.5 bg-gradient-to-r from-[#064E3B] via-[#D9952C] to-[#064E3B]" />

            {/* Floating Emblem Badge */}
            <motion.div
              initial={{ scale: 0, rotate: -12 }}
              animate={{ scale: 1, rotate: 0 }}
              transition={{ type: 'spring', stiffness: 280, damping: 18, delay: 0.12 }}
              className="mx-auto mb-5 relative w-20 h-20 sm:w-24 sm:h-24 flex items-center justify-center"
            >
              <motion.div
                animate={{ scale: [1, 1.16, 1], opacity: [0.35, 0.65, 0.35] }}
                transition={{ duration: 2.5, repeat: Infinity, ease: 'easeInOut' }}
                className="absolute inset-0 rounded-3xl bg-gradient-to-tr from-[#064E3B] to-[#D9952C] blur-xl"
              />
              <div className="relative w-full h-full rounded-3xl bg-gradient-to-b from-white via-[#FAF9F6] to-[#F3EBE3] border-2 border-[#C5A46D] shadow-xl flex items-center justify-center p-3">
                <BaraaLogo className="w-full h-full" />
              </div>
              <motion.div
                animate={{ rotate: [0, 15, -15, 0], scale: [1, 1.15, 1] }}
                transition={{ duration: 2.2, repeat: Infinity }}
                className="absolute -top-2 -right-2 w-7 h-7 rounded-full bg-[#D9952C] text-white flex items-center justify-center shadow-md border border-white/40"
              >
                <Sparkles size={14} />
              </motion.div>
            </motion.div>

            {/* Personalized Welcome Pill */}
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.22 }}
              className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-[#C5A46D]/15 border border-[#C5A46D]/40 text-[#FDE68A] text-xs font-bold mb-3"
            >
              <Star size={13} className="text-[#D9952C] fill-[#D9952C]" />
              <span>
                {firstName ? `أهلاً بك مجدداً، ${firstName}` : 'أهلاً بك مجدداً'}
              </span>
            </motion.div>

            {/* Main Hero Title: عوداً حميداً في تحبير */}
            <motion.h2
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.32 }}
              className="text-2xl sm:text-3xl font-black tracking-tight bg-gradient-to-l from-white via-[#FDE68A] to-white bg-clip-text text-transparent mb-2.5 leading-snug"
            >
              عوداً حميداً في تحبير
            </motion.h2>

            <motion.p
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.42 }}
              className="text-xs sm:text-sm text-slate-300 font-medium leading-relaxed max-w-md mx-auto mb-6"
            >
              يسعدنا استقبالك في الإصدار المحدّث من منصة{' '}
              <span className="text-[#FDE68A] font-bold">{siteName}</span>، بتجربة أسرع وأدوات متكاملة لمتابعة الحلقات وإصدار الكشوف والتقارير الذكية.
            </motion.p>

            {/* Feature Highlights Grid */}
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.52 }}
              className="grid grid-cols-3 gap-2.5 mb-6 text-center"
            >
              <div className="p-2.5 rounded-2xl bg-white/5 border border-white/10 flex flex-col items-center gap-1.5">
                <div className="w-8 h-8 rounded-xl bg-emerald-500/20 text-emerald-300 flex items-center justify-center">
                  <BookOpen size={16} />
                </div>
                <span className="text-[11px] font-bold text-slate-200">كشف الطالب الرسمي</span>
              </div>
              <div className="p-2.5 rounded-2xl bg-white/5 border border-white/10 flex flex-col items-center gap-1.5">
                <div className="w-8 h-8 rounded-xl bg-amber-500/20 text-amber-300 flex items-center justify-center">
                  <Award size={16} />
                </div>
                <span className="text-[11px] font-bold text-slate-200">تقارير مخصصة شاملة</span>
              </div>
              <div className="p-2.5 rounded-2xl bg-white/5 border border-white/10 flex flex-col items-center gap-1.5">
                <div className="w-8 h-8 rounded-xl bg-sky-500/20 text-sky-300 flex items-center justify-center">
                  <CheckCircle2 size={16} />
                </div>
                <span className="text-[11px] font-bold text-slate-200">إعداد مقررات سريع</span>
              </div>
            </motion.div>

            {/* Primary CTA Button */}
            <motion.button
              type="button"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.62 }}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={onClose}
              className="w-full py-3 px-6 rounded-2xl bg-gradient-to-l from-[#064E3B] via-[#0A684E] to-[#064E3B] hover:brightness-110 text-white text-xs sm:text-sm font-bold border border-[#C5A46D]/50 shadow-lg shadow-emerald-950/50 flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>انطلق إلى مساحة العمل</span>
              <ArrowLeft size={16} />
            </motion.button>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
