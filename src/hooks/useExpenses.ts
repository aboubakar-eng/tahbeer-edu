import { useMemo } from 'react';
import { ExpenseTransaction } from '../types';
import { useSharedDB } from './useSharedDB';

export function useExpenses() {
  const { data: expenses, setData: setExpenses } = useSharedDB<ExpenseTransaction>('expenses', []);

  const activeExpenses = useMemo(
    () => expenses.filter((item: any) => !item.isDeleted),
    [expenses]
  );

  const addExpense = (data: Omit<ExpenseTransaction, 'id' | 'addedAt'>) => {
    const timestamp = Date.now().toString(36).toUpperCase();
    const randomStr = typeof crypto !== "undefined" && crypto.randomUUID ? crypto.randomUUID().split("-")[0].toUpperCase() : Math.random().toString(36).substring(2, 10).toUpperCase();
    
    const newExpense: ExpenseTransaction = {
      ...data,
      id: `EXP-${timestamp}-${randomStr}`,
      addedAt: new Date().toISOString()
    };
    setExpenses([{...newExpense, updatedAt: new Date().toISOString()}, ...expenses]);
    return newExpense;
  };

  const updateExpense = (expense: ExpenseTransaction) => {
    setExpenses(expenses.map(e => e.id === expense.id ? { ...expense, updatedAt: new Date().toISOString() } : e));
  };

  const deleteExpense = (id: string) => {
    setExpenses(expenses.map(e => e.id === id ? { ...e, isDeleted: true, updatedAt: new Date().toISOString() } : e));
  };

  return {
    expenses: activeExpenses, addExpense, updateExpense, deleteExpense };
}
