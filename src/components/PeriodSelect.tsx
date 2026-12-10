import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Plus, Trash2, XCircle, AlertTriangle, Clock, Edit3, Check, Save } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export const getStoredPeriods = (): string[] => {
  const defaultPeriods = ["عصر", "مغرب"];
  try {
    const custom: string[] = JSON.parse(localStorage.getItem('sms_custom_periods') || '[]');
    const hidden: string[] = JSON.parse(localStorage.getItem('sms_hidden_periods') || '[]');
    
    // Extract actual periods from data
    const existingPeriods = new Set<string>();
    const students = JSON.parse(localStorage.getItem('sms_students_data') || '[]');
    students.forEach((s: any) => { if (s.period) existingPeriods.add(s.period); });
    
    const teachers = JSON.parse(localStorage.getItem('sms_teachers_data') || '[]');
    teachers.forEach((t: any) => { if (t.period) existingPeriods.add(t.period); });
    
    const circles = JSON.parse(localStorage.getItem('sms_circles_data') || '[]');
    circles.forEach((c: any) => { if (c.period) existingPeriods.add(c.period); });

    const expenses = JSON.parse(localStorage.getItem('sms_expenses_data') || '[]');
    expenses.forEach((e: any) => { if (e.period) existingPeriods.add(e.period); });
    
    const challenges = JSON.parse(localStorage.getItem('sms_challenges_data') || '[]');
    challenges.forEach((c: any) => { if (c.period) existingPeriods.add(c.period); });

    const all = Array.from(new Set([...defaultPeriods.filter(p => !hidden.includes(p)), ...custom, ...Array.from(existingPeriods)].filter(Boolean)));
    return all.length > 0 ? all : ["عصر", "مغرب"];
  } catch {
    return ["عصر", "مغرب"];
  }
};

export const addStoredPeriod = (newPeriod: string) => {
  const trimmed = newPeriod.trim();
  if (!trimmed) return;
  try {
    const custom: string[] = JSON.parse(localStorage.getItem('sms_custom_periods') || '[]');
    if (!custom.includes(trimmed)) {
      custom.push(trimmed);
      localStorage.setItem('sms_custom_periods', JSON.stringify(custom));
    }
    const hidden: string[] = JSON.parse(localStorage.getItem('sms_hidden_periods') || '[]');
    if (hidden.includes(trimmed)) {
      const newHidden = hidden.filter(p => p !== trimmed);
      localStorage.setItem('sms_hidden_periods', JSON.stringify(newHidden));
    }
  } catch (e) {
    console.error(e);
  }
};

export const deleteStoredPeriod = (periodToDelete: string) => {
  const defaultPeriods = ["عصر", "مغرب"];
  try {
    if (defaultPeriods.includes(periodToDelete)) {
      const hidden: string[] = JSON.parse(localStorage.getItem('sms_hidden_periods') || '[]');
      if (!hidden.includes(periodToDelete)) {
        hidden.push(periodToDelete);
        localStorage.setItem('sms_hidden_periods', JSON.stringify(hidden));
      }
    } else {
      const custom: string[] = JSON.parse(localStorage.getItem('sms_custom_periods') || '[]');
      const newCustom = custom.filter(p => p !== periodToDelete);
      localStorage.setItem('sms_custom_periods', JSON.stringify(newCustom));
    }
  } catch (e) {
    console.error(e);
  }
};

export const renameStoredPeriod = (oldName: string, newName: string) => {
  const trimmed = newName.trim();
  if (!trimmed || oldName === trimmed) return;
  const defaultPeriods = ["عصر", "مغرب"];
  try {
    if (defaultPeriods.includes(oldName)) {
      const hidden: string[] = JSON.parse(localStorage.getItem('sms_hidden_periods') || '[]');
      if (!hidden.includes(oldName)) {
        hidden.push(oldName);
        localStorage.setItem('sms_hidden_periods', JSON.stringify(hidden));
      }
    } else {
      const custom: string[] = JSON.parse(localStorage.getItem('sms_custom_periods') || '[]');
      const newCustom = custom.filter(p => p !== oldName);
      localStorage.setItem('sms_custom_periods', JSON.stringify(newCustom));
    }
    addStoredPeriod(trimmed);
  } catch (e) {
    console.error(e);
  }
};

interface PeriodSelectProps {
  value: string;
  onChange: (value: string) => void;
  allowAll?: boolean;
  allLabel?: string;
  allowNone?: boolean;
  noneLabel?: string;
  className?: string;
  showDelete?: boolean;
  showEdit?: boolean;
}

export const PeriodSelect: React.FC<PeriodSelectProps> = ({
  value,
  onChange,
  allowAll = false,
  allLabel = "كل الفترات",
  allowNone = false,
  noneLabel = "بدون فترة",
  className = "",
  showDelete = true,
  showEdit = true,
}) => {
  const [periods, setPeriods] = useState<string[]>(getStoredPeriods());
  const [showAddModal, setShowAddModal] = useState(false);
  const [showDeleteConfirmModal, setShowDeleteConfirmModal] = useState(false);
  const [newPeriodName, setNewPeriodName] = useState("");
  const [editingPeriodName, setEditingPeriodName] = useState<string | null>(null);
  const [editInputValue, setEditInputValue] = useState("");
  const [periodToDelete, setPeriodToDelete] = useState<string | null>(null);

  const refreshPeriods = () => {
    setPeriods(getStoredPeriods());
  };

  useEffect(() => {
    refreshPeriods();
  }, []);

  const handleSelectChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const val = e.target.value;
    if (val === "__ADD_NEW_PERIOD__") {
      setNewPeriodName("");
      setEditingPeriodName(isRealPeriod ? value : null);
      if (isRealPeriod) setEditInputValue(value);
      setShowAddModal(true);
    } else {
      onChange(val);
    }
  };

  const handleAddSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const trimmed = newPeriodName.trim();
    if (!trimmed) return;
    addStoredPeriod(trimmed);
    refreshPeriods();
    onChange(trimmed);
    setNewPeriodName("");
  };

  const handleSaveRename = (oldName: string) => {
    const trimmed = editInputValue.trim();
    if (!trimmed) return;
    if (trimmed !== oldName) {
      renameStoredPeriod(oldName, trimmed);
      refreshPeriods();
      if (value === oldName) {
        onChange(trimmed);
      }
    }
    setEditingPeriodName(null);
    setEditInputValue("");
  };

  const handleConfirmDelete = () => {
    if (!periodToDelete) return;
    deleteStoredPeriod(periodToDelete);
    const updated = getStoredPeriods();
    setPeriods(updated);
    if (value === periodToDelete) {
      onChange(allowAll ? "all" : (allowNone ? "none" : (updated[0] || "")));
    }
    if (editingPeriodName === periodToDelete) {
      setEditingPeriodName(null);
    }
    setShowDeleteConfirmModal(false);
    setPeriodToDelete(null);
  };

  const isRealPeriod = value && value !== "all" && value !== "none" && value !== "__ADD_NEW_PERIOD__";
  const canShowEditBtn = (showDelete || showEdit) && isRealPeriod;

  return (
    <>
      <select
        value={value}
        onChange={handleSelectChange}
        className={className || "form-input w-full px-3 py-2.5 border border-slate-200 rounded-xl focus:border-indigo-500 font-bold text-slate-800 text-xs focus:ring-2 focus:ring-indigo-500/10 transition-all bg-white text-right cursor-pointer"}
      >
        {allowAll && <option value="all">{allLabel}</option>}
        {allowNone && <option value="none">{noneLabel}</option>}
        {periods.map(p => (
          <option key={p} value={p}>
            {p === 'عصر' ? 'العصر' : (p === 'مغرب' ? 'المغرب' : p)}
          </option>
        ))}
        <option value="__ADD_NEW_PERIOD__" className="font-extrabold text-indigo-600 bg-indigo-50/50">
          + إضافة وإدارة الفترات...
        </option>
      </select>

      {/* Add & Edit Period Modal */}
      {typeof document !== 'undefined' && createPortal(
        <AnimatePresence>
          {showAddModal && (
            <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 sm:p-6 overflow-y-auto">
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setShowAddModal(false)}
                className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs transition-opacity"
              />
              <motion.div
                initial={{ opacity: 0, scale: 0.92, y: 0 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: 0 }}
                transition={{ type: 'spring', damping: 25, stiffness: 350 }}
                className="relative z-10 w-full max-w-sm sm:max-w-md bg-white rounded-2xl sm:rounded-3xl shadow-2xl border border-slate-100 overflow-hidden text-right my-auto dir-rtl"
              >
                {/* Header */}
                <div className="px-5 py-4 border-b border-slate-100 flex justify-between items-center bg-slate-50/80">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-indigo-50 border border-indigo-100 text-indigo-600 flex items-center justify-center shrink-0 shadow-2xs">
                      <Clock size={20} />
                    </div>
                    <div>
                      <h3 className="text-sm sm:text-base font-black text-slate-800">إدارة وتعديل الفترات</h3>
                      <p className="text-[11px] text-slate-400 font-medium">إضافة، تعديل اسمها، أو حذف الفترات الحالية</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowAddModal(false)}
                    className="p-1.5 hover:bg-slate-200/60 rounded-xl text-slate-400 hover:text-slate-600 transition-all cursor-pointer"
                  >
                    <XCircle size={22} />
                  </button>
                </div>

                <div className="p-5 sm:p-6 space-y-5">
                  {/* Add New Period Form */}
                  <form onSubmit={handleAddSubmit} className="space-y-2">
                    <label className="text-xs font-black text-slate-700 block text-right">إضافة فترة جديدة</label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        placeholder="مثال: فجر، عشاء، ظهر..."
                        value={newPeriodName}
                        onChange={(e) => setNewPeriodName(e.target.value)}
                        className="flex-1 px-3.5 py-2.5 border border-slate-200 rounded-xl focus:border-indigo-500 font-bold text-slate-800 text-xs sm:text-sm focus:ring-4 focus:ring-indigo-500/10 outline-none transition-all text-right bg-slate-50/50 focus:bg-white"
                      />
                      <button
                        type="submit"
                        disabled={!newPeriodName.trim()}
                        className="px-4 py-2.5 font-bold text-xs sm:text-sm bg-indigo-600 hover:bg-indigo-700 active:scale-[0.98] text-white rounded-xl shadow-md shadow-indigo-200 transition-all disabled:opacity-50 cursor-pointer flex items-center gap-1.5 shrink-0"
                      >
                        <Plus size={16} />
                        <span>إضافة</span>
                      </button>
                    </div>
                  </form>

                  {/* List of existing periods with Edit & Delete */}
                  <div className="space-y-2.5 pt-3 border-t border-slate-100">
                    <label className="text-xs font-black text-slate-700 block text-right">الفترات الحالية ({periods.length})</label>
                    {periods.length === 0 ? (
                      <p className="text-xs text-slate-400 text-center py-3">لا توجد فترات حالياً</p>
                    ) : (
                      <div className="space-y-2 max-h-56 overflow-y-auto pl-1 dir-rtl">
                        {periods.map((p) => {
                          const isEditing = editingPeriodName === p;
                          const displayName = p === 'عصر' ? 'العصر' : (p === 'مغرب' ? 'المغرب' : p);

                          if (isEditing) {
                            return (
                              <div
                                key={p}
                                className="p-2.5 bg-indigo-50/60 border border-indigo-200 rounded-xl space-y-2 transition-all"
                              >
                                <div className="text-[11px] font-bold text-indigo-700">تعديل اسم الفترة:</div>
                                <input
                                  type="text"
                                  autoFocus
                                  value={editInputValue}
                                  onChange={(e) => setEditInputValue(e.target.value)}
                                  className="w-full px-3 py-2 border border-indigo-300 rounded-lg text-xs font-bold text-slate-800 bg-white outline-none focus:ring-2 focus:ring-indigo-500/20 text-right"
                                />
                                <div className="flex items-center gap-1.5 pt-1">
                                  {/* Save button */}
                                  <button
                                    type="button"
                                    onClick={() => handleSaveRename(p)}
                                    disabled={!editInputValue.trim()}
                                    className="flex-1 py-1.5 px-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold flex items-center justify-center gap-1 transition-colors cursor-pointer disabled:opacity-50"
                                  >
                                    <Save size={13} />
                                    <span>حفظ التعديل</span>
                                  </button>

                                  {/* Delete button right next to save */}
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setPeriodToDelete(p);
                                      setShowDeleteConfirmModal(true);
                                    }}
                                    className="py-1.5 px-3 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-xs font-bold flex items-center justify-center gap-1 transition-colors cursor-pointer"
                                  >
                                    <Trash2 size={13} />
                                    <span>حذف الفترة</span>
                                  </button>

                                  {/* Cancel button */}
                                  <button
                                    type="button"
                                    onClick={() => setEditingPeriodName(null)}
                                    className="py-1.5 px-2.5 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded-lg text-xs font-bold transition-colors cursor-pointer"
                                  >
                                    إلغاء
                                  </button>
                                </div>
                              </div>
                            );
                          }

                          return (
                            <div
                              key={p}
                              className="flex items-center justify-between p-2.5 bg-slate-50 hover:bg-slate-100/90 border border-slate-200/80 rounded-xl transition-all"
                            >
                              <span className="font-extrabold text-xs text-slate-800">
                                {displayName}
                              </span>
                              
                              <div className="flex items-center gap-1">
                                {/* Edit pencil button */}
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingPeriodName(p);
                                    setEditInputValue(p);
                                  }}
                                  className="p-1.5 rounded-lg text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 transition-all cursor-pointer flex items-center gap-1 text-[11px] font-bold"
                                  title={`تعديل اسم فترة ${displayName}`}
                                >
                                  <Edit3 size={14} />
                                  <span>تعديل</span>
                                </button>

                                {/* Delete trash button */}
                                <button
                                  type="button"
                                  onClick={() => {
                                    setPeriodToDelete(p);
                                    setShowDeleteConfirmModal(true);
                                  }}
                                  className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-all cursor-pointer flex items-center gap-1 text-[11px] font-bold"
                                  title={`حذف فترة ${displayName}`}
                                >
                                  <Trash2 size={14} />
                                  <span>حذف</span>
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  <div className="pt-2">
                    <button
                      type="button"
                      onClick={() => setShowAddModal(false)}
                      className="w-full py-2.5 font-bold text-xs sm:text-sm text-slate-600 hover:bg-slate-100 rounded-xl transition-all cursor-pointer border border-slate-200"
                    >
                      إغلاق
                    </button>
                  </div>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>,
        document.body
      )}

      {/* Delete Confirmation Modal */}
      {typeof document !== 'undefined' && createPortal(
        <AnimatePresence>
          {showDeleteConfirmModal && periodToDelete && (
            <div className="fixed inset-0 z-[10000] flex items-center justify-center p-4 sm:p-6 overflow-y-auto">
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setShowDeleteConfirmModal(false)}
                className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs transition-opacity"
              />
              <motion.div
                initial={{ opacity: 0, scale: 0.92, y: 0 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: 0 }}
                transition={{ type: 'spring', damping: 25, stiffness: 350 }}
                className="relative z-10 w-full max-w-sm sm:max-w-md bg-white rounded-2xl sm:rounded-3xl shadow-2xl border border-slate-100 p-5 sm:p-6 text-right dir-rtl my-auto"
              >
                <div className="w-12 h-12 rounded-2xl bg-rose-50 border border-rose-100 text-rose-600 flex items-center justify-center mb-4 shadow-2xs">
                  <AlertTriangle size={24} />
                </div>
                <h3 className="text-base sm:text-lg font-black text-slate-900 mb-2">تأكيد حذف الفترة</h3>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed mb-6">
                  هل أنت تأكد من رغبتك في حذف الفترة <span className="font-extrabold text-rose-600 bg-rose-50 px-2 py-0.5 rounded-md">"{periodToDelete}"</span>؟ لن تظهر هذه الفترة في القوائم المنسدلة لاحقاً.
                </p>
                <div className="flex items-center justify-end gap-2.5">
                  <button
                    type="button"
                    onClick={() => setShowDeleteConfirmModal(false)}
                    className="flex-1 py-2.5 sm:py-3 rounded-xl border border-slate-200 text-xs sm:text-sm font-bold text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
                  >
                    إلغاء
                  </button>
                  <button
                    type="button"
                    onClick={handleConfirmDelete}
                    className="flex-1 py-2.5 sm:py-3 rounded-xl bg-rose-600 text-white text-xs sm:text-sm font-bold hover:bg-rose-700 transition-all shadow-md shadow-rose-200 cursor-pointer flex items-center justify-center gap-1.5"
                  >
                    <Trash2 size={16} />
                    <span>تأكيد الحذف</span>
                  </button>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>,
        document.body
      )}
    </>
  );
};
