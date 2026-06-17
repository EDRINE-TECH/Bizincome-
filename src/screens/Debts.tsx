import React, { useState } from 'react';
import { useAppStore, Debt } from '../store/useStore';
import { Plus, CreditCard, Search, Calendar, User, Trash2, CheckCircle2, Phone, MessageSquare, Mail, Filter, FileText, Pencil } from 'lucide-react';
import { cn, formatCurrencyInput, parseCurrencyInput, formatUgandanPhone } from '../lib/utils';
import { useNavigate } from 'react-router-dom';
import { InvoiceModal } from '../components/InvoiceModal';

export function Debts() {
  const { debts, addDebt, updateDebt, deleteDebt, currentBusiness } = useAppStore();
  const [searchTerm, setSearchTerm] = useState('');
  const [filterType, setFilterType] = useState<'customer' | 'supplier'>('customer');
  const [visibleCount, setVisibleCount] = useState(20);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingDebt, setEditingDebt] = useState<Debt | null>(null);
  const [newDebt, setNewDebt] = useState<Partial<Debt>>({
    customerName: '',
    amount: 0,
    dueDate: new Date().toISOString().split('T')[0],
    status: 'pending'
  });
  const [newDebtAmountStr, setNewDebtAmountStr] = useState('');
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);
  const navigate = useNavigate();

  const [paymentAmount, setPaymentAmount] = useState('');
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
  const [selectedDebt, setSelectedDebt] = useState<Debt | null>(null);
  const [invoiceDebt, setInvoiceDebt] = useState<Debt | null>(null);

  const businessDebts = debts
    .filter(d => d.businessId === currentBusiness?.id && !d.isArchived)
    .sort((a, b) => (a.customerName || a.name || '').localeCompare(b.customerName || b.name || ''));

  const filteredDebts = businessDebts.filter(d => 
    (d.customerName || d.name || '').toLowerCase().includes(searchTerm.toLowerCase()) &&
    d.type === filterType
  );

  const displayedDebts = filteredDebts.slice(0, visibleCount);

  const handleOpenEdit = (debt: Debt) => {
    setEditingDebt(debt);
    setNewDebt({
      customerName: debt.customerName || debt.name || '',
      phone: debt.phone || '',
      email: debt.email || '',
      dueDate: debt.dueDate ? new Date(debt.dueDate).toISOString().split('T')[0] : new Date().toISOString().split('T')[0],
      status: debt.status
    });
    setNewDebtAmountStr(formatCurrencyInput(debt.amount));
    setIsModalOpen(true);
  };

  const handleAddDebt = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDebt.customerName) return;
    const amountVal = parseCurrencyInput(newDebtAmountStr);
    
    if (editingDebt) {
      updateDebt(editingDebt.id, {
        customerName: newDebt.customerName,
        name: newDebt.customerName,
        amount: amountVal || 0,
        totalCost: amountVal || 0,
        phone: formatUgandanPhone(newDebt.phone),
        email: newDebt.email,
        dueDate: new Date(newDebt.dueDate!).toISOString(),
      });
    } else {
      addDebt({
        customerName: newDebt.customerName,
        name: newDebt.customerName, // Set both for backwards compatibility
        amount: amountVal || 0,
        totalCost: amountVal || 0,
        phone: formatUgandanPhone(newDebt.phone),
        email: newDebt.email,
        dueDate: new Date(newDebt.dueDate!).toISOString(),
        status: 'unpaid',
        date: new Date().toISOString(),
        type: 'customer' // By default, manual add is customer
      } as Omit<Debt, 'id' | 'businessId'>);
    }
    
    setIsModalOpen(false);
    setEditingDebt(null);
    setNewDebt({ customerName: '', amount: 0, dueDate: new Date().toISOString().split('T')[0], status: 'pending' });
    setNewDebtAmountStr('');
  };

  const openPaymentModal = (debt: Debt) => {
    setSelectedDebt(debt);
    setPaymentAmount('');
    setIsPaymentModalOpen(true);
  };

  const handleMakePayment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDebt || !paymentAmount) return;
    
    const amount = parseCurrencyInput(paymentAmount);
    if (amount <= 0 || amount > selectedDebt.amount) {
      alert("Invalid payment amount.");
      return;
    }

    const remaining = selectedDebt.amount - amount;
    updateDebt(selectedDebt.id, {
      amount: remaining,
      status: remaining <= 0 ? 'paid' : 'unpaid'
    });

    setIsPaymentModalOpen(false);
    setSelectedDebt(null);
    setPaymentAmount('');
    alert("Payment recorded successfully!");
  };

  const handleWhatsApp = (phone?: string) => {
    if (!phone) return;
    let formattedPhone = phone.replace(/[^0-9]/g, '');
    if (formattedPhone.startsWith('0')) {
      formattedPhone = '256' + formattedPhone.substring(1);
    } else if (!formattedPhone.startsWith('256')) {
      formattedPhone = '256' + formattedPhone;
    }
    window.open(`https://wa.me/${formattedPhone}`, '_blank');
  };

  const handleCall = (phone?: string) => {
    if (!phone) return;
    window.location.href = `tel:${phone}`;
  };

  const handleEmail = (email?: string) => {
    if (!email) return;
    window.location.href = `mailto:${email}`;
  };

  return (
    <div className="space-y-5 pb-8 animate-in fade-in zoom-in-95 duration-200">
      {/* Segmented Control */}
      <div className="flex bg-gray-100 dark:bg-gray-800/80 p-1.5 rounded-2xl shadow-inner">
        <button 
          onClick={() => navigate('/suppliers')}
          className="flex-1 text-gray-500 dark:text-gray-400 py-2.5 rounded-xl font-semibold text-sm hover:text-gray-700 dark:hover:text-gray-300 transition-colors text-center"
        >
          Suppliers
        </button>
        <button className="flex-1 bg-white dark:bg-gray-900 text-blue-600 dark:text-blue-400 py-2.5 rounded-xl font-bold text-sm shadow-sm transition-all text-center">
          Debts
        </button>
      </div>

      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-gray-900 dark:text-white">Debts & Receivables</h2>
          <p className="text-sm text-gray-500">Track what you owe and what is owed to you</p>
        </div>
        <button 
          onClick={() => setIsModalOpen(true)}
          className="bg-[#1e5eff] hover:bg-blue-700 text-white p-3 rounded-2xl transition-all shadow-lg shadow-blue-600/30 flex items-center gap-2 font-bold"
        >
          <Plus size={20} />
          <span className="hidden sm:inline">Add Debt</span>
        </button>
      </div>

      <div className="flex gap-2">
        <button 
          onClick={() => setFilterType('customer')}
          className={cn(
            "flex-1 py-2.5 rounded-xl font-bold text-sm transition-all flex items-center justify-center gap-1.5",
            filterType === 'customer' ? "bg-teal-600 text-white" : "bg-teal-50 text-teal-700 dark:bg-teal-900/30 dark:text-teal-400 hover:bg-teal-100"
          )}
        >
          Customers
        </button>
        <button 
          onClick={() => setFilterType('supplier')}
          className={cn(
            "flex-1 py-2.5 rounded-xl font-bold text-sm transition-all flex items-center justify-center gap-1.5",
            filterType === 'supplier' ? "bg-purple-600 text-white" : "bg-purple-50 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400 hover:bg-purple-100"
          )}
        >
          Suppliers
        </button>
      </div>

      <div className="relative">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
        <input 
          type="text" 
          placeholder="Search debts..."
          className="w-full pl-12 pr-4 py-4 bg-white dark:bg-gray-900 rounded-2xl font-medium shadow-sm outline-none border border-gray-100 dark:border-gray-800 focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all dark:text-white"
          value={searchTerm}
          onChange={e => setSearchTerm(e.target.value)}
        />
      </div>

      <div className="grid gap-4">
        {displayedDebts.map(d => (
          <div key={d.id} className="bg-white dark:bg-gray-900 rounded-3xl p-5 shadow-sm border border-gray-100 dark:border-gray-800">
            <div className="flex items-start justify-between mb-4">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-indigo-50 to-blue-50 dark:from-indigo-900/20 dark:to-blue-900/20 flex items-center justify-center shrink-0 border border-blue-100/50 dark:border-blue-800/30 text-blue-600 dark:text-blue-400">
                  <User size={24} />
                </div>
                <div>
                  <h3 className="font-bold text-lg text-gray-900 dark:text-white">{(d.customerName || d.name || 'Unknown')}</h3>
                  <div className="flex items-center gap-2 mt-1">
                    <span className={cn(
                      "px-2 py-0.5 rounded-md text-[10px] font-black uppercase tracking-wider",
                      d.type === 'supplier' ? "bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400" : "bg-teal-100 text-teal-700 dark:bg-teal-900/30 dark:text-teal-400"
                    )}>
                      {d.type || 'customer'}
                    </span>
                    {d.status === 'paid' && (
                      <span className="flex items-center gap-1 text-[10px] font-black text-green-600 uppercase tracking-wider">
                        <CheckCircle2 size={12} /> PAID
                      </span>
                    )}
                  </div>
                </div>
              </div>
              <div className="text-right">
                <div className="text-xl font-bold mb-1 text-gray-900 dark:text-white">
                  UGX {d.amount.toLocaleString()}
                </div>
                {d.dueDate && (
                  <div className="text-xs font-medium text-gray-500 dark:text-gray-400 flex items-center gap-1 justify-end">
                    <Calendar size={12} />
                    Due {new Date(d.dueDate).toLocaleDateString()}
                  </div>
                )}
              </div>
            </div>
            
            <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-gray-50 dark:border-gray-800">
              <div className="flex flex-wrap items-center gap-2">
                {d.phone && (
                  <>
                    <button 
                      onClick={() => handleCall(d.phone)}
                      className="w-10 h-10 shrink-0 flex items-center justify-center bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400 rounded-xl hover:bg-gray-200 transition-colors"
                      title="Call"
                    >
                      <Phone size={18} />
                    </button>
                    <button 
                      onClick={() => handleWhatsApp(d.phone)}
                      className="w-10 h-10 shrink-0 flex items-center justify-center bg-green-50 dark:bg-green-900/20 text-green-600 dark:text-green-400 rounded-xl hover:bg-green-100 transition-colors"
                      title="WhatsApp"
                    >
                      <MessageSquare size={18} />
                    </button>
                  </>
                )}
                {d.email && (
                  <button 
                    onClick={() => handleEmail(d.email)}
                    className="w-10 h-10 shrink-0 flex items-center justify-center bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 rounded-xl hover:bg-blue-100 transition-colors"
                    title="Email"
                  >
                    <Mail size={18} />
                  </button>
                )}
                <button 
                  onClick={() => handleOpenEdit(d)}
                  className="w-10 h-10 shrink-0 flex items-center justify-center bg-amber-50 dark:bg-amber-900/20 text-amber-600 dark:text-amber-400 rounded-xl hover:bg-amber-100 transition-colors"
                  title="Edit"
                >
                  <Pencil size={18} />
                </button>
                <button 
                  onClick={() => setDeleteConfirmId(d.id)}
                  className="w-10 h-10 shrink-0 flex items-center justify-center bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 rounded-xl hover:bg-red-100 transition-colors"
                  title="Delete"
                >
                  <Trash2 size={18} />
                </button>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {d.type !== 'supplier' && (
                  <button 
                    onClick={() => {
                      setInvoiceDebt(d);
                    }}
                    className="px-4 py-2 bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 text-sm font-bold rounded-xl hover:bg-blue-100 dark:hover:bg-blue-900/40 transition-colors flex items-center gap-2"
                  >
                    <FileText size={16} />
                    Invoice
                  </button>
                )}
                {d.status !== 'paid' && (
                  <button 
                    onClick={() => openPaymentModal(d)}
                    className="px-4 py-2 bg-gray-900 dark:bg-white text-white dark:text-gray-900 text-sm font-bold rounded-xl hover:bg-black dark:hover:bg-gray-100 transition-colors shadow-lg shadow-gray-900/20 dark:shadow-white/10"
                  >
                    Make Payment
                  </button>
                )}
              </div>
            </div>
          </div>
        ))}

        {visibleCount < filteredDebts.length && (
          <div className="pt-4 pb-8 flex justify-center">
            <button 
              onClick={() => setVisibleCount(prev => prev + 20)}
              className="px-6 py-2.5 bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 font-bold rounded-xl hover:bg-blue-100 dark:hover:bg-blue-900/40 transition-colors"
            >
              Load More ({filteredDebts.length - visibleCount} remaining)
            </button>
          </div>
        )}

        {filteredDebts.length === 0 && (
          <div className="text-center py-12 bg-white dark:bg-gray-900 rounded-3xl border border-gray-100 dark:border-gray-800">
            <CreditCard size={48} className="mx-auto text-gray-300 dark:text-gray-600 mb-4" />
            <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-1">No debts found</h3>
            <p className="text-gray-500 dark:text-gray-400">All debts and receivables are clear.</p>
          </div>
        )}
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 z-[60] flex flex-col justify-end sm:justify-center p-0 sm:p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white dark:bg-gray-900 rounded-t-[2rem] sm:rounded-3xl p-6 w-full max-w-md mx-auto shadow-2xl animate-in slide-in-from-bottom-8 sm:zoom-in-95 duration-300 max-h-[85vh] overflow-y-auto">
            <h3 className="text-xl font-bold mb-6 text-gray-900 dark:text-white">{editingDebt ? 'Edit Debt' : 'Add New Debt'}</h3>
            <form 
              onSubmit={handleAddDebt} 
              className="space-y-4 pb-32"
              onFocusCapture={(e) => {
                if (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT' || e.target.tagName === 'TEXTAREA') {
                  setTimeout(() => {
                    e.target.scrollIntoView({ behavior: 'smooth', block: 'center' });
                  }, 400);
                }
              }}
            >
              <div>
                <label className="text-xs font-bold text-gray-500 uppercase tracking-widest mb-1.5 block">Customer / Supplier Name</label>
                <input 
                  type="text" placeholder="e.g. John Doe" required
                  className="w-full bg-gray-50 dark:bg-gray-800 border-none rounded-xl py-3 px-4 outline-none focus:ring-2 focus:ring-blue-500 dark:text-white"
                  value={newDebt.customerName}
                  onChange={e => setNewDebt({...newDebt, customerName: e.target.value})}
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-gray-500 uppercase tracking-widest mb-1.5 block">Phone Number</label>
                  <input 
                    type="tel" placeholder="+256..."
                    className="w-full bg-gray-50 dark:bg-gray-800 border-none rounded-xl py-3 px-4 outline-none focus:ring-2 focus:ring-blue-500 dark:text-white"
                    value={newDebt.phone || ''}
                    onChange={e => {
                      const val = e.target.value.replace(/\D/g, '');
                      if (val.length <= 10) setNewDebt({...newDebt, phone: val});
                    }}
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-gray-500 uppercase tracking-widest mb-1.5 block">Email</label>
                  <input 
                    type="email" placeholder="example@mail.com"
                    className="w-full bg-gray-50 dark:bg-gray-800 border-none rounded-xl py-3 px-4 outline-none focus:ring-2 focus:ring-blue-500 dark:text-white"
                    value={newDebt.email || ''}
                    onChange={e => setNewDebt({...newDebt, email: e.target.value})}
                  />
                </div>
              </div>
              <div>
                <label className="text-xs font-bold text-gray-500 uppercase tracking-widest mb-1.5 block">Amount (UGX)</label>
                <input 
                  type="text" placeholder="0" required
                  className="w-full bg-gray-50 dark:bg-gray-800 border-none rounded-xl py-3 px-4 outline-none focus:ring-2 focus:ring-blue-500 dark:text-white font-medium"
                  value={newDebtAmountStr}
                  onChange={e => setNewDebtAmountStr(formatCurrencyInput(e.target.value))}
                />
              </div>
              <div>
                <label className="text-xs font-bold text-gray-500 uppercase tracking-widest mb-1.5 block">Due Date</label>
                <input 
                  type="date"
                  className="w-full bg-gray-50 dark:bg-gray-800 border-none rounded-xl py-3 px-4 outline-none focus:ring-2 focus:ring-blue-500 dark:text-white"
                  value={newDebt.dueDate}
                  onChange={e => setNewDebt({...newDebt, dueDate: e.target.value})}
                />
              </div>
              <div className="flex gap-3 pt-4">
                <button type="button" onClick={() => setIsModalOpen(false)} className="flex-1 bg-gray-100 text-gray-700 font-bold py-3 rounded-xl hover:bg-gray-200">Cancel</button>
                <button type="submit" className="flex-1 bg-blue-600 text-white font-bold py-3 rounded-xl hover:bg-blue-700 shadow-lg shadow-blue-600/30">Save Debt</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {isPaymentModalOpen && selectedDebt && (
        <div className="fixed inset-0 z-[60] flex flex-col justify-end sm:justify-center p-0 sm:p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white dark:bg-gray-900 rounded-t-[2rem] sm:rounded-3xl p-6 w-full max-w-md mx-auto shadow-2xl animate-in slide-in-from-bottom-8 sm:zoom-in-95 duration-300">
            <h3 className="text-xl font-bold mb-2 text-gray-900 dark:text-white">Make Payment</h3>
            <p className="text-sm text-gray-500 mb-6">Record payment for {(selectedDebt.customerName || selectedDebt.name)}</p>
            
            <div className="bg-blue-50 dark:bg-blue-900/20 p-4 rounded-2xl mb-6">
              <div className="text-xs font-bold text-blue-600 dark:text-blue-400 uppercase tracking-widest mb-1">TOTAL OWED</div>
              <div className="text-2xl font-black text-blue-600 dark:text-blue-400">UGX {selectedDebt.amount.toLocaleString()}</div>
            </div>

            <form onSubmit={handleMakePayment} className="space-y-4">
              <div>
                <label className="text-xs font-bold text-gray-500 uppercase tracking-widest mb-1.5 block">Payment Amount (UGX)</label>
                <input 
                  type="text" placeholder="Enter amount..." required
                  className="w-full bg-gray-50 dark:bg-gray-800 border-none rounded-xl py-4 px-4 font-bold text-lg outline-none focus:ring-2 focus:ring-blue-500 dark:text-white"
                  value={paymentAmount}
                  onChange={e => {
                    const formatted = formatCurrencyInput(e.target.value);
                    const parsed = parseCurrencyInput(formatted);
                    if (parsed <= selectedDebt.amount) {
                      setPaymentAmount(formatted);
                    } else {
                      setPaymentAmount(formatCurrencyInput(selectedDebt.amount));
                    }
                  }}
                />
              </div>
              
              <div className="flex gap-3 pt-4">
                <button type="button" onClick={() => setIsPaymentModalOpen(false)} className="flex-1 bg-gray-100 text-gray-700 font-bold py-3 rounded-xl hover:bg-gray-200">Cancel</button>
                <button type="submit" className="flex-1 bg-gray-900 text-white font-bold py-3 rounded-xl hover:bg-black shadow-lg shadow-gray-900/30">Confirm Payment</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {invoiceDebt && currentBusiness && (
        <InvoiceModal 
          debt={invoiceDebt} 
          business={currentBusiness} 
          onClose={() => setInvoiceDebt(null)} 
        />
      )}

      {deleteConfirmId && (
        <div className="fixed inset-0 z-[60] flex flex-col justify-end sm:justify-center p-0 sm:p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white dark:bg-gray-900 rounded-t-[2rem] sm:rounded-3xl p-6 w-full max-w-md mx-auto shadow-2xl animate-in slide-in-from-bottom-8 sm:zoom-in-95 duration-300">
            <h3 className="text-xl font-bold mb-2 text-gray-900 dark:text-white">Delete Debt</h3>
            <p className="text-gray-500 mb-6">Are you sure you want to delete this debt? This action cannot be undone.</p>
            <div className="flex gap-3">
              <button 
                onClick={() => setDeleteConfirmId(null)}
                className="flex-1 bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 font-bold py-3 rounded-xl hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors"
              >
                Cancel
              </button>
              <button 
                onClick={() => {
                  deleteDebt(deleteConfirmId);
                  setDeleteConfirmId(null);
                }}
                className="flex-1 bg-red-600 text-white font-bold py-3 rounded-xl hover:bg-red-700 shadow-lg shadow-red-600/30 transition-colors"
              >
                Confirm Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
