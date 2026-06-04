import React, { useState } from 'react';
import { useAppStore } from '../store/useStore';
import { Building2, Plus, Store, CheckCircle2, ArrowRight } from 'lucide-react';
import { cn } from '../lib/utils';
import { useNavigate } from 'react-router-dom';

export function BusinessManagement() {
  const { businesses, addBusiness, currentBusiness, setCurrentBusiness } = useAppStore();
  const navigate = useNavigate();
  const [showAdd, setShowAdd] = useState(false);
  const [name, setName] = useState('');
  const [location, setLocation] = useState('');
  const [type, setType] = useState('Retail');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    addBusiness({
      name: name.trim(),
      location: location.trim(),
      type: type.trim(),
    });

    setName('');
    setLocation('');
    setType('Retail');
    setShowAdd(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Businesses</h2>
          <p className="text-sm text-gray-500 dark:text-gray-400">Manage your business branches</p>
        </div>
        <button
          onClick={() => setShowAdd(true)}
          className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-xl hover:bg-blue-700 transition-colors font-medium text-sm shadow-sm"
        >
          <Plus size={18} className="mr-2" />
          Add Business
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {businesses.map((business: any) => (
          <div 
            key={business.id} 
            className={cn(
              "bg-white dark:bg-gray-900 p-6 rounded-2xl shadow-sm border transition-all cursor-pointer hover:border-blue-300 dark:hover:border-blue-700",
              currentBusiness?.id === business.id ? "border-blue-500 dark:border-blue-600 ring-2 ring-blue-500/20" : "border-gray-100 dark:border-gray-800"
            )}
            onClick={() => {
              setCurrentBusiness(business);
              navigate('/');
            }}
          >
            <div className="flex items-start justify-between mb-4">
              <div className="w-12 h-12 bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 rounded-xl flex items-center justify-center">
                <Store size={24} />
              </div>
              {currentBusiness?.id === business.id && (
                <span className="bg-blue-100 dark:bg-blue-900/50 text-blue-700 dark:text-blue-300 text-[10px] font-bold px-2 py-1 rounded-full uppercase tracking-wider flex items-center">
                  <CheckCircle2 size={12} className="mr-1" /> Active
                </span>
              )}
            </div>
            <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-1">{business.name}</h3>
            <p className="text-sm text-gray-500 dark:text-gray-400 flex items-center mb-4">
              <Building2 size={14} className="mr-1.5" />
              {business.location || 'No location set'}
            </p>
            <div className="mb-4 bg-gray-50 dark:bg-gray-800 p-2 rounded-lg flex items-center justify-between">
               <span className="text-xs font-mono text-gray-500 truncate mr-2">{business.id}</span>
               <button 
                 onClick={(e) => {
                   e.stopPropagation();
                   navigator.clipboard.writeText(business.id);
                   alert("Business ID copied to clipboard!");
                 }}
                 className="text-xs bg-white dark:bg-gray-700 border border-gray-200 dark:border-gray-600 px-2 py-1 rounded text-gray-700 dark:text-gray-300 font-medium hover:bg-gray-50"
               >
                 Copy ID
               </button>
            </div>
            <div className="flex items-center justify-between mt-auto pt-4 border-t border-gray-50 dark:border-gray-800/50">
              <span className="text-xs font-medium text-gray-500 dark:text-gray-400 bg-gray-100 dark:bg-gray-800 px-2 py-1 rounded-md">{business.type}</span>
              <button className="text-blue-600 dark:text-blue-400 text-sm font-semibold flex items-center hover:text-blue-700 transition-colors">
                Select <ArrowRight size={14} className="ml-1" />
              </button>
            </div>
          </div>
        ))}
      </div>

      {showAdd && (
        <div className="fixed inset-0 bg-black/50 z-50 flex flex-col justify-end sm:justify-center p-0 sm:p-4 backdrop-blur-sm">
          <div className="bg-white dark:bg-gray-900 rounded-t-[2rem] sm:rounded-3xl p-6 w-full max-w-sm mx-auto shadow-xl border border-gray-100 dark:border-gray-800 animate-in slide-in-from-bottom-8 sm:zoom-in-95">
            <h3 className="text-xl font-bold mb-6 text-gray-900 dark:text-white">Add New Business</h3>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-500 uppercase tracking-widest mb-2">Business Name</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-4 py-3 bg-gray-50 dark:bg-gray-950 border border-gray-200 dark:border-gray-800 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none text-gray-900 dark:text-white font-medium"
                  placeholder="e.g. Branch 2"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-500 uppercase tracking-widest mb-2">Location</label>
                <input
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  className="w-full px-4 py-3 bg-gray-50 dark:bg-gray-950 border border-gray-200 dark:border-gray-800 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none text-gray-900 dark:text-white font-medium"
                  placeholder="e.g. Downtown"
                />
              </div>
              <div className="pt-2 flex gap-3">
                <button
                  type="button"
                  onClick={() => setShowAdd(false)}
                  className="flex-1 px-4 py-3 text-gray-600 dark:text-gray-300 font-medium hover:bg-gray-100 dark:hover:bg-gray-800 rounded-xl transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 px-4 py-3 bg-blue-600 text-white font-medium rounded-xl hover:bg-blue-700 transition-colors shadow-sm"
                >
                  Save Branch
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
