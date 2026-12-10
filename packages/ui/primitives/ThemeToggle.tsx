/**
 * @module packages/ui/primitives/ThemeToggle
 * مكون تبديل السمة الضوئية (Light / Dark Theme Toggle) لنظام تصميم تحبير 2.0.
 */

import React from 'react';
import { Sun, Moon } from 'lucide-react';
import { TahbeerThemeMode } from '../tokens/tokens';

export interface ThemeToggleProps {
  theme: TahbeerThemeMode;
  onToggle: (nextTheme: TahbeerThemeMode) => void;
  className?: string;
}

/**
 * زر تبديل بين الوضع النهاري (Warm Ivory) والوضع الليلي (Deep Navy).
 */
export const ThemeToggle: React.FC<ThemeToggleProps> = ({
  theme,
  onToggle,
  className = '',
}) => {
  const isDark = theme === 'dark';

  return (
    <button
      type="button"
      onClick={() => onToggle(isDark ? 'light' : 'dark')}
      aria-label={isDark ? 'التبديل إلى الوضع النهاري' : 'التبديل إلى الوضع الليلي'}
      aria-pressed={isDark}
      className={[
        'tb-font-body tb-motion inline-flex items-center gap-2 h-10 px-3.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-medium text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#064E3B] cursor-pointer whitespace-nowrap shrink-0',
        className,
      ].join(' ')}
    >
      {isDark ? (
        <>
          <Sun className="h-4 w-4 text-[#C5A46D] shrink-0" aria-hidden="true" />
          <span>الوضع النهاري</span>
        </>
      ) : (
        <>
          <Moon className="h-4 w-4 text-[#064E3B] shrink-0" aria-hidden="true" />
          <span>الوضع الليلي</span>
        </>
      )}
    </button>
  );
};
