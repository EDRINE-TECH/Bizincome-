import React, { useState } from 'react';
import { ShieldAlert, Key, ArrowLeft, EyeOff } from 'lucide-react';
import { useAppStore } from '../store/useStore';
import { useNavigate } from 'react-router-dom';

export function ActivationScreen({ onBack }: { onBack?: () => void }) {
  const [codeInput, setCodeInput] = useState('');
  const [error, setError] = useState('');
  const [showAdminPin, setShowAdminPin] = useState(false);
  const [adminPinInput, setAdminPinInput] = useState('');
  const [showAdminPassword, setShowAdminPassword] = useState(false);

  const [showForgotPin, setShowForgotPin] = useState(false);
  const [showNewPinForm, setShowNewPinForm] = useState(false);
  const [newAdminPin, setNewAdminPin] = useState('');
  const [showNewAdminPin, setShowNewAdminPin] = useState(true);
  
  const [forgotName, setForgotName] = useState('');
  const [forgotDate, setForgotDate] = useState('');
  const [forgotCompany, setForgotCompany] = useState('');
  const [forgotYear, setForgotYear] = useState('');
  const [forgotError, setForgotError] = useState('');
  
  const updateSettings = useAppStore(state => state.updateSettings);
  const updateAdminPin = useAppStore(state => state.updateAdminPin);
  const logout = useAppStore(state => state.logout);
  const verifyAdminPin = useAppStore(state => state.verifyAdminPin);
  const navigate = useNavigate();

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
    setAdminPinInput(newAdminPin);
  };

  const handleAdminAccess = (e: React.FormEvent) => {
    e.preventDefault();
    if (verifyAdminPin(adminPinInput)) {
      navigate('/admin');
    } else {
      setError('Incorrect Admin PIN');
      setShowAdminPin(false);
      setAdminPinInput('');
    }
  };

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
      
      if (payload.codeExp && Date.now() > payload.codeExp) {
        setError('This activation code has expired (30m limit). Please request a new one.');
        return;
      }

      if (payload.exp && Date.now() > payload.exp) {
        setError('The subscription duration for this code is already in the past.');
        return;
      }

      const currentBusinessId = useAppStore.getState().currentBusiness?.id;
      if (payload.bId && currentBusinessId) {
        if (payload.bId.trim().toUpperCase() !== currentBusinessId.trim().toUpperCase()) {
          setError('This activation code is for a different business. Code cannot be shared across businesses.');
          return;
        }
      }

      const expiresAt = payload.exp || 0;

      localStorage.setItem('biz_activation_code', codeInput.trim());
      localStorage.setItem('biz_activation_base_products', useAppStore.getState().products.filter(p => !p.isArchived).length.toString());
      updateSettings({
        activationCode: codeInput.trim(),
        activationExpiresAt: expiresAt,
        planType: payload.t || payload.p
      });
      setError('');
      handleBack();
    } catch (err) {
      setError('Invalid activation code.');
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4 relative">
      <button 
        onClick={() => { setShowAdminPin(true); setError(''); }}
        className="absolute top-6 right-6 text-gray-400 hover:text-blue-600 transition-colors bg-white p-2.5 rounded-xl shadow-sm border border-gray-100"
        title="Admin settings"
      >
        <ShieldAlert size={20} />
      </button>

      {showAdminPin && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 w-full max-w-sm shadow-xl relative animate-in fade-in zoom-in duration-200">
            <button 
              onClick={() => { setShowAdminPin(false); setAdminPinInput(''); }}
              className="absolute top-4 right-4 text-gray-400 hover:text-gray-600"
            >
              <EyeOff size={20} className="hidden" />
              <div className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-gray-100 text-xl leading-none">&times;</div>
            </button>
            <div className="w-12 h-12 bg-blue-50 text-blue-600 rounded-2xl flex items-center justify-center mb-4">
              <Key size={24} />
            </div>
            <h2 className="text-xl font-bold text-gray-900 mb-2">Admin Access</h2>
            <p className="text-gray-500 text-sm mb-6">Enter PIN to access activation settings</p>
            
            <form onSubmit={handleAdminAccess}>
              <input 
                type="password" 
                autoFocus
                value={adminPinInput}
                onChange={e => setAdminPinInput(e.target.value)}
                className="w-full bg-white border-2 border-gray-300 text-gray-900 rounded-xl px-4 py-3.5 text-center text-2xl tracking-[0.5em] outline-none focus:border-blue-600 focus:ring-4 focus:ring-blue-100 font-extrabold mb-4 placeholder:text-gray-400" 
                placeholder="••••••"
              />
              <button
                type="submit"
                className="w-full bg-[#1F66FF] hover:bg-blue-700 text-white font-bold py-3.5 rounded-xl shadow-lg shadow-blue-500/20 active:scale-[0.98] transition-all"
              >
                Access
              </button>
            </form>
          </div>
        </div>
      )}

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
              className={"w-full px-4 py-3.5 border-2 rounded-2xl focus:ring-4 focus:ring-blue-100 outline-none transition-shadow text-gray-900 font-semibold min-h-[100px] resize-none " + (error ? "border-red-500 bg-red-50/50" : "border-gray-300 bg-white focus:border-blue-600")}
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
      </div>
    </div>
  );
}
