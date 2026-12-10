import React, { useState } from "react";
import {
  XCircle
} from "lucide-react";
import { motion } from "motion/react";
import {
  Teacher
} from "../../../types";
import { FormField } from "../../../components/FormField";

export function TeacherModal({
  teacher,
  onClose,
  onSave,
  existingTeachers = [],
}: {
  teacher: Teacher | null;
  onClose: () => void;
  onSave: (data: Partial<Teacher>) => void;
  existingTeachers?: Teacher[];
}) {
  const [formData, setFormData] = useState({
    fullName: teacher?.fullName || "",
    idNumber: teacher?.idNumber || "",
    phone: teacher?.phone || "",
    receiveMessages: teacher?.receiveMessages ?? true,
    waEnabled: teacher?.waEnabled ?? false,
    specialization: teacher?.specialization || "",
    notes: teacher?.notes || "",
    role: teacher?.role || "teacher",
  });
  const [error, setError] = useState("");

  const handleSave = () => {
    setError("");
    if (!formData.fullName) {
      setError("الرجاء كتابة الاسم الكامل");
      return;
    }

    onSave(formData);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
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
        className="relative z-10 w-full max-w-lg bg-white rounded-2xl sm:rounded-3xl shadow-2xl overflow-hidden max-h-[92vh] flex flex-col mx-2 sm:mx-auto"
      >
        <div className="px-4 sm:px-6 py-3.5 sm:py-4 border-b border-slate-100 bg-slate-50/90 flex justify-between items-center shrink-0">
          <h3 className="text-base sm:text-lg font-extrabold text-slate-800">
            {teacher ? "تعديل بيانات الحساب" : "إضافة معلم جديد للمنظومة"}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 hover:bg-slate-200 rounded-xl text-slate-400 hover:text-slate-700 transition-colors cursor-pointer"
          >
            <XCircle size={22} />
          </button>
        </div>

        <div className="p-4 sm:p-6 space-y-4 overflow-y-auto flex-1 text-right">
          {error && (
            <div className="p-3 bg-rose-50 text-rose-700 text-xs font-extrabold rounded-xl border border-rose-200/80">
              {error}
            </div>
          )}

          <FormField label="نوع الحساب (الدور في النظام)">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setFormData({ ...formData, role: "teacher" })}
                className={`py-2.5 px-3.5 rounded-xl font-extrabold border text-xs transition-all cursor-pointer text-center ${
                  formData.role === "teacher"
                    ? "bg-indigo-50 border-indigo-600 text-indigo-700 shadow-2xs"
                    : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"
                }`}
              >
                معلم حلقة
              </button>
              <button
                type="button"
                onClick={() => setFormData({ ...formData, role: "supervisor" })}
                className={`py-2.5 px-3.5 rounded-xl font-extrabold border text-xs transition-all cursor-pointer text-center ${
                  formData.role === "supervisor"
                    ? "bg-purple-50 border-purple-600 text-purple-700 shadow-2xs"
                    : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"
                }`}
              >
                مشرف نظام (صلاحيات كاملة)
              </button>
            </div>
          </FormField>

          <FormField label="الاسم الكامل">
            <input
              type="text"
              placeholder="مثال: أ. محمد بن عبدالله القحطاني"
              className="w-full text-xs sm:text-sm font-extrabold text-slate-800 p-2.5 sm:p-3 rounded-xl border border-slate-200 bg-slate-50/80 outline-none focus:bg-white focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 transition-all placeholder:font-normal placeholder:text-slate-400"
              value={formData.fullName}
              onChange={(e) =>
                setFormData({ ...formData, fullName: e.target.value })
              }
            />
          </FormField>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <FormField label="رقم الهوية">
              <input
                type="text"
                placeholder="10XXXXXXXX"
                className="w-full text-xs sm:text-sm font-extrabold text-slate-800 p-2.5 sm:p-3 rounded-xl border border-slate-200 bg-slate-50/80 outline-none focus:bg-white focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 transition-all font-mono"
                value={formData.idNumber}
                onChange={(e) =>
                  setFormData({ ...formData, idNumber: e.target.value })
                }
              />
            </FormField>
            <FormField label="رقم الهاتف (الواتساب)">
              <input
                type="text"
                placeholder="05XXXXXXXX"
                className="w-full text-xs sm:text-sm font-extrabold text-slate-800 p-2.5 sm:p-3 rounded-xl border border-slate-200 bg-slate-50/80 outline-none focus:bg-white focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 transition-all text-left font-mono"
                dir="ltr"
                value={formData.phone}
                onChange={(e) =>
                  setFormData({ ...formData, phone: e.target.value })
                }
              />
            </FormField>
          </div>

          <FormField label="التخصص / القسم">
            <input
              type="text"
              placeholder="مثال: الدراسات الإسلامية / التلاوة والتجويد"
              className="w-full text-xs sm:text-sm font-extrabold text-slate-800 p-2.5 sm:p-3 rounded-xl border border-slate-200 bg-slate-50/80 outline-none focus:bg-white focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 transition-all placeholder:font-normal placeholder:text-slate-400"
              value={formData.specialization}
              onChange={(e) =>
                setFormData({ ...formData, specialization: e.target.value })
              }
            />
          </FormField>

          <label className="flex items-center gap-3 p-3.5 bg-slate-50 rounded-xl cursor-pointer hover:bg-slate-100/80 transition-colors border border-slate-200/80">
            <input
              type="checkbox"
              className="w-4 h-4 accent-indigo-600 rounded-md cursor-pointer shrink-0"
              checked={formData.receiveMessages}
              onChange={(e) =>
                setFormData({ ...formData, receiveMessages: e.target.checked })
              }
            />
            <div className="flex flex-col text-right">
              <span className="font-extrabold text-xs sm:text-sm text-slate-800">
                استلام رسائل المتابعة
              </span>
              <span className="text-[11px] font-bold text-slate-500 mt-0.5">
                تفعيل إرسال الجداول والخطط عبر رقم هذا الحساب
              </span>
            </div>
          </label>

          <label className="flex items-center gap-3 p-3.5 bg-emerald-50/70 rounded-xl cursor-pointer hover:bg-emerald-50 transition-colors border border-emerald-200/80">
            <input
              type="checkbox"
              className="w-4 h-4 accent-emerald-600 rounded-md cursor-pointer shrink-0"
              checked={formData.waEnabled}
              onChange={(e) =>
                setFormData({ ...formData, waEnabled: e.target.checked })
              }
            />
            <div className="flex flex-col text-right">
              <span className="font-extrabold text-xs sm:text-sm text-emerald-900">
                تفعيل إرسال الواتساب من حسابه
              </span>
              <span className="text-[11px] font-bold text-emerald-700 mt-0.5">
                يسمح بربط حسابه لإرسال الجداول والغياب آلياً
              </span>
            </div>
          </label>

          <FormField label="ملاحظات">
            <textarea
              placeholder="أي ملاحظات إدارية عن المعلم..."
              className="w-full text-xs sm:text-sm font-extrabold text-slate-800 p-2.5 sm:p-3 rounded-xl border border-slate-200 bg-slate-50/80 outline-none focus:bg-white focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 transition-all h-20 resize-none placeholder:font-normal placeholder:text-slate-400"
              value={formData.notes}
              onChange={(e) =>
                setFormData({ ...formData, notes: e.target.value })
              }
            />
          </FormField>
        </div>

        <div className="p-4 sm:p-5 border-t border-slate-100 bg-slate-50/90 flex gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 py-2.5 font-extrabold text-xs sm:text-sm text-slate-600 hover:bg-slate-200/60 rounded-xl transition-all cursor-pointer"
          >
            إلغاء
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="flex-1 py-2.5 font-extrabold text-xs sm:text-sm bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl shadow-2xs transition-all cursor-pointer active:scale-98"
          >
            حفظ البيانات
          </button>
        </div>
      </motion.div>
    </div>
  );
}
