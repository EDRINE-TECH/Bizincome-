import React, { useState } from 'react';
import { useAppStore } from '../store/useStore';
import { LogIn, AlertCircle } from 'lucide-react';
import { cn } from '../lib/utils';
import { Business, User } from '../types';

interface EmployeeLoginModalProps {
  user: User;
  business: Business;
  onCancel: () => void;
  onConfirm: () => void;
}

export function EmployeeLoginModal({ user, business, onCancel, onConfirm }: EmployeeLoginModalProps) {
  const { logAction } = useAppStore();
  
  const expectedAmount = business.lastDrawerAmount || 0;
  const [declaredSales, setDeclaredSales] = useState<string>('');
  const [note, setNote] = useState('');

  const declaredSalesNum = parseFloat(declaredSales.replace(/,/g, '')) || 0;
  const diff = expectedAmount - declaredSalesNum;
  const isNoteRequired = declaredSales !== '' && Math.abs(diff) > 0.01;

  const canSubmit = declaredSales !== '' && (!isNoteRequired || note.trim() !== '');

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value.replace(/[^0-9.]/g, '');
    if (val === '.') {
      setDeclaredSales('0.');
    } else if (val) {
      const parts = val.split('.');
      parts[0] = parseInt(parts[0], 10).toLocaleString();
      setDeclaredSales(parts.join('.'));
    } else {
      setDeclaredSales('');
    }
  };

  const handleConfirm = () => {
    if (!canSubmit) return;
    
    const logs = [];
    logs.push(`Shift Start for ${user.name}.`);
    logs.push(`Expected Drawer Amount (from last logout): UGX ${expectedAmount.toLocaleString()}.`);
    logs.push(`Declared Amount: UGX ${declaredSalesNum.toLocaleString()}.`);
    if (isNoteRequired) logs.push(`Discrepancy Note: "${note}"`);

    logAction('SHIFT_START', 'shift', user.id, logs.join(' '));
    onConfirm();
  };

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
      <div className="bg-white dark:bg-gray-900 rounded-3xl shadow-xl max-w-md w-full p-6 border border-gray-100 dark:border-gray-800 max-h-[90vh] overflow-y-auto">
        <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-2">Start Shift</h3>
        <p className="text-sm text-gray-500 dark:text-gray-400 mb-6">
          Please confirm the starting cash in the drawer before logging in.
        </p>

        <div className="space-y-6">
          <div className="bg-gray-50 dark:bg-gray-800/50 p-4 rounded-2xl border border-gray-100 dark:border-gray-700">
            <div className="flex justify-between items-center mb-4">
              <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Expected Amount</span>
              <span className="text-lg font-bold text-gray-900 dark:text-white">UGX {expectedAmount.toLocaleString()}</span>
            </div>
            
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">Cash in Hand/Drawer (Starting Balance)</label>
                <input
                  type="text"
                  inputMode="numeric"
                  value={declaredSales}
                  onChange={handleChange}
                  placeholder="Enter amount"
                  className="w-full bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl px-4 py-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                />
              </div>

              {isNoteRequired && (
                <div className="animate-in fade-in slide-in-from-top-2 duration-300">
                  <div className="flex items-center space-x-1.5 text-sm font-medium text-amber-600 dark:text-amber-500 mb-2">
                    <AlertCircle size={14} />
                    <span>Difference: UGX {Math.abs(diff).toLocaleString()} {diff > 0 ? 'Short' : 'Over'}</span>
                  </div>
                  <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">Reason for discrepancy <span className="text-red-500">*</span></label>
                  <textarea
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="Provide a reason..."
                    className={cn(
                      "w-full bg-white dark:bg-gray-900 border rounded-xl px-4 py-2 text-sm focus:ring-2 outline-none resize-none h-20",
                      note.trim() === '' ? "border-red-300 dark:border-red-500/50 focus:ring-red-500" : "border-gray-200 dark:border-gray-700 focus:ring-blue-500"
                    )}
                  />
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="flex space-x-3 mt-8">
          <button
            onClick={onCancel}
            className="flex-1 py-3 px-4 bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 font-medium rounded-xl hover:bg-gray-200 dark:hover:bg-gray-700 active:bg-gray-300 dark:active:bg-gray-600 transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={handleConfirm}
            disabled={!canSubmit}
            className="flex-1 py-3 px-4 bg-blue-600 text-white font-medium rounded-xl hover:bg-blue-700 active:bg-blue-800 transition-colors flex items-center justify-center disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <LogIn size={18} className="mr-2" />
            Confirm & Log In
          </button>
        </div>
      </div>
    </div>
  );
}
