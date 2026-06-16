import React, { useState, useEffect, useRef } from 'react';
import { useAppStore } from '../store/useStore';
import { format } from 'date-fns';
import { ArrowLeft, FileText } from 'lucide-react';
import { cn, formatCurrencyInput, parseCurrencyInput } from '../lib/utils';
import { useSearchParams, useNavigate } from 'react-router-dom';

export function AddPurchase() {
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
        setExpenses(formatCurrencyInput((transactionToEdit.amount || transactionToEdit.expenses || 0).toString()));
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
        type: 'purchase',
        amount: expensesNum,
        description: `Purchase: ${category.trim() || 'General'}`,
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
        type: 'purchase',
        amount: expensesNum,
        description: `Purchase: ${category.trim() || 'General'}`,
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
          <h2 className="text-xl font-bold text-gray-900">Edit Purchase</h2>
        </div>
      ) : (
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-bold uppercase tracking-widest text-[#111827] dark:text-white">NEW PURCHASE</h2>
          <button type="button" onClick={() => navigate('/transactions?tab=purchase')} className="bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 font-bold px-4 py-2 rounded-xl flex items-center gap-2 text-sm hover:bg-blue-100 dark:hover:bg-blue-900/50 transition-colors">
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
            <label htmlFor="expenses" className="text-[11px] font-bold text-gray-500 uppercase tracking-wider">Purchase Amount</label>
            <div className="relative">
              <span className="absolute left-4 top-1/2 flex items-center -translate-y-1/2 text-gray-400 font-medium">
                UGX
              </span>
              <input
                type="text"
                id="expenses"
                inputMode="numeric"
                required
                value={expenses}
                onChange={(e) => setExpenses(formatCurrencyInput(e.target.value))}
                className="w-full pl-14 pr-4 py-3.5 bg-white border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 transition-colors font-bold text-gray-900 text-lg"
                placeholder="0"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-[11px] font-bold text-gray-500 uppercase tracking-wider">Payment Method</label>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setPaymentType('cash')}
                className={cn(
                  "py-3 rounded-xl font-bold text-sm transition-all border",
                  paymentType === 'cash' 
                    ? "bg-blue-600 text-white border-blue-600 shadow-md shadow-blue-500/20" 
                    : "bg-white text-gray-600 border-gray-200 hover:border-gray-300"
                )}
              >
                Cash / Bank
              </button>
              <button
                type="button"
                onClick={() => setPaymentType('credit')}
                className={cn(
                  "py-3 rounded-xl font-bold text-sm transition-all border",
                  paymentType === 'credit' 
                    ? "bg-orange-500 text-white border-orange-500 shadow-md shadow-orange-500/20" 
                    : "bg-white text-gray-600 border-gray-200 hover:border-gray-300"
                )}
              >
                Credit (Unpaid)
              </button>
            </div>
          </div>

          {paymentType === 'credit' && !isRecurring && (
             <div className="space-y-1.5 animate-in fade-in slide-in-from-top-2 duration-300">
               <label className="text-[11px] font-bold text-gray-500 uppercase tracking-wider">Due Date for Payment</label>
               <input
                 type="date"
                 required
                 min={new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().split('T')[0]}
                 value={dueDate}
                 onChange={(e) => setDueDate(e.target.value)}
                 className="w-full px-4 py-3.5 bg-orange-50 border border-orange-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500 transition-colors text-orange-900 font-medium"
               />
             </div>
          )}

          <div className="space-y-1.5">
            <label htmlFor="category" className="text-[11px] font-bold text-gray-500 uppercase tracking-wider">Category</label>
            <input
              type="text"
              id="category"
              required
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full px-4 py-3.5 bg-white border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 transition-colors text-gray-900"
              placeholder="e.g. Stock, Raw Materials, Equipment"
              list="categories"
            />
            <datalist id="categories">
              <option value="Stock" />
              <option value="Raw Materials" />
              <option value="Packaging" />
              <option value="Equipment" />
            </datalist>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="note" className="text-[11px] font-bold text-gray-500 uppercase tracking-wider">Note (Optional)</label>
            <textarea
              id="note"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className="w-full px-4 py-3.5 bg-white border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 transition-colors text-gray-900 resize-none h-24"
              placeholder="Any additional details..."
            />
          </div>

          <div className="pt-4 mt-auto">
            <button
              type="submit"
              className={cn(
                "w-full py-4 text-white font-bold rounded-2xl transition-all flex items-center justify-center gap-2",
                showSuccess 
                  ? "bg-green-500 scale-[0.98]" 
                  : "bg-blue-600 hover:bg-blue-700 shadow-lg shadow-blue-500/20 active:scale-[0.98]"
              )}
            >
              {showSuccess ? 'Saved successfully!' : (editId ? 'Update Purchase' : 'Save Purchase')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

