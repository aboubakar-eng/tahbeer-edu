import React, { useState } from "react";
import {
  PlusCircle, XCircle
} from "lucide-react";
import { motion } from "motion/react";
import {
  SidebarCategory
} from "../../../types";
import { VIEWS_INFO } from "../../../config/navigation";

export function EditCategoryModal({
  category,
  categories,
  onClose,
  onSave,
}: {
  category: SidebarCategory;
  categories: SidebarCategory[];
  onClose: () => void;
  onSave: (newCats: SidebarCategory[]) => void;
}) {
  const [name, setName] = useState(category.name);
  const [selectedViews, setSelectedViews] = useState<string[]>(category.views || []);

  const handleSave = () => {
    if (!name.trim()) return;
    const updated = categories.map((c) => {
      if (c.id === category.id) {
        return { ...c, name: name.trim(), views: selectedViews };
      }
      // Remove these views from other categories to avoid duplicates
      return {
        ...c,
        views: c.views.filter(v => !selectedViews.includes(v))
      };
    });
    onSave(updated);
  };

  const allAvailableViews = Object.keys(VIEWS_INFO).filter(v => v !== 'quickStats');
  const otherViews = allAvailableViews.filter(v => !selectedViews.includes(v));

  const toggleView = (viewId: string) => {
    if (selectedViews.includes(viewId)) {
      setSelectedViews(selectedViews.filter(v => v !== viewId));
    } else {
      setSelectedViews([...selectedViews, viewId]);
    }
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
        className="relative z-10 w-full max-w-md bg-white rounded-2xl shadow-xl overflow-hidden border border-slate-200"
      >
        <div className="px-5 py-4 border-b border-slate-100 flex justify-between items-center bg-slate-50/60">
          <h3 className="text-base font-extrabold text-slate-800">تعديل القائمة</h3>
          <button
            onClick={onClose}
            className="p-1 hover:bg-slate-200/60 rounded-lg text-slate-400 hover:text-slate-600 transition-all cursor-pointer"
          >
            <XCircle size={18} />
          </button>
        </div>

        <div className="p-5 space-y-5 max-h-[60vh] overflow-y-auto custom-scrollbar">
          <div className="space-y-2">
            <label className="block text-xs font-bold text-slate-700">اسم القائمة</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="form-input w-full px-3 py-2 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 focus:border-indigo-500 text-right"
              placeholder="اكتب اسم القائمة..."
              autoFocus
            />
          </div>

          <div className="space-y-2">
             <label className="block text-xs font-bold text-slate-700">عناصر القائمة الحالية (اضغط للإزالة)</label>
             <div className="flex flex-wrap gap-2">
               {selectedViews.length === 0 && <span className="text-xs text-slate-400">لا توجد عناصر</span>}
               {selectedViews.map(viewId => {
                 const info = VIEWS_INFO[viewId];
                 return (
                   <button 
                     type="button"
                     key={viewId}
                     onClick={() => toggleView(viewId)}
                     className="flex items-center gap-1.5 px-2.5 py-1.5 bg-indigo-50 text-indigo-700 rounded-lg text-xs font-bold border border-indigo-100 hover:bg-rose-50 hover:text-rose-600 hover:border-rose-200 transition-colors cursor-pointer"
                   >
                     {info?.icon}
                     {info?.label || viewId}
                     <XCircle size={14} className="opacity-50" />
                   </button>
                 );
               })}
             </div>
          </div>

          <div className="space-y-2 pt-4 border-t border-slate-100">
             <label className="block text-xs font-bold text-slate-700">عناصر قوائم أخرى (اضغط للإضافة هنا)</label>
             <div className="flex flex-wrap gap-2">
               {otherViews.length === 0 && <span className="text-xs text-slate-400">جميع العناصر مضافة</span>}
               {otherViews.map(viewId => {
                 const info = VIEWS_INFO[viewId];
                 return (
                   <button 
                     type="button"
                     key={viewId}
                     onClick={() => toggleView(viewId)}
                     className="flex items-center gap-1.5 px-2.5 py-1.5 bg-slate-50 text-slate-600 rounded-lg text-xs font-bold border border-slate-200 hover:bg-emerald-50 hover:text-emerald-700 hover:border-emerald-200 transition-colors cursor-pointer"
                   >
                     {info?.icon}
                     {info?.label || viewId}
                     <PlusCircle size={14} className="opacity-50" />
                   </button>
                 );
               })}
             </div>
          </div>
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
            onClick={handleSave}
            disabled={!name.trim()}
            className="px-4 py-2 rounded-xl bg-indigo-600 text-white hover:bg-indigo-700 font-bold text-xs shadow-xs transition-all disabled:opacity-50 cursor-pointer"
          >
            حفظ التعديلات
          </button>
        </div>
      </motion.div>
    </div>
  );
}
