import React, { useState } from 'react';
import { Plus, Trash2, ArrowUpRight, ArrowDownRight, Edit2 } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useExpenses } from '../hooks/useExpenses';
import { useStudents } from '../hooks/useStudents';
import { useArchives } from '../hooks/useArchives';
import { ExpenseTransaction } from '../types';
import { PrivacyWrapper } from './PrivacyComponents';

interface ExpensesViewProps {
  activeTrackingYear: number;
  activeTrackingMonth: number;
  students: any[];
  updateMultipleStudents: (students: any[]) => void;
  archives: any[];
  setArchives: (archives: any[]) => void;
}

export default function ExpensesView({ 
  activeTrackingYear, 
  activeTrackingMonth, 
  students, 
  updateMultipleStudents, 
  archives, 
  setArchives 
}: ExpensesViewProps) {
  const { expenses, addExpense, updateExpense, deleteExpense } = useExpenses();


  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editItem, setEditItem] = useState<ExpenseTransaction | null>(null);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    type: 'expense' as 'income' | 'expense',
    amount: '',
    description: '',
    date: new Date().toISOString().split('T')[0]
  });

  const totalIncome = expenses.filter(e => e.type === 'income').reduce((sum, e) => sum + e.amount, 0);
  const totalExpense = expenses.filter(e => e.type === 'expense').reduce((sum, e) => sum + e.amount, 0);

  // Calculate total fees avoiding double-counting between active students and archives
  let totalFees = 0;
  const processedFees = new Set<string>();

  // 1. First, process all fees from archives (this captures deleted students as well)
  if (archives) {
    archives.forEach(arc => {
      const arcPeriodKey = `${arc.trackingYear}-${arc.trackingMonth}`;
      if (arc.studentsSnapshot) {
        arc.studentsSnapshot.forEach((s: any) => {
          if (s.fees && s.fees[arcPeriodKey]) {
            const uniqueKey = s.siblingGroupId ? `sib-${s.siblingGroupId}-${arcPeriodKey}` : `std-${s.id}-${arcPeriodKey}`;
            if (!processedFees.has(uniqueKey)) {
              totalFees += s.fees[arcPeriodKey].amount || 0;
              processedFees.add(uniqueKey);
            }
          }
        });
      }
    });
  }

  // 2. Then, process active students for any fees not in archives (e.g., current active month)
  students.forEach(s => {
    if (s.fees) {
      Object.entries(s.fees).forEach(([periodKey, feeRecord]: [string, any]) => {
        const uniqueKey = s.siblingGroupId ? `sib-${s.siblingGroupId}-${periodKey}` : `std-${s.id}-${periodKey}`;
        if (!processedFees.has(uniqueKey)) {
          totalFees += feeRecord.amount || 0;
          processedFees.add(uniqueKey);
        }
      });
    }
  });

  const balance = totalFees + totalIncome - totalExpense;

  const [isResetting, setIsResetting] = useState(false);
  const [periodToDelete, setPeriodToDelete] = useState<string | null>(null);
  const [isResetModalOpen, setIsResetModalOpen] = useState(false);

  const resetOldFees = () => {
    setIsResetModalOpen(true);
  };

  const deleteFeesForPeriod = (periodKey: string) => {
    setIsResetting(true);
    
    // 1. Clean active students
    const studentsToUpdate = students.map(s => {
      if (!s.fees || !s.fees[periodKey]) return s;
      const newFees = { ...s.fees };
      delete newFees[periodKey];
      return { ...s, fees: newFees };
    });
    updateMultipleStudents(studentsToUpdate);
    
    // 2. Clean archives
    if (archives) {
      const updatedArchives = archives.map(arc => {
        if (!arc.studentsSnapshot) return arc;
        let modified = false;
        const newSnapshot = arc.studentsSnapshot.map((s: any) => {
          if (!s.fees || !s.fees[periodKey]) return s;
          const newFees = { ...s.fees };
          delete newFees[periodKey];
          modified = true;
          return { ...s, fees: newFees };
        });
        return modified ? { ...arc, studentsSnapshot: newSnapshot } : arc;
      });
      setArchives(updatedArchives);
    }
    
    setTimeout(() => {
      setIsResetting(false);
      // alert('تم حذف رسوم الشهر بنجاح!');
    }, 500);
  };

  // Compute all available periods and their totals
  const periodTotals = new Map<string, number>();
  const processedFeesForPeriods = new Set<string>();
  
  if (isResetModalOpen) {
    if (archives) {
      archives.forEach(arc => {
        const arcPeriodKey = `${arc.trackingYear}-${arc.trackingMonth}`;
        if (arc.studentsSnapshot) {
          arc.studentsSnapshot.forEach((s: any) => {
            if (s.fees) {
              Object.entries(s.fees).forEach(([pKey, feeRecord]: [string, any]) => {
                const uniqueKey = s.siblingGroupId ? `sib-${s.siblingGroupId}-${pKey}` : `std-${s.id}-${pKey}`;
                if (!processedFeesForPeriods.has(uniqueKey)) {
                  periodTotals.set(pKey, (periodTotals.get(pKey) || 0) + (feeRecord.amount || 0));
                  processedFeesForPeriods.add(uniqueKey);
                }
              });
            }
          });
        }
      });
    }

    students.forEach(s => {
      if (s.fees) {
        Object.entries(s.fees).forEach(([pKey, feeRecord]: [string, any]) => {
          const uniqueKey = s.siblingGroupId ? `sib-${s.siblingGroupId}-${pKey}` : `std-${s.id}-${pKey}`;
          if (!processedFeesForPeriods.has(uniqueKey)) {
            periodTotals.set(pKey, (periodTotals.get(pKey) || 0) + (feeRecord.amount || 0));
            processedFeesForPeriods.add(uniqueKey);
          }
        });
      }
    });
  }

  const periodsArray = Array.from(periodTotals.entries()).map(([pKey, total]) => {
    const [year, month] = pKey.split('-');
    return { pKey, year, month, total };
  }).sort((a, b) => {
    if (a.year !== b.year) return parseInt(b.year) - parseInt(a.year);
    return parseInt(b.month) - parseInt(a.month);
  });


  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.amount || !formData.description) return;
    
    if (editItem) {
      updateExpense({
        ...editItem,
        type: formData.type,
        amount: parseFloat(formData.amount),
        description: formData.description,
        date: formData.date
      });
    } else {
      addExpense({
        type: formData.type,
        amount: parseFloat(formData.amount),
        description: formData.description,
        date: formData.date
      });
    }
    
    setIsModalOpen(false);
    setEditItem(null);
    setFormData({
      type: 'expense',
      amount: '',
      description: '',
      date: new Date().toISOString().split('T')[0]
    });
  };

  const handleEdit = (item: ExpenseTransaction) => {
    setEditItem(item);
    setFormData({
      type: item.type,
      amount: item.amount.toString(),
      description: item.description,
      date: item.date
    });
    setIsModalOpen(true);
  };

  const sortedExpenses = [...expenses].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 py-6 sm:py-8 space-y-6 sm:space-y-8" dir="rtl">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 sm:gap-4">
        <div>
          <h2 className="text-lg sm:text-xl font-black text-slate-900">سجل الصرف والإيرادات</h2>
          <p className="text-[11px] sm:text-xs font-bold text-slate-500 mt-0.5">متابعة المصروفات والإيرادات والميزانية المتاحة</p>
        </div>
        <div className="flex items-center gap-2 w-full sm:w-auto">
          <button
            onClick={resetOldFees}
            disabled={isResetting}
            className="flex-1 sm:flex-none flex items-center justify-center gap-1.5 bg-rose-50 hover:bg-rose-100 text-rose-600 px-3.5 py-2.5 rounded-xl text-xs font-black transition-colors border border-rose-200/80 shadow-2xs cursor-pointer"
          >
            <Trash2 size={16} />
            <span>حذف الرسوم القديمة</span>
          </button>
          <button
            onClick={() => {
              setEditItem(null);
              setFormData({ type: 'expense', amount: '', description: '', date: new Date().toISOString().split('T')[0] });
              setIsModalOpen(true);
            }}
            className="flex-1 sm:flex-none flex items-center justify-center gap-1.5 bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2.5 rounded-xl text-xs font-black transition-colors shadow-2xs cursor-pointer"
          >
            <Plus size={16} />
            <span>إضافة سجل جديد</span>
          </button>
        </div>
      </div>

      {/* Metric Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4">
        <div className="bg-white p-4 sm:p-4.5 rounded-2xl border border-slate-200/80 shadow-2xs flex items-center justify-between">
          <div>
            <p className="text-[11px] font-bold text-slate-500 mb-1">الرصيد المتاح (الكلي)</p>
            <p className={`text-xl sm:text-2xl font-black font-mono leading-none ${balance >= 0 ? 'text-slate-900' : 'text-rose-600'}`}>
              <PrivacyWrapper>{balance}</PrivacyWrapper> 
              <span className="text-[11px] font-bold text-slate-500 mr-1 font-sans">ريال</span>
            </p>
          </div>
          <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-600 font-black text-xs shrink-0 shadow-2xs">
            رصيد
          </div>
        </div>

        <div className="bg-white p-4 sm:p-4.5 rounded-2xl border border-slate-200/80 shadow-2xs flex items-center justify-between">
          <div>
            <p className="text-[11px] font-bold text-slate-500 mb-1">إجمالي الرسوم (جميع الأشهر)</p>
            <p className="text-xl sm:text-2xl font-black text-slate-900 font-mono leading-none">
              <PrivacyWrapper>{totalFees}</PrivacyWrapper>
              <span className="text-[11px] font-bold text-slate-500 mr-1 font-sans">ريال</span>
            </p>
          </div>
          <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-center text-indigo-600 shrink-0 shadow-2xs">
            <ArrowUpRight size={20} />
          </div>
        </div>
        
        <div className="bg-white p-4 sm:p-4.5 rounded-2xl border border-slate-200/80 shadow-2xs flex items-center justify-between">
          <div>
            <p className="text-[11px] font-bold text-slate-500 mb-1">إيرادات إضافية</p>
            <p className="text-xl sm:text-2xl font-black text-emerald-600 font-mono leading-none">
              <PrivacyWrapper>{totalIncome}</PrivacyWrapper>
              <span className="text-[11px] font-bold text-emerald-600/70 mr-1 font-sans">ريال</span>
            </p>
          </div>
          <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-emerald-50 border border-emerald-100 flex items-center justify-center text-emerald-600 shrink-0 shadow-2xs">
            <ArrowUpRight size={20} />
          </div>
        </div>
        
        <div className="bg-white p-4 sm:p-4.5 rounded-2xl border border-slate-200/80 shadow-2xs flex items-center justify-between">
          <div>
            <p className="text-[11px] font-bold text-slate-500 mb-1">إجمالي المصروفات</p>
            <p className="text-xl sm:text-2xl font-black text-rose-600 font-mono leading-none">
              <PrivacyWrapper>{totalExpense}</PrivacyWrapper>
              <span className="text-[11px] font-bold text-rose-600/70 mr-1 font-sans">ريال</span>
            </p>
          </div>
          <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-rose-50 border border-rose-100 flex items-center justify-center text-rose-600 shrink-0 shadow-2xs">
            <ArrowDownRight size={20} />
          </div>
        </div>
      </div>

      {/* Transactions Table */}
      <div className="bg-white rounded-2xl shadow-2xs border border-slate-200/80 overflow-hidden">
        <div className="p-4 sm:p-4.5 border-b border-slate-100/90 flex items-center justify-between">
          <h3 className="text-xs sm:text-sm font-black text-slate-900">سجلات العمليات المالية</h3>
          <span className="text-[11px] font-bold text-slate-400">عدد العمليات: {sortedExpenses.length}</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-right border-collapse">
            <thead className="bg-slate-50/80 border-b border-slate-100">
              <tr>
                <th className="px-4 py-3 text-xs font-black text-slate-500">التاريخ</th>
                <th className="px-4 py-3 text-xs font-black text-slate-500">النوع</th>
                <th className="px-4 py-3 text-xs font-black text-slate-500">الوصف</th>
                <th className="px-4 py-3 text-xs font-black text-slate-500">المبلغ</th>
                <th className="px-4 py-3 text-xs font-black text-slate-500 text-left">إجراءات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              <AnimatePresence>
                {sortedExpenses.map((expense) => (
                  <motion.tr 
                    key={expense.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    className="hover:bg-slate-50/50 transition-colors"
                  >
                    <td className="px-4 py-3 text-xs text-slate-600 font-mono font-bold">
                      {new Date(expense.date).toLocaleDateString('ar-SA')}
                    </td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-black ${
                        expense.type === 'income' 
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200/60' 
                          : 'bg-rose-50 text-rose-700 border border-rose-200/60'
                      }`}>
                        {expense.type === 'income' ? <ArrowUpRight size={13} /> : <ArrowDownRight size={13} />}
                        {expense.type === 'income' ? 'إيراد' : 'مصروف'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs sm:text-sm text-slate-800 font-extrabold">
                      {expense.description}
                    </td>
                    <td className={`px-4 py-3 text-xs sm:text-sm font-black font-mono ${
                      expense.type === 'income' ? 'text-emerald-600' : 'text-rose-600'
                    }`}>
                      {expense.type === 'income' ? '+' : '-'}<PrivacyWrapper>{expense.amount}</PrivacyWrapper> ريال
                    </td>
                    <td className="px-4 py-3 text-left">
                      <div className="flex items-center justify-end gap-1">
                        <button 
                          onClick={() => handleEdit(expense)}
                          className="p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors cursor-pointer"
                          title="تعديل السجل"
                        >
                          <Edit2 size={15} />
                        </button>
                        <button 
                          onClick={() => setDeleteConfirmId(expense.id)}
                          className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                          title="حذف السجل"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </td>
                  </motion.tr>
                ))}
                {sortedExpenses.length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-6 py-10 text-center text-xs font-bold text-slate-400">
                      لا توجد سجلات مالية مسجلة حالياً.
                    </td>
                  </tr>
                )}
              </AnimatePresence>
            </tbody>
          </table>
        </div>
      </div>

      <AnimatePresence>
        {isResetModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }} 
              animate={{ opacity: 1 }} 
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs"
              onClick={() => setIsResetModalOpen(false)}
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }} 
              animate={{ opacity: 1, scale: 1 }} 
              exit={{ opacity: 0, scale: 0.95 }}
              className="relative bg-white rounded-3xl shadow-2xl border border-slate-100 w-full max-w-lg overflow-hidden max-h-[85vh] flex flex-col z-10"
            >
              <div className="p-5 border-b border-slate-100 flex justify-between items-center bg-slate-50/80">
                <h3 className="text-sm sm:text-base font-black text-slate-900">
                  إدارة الرسوم السابقة
                </h3>
                <button onClick={() => setIsResetModalOpen(false)} className="p-1.5 text-slate-400 hover:text-slate-600 rounded-xl hover:bg-slate-200/60 transition-all cursor-pointer">
                  ✕
                </button>
              </div>
              <div className="p-5 overflow-y-auto flex-1">
                {periodsArray.length === 0 ? (
                  <p className="text-center text-xs font-bold text-slate-400 py-8">لا توجد رسوم مسجلة حالياً.</p>
                ) : (
                  <div className="space-y-3">
                    {periodsArray.map((period) => (
                      <div key={period.pKey} className="flex items-center justify-between p-3.5 rounded-2xl border border-slate-200/80 bg-slate-50/50">
                        <div>
                          <p className="font-extrabold text-xs sm:text-sm text-slate-800">شهر {parseInt(period.month) + 1} - عام {period.year}</p>
                          <p className="text-[11px] font-bold text-slate-500 font-mono mt-0.5">إجمالي الرسوم: <PrivacyWrapper>{period.total}</PrivacyWrapper> ريال</p>
                        </div>
                        <button
                          onClick={() => setPeriodToDelete(period.pKey)}
                          disabled={isResetting}
                          className="flex items-center gap-1 bg-rose-50 text-rose-600 border border-rose-200/60 px-3 py-1.5 rounded-xl hover:bg-rose-100 transition-colors text-xs font-bold cursor-pointer"
                        >
                          <Trash2 size={14} />
                          حذف
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
              <div className="p-4 border-t border-slate-100 flex justify-end bg-slate-50/50">
                <button
                  onClick={() => setIsResetModalOpen(false)}
                  className="bg-slate-100 text-slate-700 px-5 py-2 rounded-xl text-xs font-bold hover:bg-slate-200 transition-colors cursor-pointer"
                >
                  إغلاق
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {periodToDelete && (
          <div className="fixed inset-0 z-[70] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }} 
              animate={{ opacity: 1 }} 
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs"
              onClick={() => setPeriodToDelete(null)}
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }} 
              animate={{ opacity: 1, scale: 1 }} 
              exit={{ opacity: 0, scale: 0.95 }}
              className="relative bg-white rounded-3xl shadow-2xl border border-slate-100 w-full max-w-sm overflow-hidden p-6 text-center z-10"
            >
              <div className="w-12 h-12 bg-rose-50 border border-rose-100 rounded-2xl flex items-center justify-center mx-auto mb-3 text-rose-600 shadow-2xs">
                <Trash2 size={24} />
              </div>
              <h3 className="text-base font-black text-slate-900 mb-1.5">تأكيد الحذف</h3>
              <p className="text-xs text-slate-600 mb-5 leading-relaxed">هل أنت متأكد من حذف رسوم هذا الشهر؟ لا يمكن التراجع عن هذا الإجراء.</p>
              <div className="flex gap-2">
                <button
                  onClick={() => {
                    deleteFeesForPeriod(periodToDelete);
                    setPeriodToDelete(null);
                  }}
                  className="flex-1 bg-rose-600 text-white py-2.5 rounded-xl text-xs font-black hover:bg-rose-700 transition-all shadow-md shadow-rose-200 cursor-pointer"
                >
                  نعم، احذف
                </button>
                <button
                  onClick={() => setPeriodToDelete(null)}
                  className="flex-1 bg-slate-100 text-slate-700 py-2.5 rounded-xl text-xs font-bold hover:bg-slate-200 transition-colors cursor-pointer border border-slate-200"
                >
                  إلغاء
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {deleteConfirmId && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }} 
              animate={{ opacity: 1 }} 
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs"
              onClick={() => setDeleteConfirmId(null)}
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }} 
              animate={{ opacity: 1, scale: 1 }} 
              exit={{ opacity: 0, scale: 0.95 }}
              className="relative bg-white rounded-3xl shadow-2xl border border-slate-100 w-full max-w-sm overflow-hidden p-6 text-center z-10"
            >
              <div className="w-12 h-12 bg-rose-50 border border-rose-100 rounded-2xl flex items-center justify-center mx-auto mb-3 text-rose-600 shadow-2xs">
                <Trash2 size={24} />
              </div>
              <h3 className="text-base font-black text-slate-900 mb-1.5">تأكيد الحذف</h3>
              <p className="text-xs text-slate-600 mb-5 leading-relaxed">هل أنت متأكد من رغبتك في حذف هذا السجل المالي؟ لا يمكن التراجع عن هذا الإجراء.</p>
              <div className="flex gap-2">
                <button
                  onClick={() => {
                    deleteExpense(deleteConfirmId);
                    setDeleteConfirmId(null);
                  }}
                  className="flex-1 bg-rose-600 text-white py-2.5 rounded-xl text-xs font-black hover:bg-rose-700 transition-all shadow-md shadow-rose-200 cursor-pointer"
                >
                  نعم، احذف
                </button>
                <button
                  onClick={() => setDeleteConfirmId(null)}
                  className="flex-1 bg-slate-100 text-slate-700 py-2.5 rounded-xl text-xs font-bold hover:bg-slate-200 transition-colors cursor-pointer border border-slate-200"
                >
                  إلغاء
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {isModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }} 
              animate={{ opacity: 1 }} 
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs"
              onClick={() => setIsModalOpen(false)}
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }} 
              animate={{ opacity: 1, scale: 1 }} 
              exit={{ opacity: 0, scale: 0.95 }}
              className="relative bg-white rounded-3xl shadow-2xl border border-slate-100 w-full max-w-md overflow-hidden z-10"
            >
              <div className="p-5 border-b border-slate-100 bg-slate-50/80">
                <h3 className="text-sm sm:text-base font-black text-slate-900">
                  {editItem ? 'تعديل السجل المالي' : 'إضافة سجل مالي جديد'}
                </h3>
              </div>
              <form onSubmit={handleSubmit} className="p-5 space-y-4 text-right">
                <div>
                  <label className="block text-xs font-black text-slate-700 mb-1.5">نوع العملية</label>
                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => setFormData({ ...formData, type: 'expense' })}
                      className={`flex items-center justify-center gap-1.5 py-2.5 rounded-xl border transition-all text-xs cursor-pointer ${
                        formData.type === 'expense'
                          ? 'border-rose-500 bg-rose-50 text-rose-700 font-black shadow-2xs'
                          : 'border-slate-200 bg-white text-slate-600 font-bold hover:bg-slate-50'
                      }`}
                    >
                      <ArrowDownRight size={16} />
                      مصروف (خصم)
                    </button>
                    <button
                      type="button"
                      onClick={() => setFormData({ ...formData, type: 'income' })}
                      className={`flex items-center justify-center gap-1.5 py-2.5 rounded-xl border transition-all text-xs cursor-pointer ${
                        formData.type === 'income'
                          ? 'border-emerald-500 bg-emerald-50 text-emerald-700 font-black shadow-2xs'
                          : 'border-slate-200 bg-white text-slate-600 font-bold hover:bg-slate-50'
                      }`}
                    >
                      <ArrowUpRight size={16} />
                      إيراد (إضافة)
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-black text-slate-700 mb-1">المبلغ (ريال)</label>
                  <input
                    type="number"
                    required
                    min="0"
                    step="0.01"
                    value={formData.amount}
                    onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10 outline-none text-xs sm:text-sm font-bold text-slate-800 transition-all bg-slate-50/50 focus:bg-white"
                    placeholder="مثال: 150"
                  />
                </div>

                <div>
                  <label className="block text-xs font-black text-slate-700 mb-1">الوصف</label>
                  <input
                    type="text"
                    required
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10 outline-none text-xs sm:text-sm font-bold text-slate-800 transition-all bg-slate-50/50 focus:bg-white"
                    placeholder="مثال: شراء قرطاسية"
                  />
                </div>

                <div>
                  <label className="block text-xs font-black text-slate-700 mb-1">التاريخ</label>
                  <input
                    type="date"
                    required
                    value={formData.date}
                    onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10 outline-none text-xs sm:text-sm font-bold text-slate-800 transition-all bg-slate-50/50 focus:bg-white"
                  />
                </div>

                <div className="flex gap-2.5 pt-3">
                  <button
                    type="submit"
                    className="flex-1 bg-indigo-600 text-white py-2.5 rounded-xl text-xs font-black hover:bg-indigo-700 transition-colors cursor-pointer shadow-md shadow-indigo-200"
                  >
                    {editItem ? 'حفظ التعديلات' : 'إضافة السجل'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsModalOpen(false)}
                    className="flex-1 bg-slate-100 text-slate-700 py-2.5 rounded-xl text-xs font-bold hover:bg-slate-200 transition-colors cursor-pointer border border-slate-200"
                  >
                    إلغاء
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
