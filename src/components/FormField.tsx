import React from 'react';

export function FormField({
  label,
  children,
  required = false,
}: {
  label: string;
  children: React.ReactNode;
  required?: boolean;
}) {
  return (
    <div className="space-y-1.5">
      <label className="text-xs font-semibold text-slate-500 block">
        {label}
        {required && <span className="mr-1 text-rose-500">*</span>}
      </label>
      {children}
    </div>
  );
}
