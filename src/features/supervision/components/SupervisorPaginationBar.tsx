/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * @module src/features/supervision/components/SupervisorPaginationBar
 */

import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

interface SupervisorPaginationBarProps {
  currentPage: number;
  totalPages: number;
  totalItems: number;
  pageSize: number;
  itemLabel?: string;
  onPageChange: (page: number) => void;
}

export const SupervisorPaginationBar: React.FC<SupervisorPaginationBarProps> = ({
  currentPage,
  totalPages,
  totalItems,
  pageSize,
  itemLabel = 'عنصر',
  onPageChange,
}) => {
  if (totalPages <= 1) return null;

  const startItem = (currentPage - 1) * pageSize + 1;
  const endItem = Math.min(currentPage * pageSize, totalItems);

  return (
    <div
      className="bg-white rounded-2xl border border-slate-200/90 p-2.5 shadow-2xs flex items-center justify-between gap-2"
      dir="rtl"
    >
      <button
        type="button"
        disabled={currentPage <= 1}
        onClick={() => onPageChange(currentPage - 1)}
        className="h-9 px-3.5 rounded-xl bg-slate-50 hover:bg-emerald-50 border border-slate-200 disabled:opacity-35 disabled:pointer-events-none text-slate-800 hover:text-[#064E3B] font-black text-xs flex items-center gap-1 cursor-pointer shrink-0 transition-colors"
      >
        <ChevronRight size={15} />
        <span>السابق</span>
      </button>

      <div className="flex flex-col items-center justify-center text-center min-w-0">
        <div className="flex items-center gap-1.5 text-xs font-black text-slate-900 tabular-nums">
          <span>صفحة</span>
          <span className="px-2 py-0.5 rounded-lg bg-emerald-50 text-[#064E3B] border border-emerald-200 font-mono">
            {currentPage} من {totalPages}
          </span>
        </div>
        <span className="text-[10px] font-bold text-slate-500 mt-0.5 tabular-nums">
          عرض {startItem}–{endItem} من {totalItems} {itemLabel}
        </span>
      </div>

      <button
        type="button"
        disabled={currentPage >= totalPages}
        onClick={() => onPageChange(currentPage + 1)}
        className="h-9 px-3.5 rounded-xl bg-[#064E3B] hover:bg-emerald-900 disabled:bg-slate-100 disabled:text-slate-400 disabled:border-slate-200 disabled:pointer-events-none text-white border border-transparent font-black text-xs flex items-center gap-1 cursor-pointer shrink-0 transition-colors"
      >
        <span>التالي</span>
        <ChevronLeft size={15} />
      </button>
    </div>
  );
};
