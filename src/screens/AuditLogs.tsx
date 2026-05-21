import React, { useState, useMemo, useEffect } from 'react';
import { useAppStore } from '../store/useStore';
import { format, parseISO } from 'date-fns';
import { Search, Clock, FileText, User as UserIcon, Tag, Store, Filter, ArrowUpDown, Download, Trash2, Settings, X, Calendar, AlertTriangle } from 'lucide-react';
import { cn } from '../lib/utils';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

export function AuditLogs() {
  const { auditLogs, users, clearAuditLogs, deleteAuditLog, deleteAuditLogs, currentBusiness, settings, updateSettings, logAction } = useAppStore();
  const [searchTerm, setSearchTerm] = useState('');
  const [sortOrder, setSortOrder] = useState<'desc' | 'asc'>('desc');
  const [filterUser, setFilterUser] = useState<string>('all');
  const [filterType, setFilterType] = useState<string>('all');
  const [visibleCount, setVisibleCount] = useState(20);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [deleteAction, setDeleteAction] = useState<'all' | 'selected' | null>(null);
  
  const autoDownloadSetting = settings.autoDownloadAuditSettings || {
    frequency: 'never',
    time: '18:00'
  };
  const [showAutoDownloadSettings, setShowAutoDownloadSettings] = useState(false);
  
  const activeAuditLogs = auditLogs.filter(a => a.businessId === currentBusiness?.id);

  // We can just get action types from the first 500 items to avoid iterating thousands
  const actionTypes = useMemo(() => Array.from(new Set(activeAuditLogs.slice(0, 500).map((l: any) => l.actionType))), [activeAuditLogs]);

  const filteredLogs = useMemo(() => {
    let result = activeAuditLogs;
    
    if (filterUser !== 'all') {
      result = result.filter((log: any) => log.userId === filterUser);
    }
    
    if (filterType !== 'all') {
      result = result.filter((log: any) => log.actionType === filterType);
    }

    if (searchTerm) {
      const searchLower = searchTerm.toLowerCase();
      result = result.filter((log: any) => {
        const actionMatch = (log.actionType || '').toLowerCase().includes(searchLower);
        const descMatch = (log.description || '').toLowerCase().includes(searchLower);
        const userMatch = (users.find((u: any) => u.id === log.userId)?.name || '').toLowerCase().includes(searchLower);
        return actionMatch || descMatch || userMatch;
      });
    }

    result = [...result].sort((a: any, b: any) => {
      const aTime = new Date(a.timestamp).getTime();
      const bTime = new Date(b.timestamp).getTime();
      return sortOrder === 'desc' ? bTime - aTime : aTime - bTime;
    });

    return result;
  }, [activeAuditLogs, searchTerm, users, filterUser, filterType, sortOrder]);

  const displayLogs = filteredLogs.slice(0, visibleCount);

  const totalLogsCount = activeAuditLogs.length;

  const getActionColor = (actionType: string) => {
    const at = actionType || '';
    if (at.includes('CREATE_SALE') || at.includes('CREATE_PRODUCT')) return 'text-green-600 bg-green-50 dark:bg-green-900/20 dark:text-green-400';
    if (at.includes('DELETE')) return 'text-red-600 bg-red-50 dark:bg-red-900/20 dark:text-red-400';
    if (at.includes('UPDATE')) return 'text-blue-600 bg-blue-50 dark:bg-blue-900/20 dark:text-blue-400';
    if (at === 'LOGIN') return 'text-purple-600 bg-purple-50 dark:bg-purple-900/20 dark:text-purple-400';
    return 'text-gray-600 bg-gray-50 dark:bg-gray-800 dark:text-gray-400';
  };

  const getActionLabel = (actionType: string) => {
    return (actionType || 'UNKNOWN').replace(/_/g, ' ').toUpperCase();
  };

  const handleDownloadPDF = () => {
    logAction('EXPORT_REPORT', 'report', 'pdf', `Exported audit logs to PDF`);
    const doc = new jsPDF();
    
    doc.setFontSize(20);
    doc.text('Activity Audit Logs', 14, 22);
    doc.setFontSize(10);
    doc.setTextColor(100);
    doc.text(`Generated on: ${format(new Date(), 'MMM dd, yyyy HH:mm')}`, 14, 30);
    doc.text(`Business: ${currentBusiness?.name || 'My Business'}`, 14, 35);
    
    const tableData = filteredLogs.map((log: any) => [
      format(parseISO(log.timestamp), 'MMM dd, HH:mm'),
      users.find((u: any) => u.id === log.userId)?.name || 'Unknown',
      getActionLabel(log.actionType),
      log.description
    ]);

    autoTable(doc, {
      startY: 45,
      head: [['Timestamp', 'User', 'Action', 'Description']],
      body: tableData,
      theme: 'striped',
      headStyles: { fillColor: [59, 130, 246] },
      styles: { fontSize: 8 },
      columnStyles: {
        0: { cellWidth: 35 },
        1: { cellWidth: 30 },
        2: { cellWidth: 35 },
        3: { cellWidth: 'auto' }
      }
    });

    doc.save(`Audit-Logs-${format(new Date(), 'yyyy-MM-dd')}.pdf`);
  };

  useEffect(() => {
    const checkAutoDownload = () => {
      const { frequency, time: downloadTime, lastDownloadedDate } = autoDownloadSetting;
      if (frequency === 'never') return;

      const now = new Date();
      const currentHour = now.getHours();
      const currentMinute = now.getMinutes();
      
      const [targetHour, targetMinute] = downloadTime.split(':').map(Number);
      
      const isTimeReached = currentHour > targetHour || (currentHour === targetHour && currentMinute >= targetMinute);
      
      if (!isTimeReached) return;

      let shouldDownload = false;
      const today = format(now, 'yyyy-MM-dd');
      
      if (!lastDownloadedDate) {
        shouldDownload = true;
      } else {
        const diffDays = Math.floor((now.getTime() - new Date(lastDownloadedDate).getTime()) / (1000 * 60 * 60 * 24));
        if (frequency === 'daily' && diffDays >= 1 && today !== lastDownloadedDate) {
          shouldDownload = true;
        } else if (frequency === '3days' && diffDays >= 3) {
          shouldDownload = true;
        } else if (frequency === 'weekly' && diffDays >= 7) {
          shouldDownload = true;
        }
      }

      if (shouldDownload && filteredLogs.length > 0) {
        handleDownloadPDF();
        updateSettings({
          autoDownloadAuditSettings: {
            ...autoDownloadSetting,
            lastDownloadedDate: today
          }
        });
      }
    };

    const intervalId = setInterval(checkAutoDownload, 60000); // Check every minute
    checkAutoDownload(); // Check once immediately on mount
    
    return () => clearInterval(intervalId);
  }, [autoDownloadSetting, filteredLogs.length, updateSettings]);

  const handleDeleteAll = () => {
    setDeleteAction('all');
    setIsDeleteModalOpen(true);
  };

  const handleSelect = (id: string) => {
    setSelectedIds(prev => {
      if (prev.includes(id)) return prev.filter(i => i !== id);
      if (prev.length >= 50) return prev; // allow more than 10 selection for bulk operations
      return [...prev, id];
    });
  };

  const handleDeleteSelected = () => {
    setDeleteAction('selected');
    setIsDeleteModalOpen(true);
  };

  const confirmDelete = () => {
    if (deleteAction === 'all') {
      try {
        handleDownloadPDF();
      } catch (err) {
        console.error('Error generating PDF before clearing logs:', err);
      }
      clearAuditLogs();
    } else if (deleteAction === 'selected') {
      deleteAuditLogs(selectedIds);
      setSelectedIds([]);
    }
    setIsDeleteModalOpen(false);
    setDeleteAction(null);
  };

  return (
    <>
    <div className="space-y-6">
      <div className="bg-white dark:bg-gray-900 rounded-3xl p-5 shadow-sm border border-gray-100 dark:border-gray-800 space-y-4">
        <div className="relative">
          <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
            <Search className="h-5 w-5 text-gray-400" />
          </div>
          <input
            type="text"
            placeholder="Search logs by action, description, or"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-11 pr-4 py-3 bg-white dark:bg-gray-950 border border-gray-200 dark:border-gray-800 rounded-2xl focus:outline-none focus:ring-2 focus:ring-blue-500 text-gray-900 dark:text-white"
          />
        </div>
        
        <div className="grid grid-cols-2 gap-3">
          <div className="flex items-center bg-white dark:bg-gray-800/50 rounded-2xl border border-gray-200 dark:border-gray-700 px-4">
            <UserIcon size={18} className="text-gray-400 mr-2 shrink-0" />
            <select
              value={filterUser}
              onChange={(e) => setFilterUser(e.target.value)}
              className="w-full py-3 bg-transparent text-[15px] font-medium text-gray-700 dark:text-gray-300 focus:outline-none focus:ring-0 cursor-pointer appearance-none"
            >
              <option value="all">All Users</option>
              {users.map((u: any) => (
                <option key={u.id} value={u.id}>{u.name}</option>
              ))}
            </select>
          </div>

          <div className="flex items-center bg-white dark:bg-gray-800/50 rounded-2xl border border-gray-200 dark:border-gray-700 px-4">
            <Filter size={18} className="text-gray-400 mr-2 shrink-0" />
            <select
              value={filterType}
              onChange={(e) => setFilterType(e.target.value)}
              className="w-full py-3 bg-transparent text-[15px] font-medium text-gray-700 dark:text-gray-300 focus:outline-none focus:ring-0 cursor-pointer appearance-none"
            >
              <option value="all">All Actions</option>
              {actionTypes.map((t: any) => (
                <option key={t} value={t}>{getActionLabel(t)}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex items-center bg-white dark:bg-gray-800/50 rounded-2xl border border-gray-200 dark:border-gray-700 px-4">
            <ArrowUpDown size={18} className="text-gray-400 mr-2 shrink-0" />
            <select
              value={sortOrder}
              onChange={(e) => setSortOrder(e.target.value as 'asc' | 'desc')}
              className="w-full py-3 bg-transparent text-[15px] font-medium text-gray-700 dark:text-gray-300 focus:outline-none focus:ring-0 cursor-pointer appearance-none"
            >
              <option value="desc">Newest First</option>
              <option value="asc">Oldest First</option>
            </select>
        </div>
      </div>

      <div className="bg-white dark:bg-gray-900 rounded-3xl shadow-sm border border-gray-100 dark:border-gray-800 overflow-hidden divide-y divide-gray-50 dark:divide-gray-800/50">
        <div className="p-5 border-b border-gray-100 dark:border-gray-800 flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-[600] text-gray-900 dark:text-white flex items-center text-lg">
            <FileText size={20} fill="currentColor" className="mr-3 text-blue-500 bg-blue-50 dark:bg-blue-900/20 p-0.5 rounded-sm" />
            Audit Trail
          </h2>
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => setShowAutoDownloadSettings(!showAutoDownloadSettings)}
              className={cn("flex items-center space-x-1 px-4 py-2 rounded-xl text-sm font-bold transition-colors", showAutoDownloadSettings ? "bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-400" : "bg-gray-50 dark:bg-gray-800/50 text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800")}
            >
              <Settings size={16} />
              <span className="hidden sm:inline">Auto PDF</span>
            </button>
            <button
              onClick={handleDownloadPDF}
              disabled={filteredLogs.length === 0}
              className="flex items-center space-x-1 px-4 py-2 bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 rounded-xl text-sm font-bold hover:bg-blue-100 dark:hover:bg-blue-900/50 disabled:opacity-50 transition-colors"
            >
              <Download size={16} />
              <span>Export</span>
            </button>
            <button
              onClick={selectedIds.length > 0 ? handleDeleteSelected : handleDeleteAll}
              disabled={activeAuditLogs.length === 0 && selectedIds.length === 0}
              className="flex items-center justify-center p-2 bg-red-50 dark:bg-red-900/30 text-red-600 dark:text-red-400 rounded-xl hover:bg-red-100 dark:hover:bg-red-900/50 disabled:opacity-50 transition-colors"
            >
              <Trash2 size={18} />
            </button>
            <div className="px-4 py-2 bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300 rounded-xl text-sm font-[500]">
              {selectedIds.length > 0 ? `${selectedIds.length} Selected` : `${totalLogsCount} Records`}
            </div>
          </div>
        </div>

        {showAutoDownloadSettings && (
          <div className="p-5 border-b border-gray-100 dark:border-gray-800 bg-amber-50/50 dark:bg-amber-900/10">
            <h3 className="text-sm font-bold text-gray-900 dark:text-white mb-3">Auto PDF Download Settings</h3>
            <div className="flex flex-wrap gap-4 items-end">
              <div className="flex-1 min-w-[200px]">
                <label className="block text-xs font-medium text-gray-700 dark:text-gray-400 mb-1.5">Frequency</label>
                <select
                  value={autoDownloadSetting.frequency}
                  onChange={(e) => updateSettings({ autoDownloadAuditSettings: { ...autoDownloadSetting, frequency: e.target.value as any, lastDownloadedDate: undefined } })}
                  className="w-full px-3 py-2.5 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl text-sm focus:ring-2 focus:ring-blue-500"
                >
                  <option value="never">Never (Manual)</option>
                  <option value="daily">Daily</option>
                  <option value="3days">Every 3 Days</option>
                  <option value="weekly">Weekly</option>
                </select>
              </div>
              <div className="flex-1 min-w-[200px]">
                <label className="block text-xs font-medium text-gray-700 dark:text-gray-400 mb-1.5">Time of Day</label>
                <div className="flex space-x-2">
                  <select
                    value={parseInt(autoDownloadSetting.time.split(':')[0] || '18', 10) % 12 || 12}
                    onChange={(e) => {
                      const newDisplayHour = parseInt(e.target.value, 10);
                      const currentHour24 = parseInt(autoDownloadSetting.time.split(':')[0] || '18', 10);
                      const ampm = currentHour24 >= 12 ? 'PM' : 'AM';
                      let newHour = newDisplayHour;
                      if (ampm === 'PM' && newHour !== 12) newHour += 12;
                      if (ampm === 'AM' && newHour === 12) newHour = 0;
                      updateSettings({ autoDownloadAuditSettings: { ...autoDownloadSetting, time: `${newHour.toString().padStart(2, '0')}:${autoDownloadSetting.time.split(':')[1] || '00'}`, lastDownloadedDate: undefined } });
                    }}
                    className="px-3 py-2.5 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl text-sm focus:ring-2 focus:ring-blue-500 disabled:opacity-50 appearance-none bg-none"
                    disabled={autoDownloadSetting.frequency === 'never'}
                  >
                    {Array.from({length: 12}, (_, i) => i + 1).map(h => <option key={h} value={h}>{h.toString().padStart(2, '0')}</option>)}
                  </select>
                  <span className="self-center font-bold text-gray-400">:</span>
                  <select
                    value={autoDownloadSetting.time.split(':')[1] || '00'}
                    onChange={(e) => {
                      updateSettings({ autoDownloadAuditSettings: { ...autoDownloadSetting, time: `${autoDownloadSetting.time.split(':')[0] || '18'}:${e.target.value}`, lastDownloadedDate: undefined } });
                    }}
                    className="px-3 py-2.5 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl text-sm focus:ring-2 focus:ring-blue-500 disabled:opacity-50 appearance-none bg-none"
                    disabled={autoDownloadSetting.frequency === 'never'}
                  >
                    {Array.from({length: 60}, (_, i) => i.toString().padStart(2, '0')).map(m => <option key={m} value={m}>{m}</option>)}
                  </select>
                  <select
                    value={parseInt(autoDownloadSetting.time.split(':')[0] || '18', 10) >= 12 ? 'PM' : 'AM'}
                    onChange={(e) => {
                      const newAmpm = e.target.value;
                      const displayHour = parseInt(autoDownloadSetting.time.split(':')[0] || '18', 10) % 12 || 12;
                      let newHour = displayHour;
                      if (newAmpm === 'PM' && newHour !== 12) newHour += 12;
                      if (newAmpm === 'AM' && newHour === 12) newHour = 0;
                      updateSettings({ autoDownloadAuditSettings: { ...autoDownloadSetting, time: `${newHour.toString().padStart(2, '0')}:${autoDownloadSetting.time.split(':')[1] || '00'}`, lastDownloadedDate: undefined } });
                    }}
                    className="pl-3 pr-2 py-2.5 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl text-sm focus:ring-2 focus:ring-blue-500 disabled:opacity-50 appearance-none bg-none"
                    disabled={autoDownloadSetting.frequency === 'never'}
                  >
                    <option value="AM">AM</option>
                    <option value="PM">PM</option>
                  </select>
                </div>
              </div>
              <button 
                onClick={() => setShowAutoDownloadSettings(false)}
                className="px-6 py-2.5 bg-gray-900 dark:bg-white text-white dark:text-gray-900 text-sm font-bold rounded-xl hover:bg-gray-800 dark:hover:bg-gray-100 transition-colors"
               >
                 Close
               </button>
            </div>
            {autoDownloadSetting.frequency !== 'never' && (
              <p className="mt-3 text-[13px] text-amber-600 dark:text-amber-500 font-medium">
                Note: The app must be open at the required time for the download to trigger.
              </p>
            )}
          </div>
        )}

        {displayLogs.length === 0 ? (
          <div className="text-center py-12 px-4">
            <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-gray-100 dark:bg-gray-800 mb-3">
              <Clock className="w-6 h-6 text-gray-400" />
            </div>
            <p className="text-gray-500 dark:text-gray-400 text-sm">No activity logs found.</p>
          </div>
        ) : (
          <div className="divide-y divide-gray-100 dark:divide-gray-800/50">
            {displayLogs.map((log: any) => {
              const u = users.find((user: any) => user.id === log.userId);
              return (
                <div key={log.id} className="p-5 hover:bg-gray-50/50 dark:hover:bg-gray-800/30 transition-colors relative group flex items-start gap-4">
                  <input
                    type="checkbox"
                    checked={selectedIds.includes(log.id)}
                    onChange={() => handleSelect(log.id)}
                    className="mt-1 flex-shrink-0 w-[18px] h-[18px] rounded border-gray-300 text-blue-600 focus:ring-blue-500 disabled:opacity-50 cursor-pointer"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-3 mb-2.5">
                      <span className={cn("px-2.5 py-1 rounded-[8px] text-[11px] font-[700] tracking-wide uppercase", getActionColor(log.actionType))}>
                        {getActionLabel(log.actionType)}
                      </span>
                      <span className="flex items-center text-[13px] text-gray-600 dark:text-gray-400 font-[500]">
                        <UserIcon size={14} className="mr-1.5" />
                        {u?.name || 'Unknown'}
                      </span>
                      <time className="text-[13px] text-gray-500 dark:text-gray-400 flex items-center shrink-0">
                        <Clock size={14} className="mr-1.5" />
                        {format(parseISO(log.timestamp), 'MMM d, h:mm a')}
                      </time>
                    </div>
                    <p className="text-[15px] font-[500] text-gray-900 dark:text-gray-100 leading-relaxed mb-3">
                      {log.description}
                    </p>
                    {log.entityId && (
                      <div className="flex items-start text-[13px] text-gray-500 dark:text-gray-400">
                        <Tag size={13} className="mr-2 mt-0.5 shrink-0 opacity-70" />
                        <div className="flex flex-col gap-0.5">
                          <span className="font-medium text-gray-400 uppercase text-[11px] tracking-wider">Entity ID:</span>
                          <span className="font-mono text-[12px]">{log.entityId}</span>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
        {visibleCount < filteredLogs.length && (
          <div className="pt-2 flex justify-center pb-8 mt-4">
            <button
              onClick={() => setVisibleCount(l => l + 20)}
              className="px-6 py-2.5 bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-300 text-sm font-bold rounded-xl transition-colors"
            >
              Load More
            </button>
          </div>
        )}
      </div>
    </div>
      
      {isDeleteModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white dark:bg-gray-900 rounded-3xl p-6 shadow-xl max-w-sm w-full border border-gray-100 dark:border-gray-800 animate-in zoom-in-95 duration-200">
            <div className="flex items-center space-x-3 text-red-600 dark:text-red-400 mb-4">
              <div className="p-3 bg-red-100 dark:bg-red-900/30 rounded-2xl">
                <AlertTriangle size={24} />
              </div>
              <h3 className="text-xl font-bold">Confirm Deletion</h3>
            </div>
            
            <p className="text-gray-600 dark:text-gray-300 text-[15px] mb-6 leading-relaxed">
              {deleteAction === 'all' 
                ? 'Are you sure you want to delete ALL audit logs? A PDF copy will be downloaded before deletion to preserve the records.' 
                : `Are you sure you want to delete the ${selectedIds.length} selected logs? This action cannot be undone.`}
            </p>
            
            <div className="flex space-x-3">
              <button
                onClick={() => {
                  setIsDeleteModalOpen(false);
                  setDeleteAction(null);
                }}
                className="flex-1 py-3 px-4 bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 font-bold rounded-xl hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={confirmDelete}
                className="flex-1 py-3 px-4 bg-red-600 text-white font-bold rounded-xl hover:bg-red-700 transition-colors"
               >
                 Confirm Delete
               </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
