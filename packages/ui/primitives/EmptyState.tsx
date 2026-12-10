/**
 * @module packages/ui/primitives/EmptyState
 * مكون الحالة الفارغة (Empty State) بنصوص عربية موجزة وإجراء أولي واضح.
 */

import React from 'react';

export interface EmptyStateProps {
  title: string;
  description?: string;
  icon?: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
}

/**
 * حالة فارغة نظيفة خالية من الحشو أو البيانات الوهمية.
 */
export const EmptyState: React.FC<EmptyStateProps> = ({
  title,
  description,
  icon,
  action,
  className = '',
}) => {
  return (
    <div
      className={[
        'tb-font-body flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 dark:border-slate-800 bg-slate-50/40 dark:bg-slate-900/40 px-6 py-10 text-center',
        className,
      ].join(' ')}
    >
      {icon && (
        <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-950/5 dark:bg-emerald-950/50 text-[#064E3B] dark:text-emerald-400">
          {icon}
        </div>
      )}
      <h4 className="tb-font-heading text-sm font-semibold text-slate-900 dark:text-slate-100">
        {title}
      </h4>
      {description && (
        <p className="mt-1 max-w-sm text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
          {description}
        </p>
      )}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
};
