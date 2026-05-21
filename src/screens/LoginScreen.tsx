import React, { useState } from 'react';
import { useAppStore } from '../store/useStore';
import { PinLock } from './PinLock';
import { UserCircle2, Shield, ArrowLeft, Eye, EyeOff } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { EmployeeLoginModal } from '../components/EmployeeLoginModal';
import { ActivationScreen } from './ActivationScreen';
import { ChangeMasterPinModal } from '../components/ChangeMasterPinModal';

export function LoginScreen() {
  const { users, businesses, login, verifyAdminPin, updateSettings } = useAppStore();
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [verifiedUserId, setVerifiedUserId] = useState<string | null>(null);
  const [error, setError] = useState(false);
  const [showActivation, setShowActivation] = useState(false);
  
  // Admin Login State
  const [showAdminAccess, setShowAdminAccess] = useState(false);
  const [showAdminPinModal, setShowAdminPinModal] = useState(false);
  const [adminPinInput, setAdminPinInput] = useState('');
  const [pinVisible, setPinVisible] = useState(false);
  const [adminError, setAdminError] = useState(false);

  const navigate = useNavigate();

  const handleAdminLogin = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (verifyAdminPin(adminPinInput)) {
      navigate('/admin');
    } else {
      setAdminError(true);
      setTimeout(() => setAdminError(false), 1000);
    }
  };

  const handleUnlock = (pin: string) => {
    if (!selectedUserId) return;
    const currentUsers = useAppStore.getState().users;
    const user = currentUsers.find(u => u.id === selectedUserId);
    if (!user || user.pin !== pin) {
      setError(true);
      setTimeout(() => setError(false), 1000);
      return;
    }
    setVerifiedUserId(selectedUserId);
  };

  const handleConfirmLogin = () => {
    if (!verifiedUserId) return;
    const user = users.find(u => u.id === verifiedUserId);
    if (!user) return;
    login(user.id, user.pin);
    navigate('/');
  };

  if (verifiedUserId) {
    const user = users.find(u => u.id === verifiedUserId);
    const business = user ? businesses.find(b => user.businessIds.includes(b.id)) : null;
    
    if (user && business) {
      return (
        <EmployeeLoginModal 
          user={user}
          business={business}
          onCancel={() => {
            setVerifiedUserId(null);
            setSelectedUserId(null);
          }}
          onConfirm={handleConfirmLogin}
        />
      );
    } else if (user) {
      // If no business found, just log them in directly
      handleConfirmLogin();
      return null;
    }
  }

  if (showAdminAccess) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        {showAdminPinModal && (
          <ChangeMasterPinModal onClose={() => setShowAdminPinModal(false)} />
        )}
        <div className="max-w-md w-full bg-white rounded-[2rem] p-8 shadow-sm border border-gray-100 animate-in fade-in zoom-in-95 duration-200">
          <button 
            onClick={() => {
              setShowAdminAccess(false);
              setAdminPinInput('');
              setAdminError(false);
            }} 
            className="mb-8 text-gray-500 hover:text-gray-900 transition-colors"
          >
            <ArrowLeft size={24} />
          </button>
          
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Admin Access</h1>
          <p className="text-gray-500 mb-8">Enter master PIN to generate activation codes.</p>
          
          <form onSubmit={handleAdminLogin}>
            <div className="relative mb-8">
              <input 
                type={pinVisible ? "text" : "password"} 
                className={"w-full px-6 py-4 rounded-2xl border text-center tracking-widest text-lg font-bold outline-none transition-all " + (adminError ? "border-red-500 text-red-500 bg-red-50 animate-shake" : "border-gray-200 bg-gray-50 focus:border-blue-500 focus:bg-white")}
                placeholder="• • • • • •"
                value={adminPinInput}
                onChange={(e) => setAdminPinInput(e.target.value)}
                maxLength={6}
                autoFocus
              />
              <button 
                type="button"
                onClick={() => setPinVisible(!pinVisible)}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 p-2"
              >
                {pinVisible ? <EyeOff size={20} /> : <Eye size={20} />}
              </button>
            </div>
            
            <button 
              type="submit"
              className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold text-lg py-4 rounded-2xl transition-all shadow-lg shadow-blue-500/20 active:scale-[0.98] mb-8"
            >
              Login
            </button>
            
            <div className="pt-8 border-t border-gray-100 text-center">
              <button 
                type="button" 
                onClick={() => setShowAdminPinModal(true)}
                className="text-xs font-bold text-gray-400 hover:text-gray-600 tracking-widest uppercase transition-colors"
              >
                Change Master PIN
              </button>
            </div>
          </form>
        </div>
      </div>
    );
  }

  if (selectedUserId) {
    const user = users.find(u => u.id === selectedUserId);
    if (!user) {
      setSelectedUserId(null);
      return null;
    }
    return (
      <PinLock 
        correctPin={user.pin} 
        onUnlock={(enteredPin) => handleUnlock(enteredPin)} 
        user={user}
        onBack={() => setSelectedUserId(null)}
      />
    );
  }

  if (showActivation) {
    return <ActivationScreen onBack={() => setShowActivation(false)} />;
  }

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4 relative">
      <button 
        onClick={() => setShowAdminAccess(true)}
        className="absolute top-6 right-6 p-3 bg-white text-gray-400 hover:text-blue-600 rounded-full shadow-sm border border-gray-100 hover:border-blue-200 transition-all"
        title="Admin Setup"
      >
        <Shield size={24} />
      </button>
      
      <div className="max-w-md w-full">
        <h1 className="text-3xl font-bold text-center text-gray-900 mb-8">Who is signing in?</h1>
        <div className="grid grid-cols-2 gap-4 mb-10">
          {users.map(u => (
            <button
              key={u.id}
              onClick={() => setSelectedUserId(u.id)}
              className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 hover:border-blue-500 hover:shadow-md transition-all flex flex-col items-center gap-3"
            >
              <div className="w-16 h-16 bg-blue-50 text-blue-600 rounded-full flex items-center justify-center">
                <UserCircle2 size={32} />
              </div>
              <div className="text-center">
                <p className="font-bold text-gray-900">{u.name}</p>
                <p className="text-xs text-gray-500 capitalize">{u.role}</p>
              </div>
            </button>
          ))}
        </div>
        
        <div className="text-center">
          <button 
            onClick={() => setShowActivation(true)}
            className="text-xs font-bold text-gray-400 hover:text-blue-500 transition-colors uppercase tracking-widest"
          >
            Activate App
          </button>
        </div>
      </div>
    </div>
  );
}
