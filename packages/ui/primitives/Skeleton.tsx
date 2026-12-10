/**
 * @module packages/ui/primitives/Skeleton
 * مكون هيكل التحميل المؤقت (Skeleton) المتوافق مع prefers-reduced-motion.
 */

import React from 'react';

export interface SkeletonProps extends React.HTMLAttributes<HTMLDivElement> {
  rounded?: 'sm' | 'md' | 'lg' | 'full';
}

const ROUNDED_MAP = {
  sm: 'rounded-sm',
  md: 'rounded-md',
  lg: 'rounded-lg',
  full: 'rounded-full',
};

/**
 * عنصر تحميل هيكلي يحافظ على ثبات أبعاد الواجهة أثناء جلب البيانات.
 */
export const Skeleton: React.FC<SkeletonProps> = ({
  className = 'h-4 w-full',
  rounded = 'md',
  ...props
}) => {
  return (
    <div
      aria-hidden="true"
      className={[
        'tb-motion animate-pulse bg-slate-200/80 dark:bg-slate-800',
        ROUNDED_MAP[rounded],
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      {...props}
    />
  );
};
