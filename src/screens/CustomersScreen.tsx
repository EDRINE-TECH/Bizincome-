import React, { useState } from 'react';
import { useAppStore } from '../store/useStore';
import { ArrowLeft, Search, User, Phone, Mail, FileText } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export function CustomersScreen() {
  const { customers, currentBusiness } = useAppStore();
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState('');

  const activeCustomers = customers.filter(c => c.businessId === currentBusiness?.id);
  const filteredCustomers = activeCustomers.filter(c => 
    c.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
    (c.phone && c.phone.includes(searchTerm)) ||
    (c.email && c.email.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  return (
    <div className="max-w-md mx-auto min-h-screen bg-[#fafafa] pb-24 relative sm:max-w-none sm:bg-transparent animate-in fade-in zoom-in-95 duration-200">
      <div className="px-4 sm:px-0 space-y-6">
        <div className="flex items-center gap-4">
          <button onClick={() => navigate('/')} className="p-2 -ml-2 hover:bg-gray-100 rounded-xl transition-colors">
            <ArrowLeft size={24} />
          </button>
          <h2 className="text-xl font-bold uppercase tracking-widest text-[#111827]">CUSTOMERS</h2>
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
          <div className="space-y-4">
            {filteredCustomers.map(c => (
              <div key={c.id} className="bg-white p-5 rounded-[20px] shadow-sm border border-gray-100">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-full bg-blue-50 flex items-center justify-center shrink-0">
                    <User size={24} className="text-blue-500" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="font-bold text-gray-900 text-[15px] truncate">{c.name}</h3>
                    {c.phone && (
                      <div className="flex items-center gap-1.5 text-sm font-medium text-gray-500 mt-1">
                        <Phone size={14} className="text-gray-400 shrink-0" />
                        <span className="truncate">{c.phone}</span>
                      </div>
                    )}
                    {c.email && (
                      <div className="flex items-center gap-1.5 text-sm font-medium text-gray-500 mt-1">
                        <Mail size={14} className="text-gray-400 shrink-0" />
                        <span className="truncate">{c.email}</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
