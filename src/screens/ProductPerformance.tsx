import React, { useState, useMemo } from 'react';
import { useAppStore } from '../store/useStore';
import { Package, Search, ChevronLeft } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export function ProductPerformance() {
  const { products, transactions, currentBusiness } = useAppStore();
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');
  const [limit, setLimit] = useState(20);

  const activeProducts = useMemo(() => 
    products.filter(p => p.businessId === currentBusiness?.id && !p.isArchived),
  [products, currentBusiness]);

  const activeTransactions = useMemo(() => 
    transactions.filter(t => t.businessId === currentBusiness?.id), 
  [transactions, currentBusiness]);

  const productStats = useMemo(() => {
    const stats: Record<string, { id: string; name: string; stock: number; sold: number; sales: number; profit: number }> = {};
    activeProducts.forEach(p => {
       stats[p.id] = { id: p.id, name: p.name, stock: p.stock || 0, sold: 0, sales: 0, profit: 0 };
    });
    
    activeTransactions.filter(t => t.type === 'sale').forEach(t => {
       if (t.items && Array.isArray(t.items)) {
         t.items.forEach(item => {
           const pid = item.productId;
           if (pid && stats[pid]) {
             const qty = item.quantity || 0;
             const price = item.price || 0;
             const bp = (item as any).buyingPrice || 0;
             stats[pid].sold += qty;
             stats[pid].sales += (qty * price);
             stats[pid].profit += (qty * (price - bp));
           }
         });
       } else if (t.productId && stats[t.productId]) {
         const pid = t.productId;
         stats[pid].sold += t.quantity || 1;
         stats[pid].sales += t.amount || 0;
         const p = activeProducts.find(x => x.id === pid);
         const cost = p ? (p.costPrice || (p as any).expenseAmount || 0) : 0;
         const profit = (t.amount || 0) - (cost * (t.quantity || 1));
         stats[pid].profit += profit;
       }
    });

    let productsArray = Object.values(stats);
    
    if (searchQuery) {
        productsArray = productsArray.filter(p => p.name.toLowerCase().includes(searchQuery.toLowerCase()));
    }

    // Sort by sold descending
    productsArray.sort((a, b) => b.sold - a.sold);

    return productsArray;
  }, [activeProducts, activeTransactions, searchQuery]);

  const displayedProducts = productStats.slice(0, limit);

  return (
    <div className="space-y-6 pb-20">
      <div className="flex items-center gap-4">
        <button onClick={() => navigate(-1)} className="p-2 bg-gray-100 rounded-full hover:bg-gray-200 transition-colors">
          <ChevronLeft size={20} />
        </button>
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Product Performance</h2>
          <p className="text-sm text-gray-500">Track all your products</p>
        </div>
      </div>

      <div className="bg-white rounded-3xl p-6 border border-gray-100 shadow-sm">
        <div className="relative mb-6">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
          <input 
            type="text" 
            placeholder="Search products..."
            className="w-full pl-12 pr-4 py-3 bg-gray-50 border-none rounded-2xl focus:ring-2 focus:ring-blue-500 transition-all outline-none"
            value={searchQuery}
            onChange={e => { setSearchQuery(e.target.value); setLimit(20); }}
          />
        </div>

        <div className="space-y-4">
          {displayedProducts.map((p, idx) => (
            <div key={p.id} className={`p-4 rounded-2xl flex flex-col gap-3 ${idx < 3 ? 'bg-[#f0fdf4]' : 'bg-gray-50'}`}>
              <div className="flex justify-between items-start">
                <div>
                  {idx === 0 && <p className="text-[10px] font-bold text-green-600 uppercase tracking-widest mb-1.5">Top Seller</p>}
                  <p className="font-bold text-gray-900 text-base">{p.name}</p>
                </div>
                <div className="text-right">
                  <p className="text-[10px] text-gray-500 font-medium mb-1">IN STOCK</p>
                  <p className="font-bold text-gray-900 text-sm">{p.stock}</p>
                </div>
              </div>
              <div className="flex justify-between items-center pt-3 border-t border-gray-200/60">
                <div>
                  <p className="text-[10px] text-gray-500 font-medium mb-1">SOLD</p>
                  <p className="font-bold text-gray-900">{p.sold}</p>
                </div>
                <div>
                  <p className="text-[10px] text-gray-500 font-medium mb-1">SALES</p>
                  <p className="font-bold text-gray-900 break-all">UGX {p.sales.toLocaleString()}</p>
                </div>
                <div>
                  <p className="text-[10px] text-gray-500 font-medium mb-1">PROFIT</p>
                  <p className="font-bold text-green-600 break-all">UGX {p.profit.toLocaleString()}</p>
                </div>
              </div>
            </div>
          ))}

          {displayedProducts.length === 0 && (
            <div className="text-center py-8 text-gray-500">
              No products found.
            </div>
          )}

          {limit < productStats.length && (
            <div className="pt-4 flex justify-center">
              <button
                onClick={() => setLimit(l => l + 20)}
                className="px-6 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-700 text-sm font-bold rounded-xl transition-colors"
              >
                Load More
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
