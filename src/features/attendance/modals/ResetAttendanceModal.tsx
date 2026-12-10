import React, { useState } from "react";
import {
  Trash2, X
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

export function ResetAttendanceModal({
  currentDate,
  onClose,
  onReset,
}: {
  currentDate?: string;
  onClose: () => void;
  onReset: (start?: string, end?: string) => void;
}) {
  const activeDate = currentDate || new Date().toISOString().split("T")[0];
  const [resetType, setResetType] = useState<"current_day" | "range" | "all">("current_day");
  const [startDate, setStartDate] = useState(activeDate);
  const [endDate, setEndDate] = useState(activeDate);

  const handleConfirm = () => {
    if (resetType === "current_day") {
      onReset(activeDate, activeDate);
    } else if (resetType === "range") {
      if (!startDate || !endDate) {
        alert("يرجى تحديد تاريخ البداية والنهاية للفترة.");
        return;
      }
      if (startDate > endDate) {
        alert("تاريخ البداية يجب أن يكون قبل أو يساوي تاريخ النهاية.");
        return;
      }
      onReset(startDate, endDate);
    } else {
      onReset(undefined, undefined);
    }
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs"
      />
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 15 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 15 }}
        className="relative z-10 w-full max-w-lg my-auto rounded-2xl sm:rounded-3xl bg-white shadow-2xl overflow-hidden border border-slate-100"
      >
        {/* Modal Header */}
        <div className="border-b border-rose-100 bg-rose-50/80 px-4 sm:px-6 py-3.5 sm:py-4 flex items-center justify-between">
          <div className="flex items-center gap-2.5 sm:gap-3">
            <div className="p-2 bg-rose-100 text-rose-600 rounded-xl shrink-0">
              <Trash2 size={18} className="sm:w-5 sm:h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-extrabold text-rose-900">تصفير وسحب التحضير</h2>
              <p className="text-[11px] sm:text-xs text-rose-700/80 font-medium">اختر نطاق السجلات المراد حذفها</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-white/80 rounded-lg transition-colors cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        {/* Modal Content */}
        <div className="p-4 sm:p-6 space-y-4 sm:space-y-5">
          <p className="text-xs sm:text-sm text-slate-600 leading-relaxed font-medium">
            يرجى تحديد خيار التفريغ المناسب. سيتم حذف سجلات الحضور المحددة نهائياً:
          </p>

          {/* Options List */}
          <div className="space-y-2.5">
            {/* Option 1: Current Day */}
            <label
              onClick={() => setResetType("current_day")}
              className={`flex items-start gap-3 p-3 sm:p-3.5 rounded-xl border-2 transition-all cursor-pointer ${
                resetType === "current_day"
                  ? "border-indigo-600 bg-indigo-50/50 shadow-2xs"
                  : "border-slate-200 bg-white hover:border-slate-300"
              }`}
            >
              <input
                type="radio"
                name="resetType"
                checked={resetType === "current_day"}
                onChange={() => setResetType("current_day")}
                className="mt-1 accent-indigo-600 cursor-pointer"
              />
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-extrabold text-xs sm:text-sm text-slate-800">
                    حذف سجل اليوم المفتوح فقط
                  </span>
                  <span className="text-[10px] font-black text-indigo-700 bg-indigo-100/80 px-2 py-0.5 rounded-md">
                    مستوصى به
                  </span>
                </div>
                <p className="text-xs text-slate-500 mt-0.5">
                  التاريخ الحالي: <span className="font-bold text-slate-700">{activeDate}</span>
                </p>
              </div>
            </label>

            {/* Option 2: Date Range */}
            <div
              onClick={() => setResetType("range")}
              className={`rounded-2xl border-2 transition-all overflow-hidden cursor-pointer ${
                resetType === "range"
                  ? "border-indigo-600 bg-indigo-50/40 shadow-2xs"
                  : "border-slate-200 bg-white hover:border-slate-300"
              }`}
            >
              <div className="flex items-start gap-3 p-3.5">
                <input
                  type="radio"
                  name="resetType"
                  checked={resetType === "range"}
                  onChange={() => setResetType("range")}
                  className="mt-1 accent-indigo-600 cursor-pointer"
                />
                <div className="flex-1 min-w-0">
                  <span className="font-extrabold text-xs sm:text-sm text-slate-800">
                    اختيار فترة زمنية (من - إلى)
                  </span>
                  <p className="text-xs text-slate-500 mt-0.5">
                    حذف الحضور المسجل ضمن نطاق تواريخ محدد
                  </p>
                </div>
              </div>

              {/* Range Date Inputs (Embedded inside option card) */}
              <AnimatePresence mode="wait">
                {resetType === "range" && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    className="overflow-hidden border-t border-indigo-100 bg-white/80 p-3 sm:p-4"
                  >
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 w-full">
                      <div className="space-y-1">
                        <label className="block text-xs font-extrabold text-slate-700 text-right">
                          من تاريخ
                        </label>
                        <input
                          type="date"
                          value={startDate}
                          onChange={(e) => setStartDate(e.target.value)}
                          className="w-full text-xs font-extrabold text-slate-800 p-2.5 rounded-xl border border-slate-200 bg-slate-50/80 outline-none focus:bg-white focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 transition-all text-center"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="block text-xs font-extrabold text-slate-700 text-right">
                          إلى تاريخ
                        </label>
                        <input
                          type="date"
                          value={endDate}
                          onChange={(e) => setEndDate(e.target.value)}
                          className="w-full text-xs font-extrabold text-slate-800 p-2.5 rounded-xl border border-slate-200 bg-slate-50/80 outline-none focus:bg-white focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 transition-all text-center"
                        />
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Option 3: Comprehensive Reset */}
            <label
              onClick={() => setResetType("all")}
              className={`flex items-start gap-3 p-3 sm:p-3.5 rounded-xl border-2 transition-all cursor-pointer ${
                resetType === "all"
                  ? "border-rose-600 bg-rose-50/60 shadow-2xs"
                  : "border-slate-200 bg-white hover:border-slate-300"
              }`}
            >
              <input
                type="radio"
                name="resetType"
                checked={resetType === "all"}
                onChange={() => setResetType("all")}
                className="mt-1 accent-rose-600 cursor-pointer"
              />
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-extrabold text-xs sm:text-sm text-rose-900">
                    تصفير شامل (كافة السجلات)
                  </span>
                  <span className="text-[10px] font-black text-rose-700 bg-rose-100 px-2 py-0.5 rounded-md">
                    تنبيه
                  </span>
                </div>
                <p className="text-xs text-rose-600/80 mt-0.5">
                  حذف جميع بيانات وسجلات الحضور لجميع التواريخ بدون استثناء
                </p>
              </div>
            </label>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-2.5 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 rounded-xl py-2.5 font-extrabold text-xs text-slate-600 bg-slate-100 hover:bg-slate-200 transition-all cursor-pointer"
            >
              إلغاء
            </button>
            <button
              type="button"
              onClick={handleConfirm}
              className={`flex-1 rounded-xl py-2.5 font-extrabold text-xs text-white transition-all shadow-sm active:scale-95 cursor-pointer ${
                resetType === "all"
                  ? "bg-rose-600 hover:bg-rose-700 shadow-rose-200"
                  : "bg-indigo-600 hover:bg-indigo-700 shadow-indigo-200"
              }`}
            >
              تأكيد التفريغ
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
