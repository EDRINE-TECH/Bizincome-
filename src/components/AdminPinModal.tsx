import React, { useState, useEffect } from 'react';
import { Lock, X, Eye, EyeOff } from 'lucide-react';
import { useAppStore } from '../store/useStore';

interface AdminPinModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  actionText: string;
}

export function AdminPinModal({ isOpen, onClose, onSuccess, actionText }: AdminPinModalProps) {
  const [pin, setPin] = useState('');
  const [showPin, setShowPin] = useState(false);
  const [error, setError] = useState('');
  const { verifyAdminPin, updateAdminPin } = useAppStore();

  const [showForgotPin, setShowForgotPin] = useState(false);
  const [showNewPinForm, setShowNewPinForm] = useState(false);
  const [newAdminPin, setNewAdminPin] = useState('');
  const [showNewAdminPin, setShowNewAdminPin] = useState(true);
  
  const [forgotName, setForgotName] = useState('');
  const [forgotDate, setForgotDate] = useState('');
  const [forgotCompany, setForgotCompany] = useState('');
  const [forgotYear, setForgotYear] = useState('');
  const [forgotError, setForgotError] = useState('');

  useEffect(() => {
    if (isOpen) {
      setPin('');
      setError('');
      setShowForgotPin(false);
      setShowNewPinForm(false);
      setForgotName('');
      setForgotDate('');
      setForgotCompany('');
      setForgotYear('');
      setForgotError('');
      setNewAdminPin('');
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (verifyAdminPin(pin)) {
      onSuccess();
      onClose();
    } else {
      setError('Invalid Admin PIN');
      setPin('');
    }
  };

  const handleForgotSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setForgotError('');
    
    if (
      forgotName.trim() === "Akampulira Eddyman Edrine" &&
      forgotDate === "2004-01-05" &&
      forgotCompany.trim() === "ONE/1" &&
      forgotYear.trim() === "2026"
    ) {
      setShowNewPinForm(true);
      setShowForgotPin(false);
      setForgotName('');
      setForgotDate('');
      setForgotCompany('');
      setForgotYear('');
    } else {
      setForgotError('Incorrect details provided.');
    }
  };

  const handleNewPinSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (newAdminPin.length !== 6) {
      alert("New PIN must be exactly 6 digits");
      return;
    }
    updateAdminPin(newAdminPin);
    alert("Admin PIN updated successfully!");
    setShowNewPinForm(false);
    setNewAdminPin('');
    setPin(newAdminPin); // Set it to log them in if they hit confirm
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/50 overflow-y-auto">
      <div className="bg-white dark:bg-gray-900 rounded-2xl w-full max-w-sm p-6 shadow-xl border border-gray-100 dark:border-gray-800 relative animate-in zoom-in-95 duration-200">
        <button 
          onClick={onClose}
          className="absolute right-4 top-4 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
        >
          <X size={20} />
        </button>
        
        <div className="mx-auto flex flex-col items-center justify-center mb-6">
          <div className="h-12 w-12 rounded-full bg-red-100 dark:bg-red-900/30 flex items-center justify-center mb-4">
            <Lock className="h-6 w-6 text-red-600 dark:text-red-400" />
          </div>
          <h3 className="text-xl font-bold text-gray-900 dark:text-white">Admin Access</h3>
          <p className="text-sm text-gray-500 dark:text-gray-400 text-center mt-2">
            Enter Owner PIN to {actionText}
          </p>
        </div>
        
        {showNewPinForm ? (
          <form onSubmit={handleNewPinSubmit} className="text-left space-y-4">
            <p className="text-gray-600 dark:text-gray-300 text-sm mb-4 font-medium">Set a new 6-digit Master PIN.</p>
            <div className="relative mb-4">
              <input 
                type={showNewAdminPin ? "text" : "password"} 
                autoFocus
                maxLength={6}
                pattern="\d{6}"
                value={newAdminPin}
                onChange={e => {
                  const val = e.target.value.replace(/\D/g, '');
                  if (val.length <= 6) setNewAdminPin(val);
                }}
                className="w-full bg-white dark:bg-gray-950 border-2 border-gray-300 dark:border-gray-750 text-gray-900 dark:text-white rounded-xl px-12 py-3.5 text-center text-2xl tracking-widest outline-none focus:border-red-600 focus:ring-4 focus:ring-red-100 dark:focus:ring-red-900/20 font-extrabold placeholder:text-gray-400" 
                placeholder="••••••"
              />
              <button 
                type="button"
                onClick={() => setShowNewAdminPin(!showNewAdminPin)}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-600 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200 focus:outline-none"
              >
                {showNewAdminPin ? <EyeOff size={20} /> : <Eye size={20} />}
              </button>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => { setShowNewPinForm(false); setShowForgotPin(false); setNewAdminPin(''); }}
                className="flex-1 bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 font-bold py-2.5 rounded-xl transition-all"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="flex-1 bg-red-600 hover:bg-red-700 text-white font-bold py-2.5 rounded-xl shadow-lg transition-all"
              >
                Set PIN
              </button>
            </div>
          </form>
        ) : showForgotPin ? (
          <form onSubmit={handleForgotSubmit} className="text-left">
            <p className="text-gray-500 dark:text-gray-400 text-sm mb-4">Complete the following details to verify your identity.</p>
            {forgotError && (
              <div className="bg-red-50 dark:bg-red-900/30 text-red-600 dark:text-red-400 p-3 rounded-lg text-sm font-bold mb-4 text-center">
                {forgotError}
              </div>
            )}
            <div className="space-y-4 mb-4">
              <div>
                <label className="block text-[11px] font-extrabold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1">Name</label>
                <input 
                  type="text" 
                  value={forgotName}
                  onChange={e => setForgotName(e.target.value)}
                  className="w-full bg-white dark:bg-gray-950 border-2 border-gray-300 dark:border-gray-750 text-gray-900 dark:text-white font-semibold rounded-xl px-4 py-3 outline-none focus:border-red-600 shadow-sm placeholder:text-gray-400" 
                  placeholder="Your Name"
                />
              </div>
              <div>
                <label className="block text-[11px] font-extrabold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1">Date</label>
                <input 
                  type="date" 
                  value={forgotDate}
                  onChange={e => setForgotDate(e.target.value)}
                  className="w-full bg-white dark:bg-gray-950 border-2 border-gray-300 dark:border-gray-750 text-gray-900 dark:text-white font-semibold rounded-xl px-4 py-3 outline-none focus:border-red-600 shadow-sm" 
                />
              </div>
              <div>
                <label className="block text-[11px] font-extrabold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1">Company</label>
                <input 
                  type="text" 
                  value={forgotCompany}
                  onChange={e => setForgotCompany(e.target.value)}
                  className="w-full bg-white dark:bg-gray-950 border-2 border-gray-300 dark:border-gray-750 text-gray-900 dark:text-white font-semibold rounded-xl px-4 py-3 outline-none focus:border-red-600 shadow-sm placeholder:text-gray-400" 
                  placeholder="Company Name"
                />
              </div>
              <div>
                <label className="block text-[11px] font-extrabold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1">Year</label>
                <input 
                  type="text" 
                  value={forgotYear}
                  onChange={e => setForgotYear(e.target.value)}
                  className="w-full bg-white dark:bg-gray-950 border-2 border-gray-300 dark:border-gray-750 text-gray-900 dark:text-white font-semibold rounded-xl px-4 py-3 outline-none focus:border-red-600 shadow-sm placeholder:text-gray-400" 
                  placeholder="Year"
                />
              </div>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => { setShowForgotPin(false); setForgotError(''); }}
                className="flex-1 bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-300 font-bold py-2.5 rounded-xl transition-all"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="flex-1 bg-red-600 hover:bg-red-700 text-white font-bold py-2.5 rounded-xl shadow-lg transition-all"
              >
                Verify
              </button>
            </div>
          </form>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="relative">
              <input
                type={showPin ? "text" : "password"}
                pattern="[0-9]*"
                inputMode="numeric"
                maxLength={6}
                required
                value={pin}
                onChange={(e) => {
                  const val = e.target.value.replace(/\D/g, '');
                  if (val.length <= 6) {
                    setPin(val);
                    if (error) setError('');
                  }
                }}
                className="w-full text-center tracking-[1.1em] text-3xl pl-[1.1em] py-4 bg-white dark:bg-gray-950 border-2 border-gray-300 dark:border-gray-750 rounded-xl focus:outline-none focus:border-red-500 focus:ring-4 focus:ring-red-500/10 text-gray-900 dark:text-white font-extrabold shadow-sm placeholder:text-gray-400"
                placeholder="••••"
              />
              <button
                type="button"
                onClick={() => setShowPin(!showPin)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 p-2"
              >
                {showPin ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
            
            {error && (
              <p className="text-sm text-red-500 text-center font-medium animate-pulse">
                {error}
              </p>
            )}

            <div className="flex space-x-3 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 font-semibold py-3 rounded-xl hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="flex-1 bg-red-600 text-white font-semibold py-3 rounded-xl hover:bg-red-700 active:bg-red-800 transition-colors shadow-sm"
                disabled={pin.length < 4}
              >
                Confirm
              </button>
            </div>
            
            <div className="mt-4 text-center">
              <button 
                type="button" 
                onClick={() => setShowForgotPin(true)} 
                className="text-red-600 dark:text-red-400 font-medium text-sm hover:underline"
              >
                Forgot PIN?
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
