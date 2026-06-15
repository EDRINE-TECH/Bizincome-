import React, { useState } from 'react';
import { useAppStore } from '../store/useStore';
import { Supplier } from '../types';
import { Search, Plus, Edit2, Trash2, Phone, MessageSquare, Package, Mail } from 'lucide-react';
import { cn, parseCurrencyInput, formatCurrencyInput, formatUgandanPhone } from '../lib/utils';
import { useNavigate } from 'react-router-dom';

export function Suppliers() {
  const { suppliers, addSupplier, updateSupplier, deleteSupplier, products, currentBusiness, debts, updateDebt } = useAppStore();
  const [searchTerm, setSearchTerm] = useState('');
  const [visibleCount, setVisibleCount] = useState(20);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
  const [selectedSupplier, setSelectedSupplier] = useState<Supplier | null>(null);
  const [paymentAmount, setPaymentAmount] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const navigate = useNavigate();

  const [newSupplier, setNewSupplier] = useState<Partial<Supplier>>({
    name: '',
    phone: '',
    email: '',
    isActive: true,
    suppliedProducts: []
  });

  const activeSuppliers = (suppliers || []).filter(s => s.businessId === currentBusiness?.id && s.isActive !== false).slice().reverse();

  const filteredSuppliers = activeSuppliers.filter(s => 
    s.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
    (s.suppliedProducts && s.suppliedProducts.some(p => p.toLowerCase().includes(searchTerm.toLowerCase())))
  );

  const displayedSuppliers = filteredSuppliers.slice(0, visibleCount);

  const activeProducts = products.filter(p => !p.isArchived && p.businessId === currentBusiness?.id);

  const handleAddSupplier = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSupplier.name) return;

    try {
      const formattedPhone = formatUgandanPhone(newSupplier.phone);
      const supplierData = { ...newSupplier, phone: formattedPhone, isActive: true };

      if (editingId) {
        updateSupplier(editingId, supplierData);
      } else {
        addSupplier(supplierData as Omit<Supplier, 'id' | 'businessId'>);
      }

      alert(editingId ? 'Supplier updated successfully' : 'Supplier saved successfully');
      setIsModalOpen(false);
      setEditingId(null);
      setNewSupplier({ name: '', phone: '', email: '', isActive: true, suppliedProducts: [] });
    } catch (err) {
      console.error(err);
      alert('Failed to save supplier');
    }
  };

  const editSupplier = (s: Supplier) => {
    setNewSupplier(s);
    setEditingId(s.id);
    setIsModalOpen(true);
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

  const handlePayment = (e: React.FormEvent) => {
    e.preventDefault();
    const amount = parseCurrencyInput(paymentAmount);
    if (amount <= 0 || !selectedSupplier) return;

    const supplierDebts = debts.filter(d => !d.isArchived && d.type === 'supplier' && (d.name === selectedSupplier.name || d.name === selectedSupplier.id) && d.status !== 'paid');
    const totalOwed = supplierDebts.reduce((sum, d) => sum + d.amount, 0);

    let remainingPayment = amount;

    for (const debt of supplierDebts) {
      if (remainingPayment <= 0) break;
      if (debt.amount <= remainingPayment) {
        remainingPayment -= debt.amount;
        updateDebt(debt.id, { amount: 0, status: 'paid' });
      } else {
        updateDebt(debt.id, { amount: debt.amount - remainingPayment });
        remainingPayment = 0;
      }
    }

    setIsPaymentModalOpen(false);
    setSelectedSupplier(null);
    setPaymentAmount('');
    alert('Payment applied successfully');
  };

  return (
    <div className="space-y-5 pb-8 animate-in fade-in zoom-in-95 duration-200">
      {/* Segmented Control */}
      <div className="flex bg-gray-100 dark:bg-gray-800/80 p-1.5 rounded-2xl shadow-inner">
        <button 
          onClick={() => navigate('/inventory')}
          className="flex-1 text-gray-500 dark:text-gray-400 py-2.5 rounded-xl font-semibold text-sm hover:text-gray-700 dark:hover:text-gray-300 transition-colors text-center"
        >
          Products
        </button>
        <button className="flex-1 bg-white dark:bg-gray-900 text-blue-600 dark:text-blue-400 py-2.5 rounded-xl font-bold text-sm shadow-sm transition-all text-center">
          Suppliers
        </button>
        <button 
          onClick={() => navigate('/debts')}
          className="flex-1 text-gray-500 dark:text-gray-400 py-2.5 rounded-xl font-semibold text-sm hover:text-gray-700 dark:hover:text-gray-300 transition-colors text-center"
        >
          Debts
        </button>
      </div>

      {/* Search Bar */}
      <div className="flex items-center gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
          <input 
            type="text" 
            placeholder="Search by supplier or product name..."
            className="w-full pl-10 pr-4 py-3 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl outline-none focus:ring-2 focus:ring-blue-500 transition-shadow text-sm text-gray-900 dark:text-white"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
      </div>

      <div className="flex gap-3">
        <button 
          onClick={() => {
            setEditingId(null);
            setNewSupplier({ name: '', phone: '', email: '', isActive: true });
            setIsModalOpen(true);
          }}
          className="flex-1 bg-blue-600 hover:bg-blue-700 text-white py-3 rounded-xl font-bold transition-all shadow-sm flex items-center justify-center gap-2"
        >
          <Plus size={18} />
          Add Supplier
        </button>
      </div>

      {/* Suppliers List */}
      <div className="space-y-4 pt-2">
        {displayedSuppliers.map(supplier => (
          <div key={supplier.id} className="bg-white dark:bg-gray-900 p-5 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-800 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-bold text-lg text-gray-900 dark:text-white">{supplier.name}</h3>
                <div className="flex flex-wrap items-center gap-2 mt-2">
                  <div className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 rounded-lg text-xs font-bold">
                    <div className="w-1.5 h-1.5 rounded-full bg-blue-500"></div>
                    Supplier
                  </div>
                  {supplier.suppliedProducts?.map((product, index) => (
                    <div key={index} className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 rounded-lg text-xs font-bold">
                      <Package size={12} />
                      {product}
                    </div>
                  ))}
                </div>
              </div>
              <div className="flex gap-2">
                <button 
                  onClick={() => editSupplier(supplier)}
                  className="p-2 text-gray-400 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded-xl transition-colors"
                >
                  <Edit2 size={18} />
                </button>
                <button 
                  onClick={() => {
                    if (confirm('Are you sure you want to delete this supplier?')) deleteSupplier(supplier.id);
                  }}
                  className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-xl transition-colors"
                >
                  <Trash2 size={18} />
                </button>
              </div>
            </div>

            {(() => {
              const supplierDebts = debts.filter(d => !d.isArchived && d.type === 'supplier' && (d.name === supplier.name || d.name === supplier.id) && d.status !== 'paid');
              const totalOwed = supplierDebts.reduce((sum, d) => sum + d.amount, 0);
              
              if (totalOwed > 0) {
                return (
                  <div className="pt-3 pb-1 border-t border-gray-100 dark:border-gray-800">
                    <div className="flex justify-between items-center bg-red-50 dark:bg-red-900/10 px-4 py-3 rounded-xl border border-red-100 dark:border-red-900/20 mb-3">
                      <div>
                        <p className="text-xs font-bold text-red-600 uppercase">Debits (You Owe)</p>
                        <p className="font-mono font-bold text-lg text-red-700 dark:text-red-400">UGX {totalOwed.toLocaleString()}</p>
                      </div>
                      <div className="text-right">
                        <span className="text-[10px] text-red-500 font-medium bg-red-100 dark:bg-red-900/30 px-2 py-1 rounded-md">
                          {supplierDebts.length} Unpaid {supplierDebts.length === 1 ? 'Record' : 'Records'}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              }
              return null;
            })()}

            {(supplier.phone || supplier.email) && (
              <div className="flex items-center justify-between pt-4 border-t border-gray-100 dark:border-gray-800">
                <div className="flex flex-col gap-1 text-gray-600 dark:text-gray-300 font-medium text-sm overflow-hidden text-ellipsis">
                  {supplier.phone && (
                    <div className="flex items-center gap-2">
                      <Phone size={14} className="text-gray-400 shrink-0" />
                      <span className="truncate">{supplier.phone}</span>
                    </div>
                  )}
                  {supplier.email && (
                    <div className="flex items-center gap-2">
                      <Mail size={14} className="text-gray-400 shrink-0" />
                      <span className="truncate">{supplier.email}</span>
                    </div>
                  )}
                </div>
                <div className="flex gap-2">
                  {supplier.phone && (
                    <>
                      <button 
                        onClick={() => handleCall(supplier.phone!)}
                        className="w-10 h-10 shrink-0 flex items-center justify-center bg-green-50 dark:bg-green-900/20 text-green-600 dark:text-green-400 rounded-xl hover:bg-green-100 transition-colors"
                      >
                        <Phone size={18} />
                      </button>
                      <button 
                        onClick={() => handleWhatsApp(supplier.phone!)}
                        className="w-10 h-10 shrink-0 flex items-center justify-center bg-green-50 dark:bg-green-900/20 text-green-600 dark:text-green-400 rounded-xl hover:bg-green-100 transition-colors"
                      >
                        <MessageSquare size={18} />
                      </button>
                    </>
                  )}
                  {supplier.email && (
                    <button 
                      onClick={() => window.open(`mailto:${supplier.email}`, '_blank')}
                      className="w-10 h-10 shrink-0 flex items-center justify-center bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 rounded-xl hover:bg-blue-100 transition-colors"
                    >
                      <Mail size={18} />
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        ))}

        {visibleCount < filteredSuppliers.length && (
          <div className="pt-4 pb-8 flex justify-center">
            <button 
              onClick={() => setVisibleCount(prev => prev + 20)}
              className="px-6 py-2.5 bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 font-bold rounded-xl hover:bg-blue-100 dark:hover:bg-blue-900/40 transition-colors"
            >
              Load More ({filteredSuppliers.length - visibleCount} remaining)
            </button>
          </div>
        )}

        {filteredSuppliers.length === 0 && (
          <div className="text-center py-12">
            <div className="w-16 h-16 bg-gray-100 dark:bg-gray-800 rounded-full flex items-center justify-center mx-auto mb-4">
              <Search className="text-gray-400" size={24} />
            </div>
            <h3 className="text-gray-900 dark:text-white font-bold mb-1">No suppliers found</h3>
            <p className="text-gray-500 dark:text-gray-400 text-sm">Add a new supplier to get started.</p>
          </div>
        )}
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex flex-col justify-end sm:justify-center p-0 sm:p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white dark:bg-gray-900 rounded-t-[2rem] sm:rounded-3xl p-6 w-full max-w-md mx-auto animate-in slide-in-from-bottom-8 sm:zoom-in-95 duration-300 max-h-[85vh] overflow-y-auto">
            <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-6">
              {editingId ? 'Edit Supplier' : 'Add New Supplier'}
            </h3>
            
            <form 
              onSubmit={handleAddSupplier} 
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
                <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-widest mb-2">SUPPLIER NAME *</label>
                <input 
                  type="text" 
                  required
                  placeholder="e.g. Beans supplier"
                  className="w-full px-4 py-3 border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-950 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none transition-shadow text-gray-900 dark:text-white"
                  value={newSupplier.name || ''}
                  onChange={e => setNewSupplier({...newSupplier, name: e.target.value})}
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-widest mb-2">PHONE NUMBER (WHATSAPP)</label>
                <input 
                  type="tel" 
                  inputMode="numeric"
                  placeholder="e.g. 078XXXXXXX"
                  className="w-full px-4 py-3 border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-950 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none transition-shadow text-gray-900 dark:text-white"
                  value={newSupplier.phone || ''}
                  onChange={e => {
                    const val = e.target.value.replace(/\D/g, '');
                    if (val.length <= 10) setNewSupplier({...newSupplier, phone: val});
                  }}
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-widest mb-2">EMAIL (OPTIONAL)</label>
                <input 
                  type="email" 
                  placeholder="supplier@example.com"
                  className="w-full px-4 py-3 border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-950 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none transition-shadow text-gray-900 dark:text-white"
                  value={newSupplier.email || ''}
                  onChange={e => setNewSupplier({...newSupplier, email: e.target.value})}
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-widest mb-2">SUPPLIED PRODUCTS</label>
                <div className="max-h-48 overflow-y-auto w-full px-3 py-2 border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900 rounded-xl">
                  {activeProducts.length === 0 ? (
                    <div className="text-sm text-gray-500 py-2 text-center">No products found.</div>
                  ) : (
                    <div className="space-y-2">
                      {activeProducts.map(product => {
                        const isSelected = newSupplier.suppliedProducts?.includes(product.name);
                        return (
                          <label key={product.id} className="flex items-center gap-3 p-2 hover:bg-white dark:hover:bg-gray-800 rounded-lg cursor-pointer transition-colors border border-transparent hover:border-gray-200 dark:hover:border-gray-700">
                            <input 
                              type="checkbox"
                              className="w-4 h-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                              checked={!!isSelected}
                              onChange={(e) => {
                                const current = newSupplier.suppliedProducts || [];
                                if (e.target.checked) {
                                  setNewSupplier({...newSupplier, suppliedProducts: [...current, product.name]});
                                } else {
                                  setNewSupplier({...newSupplier, suppliedProducts: current.filter(p => p !== product.name)});
                                }
                              }}
                            />
                            <span className="text-sm font-medium text-gray-900 dark:text-white flex-1">{product.name}</span>
                            <span className="text-xs text-gray-500">{product.category}</span>
                          </label>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>

              <div className="flex gap-3 pt-6 pb-2">
                <button 
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="flex-1 bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 font-bold py-3.5 rounded-xl hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors"
                >
                  Cancel
                </button>
                <button 
                  type="submit"
                  className="flex-1 bg-blue-600 text-white font-bold py-3.5 rounded-xl hover:bg-blue-700 transition-colors shadow-lg shadow-blue-600/20"
                >
                  {editingId ? "Update Supplier" : "Save Supplier"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {isPaymentModalOpen && selectedSupplier && (
        <div className="fixed inset-0 z-[60] flex flex-col justify-end sm:justify-center p-0 sm:p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white dark:bg-gray-900 rounded-t-[2rem] sm:rounded-3xl p-6 w-full max-w-md mx-auto animate-in slide-in-from-bottom-8 sm:zoom-in-95 duration-300 max-h-[85vh] overflow-y-auto">
            <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-2">Record Payment</h3>
            <p className="text-sm text-gray-500 mb-6">Payment to {selectedSupplier.name}</p>
            
            {(() => {
              const supplierDebts = debts.filter(d => !d.isArchived && d.type === 'supplier' && (d.name === selectedSupplier.name || d.name === selectedSupplier.id) && d.status !== 'paid');
              const totalOwed = supplierDebts.reduce((sum, d) => sum + d.amount, 0);
              return (
                <div className="bg-red-50 dark:bg-red-900/20 p-4 rounded-xl mb-6 border border-red-100 dark:border-red-900/30 text-center">
                  <p className="text-sm text-red-600 dark:text-red-400 font-bold uppercase mb-1">Total Owed to Supplier</p>
                  <p className="font-mono font-bold text-2xl text-red-700 dark:text-red-300">UGX {totalOwed.toLocaleString()}</p>
                </div>
              );
            })()}

            <form 
              onSubmit={handlePayment} 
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
                <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-widest mb-2">AMOUNT PAID *</label>
                <input 
                  type="text" 
                  required
                  placeholder="e.g. 50,000"
                  className="w-full px-4 py-3 border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-950 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none transition-shadow text-gray-900 dark:text-white"
                  value={paymentAmount}
                  onChange={e => setPaymentAmount(formatCurrencyInput(e.target.value))}
                />
              </div>

              <div className="flex gap-3 pt-6 pb-2">
                <button 
                  type="button"
                  onClick={() => setIsPaymentModalOpen(false)}
                  className="flex-1 bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 font-bold py-3.5 rounded-xl hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors"
                >
                  Cancel
                </button>
                <button 
                  type="submit"
                  className="flex-1 bg-red-600 text-white font-bold py-3.5 rounded-xl hover:bg-red-700 transition-colors shadow-lg shadow-red-600/20"
                >
                  Save Payment
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
