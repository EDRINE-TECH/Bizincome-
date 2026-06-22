import React, { useState, useMemo } from 'react';
import { useAppStore } from '../store/useStore';
import { Share2, FileDown } from 'lucide-react';
import { format, isWithinInterval, startOfDay, endOfDay, startOfWeek, endOfWeek, startOfMonth, endOfMonth, startOfYear, endOfYear, subDays } from 'date-fns';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';

import { useNavigate } from 'react-router-dom';
import { formatCurrencyInput, parseCurrencyInput, cn, parseToLocalDate } from '../lib/utils';

type FilterType = 'DAILY' | 'WEEKLY' | 'MONTHLY' | 'YEARLY' | 'CUSTOM';

export function Reports() {
  const { transactions, currentBusiness, products, debts, addTransaction, logAction } = useAppStore();
  const navigate = useNavigate();
  const [filterType, setFilterType] = useState<FilterType>('DAILY');
  
  const [customStart, setCustomStart] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [customEnd, setCustomEnd] = useState(format(new Date(), 'yyyy-MM-dd'));

  const [showDrawModal, setShowDrawModal] = useState(false);
  const [drawAmount, setDrawAmount] = useState('');
  const [drawNote, setDrawNote] = useState('Owner Drawing');

  const activeTransactions = useMemo(() => {
    return transactions.filter(t => t.businessId === currentBusiness?.id);
  }, [transactions, currentBusiness]);

  const activeDebts = useMemo(() => debts.filter(d => d.businessId === currentBusiness?.id && !d.isArchived), [debts, currentBusiness]);
  const activeProducts = useMemo(() => products.filter(p => !p.isArchived && p.businessId === currentBusiness?.id), [products, currentBusiness]);

  const dateRange = useMemo(() => {
    const now = new Date();
    switch (filterType) {
      case 'DAILY':
        return { start: startOfDay(now), end: endOfDay(now) };
      case 'WEEKLY':
        return { start: startOfWeek(now, { weekStartsOn: 1 }), end: endOfWeek(now, { weekStartsOn: 1 }) };
      case 'MONTHLY':
        return { start: startOfMonth(now), end: endOfMonth(now) };
      case 'YEARLY':
        return { start: startOfYear(now), end: endOfYear(now) };
      case 'CUSTOM':
      default: {
        const customStartLocal = customStart ? new Date(`${customStart}T00:00:00`) : now;
        const customEndLocal = customEnd ? new Date(`${customEnd}T00:00:00`) : now;
        return { start: startOfDay(customStartLocal), end: endOfDay(customEndLocal) };
      }
    }
  }, [filterType, customStart, customEnd]);

  const filteredTransactions = useMemo(() => {
    return activeTransactions.filter(t => {
      const tDate = parseToLocalDate(t.date);
      return isWithinInterval(tDate, dateRange);
    });
  }, [activeTransactions, dateRange]);

  const salesTotal = filteredTransactions
    .filter(t => t.type === 'sale')
    .reduce((sum, t) => sum + (t.amount || 0), 0);

  const returnInwardsTotal = filteredTransactions
    .filter(t => t.type === 'return_inwards')
    .reduce((sum, t) => sum + Math.abs(t.amount || 0), 0);

  const returnsInwardsBadTotal = filteredTransactions
    .filter(t => t.type === 'return_inwards' && t.isGoodForResale === false)
    .reduce((sum, t) => sum + Math.abs(t.amount || 0), 0);

  const returnsOutwardsCashTotal = filteredTransactions
    .filter(t => {
      if (t.type !== 'return_outwards') return false;
      const p = products.find(prod => prod.id === t.productId);
      return p?.paymentMethod !== 'credit';
    })
    .reduce((sum, t) => sum + Math.abs(t.amount || 0), 0);

  const totalIncome = salesTotal - returnInwardsTotal + returnsOutwardsCashTotal; // Net Income?
  
  const totalCostOfGoods = activeProducts.reduce((sum, p) => {
    if ((p as any).variants && (p as any).variants.length > 0) {
      return sum + (p as any).variants.reduce((vSum: number, v: any) => {
        const qty = v.quantity || 0;
        const bp = v.buyingPrice || 0;
        const exps = (v.expenses || []).reduce((eSum: number, e: any) => eSum + (e.amount || 0), 0);
        return vSum + (v.accumulatedCost !== undefined ? v.accumulatedCost : ((qty * bp) + exps));
      }, 0);
    } else {
      const qty = p.stock || p.quantity || 0;
      const bp = p.costPrice || p.buyingPrice || 0;
      const exps = ((p as any).expenses || []).reduce((eSum: number, e: any) => eSum + (e.amount || 0), 0);
      return sum + (p.accumulatedCost !== undefined ? p.accumulatedCost : ((qty * bp) + exps));
    }
  }, 0);

  const goodsAvailableForSale = activeProducts.reduce((sum, p) => {
    if ((p as any).variants && (p as any).variants.length > 0) {
      return sum + (p as any).variants.reduce((vSum: number, v: any) => {
        const qty = v.quantity || 0;
        const sp = v.sellingPrice || p.price || 0;
        return vSum + (qty * sp);
      }, 0);
    } else {
      const qty = p.stock || p.quantity || 0;
      const sp = p.price || p.sellingPrice || 0;
      return sum + (qty * sp);
    }
  }, 0);

  const purchaseCosts = totalCostOfGoods;
    
  const generalExpenses = filteredTransactions
    .filter(t => t.type === 'expense' && String(t.category).toLowerCase() !== 'inventory' && !String(t.category).toLowerCase().includes('draw'))
    .reduce((sum, t) => sum + Math.abs(t.amount || 0), 0);

  const totalExpenses = generalExpenses + returnsInwardsBadTotal;
  
  const netProfit = totalIncome - totalExpenses;

  // Business Summary Metrics
  const totalSalesAllTime = activeTransactions
    .filter(t => t.type === 'sale')
    .reduce((sum, t) => sum + Math.abs(t.amount || 0), 0);
  
  const totalPurchaseCostsOverLife = totalCostOfGoods;

  const totalDrawings = activeTransactions
    .filter(t => t.type === 'expense' && String(t.category).toLowerCase().includes('draw'))
    .reduce((sum, t) => sum + Math.abs(t.amount || 0), 0);
    
  const totalDrawingsPeriod = filteredTransactions
    .filter(t => t.type === 'expense' && String(t.category).toLowerCase().includes('draw'))
    .reduce((sum, t) => sum + Math.abs(t.amount || 0), 0);

  const totalDebitsCustomers = activeDebts
    .filter(d => d.type === 'customer' && d.status !== 'paid')
    .reduce((sum, d) => sum + d.amount, 0);

  const totalDebitsSuppliers = activeDebts
    .filter(d => d.type === 'supplier' && d.status !== 'paid')
    .reduce((sum, d) => sum + d.amount, 0);

  const handleExportPDF = () => {
    logAction('EXPORT_REPORT', 'report', 'pdf', `Exported ${filterType} report to PDF`);
    const reportElement = document.getElementById('report-content');
    if (reportElement) {
      // Temporarily give it full height so html_2_canvas can capture it if there are issues
      // But just wrapping it in a div without overflow handles it usually.
      setTimeout(() => {
        html2canvas(reportElement, { 
          scale: 2, 
          useCORS: true,
          ignoreElements: (el) => el.classList.contains('pdf-exclude')
        }).then(canvas => {
          const imgData = canvas.toDataURL('image/png');
          const pdf = new jsPDF('p', 'mm', 'a4');
          const pdfWidth = pdf.internal.pageSize.getWidth();
          const pdfHeight = (canvas.height * pdfWidth) / canvas.width;
          
          let heightLeft = pdfHeight;
          let position = 0;
          
          if (pdfHeight > pdf.internal.pageSize.getHeight()) {
              while (heightLeft >= 0) {
                  pdf.addImage(imgData, 'PNG', 0, position, pdfWidth, pdfHeight);
                  heightLeft -= pdf.internal.pageSize.getHeight();
                  position -= pdf.internal.pageSize.getHeight();
                  if (heightLeft >= 0) {
                      pdf.addPage();
                  }
              }
          } else {
              pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight);
          }
          pdf.save('Report.pdf');
        }).catch(err => {
          console.error("PDF generation failed:", err);
          alert("Failed to generate PDF. Make sure you are online if your logo is loaded from the cloud.");
        });
      }, 300);
    }
  };

  const handleShareWhatsApp = () => {
    const text = `
*FINANCIAL SUMMARY* (${format(dateRange.start, 'MMM dd, yyyy')} - ${format(dateRange.end, 'MMM dd, yyyy')})

*Income:* UGX ${totalIncome.toLocaleString()}
*Expenses:* UGX ${totalExpenses.toLocaleString()}
*Profit:* UGX ${netProfit.toLocaleString()}
    `.trim();
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank');
  };

  const handleDrawSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (netProfit <= 0) {
      alert("You cannot draw money. The business is currently not making a profit.");
      return;
    }

    const amountNum = parseCurrencyInput(drawAmount);
    if (!amountNum || amountNum <= 0) return;

    if (amountNum > netProfit) {
      alert("You cannot withdraw more than the available profit (UGX " + netProfit.toLocaleString() + ").");
      return;
    }

    addTransaction({
      type: 'expense',
      amount: amountNum,
      category: 'Owner Drawing',
      date: new Date().toISOString(),
      description: drawNote,
      sales: 0,
      expenses: amountNum,
      paymentType: 'cash',
      direction: 'OUT'
    });

    setShowDrawModal(false);
    setDrawAmount('');
    setDrawNote('Owner Drawing');
  };

  return (
    <div className="h-full flex flex-col pb-24 max-w-lg mx-auto w-full">
      {/* Tabs */}
      <div className="flex overflow-x-auto p-1 mb-6 bg-white shrink-0 scrollbar-hide border-b border-gray-100">
        {(['DAILY', 'WEEKLY', 'MONTHLY', 'YEARLY', 'CUSTOM'] as FilterType[]).map((tab) => (
          <button
            key={tab}
            onClick={() => setFilterType(tab)}
            className={`flex-1 min-w-[80px] py-2.5 text-xs font-bold rounded-xl transition-all tracking-wider ${
              filterType === tab
                ? 'bg-[#111827] text-white shadow-sm'
                : 'bg-transparent text-gray-500 hover:text-gray-900 focus:bg-gray-50'
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {filterType === 'CUSTOM' && (
        <div className="flex gap-2 mb-6 shrink-0 shrink-0">
          <input
            type="date"
            value={customStart}
            onChange={(e) => setCustomStart(e.target.value)}
            className="flex-1 px-3 py-2 bg-white border border-gray-200 rounded-xl text-sm outline-none"
          />
          <input
            type="date"
            value={customEnd}
            onChange={(e) => setCustomEnd(e.target.value)}
            className="flex-1 px-3 py-2 bg-white border border-gray-200 rounded-xl text-sm outline-none"
          />
        </div>
      )}

      {/* Main Content scrollable area */}
      <div className="overflow-y-auto w-full scrollbar-none flex-1">
        <div id="report-content" className="space-y-4 pb-8 w-full p-2">
        
        {/* Card 1: Main Financial Summary */}
        <div className="bg-white rounded-[1.5rem] p-6 shadow-sm border border-gray-100 w-full">
          <h3 className="text-[13px] font-bold text-gray-400 uppercase tracking-widest mb-6">Financial Summary</h3>
          
          <div className="space-y-4">
            <div className="flex items-center gap-2 mb-2">
              <div className="w-2.5 h-2.5 rounded-full bg-green-500" />
              <span className="text-xs font-bold text-green-500 uppercase tracking-widest">Income Section</span>
            </div>
            
            <div className="pl-4 space-y-3 pb-3 border-b border-gray-100">
              <div className="flex justify-between items-center text-[15px]">
                <span className="text-gray-600">Sales Total</span>
                <span className="font-semibold text-gray-900">{salesTotal.toLocaleString()}</span>
              </div>
              {returnsOutwardsCashTotal > 0 && (
                <div className="flex justify-between items-center text-[15px]">
                  <span className="text-gray-600">Total Income from Supplier (Cash Returns)</span>
                  <span className="font-semibold text-gray-900">{returnsOutwardsCashTotal.toLocaleString()}</span>
                </div>
              )}
              <div className="flex justify-between items-center text-[15px]">
                <span className="font-bold text-gray-900">Total Income</span>
                <span className="font-bold text-green-600">UGX {totalIncome.toLocaleString()}</span>
              </div>
            </div>

            <div className="flex items-center gap-2 mt-6 mb-2">
              <div className="w-2.5 h-2.5 rounded-full bg-red-500" />
              <span className="text-xs font-bold text-red-500 uppercase tracking-widest">Expense Section</span>
            </div>

            <div className="pl-4 space-y-3 pb-3 border-b border-gray-100">
              <div className="flex justify-between items-center text-[15px]">
                <span className="text-gray-600">General Expenses</span>
                <span className="font-semibold text-gray-900">{generalExpenses.toLocaleString()}</span>
              </div>
              <div className="flex justify-between items-center text-[15px]">
                <span className="text-gray-600">Returns inwards(Bad NOT for sale)</span>
                <span className="font-semibold text-gray-900">{returnsInwardsBadTotal.toLocaleString()}</span>
              </div>
              <div className="flex justify-between items-center text-[15px]">
                <span className="font-bold text-gray-900">Total Expenses</span>
                <span className="font-bold text-red-600">UGX {totalExpenses.toLocaleString()}</span>
              </div>
            </div>

            <div className="flex items-center gap-2 mt-6 mb-2">
              <span className="text-[14px]">💰</span>
              <span className="text-xs font-bold text-blue-500 uppercase tracking-widest">Summary Section</span>
            </div>

            <div className="pl-4 space-y-4">
              <div className="flex justify-between items-center text-[15px]">
                <span className="text-gray-600">Total Transactions Count</span>
                <span className="font-semibold text-gray-900">{filteredTransactions.length}</span>
              </div>
              
              <div className="bg-gray-50 rounded-2xl p-4 flex justify-between items-center">
                <span className="font-bold text-gray-900">Profit</span>
                <span className={"font-bold text-lg " + (netProfit >= 0 ? "text-green-600" : "text-red-600")}>
                  UGX {netProfit.toLocaleString()}
                </span>
              </div>
            </div>
          </div>

          <div className="mt-8">
            <div className="flex items-center gap-2 mb-4">
              <span className="text-[14px]">📊</span>
              <span className="text-xs font-bold text-purple-500 uppercase tracking-widest">Business Summary</span>
            </div>

            <div className="pl-4 space-y-3 pb-4">
              <div className="flex justify-between items-center text-[14px]">
                <span className="text-gray-600">Total Costs of Goods</span>
                <span className="font-semibold text-gray-900">UGX {totalCostOfGoods.toLocaleString()}</span>
              </div>
              <div className="flex justify-between items-center text-[14px]">
                <span className="text-gray-600">Goods available for sale</span>
                <span className="font-semibold text-gray-900">UGX {goodsAvailableForSale.toLocaleString()}</span>
              </div>
              <div className="flex justify-between items-center text-[14px]">
                <span className="text-gray-600">Total purchase costs</span>
                <span className="font-semibold text-gray-900">UGX {totalPurchaseCostsOverLife.toLocaleString()}</span>
              </div>
              <div className="flex justify-between items-center text-[14px]">
                <span className="text-gray-600">Total Debits (from customers)</span>
                <span className="font-semibold text-gray-900">UGX {totalDebitsCustomers.toLocaleString()}</span>
              </div>
              <div className="flex justify-between items-center text-[14px]">
                <span className="text-gray-600">Total Debits(suppliers)</span>
                <span className="font-semibold text-gray-900">UGX {totalDebitsSuppliers.toLocaleString()}</span>
              </div>
              <div className="flex justify-between items-center text-[14px]">
                <span className="text-gray-600">Total drawings</span>
                <span className="font-semibold text-gray-900">UGX {totalDrawingsPeriod.toLocaleString()}</span>
              </div>
              <div className="flex justify-between items-center text-[14px]">
                <span className="text-gray-600">Current profit</span>
                <span className="font-semibold text-gray-900">UGX {(totalIncome - totalExpenses).toLocaleString()}</span>
              </div>
              <div className="flex justify-between items-center bg-purple-50 p-3 rounded-xl mt-4">
                <span className="text-purple-900 font-bold text-[16px]">NET PROFIT</span>
                <span className={"font-bold text-xl " + (((totalIncome - totalExpenses) - (totalDrawingsPeriod + totalCostOfGoods)) >= 0 ? "text-green-600" : "text-red-600")}>
                  UGX {((totalIncome - totalExpenses) - (totalDrawingsPeriod + totalCostOfGoods)).toLocaleString()}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Buttons */}
        <button 
          onClick={() => {
            if (netProfit > 0) {
              setShowDrawModal(true);
            } else {
              alert("You can only draw money if the business is making a profit.");
            }
          }}
          disabled={netProfit <= 0}
          className={cn(
            "w-full font-semibold py-3.5 rounded-2xl flex justify-center items-center gap-2 mb-4 transition-all pdf-exclude",
            netProfit > 0 
              ? "bg-[#fcf5ff] hover:bg-[#f6ebfc] text-[#9333ea] border border-[#fae8ff]" 
              : "bg-gray-100 text-gray-400 border border-gray-200 cursor-not-allowed"
          )}
        >
          <span className="text-xl">$</span> Draw Money from Business
        </button>

        <div className="flex gap-3 pdf-exclude">
          <button 
            onClick={handleShareWhatsApp}
            className="flex-1 bg-[#f0fdf4] hover:bg-[#dcfce7] text-[#16a34a] border border-[#dcfce7] font-semibold py-3.5 rounded-2xl flex justify-center items-center gap-2 transition-colors text-sm"
          >
            <Share2 size={16} /> Share WhatsApp
          </button>
          <button 
            onClick={handleExportPDF}
            className="flex-1 bg-[#eff6ff] hover:bg-[#dbeafe] text-[#2563eb] border border-[#dbeafe] font-semibold py-3.5 rounded-2xl flex justify-center items-center gap-2 transition-colors text-sm"
          >
            <FileDown size={16} /> Export PDF
          </button>
        </div>

        {/* Receipt-style block */}
        <div className="bg-white rounded-[1.5rem] p-6 shadow-sm border border-gray-100 flex flex-col items-center mt-4 w-full">
          <h2 className="text-xl font-bold text-gray-900 mt-2">{currentBusiness?.name || 'My Business'}</h2>
          <p className="text-sm text-gray-500 mb-6">{currentBusiness?.location || 'Location Not Set'}</p>

          <h3 className="text-[13px] font-bold text-gray-900 uppercase tracking-widest mb-1">Financial Summary</h3>
          <p className="text-xs text-gray-400 mb-6">
            Period: {format(dateRange.start, 'MMM dd, yyyy')} - {format(dateRange.end, 'MMM dd, yyyy')}
          </p>

          <div className="w-full border-t border-gray-100 pt-6 space-y-6">
            <div className="flex justify-between items-center text-[15px]">
              <span className="text-gray-600 font-medium">Total Income</span>
              <span className="font-bold text-gray-900">UGX {totalIncome.toLocaleString()}</span>
            </div>
            <div className="flex justify-between items-center text-[15px]">
              <span className="text-gray-600 font-medium">Total Expenses</span>
              <span className="font-bold text-red-600">- UGX {totalExpenses.toLocaleString()}</span>
            </div>
            
            <div className="bg-gray-50 rounded-2xl p-4 flex flex-col gap-2 py-5">
              <div className="flex justify-between items-center">
                <span className="font-bold text-gray-900 text-lg">Profit</span>
                <span className={"font-bold text-3xl " + (netProfit >= 0 ? "text-green-600" : "text-red-600")}>
                  UGX {netProfit.toLocaleString()}
                </span>
              </div>
              
              <div className="flex justify-between items-center pt-2 border-t border-gray-200 mt-2">
                <span className="text-gray-600 font-medium">Total Drawings</span>
                <span className="font-semibold text-gray-900">UGX {totalDrawingsPeriod.toLocaleString()}</span>
              </div>
              
              <div className="flex justify-between items-center pt-2">
                <span className="text-gray-600 font-medium">Costs of Goods</span>
                <span className="font-semibold text-gray-900">UGX {totalCostOfGoods.toLocaleString()}</span>
              </div>
              
              <div className="flex justify-between items-center pt-2 border-t border-gray-200 mt-2">
                <span className="font-bold text-gray-900 text-lg">NET PROFIT</span>
                <span className={"font-bold text-2xl " + ((netProfit - (totalDrawingsPeriod + totalCostOfGoods)) >= 0 ? "text-green-600" : "text-red-600")}>
                  UGX {(netProfit - (totalDrawingsPeriod + totalCostOfGoods)).toLocaleString()}
                </span>
              </div>
            </div>
          </div>
        </div>

        {filteredTransactions.length === 0 && (
          <div className="bg-white rounded-[1.5rem] p-6 shadow-sm border border-gray-100 text-center py-8">
            <p className="text-sm text-gray-500">No transactions found for this period.</p>
          </div>
        )}

        </div>
      </div>

      {/* Draw Money Modal */}
      {showDrawModal && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl w-full max-w-sm overflow-hidden shadow-2xl animate-in fade-in zoom-in-95 duration-200">
            <div className="p-6">
              <h2 className="text-xl font-bold text-gray-900 mb-6">Draw Money</h2>
              
              <div className="bg-green-50 border border-green-100 rounded-2xl p-4 mb-6">
                <p className="text-green-800 font-medium text-sm mb-1">Business is making profits!</p>
                <p className="text-green-600 text-sm">
                  You can safely withdraw up to UGX {Math.max(0, netProfit).toLocaleString()}
                </p>
              </div>

              <form onSubmit={handleDrawSubmit} className="space-y-4">
                <div className="flex gap-2">
                  <button 
                    type="button"
                    onClick={() => setDrawAmount(formatCurrencyInput(Math.round(netProfit * 0.25)))}
                    className={cn(
                      "flex-1 py-2 text-xs font-semibold rounded-lg border transition-colors",
                      parseCurrencyInput(drawAmount) === Math.round(netProfit * 0.25) 
                        ? "bg-purple-100 border-purple-300 text-purple-700" 
                        : "bg-white border-gray-200 text-gray-600 hover:bg-gray-50"
                    )}
                  >
                    Quarter
                  </button>
                  <button 
                    type="button"
                    onClick={() => setDrawAmount(formatCurrencyInput(Math.round(netProfit * 0.5)))}
                    className={cn(
                      "flex-1 py-2 text-xs font-semibold rounded-lg border transition-colors",
                      parseCurrencyInput(drawAmount) === Math.round(netProfit * 0.5) 
                        ? "bg-purple-100 border-purple-300 text-purple-700" 
                        : "bg-white border-gray-200 text-gray-600 hover:bg-gray-50"
                    )}
                  >
                    Half
                  </button>
                  <button 
                    type="button"
                    onClick={() => setDrawAmount(formatCurrencyInput(netProfit))}
                    className={cn(
                      "flex-1 py-2 text-xs font-semibold rounded-lg border transition-colors",
                      parseCurrencyInput(drawAmount) === netProfit 
                        ? "bg-purple-100 border-purple-300 text-purple-700" 
                        : "bg-white border-gray-200 text-gray-600 hover:bg-gray-50"
                    )}
                  >
                    Full
                  </button>
                </div>

                <div className="space-y-2">
                  <label className="text-[11px] font-bold text-gray-500 uppercase tracking-widest">AMOUNT TO DRAW</label>
                  <input
                    type="text"
                    required
                    value={drawAmount}
                    onChange={(e) => setDrawAmount(formatCurrencyInput(e.target.value))}
                    className="w-full px-4 py-3.5 bg-white border border-gray-200 rounded-xl focus:ring-2 focus:ring-[#2563eb] outline-none transition-shadow text-gray-900"
                    placeholder="0"
                  />
                </div>
                
                <div className="space-y-2">
                  <label className="text-[11px] font-bold text-gray-500 uppercase tracking-widest">NOTE (OPTIONAL)</label>
                  <input
                    type="text"
                    value={drawNote}
                    onChange={(e) => setDrawNote(e.target.value)}
                    className="w-full px-4 py-3.5 bg-white border border-gray-200 rounded-xl focus:ring-2 focus:ring-[#2563eb] outline-none transition-shadow text-gray-900"
                    placeholder="Owner Drawing"
                  />
                </div>

                <div className="flex gap-3 pt-6">
                  <button
                    type="button"
                    onClick={() => setShowDrawModal(false)}
                    className="flex-1 py-3.5 px-4 bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold rounded-xl transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="flex-1 py-3.5 px-4 bg-[#2563eb] hover:bg-[#1d4ed8] text-white font-bold rounded-xl transition-colors disabled:opacity-50 shadow-md shadow-blue-500/20"
                    disabled={!drawAmount}
                  >
                    Confirm Draw
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

