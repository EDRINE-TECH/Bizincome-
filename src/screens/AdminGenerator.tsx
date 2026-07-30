import React, { useState, useEffect } from 'react';
import { ArrowLeft, ShieldAlert, Smartphone, Store, MapPin, KeyRound, Key, Copy, Check } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAppStore } from '../store/useStore';

export function AdminGenerator() {
  const navigate = useNavigate();
  const currentBusiness = useAppStore(state => state.currentBusiness);
  
  const [shopName, setShopName] = useState('');
  const [location, setLocation] = useState('');
  const [district, setDistrict] = useState('');
  const [duration, setDuration] = useState('1 Month');
  const [dailyTime, setDailyTime] = useState('12:00');
  const [dailyAmPm, setDailyAmPm] = useState('AM');
  const [maxProducts, setMaxProducts] = useState('');
  const [recoveryCode, setRecoveryCode] = useState('');
  
  const [customFromDate, setCustomFromDate] = useState(() => {
    const d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  });
  const [customFromTime, setCustomFromTime] = useState('08:00');
  const [customFromAmPm, setCustomFromAmPm] = useState('AM');
  const [customToDate, setCustomToDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 30);
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  });
  const [customToTime, setCustomToTime] = useState('05:00');
  const [customToAmPm, setCustomToAmPm] = useState('PM');
  
  const [generatedCode, setGeneratedCode] = useState('');
  const [generatedExpiry, setGeneratedExpiry] = useState('');
  const [copied, setCopied] = useState(false);
  const [adminResetCodeOutput, setAdminResetCodeOutput] = useState('');

  const [existingBusinessCodeInput, setExistingBusinessCodeInput] = useState('');
  const [newBusinessCodeInput, setNewBusinessCodeInput] = useState('');

  const handleGenerateResetCode = () => {
    if (recoveryCode.length === 6) {
      // Just a simple hash/generator for MVP since there's no backend
      // In reality, this should cryptographically verify the recovery code
      const sum = recoveryCode.split('').reduce((acc, val) => acc + parseInt(val, 10), 0);
      const code = ((sum * 1234) % 10000).toString().padStart(4, '0');
      setAdminResetCodeOutput(code);
    }
  };

  const getCorrectTime24 = (timeStr: string, ampm: string): { hour: number; minute: number } => {
    const [hStr, mStr] = (timeStr || '12:00').split(':');
    let hour = parseInt(hStr, 10);
    if (isNaN(hour)) hour = 12;
    let minute = parseInt(mStr, 10);
    if (isNaN(minute)) minute = 0;

    hour = hour % 12;
    if (ampm === 'PM') {
      hour += 12;
    }
    return { hour, minute };
  };

  const handleGenerate = () => {
    let finalDuration = duration;
    let finalExpiryText = '';
    let expTimestamp = 0;
    const now = new Date();
    
    if (duration === 'Daily') {
      const { hour: th24, minute: tmVal } = getCorrectTime24(dailyTime, dailyAmPm);
      const m = tmVal.toString().padStart(2, '0');
      
      let ampm = th24 >= 12 ? 'PM' : 'AM';
      let hours = th24 % 12;
      if (hours === 0) hours = 12;
      
      finalDuration = `Daily ${hours}:${m} ${ampm}`;
      finalExpiryText = `Daily by ${hours}:${m} ${ampm}`;

      // Expire tomorrow at specified time
      now.setDate(now.getDate() + 1);
      now.setHours(th24, tmVal, 0, 0);
      expTimestamp = now.getTime();
    } else if (duration === 'Custom Date') {
      const { hour: fth24, minute: ftmVal } = getCorrectTime24(customFromTime, customFromAmPm);
      let fm = ftmVal.toString().padStart(2, '0');
      let fAmpm = fth24 >= 12 ? 'PM' : 'AM';
      let fHours = fth24 % 12;
      if (fHours === 0) fHours = 12;

      const { hour: tth24, minute: ttmVal } = getCorrectTime24(customToTime, customToAmPm);
      let tm = ttmVal.toString().padStart(2, '0');
      let tAmpm = tth24 >= 12 ? 'PM' : 'AM';
      let tHours = tth24 % 12;
      if (tHours === 0) tHours = 12;

      finalDuration = `Custom: ${customFromDate} ${fHours}:${fm} ${fAmpm} to ${customToDate} ${tHours}:${tm} ${tAmpm}`;
      finalExpiryText = `${customToDate} ${tHours}:${tm} ${tAmpm}`;

      if (customToDate) {
        const [y, m, d] = customToDate.split('-');
        if (y && m && d) {
          const dateObj = new Date(parseInt(y), parseInt(m)-1, parseInt(d));
          dateObj.setHours(tth24, ttmVal, 0, 0);
          expTimestamp = dateObj.getTime();
        }
      }
    } else {
      if (duration === '1 Month') now.setMonth(now.getMonth() + 1);
      else if (duration === '3 Months') now.setMonth(now.getMonth() + 3);
      else if (duration === '6 Months') now.setMonth(now.getMonth() + 6);
      else if (duration === '1 Year') now.setFullYear(now.getFullYear() + 1);
      else if (duration === 'Lifetime') now.setFullYear(now.getFullYear() + 100);
      expTimestamp = now.getTime();
    }

    const codeToUse = (existingBusinessCodeInput || newBusinessCodeInput || currentBusiness?.id || '').trim().toUpperCase();
    if (!codeToUse) {
      alert("Please provide a business code (or paste an existing/new code, or ensure you are logged in to a business).");
      return;
    }

    const payload = {
      bId: codeToUse,
      s: shopName,
      l: location,
      c: district,
      t: finalDuration,
      exp: expTimestamp,
      codeExp: Date.now() + 30 * 60 * 1000, 
      mp: maxProducts !== '' ? parseInt(maxProducts, 10) : undefined,
      ts: Date.now()
    };
    const longCode = btoa(JSON.stringify(payload));
    
    // Generate a 6-character alphanumeric code (mixture of numbers and letters)
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let shortCode = '';
    for (let i = 0; i < 6; i++) {
      shortCode += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    
    // Store mapping in localStorage
    try {
      const mappings = JSON.parse(localStorage.getItem('biz_activation_mappings') || '{}');
      mappings[shortCode] = longCode;
      localStorage.setItem('biz_activation_mappings', JSON.stringify(mappings));
    } catch (e) {
      console.error(e);
    }

    setGeneratedCode(shortCode);

    const formatter = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    if (duration === 'Daily' || duration === 'Custom Date') {
      setGeneratedExpiry(finalExpiryText);
    } else {
      setGeneratedExpiry(duration === 'Lifetime' ? 'Lifetime' : formatter.format(new Date(expTimestamp)));
    }
    setCopied(false);
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(generatedCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  useEffect(() => {
    const fetchBusiness = async () => {
      const trimmedExistingInput = existingBusinessCodeInput.trim();
      if (trimmedExistingInput) {
        // Try local store for existing business
        const biz = useAppStore.getState().businesses.find(b => b.id.toUpperCase() === trimmedExistingInput.toUpperCase());
        if (biz) {
          setShopName(biz.name || '');
          setLocation(biz.location || '');
          setDistrict(biz.district || '');
          return;
        }

        // Try supabase if configured
        try {
          const { isSupabaseConfigured, supabase } = await import('../lib/supabase');
          if (isSupabaseConfigured()) {
            const { data, error } = await supabase
              .from('businesses')
              .select('*')
              .ilike('id', trimmedExistingInput)
              .single();
              
            if (data && !error) {
              setShopName(data.name || '');
              setLocation(data.location || '');
              setDistrict(data.district || '');
            }
          }
        } catch (e) {
          console.warn("Network error fetching business by code", e);
        }
      } else if (newBusinessCodeInput) {
        // Try local draft first (for same-device testing)
        try {
          const draftStr = localStorage.getItem('newBusinessFormDraft');
          if (draftStr) {
             const draft = JSON.parse(draftStr);
             if (draft.name || draft.location || draft.district) {
               setShopName(draft.name || '');
               setLocation(draft.location || '');
               setDistrict(draft.district || '');
             }
          }
        } catch(e) {}
      }
    };
    fetchBusiness();
  }, [existingBusinessCodeInput, newBusinessCodeInput]);

  useEffect(() => {
    if (!existingBusinessCodeInput && !newBusinessCodeInput) {
      if (currentBusiness) {
        setShopName(currentBusiness.name || '');
        setLocation(currentBusiness.location || '');
        setDistrict(currentBusiness.district || '');
      } else {
        // Fallback if no business is selected yet
        const firstBiz = useAppStore.getState().businesses[0];
        if (firstBiz) {
          setShopName(firstBiz.name || '');
          setLocation(firstBiz.location || '');
          setDistrict(firstBiz.district || '');
        }
      }
    }
  }, [currentBusiness]);

  return (
    <div className="min-h-screen bg-gray-50 py-8 px-4 flex flex-col items-center">
      <div className="w-full max-w-md">
        {/* Header */}
        <button 
          onClick={() => navigate('/')} 
          className="flex items-center gap-2 text-gray-500 hover:text-gray-900 transition-colors mb-6 font-medium"
        >
          <ArrowLeft size={20} />
          Back to App
        </button>

        {/* Main Card */}
        <div className="bg-white rounded-[2rem] p-8 shadow-sm border border-gray-100">
          <div className="flex items-center gap-3 mb-8">
            <div className="text-blue-600">
              <ShieldAlert size={32} strokeWidth={2} />
            </div>
            <h1 className="text-2xl font-bold text-gray-900">Activation Generator</h1>
          </div>

          <div className="space-y-5">
            {/* Existing Business Code Paste */}
            <div className="mb-4 p-5 bg-blue-50/50 rounded-2xl border border-blue-100">
              <label className="block text-sm font-bold text-gray-700 mb-2">
                Paste Activation existing business code
              </label>
              <div className="relative">
                <div className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400">
                  <KeyRound size={20} />
                </div>
                <input 
                  type="text" 
                  value={existingBusinessCodeInput}
                  onChange={(e) => {
                    setExistingBusinessCodeInput(e.target.value);
                    setNewBusinessCodeInput('');
                  }}
                  className="w-full pl-11 pr-4 py-3.5 border border-gray-200 rounded-2xl focus:ring-2 focus:ring-blue-500 outline-none transition-shadow text-gray-900 bg-white uppercase" 
                  placeholder="Paste existing business code here"
                />
              </div>
              <p className="text-xs text-gray-500 mt-2 font-medium">If pasted, Shop Name, Location, and District will auto-fill.</p>
            </div>

            {/* New Business Code Paste */}
            <div className="mb-8 p-5 bg-gray-50/50 rounded-2xl border border-gray-200">
              <label className="block text-sm font-bold text-gray-700 mb-2">
                Paste new business code
              </label>
              <div className="relative">
                <div className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400">
                  <KeyRound size={20} />
                </div>
                <input 
                  type="text" 
                  value={newBusinessCodeInput}
                  onChange={(e) => {
                    setNewBusinessCodeInput(e.target.value);
                    setExistingBusinessCodeInput('');
                  }}
                  className="w-full pl-11 pr-4 py-3.5 border border-gray-200 rounded-2xl focus:ring-2 focus:ring-gray-300 outline-none transition-shadow text-gray-900 bg-white uppercase" 
                  placeholder="Paste new business code here"
                />
              </div>
              <p className="text-xs text-gray-500 mt-2 font-medium">If pasted, Shop Name, Location, and District will auto-fill.</p>
            </div>

            {/* Shop Name */}
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-2">
                Shop Name <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <div className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400">
                  <Store size={20} />
                </div>
                <input 
                  type="text" 
                  value={shopName}
                  onChange={(e) => setShopName(e.target.value)}
                  className="w-full pl-11 pr-4 py-3.5 border border-gray-200 rounded-2xl focus:ring-2 focus:ring-blue-500 outline-none transition-shadow text-gray-900" 
                  placeholder="Enter Shop Name"
                />
              </div>
            </div>

            {/* Location */}
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-2">
                Location <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <div className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400">
                  <MapPin size={20} />
                </div>
                <input 
                  type="text" 
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  className="w-full pl-11 pr-4 py-3.5 border border-gray-200 rounded-2xl focus:ring-2 focus:ring-blue-500 outline-none transition-shadow text-gray-900" 
                  placeholder="Enter Location"
                />
              </div>
            </div>

            {/* District/City */}
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-2">
                District/City <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <div className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400">
                  <MapPin size={20} />
                </div>
                <input 
                  type="text" 
                  value={district}
                  onChange={(e) => setDistrict(e.target.value)}
                  className="w-full pl-11 pr-4 py-3.5 border border-gray-200 rounded-2xl focus:ring-2 focus:ring-blue-500 outline-none transition-shadow text-gray-900" 
                  placeholder="Enter District/City"
                />
              </div>
            </div>

            {/* Duration */}
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-2">
                Duration
              </label>
              <select 
                value={duration}
                onChange={(e) => setDuration(e.target.value)}
                className="w-full px-4 py-3.5 border border-gray-200 rounded-2xl focus:ring-2 focus:ring-blue-500 outline-none transition-shadow text-gray-900 appearance-none bg-white bg-[url('data:image/svg+xml;charset=US-ASCII,%3Csvg%20width%3D%2220%22%20height%3D%2220%22%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2020%2020%22%20fill%3D%22currentColor%22%3E%3Cpath%20fill-rule%3D%22evenodd%22%20d%3D%22M5.23%207.21a.75.75%200%20011.06.02L10%2011.168l3.71-3.938a.75.75%200%20111.08%201.04l-4.25%204.5a.75.75%200%2001-1.08%200l-4.25-4.5a.75.75%200%2001.02-1.06z%22%20clip-rule%3D%22evenodd%22%2F%3E%3C%2Fsvg%3E')] bg-no-repeat bg-[position:right_1rem_center] pr-10"
              >
                <option value="Daily">Daily</option>
                <option value="1 Month">1 Month</option>
                <option value="3 Months">3 Months</option>
                <option value="6 Months">6 Months</option>
                <option value="1 Year">1 Year</option>
                <option value="Lifetime">Lifetime</option>
                <option value="Custom Date">Custom Date</option>
              </select>
            </div>

            {duration === 'Daily' && (
              <div className="flex gap-4">
                <div className="flex-1">
                  <label className="block text-sm font-bold text-gray-700 mb-2">
                    Time
                  </label>
                  <div className="flex gap-2">
                    <input 
                      type="time" 
                      value={dailyTime}
                      onChange={(e) => setDailyTime(e.target.value)}
                      className="flex-1 px-4 py-3.5 border border-gray-200 rounded-2xl focus:ring-2 focus:ring-blue-500 outline-none transition-shadow text-gray-900" 
                    />
                    <select 
                      value={dailyAmPm}
                      onChange={(e) => setDailyAmPm(e.target.value)}
                      className="w-24 px-4 py-3.5 border border-gray-200 rounded-2xl focus:ring-2 focus:ring-blue-500 outline-none transition-shadow text-gray-900 appearance-none bg-white bg-[url('data:image/svg+xml;charset=US-ASCII,%3Csvg%20width%3D%2220%22%20height%3D%2220%22%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2020%2020%22%20fill%3D%22currentColor%22%3E%3Cpath%20fill-rule%3D%22evenodd%22%20d%3D%22M5.23%207.21a.75.75%200%20011.06.02L10%2011.168l3.71-3.938a.75.75%200%20111.08%201.04l-4.25%204.5a.75.75%200%2001-1.08%200l-4.25-4.5a.75.75%200%2001.02-1.06z%22%20clip-rule%3D%22evenodd%22%2F%3E%3C%2Fsvg%3E')] bg-no-repeat bg-[position:right_1rem_center] pr-10"
                    >
                      <option value="AM">AM</option>
                      <option value="PM">PM</option>
                    </select>
                  </div>
                </div>
              </div>
            )}

            {duration === 'Custom Date' && (
              <div className="flex flex-col gap-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-bold text-gray-700 mb-2">From Date</label>
                    <input type="date" value={customFromDate} onChange={e => setCustomFromDate(e.target.value)} className="w-full px-4 py-3.5 border border-gray-200 rounded-2xl focus:ring-2 focus:ring-blue-500 outline-none text-gray-900" />
                  </div>
                  <div>
                    <label className="block text-sm font-bold text-gray-700 mb-2">From Time</label>
                    <div className="flex gap-2">
                      <input type="time" value={customFromTime} onChange={e => setCustomFromTime(e.target.value)} className="flex-1 px-4 py-3.5 border border-gray-200 rounded-2xl focus:ring-2 focus:ring-blue-500 outline-none text-gray-900" />
                      <select value={customFromAmPm} onChange={e => setCustomFromAmPm(e.target.value)} className="w-24 px-4 py-3.5 border border-gray-200 rounded-2xl focus:ring-2 focus:ring-blue-500 outline-none appearance-none bg-white bg-[url('data:image/svg+xml;charset=US-ASCII,%3Csvg%20width%3D%2220%22%20height%3D%2220%22%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2020%2020%22%20fill%3D%22currentColor%22%3E%3Cpath%20fill-rule%3D%22evenodd%22%20d%3D%22M5.23%207.21a.75.75%200%20011.06.02L10%2011.168l3.71-3.938a.75.75%200%20111.08%201.04l-4.25%204.5a.75.75%200%2001-1.08%200l-4.25-4.5a.75.75%200%2001.02-1.06z%22%20clip-rule%3D%22evenodd%22%2F%3E%3C%2Fsvg%3E')] bg-no-repeat bg-[position:right_1rem_center] pr-10">
                        <option value="AM">AM</option>
                        <option value="PM">PM</option>
                      </select>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-bold text-gray-700 mb-2">To Date</label>
                    <input type="date" value={customToDate} onChange={e => setCustomToDate(e.target.value)} className="w-full px-4 py-3.5 border border-gray-200 rounded-2xl focus:ring-2 focus:ring-blue-500 outline-none text-gray-900" />
                  </div>
                  <div>
                    <label className="block text-sm font-bold text-gray-700 mb-2">To Time</label>
                    <div className="flex gap-2">
                      <input type="time" value={customToTime} onChange={e => setCustomToTime(e.target.value)} className="flex-1 px-4 py-3.5 border border-gray-200 rounded-2xl focus:ring-2 focus:ring-blue-500 outline-none text-gray-900" />
                      <select value={customToAmPm} onChange={e => setCustomToAmPm(e.target.value)} className="w-24 px-4 py-3.5 border border-gray-200 rounded-2xl focus:ring-2 focus:ring-blue-500 outline-none appearance-none bg-white bg-[url('data:image/svg+xml;charset=US-ASCII,%3Csvg%20width%3D%2220%22%20height%3D%2220%22%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2020%2020%22%20fill%3D%22currentColor%22%3E%3Cpath%20fill-rule%3D%22evenodd%22%20d%3D%22M5.23%207.21a.75.75%200%20011.06.02L10%2011.168l3.71-3.938a.75.75%200%20111.08%201.04l-4.25%204.5a.75.75%200%2001-1.08%200l-4.25-4.5a.75.75%200%2001.02-1.06z%22%20clip-rule%3D%22evenodd%22%2F%3E%3C%2Fsvg%3E')] bg-no-repeat bg-[position:right_1rem_center] pr-10">
                        <option value="AM">AM</option>
                        <option value="PM">PM</option>
                      </select>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Number of Products */}
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-2">
                Number of Products
              </label>
              <input
                type="number"
                value={maxProducts}
                onChange={(e) => setMaxProducts(e.target.value)}
                placeholder="e.g. 50 (leave empty for unlimited)"
                className="w-full px-4 py-3.5 border border-gray-200 rounded-2xl focus:ring-2 focus:ring-blue-500 outline-none transition-shadow text-gray-900 placeholder:text-gray-400 font-medium"
              />
            </div>

            <div className="pt-4">
              <button 
                onClick={handleGenerate}
                className="w-full bg-[#111827] hover:bg-gray-800 text-white font-bold py-4 rounded-2xl transition-all shadow-lg active:scale-[0.98] flex items-center justify-center gap-2"
              >
                <KeyRound size={20} />
                Generate Activation Code
              </button>
            </div>
          </div>

          {generatedCode && (
            <div className="mt-8 bg-[#F0F7FF] rounded-[1.5rem] p-6 border border-blue-100">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-bold text-blue-900">Generated Code</h3>
                <span className="text-xs font-bold text-blue-600 bg-blue-100 px-3 py-1.5 rounded-full">
                  Expires: {generatedExpiry}
                </span>
              </div>
              
              <div className="bg-white rounded-xl p-4 overflow-x-auto border border-blue-50 mb-4 shadow-sm">
                <code className="text-gray-700 text-sm break-all font-mono">
                  {generatedCode}
                </code>
              </div>

              <button 
                onClick={handleCopy}
                className="w-full bg-[#2563EB] hover:bg-blue-700 text-white font-bold py-3.5 rounded-xl transition-all active:scale-[0.98] flex items-center justify-center gap-2 shadow-sm"
              >
                {copied ? <Check size={20} /> : <Copy size={20} />}
                {copied ? 'Copied!' : 'Copy for WhatsApp'}
              </button>
            </div>
          )}

          <hr className="my-10 border-gray-100" />

          {/* PIN Recovery Tool */}
          <div>
            <div className="flex items-center gap-3 mb-6">
              <div className="text-orange-500">
                <Key size={24} strokeWidth={2.5} />
              </div>
              <h2 className="text-xl font-bold text-orange-600">PIN Recovery Tool</h2>
            </div>

            <div className="bg-gray-50/50 border border-gray-100 rounded-[1.5rem] p-6">
              <label className="block text-[11px] font-bold text-gray-500 uppercase tracking-widest mb-3 text-center">
                RECOVERY CODE (FROM USER)
              </label>
              <input 
                type="text" 
                value={recoveryCode}
                onChange={(e) => setRecoveryCode(e.target.value)}
                placeholder="0 0 0 0 0 0"
                className="w-full px-4 py-4 border border-gray-200 rounded-2xl focus:ring-2 focus:ring-orange-500 outline-none transition-shadow text-gray-900 text-center tracking-[0.5em] text-xl mb-4 bg-white"
                maxLength={6}
              />
              
              {adminResetCodeOutput ? (
                <div className="bg-orange-50 border border-orange-100 rounded-2xl p-4 text-center mb-4">
                  <p className="text-[11px] font-bold text-orange-600 uppercase tracking-widest mb-2">Generated Reset Code</p>
                  <p className="text-3xl font-bold text-gray-900 tracking-[0.5em] ml-[0.25em]">{adminResetCodeOutput}</p>
                </div>
              ) : null}

              <button 
                onClick={handleGenerateResetCode}
                className="w-full bg-[#EA580C] hover:bg-orange-700 text-white font-bold py-4 rounded-2xl transition-all shadow-lg shadow-orange-500/20 active:scale-[0.98]"
              >
                {adminResetCodeOutput ? 'Generate Again' : 'Generate Reset Code'}
              </button>

              {adminResetCodeOutput && (
                <button 
                  onClick={() => navigator.clipboard.writeText(adminResetCodeOutput)}
                  className="w-full mt-3 bg-white border border-gray-200 hover:bg-gray-50 text-gray-700 font-bold py-3.5 rounded-2xl transition-all active:scale-[0.98] flex items-center justify-center gap-2"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg>
                  Copy Code
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="mt-8 text-center pb-8">
          <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">@ 2026 Bizincome v1.0 by EDDYMAN TECH GROUP. All rights reserved</p>
        </div>
      </div>
    </div>
  );
}
