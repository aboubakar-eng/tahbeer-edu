import React from "react";
import { FileText } from "lucide-react";
import { motion } from "motion/react";
import { Circle, Student, AttendanceRecord } from "../../../types";
import { buildCircleQuickReportText, triggerFileDownload } from "../exporters/csvExporter";

export function ReportCircleModal({
  circle,
  students,
  records: _records,
  onClose,
}: {
  circle: Circle;
  students: Student[];
  records: AttendanceRecord[];
  onClose: () => void;
  activeUserRole?: string;
}) {
  const handleDownload = (type: "weekly" | "monthly") => {
    const text = buildCircleQuickReportText(circle, students, type);

    if (typeof navigator !== "undefined" && navigator.share) {
      navigator
        .share({
          title: `تقرير حلقة ${circle.name}`,
          text: text,
        })
        .catch(console.error);
    } else {
      triggerFileDownload(text, `تقرير_${type}_${circle.name}.txt`, "text/plain;charset=utf-8");
    }
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
        onClick={onClose}
      />
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        className="relative w-full max-w-sm bg-white p-5 rounded-2xl shadow-xl flex flex-col items-center border border-slate-200/80"
      >
        <div className="w-12 h-12 bg-indigo-50 rounded-xl flex items-center justify-center text-indigo-600 mb-3 shadow-2xs">
          <FileText size={24} />
        </div>
        <h3 className="text-base font-extrabold text-slate-800 mb-1">
          استخراج تقرير الحلقة
        </h3>
        <p className="text-slate-500 text-center text-xs mb-4 leading-relaxed">
          يرجى تحديد نوع التقرير المطلوب لحلقة {circle.name}
        </p>
        <div className="grid grid-cols-2 gap-2.5 w-full">
          <button
            onClick={() => handleDownload("weekly")}
            className="bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-bold py-2.5 px-3 rounded-xl transition-colors text-xs border border-indigo-100/80 cursor-pointer"
          >
            تقرير أسبوعي
          </button>
          <button
            onClick={() => handleDownload("monthly")}
            className="bg-slate-50 hover:bg-slate-100 text-slate-700 font-bold py-2.5 px-3 rounded-xl transition-colors text-xs border border-slate-200/60 cursor-pointer"
          >
            تقرير شهري
          </button>
        </div>
        <button
          onClick={onClose}
          className="mt-3 w-full py-2 hover:bg-slate-50 text-slate-400 hover:text-slate-600 font-bold rounded-xl transition-colors text-xs cursor-pointer"
        >
          إلغاء
        </button>
      </motion.div>
    </div>
  );
}
