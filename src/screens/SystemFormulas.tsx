import React from 'react';
import { Calculator, ArrowLeft } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const formulas = [
  {
    title: "SALES TOTAL",
    description: "Sum of all sales transactions"
  },
  {
    title: "TOTAL INCOME",
    description: "Sales Total + Other Income + Capital Injections"
  },
  {
    title: "GENERAL EXPENSES",
    description: "Sum of all general business expenses"
  },
  {
    title: "TOTAL PURCHASE COSTS",
    description: 'Sum of all "COST OF GOOD(COG)" of active products on products page'
  },
  {
    title: "TOTAL EXPENSES",
    description: "General Expenses + Bad Returns Inwards"
  },
  {
    title: "TOTAL TRANSACTIONS COUNT",
    description: "Total number of recorded transactions in the selected period"
  },
  {
    title: "PROFIT",
    description: "Sales Total + Other Income - Total Expenses"
  },
  {
    title: "TOTAL COSTS OF GOODS",
    description: "Sum of (Current Qty × Buying Price) + Total Product Expenses"
  },
  {
    title: "GOODS AVAILABLE FOR SALE",
    description: "Total Costs of Goods - Sales Total (for all time)"
  },
  {
    title: "TOTAL DRAWINGS",
    description: "Sum of all Owner Drawings"
  },
  {
    title: "CURRENT PROFIT",
    description: "Profit - Total Drawings"
  },
  {
    title: "NET PROFIT (BUSINESS SUMMARY)",
    description: "Profit - (Total Drawings + Costs of Goods)"
  },
  {
    title: "TOTAL DEBITS (FROM CUSTOMERS)",
    description: "Sum of unpaid debts from customers"
  },
  {
    title: "TOTAL DEBITS (SUPPLIERS)",
    description: "Sum of unpaid debts to suppliers"
  }
];

export function SystemFormulas() {
  const navigate = useNavigate();

  return (
    <div className="max-w-md mx-auto pb-20 animate-in fade-in zoom-in-95 duration-200">
      <div className="flex items-center space-x-3 mb-6 sticky top-0 bg-[#f8f9fa] dark:bg-black py-4 z-10 px-1">
        <button 
          onClick={() => navigate('/settings')}
          className="p-2 w-10 h-10 bg-white dark:bg-gray-900 shadow-sm border border-gray-100 dark:border-gray-800 rounded-full flex items-center justify-center text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
        >
          <ArrowLeft size={20} />
        </button>
        <div>
          <h1 className="text-xl font-black text-gray-900 dark:text-white flex items-center gap-2">
            Settings
          </h1>
          <p className="text-sm font-[600] text-gray-500 flex items-center gap-1">
            <Calculator size={14} /> System Formulas
          </p>
        </div>
      </div>

      <div className="bg-white dark:bg-gray-900 rounded-[1.25rem] shadow-[0_2px_10px_-4px_rgba(0,0,0,0.05)] border border-gray-100 dark:border-gray-800 p-5 mb-6">
        <div className="flex items-center gap-4 mb-6">
          <div className="w-[52px] h-[52px] rounded-[18px] bg-slate-50 dark:bg-slate-800/80 flex items-center justify-center text-slate-600 dark:text-slate-400 shrink-0 border border-slate-100 dark:border-slate-800">
            <Calculator size={24} strokeWidth={2} />
          </div>
          <div>
            <span className="font-bold text-gray-900 dark:text-white text-[15px] block leading-tight">System Formulas</span>
            <span className="text-[13px] text-gray-500 font-medium tracking-tight">View how the system calculates numbers</span>
          </div>
        </div>

        <div className="space-y-4">
          {formulas.map((item, index) => (
            <div key={index} className="border border-gray-100 dark:border-gray-800 rounded-[1.25rem] p-4 bg-white dark:bg-gray-900 transition-shadow hover:shadow-md">
              <h3 className="text-[11px] font-bold text-gray-500 dark:text-gray-400 uppercase tracking-widest mb-3">
                {item.title}
              </h3>
              <div className="bg-gray-50 dark:bg-gray-800/80 rounded-xl p-3 text-[14px] text-gray-800 dark:text-gray-300 font-mono leading-relaxed break-words border border-gray-100 dark:border-gray-800/50">
                {item.description}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
