import React, { useState, useEffect } from "react";
import { useAppStore } from "../store/useStore";
import { PinLock } from "./PinLock";
import { UserCircle2, Shield, ArrowLeft, Eye, EyeOff, Building2, X } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { EmployeeLoginModal } from "../components/EmployeeLoginModal";
import { ActivationScreen } from "./ActivationScreen";
import { ChangeMasterPinModal } from "../components/ChangeMasterPinModal";
import { verifyPin } from "../lib/auth";

export function LoginScreen() {
  const { users, businesses, login, verifyAdminPin, updateSettings, addBusiness, addUser, resetData, joinBusiness } =
    useAppStore();
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [verifiedUserId, setVerifiedUserId] = useState<string | null>(null);
  const [verifiedUserPin, setVerifiedUserPin] = useState<string | null>(null);
  const [error, setError] = useState(false);
  const [showActivation, setShowActivation] = useState(false);
  const [showNewBusiness, setShowNewBusiness] = useState(false);
  const [targetBusinessId, setTargetBusinessId] = useState<string | null>(null);
  const [showJoinBusiness, setShowJoinBusiness] = useState(false);
  const [codeGenerated, setCodeGenerated] = useState(false);
  const [copied, setCopied] = useState(false);
  const [existingActivationCode, setExistingActivationCode] = useState('');
  const [existingActivationError, setExistingActivationError] = useState('');
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const [showLinkEmployee, setShowLinkEmployee] = useState(false);
  const [employeeBusinessId, setEmployeeBusinessId] = useState('');
  const [linkingError, setLinkingError] = useState('');
  const [isLinking, setIsLinking] = useState(false);

  const [businessForm, setBusinessForm] = useState(() => {
    const saved = localStorage.getItem('newBusinessFormDraft');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch(e) {}
    }
    return { name: '', location: '', district: '', phone: '', ownerName: '', activationCode: '' };
  });

  useEffect(() => {
    localStorage.setItem('newBusinessFormDraft', JSON.stringify(businessForm));
  }, [businessForm]);

  const [pendingActivation, setPendingActivation] = useState<{ bId: string, payload: any, newBizId: string, expTimestamp: number } | null>(null);
  
  const handleActivateApp = () => {
    if (!businessForm.ownerName.trim()) {
      alert("Please enter the owner's name");
      return;
    }
    if (!businessForm.activationCode) {
      alert("Please paste the activation code");
      return;
    }

    try {
      const decoded = atob(businessForm.activationCode.trim());
      const payload = JSON.parse(decoded);

      const bId = payload.bId;
      if (!bId) {
        alert("Invalid activation code (no business ID found)");
        return;
      }

      // 1. Calculate Expiry
      let expTimestamp = payload.exp;
      
      if (!expTimestamp) {
        // Fallback for older codes without .exp
        const duration = payload.t as string;
        const ts = payload.ts as number;
        const now = new Date(ts);
        if (duration.startsWith('Daily')) {
          const parts = duration.split(' ');
          if (parts.length >= 3) {
            const time = parts[1];
            const amPm = parts[2];
            const [hoursStr, minutesStr] = time.split(':');
            let hours = parseInt(hoursStr, 10);
            if (amPm === 'PM' && hours !== 12) hours += 12;
            if (amPm === 'AM' && hours === 12) hours = 0;
            now.setDate(now.getDate() + 1);
            now.setHours(hours, parseInt(minutesStr, 10), 0, 0);
          } else {
            now.setDate(now.getDate() + 1);
          }
        } else if (duration.startsWith('Custom:')) {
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
          alert("Invalid duration format.");
          return;
        }
        expTimestamp = now.getTime();
      }

      if (expTimestamp < Date.now()) {
        alert("This activation code has already expired.");
        return;
      }

      // Hide the form, and set pending activation to show PIN setup
      setShowNewBusiness(false);
      setPendingActivation({ bId, payload, newBizId: bId, expTimestamp });
    } catch(e) {
      alert("Invalid activation code format.");
    }
  };

  // Admin Login State
  const [showAdminAccess, setShowAdminAccess] = useState(false);
  const [showAdminPinModal, setShowAdminPinModal] = useState(false);
  const [adminPinInput, setAdminPinInput] = useState("");

  const [createdBusinessCode, setCreatedBusinessCode] = useState<string | null>(null);
  const [isCopied, setIsCopied] = useState(false);
  const [pinVisible, setPinVisible] = useState(false);
  const [adminError, setAdminError] = useState(false);

  const navigate = useNavigate();

  const handleAdminLogin = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (verifyAdminPin(adminPinInput)) {
      navigate("/admin");
    } else {
      setAdminError(true);
      setTimeout(() => setAdminError(false), 1000);
    }
  };

  const handleUnlock = (pin: string) => {
    if (!selectedUserId) return false;
    const currentUsers = useAppStore.getState().users;
    const user = currentUsers.find((u) => u.id === selectedUserId);
    if (!user) return false;

    let isValid = false;
    if (
      user.pin.startsWith("$2a$") ||
      user.pin.startsWith("$2b$") ||
      user.pin.startsWith("$2y$")
    ) {
      isValid = verifyPin(pin, user.pin);
    } else {
      isValid = user.pin === pin;
    }

    if (!isValid) {
      setError(true);
      setTimeout(() => setError(false), 1000);
      return false;
    }
    setVerifiedUserId(selectedUserId);
    setVerifiedUserPin(pin);
    return true;
  };

  const handleConfirmLogin = () => {
    if (!verifiedUserId || !verifiedUserPin) return;
    const user = users.find((u) => u.id === verifiedUserId);
    if (!user) return;
    login(user.id, verifiedUserPin, targetBusinessId || undefined);
    navigate("/");
  };

  if (pendingActivation) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white rounded-[2rem] p-8 shadow-sm border border-gray-100 animate-in fade-in zoom-in-95 duration-200 text-center">
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Create New PIN</h2>
          <p className="text-gray-500 mb-8">Set a 4-digit PIN for {businessForm.ownerName}</p>
          
          <div className="flex justify-center mb-8">
            <div className="flex space-x-4">
              {[0, 1, 2, 3].map((i) => (
                <div
                  key={i}
                  className={`w-4 h-4 rounded-full transition-all duration-300 ${
                    adminPinInput.length > i ? 'bg-blue-600 scale-110' : 'bg-gray-200'
                  }`}
                />
              ))}
            </div>
          </div>

          <div className="grid grid-cols-3 gap-4 mb-8 max-w-[280px] mx-auto">
            {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((num) => (
              <button
                key={num}
                onClick={() => {
                  if (adminPinInput.length < 4) {
                    const newPin = adminPinInput + num.toString();
                    setAdminPinInput(newPin);
                    
                    if (newPin.length === 4) {
                      // Finalize Activation
                      const { bId, payload, expTimestamp } = pendingActivation;
                      
                      const newOwnerId = `OWN-${Math.random().toString(36).substring(2, 8).toUpperCase()}`;
                      
                      const finalOwnerId = addUser({
                       id: newOwnerId,
                       name: businessForm.ownerName,
                       role: 'owner',
                       pin: newPin,
                       businessIds: [bId]
                      } as any);

                      const newBizId = addBusiness({
                        id: bId,
                        name: payload.s || businessForm.name || 'Activated Business',
                        location: payload.l || businessForm.location || '',
                        district: payload.c || businessForm.district || '',
                        phone: businessForm.phone,
                        ownerId: finalOwnerId
                      });

                      if (newBizId) {
                        localStorage.setItem('biz_activation_code', businessForm.activationCode.trim());
                        localStorage.setItem('biz_activation_base_products', (payload.np === 'Unlimited' ? '999999' : String(payload.np || 0)));
                        
                        useAppStore.getState().setCurrentBusiness(newBizId);

                        updateSettings({
                          activationCode: businessForm.activationCode.trim(),
                          activationExpiresAt: expTimestamp
                        });

                        setBusinessForm({ name: '', location: '', district: '', phone: '', ownerName: '', activationCode: '' });
                        sessionStorage.removeItem('newBusinessFormDraft');
                        
                        setPendingActivation(null);
                        
                        // We generated a new user and pin, so we can directly log them in bypassing the PIN lock for the first time
                        // Or we can just set them as selected and let them type the pin they just created.
                        setTargetBusinessId(newBizId);
                        setSelectedUserId(finalOwnerId);
                        
                        alert("App Activated Successfully for New Business! Please re-enter the PIN you just created.");
                      }
                    }
                  }
                }}
                className="w-16 h-16 rounded-full bg-gray-50 hover:bg-gray-100 text-gray-900 text-2xl font-semibold flex items-center justify-center transition-colors active:bg-gray-200 mx-auto"
              >
                {num}
              </button>
            ))}
            <div className="col-start-2">
              <button
                onClick={() => {
                  if (adminPinInput.length < 4) {
                    const newPin = adminPinInput + '0';
                    setAdminPinInput(newPin);
                    
                    if (newPin.length === 4) {
                      // Finalize Activation
                      const { bId, payload, expTimestamp } = pendingActivation;
                      
                      const newOwnerId = `OWN-${Math.random().toString(36).substring(2, 8).toUpperCase()}`;
                      
                      const finalOwnerId = addUser({
                       id: newOwnerId,
                       name: businessForm.ownerName,
                       role: 'owner',
                       pin: newPin,
                       businessIds: [bId]
                      } as any);

                      const newBizId = addBusiness({
                        id: bId,
                        name: payload.s || businessForm.name || 'Activated Business',
                        location: payload.l || businessForm.location || '',
                        district: payload.c || businessForm.district || '',
                        phone: businessForm.phone,
                        ownerId: finalOwnerId
                      });

                      if (newBizId) {
                        localStorage.setItem('biz_activation_code', businessForm.activationCode.trim());
                        localStorage.setItem('biz_activation_base_products', (payload.np === 'Unlimited' ? '999999' : String(payload.np || 0)));
                        
                        useAppStore.getState().setCurrentBusiness(newBizId);

                        updateSettings({
                          activationCode: businessForm.activationCode.trim(),
                          activationExpiresAt: expTimestamp
                        });

                        setBusinessForm({ name: '', location: '', district: '', phone: '', ownerName: '', activationCode: '' });
                        localStorage.removeItem('newBusinessFormDraft');
                        
                        setPendingActivation(null);
                        
                        setTargetBusinessId(newBizId);
                        setSelectedUserId(finalOwnerId);
                        
                        alert("App Activated Successfully for New Business! Please re-enter the PIN you just created.");
                      }
                    }
                  }
                }}
                className="w-16 h-16 rounded-full bg-gray-50 hover:bg-gray-100 text-gray-900 text-2xl font-semibold flex items-center justify-center transition-colors active:bg-gray-200 mx-auto"
              >
                0
              </button>
            </div>
            <div>
              <button
                onClick={() => setAdminPinInput(prev => prev.slice(0, -1))}
                className="w-16 h-16 rounded-full bg-red-50 text-red-500 hover:bg-red-100 text-sm font-semibold flex items-center justify-center transition-colors active:bg-red-200 mx-auto"
              >
                DEL
              </button>
            </div>
          </div>
          
          <button
            onClick={() => {
              setPendingActivation(null);
              setAdminPinInput('');
              setShowNewBusiness(true);
            }}
            className="text-gray-400 hover:text-gray-600 font-medium"
          >
            Cancel
          </button>
        </div>
      </div>
    );
  }

  if (verifiedUserId) {
    const user = users.find((u) => u.id === verifiedUserId);
    const business = user
      ? businesses.find((b) => targetBusinessId ? b.id === targetBusinessId : (user.businessIds || []).includes(b.id))
      : null;

    if (user && business) {
      return (
        <EmployeeLoginModal
          user={user}
          business={business}
          onCancel={() => {
            setVerifiedUserId(null);
            setVerifiedUserPin(null);
            setSelectedUserId(null);
            setTargetBusinessId(null);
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
              setAdminPinInput("");
              setAdminError(false);
            }}
            className="mb-8 text-gray-500 hover:text-gray-900 transition-colors"
          >
            <ArrowLeft size={24} />
          </button>

          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            Admin Access
          </h1>
          <p className="text-gray-500 mb-8">
            Enter master PIN to generate activation codes.
          </p>

          <form onSubmit={handleAdminLogin}>
            <div className="relative mb-8">
              <input
                type={pinVisible ? "text" : "password"}
                className={
                  "w-full px-6 py-4 rounded-2xl border text-center tracking-widest text-lg font-bold outline-none transition-all " +
                  (adminError
                    ? "border-red-500 text-red-500 bg-red-50 animate-shake"
                    : "border-gray-200 bg-gray-50 focus:border-blue-500 focus:bg-white")
                }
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
    const user = users.find((u) => u.id === selectedUserId);
    if (!user) {
      setTimeout(() => setSelectedUserId(null), 0);
      return null;
    }
    return (
      <PinLock
        onUnlock={(enteredPin) => handleUnlock(enteredPin)}
        user={user}
        onBack={() => { setSelectedUserId(null); setTargetBusinessId(null); }}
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
        {users.length > 0 ? (
          <>
            <h1 className="text-3xl font-bold text-center text-gray-900 mb-8">
              Who is signing in?
            </h1>
            <div className="grid grid-cols-2 gap-4 mb-10">
              {Array.from(new Map(users.map(u => [u.id, u])).values()).map((u) => (
                <div key={u.id} className="relative group">
                  <button
                    onClick={() => setSelectedUserId(u.id)}
                    className="w-full bg-white p-6 rounded-2xl shadow-sm border border-gray-100 hover:border-blue-500 hover:shadow-md transition-all flex flex-col items-center gap-3"
                  >
                    <div className="w-16 h-16 bg-blue-50 text-blue-600 rounded-full flex items-center justify-center">
                      <UserCircle2 size={32} />
                    </div>
                    <div className="text-center">
                      <p className="font-bold text-gray-900">{u.name}</p>
                      <p className="text-xs text-gray-500 capitalize">{u.role}</p>
                      {u.businessIds && u.businessIds.length > 0 && (
                        <p className="text-[10px] text-gray-400 mt-1 max-w-[120px] truncate">
                          {businesses.find(b => b.id === u.businessIds[0])?.name || 'Unknown Business'}
                        </p>
                      )}
                    </div>
                  </button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      if (window.confirm(`Are you sure you want to remove ${u.name} from this device?`)) {
                        useAppStore.setState(state => ({
                          users: state.users.filter(x => x.id !== u.id)
                        }));
                      }
                    }}
                    className="absolute -top-2 -right-2 bg-white text-gray-400 hover:text-red-500 rounded-full p-1.5 shadow-sm border border-gray-100 opacity-0 group-hover:opacity-100 transition-opacity"
                    title="Remove Account"
                  >
                    <X size={14} />
                  </button>
                </div>
              ))}
            </div>
            
            <div className="text-center pb-8">
              <button 
                onClick={() => setShowResetConfirm(true)} 
                className="text-red-400 hover:text-red-600 text-sm font-bold transition-colors underline"
              >
                Reset All App Data
              </button>
            </div>
            
            {showResetConfirm && (
              <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
                <div className="bg-white rounded-[2rem] w-full max-w-sm p-6 shadow-xl animate-in fade-in zoom-in-95">
                  <h2 className="text-xl font-bold text-gray-900 mb-2">Reset All Data?</h2>
                  <p className="text-gray-500 mb-6">Are you sure you want to completely wipe all accounts, businesses, and app data and start fresh? This cannot be undone.</p>
                  <div className="flex gap-3">
                    <button 
                      onClick={() => setShowResetConfirm(false)}
                      className="flex-1 px-4 py-3 bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold rounded-xl transition-colors"
                    >
                      Cancel
                    </button>
                    <button 
                      onClick={() => {
                        try {
                          localStorage.clear();
                          sessionStorage.clear();
                          resetData();
                          if (useAppStore.persist && typeof useAppStore.persist.clearStorage === 'function') {
                            useAppStore.persist.clearStorage();
                          }
                        } catch (e) {
                          console.error(e);
                        }
                        window.location.href = '/';
                      }}
                      className="flex-1 px-4 py-3 bg-red-500 hover:bg-red-600 text-white font-bold rounded-xl transition-colors"
                    >
                      Yes, Reset
                    </button>
                  </div>
                </div>
              </div>
            )}
          </>
        ) : (
          <div className="text-center mb-10 bg-white p-8 rounded-3xl shadow-sm border border-gray-100">
            <div className="w-20 h-20 bg-blue-50 text-blue-600 rounded-full flex items-center justify-center mx-auto mb-6">
              <Building2 size={40} />
            </div>
            <h1 className="text-3xl font-bold text-gray-900 mb-4">
              Welcome to BizIncome
            </h1>
            <p className="text-gray-500 mb-6">
              To get started, please setup your new business profile and activate the app.
            </p>
            <button
              onClick={() => setShowNewBusiness(true)}
              className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-4 px-8 rounded-xl shadow-lg shadow-blue-500/20 active:scale-[0.98] transition-all flex items-center justify-center mx-auto gap-2 w-full"
            >
              <Building2 size={20} />
              Setup New Business
            </button>
            <button
              onClick={() => setShowJoinBusiness(true)}
              className="mt-4 bg-white hover:bg-gray-50 border-2 border-blue-600 text-blue-600 font-bold py-4 px-8 rounded-xl active:scale-[0.98] transition-all flex items-center justify-center mx-auto gap-2 w-full"
            >
              <Building2 size={20} />
              Activate existing business
            </button>
            <button
              onClick={() => setShowLinkEmployee(true)}
              className="mt-4 bg-white hover:bg-gray-50 border-2 border-green-600 text-green-600 font-bold py-4 px-8 rounded-xl active:scale-[0.98] transition-all flex items-center justify-center mx-auto gap-2 w-full"
            >
              <UserCircle2 size={20} />
              Link Employee Device (Business ID)
            </button>
          </div>
        )}

        <div className="text-center flex flex-col items-center justify-center gap-4">
          {users.length > 0 && (
            <>
              <button
                onClick={() => setShowJoinBusiness(true)}
                className="text-xs font-bold text-gray-400 hover:text-blue-500 transition-colors uppercase tracking-widest flex items-center gap-1"
              >
                <Building2 size={12} />
                Activate existing business
              </button>
              <button
                onClick={() => setShowNewBusiness(true)}
                className="text-xs font-bold text-gray-400 hover:text-blue-500 transition-colors uppercase tracking-widest flex items-center gap-1"
              >
                <Building2 size={12} />
                New Business
              </button>
              <button
                onClick={() => setShowLinkEmployee(true)}
                className="text-xs font-bold text-gray-400 hover:text-green-500 transition-colors uppercase tracking-widest flex items-center gap-1"
              >
                <UserCircle2 size={12} />
                Link Employee Device
              </button>
            </>
          )}
        </div>
      </div>

      {showLinkEmployee && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
          <div className="bg-white rounded-[2rem] w-full max-w-md p-8 shadow-xl animate-in fade-in zoom-in-95">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-xl font-bold text-gray-900">Link Employee Device</h2>
              <button 
                onClick={() => {
                  setShowLinkEmployee(false);
                  setEmployeeBusinessId('');
                  setLinkingError('');
                }}
                className="p-2 text-gray-400 hover:text-gray-600 rounded-full hover:bg-gray-100 transition-colors"
              >
                <X size={20} />
              </button>
            </div>
            
            <p className="text-gray-500 mb-6 text-sm">
              Paste the <span className="font-bold text-gray-700">Business ID</span> shared by your administrator to sync this device with the business.
            </p>

            <label className="block text-[11px] font-bold text-gray-500 uppercase tracking-widest mb-2">PASTE BUSINESS ID HERE</label>
            <input 
              type="text" 
              className="w-full bg-blue-50/30 border border-gray-200 rounded-xl px-4 py-3.5 text-[15px] outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 font-bold tracking-widest text-[#1F66FF] mb-2" 
              value={employeeBusinessId} 
              onChange={e => {
                setEmployeeBusinessId(e.target.value);
                setLinkingError('');
              }}
              placeholder="e.g. fd23-8cba-..."
            />
            {linkingError && (
              <p className="text-red-500 text-xs font-bold mb-4">{linkingError}</p>
            )}

            <button
              onClick={async () => {
                if (!employeeBusinessId.trim()) {
                  setLinkingError('Please paste a Business ID first.');
                  return;
                }
                setIsLinking(true);
                setLinkingError('');
                try {
                  const result = await joinBusiness(employeeBusinessId.trim());
                  if (result.success) {
                     alert("Device successfully linked! You can now select your employee account.");
                     setShowLinkEmployee(false);
                     setEmployeeBusinessId('');
                  } else {
                     setLinkingError(result.error || "Failed to join this business.");
                  }
                } catch(e) {
                  setLinkingError("Error syncing business data.");
                } finally {
                  setIsLinking(false);
                }
              }}
              disabled={isLinking}
              className="w-full mt-4 bg-green-500 hover:bg-green-600 text-white font-bold py-4 rounded-xl shadow-lg shadow-green-500/20 active:scale-[0.98] transition-all disabled:opacity-70 flex justify-center items-center"
            >
              {isLinking ? (
                <span className="flex items-center gap-2">
                  <div className="w-5 h-5 border-2 border-white border-t-transparent flex-shrink-0 animate-spin rounded-full"></div>
                  Syncing...
                </span>
              ) : 'Sync & Link Device'}
            </button>
          </div>
        </div>
      )}

      {showJoinBusiness && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
          <div className="bg-white rounded-[2rem] w-full max-w-md p-6 max-h-[90vh] overflow-y-auto animate-in fade-in zoom-in-95">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-xl font-bold text-gray-900">Activate Existing Business</h2>
              <button 
                onClick={() => {
                  setShowJoinBusiness(false);
                  setCodeGenerated(false);
                  setCopied(false);
                }}
                className="p-2 text-gray-400 hover:text-gray-600 rounded-full hover:bg-gray-100 transition-colors"
              >
                <X size={20} />
              </button>
            </div>

            <div className="space-y-4">
              {!codeGenerated ? (
                <>
                  <p className="text-gray-600 text-sm mb-2">Click below to generate your business code. Send this code to the admin to get an activation code.</p>
                  <button 
                    onClick={() => setCodeGenerated(true)}
                    className="w-full bg-[#1F66FF] hover:bg-blue-700 text-white font-bold py-4 rounded-xl shadow-lg shadow-blue-500/20 active:scale-[0.98] transition-all"
                  >
                    Generate existing business code
                  </button>
                </>
              ) : (
                <div className="text-center space-y-4">
                  <p className="text-gray-600 text-sm mb-2">Your Business Code:</p>
                  <div className="bg-gray-100 rounded-xl p-4 mb-4">
                    <p className="text-2xl font-mono font-bold tracking-widest text-gray-900">
                      {businesses.length > 0 ? businesses[0].id : 'NO-BUSINESS'}
                    </p>
                  </div>
                  <button 
                    onClick={() => {
                      navigator.clipboard.writeText(businesses.length > 0 ? businesses[0].id : '');
                      setCopied(true);
                      setTimeout(() => setCopied(false), 2000);
                    }}
                    className={`w-full text-white font-bold py-4 rounded-xl shadow-lg active:scale-[0.98] transition-all ${
                      copied 
                        ? 'bg-green-500 hover:bg-green-600 shadow-green-500/20' 
                        : 'bg-[#1F66FF] hover:bg-blue-700 shadow-blue-500/20'
                    }`}
                  >
                    {copied ? 'Code copied!' : 'Copy'}
                  </button>
                </div>
              )}

              <div className="border-t border-gray-100 pt-6 mt-6">
                <label className="block text-[11px] font-bold text-gray-500 uppercase tracking-widest mb-2">PASTE ACTIVATION CODE</label>
                <input 
                  type="text" 
                  className="w-full bg-blue-50/30 border border-gray-200 rounded-xl px-4 py-3.5 text-[15px] outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 font-bold tracking-widest text-[#1F66FF] mb-2" 
                  value={existingActivationCode} 
                  onChange={e => {
                    setExistingActivationCode(e.target.value);
                    setExistingActivationError('');
                  }}
                  placeholder="Paste activation code from admin"
                />
                {existingActivationError && (
                  <p className="text-red-500 text-xs font-bold mb-4">{existingActivationError}</p>
                )}
                <button 
                  onClick={() => {
                     if (!existingActivationCode.trim()) {
                       setExistingActivationError('Please paste an activation code');
                       return;
                     }
                     try {
                       const decoded = atob(existingActivationCode.trim());
                       const payload = JSON.parse(decoded);
                       
                       if (payload && payload.bId) {
                         const existingBiz = businesses.find(b => b.id.toUpperCase() === payload.bId.toUpperCase());
                         if (existingBiz) {
                           localStorage.setItem('biz_activation_code', existingActivationCode.trim());
                           localStorage.setItem('biz_activation_base_products', (payload.np === 'Unlimited' ? '999999' : String(payload.np || 0)));
                           
                           useAppStore.getState().setCurrentBusiness(existingBiz.id);
                           
                           let expTimestamp = payload.exp;
                           if (!expTimestamp) {
                             const duration = payload.t as string;
                             const ts = payload.ts as number;
                             const now = new Date(ts);
                             if (duration.startsWith('Daily')) {
                               const parts = duration.split(' ');
                               if (parts.length >= 3) {
                                 const time = parts[1];
                                 const amPm = parts[2];
                                 const [hoursStr, minutesStr] = time.split(':');
                                 let hours = parseInt(hoursStr, 10);
                                 if (amPm === 'PM' && hours !== 12) hours += 12;
                                 if (amPm === 'AM' && hours === 12) hours = 0;
                                 now.setDate(now.getDate() + 1);
                                 now.setHours(hours, parseInt(minutesStr, 10), 0, 0);
                               } else {
                                 now.setDate(now.getDate() + 1);
                               }
                             } else if (duration.startsWith('Custom:')) {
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
                             expTimestamp = now.getTime();
                           }

                           updateSettings({
                             activationCode: existingActivationCode.trim(),
                             activationExpiresAt: expTimestamp
                           });
                           
                           alert('Business activated successfully!');
                           setShowJoinBusiness(false);
                           setExistingActivationCode('');
                         } else {
                           setExistingActivationError('This activation code is not for your existing business.');
                         }
                       } else {
                         setExistingActivationError('Invalid activation code format.');
                       }
                     } catch (err) {
                       setExistingActivationError('Invalid activation code.');
                     }
                  }}
                  className="w-full bg-green-500 hover:bg-green-600 text-white font-bold py-4 rounded-xl shadow-lg shadow-green-500/20 active:scale-[0.98] transition-all"
                >
                  Activate Business
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {showNewBusiness && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
          <div className="bg-white rounded-[2rem] w-full max-w-md p-6 max-h-[90vh] overflow-y-auto animate-in fade-in zoom-in-95">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-xl font-bold text-gray-900">{createdBusinessCode ? 'Business Created' : 'New Business'}</h2>
              <button 
                onClick={() => {
                  setShowNewBusiness(false);
                  setCreatedBusinessCode(null);
                  setIsCopied(false);
                }}
                className="p-2 text-gray-400 hover:text-gray-600 rounded-full hover:bg-gray-100 transition-colors"
              >
                <X size={20} />
              </button>
            </div>

            {createdBusinessCode ? (
              <div className="text-center py-6">
                <div className="w-16 h-16 bg-green-100 text-green-500 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Shield size={32} />
                </div>
                <h3 className="text-lg font-bold text-gray-900 mb-2">Business Profile Created!</h3>
                <p className="text-sm text-gray-500 mb-6">Here is your unique business code. Please copy and save it securely.</p>
                
                <div className="bg-gray-50 p-4 border border-gray-200 rounded-xl mb-6">
                  <div className="text-3xl font-black tracking-widest text-[#1F66FF] mb-3">{createdBusinessCode}</div>
                  <button 
                    onClick={() => {
                      navigator.clipboard.writeText(createdBusinessCode);
                      setIsCopied(true);
                      setTimeout(() => setIsCopied(false), 3000);
                    }}
                    className={`px-6 py-2.5 rounded-lg text-sm font-bold transition-colors ${isCopied ? 'bg-green-500 text-white' : 'bg-white text-gray-700 border border-gray-300 hover:bg-gray-50'}`}
                  >
                    {isCopied ? 'Copied!' : 'Copy Code'}
                  </button>
                </div>

                <button 
                  onClick={() => {
                    setShowNewBusiness(false);
                    setCreatedBusinessCode(null);
                    setIsCopied(false);
                  }}
                  className="w-full bg-[#1F66FF] hover:bg-blue-700 text-white font-bold py-4 rounded-xl shadow-lg shadow-blue-500/20 active:scale-[0.98] transition-all"
                >
                  Done
                </button>
              </div>
            ) : (
            <form onSubmit={(e) => {
              e.preventDefault();
              if (!businessForm.ownerName.trim()) {
                alert('Please enter an owner name');
                return;
              }
              if (!businessForm.name.trim()) {
                alert('Please enter a business name');
                return;
              }
              
              // Generate the business code locally. Do NOT save to store yet.
              const prefix = businessForm.name.replace(/[^a-zA-Z0-9]/g, '').substring(0, 3).toUpperCase();
              const randStr = Math.random().toString(36).substring(2, 8).toUpperCase();
              const newBizId = (prefix + randStr).substring(0, 8).padEnd(8, 'X');
              
              setCreatedBusinessCode(newBizId);
            }} className="space-y-4">
              
              <div>
                <label className="block text-[11px] font-bold text-gray-500 uppercase tracking-widest mb-2">OWNER NAME</label>
                <input 
                  type="text" 
                  required 
                  className="w-full bg-white border border-gray-200 rounded-xl px-4 py-3.5 text-[15px] outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 font-medium" 
                  value={businessForm.ownerName} 
                  onChange={e => setBusinessForm({...businessForm, ownerName: e.target.value})} 
                  placeholder="Enter owner's full name"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-gray-500 uppercase tracking-widest mb-2">BUSINESS NAME</label>
                <input type="text" required className="w-full bg-white border border-gray-200 rounded-xl px-4 py-3.5 text-[15px] outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 font-medium" value={businessForm.name} onChange={e => setBusinessForm({...businessForm, name: e.target.value})} />
              </div>
              
              <div>
                <label className="block text-[11px] font-bold text-gray-500 uppercase tracking-widest mb-2">LOCATION</label>
                <input type="text" className="w-full bg-white border border-gray-200 rounded-xl px-4 py-3.5 text-[15px] outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 font-medium" value={businessForm.location} onChange={e => setBusinessForm({...businessForm, location: e.target.value})} />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-gray-500 uppercase tracking-widest mb-2">DISTRICT/CITY/AREA</label>
                <input type="text" className="w-full bg-white border border-gray-200 rounded-xl px-4 py-3.5 text-[15px] outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 font-medium" value={businessForm.district} onChange={e => setBusinessForm({...businessForm, district: e.target.value})} />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-gray-500 uppercase tracking-widest mb-2">CONTACT NUMBER</label>
                <div className="flex shadow-sm rounded-xl">
                  <span className="inline-flex items-center px-4 rounded-l-xl border border-r-0 border-gray-200 bg-gray-50 text-gray-500 sm:text-sm font-bold">
                    +256
                  </span>
                  <input type="tel" maxLength={10} className="flex-1 w-full bg-white border border-gray-200 rounded-r-xl px-4 py-3.5 text-[15px] outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 font-medium" value={businessForm.phone} onChange={e => setBusinessForm({...businessForm, phone: e.target.value})} />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-gray-500 uppercase tracking-widest mb-2">NEW ACCOUNT ACTIVATION CODE</label>
                <div className="relative">
                  <div className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400">
                    <Shield size={20} />
                  </div>
                  <input type="text" className="w-full bg-blue-50/30 border border-gray-200 rounded-xl pl-11 pr-4 py-3.5 text-[15px] outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 font-bold tracking-widest text-[#1F66FF]" value={businessForm.activationCode} onChange={e => {
                    const val = e.target.value;
                    let newForm = { ...businessForm, activationCode: val };
                    try {
                      const decoded = atob(val.trim());
                      const payload = JSON.parse(decoded);
                      if (payload && payload.s) {
                         newForm.name = payload.s;
                         if (payload.l) newForm.location = payload.l;
                         if (payload.c) newForm.district = payload.c;
                      }
                    } catch(err) {}
                    setBusinessForm(newForm);
                  }} placeholder="Paste Activation Code here" />
                </div>
              </div>

              <div className="pt-4 space-y-3">
                <button type="submit" className="w-full bg-[#1F66FF] hover:bg-blue-700 text-white font-bold py-4 rounded-xl shadow-lg shadow-blue-500/20 active:scale-[0.98] transition-all">
                  Generate Business Code
                </button>
                <button 
                  type="button" 
                  onClick={handleActivateApp}
                  className="w-full bg-green-500 hover:bg-green-600 text-white font-bold py-4 rounded-xl shadow-lg shadow-green-500/20 active:scale-[0.98] transition-all"
                >
                  Activate App
                </button>
              </div>
            </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
