import React, { useState } from 'react';
import { useAppStore } from '../store/useStore';
import { Download, Trash2, Plus, Eye, EyeOff, Info, User as UserIcon } from 'lucide-react';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';

export function UserManagement() {
  const { users, currentUser, currentBusiness, addUser, removeUser, clearTeamMembers, logAction } = useAppStore();
  const [showAddForm, setShowAddForm] = useState(false);
  const [name, setName] = useState('');
  const [pin, setPin] = useState('');
  const [role, setRole] = useState<'employee' | 'owner'>('employee');
  const [showPin, setShowPin] = useState(false);

  const teamMembers = users.filter(u => currentBusiness && u.businessIds.includes(currentBusiness.id));

  const handleSaveUser = () => {
    if (!name.trim() || pin.length !== 4 || !currentBusiness) {
      alert("Please provide a valid name and 4-digit PIN.");
      return;
    }

    addUser({
      name: name.trim(),
      pin,
      role,
      businessIds: [currentBusiness.id]
    });

    setName('');
    setPin('');
    setRole('employee');
    setShowAddForm(false);
  };

  const handleDownloadPDF = () => {
    logAction('EXPORT_REPORT', 'report', 'pdf', `Exported team members list to PDF`);
    const doc = new jsPDF();
    doc.setFontSize(20);
    doc.text('Team Members', 14, 22);
    doc.setFontSize(10);
    doc.text(`Business: ${currentBusiness?.name || 'Unknown'}`, 14, 30);
    
    const tableData = teamMembers.map(u => [
      u.name,
      u.role.toUpperCase(),
      u.pin
    ]);

    autoTable(doc, {
      startY: 40,
      head: [['Name', 'Role', 'PIN Details']],
      body: tableData,
      theme: 'grid',
      headStyles: { fillColor: [59, 130, 246] },
    });

    doc.save('team-members.pdf');
  };

  const handleDeleteAll = () => {
    if (window.confirm("Are you sure you want to remove all team members except yourself?")) {
      clearTeamMembers();
    }
  };

  return (
    <div className="max-w-md mx-auto min-h-screen bg-[#fafafa] sm:max-w-none sm:bg-transparent animate-in fade-in zoom-in-95 duration-200 pb-24">
      <div className="px-5 sm:px-0 pt-6">
        
        {/* Header Section */}
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-[13px] font-bold text-gray-500 uppercase tracking-widest">Team Members</h2>
          <div className="flex items-center space-x-2">
            <button 
              onClick={handleDownloadPDF}
              className="w-10 h-10 flex items-center justify-center rounded-xl bg-blue-50 text-blue-600 hover:bg-blue-100 transition-colors"
            >
              <Download size={18} />
            </button>
            <button 
              onClick={handleDeleteAll}
              className="w-10 h-10 flex items-center justify-center rounded-xl bg-red-50 text-red-600 hover:bg-red-100 transition-colors"
            >
              <Trash2 size={18} />
            </button>
            <button 
              onClick={() => setShowAddForm(!showAddForm)}
              className="w-10 h-10 flex items-center justify-center rounded-xl bg-gray-100 text-gray-700 hover:bg-gray-200 transition-colors"
            >
              <Plus size={18} />
            </button>
          </div>
        </div>

        {/* Add User Card */}
        {showAddForm && (
          <div className="bg-white p-6 rounded-[24px] shadow-sm mb-6 border border-gray-100 animate-in slide-in-from-top-4 duration-200">
            <div className="mb-4">
              <label className="block text-xs font-bold text-gray-500 uppercase tracking-widest mb-2">Name</label>
              <input 
                type="text" 
                className="w-full bg-white border border-gray-200 rounded-[14px] px-4 py-3 text-[15px] text-gray-900 outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all font-medium" 
                value={name} 
                onChange={(e) => setName(e.target.value)} 
              />
            </div>
            
            <div className="grid grid-cols-2 gap-4 mb-4">
              <div>
                <label className="block text-xs font-bold text-gray-500 uppercase tracking-widest mb-2">Pin (4 Digits)</label>
                <div className="relative">
                  <input 
                    type={showPin ? "text" : "password"} 
                    className="w-full bg-white border border-gray-200 rounded-[14px] pl-4 pr-10 py-3 text-[15px] text-gray-900 outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all font-mono font-medium tracking-widest" 
                    maxLength={4} 
                    value={pin} 
                    onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))} 
                  />
                  <button 
                    type="button" 
                    onClick={() => setShowPin(!showPin)} 
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 p-1"
                  >
                    {showPin ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </div>
              
              <div>
                <label className="block text-xs font-bold text-gray-500 uppercase tracking-widest mb-2">Role</label>
                <select 
                  className="w-full bg-white border border-blue-500 rounded-[14px] px-4 py-3 text-[15px] text-gray-900 outline-none focus:ring-1 focus:ring-blue-500 transition-all appearance-none font-medium bg-[url('data:image/svg+xml;charset=US-ASCII,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%2224%22%20height%3D%2224%22%20viewBox%3D%220%200%24%2024%22%20fill%3D%22none%22%20stroke%3D%22%236b7280%22%20stroke-width%3D%222%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%3E%3Cpolyline%20points%3D%226%209%2012%2015%2018%209%22%3E%3C%2Fpolyline%3E%3C%2Fsvg%3E')] bg-[length:16px] bg-[position:right_12px_center] bg-no-repeat" 
                  value={role} 
                  onChange={(e) => setRole(e.target.value as 'employee' | 'owner')}
                >
                  <option value="employee">Employee</option>
                  <option value="owner">Owner</option>
                </select>
              </div>
            </div>

            <div className="bg-[#f0f5ff] rounded-[14px] p-4 flex items-start gap-3 mb-6">
              <Info size={20} className="text-blue-500 shrink-0 mt-0.5" />
              <div className="text-sm text-blue-900/80 leading-relaxed">
                <p><strong className="text-blue-900 font-semibold">Employee:</strong> Cannot access the Home (Dashboard) or Reports pages.</p>
                <p><strong className="text-blue-900 font-semibold">Owner:</strong> Has full access to all pages and settings.</p>
              </div>
            </div>

            <button 
              onClick={handleSaveUser} 
              className="w-full bg-[#111827] hover:bg-black text-white font-[600] py-4 rounded-[14px] transition-colors text-[15px]"
            >
              Save User
            </button>
          </div>
        )}

        {/* Users List */}
        <div className="space-y-3">
          {teamMembers.map(user => (
            <div key={user.id} className="bg-white p-4 rounded-[20px] shadow-sm border border-gray-100 flex items-center justify-between gap-4 relative group">
              <div className="flex items-center gap-4 min-w-0">
                <div className="w-12 h-12 rounded-full bg-[#f0f5ff] text-blue-600 flex items-center justify-center shrink-0">
                  <UserIcon size={24} />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <h3 className="font-[500] text-gray-900 text-[16px] truncate">{user.name}</h3>
                    {currentUser?.id === user.id && (
                      <span className="px-2 py-0.5 bg-gray-100 text-gray-600 text-[11px] font-bold rounded-md uppercase tracking-wider">You</span>
                    )}
                  </div>
                  <div className="text-xs font-bold text-gray-400 uppercase tracking-widest mt-1">
                    {user.role}
                  </div>
                </div>
              </div>
              
              {/* Delete individual member action (only shows if not the current user and viewer is owner) */}
              {currentUser?.role === 'owner' && currentUser?.id !== user.id && (
                <button 
                  onClick={() => {
                    if (window.confirm("Remove this team member?")) removeUser(user.id);
                  }}
                  className="p-2 text-red-500 bg-red-50 hover:bg-red-100 rounded-xl transition-colors sm:opacity-0 sm:group-hover:opacity-100 shrink-0"
                >
                  <Trash2 size={16} />
                </button>
              )}
            </div>
          ))}
        </div>
        
        <div className="mt-12 text-center pb-8 opacity-50">
          <p className="text-xs font-bold tracking-[0.2em] text-gray-400 uppercase">Bizincome v1.0</p>
          <p className="text-[10px] font-bold tracking-widest text-gray-400 mt-2">@ AKAMPULIRA EDRINE EDDYMAN</p>
        </div>

      </div>
    </div>
  );
}
