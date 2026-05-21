import React, { useState, useEffect } from 'react';
import { Lock, ArrowLeft, Eye, EyeOff } from 'lucide-react';
import { cn } from '../lib/utils';
import { User } from '../types';
import { PinRecovery } from './PinRecovery';
import { useAppStore } from '../store/useStore';

interface PinLockProps {
  correctPin?: string;
  onUnlock: (pin: string) => void;
  user?: User;
  onBack?: () => void;
}

export function PinLock({ correctPin, onUnlock, user, onBack }: PinLockProps) {
  const [pin, setPin] = useState('');
  const [error, setError] = useState(false);
  const [showPin, setShowPin] = useState(false);
  const [showRecovery, setShowRecovery] = useState(false);
  const updateUser = useAppStore(state => state.updateUser);

  useEffect(() => {
    if (pin.length === 4) {
      if (!correctPin || pin === correctPin) {
        onUnlock(pin);
      } else {
        setError(true);
        setTimeout(() => {
          setPin('');
          setError(false);
        }, 500);
      }
    }
  }, [pin, correctPin, onUnlock]);

  const handleNumberClick = (num: string) => {
    if (pin.length < 4) {
      setPin(prev => prev + num);
      setError(false);
    }
  };

  const handleDelete = () => {
    setPin(prev => prev.slice(0, -1));
    setError(false);
  };

  if (showRecovery) {
    return (
      <PinRecovery 
        onBack={() => setShowRecovery(false)} 
        onSuccess={(newPin) => {
          if (newPin && user) {
            updateUser(user.id, { pin: newPin });
            onUnlock(newPin);
          } else {
            onUnlock(correctPin || '0000');
          }
        }} 
      />
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center p-6">
      <div className="w-full max-w-md flex flex-col items-center relative">
        {onBack && (
          <button onClick={onBack} className="absolute left-0 top-0 p-2 text-gray-500 hover:bg-gray-100 rounded-full">
            <ArrowLeft size={24} />
          </button>
        )}
        <div className="w-16 h-16 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center mb-6">
          <Lock size={32} />
        </div>
        
        <h1 className="text-2xl font-bold text-gray-900 mb-2">Welcome Back</h1>
        <p className="text-gray-500 mb-8 text-center text-sm">
          Please enter your PIN {user ? `for ${user.name}` : ''}
        </p>

        <div className={cn(
          "flex gap-4 mb-6 transition-transform duration-100",
          error && "translate-x-1"
        )}>
          {[0, 1, 2, 3].map(i => (
            <div 
              key={i}
              className={cn(
                "w-14 h-14 rounded-2xl flex items-center justify-center text-3xl transition-all duration-300",
                pin.length > i ? "text-gray-900 font-bold border-2 border-blue-600 bg-white" : "border border-gray-200 bg-gray-100/50 text-transparent"
              )}
            >
              {pin.length > i ? (showPin ? pin[i] : '•') : ''}
            </div>
          ))}
        </div>

        <div className="flex justify-between items-center w-full max-w-[280px] mb-8">
          <button 
            onClick={() => setShowPin(!showPin)}
            className="flex items-center gap-2 text-sm text-gray-500 hover:text-gray-700 font-medium transition-colors"
          >
            {showPin ? <EyeOff size={18} /> : <Eye size={18} />}
            {showPin ? 'Hide PIN' : 'Show PIN'}
          </button>
          <button 
            onClick={() => setShowRecovery(true)}
            className="text-sm font-medium text-blue-600 hover:text-blue-700"
          >
            Forgot PIN?
          </button>
        </div>

        <div className="grid grid-cols-3 gap-6 w-full max-w-[280px]">
          {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((num) => (
            <button
              key={num}
              onClick={() => handleNumberClick(num.toString())}
              className="w-16 h-16 rounded-full bg-white text-gray-900 text-2xl font-medium flex items-center justify-center shadow-sm border border-gray-100 hover:bg-gray-50 active:bg-gray-100 transition-colors mx-auto"
            >
              {num}
            </button>
          ))}
          <div className="w-16 h-16" />
          <button
            onClick={() => handleNumberClick('0')}
            className="w-16 h-16 rounded-full bg-white text-gray-900 text-2xl font-medium flex items-center justify-center shadow-sm border border-gray-100 hover:bg-gray-50 active:bg-gray-100 transition-colors mx-auto"
          >
            0
          </button>
          <button
            onClick={handleDelete}
            className="w-16 h-16 rounded-full text-gray-500 font-bold flex items-center justify-center hover:bg-gray-50 active:bg-gray-100 transition-colors mx-auto"
            aria-label="Delete"
          >
            Del
          </button>
        </div>
      </div>
    </div>
  );
}
