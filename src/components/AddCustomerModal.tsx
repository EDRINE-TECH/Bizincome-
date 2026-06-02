import React, { useState } from 'react';
import { X, Search } from 'lucide-react';
import { Customer } from '../types';
import { useAppStore } from '../store/useStore';

interface AddCustomerModalProps {
  onClose: () => void;
  customerToEdit?: Customer;
}

export function AddCustomerModal({ onClose, customerToEdit }: AddCustomerModalProps) {
  const { addCustomer, updateCustomer, currentBusiness, products } = useAppStore();
  
  const businessProducts = products.filter(p => p.businessId === currentBusiness?.id);
  
  const [name, setName] = useState(customerToEdit?.name || '');
  const [location, setLocation] = useState(customerToEdit?.location || '');
  const [whatsappMain, setWhatsappMain] = useState(customerToEdit?.whatsappNumber?.replace('+256', '') || ''); // Just the number
  const [email, setEmail] = useState(customerToEdit?.email || '');
  const [productTaken, setProductTaken] = useState(customerToEdit?.productTaken || '');
  const [frequency, setFrequency] = useState<'daily' | 'weekly' | 'monthly' | ''>(customerToEdit?.frequency || '');
  
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !currentBusiness) return;
    
    setIsSubmitting(true);
    
    // Construct whatsapp number: +256 followed by up to 10 digits
    const formattedPhone = whatsappMain.trim() ? `+256${whatsappMain.trim()}` : '';

    if (customerToEdit) {
      updateCustomer(customerToEdit.id, {
        name: name.trim(),
        phone: formattedPhone || undefined,
        whatsappNumber: formattedPhone || undefined,
        email: email.trim() || undefined,
        location: location.trim() || undefined,
        productTaken: productTaken.trim() || undefined,
        frequency: (frequency as 'daily' | 'weekly' | 'monthly') || undefined,
      });
    } else {
      const newCustomer = {
        id: crypto.randomUUID(),
        businessId: currentBusiness.id,
        name: name.trim(),
        phone: formattedPhone || undefined,
        whatsappNumber: formattedPhone || undefined,
        email: email.trim() || undefined,
        location: location.trim() || undefined,
        productTaken: productTaken.trim() || undefined,
        frequency: (frequency as 'daily' | 'weekly' | 'monthly') || undefined,
        createdAt: new Date().toISOString()
      };
      
      addCustomer(newCustomer);
    }
    
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-in fade-in duration-200">
      <div className="bg-white dark:bg-gray-800 w-full max-w-md max-h-[90vh] flex flex-col rounded-2xl shadow-xl overflow-hidden animate-in slide-in-from-bottom-5">
        <div className="flex items-center justify-between p-6 border-b border-gray-100 dark:border-gray-700 shrink-0">
          <h2 className="text-xl font-bold bg-gradient-to-br from-gray-900 to-gray-600 dark:from-white dark:to-gray-300 bg-clip-text text-transparent">
            {customerToEdit ? 'Edit Customer' : 'New Customer'}
          </h2>
          <button 
            onClick={onClose}
            className="p-2 -mr-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 dark:hover:bg-gray-700 dark:hover:text-gray-300 rounded-xl transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col flex-1 overflow-hidden">
          <div className="p-6 space-y-4 overflow-y-auto">
            <div>
              <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1 uppercase tracking-wider">
                Customer Name <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full bg-gray-50 dark:bg-gray-900 dark:text-white border border-gray-200 dark:border-gray-700 rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-blue-500 outline-none transition-all"
                placeholder="e.g. John Doe"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1 uppercase tracking-wider">
                Location
              </label>
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                className="w-full bg-gray-50 dark:bg-gray-900 dark:text-white border border-gray-200 dark:border-gray-700 rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-blue-500 outline-none transition-all"
                placeholder="City, Area, etc."
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1 uppercase tracking-wider">
                WhatsApp Number
              </label>
              <div className="flex border border-gray-200 dark:border-gray-700 rounded-xl overflow-hidden focus-within:ring-2 focus-within:ring-blue-500 transition-all bg-gray-50 dark:bg-gray-900">
                <div className="flex items-center justify-center px-3 bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400 text-sm font-medium border-r border-gray-200 dark:border-gray-700">
                  +256
                </div>
                <input
                  type="tel"
                  maxLength={10}
                  value={whatsappMain}
                  onChange={(e) => setWhatsappMain(e.target.value.replace(/\D/g, ''))}
                  className="w-full bg-transparent dark:text-white px-4 py-3 text-sm outline-none"
                  placeholder="770000000"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1 uppercase tracking-wider">
                Email
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full bg-gray-50 dark:bg-gray-900 dark:text-white border border-gray-200 dark:border-gray-700 rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-blue-500 outline-none transition-all"
                placeholder="customer@email.com"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1 uppercase tracking-wider">
                Product taken or takes
              </label>
              <select
                value={productTaken}
                onChange={(e) => setProductTaken(e.target.value)}
                className="w-full bg-gray-50 dark:bg-gray-900 dark:text-white border border-gray-200 dark:border-gray-700 rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-blue-500 outline-none transition-all"
              >
                <option value="">Select a product (optional)...</option>
                {businessProducts.map(p => (
                  <option key={p.id} value={p.name}>{p.name}</option>
                ))}
              </select>
            </div>

            <div>
               <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1 uppercase tracking-wider">
                Frequency
              </label>
              <select
                value={frequency}
                onChange={(e) => setFrequency(e.target.value as any)}
                className="w-full bg-gray-50 dark:bg-gray-900 dark:text-white border border-gray-200 dark:border-gray-700 rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-blue-500 outline-none transition-all"
              >
                <option value="">Select frequency...</option>
                <option value="daily">Daily</option>
                <option value="weekly">Weekly</option>
                <option value="monthly">Monthly</option>
              </select>
            </div>
          </div>

          <div className="p-6 pt-4 border-t border-gray-100 dark:border-gray-700 bg-white dark:bg-gray-800 shrink-0">
            <button
              type="submit"
              disabled={!name.trim() || isSubmitting}
              className="w-full py-3.5 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white font-bold rounded-xl shadow-sm transition-all"
            >
              {isSubmitting ? 'Saving...' : customerToEdit ? 'Save Changes' : 'Save Customer'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
