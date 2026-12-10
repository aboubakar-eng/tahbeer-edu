/**
 * @module packages/ui/primitives/Button
 * مكون الزر المعياري (Button) في نظام تصميم تحبير 2.0 (Tahbeer Emerald).
 */

import React from 'react';
import { Loader2 } from 'lucide-react';

export type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'gold' | 'destructive';
export type ButtonSize = 'sm' | 'md' | 'lg' | 'icon';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  isLoading?: boolean;
  startIcon?: React.ReactNode;
  endIcon?: React.ReactNode;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    'bg-[#064E3B] text-white hover:bg-[#04392A] dark:bg-emerald-600 dark:text-white dark:hover:bg-emerald-500 border border-transparent shadow-xs',
  secondary:
    'bg-[#0F172A] text-white hover:bg-slate-800 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700 border border-transparent',
  outline:
    'bg-transparent text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800/70',
  ghost:
    'bg-transparent text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/60 border border-transparent',
  gold:
    'bg-[#C5A46D] text-[#0F172A] hover:bg-[#b5935c] border border-transparent font-semibold',
  destructive:
    'bg-red-700 text-white hover:bg-red-800 dark:bg-red-600 dark:hover:bg-red-500 border border-transparent',
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: 'h-9 px-3.5 text-xs rounded-md gap-1.5',
  md: 'h-10 px-4 text-sm rounded-lg gap-2',
  lg: 'h-11 px-5 text-base rounded-lg gap-2.5',
  icon: 'h-10 w-10 p-0 rounded-lg justify-center',
};

/**
 * زر تفاعلي متوافق مع RTL ومعايير الوصول WCAG AA.
 */
export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className = '',
      variant = 'primary',
      size = 'md',
      isLoading = false,
      disabled,
      startIcon,
      endIcon,
      children,
      type = 'button',
      ...props
    },
    ref
  ) => {
    const isDisabled = disabled || isLoading;

    return (
      <button
        ref={ref}
        type={type}
        disabled={isDisabled}
        aria-busy={isLoading || undefined}
        className={[
          'tb-font-body tb-motion inline-flex items-center justify-center font-medium whitespace-nowrap shrink-0 select-none',
          'transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#064E3B] dark:focus-visible:ring-emerald-400 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-950',
          'disabled:opacity-50 disabled:pointer-events-none cursor-pointer',
          VARIANT_CLASSES[variant],
          SIZE_CLASSES[size],
          className,
        ]
          .filter(Boolean)
          .join(' ')}
        {...props}
      >
        {isLoading ? (
          <Loader2 className="h-4 w-4 animate-spin shrink-0" aria-hidden="true" />
        ) : (
          startIcon && <span className="shrink-0 inline-flex">{startIcon}</span>
        )}
        {children && <span className="truncate">{children}</span>}
        {!isLoading && endIcon && <span className="shrink-0 inline-flex">{endIcon}</span>}
      </button>
    );
  }
);

Button.displayName = 'Button';
