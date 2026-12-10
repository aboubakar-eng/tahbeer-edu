/**
 * @module packages/ui/primitives/Badge
 * مكون الوسم الدلالي (Badge) لعرض الحالة مع نص واضح (وليس باللون وحده).
 */

import React from 'react';

export type BadgeVariant = 'neutral' | 'emerald' | 'gold' | 'success' | 'warning' | 'danger' | 'info';

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
  mono?: boolean;
}

const BADGE_VARIANTS: Record<BadgeVariant, string> = {
  neutral:
    'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700',
  emerald:
    'bg-emerald-950/10 text-[#064E3B] border-[#064E3B]/20 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800',
  gold:
    'bg-[#FBF7F0] text-[#785C2A] border-[#C5A46D]/40 dark:bg-amber-950/40 dark:text-[#D4B47E] dark:border-[#C5A46D]/30',
  success:
    'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800/60',
  warning:
    'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800/60',
  danger:
    'bg-red-50 text-red-800 border-red-200 dark:bg-red-950/50 dark:text-red-300 dark:border-red-800/60',
  info:
    'bg-sky-50 text-sky-800 border-sky-200 dark:bg-sky-950/50 dark:text-sky-300 dark:border-sky-800/60',
};

/**
 * شارة دلالية مختصرة بسطر واحد (Single-Line).
 */
export const Badge: React.FC<BadgeProps> = ({
  className = '',
  variant = 'neutral',
  mono = false,
  children,
  ...props
}) => {
  return (
    <span
      className={[
        'inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-xs font-medium whitespace-nowrap shrink-0',
        mono ? 'tb-font-mono' : 'tb-font-body',
        BADGE_VARIANTS[variant],
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      {...props}
    >
      {children}
    </span>
  );
};
