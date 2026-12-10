/**
 * @module packages/ui/primitives/FormField
 * مكون حقل النموذج المتكامل (FormField) الذي يربط التسمية ورسائل التحقق الأمني والوصول.
 */

import React from 'react';
import { Label } from './Label';

export interface FormFieldProps {
  id: string;
  label: string;
  required?: boolean;
  hint?: string;
  error?: string;
  children: React.ReactNode;
  className?: string;
}

/**
 * غلاف حقل نموذج قياسي يحافظ على التسمية ورسائل الخطأ ومعايير ARIA.
 */
export const FormField: React.FC<FormFieldProps> = ({
  id,
  label,
  required = false,
  hint,
  error,
  children,
  className = '',
}) => {
  const hintId = hint ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;

  return (
    <div className={['tb-font-body flex flex-col gap-1.5', className].join(' ')}>
      <Label htmlFor={id} requiredIndicator={required}>
        {label}
      </Label>
      {children}
      {error ? (
        <p id={errorId} role="alert" className="text-xs font-medium text-red-600 dark:text-red-400">
          {error}
        </p>
      ) : (
        hint && (
          <p id={hintId} className="text-xs text-slate-500 dark:text-slate-400">
            {hint}
          </p>
        )
      )}
    </div>
  );
};
