import React, { useState } from 'react';
import { useAppStore } from '../store/useStore';
import { Plus, Tag, Edit2, Check, X } from 'lucide-react';

export function Categories() {
  const { categories, addCategory, renameCategory } = useAppStore();
  const [newCat, setNewCat] = useState('');
  const [editingCat, setEditingCat] = useState<string | null>(null);
  const [editValue, setEditValue] = useState('');

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCat.trim()) return;
    
    // Check if category already exists
    if (categories.some(c => c.toLowerCase() === newCat.trim().toLowerCase())) {
      alert('Category already exists');
      return;
    }
    
    addCategory(newCat.trim());
    setNewCat('');
  };

  const startEdit = (cat: string) => {
    if (cat === 'General') {
       alert("Cannot rename 'General' category");
       return;
    }
    setEditingCat(cat);
    setEditValue(cat);
  };

  const handleSaveEdit = (oldCat: string) => {
    const trimmed = editValue.trim();
    if (trimmed && trimmed !== oldCat) {
      if (categories.some(c => c.toLowerCase() === trimmed.toLowerCase())) {
        alert('Category name already exists');
        return;
      }
      renameCategory(oldCat, trimmed);
    }
    setEditingCat(null);
    setEditValue('');
  };

  const handleCancelEdit = () => {
    setEditingCat(null);
    setEditValue('');
  };

  return (
    <div className="space-y-6 max-w-2xl">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold text-gray-900">Product Categories</h2>
      </div>

      <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 italic text-sm text-gray-500 mb-4">
        Organize your products into categories for better reporting and inventory management.
      </div>

      <form onSubmit={handleAdd} className="flex gap-2">
        <input 
          type="text" 
          placeholder="New category name..."
          className="flex-1 px-4 py-2 bg-white border border-gray-100 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none"
          value={newCat}
          onChange={e => setNewCat(e.target.value)}
        />
        <button className="bg-blue-600 text-white px-6 py-2 rounded-xl font-bold flex items-center gap-2">
          <Plus size={20} />
          Add
        </button>
      </form>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {categories.map(cat => (
          <div key={cat} className="bg-white p-4 rounded-xl border border-gray-50 flex items-center justify-between group">
            {editingCat === cat ? (
              <div className="flex items-center gap-2 w-full">
                <input 
                  type="text" 
                  className="flex-1 px-3 py-1.5 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-sm"
                  value={editValue}
                  onChange={e => setEditValue(e.target.value)}
                  autoFocus
                />
                <button onClick={() => handleSaveEdit(cat)} className="text-green-600 hover:bg-green-50 p-1.5 rounded-lg transition-colors">
                  <Check size={18} />
                </button>
                <button onClick={handleCancelEdit} className="text-gray-400 hover:bg-gray-50 p-1.5 rounded-lg transition-colors">
                  <X size={18} />
                </button>
              </div>
            ) : (
              <>
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 bg-blue-50 text-blue-600 rounded-lg flex items-center justify-center">
                    <Tag size={16} />
                  </div>
                  <span className="font-bold text-gray-700">{cat}</span>
                </div>
                {cat !== 'General' && (
                  <button 
                    onClick={() => startEdit(cat)}
                    className="p-1.5 text-blue-600 bg-blue-50 hover:bg-blue-100 rounded-lg transition-all"
                  >
                    <Edit2 size={16} />
                  </button>
                )}
              </>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
