import React, { useState, useEffect, useRef } from 'react';
import { useAppStore } from '../store/useStore';
import { format } from 'date-fns';
import { CheckCircle2, ArrowLeft, FileText } from 'lucide-react';
import { cn, formatCurrencyInput, parseCurrencyInput } from '../lib/utils';
import { useSearchParams, useNavigate } from 'react-router-dom';

export function AddExpense() {
  const { addTransaction, updateTransaction, transactions, currentBusiness } = useAppStore();
  
  const activeTransactions = React.useMemo(() => transactions.filter(t => t.businessId === currentBusiness?.id), [transactions, currentBusiness?.id]);
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const editId = searchParams.get('edit');

  const [date, setDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [expenses, setExpenses] = useState('');
  const [paymentType, setPaymentType] = useState<'cash' | 'credit'>('cash');
  const [note, setNote] = useState('');
  const [category, setCategory] = useState('');
  const [showSuccess, setShowSuccess] = useState(false);
  
  // Recurring States
  const [isRecurring, setIsRecurring] = useState(false);
  const [recurringFrequency, setRecurringFrequency] = useState<'daily' | 'weekly' | 'monthly' | 'yearly' | 'none'>('none');
  const [autoDeduct, setAutoDeduct] = useState(false);
  const [dueDate, setDueDate] = useState('');

  const hasInitializedEdit = useRef(false);

  useEffect(() => {
    if (editId && !hasInitializedEdit.current) {
      const transactionToEdit = activeTransactions.find(t => t.id === editId);
      if (transactionToEdit) {
        setDate(transactionToEdit.date.includes('T') ? transactionToEdit.date.split('T')[0] : transactionToEdit.date);
        setExpenses(formatCurrencyInput(transactionToEdit.expenses.toString()));
        setPaymentType(transactionToEdit.paymentType);
        setNote(transactionToEdit.note || '');
        setCategory(transactionToEdit.category || '');
        setIsRecurring(transactionToEdit.isRecurring || false);
        setRecurringFrequency(transactionToEdit.recurringFrequency || 'none');
        setAutoDeduct(transactionToEdit.autoDeduct || false);
        setDueDate(transactionToEdit.dueDate || '');
        hasInitializedEdit.current = true;
      }
    }
  }, [editId, activeTransactions]);

  const handleFrequencyChange = (freq: string) => {
    const f = freq as any;
    setRecurringFrequency(f);
    if (f !== 'none') {
      setIsRecurring(true);
      // Auto-calculate due date based on current date
      const d = new Date(date);
      if (f === 'daily') d.setDate(d.getDate() + 1);
      else if (f === 'weekly') d.setDate(d.getDate() + 7);
      else if (f === 'monthly') d.setMonth(d.getMonth() + 1);
      else if (f === 'yearly') d.setFullYear(d.getFullYear() + 1);
      setDueDate(format(d, 'yyyy-MM-dd'));
    } else {
      setIsRecurring(false);
      setDueDate('');
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    const expensesNum = parseCurrencyInput(expenses);

    if (expensesNum === 0) return;

    const now = new Date();
    const timeStr = [
      now.getHours().toString().padStart(2, '0'),
      now.getMinutes().toString().padStart(2, '0'),
      now.getSeconds().toString().padStart(2, '0')
    ].join(':');
    const txDateIso = date.includes('T') ? date : new Date(`${date}T${timeStr}`).toISOString();

    if (editId) {
      updateTransaction(editId, {
        type: 'expense',
        amount: expensesNum,
        description: `Expense: ${category.trim() || 'General'}`,
        date: txDateIso,
        sales: 0,
        expenses: expensesNum,
        paymentType,
        note: note.trim() || undefined,
        category: category.trim() || 'General',
        isRecurring,
        recurringFrequency,
        autoDeduct,
        dueDate: (isRecurring || paymentType === 'credit') && dueDate ? new Date(dueDate).toISOString() : undefined,
      });
    } else {
      addTransaction({
        type: 'expense',
        amount: expensesNum,
        description: `Expense: ${category.trim() || 'General'}`,
        date: txDateIso,
        sales: 0,
        expenses: expensesNum,
        paymentType,
        note: note.trim() || undefined,
        category: category.trim() || 'General',
        isRecurring,
        recurringFrequency,
        autoDeduct,
        dueDate: (isRecurring || paymentType === 'credit') && dueDate ? new Date(dueDate).toISOString() : undefined,
      });
    }

    setShowSuccess(true);
    setTimeout(() => {
      setShowSuccess(false);
      if (editId) {
        navigate('/reports');
      } else {
        setExpenses('');
        setNote('');
        setCategory('');
        setPaymentType('cash');
      }
    }, 1500);
  };

  return (
    <div className="h-full flex flex-col">
      {editId ? (
        <div className="flex items-center mb-4">
          <button type="button" onClick={() => navigate(-1)} className="p-2 mr-2 bg-white rounded-full shadow-sm border border-gray-100">
            <ArrowLeft size={20} className="text-gray-600" />
          </button>
          <h2 className="text-xl font-bold text-gray-900">Edit Expense</h2>
        </div>
      ) : (
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-bold uppercase tracking-widest text-[#111827] dark:text-white">NEW EXPENSE</h2>
          <button type="button" onClick={() => navigate('/history?type=expenses')} className="bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 font-bold px-4 py-2 rounded-xl flex items-center gap-2 text-sm hover:bg-blue-100 dark:hover:bg-blue-900/50 transition-colors">
            <FileText size={16} /> HISTORY
          </button>
        </div>
      )}
      <div className="bg-white dark:bg-gray-900 rounded-2xl p-6 shadow-sm border border-gray-100 dark:border-gray-800 flex-1 transition-colors overflow-y-auto">
        <form onSubmit={handleSubmit} className="space-y-5 flex flex-col min-h-full">
          
          <div className="space-y-1.5">
            <label htmlFor="date" className="text-[11px] font-bold text-gray-500 uppercase tracking-wider">Date</label>
            <input
              type="date"
              id="date"
              required
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full px-4 py-3.5 bg-white border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 transition-colors text-gray-900 font-medium appearance-none"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="expenses" className="text-[11px] font-bold text-gray-500 uppercase tracking-wider flex justify-between">
              <span>Expense Amount</span>
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                <span className="text-gray-500 font-medium">UGX</span>
              </div>
              <input
                type="tel"
                inputMode="numeric"
                id="expenses"
                required
                value={expenses}
                onChange={(e) => setExpenses(formatCurrencyInput(e.target.value))}
                placeholder="0"
                className="w-full pl-14 pr-4 py-4 bg-white border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 transition-colors text-2xl font-light text-gray-900"
              />
            </div>
          </div>

          <div className="space-y-1.5 animate-in fade-in slide-in-from-top-2">
            <label htmlFor="category" className="text-[11px] font-bold text-gray-500 uppercase tracking-wider">Expense Category</label>
            <input
              type="text"
              id="category"
              required
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              placeholder="e.g., Rent, Supplies"
              className="w-full px-4 py-3.5 bg-white border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 text-gray-900"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-[11px] font-bold text-gray-500 uppercase tracking-wider">Payment Type</label>
            <div className="flex bg-gray-50 p-1.5 rounded-xl border border-gray-200">
              <button
                type="button"
                onClick={() => setPaymentType('cash')}
                className={cn(
                  "flex-1 py-2.5 text-sm font-medium rounded-lg transition-colors",
                  paymentType === 'cash' ? "bg-white text-gray-900 shadow-sm" : "text-gray-500"
                )}
              >
                Cash
              </button>
              <button
                type="button"
                onClick={() => setPaymentType('credit')}
                className={cn(
                  "flex-1 py-2.5 text-sm font-medium rounded-lg transition-colors",
                  paymentType === 'credit' ? "bg-white text-gray-900 shadow-sm" : "text-gray-500"
                )}
              >
                Credit
              </button>
            </div>
          </div>

          {paymentType === 'credit' && (
            <div className="space-y-1.5 animate-in fade-in slide-in-from-top-2">
              <label htmlFor="dueDate" className="text-[11px] font-bold text-gray-500 uppercase tracking-wider">Payment Due Date</label>
              <input
                type="date"
                id="dueDate"
                required
                min={new Date().toISOString().split('T')[0]}
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full px-4 py-3.5 bg-white border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 text-gray-900"
              />
              <p className="text-[10px] text-gray-500 italic mt-1">Reminders will be shown on the dashboard when this date approaches.</p>
            </div>
          )}

          <div className="space-y-1.5">
            <label htmlFor="note" className="text-[11px] font-bold text-gray-500 uppercase tracking-wider">Note / Remarks</label>
            <textarea
              id="note"
              required={paymentType === 'credit'}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Add details about this expense..."
              rows={3}
              className="w-full px-4 py-3.5 bg-white border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 transition-colors text-gray-900 font-medium resize-none"
            />
          </div>

          <div className="p-4 bg-[#f0f6ff] rounded-2xl border border-blue-50 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-[15px] font-bold text-[#1e3a8a]">Recurring Expense</h3>
                <p className="text-[12px] text-[#3b82f6]">Automatically repeat this expense</p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input 
                  type="checkbox" 
                  className="sr-only peer"
                  checked={isRecurring}
                  onChange={(e) => {
                    setIsRecurring(e.target.checked);
                    if (e.target.checked && recurringFrequency === 'none') {
                      handleFrequencyChange('monthly');
                    }
                  }}
                />
                <div className="w-12 h-7 bg-gray-200 peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-[#1e3a8a] rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-6 after:w-6 after:transition-all peer-checked:bg-[#1e3a8a]"></div>
              </label>
            </div>

            {isRecurring && (
              <div className="space-y-4 pt-4 border-t border-blue-100/50 animate-in fade-in zoom-in-95">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold text-[#1e3a8a] uppercase tracking-wider">Frequency</label>
                    <select 
                      value={recurringFrequency}
                      onChange={(e) => handleFrequencyChange(e.target.value)}
                      className="w-full bg-white border border-blue-100 rounded-lg p-2 text-sm text-gray-900 outline-none"
                    >
                      <option value="daily">Daily</option>
                      <option value="weekly">Weekly</option>
                      <option value="monthly">Monthly</option>
                      <option value="yearly">Yearly</option>
                    </select>
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold text-[#1e3a8a] uppercase tracking-wider">Next Due Date</label>
                    <input 
                      type="date"
                      value={dueDate}
                      min={new Date().toISOString().split('T')[0]}
                      onChange={(e) => setDueDate(e.target.value)}
                      className="w-full bg-white border border-blue-100 rounded-lg p-2 text-sm text-gray-900 outline-none"
                    />
                  </div>
                </div>

                <div className="flex items-center">
                  <input 
                    type="checkbox" 
                    id="autoDeduct"
                    checked={autoDeduct}
                    onChange={(e) => setAutoDeduct(e.target.checked)}
                    className="w-4 h-4 text-[#1e3a8a] bg-white border-gray-300 rounded focus:ring-[#1e3a8a]"
                  />
                  <label htmlFor="autoDeduct" className="ml-2 text-sm font-medium text-gray-700">
                    Auto-deduct when due date reaches
                  </label>
                </div>
              </div>
            )}
          </div>

          <div className="mt-auto pt-6 pb-4">
            <button
              type="submit"
              disabled={!expenses || showSuccess || parseCurrencyInput(expenses) === 0}
              className="w-full bg-red-600 text-white font-medium py-4 rounded-xl hover:bg-red-700 focus:outline-none transition-all flex items-center justify-center text-lg disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {showSuccess ? (
                <>
                  <CheckCircle2 size={20} className="mr-2 text-white" />
                  {editId ? 'Updated Successfully' : 'Saved Successfully'}
                </>
              ) : (
                editId ? 'Update Expense' : 'Save Expense'
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
