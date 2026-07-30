import React, { useState } from "react";
import { useAppStore } from "../store/useStore";
import { Building2, Mail, Lock, LogIn, UserPlus, EyeOff, Eye, ShieldAlert, Key, Check, Copy, Phone, MapPin, Map } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { hashPin } from "../lib/auth";
import { supabase } from "../lib/supabase";
import { motion } from "motion/react";
import { resolveActivationCode } from "../lib/activation";

export function LoginScreen() {
  const { loginWithEmail, signupWithEmail, addBusiness, addUser, updateSettings, verifyAdminPin, getBusinessCode, updateAdminPin } = useAppStore();
  const navigate = useNavigate();

  const [isLogin, setIsLogin] = useState(true);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showAdminPin, setShowAdminPin] = useState(false);
  const [adminPinInput, setAdminPinInput] = useState('');
  const [showAdminPassword, setShowAdminPassword] = useState(false);

  // Login Form
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [isExpiredState, setIsExpiredState] = useState(false);
  const [loginActivationCode, setLoginActivationCode] = useState('');

  // Sign Up Form
  const [signupBizName, setSignupBizName] = useState('');
  const [signupEmail, setSignupEmail] = useState('');
  const [signupPassword, setSignupPassword] = useState('');
  const [signupWhatsapp, setSignupWhatsapp] = useState('');
  const [signupLocation, setSignupLocation] = useState('');
  const [signupDistrict, setSignupDistrict] = useState('');
  const [showTermsModal, setShowTermsModal] = useState(false);

  const [showExistingCodeModal, setShowExistingCodeModal] = useState(false);
  const [existingEmail, setExistingEmail] = useState('');
  const [existingPassword, setExistingPassword] = useState('');
  const [showExistingPassword, setShowExistingPassword] = useState(false);
  
  const [deviceActivationCode, setDeviceActivationCode] = useState('');
  const [copied, setCopied] = useState(false);
  const [generatedExistingCode, setGeneratedExistingCode] = useState('');

  // Forgot PIN state
  const [showForgotPin, setShowForgotPin] = useState(false);
  const [showNewPinForm, setShowNewPinForm] = useState(false);
  const [newAdminPin, setNewAdminPin] = useState('');
  const [showNewAdminPin, setShowNewAdminPin] = useState(true);
  const [forgotName, setForgotName] = useState('');
  const [forgotDate, setForgotDate] = useState('');
  const [forgotCompany, setForgotCompany] = useState('');
  const [forgotYear, setForgotYear] = useState('');
  const [forgotError, setForgotError] = useState('');

  // Forgot Password user state
  const [showForgotPasswordModal, setShowForgotPasswordModal] = useState(false);
  const [fpEmail, setFpEmail] = useState('');
  const [fpCodeSent, setFpCodeSent] = useState(false);
  const [fpCode, setFpCode] = useState('');
  const [fpVerified, setFpVerified] = useState(false);
  const [fpNewPassword, setFpNewPassword] = useState('');
  const [fpConfirmPassword, setFpConfirmPassword] = useState('');
  const [fpError, setFpError] = useState('');
  const [showFpPasswords, setShowFpPasswords] = useState(false);

  const handleFpSendCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setFpError('');
    if (!fpEmail.trim()) {
      setFpError('Please enter your email.');
      return;
    }
    setLoading(true);
    const { error } = await supabase.auth.resetPasswordForEmail(fpEmail);
    setLoading(false);
    if (error) {
      setFpError(error.message);
    } else {
      setFpCodeSent(true);
    }
  };

  const handleFpVerifyCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setFpError('');
    if (!fpCode.trim()) {
      setFpError('Please enter the verification code.');
      return;
    }
    setLoading(true);
    const { data, error } = await supabase.auth.verifyOtp({
      email: fpEmail,
      token: fpCode,
      type: 'recovery'
    });
    setLoading(false);
    if (error) {
      setFpError(error.message);
    } else {
      setFpVerified(true);
    }
  };

  const handleFpResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setFpError('');
    if (!fpNewPassword || !fpConfirmPassword) {
      setFpError('Please fill in all fields.');
      return;
    }
    if (fpNewPassword !== fpConfirmPassword) {
      setFpError('Passwords do not match.');
      return;
    }
    setLoading(true);
    const { error } = await supabase.auth.updateUser({
      password: fpNewPassword
    });
    if (error) {
      setFpError(error.message);
      setLoading(false);
      return;
    }
    
    // sign them out so they can log in cleanly
    await supabase.auth.signOut();
    
    setLoading(false);
    alert('Password updated successfully. Please log in with your new password.');
    setShowForgotPasswordModal(false);
    setFpEmail('');
    setFpCodeSent(false);
    setFpCode('');
    setFpVerified(false);
    setFpNewPassword('');
    setFpConfirmPassword('');
  };

  const handleGenerateExistingCode = async () => {
    setErrorMsg('');
    setLoading(true);

    if (!existingEmail.trim() || !existingPassword.trim()) {
      setErrorMsg('Please enter Email and Password.');
      setLoading(false);
      return;
    }

    const res = await getBusinessCode(existingEmail, existingPassword);
    if (res.success && res.code) {
      setGeneratedExistingCode(res.code);
    } else {
      setErrorMsg(res.error || 'Authentication failed.');
    }
    setLoading(false);
  };

  const handleForgotSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setForgotError('');
    
    // Strict validation
    if (
      forgotName.trim() === "Akampulira Eddyman Edrine" &&
      forgotDate === "2004-01-05" &&
      forgotCompany.trim() === "ONE/1" &&
      forgotYear.trim() === "2026"
    ) {
      // Success, show the reset PIN form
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
    // Optionally auto-login, or let them login normally:
    setAdminPinInput(newAdminPin);
  };

  const handleAdminAccess = (e: React.FormEvent) => {
    e.preventDefault();
    if (adminPinInput.length !== 6) {
      alert("PIN must be exactly 6 digits");
      return;
    }
    if (verifyAdminPin(adminPinInput)) {
      navigate('/admin');
    } else {
      setErrorMsg('Incorrect Admin PIN');
      setShowAdminPin(false);
      setAdminPinInput('');
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setLoading(true);
    
    if (!loginEmail.trim() || !loginPassword.trim()) {
      setErrorMsg('Please enter Email and Password.');
      setLoading(false);
      return;
    }

    const res = await loginWithEmail(loginEmail, loginPassword, isExpiredState ? loginActivationCode : undefined);
    if (res.success) {
      navigate("/");
    } else {
      if (res.isExpired) {
        setIsExpiredState(true);
      }
      setErrorMsg(res.error || 'Login failed.');
    }
    setLoading(false);
  };

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (!signupBizName.trim() || !signupEmail.trim() || !signupPassword.trim() || !signupWhatsapp.trim() || !signupLocation.trim() || !signupDistrict.trim()) {
      setErrorMsg('Please fill out all fields.');
      return;
    }

    setShowTermsModal(true);
  };

  const executeSignup = async () => {
    setShowTermsModal(false);
    setLoading(true);

    try {
      const res = await signupWithEmail(signupEmail, signupPassword, signupBizName, signupLocation, signupDistrict, signupWhatsapp);
      
      if (!res.success) {
        setErrorMsg(res.error || 'Error occurred during sign up.');
        setLoading(false);
        return;
      }

      setExistingEmail(signupEmail);
      setExistingPassword(signupPassword);
      setSignupBizName('');
      setSignupEmail('');
      setSignupPassword('');
      setSignupWhatsapp('');
      setSignupLocation('');
      setSignupDistrict('');
      setIsLogin(true);
      setShowExistingCodeModal(true);
      
    } catch (err: any) {
      setErrorMsg(err.message || 'Error occurred during sign up.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center p-4 relative py-12">
      <button 
        onClick={() => { setShowAdminPin(true); setErrorMsg(''); }}
        className="absolute top-6 right-6 text-gray-400 hover:text-blue-600 transition-colors bg-white p-2.5 rounded-xl shadow-sm border border-gray-100"
        title="Admin settings"
      >
        <ShieldAlert size={20} />
      </button>

      {showTermsModal && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl w-full max-w-lg shadow-xl relative animate-in fade-in zoom-in duration-200 flex flex-col max-h-[90vh] overflow-hidden">
            <button 
              onClick={() => setShowTermsModal(false)}
              className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 z-10"
            >
              <div className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-gray-100 bg-white/50 text-xl leading-none">&times;</div>
            </button>
            
            <div className="p-6 overflow-y-auto flex-1">
              <h2 className="text-xl font-bold text-gray-900 mb-4">Terms and Conditions</h2>
              <div className="text-sm text-gray-600 space-y-4">
                <p><strong>BIZ INCOME APP – TERMS AND CONDITIONS</strong></p>
                <p><strong>1. Acceptance of Terms</strong><br/>
                By registering, accessing, or using the Biz Income App, users agree to comply with these Terms and Conditions.</p>

                <p><strong>2. Account Registration</strong><br/>
                Users must provide accurate business information during registration. Each business account must use a valid business email and password.</p>

                <p><strong>3. Multiple User Access</strong><br/>
                The Biz Income App allows multiple users to access a business account if they are authorized and have valid login credentials. The business owner is responsible for activities performed by users linked to their account.</p>

                <p><strong>4. Account Security</strong><br/>
                Users are responsible for protecting their email, password, and account information. Biz Income is not responsible for losses resulting from sharing login details with unauthorized persons.</p>

                <p><strong>5. Activation Process</strong><br/>
                Access to certain services or features may require account activation. Activation is completed after payment is received and confirmed by the app administrator.</p>

                <p><strong>6. Payments</strong><br/>
                All activation payments must be made through approved payment methods provided by Biz Income. Users should retain payment records as proof of payment.</p>

                <div><strong>7. User Conduct</strong><br/>
                Users agree not to:
                <ul className="list-disc pl-5 mt-1">
                  <li>Use the app for illegal activities</li>
                  <li>Attempt to hack, disrupt, or damage the system</li>
                  <li>Share false business information</li>
                  <li>Abuse or misuse the platform</li>
                </ul>
                </div>

                <p><strong>8. Suspension or Termination</strong><br/>
                Biz Income reserves the right to suspend or terminate accounts that violate these Terms and Conditions.</p>

                <p><strong>9. Service Availability</strong><br/>
                Biz Income will try to keep services available but does not guarantee uninterrupted operation at all times.</p>

                <p><strong>10. Changes to Terms</strong><br/>
                Biz Income may update these Terms and Conditions at any time. Continued use of the app means acceptance of updated terms.</p>

                <p><strong>11. Contact Information</strong><br/>
                For support or questions regarding these terms, contact the Biz Income support team.</p>
              </div>

              <div className="mt-6 flex flex-col gap-3">
                <button
                  onClick={executeSignup}
                  className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-3.5 rounded-xl shadow-lg active:scale-[0.98] transition-all"
                >
                  I Agree, Continue Sign Up
                </button>
                <button
                  onClick={() => setShowTermsModal(false)}
                  className="w-full bg-white hover:bg-gray-50 border border-gray-200 text-gray-500 font-bold py-3.5 rounded-xl transition-all"
                >
                  Decline
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {showExistingCodeModal && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl w-full max-w-sm shadow-xl relative animate-in fade-in zoom-in duration-200 flex flex-col max-h-[90vh] overflow-hidden">
            <button 
              onClick={() => { setShowExistingCodeModal(false); setExistingEmail(''); setExistingPassword(''); setDeviceActivationCode(''); }}
              className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 z-10"
            >
              <div className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-gray-100 bg-white/50 text-xl leading-none">&times;</div>
            </button>
            
            <div className="p-6 overflow-y-auto flex-1">
              <div className="w-12 h-12 bg-blue-50 text-blue-600 rounded-2xl flex items-center justify-center mb-4">
                <Building2 size={24} />
              </div>
              <h2 className="text-xl font-bold text-gray-900 mb-2">Existing Business</h2>
              
              <p className="text-gray-500 text-sm mb-6">Verify your login details and paste the activation code securely provided by your admin below.</p>
              
              <div className="space-y-4 mb-6">
                <div>
                  <label className="block text-xs font-extrabold text-gray-700 uppercase tracking-wider mb-2">Owner / Staff Email</label>
                  <div className="relative">
                    <Mail size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500" />
                    <input 
                      type="email" 
                      value={existingEmail}
                      onChange={e => setExistingEmail(e.target.value)}
                      className="w-full bg-white border-2 border-gray-300 rounded-xl pl-10 pr-4 py-2.5 text-sm font-semibold outline-none focus:border-blue-600 shadow-sm transition-colors text-gray-900" 
                      placeholder="owner@business.com"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-extrabold text-gray-700 uppercase tracking-wider mb-2">Password</label>
                  <div className="relative">
                    <Lock size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500" />
                    <input 
                      type={showExistingPassword ? "text" : "password"} 
                      value={existingPassword}
                      onChange={e => setExistingPassword(e.target.value)}
                      className="w-full bg-white border-2 border-gray-300 rounded-xl pl-10 pr-10 py-2.5 text-sm font-semibold outline-none focus:border-blue-600 shadow-sm transition-colors text-gray-900" 
                      placeholder="••••••••"
                    />
                    <button 
                      type="button"
                      onClick={() => setShowExistingPassword(!showExistingPassword)}
                      className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700 focus:outline-none"
                    >
                      {showExistingPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                  <div className="mt-2 text-right">
                    <button 
                      type="button"
                      onClick={handleGenerateExistingCode}
                      className="text-xs font-bold text-blue-600 hover:text-blue-800 transition-colors"
                    >
                      Generate Code for Admin
                    </button>
                  </div>
                </div>

                {generatedExistingCode && (
                  <div className="bg-blue-50 border border-blue-100 rounded-xl p-3 text-center animate-in fade-in zoom-in duration-200">
                    <p className="text-[10px] font-bold text-blue-600 uppercase tracking-widest mb-1">Business Code</p>
                    <p className="text-xl font-black text-gray-900 tracking-[0.15em] bg-white py-1.5 rounded-lg inline-block px-5 border border-blue-200 shadow-sm break-all">
                      {generatedExistingCode}
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard.writeText(generatedExistingCode);
                        setCopied(true);
                        setTimeout(() => setCopied(false), 2000);
                      }}
                      className="mt-3 w-full flex items-center justify-center gap-1.5 text-xs text-blue-700 font-bold hover:text-blue-900 py-2 bg-blue-100/50 hover:bg-blue-200 rounded-lg transition-colors"
                    >
                      {copied ? <Check size={14} className="text-green-600" /> : <Copy size={14} />}
                      {copied ? 'Copied!' : 'Copy Code'}
                    </button>
                  </div>
                )}

                <div>
                  <label className="block text-xs font-extrabold text-gray-700 uppercase tracking-wider mb-2">Activation Code</label>
                  <div className="relative">
                    <Key size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500" />
                    <input 
                      type="text" 
                      value={deviceActivationCode}
                      onChange={e => setDeviceActivationCode(e.target.value)}
                      className="w-full bg-white border-2 border-gray-300 rounded-xl pl-12 pr-4 py-3 text-sm font-semibold outline-none focus:border-blue-600 transition-colors text-gray-950 shadow-sm" 
                      placeholder="Paste activation code..."
                    />
                  </div>
                </div>
              </div>

              <button
                onClick={async () => {
                  setErrorMsg('');
                  if (!existingEmail.trim() || !existingPassword.trim()) {
                    setErrorMsg('Please confirm your Email and Password');
                    return;
                  }
                  if (!deviceActivationCode.trim()) {
                    setErrorMsg('Please paste the activation code');
                    return;
                  }
                   setLoading(true);
                  try {
                    const resolvedCode = resolveActivationCode(deviceActivationCode.trim());
                    const decoded = JSON.parse(atob(resolvedCode));
                    if (decoded && decoded.bId) {
                      if (decoded.codeExp && Date.now() > decoded.codeExp) {
                        setErrorMsg('This activation code has expired (30m limit). Please request a new one.');
                        setLoading(false);
                        return;
                      }
                      if (decoded.exp && Date.now() > decoded.exp) {
                        setErrorMsg('The subscription duration for this code is already in the past.');
                        setLoading(false);
                        return;
                      }

                      // 1. Authenticate with provided credentials first so Supabase queries run on an active session
                      const loginRes = await useAppStore.getState().loginWithEmail(existingEmail, existingPassword);
                      if (!loginRes.success) {
                        setErrorMsg(loginRes.error || 'Failed to login with provided details');
                        setLoading(false);
                        return;
                      }

                      // 2. Perform joinBusiness now that the session is authenticated (meaning RLS allows reading)
                      const joinRes = await useAppStore.getState().joinBusiness(decoded.bId);
                      if (!joinRes.success) {
                        setErrorMsg(joinRes.error || 'Failed to join business after authenticating');
                        setLoading(false);
                        return;
                      }

                      const expiresAt = decoded.exp || 0;
                      
                      // Write to localStorage for consistency
                      localStorage.setItem('biz_activation_code', resolvedCode);

                      // 3. Update local store and sync settings to Supabase
                      useAppStore.getState().updateSettings({
                        activationCode: resolvedCode,
                        activationExpiresAt: expiresAt,
                        planType: decoded.t
                      });

                      setShowExistingCodeModal(false);
                    } else {
                      setErrorMsg('Invalid activation code structure');
                    }
                  } catch(err) {
                    setErrorMsg('Invalid activation code format');
                  }
                  setLoading(false);
                }}
                disabled={loading || !deviceActivationCode.trim()}
                className="w-full bg-black hover:bg-gray-800 text-white font-bold py-3.5 rounded-xl shadow-lg active:scale-[0.98] transition-all disabled:opacity-70 flex justify-center items-center gap-2 mb-4"
              >
                {loading ? (
                  <div className="w-5 h-5 border-2 border-white border-t-transparent flex-shrink-0 animate-spin rounded-full"></div>
                ) : 'Activate & Login'}
              </button>

              <button
                onClick={() => setShowExistingCodeModal(false)}
                className="w-full bg-white hover:bg-gray-50 border border-gray-200 text-gray-500 font-bold py-3.5 rounded-xl transition-all"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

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
            
            {showNewPinForm ? (
              <form onSubmit={handleNewPinSubmit} className="text-left">
                <p className="text-gray-600 text-sm mb-4 font-medium">Set a new 6-digit Master PIN.</p>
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
                    className="w-full bg-white border-2 border-gray-300 text-gray-900 rounded-xl px-12 py-3.5 text-center text-2xl tracking-widest outline-none focus:border-blue-600 focus:ring-4 focus:ring-blue-100 font-extrabold placeholder:text-gray-400" 
                    placeholder="••••••"
                  />
                  <button 
                    type="button"
                    onClick={() => setShowNewAdminPin(!showNewAdminPin)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-600 hover:text-gray-800 focus:outline-none"
                  >
                    {showNewAdminPin ? <EyeOff size={20} /> : <Eye size={20} />}
                  </button>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => { setShowNewPinForm(false); setShowForgotPin(false); setNewAdminPin(''); }}
                    className="flex-1 bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold py-2.5 rounded-xl transition-all"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="flex-1 bg-[#1F66FF] hover:bg-blue-700 text-white font-bold py-2.5 rounded-xl shadow-lg transition-all"
                  >
                    Set PIN
                  </button>
                </div>
              </form>
            ) : showForgotPin ? (
              <form onSubmit={handleForgotSubmit} className="text-left">
                <p className="text-gray-500 text-sm mb-4">Complete the following details to verify your identity.</p>
                {forgotError && (
                  <div className="bg-red-50 text-red-600 p-3 rounded-lg text-sm font-bold mb-4 text-center">
                    {forgotError}
                  </div>
                )}
                <div className="space-y-4 mb-4">
                  <div>
                    <label className="block text-[11px] font-extrabold text-gray-700 uppercase tracking-wider mb-1">Name</label>
                    <input 
                      type="text" 
                      value={forgotName}
                      onChange={e => setForgotName(e.target.value)}
                      className="w-full bg-white border-2 border-gray-300 text-gray-900 font-semibold rounded-xl px-4 py-3 outline-none focus:border-blue-600 focus:bg-white text-base shadow-sm placeholder:text-gray-400" 
                      placeholder="Your Name"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-extrabold text-gray-700 uppercase tracking-wider mb-1">Date</label>
                    <input 
                      type="date" 
                      value={forgotDate}
                      onChange={e => setForgotDate(e.target.value)}
                      className="w-full bg-white border-2 border-gray-300 text-gray-900 font-semibold rounded-xl px-4 py-3 outline-none focus:border-blue-600 focus:bg-white text-base shadow-sm" 
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-extrabold text-gray-700 uppercase tracking-wider mb-1">Company</label>
                    <input 
                      type="text" 
                      value={forgotCompany}
                      onChange={e => setForgotCompany(e.target.value)}
                      className="w-full bg-white border-2 border-gray-300 text-gray-900 font-semibold rounded-xl px-4 py-3 outline-none focus:border-blue-600 focus:bg-white text-base shadow-sm placeholder:text-gray-400" 
                      placeholder="Company Name"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-extrabold text-gray-700 uppercase tracking-wider mb-1">Year</label>
                    <input 
                      type="text" 
                      value={forgotYear}
                      onChange={e => setForgotYear(e.target.value)}
                      className="w-full bg-white border-2 border-gray-300 text-gray-900 font-semibold rounded-xl px-4 py-3 outline-none focus:border-blue-600 focus:bg-white text-base shadow-sm placeholder:text-gray-400" 
                      placeholder="Year"
                    />
                  </div>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => { setShowForgotPin(false); setForgotError(''); }}
                    className="flex-1 bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold py-2.5 rounded-xl transition-all"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="flex-1 bg-[#1F66FF] hover:bg-blue-700 text-white font-bold py-2.5 rounded-xl shadow-lg transition-all"
                  >
                    Verify
                  </button>
                </div>
              </form>
            ) : (
              <>
                <form onSubmit={handleAdminAccess}>
                  <div className="relative mb-4">
                    <input 
                      type={showAdminPassword ? "text" : "password"} 
                      autoFocus
                      maxLength={6}
                      pattern="\d{6}"
                      value={adminPinInput}
                      onChange={e => {
                        const val = e.target.value.replace(/\D/g, '');
                        if (val.length <= 6) setAdminPinInput(val);
                      }}
                      className="w-full bg-white border-2 border-gray-300 text-gray-900 rounded-xl px-12 py-3.5 text-center text-2xl tracking-widest outline-none focus:border-blue-600 focus:ring-4 focus:ring-blue-100 font-extrabold placeholder:text-gray-400" 
                      placeholder="••••••"
                    />
                    <button 
                      type="button"
                      onClick={() => setShowAdminPassword(!showAdminPassword)}
                      className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-600 hover:text-gray-800 focus:outline-none"
                    >
                      {showAdminPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                    </button>
                  </div>
                  <button
                    type="submit"
                    className="w-full bg-[#1F66FF] hover:bg-blue-700 text-white font-bold py-3.5 rounded-xl shadow-lg shadow-blue-500/20 active:scale-[0.98] transition-all"
                  >
                    Access
                  </button>
                </form>
                <div className="mt-4 text-center">
                  <button 
                    type="button" 
                    onClick={() => setShowForgotPin(true)} 
                    className="text-blue-600 font-medium text-sm hover:underline"
                  >
                    Forgot PIN?
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {showForgotPasswordModal && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-[60] flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl w-full max-w-sm shadow-xl p-8 relative animate-in fade-in zoom-in duration-200">
            <button 
              onClick={() => { setShowForgotPasswordModal(false); setFpEmail(''); setFpCodeSent(false); setFpCode(''); setFpVerified(false); setFpNewPassword(''); setFpConfirmPassword(''); setFpError(''); }}
              className="absolute top-4 right-4 text-gray-400 hover:text-gray-600"
            >
              ✕
            </button>
            <div className="w-12 h-12 bg-blue-50 rounded-2xl flex items-center justify-center text-blue-600 mb-6 mx-auto">
              <Lock size={24} />
            </div>
            <h2 className="text-xl font-bold text-gray-900 mb-2 text-center">Forgot Password</h2>
            
            {fpError && (
              <div className="bg-red-50 text-red-600 p-3 rounded-lg text-sm font-bold mb-4 text-center">
                {fpError}
              </div>
            )}

            {!fpCodeSent && !fpVerified && (
              <form onSubmit={handleFpSendCode}>
                <p className="text-gray-500 text-sm mb-6 text-center">Enter your email and we'll send you a password reset code.</p>
                <div className="mb-4">
                  <label className="block text-xs font-extrabold text-gray-700 uppercase tracking-wider mb-2">Email Address</label>
                  <input 
                    type="email" 
                    value={fpEmail}
                    onChange={e => setFpEmail(e.target.value)}
                    className="w-full bg-white border-2 border-gray-300 text-gray-900 font-semibold rounded-xl px-4 py-3.5 outline-none focus:border-blue-600 text-base placeholder:text-gray-400 shadow-sm" 
                    placeholder="name@business.com"
                  />
                </div>
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full bg-[#1F66FF] hover:bg-blue-700 text-white font-bold py-3 rounded-xl transition-all disabled:opacity-70"
                >
                  {loading ? 'Sending...' : 'Send Code'}
                </button>
              </form>
            )}

            {fpCodeSent && !fpVerified && (
              <form onSubmit={handleFpVerifyCode}>
                <p className="text-gray-500 text-sm mb-6 text-center">Enter the security code sent to <strong>{fpEmail}</strong></p>
                <div className="mb-4">
                  <label className="block text-xs font-extrabold text-gray-700 uppercase tracking-wider mb-2">Verification Code</label>
                  <input 
                    type="text" 
                    value={fpCode}
                    onChange={e => setFpCode(e.target.value)}
                    className="w-full bg-white border-2 border-gray-300 text-gray-900 rounded-xl px-4 py-3.5 outline-none focus:border-blue-600 text-center tracking-[0.5em] font-extrabold flex justify-center text-xl placeholder:text-gray-400 shadow-sm" 
                    placeholder="••••••"
                  />
                </div>
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full bg-[#1F66FF] hover:bg-blue-700 text-white font-bold py-3 rounded-xl transition-all disabled:opacity-70"
                >
                  {loading ? 'Verifying...' : 'Verify Code'}
                </button>
              </form>
            )}

            {fpVerified && (
              <form onSubmit={handleFpResetPassword}>
                <p className="text-gray-500 text-sm mb-6 text-center">Set your new password.</p>
                <div className="mb-4 space-y-4">
                  <div className="relative">
                    <label className="block text-xs font-extrabold text-gray-700 uppercase tracking-wider mb-2">New Password</label>
                    <input 
                      type={showFpPasswords ? "text" : "password"} 
                      value={fpNewPassword}
                      onChange={e => setFpNewPassword(e.target.value)}
                      className={`w-full bg-white border-2 border-gray-300 rounded-xl px-4 py-3.5 pr-10 outline-none focus:border-blue-600 text-base text-gray-900 placeholder:tracking-normal placeholder:text-gray-400 font-semibold shadow-sm ${showFpPasswords ? 'tracking-normal' : 'tracking-[0.25em]'}`} 
                      placeholder="••••••••"
                      required
                    />
                    <button 
                      type="button" 
                      onClick={() => setShowFpPasswords(!showFpPasswords)}
                      className="absolute right-4 top-10 text-gray-500 hover:text-gray-700"
                    >
                      {showFpPasswords ? <EyeOff size={18} /> : <Eye size={18} />}
                    </button>
                  </div>
                  <div className="relative">
                    <label className="block text-xs font-extrabold text-gray-700 uppercase tracking-wider mb-2">Confirm Password</label>
                    <input 
                      type={showFpPasswords ? "text" : "password"} 
                      value={fpConfirmPassword}
                      onChange={e => setFpConfirmPassword(e.target.value)}
                      className={`w-full bg-white border-2 border-gray-300 rounded-xl px-4 py-3.5 pr-10 outline-none focus:border-blue-600 text-base text-gray-900 placeholder:tracking-normal placeholder:text-gray-400 font-semibold shadow-sm ${showFpPasswords ? 'tracking-normal' : 'tracking-[0.25em]'}`} 
                      placeholder="••••••••"
                      required
                    />
                    <button 
                      type="button" 
                      onClick={() => setShowFpPasswords(!showFpPasswords)}
                      className="absolute right-4 top-10 text-gray-500 hover:text-gray-700"
                    >
                      {showFpPasswords ? <EyeOff size={18} /> : <Eye size={18} />}
                    </button>
                  </div>
                </div>
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full bg-green-600 hover:bg-green-700 text-white font-bold py-3 rounded-xl transition-all disabled:opacity-70"
                >
                  {loading ? 'Updating...' : 'Update Password'}
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      <motion.div 
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: "easeOut" }}
        className="max-w-md w-full bg-white rounded-3xl p-8 shadow-sm border border-gray-100"
      >
        <div className="w-16 h-16 bg-blue-50 text-blue-600 rounded-2xl flex items-center justify-center mx-auto mb-6 transform -rotate-3">
          <Building2 size={32} />
        </div>
        <h1 className="text-3xl font-bold text-center text-gray-900 mb-2">BizIncome</h1>
        <p className="text-center text-gray-500 mb-8">Manage your business finances</p>

        <div className="flex bg-gray-100 p-1 rounded-xl mb-8">
          <button
            onClick={() => { setIsLogin(true); setErrorMsg(''); }}
            className={`flex-1 py-2.5 rounded-lg text-sm font-bold transition-all ${isLogin ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}
          >
            Login
          </button>
          <button
            onClick={() => { setIsLogin(false); setErrorMsg(''); }}
            className={`flex-1 py-2.5 rounded-lg text-sm font-bold transition-all ${!isLogin ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}
          >
            Sign Up
          </button>
        </div>

        {errorMsg && (
          <div className="bg-red-50 text-red-600 p-4 rounded-xl text-sm font-bold mb-6 text-center animate-in slide-in-from-top-2 border border-red-100">
            {errorMsg}
          </div>
        )}

        {isLogin ? (
          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-extrabold text-gray-700 uppercase tracking-wider mb-2">Business Email</label>
              <div className="relative">
                <Mail size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500" />
                <input 
                  type="email" 
                  value={loginEmail}
                  onChange={e => setLoginEmail(e.target.value)}
                  className="w-full bg-white border-2 border-gray-300 text-gray-900 rounded-xl pl-12 pr-4 py-3.5 text-base font-semibold placeholder:text-gray-400 outline-none focus:border-blue-600 focus:bg-white transition-colors focus:ring-4 focus:ring-blue-100 shadow-sm" 
                  placeholder="owner@business.com"
                />
              </div>
            </div>
            <div>
              <div className="flex justify-between items-center mb-2">
                <label className="block text-xs font-extrabold text-gray-700 uppercase tracking-wider">Password</label>
                <button 
                  type="button" 
                  onClick={() => setShowForgotPasswordModal(true)}
                  className="text-xs font-bold text-blue-600 hover:text-blue-800"
                >
                  Forgot Password?
                </button>
              </div>
              <div className="relative">
                <Lock size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500" />
                <input 
                  type={showPassword ? "text" : "password"} 
                  value={loginPassword}
                  onChange={e => setLoginPassword(e.target.value)}
                  className={`w-full bg-white border-2 border-gray-300 rounded-xl pl-12 pr-12 py-3.5 text-base text-gray-900 placeholder:tracking-normal placeholder:text-gray-400 outline-none focus:border-blue-600 focus:bg-white transition-colors focus:ring-4 focus:ring-blue-100 font-semibold shadow-sm ${showPassword ? 'tracking-normal' : 'tracking-[0.25em]'}`} 
                  placeholder="••••••••"
                />
                <button 
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700 focus:outline-none"
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>
            {isExpiredState && (
              <div className="bg-amber-50 border-2 border-amber-200 rounded-xl p-4 space-y-3 animate-in slide-in-from-top-2">
                <div className="flex gap-2 items-start text-amber-900 text-xs font-semibold">
                  <Key size={16} className="shrink-0 mt-0.5 text-amber-600" />
                  <span>Your business subscription has expired. Please enter a valid activation code below to activate and login.</span>
                </div>
                <div>
                  <label className="block text-xs font-extrabold text-amber-900 uppercase tracking-wider mb-1.5">Activation Code</label>
                  <textarea 
                    value={loginActivationCode}
                    onChange={e => setLoginActivationCode(e.target.value)}
                    className="w-full bg-white border border-amber-300 rounded-xl px-4 py-2.5 font-mono text-[11px] h-20 outline-none focus:border-amber-500 transition-colors placeholder:text-gray-400 text-gray-950 resize-none leading-relaxed" 
                    placeholder="Paste activation code here..."
                  />
                </div>
              </div>
            )}
            <button
              type="submit"
              disabled={loading}
              className="w-full mt-6 bg-[#1F66FF] hover:bg-blue-700 text-white font-bold py-4 rounded-xl shadow-lg shadow-blue-500/20 active:scale-[0.98] transition-all disabled:opacity-70 flex justify-center items-center gap-2"
            >
              {loading ? (
                <>
                  <div className="w-5 h-5 border-2 border-white border-t-transparent flex-shrink-0 animate-spin rounded-full"></div>
                  Logging in...
                </>
              ) : (
                <>
                  <LogIn size={20} />
                  Login
                </>
              )}
            </button>
          </form>
        ) : (
          <form onSubmit={handleSignup} className="space-y-4">
            <div>
              <label className="block text-xs font-extrabold text-gray-700 uppercase tracking-wider mb-2">Business Name</label>
              <div className="relative">
                <Building2 size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500" />
                <input 
                  type="text" 
                  value={signupBizName}
                  onChange={e => setSignupBizName(e.target.value)}
                  className="w-full bg-white border-2 border-gray-300 text-gray-900 rounded-xl pl-12 pr-4 py-3.5 text-base font-semibold placeholder:text-gray-400 outline-none focus:border-blue-600 focus:bg-white transition-colors focus:ring-4 focus:ring-blue-100 shadow-sm" 
                  placeholder="My Business Ltd"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-extrabold text-gray-700 uppercase tracking-wider mb-2">Business Email</label>
              <div className="relative">
                <Mail size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500" />
                <input 
                  type="email" 
                  value={signupEmail}
                  onChange={e => setSignupEmail(e.target.value)}
                  className="w-full bg-white border-2 border-gray-300 text-gray-900 rounded-xl pl-12 pr-4 py-3.5 text-base font-semibold placeholder:text-gray-400 outline-none focus:border-blue-600 focus:bg-white transition-colors focus:ring-4 focus:ring-blue-100 shadow-sm" 
                  placeholder="owner@business.com"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-extrabold text-gray-700 uppercase tracking-wider mb-2">Password</label>
              <div className="relative">
                <Lock size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500" />
                <input 
                  type={showPassword ? "text" : "password"} 
                  value={signupPassword}
                  onChange={e => setSignupPassword(e.target.value)}
                  className={`w-full bg-white border-2 border-gray-300 rounded-xl pl-12 pr-12 py-3.5 text-base text-gray-900 placeholder:tracking-normal placeholder:text-gray-400 outline-none focus:border-blue-600 focus:bg-white transition-colors focus:ring-4 focus:ring-blue-100 font-semibold shadow-sm ${showPassword ? 'tracking-normal' : 'tracking-[0.25em]'}`} 
                  placeholder="Create a strong password"
                />
                <button 
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700 focus:outline-none"
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-extrabold text-gray-700 uppercase tracking-wider mb-2">WhatsApp Number</label>
              <div className="relative">
                <Phone size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500" />
                <input 
                  type="tel" 
                  value={signupWhatsapp}
                  onChange={e => setSignupWhatsapp(e.target.value)}
                  className="w-full bg-white border-2 border-gray-300 text-gray-900 rounded-xl pl-12 pr-4 py-3.5 text-base font-semibold placeholder:text-gray-400 outline-none focus:border-blue-600 focus:bg-white transition-colors focus:ring-4 focus:ring-blue-100 shadow-sm" 
                  placeholder="+256 123 456 789"
                />
              </div>
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-extrabold text-gray-700 uppercase tracking-wider mb-2">Location</label>
                <div className="relative">
                  <MapPin size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500" />
                  <input 
                    type="text" 
                    value={signupLocation}
                    onChange={e => setSignupLocation(e.target.value)}
                    className="w-full bg-white border-2 border-gray-300 text-gray-900 rounded-xl pl-12 pr-4 py-3.5 text-base font-semibold placeholder:text-gray-400 outline-none focus:border-blue-600 focus:bg-white transition-colors focus:ring-4 focus:ring-blue-100 shadow-sm" 
                    placeholder="e.g. Kampala Rd"
                  />
                </div>
              </div>
              
              <div>
                <label className="block text-xs font-extrabold text-gray-700 uppercase tracking-wider mb-2">District</label>
                <div className="relative">
                  <Map size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500" />
                  <input 
                    type="text" 
                    value={signupDistrict}
                    onChange={e => setSignupDistrict(e.target.value)}
                    className="w-full bg-white border-2 border-gray-300 text-gray-900 rounded-xl pl-12 pr-4 py-3.5 text-base font-semibold placeholder:text-gray-400 outline-none focus:border-blue-600 focus:bg-white transition-colors focus:ring-4 focus:ring-blue-100 shadow-sm" 
                    placeholder="e.g. Kampala"
                  />
                </div>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full mt-6 bg-[#1F66FF] hover:bg-blue-700 text-white font-bold py-4 rounded-xl shadow-lg shadow-blue-500/20 active:scale-[0.98] transition-all disabled:opacity-70 flex justify-center items-center gap-2"
            >
              {loading ? (
                <>
                  <div className="w-5 h-5 border-2 border-white border-t-transparent flex-shrink-0 animate-spin rounded-full"></div>
                  Creating account...
                </>
              ) : (
                <>
                  <UserPlus size={20} />
                  Sign Up
                </>
              )}
            </button>
          </form>
        )}
      </motion.div>

      <div className="mt-8 flex justify-center px-4">
        <button
          onClick={() => { setShowExistingCodeModal(true); setErrorMsg(''); setExistingEmail(''); setExistingPassword(''); }}
          className="text-gray-500 hover:text-blue-600 font-bold text-sm bg-white border border-gray-200 shadow-sm py-3 px-6 rounded-xl hover:shadow-md transition-all active:scale-[0.98]"
        >
          Activate the existing business
        </button>
      </div>
    </div>
  );
}
