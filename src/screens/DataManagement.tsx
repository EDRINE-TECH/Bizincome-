import React, { useState, useRef, useEffect } from 'react';
import { useAppStore } from '../store/useStore';
import { useNavigate } from 'react-router-dom';
import { 
  Building2, 
  LogOut, 
  FileSpreadsheet, 
  Download, 
  Upload, 
  Clock, 
  Trash2,
  ChevronRight,
  ArrowLeft,
  Cloud,
  RefreshCw
} from 'lucide-react';
import * as XLSX from 'xlsx';
import { format } from 'date-fns';
import { isSupabaseConfigured } from '../lib/supabase';
import { cn, parseToLocalDate } from '../lib/utils';

export function DataManagement() {
  const navigate = useNavigate();
  const { currentBusiness, transactions, products, resetData, logout, settings, updateSettings, importData, logAction, addTransactions, addProducts, syncToCloud, pullFromCloud } = useAppStore();
  
  const [isResetModalOpen, setIsResetModalOpen] = useState(false);
  const [isSyncingToCloud, setIsSyncingToCloud] = useState(false);
  const [isPullingFromCloud, setIsPullingFromCloud] = useState(false);
  const [cloudMessage, setCloudMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null);
  const [importMessage, setImportMessage] = useState<string | null>(null);
  const restoreFileRef = useRef<HTMLInputElement>(null);
  const importFileRef = useRef<HTMLInputElement>(null);

  const autoBackupSetting = settings?.autoBackupSettings || { frequency: 'None', time: '18:00' };

  // Update Settings helper
  const handleUpdateBackupSetting = (updates: Partial<typeof autoBackupSetting>) => {
    updateSettings({
      autoBackupSettings: { ...autoBackupSetting, ...updates }
    });
  };

  const handleExportFormatedData = () => {
    return transactions
      .filter(t => t.businessId === currentBusiness?.id)
      .map(t => {
        let itemName = t.description || t.category || '';
        if (t.items && t.items.length > 0) {
          itemName = t.items.map(i => i.name).join(', ');
        } else if (t.productId) {
          const p = products.find(prod => prod.id === t.productId);
          if (p) itemName = p.name;
        }
        
        return {
          Date: format(parseToLocalDate(t.date), 'yyyy-MM-dd HH:mm:ss'),
          Type: t.type || '',
          Item: itemName,
          Sales: t.sales || 0,
          Expenses: t.expenses || 0,
          Amount: t.amount || 0,
          Profit: t.profit || 0,
          'Payment Type': t.paymentType || '',
          Note: t.note || ''
        };
      });
  };

  const handleExportExcel = () => {
    logAction('EXPORT_EXCEL', 'data', 'excel', `Exported data to Excel`);
    const formattedData = handleExportFormatedData();
    const wsTransactions = XLSX.utils.json_to_sheet(formattedData);
    const wsProducts = XLSX.utils.json_to_sheet(products.filter(p => p.businessId === currentBusiness?.id));
    
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, wsTransactions, "Transactions");
    XLSX.utils.book_append_sheet(wb, wsProducts, "Products");
    XLSX.writeFile(wb, `BizIncome_Data_${format(new Date(), 'yyyy-MM-dd')}.xlsx`);
  };

  const handleBackupToDevice = async () => {
    logAction('BACKUP_DATA', 'data', 'backup', `Exported full backup to JSON file`);
    try {
      const stateStr = localStorage.getItem('bizincome-storage');
      if (!stateStr) return;
      const parsed = JSON.parse(stateStr);
      const jsonStr = JSON.stringify(parsed, null, 2);
      const fileName = `BizIncome_Backup_${format(new Date(), 'yyyy-MM-dd_HH-mm')}.json`;
      
      const downloadWithBlob = () => {
        const blob = new Blob([jsonStr], { type: 'application/json' });
        const link = document.createElement("a");
        const url = URL.createObjectURL(blob);
        link.setAttribute("href", url);
        link.setAttribute("download", fileName);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
      };

      let isInIframe = false;
      try {
        isInIframe = window.self !== window.top;
      } catch (e) {
        isInIframe = true;
      }

      if ('showSaveFilePicker' in window && !isInIframe) {
        try {
          const handle = await (window as any).showSaveFilePicker({
            suggestedName: fileName,
            types: [{
              description: 'JSON Backup File',
              accept: { 'application/json': ['.json'] },
            }],
          });
          const writable = await handle.createWritable();
          await writable.write(jsonStr);
          await writable.close();
        } catch (err: any) {
          if (err.name === 'AbortError') return;
          console.error('File picker failed, falling back to standard download:', err);
          downloadWithBlob();
        }
      } else {
        if (isInIframe) {
          alert('Note: To select a specific folder, please open this app in a new full browser tab. Downloading to your default folder instead.');
        }
        downloadWithBlob();
      }
      
      handleUpdateBackupSetting({ lastBackupDate: new Date().toISOString() });
      
      alert('Backup saved successfully! Please ensure your Auto-Backup Frequency is set if you want automatic backups.');
      document.getElementById('auto-backup-select')?.focus();
    } catch (e) {
      console.error('Backup failed:', e);
      alert('Failed to generate backup.');
    }
  };

  const handleRestoreBackup = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const content = event.target?.result as string;
        const parsed = JSON.parse(content);
        if (parsed?.state) {
           importData(parsed.state);
        } else {
           importData(parsed);
        }
        alert('Backup restored successfully!');
      } catch (err) {
        console.error('Restore failed:', err);
        alert('Invalid backup file format.');
      }
    };
    reader.readAsText(file);
    e.target.value = ''; // clear input
  };

  const handleImportExcelCSV = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const bstr = event.target?.result;
        const wb = XLSX.read(bstr, { type: 'binary' });
        
        let importedTxCount = 0;
        let importedProdCount = 0;

        // Try to get Transactions sheet, or fallback to first sheet
        let wsTransactions = wb.Sheets['Transactions'];
        if (!wsTransactions && wb.SheetNames.length > 0) {
          wsTransactions = wb.Sheets[wb.SheetNames[0]];
        }
        
        if (wsTransactions) {
          const data = XLSX.utils.sheet_to_json(wsTransactions) as any[];
          const txBatch: any[] = [];
          data.forEach(row => {
            if (!row.Date && !row.date) return; // Skip invalid rows
            
            let dateStr = row.Date || row.date;
            let dateVal = new Date(dateStr);
            if (isNaN(dateVal.getTime())) {
               dateVal = new Date();
            }

            txBatch.push({
              date: dateVal.toISOString(),
              type: (row.Type as any) || 'expense', 
              description: row.Item || row.Description || 'Imported Transaction',
              category: row.Item || row.Category || 'General',
              sales: Number(row.Sales) || 0,
              expenses: Number(row.Expenses) || 0,
              amount: Number(row.Amount) || Number(row.Expenses) || Number(row.Sales) || 0,
              paymentType: (row.PaymentType || row['Payment Type'] || 'cash').toLowerCase() === 'credit' ? 'credit' : 'cash',
              note: row.Note || 'Imported'
            });
            importedTxCount++;
          });
          
          if (txBatch.length > 0) {
            addTransactions(txBatch);
          }
        }

        const wsProducts = wb.Sheets['Products'];
        if (wsProducts) {
          const productsData = XLSX.utils.sheet_to_json(wsProducts) as any[];
          const prodBatch: any[] = [];
          productsData.forEach(row => {
            if (!row.name && !row.Name) return;
            prodBatch.push({
              name: row.name || row.Name,
              category: row.category || row.Category || 'General',
              price: Number(row.price || row.Price || row.sellingPrice) || 0,
              costPrice: Number(row.costPrice || row['Cost Price'] || row.buyingPrice) || 0,
              sellingPrice: Number(row.sellingPrice || row['Selling Price'] || row.price) || 0,
              buyingPrice: Number(row.buyingPrice || row['Buying Price'] || row.costPrice) || 0,
              quantity: Number(row.quantity || row.Quantity || row.stock) || 0,
              stock: Number(row.stock || row.Stock || row.quantity) || 0,
              minStock: Number(row.minStock || row['Min Stock'] || row.lowStockThreshold) || 0,
              expenseAmount: Number(row.expenseAmount || row['Expense Amount']) || 0,
            });
            importedProdCount++;
          });
          
          if (prodBatch.length > 0) {
             addProducts(prodBatch);
          }
        }

        setImportMessage(`Successfully imported ${importedTxCount} transactions and ${importedProdCount} products.`);
        setTimeout(() => setImportMessage(null), 4000);
      } catch (err) {
        console.error(err);
        alert('Failed to parse file.');
      }
    };
    reader.readAsBinaryString(file);
    e.target.value = '';
  };

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const handleResetData = () => {
    resetData();
    setIsResetModalOpen(false);
    navigate('/');
  };

  return (
    <div className="max-w-md mx-auto pb-20 animate-in fade-in zoom-in-95 duration-200">
      <div className="flex items-center space-x-3 mb-6 sticky top-0 bg-[#f8f9fa] dark:bg-black py-4 z-10 px-1">
        <button 
          onClick={() => navigate('/settings')}
          className="p-2 w-10 h-10 bg-white dark:bg-gray-900 shadow-sm border border-gray-100 dark:border-gray-800 rounded-full flex items-center justify-center text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
        >
          <ArrowLeft size={20} />
        </button>
        <div>
          <h1 className="text-xl font-black text-gray-900 dark:text-white flex items-center gap-2">
            Settings
          </h1>
          <p className="text-sm font-[600] text-gray-500 flex items-center gap-1">
            <Building2 size={14} /> Data Management
          </p>
        </div>
      </div>

      {importMessage && (
        <div className="bg-emerald-50 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400 p-4 rounded-2xl mb-6 shadow-sm border border-emerald-100 dark:border-emerald-800 text-center font-medium animate-in fade-in slide-in-from-top-2">
          {importMessage}
        </div>
      )}

      <div className="bg-white dark:bg-gray-900 rounded-[1.25rem] shadow-[0_2px_10px_-4px_rgba(0,0,0,0.05)] border border-gray-100 dark:border-gray-800 overflow-hidden mb-6">
        
        {/* Supabase Cloud Sync Section */}
        {isSupabaseConfigured() && (
          <div className="p-5 border-b border-gray-100 dark:border-gray-800 bg-blue-50/10 dark:bg-blue-900/5 animate-in fade-in duration-300">
            <div className="flex items-center gap-4 mb-4">
              <div className="w-12 h-12 rounded-2xl bg-blue-50 dark:bg-blue-900/30 flex items-center justify-center text-blue-600 dark:text-blue-400 shrink-0">
                <Cloud size={24} strokeWidth={2} />
              </div>
              <div className="flex-1">
                <div className="font-bold text-gray-900 dark:text-white text-[16px] flex items-center gap-2">
                  Cloud sync
                  <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-green-100 text-green-800 dark:bg-green-950/50 dark:text-green-400">
                    Connected
                  </span>
                </div>
                <div className="text-[13px] text-gray-500 mt-0.5">
                  Keep your live sales, expenses, and products backed up in real time.
                </div>
              </div>
            </div>

            {cloudMessage && (
              <div className={cn(
                "p-3 rounded-xl mb-4 text-xs font-semibold text-center border animate-in fade-in zoom-in-95",
                cloudMessage.type === 'success' 
                  ? "bg-emerald-50 dark:bg-emerald-950/30 text-emerald-600 dark:text-emerald-400 border-emerald-100 dark:border-emerald-900/30"
                  : "bg-red-50 dark:bg-red-950/30 text-red-600 dark:text-red-400 border-red-100 dark:border-red-900/30"
              )}>
                {cloudMessage.text}
              </div>
            )}

            <div>
              <button 
                onClick={async () => {
                  setIsSyncingToCloud(true);
                  setCloudMessage(null);
                  try {
                    const success = await syncToCloud();
                    if (success) {
                      setCloudMessage({ type: 'success', text: 'Local data uploaded to cloud successfully!' });
                    } else {
                      setCloudMessage({ type: 'error', text: 'Upload failed. Please check dev console logs.' });
                    }
                  } catch (e: any) {
                    setCloudMessage({ type: 'error', text: e.message || 'Error occurred during sync.' });
                  } finally {
                    setIsSyncingToCloud(false);
                  }
                }}
                disabled={isSyncingToCloud || isPullingFromCloud}
                className="w-full bg-[#1F66FF] hover:bg-blue-700 text-white font-bold py-3 px-4 rounded-xl text-sm flex items-center justify-center gap-2 transition-colors disabled:opacity-50 cursor-pointer"
              >
                <RefreshCw size={16} className={cn(isSyncingToCloud && "animate-spin")} />
                {isSyncingToCloud ? 'Uploading...' : 'Upload to Cloud'}
              </button>
            </div>
          </div>
        )}
        
        {/* Export to Excel */}
        <div onClick={handleExportExcel} className="p-5 flex items-center justify-between border-b border-gray-100 dark:border-gray-800 cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-teal-50 dark:bg-teal-900/30 flex items-center justify-center text-teal-600 dark:text-teal-400 shrink-0">
              <FileSpreadsheet size={24} strokeWidth={2} />
            </div>
            <div>
              <div className="font-bold text-gray-900 dark:text-white text-[16px]">Export to Excel</div>
              <div className="text-[13px] text-gray-500">Download transactions as .xlsx</div>
            </div>
          </div>
          <ChevronRight size={20} className="text-gray-300 dark:text-gray-600" />
        </div>

        {/* Import from Excel */}
        <div onClick={() => importFileRef.current?.click()} className="p-5 flex items-center justify-between border-b border-gray-100 dark:border-gray-800 cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors">
          <input type="file" accept=".xlsx, .csv" className="hidden" ref={importFileRef} onChange={handleImportExcelCSV} />
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-emerald-50 dark:bg-emerald-900/30 flex items-center justify-center text-emerald-600 dark:text-emerald-400 shrink-0">
              <Upload size={24} strokeWidth={2} />
            </div>
            <div>
              <div className="font-bold text-gray-900 dark:text-white text-[16px]">Import from Excel</div>
              <div className="text-[13px] text-gray-500">Upload transactions from .xlsx</div>
            </div>
          </div>
          <ChevronRight size={20} className="text-gray-300 dark:text-gray-600" />
        </div>

        {/* Restore from Device */}
        <div onClick={() => restoreFileRef.current?.click()} className="p-5 flex items-center justify-between border-b border-gray-100 dark:border-gray-800 cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors">
          <input type="file" accept=".json" className="hidden" ref={restoreFileRef} onChange={handleRestoreBackup} />
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-orange-50 dark:bg-orange-900/30 flex items-center justify-center text-orange-600 dark:text-orange-400 shrink-0">
              <Upload size={24} strokeWidth={2} />
            </div>
            <div>
              <div className="font-bold text-gray-900 dark:text-white text-[16px]">Restore from Device</div>
              <div className="text-[13px] text-gray-500">Load from backup file</div>
            </div>
          </div>
          <ChevronRight size={20} className="text-gray-300 dark:text-gray-600" />
        </div>

        {/* Device Backup */}
        <div className="p-5 border-b border-gray-100 dark:border-gray-800">
          <div className="flex items-center gap-4 mb-4">
            <div className="w-12 h-12 rounded-2xl bg-indigo-50 dark:bg-indigo-900/30 flex items-center justify-center text-indigo-600 dark:text-indigo-400 shrink-0">
              <Clock size={24} strokeWidth={2} />
            </div>
            <div>
              <div className="font-bold text-gray-900 dark:text-white text-[16px]">Device Backup</div>
              <div className="text-[13px] text-gray-500">
                {autoBackupSetting.lastBackupDate 
                  ? `Last backup: ${format(new Date(autoBackupSetting.lastBackupDate), 'MMM dd, yyyy HH:mm')}`
                  : 'Never backed up'}
              </div>
            </div>
          </div>
          
          <button onClick={handleBackupToDevice} className="w-full bg-[#5233ff] text-white font-bold py-3.5 rounded-xl text-[15px] mb-4 flex items-center justify-center gap-2 transition-colors hover:bg-[#4020e6]">
            <Download size={18} /> Backup to Device
          </button>
          
          <div className="space-y-4">
            <div>
              <label className="block text-[13px] font-medium text-gray-500 mb-2">Auto-Backup Frequency</label>
              <div className="relative">
                <select 
                  id="auto-backup-select"
                  value={autoBackupSetting.frequency}
                  onChange={(e) => handleUpdateBackupSetting({ frequency: e.target.value as any })}
                  className="w-full bg-gray-50 dark:bg-gray-800/50 border border-gray-200 dark:border-gray-700 rounded-xl px-4 py-3 text-[15px] text-gray-900 dark:text-white outline-none appearance-none cursor-pointer"
                >
                  <option value="None">None</option>
                  <option value="Daily">Daily</option>
                  <option value="Weekly">Weekly</option>
                  <option value="Monthly">Monthly</option>
                </select>
                <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-gray-500">
                  <ChevronRight size={18} className="transform rotate-90" />
                </div>
              </div>
            </div>
            
            {autoBackupSetting.frequency !== 'None' && (
              <div>
                <label className="block text-[13px] font-medium text-gray-500 mb-2">Backup Time</label>
                <div className="flex space-x-2">
                  <input
                    type="time"
                    value={autoBackupSetting.time || '18:00'}
                    onChange={(e) => handleUpdateBackupSetting({ time: e.target.value })}
                    className="flex-1 px-4 py-3 bg-gray-50 dark:bg-gray-800/50 border border-gray-200 dark:border-gray-700 rounded-xl text-[15px] font-bold text-gray-900 dark:text-white outline-none cursor-pointer"
                  />
                </div>
                <p className="mt-2 text-[12px] text-amber-600 dark:text-amber-500 font-medium">
                  Note: The app must be open at the required time for the download to trigger.
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Log Out */}
        <div onClick={handleLogout} className="p-5 flex items-center justify-between border-b border-gray-100 dark:border-gray-800 cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-gray-50 dark:bg-gray-800 flex items-center justify-center text-gray-600 dark:text-gray-400 shrink-0">
              <LogOut size={24} strokeWidth={2} />
            </div>
            <div>
              <div className="font-bold text-gray-900 dark:text-white text-[16px]">Log Out</div>
              <div className="text-[13px] text-gray-500">Sign out of your account</div>
            </div>
          </div>
        </div>

        {/* Reset All Data */}
        <div onClick={() => setIsResetModalOpen(true)} className="p-5 flex items-center justify-between cursor-pointer hover:bg-red-50 dark:hover:bg-red-900/10 transition-colors">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-red-50 dark:bg-red-900/20 flex items-center justify-center text-red-600 dark:text-red-400 shrink-0">
              <Trash2 size={24} strokeWidth={2} />
            </div>
            <div>
              <div className="font-bold text-red-600 dark:text-red-400 text-[16px]">Reset All Data</div>
              <div className="text-[13px] text-red-500/80 dark:text-red-400/80">Permanently delete everything</div>
            </div>
          </div>
        </div>

      </div>

      {isResetModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white dark:bg-gray-900 rounded-3xl p-6 shadow-xl max-w-sm w-full border border-gray-100 dark:border-gray-800">
            <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-2">Reset All Data</h3>
            <p className="text-gray-600 dark:text-gray-300 text-[15px] mb-6">Are you sure you want to permanently delete all data? This action cannot be undone.</p>
            <div className="flex space-x-3">
              <button
                onClick={() => setIsResetModalOpen(false)}
                className="flex-1 py-3 px-4 bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 font-bold rounded-xl hover:bg-gray-200 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleResetData}
                className="flex-1 py-3 px-4 bg-red-600 text-white font-bold rounded-xl hover:bg-red-700 transition-colors"
               >
                 Yes, Delete Everything
               </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
