import React, { useState } from 'react';
import { ShieldAlert, Key, ArrowLeft } from 'lucide-react';
import { useAppStore } from '../store/useStore';

export function ActivationScreen({ onBack }: { onBack?: () => void }) {
  const [codeInput, setCodeInput] = useState('');
  const [error, setError] = useState('');
  const updateSettings = useAppStore(state => state.updateSettings);
  const logout = useAppStore(state => state.logout);

  const handleBack = () => {
    if (onBack) {
      onBack();
    } else {
      logout();
    }
  };

  const handleActivate = () => {
    try {
      const decoded = atob(codeInput.trim());
      const payload = JSON.parse(decoded);
      
      const deviceId = localStorage.getItem('deviceId');
      if (payload.d !== deviceId) {
        setError('This activation code is for a different device.');
        return;
      }

      // Calculate expiration
      const duration = payload.t as string;
      const ts = payload.ts as number;
      const now = new Date(ts);

      if (duration.startsWith('Daily')) {
        // e.g., "Daily 12:00 PM"
        const parts = duration.split(' ');
        if (parts.length >= 3) {
          const time = parts[1];
          const amPm = parts[2];
          const [hoursStr, minutesStr] = time.split(':');
          let hours = parseInt(hoursStr, 10);
          if (amPm === 'PM' && hours !== 12) hours += 12;
          if (amPm === 'AM' && hours === 12) hours = 0;
          
          now.setDate(now.getDate() + 1); // Valid for 1 day
          now.setHours(hours, parseInt(minutesStr, 10), 0, 0);
        } else {
          now.setDate(now.getDate() + 1);
        }
      } else if (duration.startsWith('Custom:')) {
        // Custom: 2024-05-20 1:00 PM to 2024-05-30 1:00 PM
        const toPartMatch = duration.match(/to\s+(\d{4}-\d{2}-\d{2})\s+(\d+):(\d+)\s+(AM|PM)/i);
        if (toPartMatch) {
          const dateStr = toPartMatch[1];
          let hrs = parseInt(toPartMatch[2], 10);
          const mins = parseInt(toPartMatch[3], 10);
          const ampm = toPartMatch[4].toUpperCase();
          if (ampm === 'PM' && hrs !== 12) hrs += 12;
          if (ampm === 'AM' && hrs === 12) hrs = 0;
          
          const dt = new Date(`${dateStr}T00:00:00`);
          dt.setHours(hrs, mins, 0, 0);
          now.setTime(dt.getTime());
        }
      } else if (duration === '1 Month') now.setMonth(now.getMonth() + 1);
      else if (duration === '3 Months') now.setMonth(now.getMonth() + 3);
      else if (duration === '6 Months') now.setMonth(now.getMonth() + 6);
      else if (duration === '1 Year') now.setFullYear(now.getFullYear() + 1);
      else if (duration === 'Lifetime') now.setFullYear(now.getFullYear() + 100);
      else {
        setError('Invalid duration format.');
        return;
      }

      if (now.getTime() < Date.now()) {
        setError('This activation code has already expired.');
        return;
      }

      updateSettings({
        activationCode: codeInput.trim(),
        activationExpiresAt: now.getTime(),
        planType: payload.p
      });
      setError('');
      handleBack();
    } catch (err) {
      setError('Invalid activation code.');
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl shadow-xl w-full max-w-md p-8 border border-gray-100 relative">
        <button
          onClick={handleBack}
          className="absolute top-6 left-6 text-gray-400 hover:text-gray-700 transition-colors"
          title="Back"
        >
          <ArrowLeft size={24} />
        </button>

        <div className="text-center mb-8">
          <div className="w-16 h-16 bg-red-100 text-red-600 rounded-full flex items-center justify-center mx-auto mb-4">
            <ShieldAlert size={32} />
          </div>
          <h1 className="text-2xl font-bold text-gray-900 mb-2">Activation Required</h1>
          <p className="text-gray-500">Your subscription has expired or is not activated. Please enter a valid activation code to continue.</p>
        </div>

        <div className="space-y-6">
          <div>
            <label className="block text-sm font-bold text-gray-700 mb-2">
              Activation Code
            </label>
            <textarea 
              value={codeInput}
              onChange={(e) => setCodeInput(e.target.value)}
              className={"w-full px-4 py-3.5 border rounded-2xl focus:ring-2 focus:ring-blue-500 outline-none transition-shadow text-gray-900 min-h-[100px] resize-none " + (error ? "border-red-300 bg-red-50" : "border-gray-200 bg-gray-50")}
              placeholder="Paste your activation code here..."
            />
            {error && <p className="text-red-500 text-sm font-medium mt-2">{error}</p>}
          </div>

          <button 
            onClick={handleActivate}
            className="w-full bg-[#111827] hover:bg-gray-800 text-white font-bold py-4 rounded-2xl transition-all shadow-lg active:scale-[0.98] flex items-center justify-center gap-2"
          >
            <Key size={20} />
            Activate App
          </button>
        </div>
        
        <div className="mt-8 text-center text-sm text-gray-400 font-medium">
          <p>Device ID: <span className="text-gray-900 font-mono tracking-wider ml-1">{localStorage.getItem('deviceId') || 'Generating...'}</span></p>
        </div>
      </div>
    </div>
  );
}
