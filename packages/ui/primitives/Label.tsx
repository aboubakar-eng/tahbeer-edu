/**
 * @module packages/ui/primitives/Label
 * مكون التسمية التوضيحية للحقول (Label) مع مؤشر الحقل الإلزامي.
 */

import React from 'react';

export interface LabelProps extends React.LabelHTMLAttributes<HTMLLabelElement> {
  requiredIndicator?: boolean;
}

/**
 * تسمية حقل متوافقة مع قارئات الشاشة.
 */
export const Label = React.forwardRef<HTMLLabelElement, LabelProps>(
  ({ className = '', requiredIndicator = false, children, ...props }, ref) => {
    return (
      <label
        ref={ref}
        className={[
          'tb-font-body block text-sm font-medium text-slate-800 dark:text-slate-200 select-none',
          className,
        ]
          .filter(Boolean)
          .join(' ')}
        {...props}
      >
        {children}
        {requiredIndicator && (
          <span className="ms-1 text-red-600 dark:text-red-400" aria-hidden="true">
            *
          </span>
        )}
      </label>
    );
  }
);

Label.displayName = 'Label';
