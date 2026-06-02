import React, { useState } from 'react';
import { useAppStore } from '../store/useStore';
import { Target, TrendingUp, Plus, Edit2, Trash2 } from 'lucide-react';
import { CheckCircle2 } from 'lucide-react';
import { formatCurrencyInput, parseCurrencyInput } from '../lib/utils';
import { format } from 'date-fns';
import { cn } from '../lib/utils';

export function Targets() {
  const { targets, transactions, currentBusiness, addTarget, updateTarget, deleteTarget } = useAppStore();
  const [showAdd, setShowAdd] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  const activeTargets = (targets || []).filter(t => t.businessId === currentBusiness?.id);
  const activeTransactions = transactions.filter(t => t.businessId === currentBusiness?.id);

  const [period, setPeriod] = useState<'daily' | 'weekly' | 'monthly'>('monthly');
  const [category, setCategory] = useState<'Sales' | 'Profits'>('Sales');
  const [targetAmount, setTargetAmount] = useState('');
  const [targetDate, setTargetDate] = useState(format(new Date(), 'yyyy-MM')); // Used for monthly basically, but adapt as needed

  // For visual progress checking - in a real app, you'd calculate this properly based on target period
  // For now, we'll just sum all active sales as a very basic demonstration, or sum sales of current month
  const currentMonthSales = activeTransactions
    .filter(t => t.sales > 0 && t.date.startsWith(format(new Date(), 'yyyy-MM')))
    .reduce((sum, t) => sum + t.sales, 0);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const amount = parseCurrencyInput(targetAmount);
    if (amount <= 0) return;

    if (editingId) {
      updateTarget(editingId, { period, category, targetAmount: amount, targetDate });
    } else {
      addTarget({ period, category, targetAmount: amount, targetDate });
    }
    resetForm();
  };

  const resetForm = () => {
    setShowAdd(false);
    setEditingId(null);
    setTargetAmount('');
    setPeriod('monthly');
    setCategory('Sales');
  };

  const startEdit = (t: any) => {
    setEditingId(t.id);
    setPeriod(t.period);
    setCategory(t.category || 'Sales');
    setTargetAmount(t.targetAmount.toString());
    setTargetDate(t.targetDate || format(new Date(), 'yyyy-MM'));
    setShowAdd(true);
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Sales Targets</h2>
          <p className="text-sm text-gray-500 dark:text-gray-400">Set goals to drive performance</p>
        </div>
        <button
          onClick={() => { resetForm(); setShowAdd(true); }}
          className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-xl hover:bg-blue-700 transition-colors font-medium text-sm shadow-sm"
        >
          <Plus size={18} className="mr-2" />
          <span className="hidden sm:inline">Add Target</span>
        </button>
      </div>

      <div className="grid gap-4">
        {activeTargets.map((target: any) => {
          // Dummy calculation for progress
          const progress = Math.min((currentMonthSales / target.targetAmount) * 100, 100);
          
          return (
            <div key={target.id} className="bg-white dark:bg-gray-900 rounded-3xl p-6 border border-gray-100 dark:border-gray-800 shadow-sm relative overflow-hidden">
              <div className="flex justify-between items-start mb-6">
                <div className="flex items-center space-x-4">
                  <div className="w-12 h-12 bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 rounded-2xl flex items-center justify-center">
                    <Target size={24} />
                  </div>
                  <div>
                    <h3 className="text-xl font-bold text-gray-900 dark:text-white capitalize relative z-10">
                      {target.period} {target.category || 'Sales'} Target
                    </h3>
                    <p className="text-sm text-gray-500 dark:text-gray-400">
                      Active for {target.period === 'monthly' ? format(new Date(target.targetDate), 'MMM yyyy') : 'Current Period'}
                    </p>
                  </div>
                </div>
                <div className="flex items-center space-x-2 relative z-10">
                  <button onClick={() => startEdit(target)} className="p-2 text-gray-400 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/30 rounded-xl transition-colors">
                    <Edit2 size={18} />
                  </button>
                  <button onClick={() => deleteTarget(target.id)} className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/30 rounded-xl transition-colors">
                    <Trash2 size={18} />
                  </button>
                </div>
              </div>

              <div className="space-y-4">
                <div className="flex justify-between text-sm">
                  <span className="text-gray-500 font-medium dark:text-gray-400">Current Progress</span>
                  <span className="font-bold text-gray-900 dark:text-white text-right">
                    UGX {currentMonthSales.toLocaleString()} <span className="text-gray-400 dark:text-gray-500 font-normal">/ UGX {target.targetAmount.toLocaleString()}</span>
                  </span>
                </div>
                
                <div className="h-3 w-full bg-gray-100 dark:bg-gray-800 rounded-full overflow-hidden relative">
                  <div 
                    className={cn(
                      "h-full rounded-full transition-all duration-1000",
                      progress >= 100 ? "bg-green-500 shadow-[0_0_10px_rgba(34,197,94,0.5)]" : "bg-gradient-to-r from-blue-500 to-indigo-500"
                    )}
                    style={{ width: `${progress}%` }}
                  />
                </div>
                
                <div className="flex justify-between items-center mt-2">
                  <p className="text-xs font-bold text-gray-400 dark:text-gray-500">{progress.toFixed(1)}% Achieved</p>
                  {progress >= 100 && (
                    <span className="text-xs font-bold text-green-600 flex items-center bg-green-50 px-2 py-1 rounded">
                      <CheckCircle2 size={14} className="mr-1" /> Target Hit!
                    </span>
                  )}
                </div>
              </div>
            </div>
          );
        })}
        {activeTargets.length === 0 && (
          <div className="py-16 text-center border-2 border-dashed border-gray-200 dark:border-gray-800 rounded-3xl">
            <TrendingUp size={48} className="mx-auto mb-4 text-gray-300 dark:text-gray-600" />
            <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-2">No Targets Set</h3>
            <p className="text-gray-500 dark:text-gray-400 mb-6">Setting sales targets keeps your team motivated.</p>
            <button 
              onClick={() => setShowAdd(true)}
              className="px-6 py-2 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300 rounded-xl font-medium shadow-sm hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
            >
              Set First Target
            </button>
          </div>
        )}
      </div>

      {showAdd && (
        <div className="fixed inset-0 bg-black/50 z-50 flex flex-col justify-end sm:justify-center p-0 sm:p-4 backdrop-blur-sm">
          <div className="bg-white dark:bg-gray-900 rounded-t-[2rem] sm:rounded-3xl p-6 w-full max-w-sm mx-auto shadow-xl border border-gray-100 dark:border-gray-800 animate-in slide-in-from-bottom-8 sm:zoom-in-95">
            <h3 className="text-xl font-bold mb-6 text-gray-900 dark:text-white">
              {editingId ? 'Edit Target' : 'New Target'}
            </h3>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-500 uppercase tracking-widest mb-1.5">Category</label>
                <select
                  value={category}
                  onChange={(e: any) => setCategory(e.target.value)}
                  className="w-full px-4 py-3 bg-gray-50 dark:bg-gray-950 border border-gray-200 dark:border-gray-800 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none text-gray-900 dark:text-white font-medium"
                >
                  <option value="Sales">Sales</option>
                  <option value="Profits">Profits</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-500 uppercase tracking-widest mb-1.5">Period</label>
                <select
                  value={period}
                  onChange={(e: any) => setPeriod(e.target.value)}
                  className="w-full px-4 py-3 bg-gray-50 dark:bg-gray-950 border border-gray-200 dark:border-gray-800 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none text-gray-900 dark:text-white font-medium"
                >
                  <option value="daily">Daily Target</option>
                  <option value="weekly">Weekly Target</option>
                  <option value="monthly">Monthly Target</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-500 uppercase tracking-widest mb-1.5">Target Amount</label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                    <span className="text-gray-500 font-medium">UGX</span>
                  </div>
                  <input
                    type="text"
                    required
                    value={targetAmount}
                    onChange={(e) => setTargetAmount(formatCurrencyInput(e.target.value))}
                    className="w-full pl-14 pr-4 py-3 bg-gray-50 dark:bg-gray-950 border border-gray-200 dark:border-gray-800 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none text-gray-900 dark:text-white font-bold"
                    placeholder="1,000,000"
                  />
                </div>
              </div>

              <div className="pt-4 flex gap-3">
                <button
                  type="button"
                  onClick={resetForm}
                  className="flex-1 px-4 py-3 text-gray-600 dark:text-gray-300 font-medium hover:bg-gray-100 dark:hover:bg-gray-800 rounded-xl transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 px-4 py-3 bg-blue-600 text-white font-medium rounded-xl hover:bg-blue-700 transition-colors shadow-sm"
                >
                  {editingId ? 'Update' : 'Save'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
