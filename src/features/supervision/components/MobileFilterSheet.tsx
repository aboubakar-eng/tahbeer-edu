/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * @module src/features/supervision/components/MobileFilterSheet
 * نافذة سفلية مدمجة للفلاتر على الجوال لتوفير ارتفاع الشاشة الأولى وإبقاء التصفح سلساً بيد واحدة.
 */

import React from 'react';
import { Calendar, RotateCcw, Search, X } from 'lucide-react';
import type { Circle } from '../../../types';
import type { DeficitDisplayUnit, SupervisionScope } from '../types';

interface MobileFilterSheetProps {
  isOpen: boolean;
  onClose: () => void;
  scope: SupervisionScope;
  onChangeScope: (scope: SupervisionScope) => void;
  selectedDate: string;
  onChangeDate: (date: string) => void;
  selectedCircleId: string;
  onChangeCircleId: (id: string) => void;
  circles: Circle[];
  searchQuery: string;
  onChangeSearchQuery: (q: string) => void;
  unit: DeficitDisplayUnit;
  onChangeUnit: (u: DeficitDisplayUnit) => void;
  onReset: () => void;
}

export const MobileFilterSheet: React.FC<MobileFilterSheetProps> = ({
  isOpen,
  onClose,
  scope,
  onChangeScope,
  selectedDate,
  onChangeDate,
  selectedCircleId,
  onChangeCircleId,
  circles,
  searchQuery,
  onChangeSearchQuery,
  unit,
  onChangeUnit,
  onReset,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50" dir="rtl">
      <button
        type="button"
        aria-label="إغلاق الفلاتر"
        onClick={onClose}
        className="fixed inset-0 bg-slate-950/40 backdrop-blur-[2px] cursor-default"
      />

      <div
        role="dialog"
        aria-modal="true"
        className="fixed inset-x-0 bottom-0 z-50 bg-white rounded-t-3xl border-t border-slate-200 shadow-2xl max-h-[86vh] flex flex-col animate-in slide-in-from-bottom duration-200"
      >
        <div className="pt-3 pb-1 flex justify-center shrink-0">
          <div className="w-10 h-1.5 rounded-full bg-slate-300" />
        </div>

        <div className="px-5 py-3 border-b border-slate-200 flex items-center justify-between shrink-0">
          <h3 className="text-base font-black text-slate-900">خيارات العرض والتصفية</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="min-w-[44px] min-h-[44px] rounded-xl text-slate-500 hover:bg-slate-100 flex items-center justify-center cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-5">
          {/* 1. النطاق الزمني */}
          <div className="space-y-2">
            <label className="text-xs font-bold text-slate-600 block">نطاق المتابعة</label>
            <div className="grid grid-cols-3 gap-1.5 p-1 bg-slate-100 rounded-xl">
              {(
                [
                  { id: 'daily', label: 'يومي' },
                  { id: 'week', label: 'هذا الأسبوع' },
                  { id: 'cycle', label: 'الدورة' },
                ] as const
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onChangeScope(item.id)}
                  className={`min-h-[40px] rounded-lg text-xs font-black transition-colors cursor-pointer ${
                    scope === item.id
                      ? 'bg-white text-[#064E3B] shadow-xs'
                      : 'text-slate-600'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          {/* 2. اختيار تاريخ محدد */}
          {scope !== 'cycle' && (
            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-600 block">التاريخ</label>
              <div className="flex items-center gap-2 border border-slate-200 bg-slate-50 rounded-xl px-3 min-h-[44px]">
                <Calendar size={16} className="text-[#064E3B] shrink-0" />
                <input
                  type="date"
                  value={selectedDate}
                  onChange={(e) => {
                    if (e.target.value) onChangeDate(e.target.value);
                  }}
                  className="w-full bg-transparent text-sm font-mono font-bold text-slate-900 outline-none"
                />
              </div>
            </div>
          )}

          {/* 3. الحلقة */}
          <div className="space-y-2">
            <label className="text-xs font-bold text-slate-600 block">الحلقة</label>
            <select
              value={selectedCircleId}
              onChange={(e) => onChangeCircleId(e.target.value)}
              className="w-full min-h-[44px] px-3 rounded-xl border border-slate-200 bg-slate-50 text-sm font-bold text-slate-900 outline-none focus:border-[#064E3B]"
            >
              <option value="all">جميع الحلقات ({circles.length})</option>
              {circles.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          {/* 4. البحث */}
          <div className="space-y-2">
            <label className="text-xs font-bold text-slate-600 block">بحث سريع</label>
            <div className="relative">
              <Search
                size={16}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => onChangeSearchQuery(e.target.value)}
                placeholder="اسم الطالب أو المعلم أو الحلقة..."
                className="w-full min-h-[44px] pr-10 pl-3 rounded-xl border border-slate-200 bg-slate-50 text-sm font-medium text-slate-900 outline-none focus:border-[#064E3B] focus:bg-white"
              />
            </div>
          </div>

          {/* 5. وحدة عرض الأوجه والأسطر */}
          <div className="space-y-2">
            <label className="text-xs font-bold text-slate-600 block">وحدة عرض المقادير والعجز</label>
            <div className="grid grid-cols-3 gap-1.5 p-1 bg-slate-100 rounded-xl">
              {(
                [
                  { id: 'both', label: 'أوجه وأسطر' },
                  { id: 'pages', label: 'أوجه فقط' },
                  { id: 'lines', label: 'أسطر فقط' },
                ] as const
              ).map((u) => (
                <button
                  key={u.id}
                  type="button"
                  onClick={() => onChangeUnit(u.id)}
                  className={`min-h-[40px] rounded-lg text-xs font-black transition-colors cursor-pointer ${
                    unit === u.id
                      ? 'bg-white text-[#064E3B] shadow-xs'
                      : 'text-slate-600'
                  }`}
                >
                  {u.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="px-5 py-3.5 pb-[calc(0.875rem+env(safe-area-inset-bottom,0px))] border-t border-slate-200 grid grid-cols-3 gap-2 shrink-0">
          <button
            type="button"
            onClick={onReset}
            className="min-h-[44px] rounded-xl border border-slate-200 bg-slate-50 text-slate-700 text-xs font-black flex items-center justify-center gap-1 cursor-pointer"
          >
            <RotateCcw size={14} />
            <span>إعادة</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="col-span-2 min-h-[44px] rounded-xl bg-[#064E3B] hover:bg-emerald-900 text-white text-sm font-black cursor-pointer"
          >
            عرض النتائج
          </button>
        </div>
      </div>
    </div>
  );
};
