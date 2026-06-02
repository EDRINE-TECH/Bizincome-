import React, { useState } from 'react';
import { useAppStore } from '../store/useStore';
import { format } from 'date-fns';
import { Search, LogIn, LogOut, Trash2 } from 'lucide-react';

export function Discrepancies() {
  const { discrepancies, currentBusiness, deleteDiscrepancy, clearDiscrepancies } = useAppStore();
  const [searchTerm, setSearchTerm] = useState('');

  const activeRecords = (discrepancies || []).filter(d => d.businessId === currentBusiness?.id && 
    (d.userName.toLowerCase().includes(searchTerm.toLowerCase()) || 
     d.action.toLowerCase().includes(searchTerm.toLowerCase()) ||
     d.reason.toLowerCase().includes(searchTerm.toLowerCase()))
  ).sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

  return (
    <div className="min-h-screen bg-gray-50/50 dark:bg-gray-900 flex flex-col">
      <main className="flex-1 max-w-5xl w-full mx-auto px-4 py-8">
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-gray-900 dark:text-white">Discrepancies</h1>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">Review missing or excess cash amounts during login and logout</p>
          </div>
          {activeRecords.length > 0 && (
             <button
                onClick={() => {
                  if (confirm('Are you sure you want to clear all discrepancy records?')) {
                    clearDiscrepancies();
                  }
                }}
                className="px-4 py-2 bg-red-50 text-red-600 dark:bg-red-900/30 dark:text-red-400 font-medium rounded-xl hover:bg-red-100 dark:hover:bg-red-900/50 transition-colors flex items-center gap-2"
              >
                <Trash2 size={16} />
                Clear All
             </button>
          )}
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700 overflow-hidden">
          <div className="p-4 border-b border-gray-100 dark:border-gray-700">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
              <input
                type="text"
                placeholder="Search reason, user, or action..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 bg-gray-50 dark:bg-gray-900 border-none rounded-xl text-sm focus:ring-2 focus:ring-blue-500 outline-none dark:text-white"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-gray-50/50 dark:bg-gray-900/50 text-gray-500 dark:text-gray-400 text-xs uppercase tracking-wider">
                <tr>
                  <th className="px-6 py-4 font-medium">Date & Time</th>
                  <th className="px-6 py-4 font-medium">Action</th>
                  <th className="px-6 py-4 font-medium">User</th>
                  <th className="px-6 py-4 font-medium text-right">Expected</th>
                  <th className="px-6 py-4 font-medium text-right">Typed In</th>
                  <th className="px-6 py-4 font-medium text-right text-red-500">Difference</th>
                  <th className="px-6 py-4 font-medium">Reason</th>
                  <th className="px-6 py-4"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                {activeRecords.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="px-6 py-12 text-center text-gray-500 dark:text-gray-400">
                      No discrepancies found.
                    </td>
                  </tr>
                ) : (
                  activeRecords.map((record) => (
                    <tr key={record.id} className="hover:bg-gray-50/50 dark:hover:bg-gray-800/50 transition-colors">
                      <td className="px-6 py-4 text-gray-900 dark:text-gray-300 font-medium whitespace-nowrap">
                        {format(new Date(record.timestamp), 'MMM d, yyyy HH:mm')}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300">
                          {record.action.includes('Login') ? <LogIn size={14} className="text-blue-500" /> : <LogOut size={14} className="text-orange-500" />}
                          {record.action}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-gray-900 dark:text-gray-300 font-medium">
                        {record.userName}
                      </td>
                      <td className="px-6 py-4 text-right font-mono text-gray-600 dark:text-gray-400">
                        {record.expectedAmount.toLocaleString()}
                      </td>
                      <td className="px-6 py-4 text-right font-mono text-gray-900 dark:text-gray-100">
                        {record.typedAmount.toLocaleString()}
                      </td>
                      <td className="px-6 py-4 text-right font-mono font-bold text-red-600 dark:text-red-400">
                        {record.difference.toLocaleString()}
                      </td>
                      <td className="px-6 py-4 text-gray-600 dark:text-gray-400 max-w-[200px] truncate" title={record.reason}>
                        {record.reason}
                      </td>
                      <td className="px-6 py-4 text-right">
                         <button onClick={() => deleteDiscrepancy(record.id)} className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/30 rounded-lg transition-colors">
                           <Trash2 size={16} />
                         </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </main>
    </div>
  );
}
