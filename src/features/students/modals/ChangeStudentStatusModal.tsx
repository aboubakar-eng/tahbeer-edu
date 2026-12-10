import React, { useState } from "react";
import {
  Clock, X, UserX, CheckCircle2, SlidersHorizontal
} from "lucide-react";
import { motion } from "motion/react";
import {
  Student
} from "../../../types";

export function ChangeStudentStatusModal({
  isOpen,
  onClose,
  selectedStudents,
  students,
  onApplyStatus,
}: {
  isOpen: boolean;
  onClose: () => void;
  selectedStudents: string[];
  students: Student[];
  onApplyStatus: (status: 'regular' | 'discontinued' | 'on_leave') => void;
}) {
  const [chosenStatus, setChosenStatus] = useState<'regular' | 'discontinued' | 'on_leave'>('regular');
  const targetCount = selectedStudents.length;

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs" dir="rtl">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        className="bg-white rounded-3xl shadow-2xl border border-slate-100 max-w-lg w-full overflow-hidden flex flex-col"
      >
        <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center shadow-xs">
              <SlidersHorizontal size={20} />
            </div>
            <div>
              <h3 className="text-base font-black text-slate-800">تعديل حالة الطالب / الطلاب</h3>
              <p className="text-xs text-slate-500 font-bold mt-0.5">
                تطبيق الحالة على {targetCount} {targetCount === 1 ? 'طالب محدد' : 'طلاب محددين'}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-600 rounded-xl hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        <div className="p-6 space-y-3.5">
          {/* Option 1: Regular (منتظم) */}
          <div
            onClick={() => setChosenStatus('regular')}
            className={`p-4 rounded-2xl border-2 transition-all cursor-pointer flex items-start gap-3.5 ${
              chosenStatus === 'regular'
                ? 'border-emerald-500 bg-emerald-50/50 shadow-sm'
                : 'border-slate-100 hover:border-slate-200 bg-white'
            }`}
          >
            <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0 mt-0.5 shadow-2xs">
              <CheckCircle2 size={20} />
            </div>
            <div className="flex-1">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500"></span>
                <h4 className="text-sm font-black text-emerald-950">منتظم (مستمر بالحلقة)</h4>
              </div>
              <p className="text-xs text-slate-500 font-bold mt-1 leading-relaxed">
                الحالة الطبيعية للطالب، يبقى مسجلاً في حلقته وتُحسب نقاطه ومواظبته وإنجازه الأكاديمي بشكل كامل.
              </p>
            </div>
          </div>

          {/* Option 2: Discontinued (منقطع) */}
          <div
            onClick={() => setChosenStatus('discontinued')}
            className={`p-4 rounded-2xl border-2 transition-all cursor-pointer flex items-start gap-3.5 ${
              chosenStatus === 'discontinued'
                ? 'border-rose-500 bg-rose-50/50 shadow-sm'
                : 'border-slate-100 hover:border-slate-200 bg-white'
            }`}
          >
            <div className="w-9 h-9 rounded-xl bg-rose-100 text-rose-700 flex items-center justify-center shrink-0 mt-0.5 shadow-2xs">
              <UserX size={20} />
            </div>
            <div className="flex-1">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-rose-500"></span>
                <h4 className="text-sm font-black text-rose-950">منقطع (سحب وفصل من الحلقة فوراً)</h4>
              </div>
              <p className="text-xs text-slate-500 font-bold mt-1 leading-relaxed">
                يقوم النظام بسحب وفصل الطالب فوراً من حلقته الحالية، حتى لا يؤثر سلباً على إحصائيات ونسب إنجاز الحلقة والمعلم.
              </p>
            </div>
          </div>

          {/* Option 3: On Leave (في إجازة) */}
          <div
            onClick={() => setChosenStatus('on_leave')}
            className={`p-4 rounded-2xl border-2 transition-all cursor-pointer flex items-start gap-3.5 ${
              chosenStatus === 'on_leave'
                ? 'border-amber-500 bg-amber-50/50 shadow-sm'
                : 'border-slate-100 hover:border-slate-200 bg-white'
            }`}
          >
            <div className="w-9 h-9 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0 mt-0.5 shadow-2xs">
              <Clock size={20} />
            </div>
            <div className="flex-1">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-amber-500"></span>
                <h4 className="text-sm font-black text-amber-950">في إجازة (إجازة رسمية بعذر)</h4>
              </div>
              <p className="text-xs text-slate-500 font-bold mt-1 leading-relaxed">
                تسجيل إجازة معتمدة للطالب. أي غياب يُسجل له خلال فترة الإجازة يتحول تلقائياً إلى غياب بعذر رسمي ولا يخصم من تقييمه.
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 p-5 border-t border-slate-100 bg-slate-50/50">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-100 font-bold text-xs transition-colors cursor-pointer"
          >
            إلغاء
          </button>
          <button
            type="button"
            onClick={() => {
              onApplyStatus(chosenStatus);
              onClose();
            }}
            className="px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-black text-xs shadow-md shadow-indigo-200 transition-all cursor-pointer active:scale-95"
          >
            تطبيق الحالة الآن
          </button>
        </div>
      </motion.div>
    </div>
  );
}
