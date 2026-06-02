import React, { useState, useMemo } from 'react';
import { useAppStore } from '../store/useStore';
import { format, parseISO, isSameDay, differenceInMinutes, parse, isAfter, isBefore } from 'date-fns';
import { Users, Clock, LogIn, LogOut, Activity, AlertTriangle, Search, Filter, Settings as SettingsIcon, Download, Trash2 } from 'lucide-react';
import { cn } from '../lib/utils';
import { Attendance as AttendanceType } from '../types';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

export function Attendance() {
  const { attendances, users, settings, updateSettings, currentUser, currentBusiness, clearAttendances, deleteAttendance, deleteAttendances, logAction } = useAppStore();
  const [selectedDate, setSelectedDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [searchTerm, setSearchTerm] = useState('');
  const [showConfig, setShowConfig] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const activeAttendances = (attendances || []).filter(a => a.businessId === currentBusiness?.id);

  // Expected hours
  const EXPECTED_START = settings.expectedStartTime || '08:00';
  const EXPECTED_END = settings.expectedEndTime || '18:00';
  
  const [tempStart, setTempStart] = useState(EXPECTED_START);
  const [tempEnd, setTempEnd] = useState(EXPECTED_END);

  const dateFilteredAttendances = useMemo(() => {
    const targetDate = parseISO(selectedDate);
    return activeAttendances.filter((a: any) => isSameDay(parseISO(a.loginTime), targetDate));
  }, [activeAttendances, selectedDate]);

  const viewData = useMemo(() => {
    let procs = dateFilteredAttendances.map((a: any) => {
      const user = users.find((u: any) => u.id === a.userId);
      const login = parseISO(a.loginTime);
      const logout = a.logoutTime ? parseISO(a.logoutTime) : null;
      
      const expectedStartObj = parse(`${selectedDate} ${EXPECTED_START}`, 'yyyy-MM-dd HH:mm', new Date());
      const expectedEndObj = parse(`${selectedDate} ${EXPECTED_END}`, 'yyyy-MM-dd HH:mm', new Date());

      const isLate = isAfter(login, expectedStartObj);
      const leftEarly = logout ? isBefore(logout, expectedEndObj) : false;

      let workedMinutes = 0;
      if (logout) {
        workedMinutes = differenceInMinutes(logout, login);
      } else {
        // if active, calculate up to now
        workedMinutes = differenceInMinutes(new Date(), login);
      }

      const workedHours = Math.floor(workedMinutes / 60);
      const workedMins = workedMinutes % 60;

      const idle = a.status === 'active' && !a.firstActivityTime;

      return {
        ...a,
        userName: user?.name || 'Unknown',
        loginStr: format(login, 'hh:mm a'),
        logoutStr: logout ? format(logout, 'hh:mm a') : '---',
        firstActivityStr: a.firstActivityTime ? format(parseISO(a.firstActivityTime), 'hh:mm a') : '---',
        workedStr: `${workedHours}h ${workedMins}m`,
        workedMinutes,
        isLate,
        leftEarly,
        idle
      };
    });

    if (searchTerm) {
      procs = procs.filter((p: any) => p.userName.toLowerCase().includes(searchTerm.toLowerCase()));
    }

    // sort by login time desc
    procs.sort((a: any,b: any) => new Date(b.loginTime).getTime() - new Date(a.loginTime).getTime());

    return procs;
  }, [dateFilteredAttendances, users, selectedDate, searchTerm]);

  // Summaries
  const totalPresent = viewData.length;
  const activeStaff = viewData.filter((v: any) => v.status === 'active').length;
  const inactiveStaff = viewData.filter((v: any) => v.idle).length;
  const completedStaff = viewData.filter((v: any) => v.status === 'logged_out').length;
  
  const totalMinutes = viewData.reduce((acc: any, curr: any) => acc + curr.workedMinutes, 0);
  const totalHrsStr = `${Math.floor(totalMinutes / 60)}h ${totalMinutes % 60}m`;

  const lateCount = viewData.filter((v: any) => v.isLate).length;
  const earlyCount = viewData.filter((v: any) => v.leftEarly).length;
  const isOwner = currentUser?.role === 'owner';

  const saveConfig = () => {
    updateSettings({ expectedStartTime: tempStart, expectedEndTime: tempEnd });
    setShowConfig(false);
  };

  const handleDownloadPDF = () => {
    logAction('EXPORT_REPORT', 'report', 'pdf', `Exported full attendance history to PDF`);
    const doc = new jsPDF();
    
    // Header
    doc.setFontSize(20);
    doc.text('Attendance Logs', 14, 22);
    doc.setFontSize(10);
    doc.setTextColor(100);
    doc.text(`Generated on: ${format(new Date(), 'MMM dd, yyyy HH:mm')}`, 14, 30);
    doc.text(`Business: ${currentBusiness?.name || 'My Business'}`, 14, 35);
    
    const tableData = activeAttendances.map((a: any) => {
      const user = users.find((u: any) => u.id === a.userId);
      return [
        format(parseISO(a.loginTime), 'MMM dd, yyyy'),
        user?.name || 'Unknown',
        format(parseISO(a.loginTime), 'HH:mm'),
        a.logoutTime ? format(parseISO(a.logoutTime), 'HH:mm') : 'Active',
        a.status
      ];
    });

    autoTable(doc, {
      startY: 45,
      head: [['Date', 'Staff', 'Login', 'Logout', 'Status']],
      body: tableData,
      theme: 'grid',
      styles: { fontSize: 9, cellPadding: 3 },
      headStyles: { fillColor: [59, 130, 246] },
    });

    doc.save(`Attendance-${format(new Date(), 'yyyy-MM-dd')}.pdf`);
  };

  const handleDeleteAll = () => {
    if (window.confirm('WARNING: Are you sure you want to delete all attendance records? A PDF copy will be downloaded automatically first.')) {
      try {
        handleDownloadPDF();
      } catch (err) {
        console.error('Error generating PDF before clearing:', err);
      }
      clearAttendances();
    }
  };

  const handleSelect = (id: string) => {
    setSelectedIds(prev => {
      if (prev.includes(id)) {
        return prev.filter(i => i !== id);
      }
      if (prev.length >= 10) {
        return prev;
      }
      return [...prev, id];
    });
  };

  const handleDeleteSelected = () => {
    deleteAttendances(selectedIds);
    setSelectedIds([]);
  };

  return (
    <div className="space-y-6 pb-24">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Attendance Tracking</h2>
          <p className="text-sm text-gray-500 dark:text-gray-400">Monitor staff presence, hours, and activity</p>
        </div>
        
        <div className="flex flex-wrap items-center gap-2">
          {isOwner && (
            <>
              {selectedIds.length > 0 && (
                <button
                  onClick={handleDeleteSelected}
                  className="flex items-center space-x-1 px-3 py-1.5 bg-red-600 text-white rounded-lg text-xs font-bold hover:bg-red-700 transition-colors animate-in zoom-in duration-150"
                  title="Delete selected records"
                >
                  <Trash2 size={16} />
                  <span className="hidden sm:inline">Delete Selected ({selectedIds.length})</span>
                </button>
              )}
              <button
                onClick={handleDownloadPDF}
                disabled={activeAttendances.length === 0}
                className="flex items-center space-x-1 px-3 py-1.5 bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 rounded-lg text-xs font-bold hover:bg-blue-100 dark:hover:bg-blue-900/50 disabled:opacity-50 transition-colors"
                title="Download full history PDF"
              >
                <Download size={16} />
                <span className="hidden sm:inline">PDF</span>
              </button>
              <button
                onClick={handleDeleteAll}
                disabled={activeAttendances.length === 0}
                className="flex items-center space-x-1 px-3 py-1.5 bg-red-50 dark:bg-red-900/30 text-red-600 dark:text-red-400 rounded-lg text-xs font-bold hover:bg-red-100 dark:hover:bg-red-900/50 disabled:opacity-50 transition-colors"
                title="Delete full history"
              >
                <Trash2 size={16} />
                <span className="hidden sm:inline">Delete</span>
              </button>
              <button
                onClick={() => setShowConfig(!showConfig)}
                className={cn(
                  "p-2 rounded-xl border transition-colors",
                  showConfig ? "bg-blue-50 dark:bg-blue-900/30 border-blue-200 dark:border-blue-800 text-blue-600 dark:text-blue-400" : "bg-white dark:bg-gray-900 border-gray-200 dark:border-gray-800 text-gray-600 dark:text-gray-300"
                )}
              >
                <SettingsIcon size={20} />
              </button>
            </>
          )}
          <input
            type="date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            className="px-4 py-2 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
          />
        </div>
      </div>

      {/* Configuration Panel */}
      {showConfig && isOwner && (
        <div className="bg-white dark:bg-gray-900 p-4 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-800">
          <h3 className="text-sm font-semibold text-gray-900 dark:text-white mb-3">Expected Shift Times</h3>
          <p className="text-xs text-gray-500 dark:text-gray-400 mb-4">Set the standard working hours. This calculates when staff are marked as late or leaving early.</p>
          <div className="flex flex-col sm:flex-row items-center gap-4">
            <div className="w-full">
              <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">Arrival Time</label>
              <input
                type="time"
                value={tempStart}
                onChange={(e) => setTempStart(e.target.value)}
                className="w-full px-3 py-2 bg-gray-50 dark:bg-gray-950 border border-gray-200 dark:border-gray-800 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm font-medium"
              />
            </div>
            <div className="w-full">
              <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">Departure Time</label>
              <input
                type="time"
                value={tempEnd}
                onChange={(e) => setTempEnd(e.target.value)}
                className="w-full px-3 py-2 bg-gray-50 dark:bg-gray-950 border border-gray-200 dark:border-gray-800 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm font-medium"
              />
            </div>
          </div>
          <div className="mt-4 flex justify-end">
             <button
                onClick={saveConfig}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-medium text-sm rounded-lg transition-colors"
             >
               Save Changes
             </button>
          </div>
        </div>
      )}

      {/* Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-gray-900 p-4 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-800">
          <div className="flex items-center space-x-2 mb-2">
            <Users className="text-blue-500" size={18} />
            <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300">Total Present</h3>
          </div>
          <p className="text-2xl font-bold text-gray-900 dark:text-white">{totalPresent}</p>
        </div>

        <div className="bg-white dark:bg-gray-900 p-4 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-800">
          <div className="flex items-center space-x-2 mb-2">
            <Activity className="text-green-500" size={18} />
            <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300">Active Staff</h3>
          </div>
          <p className="text-2xl font-bold text-gray-900 dark:text-white">{activeStaff}</p>
          <p className="text-xs text-gray-500 mt-1">{completedStaff} finished shift</p>
        </div>

        <div className="bg-white dark:bg-gray-900 p-4 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-800">
          <div className="flex items-center space-x-2 mb-2">
            <AlertTriangle className={inactiveStaff > 0 ? "text-amber-500" : "text-gray-400"} size={18} />
            <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300">Idle / Inactive</h3>
          </div>
          <p className="text-2xl font-bold text-gray-900 dark:text-white">{inactiveStaff}</p>
          <p className="text-xs text-gray-500 mt-1">Logged in, no activity</p>
        </div>

        <div className="bg-white dark:bg-gray-900 p-4 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-800">
          <div className="flex items-center space-x-2 mb-2">
            <Clock className="text-indigo-500" size={18} />
            <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300">Total Hours</h3>
          </div>
          <p className="text-2xl font-bold text-gray-900 dark:text-white">{totalHrsStr}</p>
        </div>
      </div>

      {/* Quick Alerts */}
      {(lateCount > 0 || earlyCount > 0) && (
        <div className="flex flex-col p-3 text-sm bg-orange-50 dark:bg-orange-900/20 text-orange-700 dark:text-orange-400 rounded-xl border border-orange-200 dark:border-orange-900/50">
           <div className="flex items-center mb-1">
             <AlertTriangle size={16} className="mr-2" />
             <span className="font-semibold">{lateCount} staff arrived late. {earlyCount} left early.</span>
           </div>
           {lateCount > 0 && <div className="text-xs ml-6">Late: {viewData.filter((v: any) => v.isLate).map((v: any) => v.userName).join(', ')}</div>}
           {earlyCount > 0 && <div className="text-xs ml-6">Left Early: {viewData.filter((v: any) => v.leftEarly).map((v: any) => v.userName).join(', ')}</div>}
        </div>
      )}

      {/* Staff List */}
      <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-800 overflow-hidden">
        <div className="p-4 border-b border-gray-100 dark:border-gray-800 flex items-center">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
            <input
              type="text"
              placeholder="Search staff..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 bg-gray-50 dark:bg-gray-950 border border-gray-200 dark:border-gray-800 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
            />
          </div>
        </div>

        {viewData.length === 0 ? (
          <div className="p-8 text-center text-gray-500 dark:text-gray-400">
            <Users size={48} className="mx-auto mb-3 opacity-20" />
            <p className="font-medium">No attendance records found for this date.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm whitespace-nowrap">
              <thead className="bg-gray-50 dark:bg-gray-800/50 text-gray-600 dark:text-gray-300 font-medium">
                <tr>
                  {isOwner && <th className="px-4 py-3 w-10"></th>}
                  <th className="px-4 py-3">Staff Name</th>
                  <th className="px-4 py-3">Login</th>
                  <th className="px-4 py-3">First Activity</th>
                  <th className="px-4 py-3">Logout</th>
                  <th className="px-4 py-3">Hours</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                {viewData.map((record: any) => (
                  <tr key={record.id} className="hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors">
                    {isOwner && (
                      <td className="px-4 py-3">
                        <input
                          type="checkbox"
                          checked={selectedIds.includes(record.id)}
                          onChange={() => handleSelect(record.id)}
                          disabled={!selectedIds.includes(record.id) && selectedIds.length >= 10}
                          className="w-4 h-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500 disabled:opacity-50"
                        />
                      </td>
                    )}
                    <td className="px-4 py-3 font-medium text-gray-900 dark:text-white">
                      {record.userName}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center space-x-1">
                        <LogIn size={14} className="text-gray-400" />
                        <span className={record.isLate ? "text-orange-600 font-semibold" : "text-gray-600 dark:text-gray-300"}>
                          {record.loginStr}
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <span className={record.idle ? "text-amber-500 font-semibold" : "text-gray-600 dark:text-gray-300"}>
                        {record.firstActivityStr}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center space-x-1">
                        <LogOut size={14} className="text-gray-400" />
                        <span className={record.leftEarly ? "text-orange-600 font-semibold" : "text-gray-600 dark:text-gray-300"}>
                          {record.logoutStr}
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3 font-medium text-gray-700 dark:text-gray-200">
                      {record.workedStr}
                    </td>
                    <td className="px-4 py-3">
                      <span className={cn(
                        "px-2.5 py-1 text-xs font-semibold rounded-full",
                        record.status === 'active' ? "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400" : "bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300"
                      )}>
                        {record.status === 'active' ? 'Active' : 'Logged Out'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      {isOwner && (
                        <button
                          onClick={() => deleteAttendance(record.id)}
                          className="p-1.5 text-gray-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors"
                          title="Delete record"
                        >
                          <Trash2 size={16} />
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
