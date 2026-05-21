import React, { useState, useEffect } from 'react';
import { ArrowLeft, RefreshCw, Clock, Eye, EyeOff, Lock } from 'lucide-react';
import { useAppStore } from '../store/useStore';

interface PinRecoveryProps {
  onBack: () => void;
  onSuccess: (newPin?: string) => void; 
}

export function PinRecovery({ onBack, onSuccess }: PinRecoveryProps) {
  const [generatedCode, setGeneratedCode] = useState<string | null>(null);
  const [expiresAt, setExpiresAt] = useState<number | null>(null);
  const [recoveryInput, setRecoveryInput] = useState('');
  const [adminResetCode, setAdminResetCode] = useState('');
  const [error, setError] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [showAdminCode, setShowAdminCode] = useState(false);
  
  const [step, setStep] = useState<'verify' | 'new-pin'>('verify');
  const [newPin, setNewPin] = useState('');

  useEffect(() => {
    const stored = localStorage.getItem('bizincome_recovery');
    if (stored) {
      try {
        const parsed = JSON.parse(stored);
        if (Date.now() < parsed.expiresAt) {
          setGeneratedCode(parsed.code);
          setExpiresAt(parsed.expiresAt);
        } else {
          localStorage.removeItem('bizincome_recovery');
        }
      } catch (e) {
        localStorage.removeItem('bizincome_recovery');
      }
    }
  }, []);

  const handleGenerate = () => {
    const code = Math.floor(100000 + Math.random() * 900000).toString();
    const expiry = Date.now() + 30 * 60 * 1000; // 30 minutes
    localStorage.setItem('bizincome_recovery', JSON.stringify({ code, expiresAt: expiry }));
    setGeneratedCode(code);
    setExpiresAt(expiry);
    setRecoveryInput('');
    setAdminResetCode('');
    setError(false);
    setErrorMessage('');
  };

  const handleVerify = () => {
    if (recoveryInput.length !== 6 || adminResetCode.length < 4) {
      setError(true);
      setErrorMessage('Please fill in both fields correctly.');
      return;
    }

    const stored = localStorage.getItem('bizincome_recovery');
    if (!stored) {
      setError(true);
      setErrorMessage('Code has expired or is invalid. Generate a new one.');
      setGeneratedCode(null);
      return;
    }

    const parsed = JSON.parse(stored);
    if (Date.now() > parsed.expiresAt) {
      setError(true);
      setErrorMessage('Code has expired. Generate a new one.');
      localStorage.removeItem('bizincome_recovery');
      setGeneratedCode(null);
      return;
    }

    if (recoveryInput !== parsed.code) {
      setError(true);
      setErrorMessage('Recovery code does not match the generated code.');
      return;
    }

    // For MVP, compute the expected code just like AdminGenerator does
    const sum = recoveryInput.split('').reduce((acc, val) => acc + parseInt(val, 10), 0);
    const expectedCode = ((sum * 1234) % 10000).toString().padStart(4, '0');
    
    if (adminResetCode === expectedCode) {
      localStorage.removeItem('bizincome_recovery');
      setStep('new-pin');
    } else {
      setError(true);
      setErrorMessage('Invalid Admin Reset Code.');
    }
  };

  if (step === 'new-pin') {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <div className="bg-white rounded-3xl shadow-xl w-full max-w-md p-8 border border-gray-100 relative">
          <div className="flex flex-col items-center text-center mt-6">
            <div className="w-16 h-16 bg-blue-100 text-blue-500 rounded-full flex items-center justify-center mb-6">
              <Lock size={32} />
            </div>
            <h1 className="text-2xl font-bold text-gray-900 mb-2">Create New PIN</h1>
            <p className="text-sm text-gray-500 mb-8">Please enter your new 4-digit PIN</p>
            
            <input 
                type="number" // Using number to trigger numeric keyboard on mobile
                value={newPin}
                onChange={(e) => setNewPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
                className="w-full px-4 py-4 rounded-xl border border-gray-200 text-center tracking-[1em] text-3xl outline-none transition-colors bg-white focus:border-blue-500 text-gray-900 mb-8 ml-[0.5em]"
                maxLength={4}
                placeholder="••••"
                pattern="[0-9]*"
                inputMode="numeric"
            />
            
            <button 
              onClick={() => {
                if (newPin.length === 4) {
                   onSuccess(newPin);
                }
              }}
              disabled={newPin.length !== 4}
              className="w-full bg-blue-600 disabled:bg-blue-300 hover:bg-blue-700 text-white font-medium py-4 rounded-xl transition-all text-[15px]"
            >
              Save New PIN & Unlock
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl shadow-xl w-full max-w-md p-8 border border-gray-100 relative">
        <button
          onClick={onBack}
          className="absolute top-6 left-6 text-blue-600 hover:text-blue-700 transition-colors flex items-center gap-1 text-sm font-medium"
        >
          <ArrowLeft size={16} />
          Back to PIN entry
        </button>

        <div className="flex flex-col items-center mt-12 text-center relative z-10">
          <div className="w-16 h-16 bg-orange-100 text-orange-500 rounded-full flex items-center justify-center mb-6">
            <RefreshCw size={32} />
          </div>

          <h1 className="text-2xl font-bold text-gray-900 mb-1">PIN Recovery</h1>
          <p className="text-sm text-gray-500 mb-8 italic">Follow the procedure below</p>

          <div className="w-full bg-gray-50 rounded-xl p-8 border border-gray-100 mb-8 text-center">
            <p className="text-xs font-bold text-gray-400 tracking-widest uppercase mb-4 text-center">
              Recovery Storage
            </p>
            
            {!generatedCode ? (
              <button 
                onClick={handleGenerate}
                className="text-xs font-bold text-orange-500 hover:text-orange-600 uppercase tracking-widest transition-colors"
              >
                Generate Code
              </button>
            ) : (
              <>
                <div className="text-3xl sm:text-4xl font-bold text-gray-900 tracking-[0.2em] sm:tracking-[0.3em] mb-4 flex justify-center whitespace-nowrap ml-[0.2em]">
                  {generatedCode.split('').join(' ')}
                </div>
                <p className="text-[11px] text-gray-500 mb-6 leading-relaxed max-w-[250px] mx-auto text-center">
                  Share this code with your Admin for the <span className="font-bold text-gray-900">Reset Code</span>.
                  {expiresAt && (
                    <span className="block mt-2 text-orange-500 font-medium">Expires in 30 minutes</span>
                  )}
                </p>
                <div className="flex flex-col gap-3">
                  <button 
                    onClick={handleGenerate}
                    className="text-xs font-bold text-orange-500 hover:text-orange-600 uppercase tracking-widest transition-colors"
                  >
                    RESET & GENERATE NEW
                  </button>
                  <button 
                    onClick={() => navigator.clipboard.writeText(generatedCode)}
                    className="text-xs font-bold text-gray-400 hover:text-gray-600 uppercase tracking-widest transition-colors flex items-center justify-center gap-1"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg>
                    Copy Code
                  </button>
                </div>
              </>
            )}
          </div>

          <div className="w-full space-y-6 text-left">
            <div>
              <label className="block text-[11px] font-bold text-gray-400 uppercase tracking-widest mb-2">
                1. Paste Recovery Code Here
              </label>
              <input 
                type="text" 
                value={recoveryInput}
                onChange={(e) => {
                  setRecoveryInput(e.target.value.replace(/\D/g, '').slice(0, 6));
                  setError(false);
                }}
                placeholder="0 0 0 0 0 0" 
                className="w-full px-4 py-4 rounded-xl border border-gray-200 text-center tracking-[0.5em] text-lg text-gray-600 focus:outline-none focus:border-blue-500 bg-white placeholder-gray-300 ml-[0.25em]"
                maxLength={6}
                pattern="[0-9]*"
                inputMode="numeric"
              />
            </div>

            <div>
              <div className="flex justify-between items-end mb-2">
                <label className="block text-[11px] font-bold text-gray-400 uppercase tracking-widest">
                  2. Enter Admin Reset Code
                </label>
                <button 
                  onClick={() => setShowAdminCode(!showAdminCode)}
                  className="text-gray-400 hover:text-gray-600"
                >
                  {showAdminCode ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
              <input 
                type={showAdminCode ? "text" : "password"} 
                value={adminResetCode}
                onChange={(e) => {
                  setAdminResetCode(e.target.value.replace(/\D/g, '').slice(0, 4));
                  setError(false);
                }}
                className={`w-full px-4 py-4 rounded-xl border text-center tracking-[1em] text-3xl outline-none transition-colors bg-white ml-[0.5em] ${
                  error ? 'border-red-500 text-red-500' : 'border-gray-200 text-gray-900 focus:border-blue-500'
                }`}
                maxLength={4}
                placeholder="••••"
                pattern="[0-9]*"
                inputMode="numeric"
              />
            </div>

            {error && errorMessage && (
              <p className="text-red-500 text-sm text-center font-medium">{errorMessage}</p>
            )}

            <button 
              onClick={handleVerify}
              className="w-full bg-[#1e293b] hover:bg-black text-white font-medium py-4 rounded-xl transition-all mt-8 text-[15px]"
            >
              Verify & Unlock
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

