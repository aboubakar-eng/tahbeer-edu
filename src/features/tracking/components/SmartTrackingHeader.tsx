/**
 * @module features/tracking/components/SmartTrackingHeader
 * الشريط العلوي لجلسة الرصد الذكي (إغلاق، التبديل للرصد الكلاسيكي، والتنقل السريع بين الطلاب).
 */

import React from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';

interface SmartTrackingHeaderProps {
  currentIndex: number;
  totalStudents: number;
  onBack: () => void;
  onSwitchToClassic: () => void;
  onNavigate: (direction: 'prev' | 'next') => void;
  isReadOnlyArchive?: boolean;
}

export function SmartTrackingHeader({
  currentIndex,
  totalStudents,
  onBack,
  onSwitchToClassic,
  onNavigate,
  isReadOnlyArchive = false,
}: SmartTrackingHeaderProps) {
  return (
    <header className="bg-white border-b border-slate-200/90 shadow-2xs px-3 sm:px-4 pb-2.5 sm:pb-3 pt-[calc(0.625rem+env(safe-area-inset-top,0px))] sm:pt-[calc(0.75rem+env(safe-area-inset-top,0px))] shrink-0 z-20">
      <div className="max-w-4xl mx-auto flex items-center justify-between gap-2">
        {/* Right: Close + Clean Title */}
        <div className="flex items-center gap-2">
          <button
            onClick={onBack}
            title="إغلاق والعودة"
            className="w-8 h-8 sm:w-9 sm:h-9 flex items-center justify-center rounded-xl bg-slate-100 hover:bg-slate-200 active:scale-95 text-slate-700 transition-all cursor-pointer font-black text-sm"
          >
            <X size={18} />
          </button>
          <div className="flex items-center gap-1.5">
            <span className="text-xs sm:text-sm font-black text-slate-800">
              الرصد الذكي
            </span>
            {isReadOnlyArchive ? (
              <span className="text-[11px] font-black text-rose-700 bg-rose-50 border border-rose-200 px-2 py-0.5 rounded-lg">
                وضع الأرشيف (للقراءة فقط)
              </span>
            ) : (
              <button
                onClick={onSwitchToClassic}
                className="hidden md:flex text-[11px] font-bold text-slate-500 hover:text-slate-800 px-2 py-0.5 rounded-lg hover:bg-slate-100 transition-colors"
                title="التحويل إلى وضع الرصد اليدوي الكلاسيكي"
              >
                (التبديل للكلاسيكي)
              </button>
            )}
          </div>
        </div>

        {/* Center/Left: Student Count & Rapid Navigation */}
        <div className="flex items-center gap-1 sm:gap-1.5">
          <button
            onClick={() => onNavigate('prev')}
            disabled={currentIndex <= 0}
            title="الطالب السابق"
            className="w-8 h-8 sm:w-8.5 sm:h-8.5 flex items-center justify-center rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 disabled:opacity-30 disabled:cursor-not-allowed text-slate-700 transition-all cursor-pointer"
          >
            <ChevronRight size={17} />
          </button>
          <span className="text-xs font-black text-slate-700 bg-slate-100 px-2.5 py-1 rounded-lg border border-slate-200/80 min-w-16 text-center">
            {currentIndex + 1} من {totalStudents}
          </span>
          <button
            onClick={() => onNavigate('next')}
            disabled={currentIndex >= totalStudents - 1}
            title="الطالب التالي"
            className="w-8 h-8 sm:w-8.5 sm:h-8.5 flex items-center justify-center rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 disabled:opacity-30 disabled:cursor-not-allowed text-slate-700 transition-all cursor-pointer"
          >
            <ChevronLeft size={17} />
          </button>
        </div>
      </div>
    </header>
  );
}
