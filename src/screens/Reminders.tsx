import React, { useState } from 'react';
import { useAppStore } from '../store/useStore';
import { Bell, Plus, CheckCircle2, Trash2, Edit2, Clock, Check } from 'lucide-react';
import { cn } from '../lib/utils';
import { format, parseISO } from 'date-fns';

export function Reminders() {
  const { reminders, addReminder, updateReminder, deleteReminder, toggleReminder } = useAppStore();
  const [showAdd, setShowAdd] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [dueDate, setDueDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [dueTime, setDueTime] = useState('09:00');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title) return;

    if (editingId) {
      updateReminder(editingId, {
        title,
        description,
        dueDate,
        dueTime
      });
    } else {
      addReminder({
        title,
        description,
        dueDate,
        dueTime,
        status: 'pending'
      });
    }

    resetForm();
  };

  const resetForm = () => {
    setTitle('');
    setDescription('');
    setDueDate(format(new Date(), 'yyyy-MM-dd'));
    setDueTime('09:00');
    setEditingId(null);
    setShowAdd(false);
  };

  const startEdit = (r: any) => {
    setTitle(r.title);
    setDescription(r.description || '');
    setDueDate(r.dueDate);
    setDueTime(r.dueTime || '09:00');
    setEditingId(r.id);
    setShowAdd(true);
  };

  const sortedReminders = [...(reminders || [])].sort((a: any, b: any) => {
    if (a.status !== b.status) return a.status === 'pending' ? -1 : 1;
    return new Date(`${a.dueDate} ${a.dueTime}`).getTime() - new Date(`${b.dueDate} ${b.dueTime}`).getTime();
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Reminders</h2>
          <p className="text-sm text-gray-500 dark:text-gray-400">Manage tasks and payments</p>
        </div>
        <button
          onClick={() => { resetForm(); setShowAdd(true); }}
          className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-xl hover:bg-blue-700 transition-colors font-medium text-sm shadow-sm"
        >
          <Plus size={18} className="mr-2" />
          <span className="hidden sm:inline">Add Reminder</span>
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {sortedReminders.map((reminder: any) => {
          const isCompleted = reminder.status === 'completed';
          const isOverdue = !isCompleted && new Date(`${reminder.dueDate} ${reminder.dueTime || '00:00'}`).getTime() < Date.now();

          return (
            <div 
              key={reminder.id} 
              className={cn(
                "p-5 rounded-2xl border transition-all space-y-4",
                isCompleted ? "bg-gray-50/50 dark:bg-gray-900/50 border-gray-100 dark:border-gray-800 opacity-75" : 
                isOverdue ? "bg-red-50 dark:bg-red-900/10 border-red-100 dark:border-red-900/30" : 
                "bg-white dark:bg-gray-900 border-gray-200 dark:border-gray-800 shadow-sm hover:shadow-md"
              )}
            >
              <div className="flex justify-between items-start gap-4">
                <div className="flex-1 space-y-1">
                  <h3 className={cn(
                    "font-bold text-base",
                    isCompleted ? "text-gray-500 line-through" : isOverdue ? "text-red-700 dark:text-red-400" : "text-gray-900 dark:text-white"
                  )}>{reminder.title}</h3>
                  {reminder.description && (
                    <p className="text-sm text-gray-500 dark:text-gray-400 line-clamp-2">{reminder.description}</p>
                  )}
                </div>
                <button
                  onClick={() => toggleReminder(reminder.id)}
                  className={cn(
                    "flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center transition-colors border-2",
                    isCompleted 
                      ? "bg-green-500 border-green-500 text-white hover:bg-green-600" 
                      : "bg-transparent border-gray-300 dark:border-gray-600 text-transparent hover:border-green-500 hover:text-green-500"
                  )}
                >
                  <Check size={16} className={isCompleted ? "text-white" : "opacity-0 hover:opacity-100"} />
                </button>
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-gray-100 dark:border-gray-800">
                <div className="flex items-center text-xs font-semibold space-x-3">
                  <div className={cn(
                    "flex items-center",
                    isOverdue ? "text-red-600 dark:text-red-400" : "text-gray-500 dark:text-gray-400"
                  )}>
                    <Clock size={14} className="mr-1" />
                    <span>{format(parseISO(reminder.dueDate), 'MMM dd')} {reminder.dueTime ? `at ${reminder.dueTime}` : ''}</span>
                  </div>
                </div>
                <div className="flex items-center space-x-1">
                  <button
                    onClick={() => startEdit(reminder)}
                    className="p-1.5 text-gray-400 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded-md transition-colors"
                  >
                    <Edit2 size={16} />
                  </button>
                  <button
                    onClick={() => deleteReminder(reminder.id)}
                    className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-md transition-colors"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
            </div>
          );
        })}
        {(!reminders || reminders.length === 0) && (
          <div className="col-span-full py-16 text-center text-gray-500 dark:text-gray-400">
            <Bell size={48} className="mx-auto mb-4 opacity-20" />
            <p className="text-lg font-medium">No reminders yet</p>
            <p className="text-sm mt-1">Keep track of tasks and payments here.</p>
          </div>
        )}
      </div>

      {showAdd && (
        <div className="fixed inset-0 bg-black/50 z-50 flex flex-col justify-end sm:justify-center p-0 sm:p-4 backdrop-blur-sm">
          <div className="bg-white dark:bg-gray-900 rounded-t-[2rem] sm:rounded-3xl p-6 w-full max-w-sm mx-auto shadow-xl border border-gray-100 dark:border-gray-800 animate-in slide-in-from-bottom-8 sm:zoom-in-95">
            <h3 className="text-xl font-bold mb-6 text-gray-900 dark:text-white">
              {editingId ? 'Edit Reminder' : 'New Reminder'}
            </h3>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-500 uppercase tracking-widest mb-1.5">Reminder Title</label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full px-4 py-3 bg-gray-50 dark:bg-gray-950 border border-gray-200 dark:border-gray-800 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none text-gray-900 dark:text-white font-medium"
                  placeholder="e.g. Call supplier"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-500 uppercase tracking-widest mb-1.5">Description (Optional)</label>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full px-4 py-3 bg-gray-50 dark:bg-gray-950 border border-gray-200 dark:border-gray-800 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none text-gray-900 dark:text-white font-medium resize-none h-20"
                  placeholder="Additional details..."
                />
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-500 uppercase tracking-widest mb-1.5">Due Date</label>
                  <input
                    type="date"
                    required
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    className="w-full px-4 py-3 bg-gray-50 dark:bg-gray-950 border border-gray-200 dark:border-gray-800 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none text-gray-900 dark:text-white font-medium"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-500 uppercase tracking-widest mb-1.5">Due Time</label>
                  <input
                    type="time"
                    required
                    value={dueTime}
                    onChange={(e) => setDueTime(e.target.value)}
                    className="w-full px-4 py-3 bg-gray-50 dark:bg-gray-950 border border-gray-200 dark:border-gray-800 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none text-gray-900 dark:text-white font-medium"
                  />
                </div>
              </div>

              <div className="pt-4 flex gap-3">
                <button
                  type="button"
                  onClick={resetForm}
                  className="flex-1 px-4 py-3 text-gray-600 dark:text-gray-300 font-medium hover:bg-gray-100 dark:hover:bg-gray-800 rounded-xl transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 px-4 py-3 bg-blue-600 text-white font-medium rounded-xl hover:bg-blue-700 transition-colors shadow-sm flex items-center justify-center"
                >
                  <CheckCircle2 size={18} className="mr-2" />
                  {editingId ? 'Update' : 'Save'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
