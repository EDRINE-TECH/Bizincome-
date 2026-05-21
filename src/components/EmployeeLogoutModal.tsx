import React, { useState, useMemo } from 'react';
import { useAppStore } from '../store/useStore';
import { format } from 'date-fns';
import { LogOut, AlertCircle } from 'lucide-react';
import { cn } from '../lib/utils';

interface EmployeeLogoutModalProps {
  onCancel: () => void;
  onConfirm: () => void;
}

export function EmployeeLogoutModal({ onCancel, onConfirm }: EmployeeLogoutModalProps) {
  const { transactions, currentUser, logAction, currentBusiness, updateBusiness } = useAppStore();
  
  const activeTransactions = transactions.filter(t => t.businessId === currentBusiness?.id);
  
  const todayStr = format(new Date(), 'yyyy-MM-dd');
  
  const { totalSales, totalPurchases } = useMemo(() => {
    let sales = 0;
    let purchases = 0;
    
    activeTransactions.filter((t: any) => t.date.startsWith(todayStr) && t.userId === currentUser?.id).forEach((t: any) => {
      if (t.type === 'sale' || t.sales > 0 || t.type === 'other_income') {
        sales += t.amount || t.sales || 0;
      }
      if (t.type === 'purchase' || t.type === 'expense' || t.expenses > 0) {
        purchases += t.amount || t.expenses || 0;
      }
    });
    
    return { totalSales: sales, totalPurchases: purchases };
  }, [activeTransactions, todayStr, currentUser]);

  const [declaredSales, setDeclaredSales] = useState<string>('');
  const [declaredPurchases, setDeclaredPurchases] = useState<string>('');
  
  const [salesNote, setSalesNote] = useState('');
  const [purchasesNote, setPurchasesNote] = useState('');

  const declaredSalesNum = parseFloat(declaredSales.replace(/,/g, '')) || 0;
  const declaredPurchasesNum = parseFloat(declaredPurchases.replace(/,/g, '')) || 0;

  const salesDiff = totalSales - declaredSalesNum;
  const purchasesDiff = totalPurchases - declaredPurchasesNum;

  const isSalesNoteRequired = declaredSales !== '' && Math.abs(salesDiff) > 0.01;
  const isPurchasesNoteRequired = declaredPurchases !== '' && Math.abs(purchasesDiff) > 0.01;

  const canSubmit = declaredSales !== '' && declaredPurchases !== '' &&
                    (!isSalesNoteRequired || salesNote.trim() !== '') &&
                    (!isPurchasesNoteRequired || purchasesNote.trim() !== '');

  const handleSalesChange = (e: React.ChangeEvent<HTMLInputElement>) => {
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

  const handlePurchasesChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value.replace(/[^0-9.]/g, '');
    if (val === '.') {
      setDeclaredPurchases('0.');
    } else if (val) {
      const parts = val.split('.');
      parts[0] = parseInt(parts[0], 10).toLocaleString();
      setDeclaredPurchases(parts.join('.'));
    } else {
      setDeclaredPurchases('');
    }
  };

  const handleConfirm = () => {
    if (!canSubmit) return;
    
    const logs = [];
    logs.push(`Shift End for ${currentUser?.name}.`);
    logs.push(`System Sales: UGX ${totalSales.toLocaleString()}, Declared (Amount in drawer): UGX ${declaredSalesNum.toLocaleString()}.`);
    if (isSalesNoteRequired) logs.push(`Drawer Discrepancy Note: "${salesNote}"`);
    
    logs.push(`System Purchases: UGX ${totalPurchases.toLocaleString()}, Declared: UGX ${declaredPurchasesNum.toLocaleString()}.`);
    if (isPurchasesNoteRequired) logs.push(`Purchases Discrepancy Note: "${purchasesNote}"`);

    logAction('SHIFT_END', 'shift', currentUser?.id || 'unknown', logs.join(' '));
    
    if (currentBusiness) {
      updateBusiness(currentBusiness.id, { ...currentBusiness, lastDrawerAmount: declaredSalesNum });
    }
    onConfirm();
  };

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
      <div className="bg-white dark:bg-gray-900 rounded-3xl shadow-xl max-w-md w-full p-6 border border-gray-100 dark:border-gray-800 max-h-[90vh] overflow-y-auto">
        <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-2">Confirm Today's Shift</h3>
        <p className="text-sm text-gray-500 dark:text-gray-400 mb-6">
          Please confirm your cash collections and payments for today before logging out.
        </p>

        <div className="space-y-6">
          {/* Sales Section */}
          <div className="bg-gray-50 dark:bg-gray-800/50 p-4 rounded-2xl border border-gray-100 dark:border-gray-700">
            <div className="flex justify-between items-center mb-4">
              <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Total Sales</span>
              <span className="text-lg font-bold text-gray-900 dark:text-white">UGX {totalSales.toLocaleString()}</span>
            </div>
            
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">Cash in Hand/Amount in the drawer (Sales)</label>
                <input
                  type="text"
                  inputMode="numeric"
                  value={declaredSales}
                  onChange={handleSalesChange}
                  placeholder="Enter amount"
                  className="w-full bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl px-4 py-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                />
              </div>

              {isSalesNoteRequired && (
                <div className="animate-in fade-in slide-in-from-top-2 duration-300">
                  <div className="flex items-center space-x-1.5 text-sm font-medium text-amber-600 dark:text-amber-500 mb-2">
                    <AlertCircle size={14} />
                    <span>Difference: UGX {Math.abs(salesDiff).toLocaleString()} {salesDiff > 0 ? 'Short' : 'Over'}</span>
                  </div>
                  <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">Reason for discrepancy <span className="text-red-500">*</span></label>
                  <textarea
                    value={salesNote}
                    onChange={(e) => setSalesNote(e.target.value)}
                    placeholder="Provide a reason..."
                    className={cn(
                      "w-full bg-white dark:bg-gray-900 border rounded-xl px-4 py-2 text-sm focus:ring-2 outline-none resize-none h-20",
                      salesNote.trim() === '' ? "border-red-300 dark:border-red-500/50 focus:ring-red-500" : "border-gray-200 dark:border-gray-700 focus:ring-blue-500"
                    )}
                  />
                </div>
              )}
            </div>
          </div>

          {/* Purchases/Expenses Section */}
          <div className="bg-gray-50 dark:bg-gray-800/50 p-4 rounded-2xl border border-gray-100 dark:border-gray-700">
            <div className="flex justify-between items-center mb-4">
              <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Total Purchases/Expenses</span>
              <span className="text-lg font-bold text-gray-900 dark:text-white">UGX {totalPurchases.toLocaleString()}</span>
            </div>
            
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">Cash Paid (Purchases)</label>
                <input
                  type="text"
                  inputMode="numeric"
                  value={declaredPurchases}
                  onChange={handlePurchasesChange}
                  placeholder="Enter amount"
                  className="w-full bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl px-4 py-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                />
              </div>

              {isPurchasesNoteRequired && (
                <div className="animate-in fade-in slide-in-from-top-2 duration-300">
                  <div className="flex items-center space-x-1.5 text-sm font-medium text-amber-600 dark:text-amber-500 mb-2">
                    <AlertCircle size={14} />
                    <span>Difference: UGX {Math.abs(purchasesDiff).toLocaleString()} {purchasesDiff > 0 ? 'Short' : 'Over'}</span>
                  </div>
                  <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">Reason for discrepancy <span className="text-red-500">*</span></label>
                  <textarea
                    value={purchasesNote}
                    onChange={(e) => setPurchasesNote(e.target.value)}
                    placeholder="Provide a reason..."
                    className={cn(
                      "w-full bg-white dark:bg-gray-900 border rounded-xl px-4 py-2 text-sm focus:ring-2 outline-none resize-none h-20",
                      purchasesNote.trim() === '' ? "border-red-300 dark:border-red-500/50 focus:ring-red-500" : "border-gray-200 dark:border-gray-700 focus:ring-blue-500"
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
            className="flex-1 py-3 px-4 bg-red-600 text-white font-medium rounded-xl hover:bg-red-700 active:bg-red-800 transition-colors flex items-center justify-center disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <LogOut size={18} className="mr-2" />
            Confirm & Log Out
          </button>
        </div>
      </div>
    </div>
  );
}
