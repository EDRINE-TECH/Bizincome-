import React, { useState, useEffect } from 'react';
import { useAppStore } from '../store/useStore';
import { History as HistoryIcon, ArrowUpRight, ArrowDownRight, Search, FileText, Info, X, Send, Trash2, Edit2, Printer } from 'lucide-react';
import { cn, parseToLocalDate } from '../lib/utils';
import { useSearchParams, useNavigate } from 'react-router-dom';

export function TransactionHistory() {
  const { transactions, currentBusiness, deleteTransaction, products, updateProduct } = useAppStore();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<'sale' | 'expense'>('sale');
  const [searchQuery, setSearchQuery] = useState('');
  const [filterDate, setFilterDate] = useState('');
  const [limit, setLimit] = useState(20);

  // Modals state
  const [selectedTx, setSelectedTx] = useState<any>(null);
  const [isReceiptModalOpen, setIsReceiptModalOpen] = useState(false);
  const [isExpenseModalOpen, setIsExpenseModalOpen] = useState(false);

  // Receipt form states
  const [whatsappNumber, setWhatsappNumber] = useState('+245');
  const [email, setEmail] = useState('');

  useEffect(() => {
    const tab = searchParams.get('tab');
    if (tab === 'sale') setActiveTab('sale');
    else if (tab === 'expense') setActiveTab('expense');
  }, [searchParams]);

  useEffect(() => {
    setLimit(20);
  }, [activeTab, searchQuery, filterDate]);

  const filteredTransactions = [...transactions]
    .filter(t => t.businessId === currentBusiness?.id)
    .filter(t => t.type === activeTab || 
                 (activeTab === 'expense' && (t.expenses || 0) > 0 && t.type !== 'sale'))
    .filter(t => (t.description || t.category || '').toLowerCase().includes(searchQuery.toLowerCase()))
    .filter(t => {
      if (!filterDate) return true;
      const tDate = parseToLocalDate(t.date);
      const fDate = parseToLocalDate(filterDate);
      return tDate.getFullYear() === fDate.getFullYear() &&
             tDate.getMonth() === fDate.getMonth() &&
             tDate.getDate() === fDate.getDate();
    })
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  const displayedTransactions = filteredTransactions.slice(0, limit);

  const totalAmount = filteredTransactions.reduce((acc, t) => {
    return acc + (t.amount || (t.type === 'sale' ? t.sales : t.expenses) || 0);
  }, 0);

  const handleOpenReceipt = (tx: any) => {
    setSelectedTx(tx);
    // Reset to country code or transaction's customer phone if exists
    setWhatsappNumber(tx.customerPhone || '+245');
    setEmail(tx.customerEmail || '');
    setIsReceiptModalOpen(true);
  };

  const handleOpenExpense = (tx: any) => {
    setSelectedTx(tx);
    setIsExpenseModalOpen(true);
  };

  const handleDeleteSale = (t: any) => {
    if (t.items && t.items.length > 0) {
      t.items.forEach((item: any) => {
        const product = products.find(p => p.id === item.productId);
        if (product) {
          if (item.variantId && product.variants) {
            const updatedVariants = product.variants.map((v: any) => 
              v.id === item.variantId ? { ...v, quantity: v.quantity + (item.quantity || 1) } : v
            );
            updateProduct(product.id, { variants: updatedVariants });
          } else {
            updateProduct(product.id, {
              stock: (product.stock || 0) + (item.quantity || 1),
              quantity: (product.quantity || 0) + (item.quantity || 1)
            });
          }
        }
      });
    } else if (t.productId) {
      const product = products.find(p => p.id === t.productId);
      if (product) {
        updateProduct(product.id, {
          stock: (product.stock || 0) + (t.quantity || 1),
          quantity: (product.quantity || 0) + (t.quantity || 1)
        });
      }
    }
    deleteTransaction(t.id);
  };

  const handleDeleteExpense = (t: any) => {
    deleteTransaction(t.id);
  };

  const handleEditExpense = (t: any) => {
    navigate(`/expenses?edit=${t.id}`);
  };

  const getReceiptText = (tx: any) => {
    let txt = `🧾 *RECEIPT* - ${currentBusiness?.name || 'Business'}\n`;
    txt += `Date: ${new Date(tx.date).toLocaleString()}\n`;
    txt += `Description: ${tx.description || 'Sale'}\n`;
    if (tx.items && tx.items.length > 0) {
      txt += `\n*ITEMS:*\n`;
      tx.items.forEach((item: any) => {
        txt += `- ${item.name} x${item.quantity} - UGX ${(item.price * item.quantity).toLocaleString()}\n`;
      });
    }
    txt += `\n*TOTAL:* UGX ${(tx.amount || tx.sales || 0).toLocaleString()}\n`;
    txt += `Payment Type: ${tx.paymentType || 'Cash'}\n`;
    txt += `\nThank you for your business!`;
    return txt;
  };

  const sendWhatsApp = (tx: any) => {
    const text = encodeURIComponent(getReceiptText(tx));
    const num = whatsappNumber.replace(/[^0-9+]/g, '');
    window.open(`https://wa.me/${num}?text=${text}`, '_blank');
  };

  const sendEmail = (tx: any) => {
    const text = encodeURIComponent(getReceiptText(tx));
    const subject = encodeURIComponent(`Receipt from ${currentBusiness?.name || 'Business'}`);
    window.open(`mailto:${email}?subject=${subject}&body=${text}`, '_blank');
  };

  const handlePrintReceipt = () => {
    const receiptEl = document.getElementById('history-receipt-content');
    if (!receiptEl) return;
    
    // Add a class to body to hide everything else
    document.body.classList.add('print-mode');
    
    // Create a temporary div for printing
    const printContainer = document.createElement('div');
    printContainer.id = 'print-container';
    printContainer.innerHTML = receiptEl.innerHTML;
    
    // Copy the styles
    const computedStyle = window.getComputedStyle(receiptEl);
    printContainer.style.color = computedStyle.color;
    printContainer.style.fontSize = computedStyle.fontSize;
    printContainer.style.fontFamily = computedStyle.fontFamily;
    printContainer.style.fontWeight = computedStyle.fontWeight;
    printContainer.style.fontStyle = computedStyle.fontStyle;
    printContainer.style.backgroundColor = '#ffffff';

    document.body.appendChild(printContainer);
    
    setTimeout(() => {
      window.print();
      
      // Cleanup
      document.body.removeChild(printContainer);
      document.body.classList.remove('print-mode');
    }, 100);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Transaction History</h2>
          <p className="text-sm text-gray-500">View and track all past activities</p>
        </div>
      </div>

      <div className="flex gap-2 bg-gray-100 p-1.5 rounded-2xl w-full max-w-lg mb-6 overflow-x-auto hide-scrollbar">
        {['sale', 'expense'].map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab as any)}
            className={cn(
              "px-4 py-2 font-bold text-sm rounded-xl capitalize whitespace-nowrap transition-all",
              activeTab === tab ? "bg-white text-blue-600 shadow-sm" : "text-gray-500 hover:text-gray-900"
            )}
          >
            {`${tab}s`}
          </button>
        ))}
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="p-4 border-b border-gray-50 flex flex-wrap gap-4 items-center justify-between">
          <div className="flex flex-wrap gap-4 flex-1">
            <div className="relative max-w-sm flex-1 min-w-[200px]">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
              <input 
                type="text" 
                placeholder="Filter by description..."
                className="w-full pl-10 pr-4 py-2 bg-gray-50 border-none rounded-xl focus:ring-2 focus:ring-blue-500 transition-all outline-none text-sm"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
              />
            </div>
            <div className="max-w-[200px]">
              <input 
                type="date" 
                className="w-full px-4 py-2 bg-gray-50 border-none rounded-xl focus:ring-2 focus:ring-blue-500 transition-all outline-none text-sm text-gray-700"
                value={filterDate}
                onChange={e => setFilterDate(e.target.value)}
                style={{ color: filterDate ? '#374151' : '#9ca3af' }}
              />
            </div>
          </div>
          
          <div className="bg-gray-50 px-4 py-2 rounded-xl border border-gray-100 whitespace-nowrap">
            <p className="text-xs font-bold text-gray-500 uppercase tracking-widest mb-0.5">
              Total {activeTab}s
            </p>
            <p className={cn(
              "text-lg font-black",
              activeTab === 'sale' ? "text-green-600" : "text-red-600"
            )}>
              UGX {totalAmount.toLocaleString()}
            </p>
          </div>
        </div>
        
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-gray-50/50 border-b border-gray-100">
                <th className="px-6 py-4 text-xs font-bold text-gray-400 uppercase tracking-widest">Date & Time</th>
                <th className="px-6 py-4 text-xs font-bold text-gray-400 uppercase tracking-widest">Description</th>
                <th className="px-6 py-4 text-xs font-bold text-gray-400 uppercase tracking-widest">Type</th>
                <th className="px-6 py-4 text-xs font-bold text-gray-400 uppercase tracking-widest text-right">Amount</th>
                <th className="px-6 py-4 text-xs font-bold text-gray-400 uppercase tracking-widest text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {displayedTransactions.map((t) => (
                <tr key={t.id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <p className="text-sm font-bold text-gray-900">{parseToLocalDate(t.date).toLocaleDateString()}</p>
                    <p className="text-xs text-gray-400">{parseToLocalDate(t.date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</p>
                  </td>
                  <td className="px-6 py-4">
                    <p className="text-sm text-gray-700 font-medium">{t.description || (t.type === 'expense' || t.expenses ? `Expense: ${t.category || t.note || 'General'}` : 'Transaction')}</p>
                  </td>
                  <td className="px-6 py-4">
                    <span className={cn(
                      "px-2 py-1 rounded-lg text-[10px] font-black uppercase tracking-widest",
                      t.type === 'sale' ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"
                    )}>
                      {t.type || (t.expenses ? 'expense' : 'unknown')}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-right">
                    <p className={cn(
                      "text-sm font-black",
                      t.type === 'sale' ? "text-green-600" : "text-red-600"
                    )}>
                      {t.type === 'sale' ? '+' : '-'} UGX {(t.amount || (t.type === 'sale' ? t.sales : t.expenses) || 0).toLocaleString()}
                    </p>
                  </td>
                  <td className="px-6 py-4 text-right">
                    <div className="flex items-center justify-end gap-2">
                      {t.type === 'sale' ? (
                        <>
                          <button 
                            onClick={() => handleOpenReceipt(t)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-blue-50 text-blue-600 rounded-lg text-xs font-bold hover:bg-blue-100 transition-colors"
                          >
                            <FileText size={14} /> Receipt
                          </button>
                          <button
                            onClick={() => handleDeleteSale(t)}
                            className="inline-flex items-center justify-center w-8 h-8 bg-red-50 text-red-600 rounded-lg hover:bg-red-100 transition-colors"
                            title="Delete Sale"
                          >
                            <Trash2 size={14} />
                          </button>
                        </>
                      ) : (
                        <>
                          <button 
                            onClick={() => handleOpenExpense(t)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-gray-100 text-gray-600 rounded-lg text-xs font-bold hover:bg-gray-200 transition-colors"
                          >
                            <Info size={14} /> Details
                          </button>
                          <button
                            onClick={() => handleEditExpense(t)}
                            className="inline-flex items-center justify-center w-8 h-8 bg-emerald-50 text-emerald-600 rounded-lg hover:bg-emerald-100 transition-colors"
                            title="Edit Expense"
                          >
                            <Edit2 size={14} />
                          </button>
                          <button
                            onClick={() => handleDeleteExpense(t)}
                            className="inline-flex items-center justify-center w-8 h-8 bg-red-50 text-red-600 rounded-lg hover:bg-red-100 transition-colors"
                            title="Delete Expense"
                          >
                            <Trash2 size={14} />
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
              {filteredTransactions.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-6 py-12 text-center text-gray-400">
                    <HistoryIcon size={48} className="mx-auto mb-4 opacity-10" />
                    <p className="mb-4">No transaction history found.</p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        {limit < filteredTransactions.length && (
          <div className="p-4 border-t border-gray-50 flex justify-center">
            <button
              onClick={() => setLimit(l => l + 20)}
              className="px-6 py-2.5 bg-gray-50 hover:bg-gray-100 text-gray-700 text-sm font-bold rounded-xl transition-colors"
            >
              Load More
            </button>
          </div>
        )}
      </div>

      {/* Receipt Modal */}
      {isReceiptModalOpen && selectedTx && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl w-full max-w-md max-h-[90dvh] flex flex-col shadow-xl">
            <div className="p-4 border-b border-gray-100 flex items-center justify-between shrink-0">
              <h3 className="font-bold text-gray-900 flex items-center gap-2">
                <FileText size={18} className="text-blue-500" />
                Receipt Details
              </h3>
              <div className="flex items-center gap-2">
                <button 
                  onClick={handlePrintReceipt}
                  className="p-1 text-gray-400 hover:text-gray-900 rounded-lg bg-gray-50 hover:bg-gray-100"
                  title="Print Receipt"
                >
                  <Printer size={20} />
                </button>
                <button 
                  onClick={() => setIsReceiptModalOpen(false)} 
                  className="p-1 text-gray-400 hover:text-gray-600 rounded-lg bg-gray-50 hover:bg-gray-100"
                >
                  <X size={20} />
                </button>
              </div>
            </div>
            
            <div className="overflow-y-auto w-full">
              <div id="history-receipt-content" className="p-5 font-mono text-sm text-gray-700 whitespace-pre-wrap bg-gray-50/50">
                {currentBusiness?.logo && (
                  <div className="flex justify-center mb-4 overflow-visible">
                    <img 
                      src={currentBusiness.logo} 
                      alt="Business Logo" 
                      className="object-contain rounded-md"
                      style={{
                        width: `${currentBusiness.receiptLogoWidth || 64}px`,
                        height: `${currentBusiness.receiptLogoHeight || 64}px`,
                        transform: `scale(${currentBusiness.receiptLogoScale || 1.0})`
                      }}
                    />
                  </div>
                )}
                {getReceiptText(selectedTx)}
              </div>
              <div className="p-5 border-t border-gray-100 space-y-4 shrink-0">
                <div className="space-y-3">
                  <label className="text-xs font-bold text-gray-500 uppercase">Send via WhatsApp</label>
                  <div className="flex gap-2">
                    <input 
                      type="text" 
                      value={whatsappNumber}
                      onChange={(e) => setWhatsappNumber(e.target.value)}
                      className="flex-1 bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-green-500 outline-none"
                      placeholder="+245..."
                    />
                    <button 
                      onClick={() => sendWhatsApp(selectedTx)}
                      className="bg-green-500 text-white px-4 py-2 rounded-xl text-sm font-bold hover:bg-green-600 transition-colors flex items-center gap-2"
                    >
                      <Send size={16} /> Send
                    </button>
                  </div>
                </div>
                <div className="space-y-3">
                  <label className="text-xs font-bold text-gray-500 uppercase">Send via Email</label>
                  <div className="flex gap-2">
                    <input 
                      type="email" 
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="flex-1 bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                      placeholder="customer@email.com"
                    />
                    <button 
                      onClick={() => sendEmail(selectedTx)}
                      className="bg-blue-500 text-white px-4 py-2 rounded-xl text-sm font-bold hover:bg-blue-600 transition-colors flex items-center gap-2"
                    >
                      <Send size={16} /> Send
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Expense Details Modal */}
      {isExpenseModalOpen && selectedTx && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl w-full max-w-md max-h-[90dvh] flex flex-col shadow-xl">
             <div className="p-4 border-b border-gray-100 flex items-center justify-between shrink-0">
              <h3 className="font-bold text-gray-900 flex items-center gap-2">
                <Info size={18} className="text-red-500" />
                Expense Details
              </h3>
              <button onClick={() => setIsExpenseModalOpen(false)} className="p-1 text-gray-400 hover:text-gray-600 rounded-lg bg-gray-50 hover:bg-gray-100">
                <X size={20} />
              </button>
            </div>
            <div className="p-5 space-y-4 text-sm overflow-y-auto">
              <div className="flex justify-between border-b pb-2">
                <span className="text-gray-500">Date</span>
                <span className="font-bold">{new Date(selectedTx.date).toLocaleString()}</span>
              </div>
              <div className="flex justify-between border-b pb-2">
                <span className="text-gray-500">Description</span>
                <span className="font-bold">{selectedTx.description || selectedTx.category || selectedTx.note || 'General Expense'}</span>
              </div>
              <div className="flex justify-between border-b pb-2">
                <span className="text-gray-500">Amount</span>
                <span className="font-black text-red-600">UGX {(selectedTx.amount || selectedTx.expenses || 0).toLocaleString()}</span>
              </div>
              <div className="flex justify-between border-b pb-2">
                <span className="text-gray-500">Payment Type</span>
                <span className="font-bold capitalize">{selectedTx.paymentType || 'Cash'}</span>
              </div>
              {selectedTx.isRecurring && (
                <div className="flex justify-between border-b pb-2">
                  <span className="text-gray-500">Recurring</span>
                  <span className="font-bold capitalize">{selectedTx.recurringFrequency}</span>
                </div>
              )}
              {selectedTx.note && (
                <div className="pt-2">
                  <span className="text-gray-500 block mb-1">Notes</span>
                  <p className="bg-gray-50 p-3 rounded-lg text-gray-700">{selectedTx.note}</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
