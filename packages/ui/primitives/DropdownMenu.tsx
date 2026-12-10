/**
 * @module packages/ui/primitives/DropdownMenu
 * مكون القائمة المنسدلة (Dropdown Menu) المتوافق مع اتجاه RTL ولوحة المفاتيح.
 */

import React, { useState, useRef, useEffect } from 'react';
import { ChevronDown } from 'lucide-react';

export interface DropdownMenuItem {
  id: string;
  label: string;
  icon?: React.ReactNode;
  destructive?: boolean;
  disabled?: boolean;
  onSelect: () => void;
}

export interface DropdownMenuProps {
  triggerLabel: string;
  items: DropdownMenuItem[];
  align?: 'start' | 'end';
  className?: string;
}

/**
 * قائمة إجراءات منسدلة متوافقة مع قارئات الشاشة واتجاه RTL.
 */
export const DropdownMenu: React.FC<DropdownMenuProps> = ({
  triggerLabel,
  items,
  align = 'end',
  className = '',
}) => {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handleOutsideClick = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [open]);

  return (
    <div ref={containerRef} className={['relative inline-block text-start', className].join(' ')}>
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
        className="tb-font-body tb-motion inline-flex items-center justify-between gap-2 h-10 px-3.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm font-medium text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#064E3B] cursor-pointer whitespace-nowrap shrink-0"
      >
        <span>{triggerLabel}</span>
        <ChevronDown className="h-4 w-4 text-slate-500 shrink-0" aria-hidden="true" />
      </button>

      {open && (
        <div
          role="menu"
          className={[
            'tb-font-body absolute z-40 mt-1.5 min-w-44 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-1.5 shadow-lg',
            align === 'end' ? 'end-0' : 'start-0',
          ].join(' ')}
        >
          {items.map((item) => (
            <button
              key={item.id}
              type="button"
              role="menuitem"
              disabled={item.disabled}
              onClick={() => {
                if (item.disabled) return;
                item.onSelect();
                setOpen(false);
              }}
              className={[
                'flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-start transition-colors cursor-pointer whitespace-nowrap',
                item.destructive
                  ? 'text-red-700 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40'
                  : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800',
                'disabled:opacity-40 disabled:pointer-events-none',
              ].join(' ')}
            >
              {item.icon && <span className="shrink-0">{item.icon}</span>}
              <span className="truncate">{item.label}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
};
