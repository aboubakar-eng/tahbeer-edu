import React from "react";
import { XCircle, Download } from "lucide-react";
import { motion } from "motion/react";

export interface DailyReportExportOptions {
  summary: boolean;
  studentStats: boolean;
  teacherStats: boolean;
  absentStudents: boolean;
  excusedStudents: boolean;
  studentNotes: boolean;
  teacherNotes: boolean;
}

export function ExportOptionsModal({
  options,
  onChange,
  onClose,
  onExport,
}: {
  options: DailyReportExportOptions;
  onChange: (options: any) => void;
  onClose: () => void;
  onExport: () => void;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        className="absolute inset-0 bg-slate-900/50 backdrop-blur-xs"
      />
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 20 }}
        className="relative z-10 w-full max-w-md bg-white rounded-2xl shadow-xl overflow-hidden border border-slate-200"
      >
        <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center bg-slate-50/60">
          <div>
            <h3 className="text-base font-extrabold text-slate-800">
              خيارات تصدير التقرير اليومي
            </h3>
            <p className="text-xs text-slate-400 font-medium mt-0.5">
              حدد العناصر التي ترغب في تضمينها في تقرير واتساب
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 hover:bg-slate-200/60 rounded-lg text-slate-400 hover:text-slate-600 transition-all cursor-pointer"
          >
            <XCircle size={20} />
          </button>
        </div>

        <div className="p-6 space-y-3">
          {[
            { id: "summary", label: "ملخص الإحصائيات العامة" },
            { id: "studentStats", label: "إحصائيات حضور الطلاب وتفاصيل الحلقات" },
            { id: "teacherStats", label: "إحصائيات حضور المعلمين" },
            { id: "absentStudents", label: "قائمة الطلاب الغائبين" },
            { id: "excusedStudents", label: "قائمة الطلاب المستأذنين" },
            { id: "studentNotes", label: "ملاحظات وتنبيهات الطلاب" },
            { id: "teacherNotes", label: "ملاحظات وتنبيهات المعلمين" },
          ].map((item) => (
            <label
              key={item.id}
              className="flex items-center justify-between p-3 rounded-xl border border-slate-100 hover:bg-slate-50 transition-colors cursor-pointer"
            >
              <span className="text-xs font-bold text-slate-700">{item.label}</span>
              <input
                type="checkbox"
                checked={options[item.id as keyof typeof options] ?? true}
                onChange={(e) =>
                  onChange({ ...options, [item.id]: e.target.checked })
                }
                className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500 border-slate-300"
              />
            </label>
          ))}
        </div>

        <div className="flex items-center justify-end gap-3 p-4 border-t border-slate-100 bg-slate-50/50">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-100 font-bold text-xs transition-colors cursor-pointer"
          >
            إلغاء
          </button>
          <button
            type="button"
            onClick={() => {
              onExport();
              onClose();
            }}
            className="px-5 py-2 rounded-xl bg-indigo-600 text-white hover:bg-indigo-700 font-bold text-xs shadow-xs transition-all cursor-pointer flex items-center gap-1.5"
          >
            <Download size={15} />
            تصدير التقرير
          </button>
        </div>
      </motion.div>
    </div>
  );
}
