/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * بطاقة الحالة الفارغة عند عدم وجود مقرر مخصص للطالب بعد،
 * مع زر مباشر لإنشاء المقررات الثلاثة (الحفظ، التراكمي، المراجعة).
 */

import React from 'react';
import { BookOpen, Compass, Layers, Award, PlusCircle } from 'lucide-react';

export interface UnconfiguredCurriculumCardProps {
  studentName?: string;
  onCreate: () => void;
  isReadOnly?: boolean;
  actionLabel?: string;
}

export const UnconfiguredCurriculumCard: React.FC<UnconfiguredCurriculumCardProps> = ({
  studentName,
  onCreate,
  isReadOnly = false,
  actionLabel = 'إنشاء مقرر للطالب',
}) => {
  return (
    <div
      className="bg-[#FAF9F6] rounded-3xl border border-[#C5A46D]/35 p-6 sm:p-8 text-center space-y-5 shadow-2xs"
      dir="rtl"
    >
      <div className="mx-auto w-14 h-14 rounded-2xl bg-[#064E3B]/10 border border-[#064E3B]/20 text-[#064E3B] flex items-center justify-center">
        <Compass size={28} />
      </div>

      <div className="space-y-1.5 max-w-md mx-auto">
        <h3 className="text-base sm:text-lg font-black text-[#0F172A]">
          لا يوجد مقرر مخصص {studentName ? `للطالب (${studentName})` : 'لهذا الطالب'} بعد
        </h3>
        <p className="text-xs font-bold text-[#64748B] leading-relaxed">
          أنشئ مقرر الطالب الآن لتحديد مسارات الحفظ الجديد والتراكمي والمراجعة القديمة، وسينعكس تلقائياً في المتابعة والرصد الذكي.
        </p>
      </div>

      <div className="grid grid-cols-3 gap-2 max-w-md mx-auto">
        <div className="rounded-2xl bg-white border border-emerald-200/80 p-2.5 flex flex-col items-center gap-1">
          <BookOpen size={16} className="text-[#064E3B]" />
          <span className="text-[11px] font-black text-slate-800">الحفظ الجديد</span>
        </div>
        <div className="rounded-2xl bg-white border border-amber-200/80 p-2.5 flex flex-col items-center gap-1">
          <Layers size={16} className="text-amber-700" />
          <span className="text-[11px] font-black text-slate-800">التراكمي</span>
        </div>
        <div className="rounded-2xl bg-white border border-indigo-200/80 p-2.5 flex flex-col items-center gap-1">
          <Award size={16} className="text-indigo-700" />
          <span className="text-[11px] font-black text-slate-800">المراجعة</span>
        </div>
      </div>

      {!isReadOnly && (
        <div className="pt-1">
          <button
            type="button"
            data-tour="curriculum-create-btn"
            onClick={onCreate}
            className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-2xl bg-[#064E3B] hover:bg-[#064E3B]/90 active:scale-95 text-white font-black text-xs sm:text-sm shadow-md shadow-[#064E3B]/20 transition-all cursor-pointer"
          >
            <PlusCircle size={18} />
            <span>{actionLabel}</span>
          </button>
        </div>
      )}
    </div>
  );
};
