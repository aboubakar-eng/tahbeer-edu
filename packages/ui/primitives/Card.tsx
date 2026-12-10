/**
 * @module packages/ui/primitives/Card
 * مكون البطاقة الهيكلية (Card) بارتفاع موحد (Single-Elevation Depth) وحدود دقيقة.
 */

import React from 'react';

export interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  padding?: 'none' | 'sm' | 'md' | 'lg';
}

const PADDING_MAP = {
  none: 'p-0',
  sm: 'p-4',
  md: 'p-5',
  lg: 'p-6',
};

/**
 * حاوية بطاقة قياسية بحدود دقيقة دون تداخل بطاقات مكدسة.
 */
export const Card = React.forwardRef<HTMLDivElement, CardProps>(
  ({ className = '', padding = 'md', children, ...props }, ref) => (
    <div
      ref={ref}
      className={[
        'tb-font-body rounded-xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100',
        PADDING_MAP[padding],
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      {...props}
    >
      {children}
    </div>
  )
);
Card.displayName = 'Card';

export const CardHeader: React.FC<React.HTMLAttributes<HTMLDivElement>> = ({
  className = '',
  children,
  ...props
}) => (
  <div className={['flex flex-col gap-1 pb-4 border-b border-slate-100 dark:border-slate-800/80', className].join(' ')} {...props}>
    {children}
  </div>
);

export const CardTitle: React.FC<React.HTMLAttributes<HTMLHeadingElement>> = ({
  className = '',
  children,
  ...props
}) => (
  <h3
    className={['tb-font-heading text-base font-semibold tracking-tight text-slate-900 dark:text-slate-100', className].join(' ')}
    {...props}
  >
    {children}
  </h3>
);

export const CardDescription: React.FC<React.HTMLAttributes<HTMLParagraphElement>> = ({
  className = '',
  children,
  ...props
}) => (
  <p className={['tb-font-body text-xs text-slate-500 dark:text-slate-400', className].join(' ')} {...props}>
    {children}
  </p>
);

export const CardContent: React.FC<React.HTMLAttributes<HTMLDivElement>> = ({
  className = '',
  children,
  ...props
}) => (
  <div className={['pt-4', className].join(' ')} {...props}>
    {children}
  </div>
);

export const CardFooter: React.FC<React.HTMLAttributes<HTMLDivElement>> = ({
  className = '',
  children,
  ...props
}) => (
  <div
    className={['flex items-center justify-end gap-2 pt-4 mt-4 border-t border-slate-100 dark:border-slate-800/80', className].join(' ')}
    {...props}
  >
    {children}
  </div>
);
