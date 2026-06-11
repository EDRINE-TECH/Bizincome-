import React, { useState } from 'react';
import { useAppStore } from '../store/useStore';
import { CheckCircle2, ArrowRight, Building2, Store, Lock, Key, AlertCircle } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { verifyActivationCode } from '../lib/activation';
import { Footer } from '../components/Footer';

export function SetupScreen() {
  const { setupInitialData } = useAppStore();
  const [step, setStep] = useState(1);
  const navigate = useNavigate();

  // License Verification State
  const [activationCode, setActivationCode] = useState('');
  const [licenseError, setLicenseError] = useState('');

  // Business & Owner State
  const [businessName, setBusinessName] = useState('');
  const [ownerName, setOwnerName] = useState('');
  const [pin, setPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  
  // Optional but good for profile
  const [businessLocation, setBusinessLocation] = useState('');
  const [businessDistrict, setBusinessDistrict] = useState('');

  // Join existing
  const [setupMode, setSetupMode] = useState<'create' | 'join'>('create');
  const [joinBusinessId, setJoinBusinessId] = useState('');
  const [isJoining, setIsJoining] = useState(false);
  const [joinError, setJoinError] = useState('');

  const { joinBusiness } = useAppStore();

  const handleVerifyLicense = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activationCode.trim()) {
      setLicenseError('Please enter an activation code.');
      return;
    }
    
    // Simulate verification for now (since we use a simple crypto validation logic)
    const isValid = await verifyActivationCode(activationCode.trim());
    if (isValid) {
      localStorage.setItem('biz_activation_code', activationCode.trim());
      localStorage.setItem('biz_activation_base_products', useAppStore.getState().products.filter(p => !p.isArchived).length.toString());
      setStep(2);
    } else {
      setLicenseError('Invalid or expired activation code. Please contact Admin.');
    }
  };

  const handleSetup = (e: React.FormEvent) => {
    e.preventDefault();
    if (pin !== confirmPin) {
      alert("PINs do not match!");
      return;
    }
    if (pin.length !== 4) {
      alert("PIN must be exactly 4 digits.");
      return;
    }

    setupInitialData(
      ownerName.trim(), 
      pin, 
      businessName.trim(),
      businessLocation.trim(),
      businessDistrict.trim(),
       1000000 // default dummy capital
    );

    navigate('/');
  };

  const handleJoinBusiness = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!joinBusinessId.trim()) return;
    setIsJoining(true);
    setJoinError('');
    try {
      const success = await joinBusiness(joinBusinessId.trim());
      if (success) {
        navigate('/');
      } else {
        setJoinError('Could not find business with that ID or failed to sync.');
      }
    } catch (err) {
      setJoinError('Anerror occurred while joining.');
    } finally {
      setIsJoining(false);
    }
  };

  const currentYear = new Date().getFullYear();

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-white rounded-3xl shadow-xl border border-gray-100 p-8">
        
        <div className="text-center mb-8">
          <div className="w-16 h-16 bg-blue-100 text-blue-600 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <Store size={32} />
          </div>
          <h1 className="text-2xl font-bold text-gray-900">Retail & Pos Management</h1>
          <p className="text-gray-500 mt-2 text-sm">Empowering Local Businesses</p>
        </div>

        {step === 1 ? (
          <form onSubmit={handleVerifyLicense} className="space-y-6 animate-in slide-in-from-right-4">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">Activation Code</label>
              <div className="relative">
                <Key size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                <input
                  type="text"
                  required
                  value={activationCode}
                  onChange={(e) => {
                    setActivationCode(e.target.value);
                    setLicenseError('');
                  }}
                  className="w-full pl-10 pr-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none font-mono text-center tracking-widest uppercase"
                  placeholder="Paste code here"
                />
              </div>
              {licenseError && (
                <p className="text-red-500 text-sm mt-2 flex items-center">
                  <AlertCircle size={14} className="mr-1" /> {licenseError}
                </p>
              )}
            </div>

            <button
              type="submit"
              className="w-full bg-blue-600 hover:bg-blue-700 text-white font-medium py-3 rounded-xl transition-colors flex items-center justify-center"
            >
              Verify License <ArrowRight size={18} className="ml-2" />
            </button>
          </form>
        ) : (
          <div className="animate-in slide-in-from-right-4">
            <div className="bg-green-50 text-green-700 p-3 rounded-xl text-center text-sm font-semibold mb-6 flex items-center justify-center border border-green-100">
               <CheckCircle2 size={16} className="mr-2" /> License Verified
            </div>

            <div className="flex bg-gray-100 rounded-xl p-1 mb-8">
              <button 
                onClick={() => setSetupMode('create')}
                className={`flex-1 py-2 text-sm font-bold rounded-lg transition-all ${setupMode === 'create' ? 'bg-white shadow border border-gray-200 text-blue-600' : 'text-gray-500 hover:text-gray-900'}`}
              >
                Create New
              </button>
              <button 
                onClick={() => setSetupMode('join')}
                className={`flex-1 py-2 text-sm font-bold rounded-lg transition-all ${setupMode === 'join' ? 'bg-white shadow border border-gray-200 text-blue-600' : 'text-gray-500 hover:text-gray-900'}`}
              >
                Sync with Phone
              </button>
            </div>

            {setupMode === 'create' ? (
              <form onSubmit={handleSetup} className="space-y-5 animate-in fade-in">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Shop/Business Name *</label>
                  <div className="relative">
                    <Building2 size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                    <input
                      type="text"
                      required
                      value={businessName}
                      onChange={(e) => setBusinessName(e.target.value)}
                      className="w-full pl-10 pr-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none"
                      placeholder="e.g. My Supermarket"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">Town/City *</label>
                    <input
                      type="text"
                      required
                      value={businessDistrict}
                      onChange={(e) => setBusinessDistrict(e.target.value)}
                      className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none"
                      placeholder="e.g. Kampala"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">Specific Area</label>
                    <input
                      type="text"
                      value={businessLocation}
                      onChange={(e) => setBusinessLocation(e.target.value)}
                      className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none"
                      placeholder="e.g. Kyanja"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Your Name (Owner) *</label>
                  <input
                    type="text"
                    required
                    value={ownerName}
                    onChange={(e) => setOwnerName(e.target.value)}
                    className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none"
                    placeholder="Manager/Owner Name"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                   <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">Set 4-Digit PIN *</label>
                    <div className="relative">
                      <Lock size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                      <input
                        type="password"
                        required
                        maxLength={4}
                        pattern="\d{4}"
                        value={pin}
                        onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))}
                        className="w-full pl-10 pr-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none text-2xl tracking-widest font-mono font-bold text-center"
                        placeholder="••••"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">Confirm PIN *</label>
                    <input
                      type="password"
                      required
                      maxLength={4}
                      pattern="\d{4}"
                      value={confirmPin}
                      onChange={(e) => setConfirmPin(e.target.value.replace(/\D/g, ''))}
                      className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none text-2xl tracking-widest font-mono font-bold text-center"
                      placeholder="••••"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full bg-blue-600 hover:bg-blue-700 text-white font-medium py-4 rounded-xl transition-colors mt-6 flex justify-center items-center"
                >
                  Finish Setup & Launch <ArrowRight size={18} className="ml-2" />
                </button>
              </form>
            ) : (
              <form onSubmit={handleJoinBusiness} className="space-y-6 animate-in fade-in">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Business ID</label>
                  <p className="text-xs text-gray-500 mb-3">Copy your Business ID from the Settings page on your main phone and paste it here.</p>
                  <div className="relative">
                    <Store size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                    <input
                      type="text"
                      required
                      value={joinBusinessId}
                      onChange={(e) => {
                        setJoinBusinessId(e.target.value);
                        setJoinError('');
                      }}
                      className="w-full pl-10 pr-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none font-mono tracking-widest text-sm"
                      placeholder="Enter Business ID"
                    />
                  </div>
                  {joinError && (
                    <p className="text-red-500 text-sm mt-2 flex items-center">
                      <AlertCircle size={14} className="mr-1" /> {joinError}
                    </p>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={isJoining || !joinBusinessId.trim()}
                  className="w-full bg-blue-600 hover:bg-blue-700 disabled:opacity-50 disabled:hover:bg-blue-600 text-white font-medium py-4 rounded-xl transition-colors flex items-center justify-center mt-6"
                >
                  {isJoining ? 'Finding & Syncing...' : 'Sync Device'} 
                  {!isJoining && <ArrowRight size={18} className="ml-2" />}
                </button>
              </form>
            )}
          </div>
        )}
        <Footer />
      </div>
    </div>
  );
}
