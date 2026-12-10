/**
 * @module packages/ui/primitives/Alert
 * مكون التنبيه الدلالي (Alert) المتوافق مع معايير الوصول (role="alert").
 */

import React from 'react';
import { AlertCircle, CheckCircle2, Info, AlertTriangle } from 'lucide-react';

export type AlertVariant = 'info' | 'success' | 'warning' | 'danger';

export interface AlertProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: AlertVariant;
  title?: string;
  icon?: React.ReactNode;
}

const ALERT_STYLES: Record<AlertVariant, string> = {
  info: 'bg-sky-50/80 text-sky-950 border-sky-200 dark:bg-sky-950/30 dark:text-sky-100 dark:border-sky-800/70',
  success: 'bg-emerald-50/80 text-emerald-950 border-emerald-200 dark:bg-emerald-950/30 dark:text-emerald-100 dark:border-emerald-800/70',
  warning: 'bg-amber-50/80 text-amber-950 border-amber-200 dark:bg-amber-950/30 dark:text-amber-100 dark:border-amber-800/70',
  danger: 'bg-red-50/80 text-red-950 border-red-200 dark:bg-red-950/30 dark:text-red-100 dark:border-red-800/70',
};

const DEFAULT_ICONS: Record<AlertVariant, React.ReactNode> = {
  info: <Info className="h-4 w-4 text-sky-700 dark:text-sky-400 shrink-0 mt-0.5" aria-hidden="true" />,
  success: <CheckCircle2 className="h-4 w-4 text-emerald-700 dark:text-emerald-400 shrink-0 mt-0.5" aria-hidden="true" />,
  warning: <AlertTriangle className="h-4 w-4 text-amber-700 dark:text-amber-400 shrink-0 mt-0.5" aria-hidden="true" />,
  danger: <AlertCircle className="h-4 w-4 text-red-700 dark:text-red-400 shrink-0 mt-0.5" aria-hidden="true" />,
};

/**
 * رسالة تنبيه سياقية واضحة بدون حواف جانبية سميكة، مع أيقونة وعنوان.
 */
export const Alert: React.FC<AlertProps> = ({
  className = '',
  variant = 'info',
  title,
  icon,
  children,
  ...props
}) => {
  return (
    <div
      role="alert"
      className={[
        'tb-font-body flex items-start gap-3 rounded-xl border p-4 text-sm',
        ALERT_STYLES[variant],
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      {...props}
    >
      {icon ?? DEFAULT_ICONS[variant]}
      <div className="flex-1 min-w-0">
        {title && <h4 className="tb-font-heading font-semibold text-sm mb-1">{title}</h4>}
        {children && <div className="text-xs leading-relaxed opacity-90">{children}</div>}
      </div>
    </div>
  );
};
