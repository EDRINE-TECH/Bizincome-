import React from 'react';
import { useAppStore } from '../store/useStore';
import { Building2, Search, Store } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export function SelectBusinessScreen() {
  const { businesses, setCurrentBusiness, currentBusiness } = useAppStore();
  const navigate = useNavigate();

  const handleSelect = (business: any) => {
    setCurrentBusiness(business);
    navigate('/');
  };

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <div className="w-full max-w-2xl bg-white rounded-3xl shadow-xl border border-gray-100 p-8 text-center pt-10">
        <div className="w-20 h-20 bg-blue-100 text-blue-600 rounded-3xl flex items-center justify-center mx-auto mb-6">
           <Store size={40} />
        </div>
        <h1 className="text-3xl font-black text-gray-900 mb-2 tracking-tight">Select Branch</h1>
        <p className="text-gray-500 mb-10 text-sm">Choose which business location you want to manage right now. You can switch later from the app menu.</p>

        <div className="grid gap-4 md:grid-cols-2 text-left">
          {businesses.map((business: any) => (
            <button
              key={business.id}
              onClick={() => handleSelect(business)}
              className="p-6 rounded-2xl border-2 border-gray-100 hover:border-blue-500 hover:bg-blue-50/50 transition-all flex items-start group"
            >
              <div className="w-12 h-12 bg-blue-50 group-hover:bg-blue-100 text-blue-600 rounded-xl flex items-center justify-center shrink-0 mr-4 transition-colors">
                <Store size={24} />
              </div>
              <div className="flex-1">
                <h3 className="font-bold text-gray-900 text-lg group-hover:text-blue-700">{business.name}</h3>
                <p className="text-sm text-gray-500 flex items-center mt-1">
                  <Building2 size={14} className="mr-1 opacity-70" /> {business.location || 'Location not set'}
                </p>
                <div className="mt-3">
                   <span className="text-[10px] font-bold tracking-widest uppercase bg-gray-100 text-gray-600 px-2 py-1 rounded">
                     {business.type}
                   </span>
                </div>
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
