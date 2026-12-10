import React, { useState } from "react";
import {
  XCircle, Archive
} from "lucide-react";
import { motion } from "motion/react";

export function _InternalCloseMonthModal({
  onClose,
  onConfirm,
  currentTrackingMonth,
  currentTrackingYear
}: {
  onClose: () => void;
  onConfirm: (name: string, isResetOnly: boolean, newStartDate: string, newTrackingMonth: number, newTrackingYear: number) => void;
  currentTrackingMonth: number;
  currentTrackingYear: number;
}) {
  const [monthName, setMonthName] = useState(() => {
    const date = new Date();
    return date.toLocaleDateString("ar-SA-u-ca-islamic-umalqura", {
      month: "long",
      year: "numeric",
    });
  });
  const [newStartDate, setNewStartDate] = useState("");
  const [showConfirmReset, setShowConfirmReset] = useState(false);
  
  const nextMonthDefault = currentTrackingMonth === 11 ? 0 : currentTrackingMonth + 1;
  const nextYearDefault = currentTrackingMonth === 11 ? currentTrackingYear + 1 : currentTrackingYear;
  
  const [newTrackingMonth, setNewTrackingMonth] = useState(nextMonthDefault);
  const [newTrackingYear, setNewTrackingYear] = useState(nextYearDefault);

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
      />
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 20 }}
        className="relative z-10 w-full max-w-md bg-white rounded-2xl shadow-xl overflow-hidden p-5 max-h-[90vh] overflow-y-auto border border-slate-200/80"
      >
        <div className="flex justify-between items-center mb-4 pb-3 border-b border-slate-100">
          <h3 className="text-base font-extrabold text-slate-800 flex items-center gap-2">
            <Archive className="text-indigo-600" size={20} />
            نهاية الشهر والتقارير
          </h3>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-rose-500 hover:bg-rose-50 rounded-lg transition-all cursor-pointer"
          >
            <XCircle size={20} />
          </button>
        </div>

        <p className="text-xs font-medium text-slate-600 mb-4 leading-relaxed">
          يمكنك اختيار أرشفة البيانات الحالية لإبقائها في قائمة الإحصائيات
          (تصفير مع حفظ)، أو إعادة تعيين شامل لبدء شهر جديد تماماً.
        </p>

        <div className="space-y-3 mb-5">
          <div>
            <label className="text-xs font-bold text-slate-600 mb-1 block">
              اسم الشهر (للأرشفة)
            </label>
            <input
              type="text"
              value={monthName}
              onChange={(e) => setMonthName(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold text-slate-800 outline-none focus:border-indigo-500 focus:bg-white transition-all"
              placeholder="مثال: أكتوبر 2023"
            />
          </div>
          <div>
            <label className="text-xs font-bold text-slate-600 mb-1 block">
              تاريخ بداية الشهر الدراسي الجديد{" "}
              <span className="text-rose-500">*</span>
            </label>
            <input
              type="date"
              value={newStartDate}
              onChange={(e) => setNewStartDate(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold text-slate-800 outline-none focus:border-indigo-500 focus:bg-white transition-all"
            />
            <p className="text-[10px] text-slate-400 mt-1">
              التاريخ الذي سيبدأ منه حساب الأسابيع الأربعة الجديدة
            </p>
          </div>
          <div>
            <label className="text-xs font-bold text-slate-600 mb-1 block">
              الشهر الأكاديمي الجديد للإحصاءات{" "}
              <span className="text-rose-500">*</span>
            </label>
            <div className="flex gap-2 w-full">
              <select
                value={newTrackingMonth}
                onChange={(e) => setNewTrackingMonth(parseInt(e.target.value))}
                className="flex-1 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold text-slate-800 outline-none focus:border-indigo-500 focus:bg-white transition-all"
              >
                {['محرم', 'صفر', 'ربيع الأول', 'ربيع الآخر', 'جمادى الأولى', 'جمادى الآخرة', 'رجب', 'شعبان', 'رمضان', 'شوال', 'ذو القعدة', 'ذو الحجة'].map((m, i) => (
                  <option key={i} value={i}>{m}</option>
                ))}
              </select>
              <input
                type="number"
                value={newTrackingYear}
                onChange={(e) => setNewTrackingYear(parseInt(e.target.value))}
                className="w-24 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold text-slate-800 outline-none focus:border-indigo-500 focus:bg-white transition-all"
                placeholder="السنة"
              />
            </div>
            <p className="text-[10px] text-slate-400 mt-1">
              سيتم ربط إحصاءات الدورة الجديدة بهذا الشهر.
            </p>
          </div>
        </div>

        <div className="space-y-2.5">
          <button
            type="button"
            onClick={() => onConfirm(monthName, false, newStartDate, newTrackingMonth, newTrackingYear)}
            disabled={!monthName.trim() || !newStartDate || newTrackingYear <= 0}
            className="w-full py-2.5 bg-indigo-600 text-white font-bold rounded-xl hover:bg-indigo-700 transition-all text-xs disabled:opacity-50 flex flex-col items-center justify-center cursor-pointer shadow-2xs"
          >
            <span>إغلاق وأرشفة الشهر الحالي</span>
            <span className="text-[10px] opacity-80 font-normal">
              (سيتم الاحتفاظ بالبيانات في الإحصائيات والأرشيف)
            </span>
          </button>

          {showConfirmReset ? (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl space-y-2">
              <p className="text-xs font-bold text-rose-700 text-center">
                هل أنت متأكد من إعادة تعيين جميع البيانات؟ سيتم مسح كل شيء ولن
                يتم الأرشفة.
              </p>
              <div className="flex gap-2">
                <button
                  onClick={() => onConfirm(monthName, true, newStartDate, newTrackingMonth, newTrackingYear)}
                  disabled={!newStartDate || newTrackingYear <= 0}
                  className="flex-1 py-2 bg-rose-600 text-white font-bold text-xs rounded-xl hover:bg-rose-700 transition-all cursor-pointer disabled:opacity-50"
                >
                  نعم، احذف كل شيء
                </button>
                <button
                  onClick={() => setShowConfirmReset(false)}
                  className="flex-1 py-2 bg-white text-slate-600 border border-slate-200 font-bold text-xs rounded-xl hover:bg-slate-50 transition-all cursor-pointer"
                >
                  تراجع
                </button>
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setShowConfirmReset(true)}
              className="w-full py-2.5 bg-rose-50 text-rose-600 font-bold rounded-xl hover:bg-rose-100 transition-all text-xs flex flex-col items-center justify-center cursor-pointer border border-rose-100"
            >
              <span>إعادة تعيين (تصفير شامل)</span>
              <span className="text-[10px] opacity-80 font-normal">
                (يحذف البيانات تماماً دون أرشفة)
              </span>
            </button>
          )}

          <button
            type="button"
            onClick={onClose}
            className="w-full py-2 text-slate-400 font-bold hover:text-slate-600 transition-all text-xs cursor-pointer"
          >
            إلغاء التغييرات
          </button>
        </div>
      </motion.div>
    </div>
  );
}
