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
  const { verifyAdminPin } = useAppStore();

  useEffect(() => {
    if (isOpen) {
      setPin('');
      setError('');
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    // Automatically succeed if the current user is an owner and has entered the correct PIN
    // Or just check if the PIN matches any admin in the business
    if (verifyAdminPin(pin)) {
      onSuccess();
      onClose();
    } else {
      setError('Invalid Admin PIN');
      setPin('');
    }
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
        
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="relative">
            <input
              type={showPin ? "text" : "password"}
              pattern="[0-9]*"
              inputMode="numeric"
              maxLength={4}
              required
              value={pin}
              onChange={(e) => {
                setPin(e.target.value);
                if (error) setError('');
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
        </form>
      </div>
    </div>
  );
}
