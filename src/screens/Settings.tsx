import React, { useState } from 'react';
import { useAppStore } from '../store/useStore';
import { verifyActivationCode } from '../lib/activation';
import { useNavigate } from 'react-router-dom';
import { 
  Shield, 
  Building2, 
  Sun, 
  Lock, 
  Users, 
  Bell, 
  FileText, 
  ChevronRight, 
  ChevronDown, 
  Moon,
  Clock,
  Tags,
  Target,
  Tag,
  Calculator,
  CheckSquare,
  Eye,
  EyeOff
} from 'lucide-react';
import { cn } from '../lib/utils';

const MenuItem = ({ 
  id,
  icon: Icon, 
  title, 
  children,
  isExpanded,
  onToggle
}: { 
  id: string;
  icon: any; 
  title: string; 
  children?: React.ReactNode;
  isExpanded: boolean;
  onToggle: (id: string) => void;
}) => {
  return (
    <div className="bg-white dark:bg-gray-900 rounded-[1.25rem] shadow-[0_2px_10px_-4px_rgba(0,0,0,0.05)] border border-gray-100 dark:border-gray-800 overflow-hidden mb-4 transition-all hover:shadow-[0_4px_15px_-4px_rgba(0,0,0,0.05)]">
      <button 
        onClick={() => onToggle(id)} 
        className="w-full flex items-center justify-between p-5 outline-none"
      >
        <div className="flex items-center gap-4">
          <div className="w-[52px] h-[52px] rounded-[18px] bg-blue-50 dark:bg-blue-900/30 flex items-center justify-center text-blue-500 dark:text-blue-400 shrink-0">
            <Icon size={24} strokeWidth={2} />
          </div>
          <span className="font-bold text-gray-900 dark:text-white uppercase tracking-widest text-[13px] text-left leading-tight">{title}</span>
        </div>
        {isExpanded ? (
           <ChevronDown size={20} className="text-gray-400 shrink-0" />
        ) : (
           <ChevronRight size={20} className="text-gray-400 shrink-0" />
        )}
      </button>
      {isExpanded && children && (
        <div className="px-5 pb-5 pt-1 border-t border-gray-50 dark:border-gray-800/50">
          {children}
        </div>
      )}
    </div>
  );
};

export function Settings() {
  const navigate = useNavigate();
  const { currentBusiness, settings, updateSettings, updateBusiness, products, currentUser, updateUser } = useAppStore();
  const [expandedSection, setExpandedSection] = useState<string | null>(null);
  const [isPinVisible, setIsPinVisible] = useState(false);
  const [isChangingPin, setIsChangingPin] = useState(false);
  const [newPin, setNewPin] = useState('');

  const [businessForm, setBusinessForm] = useState({
    name: currentBusiness?.name || '',
    location: currentBusiness?.location || '',
    district: currentBusiness?.district || '',
    phone: currentBusiness?.phone || '',
    startingCapital: currentBusiness?.startingCapital?.toString() || '',
    receiptFooter: currentBusiness?.receiptFooter || '',
    receiptDesign: currentBusiness?.receiptDesign || 'classic',
    receiptFontSize: currentBusiness?.receiptFontSize || 'base',
    receiptBold: currentBusiness?.receiptBold || false,
    receiptItalic: currentBusiness?.receiptItalic || false,
    receiptFontColor: currentBusiness?.receiptFontColor || '#000000',
    businessDetailsFontSize: currentBusiness?.businessDetailsFontSize || 'base',
    businessDetailsFontColor: currentBusiness?.businessDetailsFontColor || '#000000',
    logo: currentBusiness?.logo || '',
    appLogoWidth: currentBusiness?.appLogoWidth || 40,
    appLogoHeight: currentBusiness?.appLogoHeight || 40,
    appLogoScale: currentBusiness?.appLogoScale || 1.0,
    receiptLogoWidth: currentBusiness?.receiptLogoWidth || 64,
    receiptLogoHeight: currentBusiness?.receiptLogoHeight || 64,
    receiptLogoScale: currentBusiness?.receiptLogoScale || 1.0,
  });

  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [newActivationCode, setNewActivationCode] = useState('');

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setBusinessForm({ ...businessForm, logo: reader.result as string });
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSaveBusiness = () => {
    if (currentBusiness) {
      updateBusiness(currentBusiness.id, {
        name: businessForm.name,
        location: businessForm.location,
        district: businessForm.district,
        phone: businessForm.phone,
        startingCapital: parseFloat(businessForm.startingCapital) || 0,
        receiptFooter: businessForm.receiptFooter,
        receiptDesign: businessForm.receiptDesign as any,
        receiptFontSize: businessForm.receiptFontSize as any,
        receiptBold: businessForm.receiptBold,
        receiptItalic: businessForm.receiptItalic,
        receiptFontColor: businessForm.receiptFontColor,
        businessDetailsFontSize: businessForm.businessDetailsFontSize as any,
        businessDetailsFontColor: businessForm.businessDetailsFontColor,
        logo: businessForm.logo,
        appLogoWidth: businessForm.appLogoWidth,
        appLogoHeight: businessForm.appLogoHeight,
        appLogoScale: businessForm.appLogoScale,
        receiptLogoWidth: businessForm.receiptLogoWidth,
        receiptLogoHeight: businessForm.receiptLogoHeight,
        receiptLogoScale: businessForm.receiptLogoScale,
      });
      setIsSavingProfile(true);
      setTimeout(() => setIsSavingProfile(false), 2000);
    }
  };

  const handleThemeChange = (theme: 'light' | 'dark') => {
    updateSettings({ theme });
  };

  const handleUpdateActivationCode = async () => {
    if (!newActivationCode.trim()) return;
    const res = await verifyActivationCode(newActivationCode.trim());
    if (res) {
      localStorage.setItem('biz_activation_code', newActivationCode.trim());
      localStorage.setItem('biz_activation_base_products', useAppStore.getState().products.filter(p => !p.isArchived).length.toString());
      // We can also extract the plan if we want
      try {
        const payloadStr = atob(newActivationCode.trim());
        const payload = JSON.parse(payloadStr);
        if (payload.p) {
          updateSettings({ planType: payload.p });
        }
      } catch(e) {}
      alert('Activation code updated successfully!');
      setNewActivationCode('');
    } else {
      alert('Invalid activation code.');
    }
  };

  const toggleSection = (section: string) => {
    if (expandedSection === section) {
      setExpandedSection(null);
    } else {
      setExpandedSection(section);
    }
  };

  return (
    <div className="max-w-md mx-auto pb-10 pt-4 animate-in fade-in zoom-in-95 duration-200">
      <MenuItem isExpanded={expandedSection === "subscription"} onToggle={toggleSection} id="subscription" icon={Shield} title="Subscription Details">
        <div className="space-y-6 pt-3">
          <div className="space-y-4">
            <div>
              <span className="block text-[13px] text-gray-500 mb-1">Current Plan / Tier</span>
              <span className="font-bold text-[17px] text-gray-900 dark:text-white">{settings?.planType || 'Kiosk / Retail'}</span>
            </div>
            
            <div>
              <span className="block text-[13px] text-gray-500 mb-1">Days Remaining</span>
              <span className="font-bold text-[15px] text-[#1aa15f]">{
                settings?.activationExpiresAt
                  ? Math.max(0, Math.floor((settings.activationExpiresAt - Date.now()) / (1000 * 60 * 60 * 24))) + ' days'
                  : 'N/A'
              }</span>
            </div>
            
            <div>
              <span className="block text-[13px] text-gray-500 mb-1">Expiration Date</span>
              <span className="font-bold text-[15px] text-gray-900 dark:text-white">{
                settings?.activationExpiresAt 
                  ? (new Date(settings.activationExpiresAt).getFullYear() > 2100 ? 'Lifetime' : new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: 'numeric' }).format(new Date(settings.activationExpiresAt)))
                  : 'Action Required'
              }</span>
            </div>
          </div>

          <div className="bg-gray-50 dark:bg-gray-800/50 -mx-5 -mb-5 px-5 py-6 space-y-4 border-t border-gray-100 dark:border-gray-800 rounded-b-[1.25rem]">
            <h4 className="font-bold text-[16px] text-gray-900 dark:text-white mb-2">Available Plans</h4>
            
            <div className="space-y-0 text-sm border-b border-gray-200 dark:border-gray-700/50 pb-4">
              <div className="flex justify-between items-start">
                <div>
                  <div className="font-[500] text-[16px] text-gray-900 dark:text-white">Kiosk / Retail</div>
                  <div className="text-[13px] text-gray-500 mt-0.5">Perfect for small shops and kiosks</div>
                </div>
                <div className="text-right">
                  <div className="font-bold text-[16px] text-gray-900 dark:text-white">UGX 10k</div>
                  <div className="text-[12px] text-gray-500 mt-0.5">/mo</div>
                </div>
              </div>
            </div>

            <div className="space-y-0 text-sm border-b border-gray-200 dark:border-gray-700/50 pb-4 pt-2">
              <div className="flex justify-between items-start">
                <div>
                  <div className="font-[500] text-[16px] text-gray-900 dark:text-white">Supermarket / Pharmacy</div>
                  <div className="text-[13px] text-gray-500 mt-0.5">For mid-sized stores and pharmacies</div>
                </div>
                <div className="text-right">
                  <div className="font-bold text-[16px] text-gray-900 dark:text-white">UGX 25k-30k</div>
                  <div className="text-[12px] text-gray-500 mt-0.5">/mo</div>
                </div>
              </div>
            </div>

            <div className="space-y-0 text-sm pb-2 pt-2">
              <div className="flex justify-between items-start">
                <div>
                  <div className="font-[500] text-[16px] text-gray-900 dark:text-white">Wholesale</div>
                  <div className="text-[13px] text-gray-500 mt-0.5">For large wholesale and distributor businesses</div>
                </div>
                <div className="text-right">
                  <div className="font-bold text-[16px] text-gray-900 dark:text-white">UGX 50k</div>
                  <div className="text-[12px] text-gray-500 mt-0.5">/mo</div>
                </div>
              </div>
            </div>

            <button className="w-full bg-[#1F66FF] hover:bg-blue-700 text-white font-[500] py-3.5 rounded-xl transition-colors mt-2 text-[15px]">
              Change / Upgrade Plan
            </button>
          </div>
        </div>
      </MenuItem>

      <MenuItem isExpanded={expandedSection === "business"} onToggle={toggleSection} id="business" icon={Building2} title="Business Profile">
        <div className="pt-3 -mx-5 -mb-5 px-5 bg-[#f9fafb] dark:bg-gray-800/30 pb-5 rounded-b-[1.25rem]">
           <div className="flex justify-between items-center bg-white dark:bg-gray-900 p-4 rounded-xl mb-6 shadow-sm border border-gray-100 dark:border-gray-800">
             <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
                  <Building2 size={20} strokeWidth={2} />
                </div>
                <div>
                   <div className="font-bold text-gray-900 dark:text-white text-[15px]">Profile Details</div>
                   <div className="text-[13px] text-gray-500">Used for reports and statements</div>
                </div>
             </div>
             <button className="text-[#1F66FF] dark:text-blue-400 font-[500] text-[15px]">Cancel</button>
           </div>
           
           <div className="space-y-5">
              <div>
                <label className="block text-[11px] font-bold text-gray-500 dark:text-gray-400 uppercase tracking-widest mb-2">BUSINESS NAME</label>
                <input type="text" className="w-full bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl px-4 py-3.5 text-[15px] text-gray-900 dark:text-white outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all font-medium" value={businessForm.name} onChange={e => setBusinessForm({...businessForm, name: e.target.value})} />
              </div>
              
              <div>
                <label className="block text-[11px] font-bold text-gray-500 dark:text-gray-400 uppercase tracking-widest mb-2">LOCATION</label>
                <input type="text" className="w-full bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl px-4 py-3.5 text-[15px] text-gray-900 dark:text-white outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all font-medium" value={businessForm.location} onChange={e => setBusinessForm({...businessForm, location: e.target.value})} />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-gray-500 dark:text-gray-400 uppercase tracking-widest mb-2">DISTRICT/CITY/AREA</label>
                <input type="text" className="w-full bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl px-4 py-3.5 text-[15px] text-gray-900 dark:text-white outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all font-medium" value={businessForm.district} onChange={e => setBusinessForm({...businessForm, district: e.target.value})} />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-gray-500 dark:text-gray-400 uppercase tracking-widest mb-2">CONTACT NUMBER</label>
                <div className="flex shadow-sm rounded-xl">
                  <span className="inline-flex items-center px-4 rounded-l-xl border border-r-0 border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-800 text-gray-500 sm:text-sm font-bold">
                    +256
                  </span>
                  <input type="tel" maxLength={10} className="flex-1 w-full bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-r-xl px-4 py-3.5 text-[15px] text-gray-900 dark:text-white outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all font-medium" value={businessForm.phone} onChange={e => setBusinessForm({...businessForm, phone: e.target.value})} />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-gray-500 dark:text-gray-400 uppercase tracking-widest mb-2">STARTING CAPITAL</label>
                <input type="number" className="w-full bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl px-4 py-3.5 text-[15px] text-gray-900 dark:text-white outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all placeholder:text-gray-400 font-medium" placeholder="e.g. 5,000,000" value={businessForm.startingCapital} onChange={e => setBusinessForm({...businessForm, startingCapital: e.target.value})} />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-gray-500 dark:text-gray-400 uppercase tracking-widest mb-2">BUSINESS LOGO</label>
                <div className="flex items-center gap-4 py-1">
                  <label className="px-5 py-2.5 bg-blue-50 dark:bg-blue-900/30 text-[#1F66FF] dark:text-blue-400 font-bold rounded-full text-sm hover:bg-blue-100 transition-colors cursor-pointer">
                    Choose File
                    <input type="file" accept="image/*" className="hidden" onChange={handleLogoUpload} />
                  </label>
                  {businessForm.logo ? (
                    <img src={businessForm.logo} alt="Logo" className="h-10 w-auto rounded" />
                  ) : (
                    <span className="text-gray-500 text-[15px]">No file chosen</span>
                  )}
                </div>
              </div>

              {businessForm.logo && (
                <div className="space-y-4 p-4 border border-gray-100 dark:border-gray-800 rounded-xl bg-gray-50/50 dark:bg-gray-800/30">
                  <h4 className="text-[11px] font-bold text-gray-500 dark:text-gray-400 uppercase tracking-widest mb-2">App Logo Settings</h4>
                  <div className="space-y-3">
                    <div>
                      <div className="flex justify-between mb-1">
                        <label className="text-xs text-gray-600 dark:text-gray-300">Width ({businessForm.appLogoWidth}px)</label>
                      </div>
                      <input type="range" min="16" max="100" value={businessForm.appLogoWidth} onChange={e => setBusinessForm({...businessForm, appLogoWidth: parseInt(e.target.value)})} className="w-full h-1.5 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-[#1F66FF]" />
                    </div>
                    <div>
                      <div className="flex justify-between mb-1">
                        <label className="text-xs text-gray-600 dark:text-gray-300">Height ({businessForm.appLogoHeight}px)</label>
                      </div>
                      <input type="range" min="16" max="100" value={businessForm.appLogoHeight} onChange={e => setBusinessForm({...businessForm, appLogoHeight: parseInt(e.target.value)})} className="w-full h-1.5 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-[#1F66FF]" />
                    </div>
                    <div>
                      <div className="flex justify-between mb-1">
                        <label className="text-xs text-gray-600 dark:text-gray-300">Zoom ({(businessForm.appLogoScale || 1).toFixed(1)}x)</label>
                      </div>
                      <input type="range" min="0.5" max="3" step="0.1" value={businessForm.appLogoScale} onChange={e => setBusinessForm({...businessForm, appLogoScale: parseFloat(e.target.value)})} className="w-full h-1.5 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-[#1F66FF]" />
                    </div>
                  </div>

                  <h4 className="text-[11px] font-bold text-gray-500 dark:text-gray-400 uppercase tracking-widest mt-6 mb-2">Receipt Logo Settings</h4>
                  <div className="space-y-3">
                    <div>
                      <div className="flex justify-between mb-1">
                        <label className="text-xs text-gray-600 dark:text-gray-300">Width ({businessForm.receiptLogoWidth}px)</label>
                      </div>
                      <input type="range" min="32" max="200" value={businessForm.receiptLogoWidth} onChange={e => setBusinessForm({...businessForm, receiptLogoWidth: parseInt(e.target.value)})} className="w-full h-1.5 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-[#1F66FF]" />
                    </div>
                    <div>
                      <div className="flex justify-between mb-1">
                        <label className="text-xs text-gray-600 dark:text-gray-300">Height ({businessForm.receiptLogoHeight}px)</label>
                      </div>
                      <input type="range" min="32" max="200" value={businessForm.receiptLogoHeight} onChange={e => setBusinessForm({...businessForm, receiptLogoHeight: parseInt(e.target.value)})} className="w-full h-1.5 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-[#1F66FF]" />
                    </div>
                    <div>
                      <div className="flex justify-between mb-1">
                        <label className="text-xs text-gray-600 dark:text-gray-300">Zoom ({(businessForm.receiptLogoScale || 1).toFixed(1)}x)</label>
                      </div>
                      <input type="range" min="0.5" max="3" step="0.1" value={businessForm.receiptLogoScale} onChange={e => setBusinessForm({...businessForm, receiptLogoScale: parseFloat(e.target.value)})} className="w-full h-1.5 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-[#1F66FF]" />
                    </div>
                  </div>
                </div>
              )}

              <div>
                <label className="block text-[11px] font-bold text-gray-500 dark:text-gray-400 uppercase tracking-widest mb-2">RECEIPT FOOTER MESSAGE</label>
                <input type="text" className="w-full bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl px-4 py-3.5 text-[15px] text-gray-900 dark:text-white outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all placeholder:text-gray-400 font-medium" placeholder="e.g. Thank you for your business!" value={businessForm.receiptFooter} onChange={e => setBusinessForm({...businessForm, receiptFooter: e.target.value})} />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-gray-500 dark:text-gray-400 uppercase tracking-widest mb-2">RECEIPT DESIGN</label>
                <select className="w-full bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl px-4 py-3.5 text-[15px] text-gray-900 dark:text-white outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 appearance-none font-medium text-left pr-8" value={businessForm.receiptDesign} onChange={e => setBusinessForm({...businessForm, receiptDesign: e.target.value as any})}>
                  <option value="classic">Classic (Monospace, Dashed Lines)</option>
                  <option value="modern">Modern</option>
                  <option value="minimal">Minimal</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[11px] font-bold text-gray-500 dark:text-gray-400 uppercase tracking-widest mb-2">RECEIPT FONT SIZE</label>
                  <select className="w-full bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl px-4 py-3.5 text-[15px] text-gray-900 dark:text-white outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 appearance-none font-medium" value={businessForm.receiptFontSize} onChange={e => setBusinessForm({...businessForm, receiptFontSize: e.target.value as any})}>
                    <option value="sm">Small</option>
                    <option value="base">Medium</option>
                    <option value="lg">Large</option>
                    <option value="xl">X-Large</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-gray-500 dark:text-gray-400 uppercase tracking-widest mb-2">RECEIPT STYLE</label>
                  <div className="flex items-center gap-4 h-[48px]">
                    <label className="flex items-center gap-2.5 text-[15px] text-gray-700 dark:text-gray-300 cursor-pointer">
                      <input type="checkbox" className="w-[18px] h-[18px] rounded-[4px] border-gray-300 dark:border-gray-600 text-[#1F66FF] focus:ring-[#1F66FF] bg-white dark:bg-gray-900" checked={businessForm.receiptBold} onChange={e => setBusinessForm({...businessForm, receiptBold: e.target.checked})} />
                      Bold
                    </label>
                    <label className="flex items-center gap-2.5 text-[15px] text-gray-700 dark:text-gray-300 cursor-pointer">
                      <input type="checkbox" className="w-[18px] h-[18px] rounded-[4px] border-gray-300 dark:border-gray-600 text-[#1F66FF] focus:ring-[#1F66FF] bg-white dark:bg-gray-900" checked={businessForm.receiptItalic} onChange={e => setBusinessForm({...businessForm, receiptItalic: e.target.checked})} />
                      <span className="italic">Italic</span>
                    </label>
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-gray-500 dark:text-gray-400 uppercase tracking-widest mb-2">RECEIPT FONT COLOR</label>
                <div className="flex gap-2">
                  <div className="relative w-[48px] h-[48px] rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 flex items-center justify-center shrink-0 overflow-hidden">
                    <input type="color" className="absolute inset-[-10px] w-[100px] h-[100px] opacity-0 cursor-pointer" value={businessForm.receiptFontColor} onChange={e => setBusinessForm({...businessForm, receiptFontColor: e.target.value})} />
                    <div className="w-[18px] h-[18px] rounded-sm border border-gray-200 dark:border-gray-700 pointer-events-none" style={{ backgroundColor: businessForm.receiptFontColor }} />
                  </div>
                  <input type="text" className="w-full bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl px-4 py-3.5 text-[15px] text-gray-900 dark:text-white outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all font-medium" value={businessForm.receiptFontColor} onChange={e => setBusinessForm({...businessForm, receiptFontColor: e.target.value})} />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[11px] font-bold text-gray-500 dark:text-gray-400 uppercase tracking-widest mb-2">BUSINESS DETAILS FONT SIZE</label>
                  <select className="w-full bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl px-4 py-3.5 text-[15px] text-gray-900 dark:text-white outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 appearance-none font-medium" value={businessForm.businessDetailsFontSize} onChange={e => setBusinessForm({...businessForm, businessDetailsFontSize: e.target.value as any})}>
                    <option value="sm">Small</option>
                    <option value="base">Medium</option>
                    <option value="lg">Large</option>
                    <option value="xl">X-Large</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-gray-500 dark:text-gray-400 uppercase tracking-widest mb-2 leading-tight h-[28px] flex items-end">BUSINESS DETAILS FONT COLOR</label>
                   <div className="flex gap-2">
                    <div className="relative w-[48px] h-[48px] rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 flex items-center justify-center shrink-0 overflow-hidden">
                      <input type="color" className="absolute inset-[-10px] w-[100px] h-[100px] opacity-0 cursor-pointer" value={businessForm.businessDetailsFontColor} onChange={e => setBusinessForm({...businessForm, businessDetailsFontColor: e.target.value})} />
                      <div className="w-[18px] h-[18px] rounded-sm border border-gray-200 dark:border-gray-700 pointer-events-none" style={{ backgroundColor: businessForm.businessDetailsFontColor }} />
                    </div>
                    <input type="text" className="w-full bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl px-4 py-3.5 text-[15px] text-gray-900 dark:text-white outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all font-medium" value={businessForm.businessDetailsFontColor} onChange={e => setBusinessForm({...businessForm, businessDetailsFontColor: e.target.value})} />
                  </div>
                </div>
              </div>

              <button onClick={handleSaveBusiness} className="w-full bg-[#1F66FF] hover:bg-blue-700 text-white font-[500] py-3.5 rounded-xl transition-colors mt-6 text-[15px] disabled:opacity-80 disabled:cursor-not-allowed">
                {isSavingProfile ? <span className="flex items-center justify-center gap-2"><CheckSquare size={18} /> Saved successfully!</span> : "Save Profile"}
              </button>
           </div>
        </div>
      </MenuItem>

      <MenuItem isExpanded={expandedSection === "appearance"} onToggle={toggleSection} id="appearance" icon={Sun} title="Appearance">
        <div className="pt-3">
          <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-3">Theme Selection</label>
          <div className="grid grid-cols-2 gap-3">
            <button
              onClick={() => handleThemeChange('light')}
              className={cn(
                "flex flex-col items-center justify-center gap-3 py-4 rounded-xl font-bold transition-all border-2",
                settings?.theme !== 'dark' 
                  ? "bg-blue-50/50 border-blue-500 text-blue-600 dark:bg-blue-900/20 dark:border-blue-500 dark:text-blue-400" 
                  : "bg-transparent border-gray-100 text-gray-500 hover:bg-gray-50 dark:border-gray-800 dark:text-gray-400 dark:hover:bg-gray-800"
              )}
            >
              <Sun size={24} strokeWidth={settings?.theme !== 'dark' ? 2.5 : 2} />
              <span className="text-[11px] uppercase tracking-widest">Light</span>
            </button>
            <button
              onClick={() => handleThemeChange('dark')}
              className={cn(
                "flex flex-col items-center justify-center gap-3 py-4 rounded-xl font-bold transition-all border-2",
                settings?.theme === 'dark' 
                  ? "bg-blue-50/50 border-blue-500 text-blue-600 dark:bg-blue-900/20 dark:border-blue-500 dark:text-blue-400" 
                  : "bg-transparent border-gray-100 text-gray-500 hover:bg-gray-50 dark:border-gray-800 dark:text-gray-400 dark:hover:bg-gray-800"
              )}
            >
              <Moon size={24} strokeWidth={settings?.theme === 'dark' ? 2.5 : 2} />
              <span className="text-[11px] uppercase tracking-widest">Dark</span>
            </button>
          </div>
        </div>
      </MenuItem>

      <MenuItem isExpanded={expandedSection === "security"} onToggle={toggleSection} id="security" icon={Lock} title="Security">
        <div className="space-y-4 pt-3">
          <div>
            <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1.5">Current PIN</label>
            <div className="flex items-center gap-3">
              <p className="font-mono text-base font-bold text-gray-900 dark:text-white">
                {isPinVisible ? (currentUser?.pin || "****") : "****"}
              </p>
              <button 
                onClick={() => setIsPinVisible(!isPinVisible)}
                className="text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 transition-colors"
                title={isPinVisible ? "Hide PIN" : "Show PIN"}
              >
                {isPinVisible ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>
          
          {!isChangingPin ? (
            <button 
              onClick={() => setIsChangingPin(true)}
              className="text-sm text-blue-600 dark:text-blue-400 font-bold hover:underline"
            >
              Change PIN
            </button>
          ) : (
            <div className="space-y-3 pt-2">
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">New PIN</label>
              <input 
                type="text" 
                maxLength={4}
                value={newPin}
                onChange={(e) => {
                  const val = e.target.value.replace(/\D/g, '');
                  setNewPin(val);
                }}
                placeholder="Enter new 4-digit PIN"
                className="w-full bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl px-4 py-3 text-[15px] text-gray-900 dark:text-white outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all font-mono"
              />
              <div className="flex gap-2">
                <button 
                  onClick={() => {
                    if (newPin.length !== 4) {
                      alert('PIN must be exactly 4 digits');
                      return;
                    }
                    if (currentUser) {
                      updateUser(currentUser.id, { pin: newPin });
                      setIsChangingPin(false);
                      setNewPin('');
                    }
                  }}
                  disabled={!newPin}
                  className="px-4 py-2 bg-blue-600 text-white text-sm font-bold rounded-xl hover:bg-blue-700 disabled:opacity-50 transition-colors"
                >
                  Save New PIN
                </button>
                <button 
                  onClick={() => {
                    setIsChangingPin(false);
                    setNewPin('');
                  }}
                  className="px-4 py-2 bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 text-sm font-bold rounded-xl hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}
        </div>
      </MenuItem>

      <MenuItem isExpanded={expandedSection === "organization"} onToggle={toggleSection} id="organization" icon={Users} title="Organization">
        <div className="pt-3 -mx-5 -mb-5 px-5 bg-[#f9fafb] dark:bg-gray-800/30 pb-5 rounded-b-[1.25rem] divide-y divide-gray-100 dark:divide-gray-800">
           <div onClick={() => navigate('/users')} className="py-4 flex justify-between items-center bg-transparent cursor-pointer">
             <div className="flex items-center gap-4">
                <div className="w-[42px] h-[42px] rounded-xl bg-teal-50 dark:bg-teal-900/30 text-teal-600 dark:text-teal-400 flex items-center justify-center shrink-0">
                  <Users size={20} strokeWidth={2} />
                </div>
                <div>
                   <div className="font-[500] text-gray-900 dark:text-white text-[16px]">Team Members</div>
                   <div className="text-[13px] text-gray-500">Manage users and roles</div>
                </div>
             </div>
             <ChevronRight size={18} className="text-gray-300 dark:text-gray-600" />
           </div>

           <div onClick={() => navigate('/attendance')} className="py-4 flex justify-between items-center bg-transparent cursor-pointer">
             <div className="flex items-center gap-4">
                <div className="w-[42px] h-[42px] rounded-xl bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
                  <Clock size={20} strokeWidth={2} />
                </div>
                <div>
                   <div className="font-[500] text-gray-900 dark:text-white text-[16px]">Attendance</div>
                   <div className="text-[13px] text-gray-500">Track staff presence & hours</div>
                </div>
             </div>
             <ChevronRight size={18} className="text-gray-300 dark:text-gray-600" />
           </div>

            <div onClick={() => navigate('/targets')} className="py-4 flex justify-between items-center bg-transparent cursor-pointer">
             <div className="flex items-center gap-4">
                <div className="w-[42px] h-[42px] rounded-xl bg-emerald-50 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                  <Target size={20} strokeWidth={2} />
                </div>
                <div>
                   <div className="font-[500] text-gray-900 dark:text-white text-[16px]">Targets</div>
                   <div className="text-[13px] text-gray-500">Manage business goals</div>
                </div>
             </div>
             <ChevronRight size={18} className="text-gray-300 dark:text-gray-600" />
           </div>

           <div onClick={() => navigate('/discounts')} className="py-4 flex justify-between items-center bg-transparent cursor-pointer">
             <div className="flex items-center gap-4">
                <div className="w-[42px] h-[42px] rounded-xl bg-fuchsia-50 dark:bg-fuchsia-900/30 text-fuchsia-600 dark:text-fuchsia-400 flex items-center justify-center shrink-0">
                  <Tag size={20} strokeWidth={2} />
                </div>
                <div>
                   <div className="font-[500] text-gray-900 dark:text-white text-[16px]">Discounts</div>
                   <div className="text-[13px] text-gray-500">Manage sales discounts</div>
                </div>
             </div>
             <ChevronRight size={18} className="text-gray-300 dark:text-gray-600" />
           </div>

           <div onClick={() => navigate('/audit-logs')} className="py-4 flex justify-between items-center bg-transparent cursor-pointer">
             <div className="flex items-center gap-4">
                <div className="w-[42px] h-[42px] rounded-xl bg-amber-50 dark:bg-amber-900/30 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
                  <FileText size={20} strokeWidth={2} />
                </div>
                <div>
                   <div className="font-[500] text-gray-900 dark:text-white text-[16px]">Audit Logs</div>
                   <div className="text-[13px] text-gray-500">View activity trace</div>
                </div>
             </div>
             <ChevronRight size={18} className="text-gray-300 dark:text-gray-600" />
           </div>

           <div onClick={() => navigate('/system-formulas')} className="py-4 flex justify-between items-center bg-transparent cursor-pointer">
             <div className="flex items-center gap-4">
                <div className="w-[42px] h-[42px] rounded-xl bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-400 flex items-center justify-center shrink-0">
                  <Calculator size={20} strokeWidth={2} />
                </div>
                <div>
                   <div className="font-[500] text-gray-900 dark:text-white text-[16px]">System Formulas</div>
                   <div className="text-[13px] text-gray-500">View how the system calculates numbers</div>
                </div>
             </div>
             <ChevronRight size={18} className="text-gray-300 dark:text-gray-600" />
           </div>
        </div>
      </MenuItem>

      <MenuItem isExpanded={expandedSection === "stock-alerts"} onToggle={toggleSection} id="stock-alerts" icon={Bell} title="Stock Alerts">
         <div className="pt-3 -mx-5 -mb-5 px-5 bg-[#f9fafb] dark:bg-gray-800/30 pb-5 rounded-b-[1.25rem]">
           <div className="space-y-4">
              <div>
                <label className="block text-[11px] font-bold text-gray-500 dark:text-gray-400 uppercase tracking-widest mb-2">Minimum Stock Level</label>
                <input 
                  type="number" 
                  className="w-full bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl px-4 py-3.5 text-[15px] text-gray-900 dark:text-white outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all font-medium" 
                  value={settings.stockAlertMinLevel ?? 10} 
                  onChange={(e) => updateSettings({ stockAlertMinLevel: parseInt(e.target.value) || 0 })}
                />
              </div>
              
              <div className="bg-[#f8f9fa] dark:bg-gray-900/50 p-4 rounded-[14px]">
                 <div className="text-[11px] font-[600] text-gray-500 dark:text-gray-400 uppercase tracking-widest mb-1.5">TOTAL STOCK</div>
                 <div className="font-bold text-[20px] text-gray-900 dark:text-white">{products.filter(p => !p.isArchived && p.businessId === currentBusiness?.id).reduce((acc, p) => acc + (p.stock || 0), 0).toLocaleString()} items</div>
              </div>

              {products.filter(p => !p.isArchived && p.businessId === currentBusiness?.id).reduce((acc, p) => acc + (p.stock || 0), 0) > (settings.stockAlertMinLevel ?? 10) ? (
                <div className="bg-[#ecfdf3] dark:bg-green-900/10 border border-[#d1fadf] dark:border-green-900/30 p-4 rounded-[14px] flex items-center gap-3">
                   <div className="w-[20px] h-[20px] rounded bg-[#12b76a] flex items-center justify-center shrink-0">
                     <svg width="12" height="12" viewBox="0 0 12 12" fill="none" xmlns="http://www.w3.org/2000/svg">
                       <path d="M10 3L4.5 8.5L2 6" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                     </svg>
                   </div>
                   <span className="font-[500] text-[#027a48] dark:text-green-500 text-[15px]">Stock level is sufficient.</span>
                </div>
              ) : (
                <div className="bg-[#fef3f2] dark:bg-red-900/10 border border-[#fee4e2] dark:border-red-900/30 p-4 rounded-[14px] flex items-center gap-3">
                   <div className="w-[20px] h-[20px] rounded bg-[#d92d20] flex items-center justify-center shrink-0">
                     <svg width="12" height="12" viewBox="0 0 12 12" fill="none" xmlns="http://www.w3.org/2000/svg">
                       <path d="M6 3V6M6 9H6.01M1 11H11L6 1L1 11Z" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                     </svg>
                   </div>
                   <span className="font-[500] text-[#d92d20] dark:text-red-500 text-[15px]">Stock level insufficient.</span>
                </div>
              )}
           </div>
        </div>
      </MenuItem>

      <div onClick={() => navigate('/data-management')} className="bg-white dark:bg-gray-900 rounded-[1.25rem] shadow-[0_2px_10px_-4px_rgba(0,0,0,0.05)] border border-gray-100 dark:border-gray-800 mb-4 transition-all hover:shadow-[0_4px_15px_-4px_rgba(0,0,0,0.05)] cursor-pointer">
        <div className="w-full flex items-center justify-between p-5">
          <div className="flex items-center gap-4">
            <div className="w-[52px] h-[52px] rounded-[18px] bg-blue-50 dark:bg-blue-900/30 flex items-center justify-center text-blue-500 dark:text-blue-400 shrink-0">
              <FileText size={24} strokeWidth={2} />
            </div>
            <span className="font-bold text-gray-900 dark:text-white uppercase tracking-widest text-[13px] text-left leading-tight">Data Management</span>
          </div>
          <ChevronRight size={20} className="text-gray-400 shrink-0" />
        </div>
      </div>

      <div className="pt-8 pb-10 flex flex-col items-center justify-center text-center">
        <h3 className="text-[12px] font-bold text-gray-400 uppercase tracking-[0.2em] mb-1">Bizincome v1.0</h3>
        <p className="text-[10px] font-bold text-gray-300 uppercase tracking-widest">@ AKAMPULIRA EDRINE EDDYMAN</p>
      </div>
    </div>
  );
}
