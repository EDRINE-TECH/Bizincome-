import React, { useEffect, useState } from 'react';
import { getDeviceId, verifyActivationCode } from '../lib/activation';
import { Lock, AlertTriangle, Key, Shield } from 'lucide-react';
import { differenceInDays, format, parseISO } from 'date-fns';
import { useNavigate } from 'react-router-dom';
import { Footer } from './Footer';

export function SubscriptionGuard({ children }: { children: React.ReactNode }) {
  const [isLoading, setIsLoading] = useState(true);
  const [isActivated, setIsActivated] = useState(false);
  const [warning, setWarning] = useState<string | null>(null);
  
  const [inputCode, setInputCode] = useState('');
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const deviceId = getDeviceId();

  useEffect(() => {
    checkActivation();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const checkActivation = async () => {
    const storedCode = localStorage.getItem('biz_activation_code');
    if (storedCode) {
      const res = await verifyActivationCode(deviceId, storedCode);
      // We assume verifyActivationCode returns a boolean or throws an error.
      // Modifying to match previous signature or standard
      if (res) {
        setIsActivated(true);
        
        // Also ensure an activation date is recorded if we already have a code but no date
        if (!localStorage.getItem('biz_activation_date')) {
          localStorage.setItem('biz_activation_date', new Date().toISOString());
        }
        
        // If there's an actual expiration check, you'd add it here if `res` returns object
        setWarning(null);
      } else {
        setIsActivated(false);
      }
    } else {
      setIsActivated(false);
    }
    setIsLoading(false);
  };

  const handleActivate = async () => {
    setError('');
    
    // Quick admin access via activation input
    if (inputCode.trim() === '202688') {
      navigate('/admin');
      return;
    }

    const res = await verifyActivationCode(deviceId, inputCode.trim());
    if (res) {
      localStorage.setItem('biz_activation_code', inputCode.trim());
      if (!localStorage.getItem('biz_activation_date')) {
        localStorage.setItem('biz_activation_date', new Date().toISOString());
      }
      await checkActivation();
    } else {
      setError('Invalid code');
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-950">
        <div className="flex flex-col items-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mb-4"></div>
          <p className="text-gray-500 font-medium animate-pulse">Starting BizIncome...</p>
        </div>
      </div>
    );
  }

  if (!isActivated) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex flex-col items-center justify-center p-4">
        <div className="w-full text-right mb-4">
           <button 
             onClick={() => navigate('/admin')}
             className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-colors p-2"
             title="Admin Access"
           >
             <Shield size={20} />
           </button>
        </div>
         <div className="bg-white dark:bg-gray-800 p-8 rounded-3xl shadow-xl max-w-sm w-full text-center border border-gray-100 dark:border-gray-800">
            <div className="w-16 h-16 bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 rounded-full flex items-center justify-center mx-auto mb-4">
              <Lock size={32} />
            </div>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">App Locked</h1>
            <p className="text-gray-500 dark:text-gray-400 mb-6 text-sm">
              Contact System Admin for update so that you can Unlock your BIZincome App
            </p>
            
            <div className="bg-gray-50 dark:bg-gray-900 p-4 rounded-xl mb-6 border border-gray-200 dark:border-gray-700">
              <p className="text-[10px] text-gray-500 dark:text-gray-400 uppercase tracking-wider font-bold mb-1">This ID for Balance update</p>
              <p className="text-xl font-mono font-bold text-gray-900 dark:text-white tracking-widest">{deviceId}</p>
            </div>

            <div className="space-y-4 text-left">
               <div>
                 <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">Activation Code</label>
                 <textarea
                   value={inputCode}
                   onChange={(e) => setInputCode(e.target.value)}
                   placeholder="Paste your code here"
                   className="w-full px-4 py-3 bg-gray-50 dark:bg-gray-950 border border-gray-200 dark:border-gray-700 rounded-xl focus:ring-2 focus:ring-blue-500 font-mono text-sm resize-none h-24 outline-none"
                 />
                 {error && <p className="text-red-500 text-xs mt-2 font-medium">{error}</p>}
               </div>
               <button
                 onClick={handleActivate}
                 disabled={!inputCode.trim()}
                 className="w-full bg-blue-600 hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold py-3 px-4 rounded-xl transition-colors flex items-center justify-center"
               >
                 <Key size={18} className="mr-2"/> Unlock App
               </button>
            </div>
         </div>
      </div>
    )
  }

  return (
    <>
      {warning && (
        <div className="bg-amber-100 dark:bg-amber-900 text-amber-800 dark:text-amber-200 px-4 py-2.5 text-sm text-center flex justify-center items-center gap-2 font-medium z-50">
          <AlertTriangle size={18} className="flex-shrink-0" />
          <span>{warning}</span>
        </div>
      )}
      {children}
    </>
  );
}
