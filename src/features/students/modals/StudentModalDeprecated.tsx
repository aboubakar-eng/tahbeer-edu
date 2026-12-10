import React, { useState } from "react";
import { motion } from "motion/react";
import {
  Student, StudentModalProps
} from "../../../types";
import { FormField } from "../../../components/FormField";

export function _StudentModal_Deprecated({ student, onClose, onSave }: StudentModalProps) {
  const [formData, setFormData] = useState<Partial<Student>>(
    student || {
      fullName: "",
      age: 0,
      gradeLevel: "",
      language: "العربية",
      nationality: "",
      idNumber: "",
      phone: "",
      guardianName: "",
      guardianPhone: "",
      guardianRelation: "",
      emergencyPhone: "",
      emergencyRelation: "",
      receiveMessages: student?.receiveMessages ?? true,
      guardianReceiveMessages: student?.guardianReceiveMessages ?? true,
    },
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(formData);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
      />
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 20 }}
        className="relative z-10 w-full max-w-4xl overflow-y-auto max-h-[90vh] rounded-2xl bg-white shadow-2xl"
      >
        <div className="border-b border-slate-100 bg-slate-50/50 px-6 py-4">
          <h2 className="text-lg font-bold text-slate-800">
            {student ? "تعديل بيانات الطالب" : "إضافة طالب جديد"}
          </h2>
        </div>

        <form onSubmit={handleSubmit} className="p-6">
          <div className="grid grid-cols-1 gap-6">
            {/* Personal Info Section */}
            <div>
              <h3 className="mb-4 flex items-center gap-2 text-sm font-bold text-indigo-600">
                <div className="h-1 w-4 rounded-full bg-indigo-600" />
                البيانات الشخصية
              </h3>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3">
                <FormField label="الاسم الكامل" required>
                  <input
                    required
                    className="form-input"
                    value={formData.fullName}
                    onChange={(e) =>
                      setFormData({ ...formData, fullName: e.target.value })
                    }
                  />
                </FormField>
                <FormField label="العمر">
                  <input
                    type="number"
                    className="form-input"
                    value={formData.age || ""}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        age: parseInt(e.target.value) || 0,
                      })
                    }
                  />
                </FormField>
                <FormField label="السنة الدراسية">
                  <select
                    className="form-input"
                    value={formData.gradeLevel}
                    onChange={(e) =>
                      setFormData({ ...formData, gradeLevel: e.target.value })
                    }
                  >
                    <option value="">اختر السنة</option>
                    <option value="تمهيدي">تمهيدي</option>
                    <option value="الابتدائية">الابتدائية</option>
                    <option value="المتوسطة">المتوسطة</option>
                    <option value="الثانوية">الثانوية</option>
                    <option value="الجامعية">الجامعية</option>
                  </select>
                </FormField>
                <FormField label="الجنسية">
                  <input
                    className="form-input"
                    value={formData.nationality}
                    onChange={(e) =>
                      setFormData({ ...formData, nationality: e.target.value })
                    }
                  />
                </FormField>
                <FormField label="رقم الهوية / الجواز" required>
                  <input
                    required
                    className="form-input"
                    value={formData.idNumber}
                    onChange={(e) =>
                      setFormData({ ...formData, idNumber: e.target.value })
                    }
                  />
                </FormField>
                <FormField label="اللغة المفضلة">
                  <select
                    className="form-input"
                    value={formData.language}
                    onChange={(e) =>
                      setFormData({ ...formData, language: e.target.value })
                    }
                  >
                    <option value="العربية">العربية</option>
                    <option value="الإنجليزية">الإنجليزية</option>
                  </select>
                </FormField>
              </div>
            </div>

            {/* Contact Section */}
            <div>
              <h3 className="mb-4 flex items-center gap-2 text-sm font-bold text-indigo-600 border-t border-slate-100 pt-6">
                <div className="h-1 w-4 rounded-full bg-indigo-600" />
                بيانات التواصل والطوارئ
              </h3>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3">
                <FormField label="رقم هاتف الطالب">
                  <input
                    className="form-input text-left"
                    dir="ltr"
                    value={formData.phone}
                    onChange={(e) =>
                      setFormData({ ...formData, phone: e.target.value })
                    }
                  />
                </FormField>
                <FormField label="اسم ولي الأمر" required>
                  <input
                    required
                    className="form-input"
                    value={formData.guardianName}
                    onChange={(e) =>
                      setFormData({ ...formData, guardianName: e.target.value })
                    }
                  />
                </FormField>
                <FormField label="رقم ولي الأمر" required>
                  <input
                    required
                    className="form-input text-left"
                    dir="ltr"
                    value={formData.guardianPhone}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        guardianPhone: e.target.value,
                      })
                    }
                  />
                </FormField>
                <FormField label="صلة القرابة">
                  <input
                    className="form-input"
                    value={formData.guardianRelation}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        guardianRelation: e.target.value,
                      })
                    }
                  />
                </FormField>
                <FormField label="رقم الطوارئ" required>
                  <input
                    required
                    className="form-input text-left"
                    dir="ltr"
                    value={formData.emergencyPhone}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        emergencyPhone: e.target.value,
                      })
                    }
                  />
                </FormField>
                <FormField label="صلة القرابة (الطوارئ)">
                  <input
                    className="form-input"
                    value={formData.emergencyRelation}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        emergencyRelation: e.target.value,
                      })
                    }
                  />
                </FormField>

                <div className="sm:col-span-2 md:col-span-3 grid grid-cols-1 md:grid-cols-2 gap-4 mt-2">
                  <label className="flex items-center gap-3 p-4 bg-slate-50 rounded-2xl cursor-pointer hover:bg-slate-100 transition-colors border border-slate-100">
                    <input
                      type="checkbox"
                      className="w-5 h-5 accent-indigo-600 rounded-lg"
                      checked={formData.receiveMessages}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          receiveMessages: e.target.checked,
                        })
                      }
                    />
                    <div className="flex flex-col text-right">
                      <span className="font-bold text-slate-800">
                        استلام رسائل (رقم الطالب)
                      </span>
                      <span className="text-xs text-slate-500">
                        تفعيل إرسال التقارير والجداول لرقم الطالب
                      </span>
                    </div>
                  </label>
                  <label className="flex items-center gap-3 p-4 bg-slate-50 rounded-2xl cursor-pointer hover:bg-slate-100 transition-colors border border-slate-100">
                    <input
                      type="checkbox"
                      className="w-5 h-5 accent-indigo-600 rounded-lg"
                      checked={formData.guardianReceiveMessages}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          guardianReceiveMessages: e.target.checked,
                        })
                      }
                    />
                    <div className="flex flex-col text-right">
                      <span className="font-bold text-slate-800">
                        استلام رسائل (رقم ولي الأمر)
                      </span>
                      <span className="text-xs text-slate-500">
                        تفعيل إرسال التقارير والجداول لرقم ولي الأمر
                      </span>
                    </div>
                  </label>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-8 flex justify-end gap-3 border-t border-slate-100 pt-6">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl px-6 py-2.5 font-medium text-slate-500 transition-colors hover:bg-slate-100"
            >
              إلغاء
            </button>
            <button
              type="submit"
              className="rounded-xl bg-indigo-600 px-8 py-2.5 font-semibold text-white shadow-lg shadow-indigo-100 transition-all hover:bg-indigo-700 active:scale-95"
            >
              {student ? "تحديث البيانات" : "إضافة الطالب للنشاط"}
            </button>
          </div>
        </form>
      </motion.div>
    </div>
  );
}
