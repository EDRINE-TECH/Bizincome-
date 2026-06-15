import React, { useState } from 'react';
import { useAppStore } from '../store/useStore';
import { ArrowLeft, Search, User, Phone, Mail, MapPin, Package, Plus, MessageCircle, Pencil, Trash2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { AddCustomerModal } from '../components/AddCustomerModal';
import { Customer } from '../types';

export function CustomersScreen() {
  const { customers, currentBusiness, deleteCustomer } = useAppStore();
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState('');
  const [isAdding, setIsAdding] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState<Customer | undefined>(undefined);

  const activeCustomers = (customers || []).filter(c => c.businessId === currentBusiness?.id && !c.isArchived);
  const filteredCustomers = activeCustomers.filter(c => 
    c.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
    (c.phone && c.phone.includes(searchTerm)) ||
    (c.email && c.email.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  const handleDelete = (id: string) => {
    if (window.confirm('Are you sure you want to delete this customer?')) {
      deleteCustomer(id);
    }
  };

  return (
    <div className="max-w-md mx-auto min-h-screen bg-[#fafafa] pb-24 relative sm:max-w-none sm:bg-transparent animate-in fade-in zoom-in-95 duration-200">
      <div className="px-4 sm:px-0 space-y-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <button onClick={() => navigate('/')} className="p-2 -ml-2 hover:bg-gray-100 rounded-xl transition-colors">
              <ArrowLeft size={24} />
            </button>
            <h2 className="text-xl font-bold uppercase tracking-widest text-[#111827]">CUSTOMERS</h2>
          </div>
          <button
            onClick={() => setIsAdding(true)}
            className="hidden sm:flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2.5 rounded-xl font-medium transition-colors"
          >
            <Plus size={20} />
            <span>Add Customer</span>
          </button>
        </div>

        <div className="relative">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
          <input 
            type="text"
            placeholder="Search customers..."
            className="w-full bg-white border-none shadow-sm rounded-2xl py-4 pl-12 pr-4 font-medium text-gray-800 outline-none focus:ring-2 focus:ring-blue-500 transition-all placeholder:text-gray-400"
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
          />
        </div>

        {filteredCustomers.length === 0 ? (
          <div className="text-center py-12">
            <User size={48} className="mx-auto text-gray-300 mb-4" />
            <p className="text-gray-500 font-medium">No customers found</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredCustomers.map(c => (
              <div key={c.id} className="bg-white p-5 rounded-[20px] shadow-[0_2px_12px_rgba(0,0,0,0.04)] border border-gray-100 flex flex-col h-full">
                <div className="flex items-center gap-4 mb-4">
                  <div className="w-12 h-12 rounded-full bg-blue-50 flex items-center justify-center shrink-0">
                    <User size={24} className="text-blue-500" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="font-bold text-gray-900 text-[16px] truncate">{c.name}</h3>
                    {c.frequency && (
                      <span className="inline-flex items-center mt-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-purple-50 text-purple-600">
                        {c.frequency} Customer
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-1">
                    <button 
                      onClick={() => setEditingCustomer(c)}
                      className="p-2 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                      title="Edit Customer"
                    >
                      <Pencil size={18} />
                    </button>
                    <button 
                      onClick={() => handleDelete(c.id)}
                      className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                      title="Delete Customer"
                    >
                      <Trash2 size={18} />
                    </button>
                  </div>
                </div>
                
                <div className="space-y-2 mt-auto">
                  {c.whatsappNumber && (
                    <div className="flex items-center justify-between text-sm text-gray-600">
                      <div className="flex items-center gap-2">
                        <Phone size={14} className="text-green-500 shrink-0" />
                        <span className="truncate">{c.whatsappNumber}</span>
                      </div>
                      <a
                        href={`https://wa.me/${c.whatsappNumber.replace('+', '')}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-3 py-1 bg-green-50 text-green-600 rounded-lg text-xs font-bold hover:bg-green-100 transition-colors shrink-0 flex items-center justify-center gap-1"
                      >
                       WhatsApp
                      </a>
                    </div>
                  )}
                  {(!c.whatsappNumber && c.phone) && (
                    <div className="flex items-center gap-2 text-sm text-gray-600">
                      <Phone size={14} className="text-gray-400 shrink-0" />
                      <span className="truncate">{c.phone}</span>
                    </div>
                  )}
                  {c.email && (
                    <div className="flex items-center justify-between text-sm text-gray-600 gap-2">
                       <div className="flex items-center gap-2 overflow-hidden">
                        <Mail size={14} className="text-gray-400 shrink-0" />
                        <span className="truncate">{c.email}</span>
                       </div>
                       <a
                         href={`mailto:${c.email}`}
                         className="px-3 py-1 bg-blue-50 text-blue-600 rounded-lg text-xs font-bold hover:bg-blue-100 transition-colors shrink-0 flex items-center justify-center"
                       >
                         Email
                       </a>
                    </div>
                  )}
                  {c.location && (
                    <div className="flex items-center gap-2 text-sm text-gray-600">
                      <MapPin size={14} className="text-gray-400 shrink-0" />
                      <span className="truncate">{c.location}</span>
                    </div>
                  )}
                  {c.productTaken && (
                    <div className="flex items-center gap-2 text-sm text-gray-600 mt-2 bg-gray-50 p-2 rounded-lg">
                      <Package size={14} className="text-blue-400 shrink-0" />
                      <span className="truncate font-medium">{c.productTaken}</span>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Mobile FAB */}
      <div className="fixed bottom-6 right-4 sm:hidden z-40">
        <button
          onClick={() => setIsAdding(true)}
          className="w-14 h-14 bg-blue-600 outline-none text-white rounded-2xl shadow-lg flex items-center justify-center hover:bg-blue-700 transition-colors active:scale-95"
        >
          <Plus size={24} />
        </button>
      </div>

      {isAdding && (
        <AddCustomerModal onClose={() => setIsAdding(false)} />
      )}
      {editingCustomer && (
        <AddCustomerModal 
          customerToEdit={editingCustomer} 
          onClose={() => setEditingCustomer(undefined)} 
        />
      )}
    </div>
  );
}
