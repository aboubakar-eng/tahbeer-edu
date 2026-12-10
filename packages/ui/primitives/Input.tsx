/**
 * @module packages/ui/primitives/Input
 * مكون حقل الإدخال المعياري (Input) المتوافق مع RTL والخصائص المنطقية.
 */

import React from 'react';

export type InputSize = 'sm' | 'md' | 'lg';

export interface InputProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'size'> {
  inputSize?: InputSize;
  hasError?: boolean;
  startAdornment?: React.ReactNode;
  endAdornment?: React.ReactNode;
  mono?: boolean;
}

const HEIGHT_CLASSES: Record<InputSize, string> = {
  sm: 'h-9 text-xs',
  md: 'h-10 text-sm',
  lg: 'h-11 text-base',
};

/**
 * حقل إدخال نصي أو رقمي مع دعم الأيقونات الجانبية وحالات الخطأ.
 */
export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  (
    {
      className = '',
      inputSize = 'md',
      hasError = false,
      startAdornment,
      endAdornment,
      mono = false,
      disabled,
      ...props
    },
    ref
  ) => {
    return (
      <div className="relative flex items-center w-full">
        {startAdornment && (
          <span className="pointer-events-none absolute inset-y-0 start-0 flex items-center ps-3 text-slate-400 dark:text-slate-500">
            {startAdornment}
          </span>
        )}
        <input
          ref={ref}
          disabled={disabled}
          aria-invalid={hasError || undefined}
          className={[
            'tb-motion w-full rounded-lg border bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100',
            'placeholder:text-slate-400 dark:placeholder:text-slate-500',
            'transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2',
            mono ? 'tb-font-mono' : 'tb-font-body',
             HEIGHT_CLASSES[inputSize],
            startAdornment ? 'ps-9' : 'ps-3.5',
            endAdornment ? 'pe-9' : 'pe-3.5',
            hasError
              ? 'border-red-600 dark:border-red-500 focus-visible:ring-red-600'
              : 'border-slate-300 dark:border-slate-700 focus-visible:border-[#064E3B] focus-visible:ring-[#064E3B]/30 dark:focus-visible:border-emerald-500 dark:focus-visible:ring-emerald-500/30',
            'disabled:bg-slate-100 dark:disabled:bg-slate-800/60 disabled:text-slate-400 disabled:cursor-not-allowed',
            className,
          ]
            .filter(Boolean)
            .join(' ')}
          {...props}
        />
        {endAdornment && (
          <span className="absolute inset-y-0 end-0 flex items-center pe-3 text-slate-400 dark:text-slate-500">
            {endAdornment}
          </span>
        )}
      </div>
    );
  }
);

Input.displayName = 'Input';
