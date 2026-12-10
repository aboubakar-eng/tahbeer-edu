import React, { useState } from "react";
import {
  Trash2, XCircle, Check
} from "lucide-react";
import { motion } from "motion/react";
import {
  Circle
} from "../../../types";
import { FormField } from "../../../components/FormField";
import { PeriodSelect } from "../../../components/PeriodSelect";

export function CircleModal({
  circle,
  circles,
  onClose,
  onSave,
}: {
  circle: Circle | null;
  circles?: Circle[];
  onClose: () => void;
  onSave: (data: any) => void;
}) {
  const [formData, setFormData] = useState({
    name: circle?.name || "",
    type: circle?.type || "",
    ageGroup: circle?.ageGroup || "",
    period: circle?.period || "عصر",
  });

  const [isCustomAgeGroup, setIsCustomAgeGroup] = useState(false);
  const [hiddenAgeGroups, setHiddenAgeGroups] = useState<string[]>(JSON.parse(localStorage.getItem('sms_hidden_age_groups') || '[]'));
  const [customAgeGroups, setCustomAgeGroups] = useState<string[]>(JSON.parse(localStorage.getItem('sms_custom_age_groups') || '[]'));

  const defaultAgeGroups = ["6-10 سنوات", "11-15 سنة", "16-20 سنة", "عام (جميع الفئات)"];
  const existingAgeGroups = circles ? Array.from(new Set(circles.map(c => c.ageGroup).filter(Boolean))) : [];
  const allAgeGroups = Array.from(new Set([...defaultAgeGroups.filter(g => !hiddenAgeGroups.includes(g)), ...customAgeGroups, ...existingAgeGroups, circle?.ageGroup].filter(Boolean)));

  const handleDeleteCategory = (cat: string) => {
    if (defaultAgeGroups.includes(cat)) {
      const newHidden = [...hiddenAgeGroups, cat];
      setHiddenAgeGroups(newHidden);
      localStorage.setItem('sms_hidden_age_groups', JSON.stringify(newHidden));
    } else {
      const newCustom = customAgeGroups.filter(g => g !== cat);
      setCustomAgeGroups(newCustom);
      localStorage.setItem('sms_custom_age_groups', JSON.stringify(newCustom));
    }
    if (formData.ageGroup === cat) {
      setFormData(prev => ({ ...prev, ageGroup: '' }));
    }
  };

  const handleAddCustom = (newCat: string) => {
    if (!newCat.trim()) return;
    const newCustom = [...customAgeGroups, newCat.trim()];
    setCustomAgeGroups(newCustom);
    localStorage.setItem('sms_custom_age_groups', JSON.stringify(newCustom));
    setFormData(prev => ({ ...prev, ageGroup: newCat.trim() }));
    setIsCustomAgeGroup(false);
  };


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
        className="relative z-10 w-full max-w-md bg-white rounded-2xl shadow-xl overflow-hidden border border-slate-200/80"
      >
        <div className="px-5 py-3.5 border-b border-slate-100 flex justify-between items-center bg-slate-50/60">
          <div>
            <h3 className="text-base font-extrabold text-slate-800">
              {circle ? "تعديل الحلقة" : "إضافة حلقة جديدة"}
            </h3>
            <p className="text-[11px] text-slate-400 font-medium mt-0.5 text-right">
              بيانات الحلقة الدراسية
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 hover:bg-slate-200/60 rounded-lg text-slate-400 hover:text-slate-600 transition-all cursor-pointer"
          >
            <XCircle size={20} />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <FormField label="اسم الحلقة" required>
            <input
              type="text"
              placeholder="مثال: حلقة الإبداع، حلقة النور..."
              className="form-input w-full px-3 py-2.5 border border-slate-200 rounded-xl focus:border-indigo-500 font-bold text-slate-800 text-xs focus:ring-2 focus:ring-indigo-500/10 transition-all text-right"
              value={formData.name}
              onChange={(e) =>
                setFormData({ ...formData, name: e.target.value })
              }
            />
          </FormField>

          <FormField label="نوع الحلقة">
            <input
              type="text"
              placeholder="مثال: تحفيظ، تجويد، فقه..."
              className="form-input w-full px-3 py-2.5 border border-slate-200 rounded-xl focus:border-indigo-500 font-bold text-slate-800 text-xs focus:ring-2 focus:ring-indigo-500/10 transition-all text-right"
              value={formData.type}
              onChange={(e) =>
                setFormData({ ...formData, type: e.target.value })
              }
            />
          </FormField>


          <FormField label="الفئة العمرية">
            {isCustomAgeGroup ? (
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  autoFocus
                  placeholder="اكتب الفئة العمرية..."
                  className="form-input flex-1 px-3 py-2.5 border border-slate-200 rounded-xl focus:border-indigo-500 font-bold text-slate-800 text-xs focus:ring-2 focus:ring-indigo-500/10 transition-all bg-white text-right"
                  value={formData.ageGroup}
                  onChange={(e) => setFormData({ ...formData, ageGroup: e.target.value })}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddCustom(formData.ageGroup);
                    }
                  }}
                />
                <button
                  type="button"
                  onClick={() => handleAddCustom(formData.ageGroup)}
                  className="p-2.5 rounded-xl border border-indigo-200 text-indigo-600 hover:bg-indigo-50 transition-colors"
                  title="إضافة"
                >
                  <Check size={18} />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsCustomAgeGroup(false);
                    setFormData({ ...formData, ageGroup: "" });
                  }}
                  className="p-2.5 rounded-xl border border-slate-200 text-slate-400 hover:text-rose-500 hover:bg-rose-50 transition-colors"
                  title="إلغاء"
                >
                  <XCircle size={18} />
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <select
                  className="form-input flex-1 px-3 py-2.5 border border-slate-200 rounded-xl focus:border-indigo-500 font-bold text-slate-800 text-xs focus:ring-2 focus:ring-indigo-500/10 transition-all bg-white text-right"
                  value={allAgeGroups.includes(formData.ageGroup) ? formData.ageGroup : (formData.ageGroup ? "new_custom" : "")}
                  onChange={(e) => {
                    if (e.target.value === "new_custom") {
                      setIsCustomAgeGroup(true);
                      setFormData({ ...formData, ageGroup: "" });
                    } else {
                      setFormData({ ...formData, ageGroup: e.target.value });
                    }
                  }}
                >
                  <option value="">اختر الفئة</option>
                  {allAgeGroups.map(ag => (
                    <option key={ag as string} value={ag as string}>{ag as string}</option>
                  ))}
                  <option value="new_custom" className="font-bold text-indigo-600">+ إضافة فئة جديدة...</option>
                </select>
                {formData.ageGroup && formData.ageGroup !== "new_custom" && (
                  <button
                    type="button"
                    onClick={() => handleDeleteCategory(formData.ageGroup)}
                    className="p-2.5 rounded-xl border border-slate-200 text-slate-400 hover:text-rose-500 hover:bg-rose-50 transition-colors"
                    title="حذف هذه الفئة"
                  >
                    <Trash2 size={18} />
                  </button>
                )}
              </div>
            )}
          </FormField>


          <FormField label="الفترة">
            <PeriodSelect
              value={formData.period}
              onChange={(val) => setFormData({ ...formData, period: val })}
              showDelete={false}
              className="form-input w-full px-3 py-2.5 border border-slate-200 rounded-xl focus:border-indigo-500 font-bold text-slate-800 text-xs focus:ring-2 focus:ring-indigo-500/10 transition-all bg-white text-right"
            />
          </FormField>
        </div>
        <div className="flex items-center justify-end gap-3 p-5 border-t border-slate-100 bg-slate-50/50">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-100 font-bold text-xs transition-colors cursor-pointer"
          >
            إلغاء
          </button>
          <button
            type="button"
            onClick={() => onSave(formData)}
            disabled={!formData.name}
            className="px-4 py-2 rounded-xl bg-indigo-600 text-white hover:bg-indigo-700 font-bold text-xs shadow-sm shadow-indigo-200 transition-all disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
          >
            حفظ
          </button>
        </div>
      </motion.div>
    </div>
  );
}
