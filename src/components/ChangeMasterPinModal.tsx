import React, { useState } from 'react';
import { Eye, EyeOff, X } from 'lucide-react';
import { useAppStore } from '../store/useStore';

interface ChangeMasterPinModalProps {
  onClose: () => void;
}

export function ChangeMasterPinModal({ onClose }: ChangeMasterPinModalProps) {
  const [name, setName] = useState('');
  const [date, setDate] = useState('');
  const [company, setCompany] = useState('');
  const [year, setYear] = useState('');
  const [newPin, setNewPin] = useState('');
  const [showPin, setShowPin] = useState(false);
  const [error, setError] = useState('');
  const updateAdminPin = useAppStore(state => state.updateAdminPin);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (newPin.length === 6) {
      if (name.trim().toLowerCase() !== "akampulira eddyman edrine") {
        setError("Invalid answers. Please check your entries.");
        return;
      }
      if (date !== "2004-01-05") {
        setError("Invalid answers. Please check your entries.");
        return;
      }
      if (company.trim().toLowerCase() !== "1/one") {
        setError("Invalid answers. Please check your entries.");
        return;
      }
      if (year.trim() !== "2026") {
        setError("Invalid answers. Please check your entries.");
        return;
      }

      setError('');
      updateAdminPin(newPin);
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 bg-black/30 backdrop-blur-[2px] z-[60] flex items-center justify-center p-4">
      <div className="bg-white rounded-[2rem] shadow-2xl w-full max-w-[420px] p-8 relative">
        <button 
          type="button"
          onClick={onClose}
          className="absolute top-6 right-6 text-gray-400 hover:text-gray-600 transition-colors"
        >
          <X size={20} />
        </button>

        <h2 className="text-center text-[13px] font-bold text-gray-400 tracking-[0.15em] mb-6 mt-2">
          CHANGE MASTER PIN
        </h2>

        <div className="bg-[#fcfdfd] border border-gray-100 rounded-3xl p-6 relative">
          <h3 className="text-[12px] font-bold text-[#1a56db] tracking-widest uppercase mb-6 ml-1">
            VERIFICATION FORM
          </h3>

          <form onSubmit={handleSubmit} className="space-y-4">
            <input 
              type="text"
              placeholder="NAME (FULL)"
              value={name}
              onChange={e => { setName(e.target.value); setError(''); }}
              className="w-full px-4 py-[14px] bg-white border border-gray-200 rounded-xl text-[13px] placeholder-gray-400 focus:outline-none focus:border-blue-500 transition-colors uppercase font-medium text-gray-700"
            />

            <div className="relative">
              <input 
                type="date"
                value={date}
                onChange={e => { setDate(e.target.value); setError(''); }}
                className="w-full px-4 py-[14px] bg-white border border-gray-200 rounded-xl text-[13px] text-gray-700 focus:outline-none focus:border-blue-500 transition-colors uppercase font-medium"
                style={{ color: date ? '#374151' : '#9ca3af' }}
              />
            </div>

            <input 
              type="text"
              placeholder="COMPANY"
              value={company}
              onChange={e => { setCompany(e.target.value); setError(''); }}
              className="w-full px-4 py-[14px] bg-white border border-gray-200 rounded-xl text-[13px] placeholder-gray-400 focus:outline-none focus:border-blue-500 transition-colors uppercase font-medium text-gray-700"
            />

            <div className="grid grid-cols-[1fr_1.2fr] gap-4 !mt-6">
              <div className="h-[75px]">
                <input 
                  type="text"
                  placeholder="YEAR"
                  value={year}
                  onChange={e => { setYear(e.target.value); setError(''); }}
                  className="w-full h-full px-4 bg-white border border-gray-200 rounded-xl text-[13px] placeholder-gray-400 focus:outline-none focus:border-blue-500 transition-colors uppercase font-medium text-gray-700"
                />
              </div>

              <div className="flex flex-col justify-end h-[75px]">
                <label className="block text-[11px] font-bold text-gray-500 uppercase tracking-widest pl-1 mb-2">
                  NEW 6-DIGIT PIN
                </label>
                <div className="relative">
                  <input 
                    type={showPin ? "text" : "password"}
                    placeholder="NEW PIN"
                    value={newPin}
                    onChange={e => setNewPin(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    className="w-full px-4 py-[14px] bg-white border border-gray-200 rounded-xl text-[13px] placeholder-gray-400 focus:outline-none focus:border-blue-500 transition-colors uppercase tracking-[0.2em] font-medium text-gray-800"
                    maxLength={6}
                    pattern="[0-9]*"
                    inputMode="numeric"
                  />
                  <button 
                    type="button"
                    onClick={() => setShowPin(!showPin)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 focus:outline-none"
                  >
                    {showPin ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>
            </div>

            {error && (
              <p className="text-red-500 text-[13px] font-medium text-center !mt-4">{error}</p>
            )}

            <button 
              type="submit"
              disabled={newPin.length !== 6}
              className="w-full bg-[#0f172a] hover:bg-black text-white font-medium py-3.5 rounded-xl !mt-8 transition-all disabled:opacity-50 disabled:cursor-not-allowed text-[15px]"
            >
              Verify & Update PIN
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
