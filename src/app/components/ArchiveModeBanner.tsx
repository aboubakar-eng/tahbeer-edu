import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';
import { MonthArchive } from '../../types';

export interface ArchiveModeBannerProps {
  archive: MonthArchive;
  onExitArchiveMode: () => void;
}

export function ArchiveModeBanner({
  archive,
  onExitArchiveMode,
}: ArchiveModeBannerProps) {
  const hasRange = Boolean(archive.startDate && archive.endDate);

  return (
    <div
      data-testid="archive-mode-banner"
      role="status"
      aria-live="polite"
      className="sticky top-0 z-50 w-full bg-rose-700 text-white border-b-2 border-rose-900 shadow-md px-3 sm:px-5 py-2.5"
      dir="rtl"
    >
      <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2.5">
        <div className="flex items-start sm:items-center gap-2.5 min-w-0">
          <div className="p-1.5 rounded-lg bg-rose-800/80 border border-rose-500/50 shrink-0 mt-0.5 sm:mt-0">
            <AlertTriangle size={18} className="text-amber-300" />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-black text-xs sm:text-sm tracking-tight">
                أنت الآن في وضع استعراض الأرشيف التاريخي (للقراءة فقط): {archive.name}
              </span>
              {hasRange && (
                <span
                  className="text-[11px] font-mono bg-rose-800/80 px-2 py-0.5 rounded-md border border-rose-500/40"
                  dir="ltr"
                >
                  {archive.startDate} — {archive.endDate}
                </span>
              )}
            </div>
            <p className="text-[11px] text-rose-100 font-medium mt-0.5">
              التعديل والمزامنة والحفظ معطلة لحماية السجل التاريخي من أي تغيير.
            </p>
          </div>
        </div>

        <button
          type="button"
          data-testid="exit-archive-mode-btn"
          onClick={onExitArchiveMode}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white text-rose-800 hover:bg-rose-50 font-black text-xs shadow-sm transition-colors cursor-pointer shrink-0 active:scale-95"
        >
          <RotateCcw size={14} />
          <span>العودة للدورة الحالية</span>
        </button>
      </div>
    </div>
  );
}
