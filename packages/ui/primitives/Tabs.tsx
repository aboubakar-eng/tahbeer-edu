/**
 * @module packages/ui/primitives/Tabs
 * مكون التبويبات المعياري (Tabs) مع دعم أدوار ARIA (tablist/tab/tabpanel).
 */

import React, { createContext, useContext } from 'react';

interface TabsContextValue {
  activeTab: string;
  onTabChange: (value: string) => void;
}

const TabsContext = createContext<TabsContextValue | null>(null);

export interface TabsProps {
  value: string;
  onValueChange: (value: string) => void;
  children: React.ReactNode;
  className?: string;
}

/**
 * حاوية تبويبات تفاعلية بسطر واحد.
 */
export const Tabs: React.FC<TabsProps> = ({
  value,
  onValueChange,
  children,
  className = '',
}) => {
  return (
    <TabsContext.Provider value={{ activeTab: value, onTabChange: onValueChange }}>
      <div className={['tb-font-body w-full', className].join(' ')}>{children}</div>
    </TabsContext.Provider>
  );
};

export const TabsList: React.FC<React.HTMLAttributes<HTMLDivElement>> = ({
  className = '',
  children,
  ...props
}) => (
  <div
    role="tablist"
    className={[
      'inline-flex items-center gap-1 rounded-xl bg-slate-100 dark:bg-slate-800/80 p-1 border border-slate-200/70 dark:border-slate-800',
      className,
    ].join(' ')}
    {...props}
  >
    {children}
  </div>
);

export interface TabsTriggerProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  value: string;
}

export const TabsTrigger: React.FC<TabsTriggerProps> = ({
  value,
  className = '',
  children,
  ...props
}) => {
  const ctx = useContext(TabsContext);
  const isActive = ctx?.activeTab === value;

  return (
    <button
      type="button"
      role="tab"
      aria-selected={isActive}
      onClick={() => ctx?.onTabChange(value)}
      className={[
        'tb-motion inline-flex items-center justify-center rounded-lg px-3.5 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#064E3B]',
        isActive
          ? 'bg-white dark:bg-slate-900 text-[#064E3B] dark:text-emerald-400 shadow-xs font-semibold'
          : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200',
        className,
      ].join(' ')}
      {...props}
    >
      {children}
    </button>
  );
};

export interface TabsContentProps extends React.HTMLAttributes<HTMLDivElement> {
  value: string;
}

export const TabsContent: React.FC<TabsContentProps> = ({
  value,
  className = '',
  children,
  ...props
}) => {
  const ctx = useContext(TabsContext);
  if (ctx?.activeTab !== value) return null;

  return (
    <div role="tabpanel" className={['mt-4 focus:outline-none', className].join(' ')} {...props}>
      {children}
    </div>
  );
};
