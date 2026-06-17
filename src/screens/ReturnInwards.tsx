import React, { useState, useEffect } from 'react';
import { useAppStore } from '../store/useStore';
import { format } from 'date-fns';
import { ArrowLeft, Trash2, Edit2 } from 'lucide-react';
import { cn, formatCurrencyInput, parseCurrencyInput, parseToLocalDate } from '../lib/utils';
import { useNavigate } from 'react-router-dom';

export function ReturnInwards() {
  const { transactions, currentBusiness, addTransaction, products, updateProduct, deleteTransaction, logAction } = useAppStore();
  const navigate = useNavigate();

  const [date, setDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [time, setTime] = useState(format(new Date(), 'HH:mm'));
  
  const [selectedItemId, setSelectedItemId] = useState('');
  const [productSearch, setProductSearch] = useState('');
  const [isProductDropdownOpen, setIsProductDropdownOpen] = useState(false);
  const dropdownRef = React.useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsProductDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);
  const [quantity, setQuantity] = useState('');
  const [sellingPrice, setSellingPrice] = useState('');
  const [totalCost, setTotalCost] = useState('');
  const [note, setNote] = useState('');
  const [isGoodForResale, setIsGoodForResale] = useState<boolean>(true);
  const [limit, setLimit] = useState(20);

  // Auto-calculate Total Cost
  useEffect(() => {
    const qty = parseFloat(quantity) || 0;
    const price = parseCurrencyInput(sellingPrice) || 0;
    if (qty && price) {
      setTotalCost(formatCurrencyInput((qty * price).toString()));
    } else if (!totalCost) {
      setTotalCost('');
    }
  }, [quantity, sellingPrice]);

  const activeTransactions = React.useMemo(() => transactions.filter(t => t.businessId === currentBusiness?.id), [transactions, currentBusiness?.id]);

  // Pre-fill selling price when product changes
  const soldItems = React.useMemo(() => {
    const qtySold: Record<string, { qty: number, name: string, price: number, productId: string, variantId?: string }> = {};
    
    // First iterate through sales transactions
    activeTransactions.filter(t => t.type === 'sale').forEach(sale => {
      sale.items?.forEach(item => {
        const key = item.variantId ? `${item.productId}|${item.variantId}` : item.productId;
        if (!qtySold[key]) {
           qtySold[key] = { qty: 0, name: item.name, price: item.price, productId: item.productId, variantId: item.variantId };
        }
        qtySold[key].qty += item.quantity;
      });
    });

    // Subtract existing returns
    activeTransactions.filter(t => t.type === 'return_inwards').forEach(ret => {
      if (ret.productId && ret.quantity) {
        const key = ret.variantId ? `${ret.productId}|${ret.variantId}` : ret.productId;
        if (qtySold[key]) {
          qtySold[key].qty -= ret.quantity;
        }
      }
    });

    return Object.entries(qtySold)
      .map(([id, data]) => ({ id, ...data }))
      .filter(item => item.qty > 0)
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [activeTransactions]);

  const selectedItemData = React.useMemo(() => {
    return soldItems.find(i => i.id === selectedItemId);
  }, [selectedItemId, soldItems]);

  useEffect(() => {
    if (selectedItemData) {
      if (selectedItemData.price > 0) {
        setSellingPrice(formatCurrencyInput(selectedItemData.price.toString()));
      } else {
        setSellingPrice('');
      }
    } else {
      setSellingPrice('');
    }
  }, [selectedItemData]);

  const returnsInwards = activeTransactions
    .filter(t => t.type === 'return_inwards')
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  const todayReturnsTotalGood = returnsInwards
    .filter(t => format(parseToLocalDate(t.date), 'yyyy-MM-dd') === date && t.isGoodForResale !== false)
    .reduce((sum, t) => sum + Math.abs(t.amount || t.sales || 0), 0);

  const todayReturnsTotalBad = returnsInwards
    .filter(t => format(parseToLocalDate(t.date), 'yyyy-MM-dd') === date && t.isGoodForResale === false)
    .reduce((sum, t) => sum + Math.abs(t.amount || t.sales || 0), 0);

  const handleDeleteReturnInward = (t: any) => {
    const product = products.find(p => p.id === t.productId);
    if (t.isGoodForResale && product) {
      if (t.variantId && product.variants) {
         const updatedVariants = product.variants.map((v: any) => 
            v.id === t.variantId ? { ...v, quantity: Math.max(0, v.quantity - (t.quantity || 1)) } : v
         );
         updateProduct(product.id, { variants: updatedVariants });
      } else {
         updateProduct(product.id, {
           stock: Math.max(0, (product.stock || 0) - (t.quantity || 1)),
           quantity: Math.max(0, (product.quantity || 0) - (t.quantity || 1))
         });
      }
    }
    deleteTransaction(t.id);
  };

  const handleEditReturnInward = (t: any) => {
    const product = products.find(p => p.id === t.productId);
    if (t.isGoodForResale && product) {
      if (t.variantId && product.variants) {
         const updatedVariants = product.variants.map((v: any) => 
            v.id === t.variantId ? { ...v, quantity: Math.max(0, v.quantity - (t.quantity || 1)) } : v
         );
         updateProduct(product.id, { variants: updatedVariants });
      } else {
         updateProduct(product.id, {
           stock: Math.max(0, (product.stock || 0) - (t.quantity || 1)),
           quantity: Math.max(0, (product.quantity || 0) - (t.quantity || 1))
         });
      }
    }
    deleteTransaction(t.id);
    
    const idStr = t.variantId ? `${t.productId}|${t.variantId}` : t.productId;
    setSelectedItemId(idStr);
    setProductSearch('');
    setIsProductDropdownOpen(false);
    
    const dt = parseToLocalDate(t.date);
    setDate(format(dt, 'yyyy-MM-dd'));
    setTime(format(dt, 'HH:mm'));
    setQuantity((t.quantity || 1).toString());
    setNote(t.note || '');
    setIsGoodForResale(t.isGoodForResale ?? true);
    const val = t.amount && t.quantity ? (Math.abs(t.amount) / t.quantity) : 0;
    setSellingPrice(val ? formatCurrencyInput(val.toString()) : '');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleQuantityChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    if (val === '') {
      setQuantity('');
      return;
    }
    const num = parseFloat(val);
    const maxQty = selectedItemData ? selectedItemData.qty : 0;
    
    if (maxQty > 0 && num > maxQty) {
      setQuantity(maxQty.toString());
    } else {
      setQuantity(val);
    }
  };

  const isFormValid = selectedItemId && parseFloat(quantity) > 0 && parseCurrencyInput(sellingPrice) > 0 && note.trim().length > 0;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const amountNum = parseCurrencyInput(totalCost);
    if (!selectedItemId || !selectedItemData || amountNum <= 0) return;

    const product = products.find(p => p.id === selectedItemData.productId);
    const qtyNum = parseFloat(quantity) || 1;

    // Combine date and time
    const combinedDateObj = new Date(`${date}T${time}`);

    addTransaction({
      type: 'return_inwards',
      direction: 'OUT',
      amount: amountNum, 
      date: combinedDateObj.toISOString(),
      sales: -amountNum, 
      expenses: 0,
      paymentType: 'cash', 
      category: 'Returns',
      note: note,
      productId: selectedItemData.productId,
      variantId: selectedItemData.variantId,
      quantity: qtyNum,
      isGoodForResale: isGoodForResale
    });

    logAction('RETURN_INWARDS', 'transaction', selectedItemData.productId, `Processed return inwards for ${qtyNum} of ${selectedItemData.name}`);

    if (isGoodForResale && product) {
      if (selectedItemData.variantId && product.variants) {
         const updatedVariants = product.variants.map(v => 
            v.id === selectedItemData.variantId ? { ...v, quantity: v.quantity + qtyNum } : v
         );
         updateProduct(product.id, { variants: updatedVariants });
      } else {
         updateProduct(product.id, {
           stock: (product.stock || 0) + qtyNum,
           quantity: (product.quantity || 0) + qtyNum
         });
      }
    }

    // Reset form
    setSelectedItemId('');
    setProductSearch('');
    setQuantity('');
    setSellingPrice('');
    setTotalCost('');
    setNote('');
    setIsGoodForResale(true);
  };

  return (
    <div className="h-full flex flex-col max-w-2xl mx-auto pb-24">
      <div className="flex items-center mb-6">
        <button onClick={() => navigate(-1)} className="p-2 mr-3 bg-white rounded-full shadow-sm border border-gray-100">
          <ArrowLeft size={20} className="text-gray-900" />
        </button>
        <h2 className="text-2xl font-bold text-[#111827]">Return Inwards</h2>
      </div>
      
      {/* Top Total Box */}
      <div className="grid grid-cols-2 gap-4 mb-8">
        <div className="bg-emerald-50 border border-emerald-100 rounded-2xl p-4 text-center shadow-sm">
          <p className="text-emerald-700 font-bold text-xs mb-1">Total Returns (Good for Resale)</p>
          <p className="text-emerald-700 font-black text-xl">UGX {todayReturnsTotalGood.toLocaleString()}</p>
        </div>
        <div className="bg-red-50 border border-red-100 rounded-2xl p-4 text-center shadow-sm">
          <p className="text-red-700 font-bold text-xs mb-1">Total Returns (BAD NOT for Resale)</p>
          <p className="text-red-700 font-black text-xl">UGX {todayReturnsTotalBad.toLocaleString()}</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="space-y-2">
          <label className="text-sm font-semibold text-[#4b5563]">Product</label>
          <div className="relative" ref={dropdownRef}>
            <div 
              className={cn(
                "w-full px-4 py-3.5 bg-white border rounded-xl flex items-center justify-between cursor-pointer",
                isProductDropdownOpen ? "border-[#f9a87f] ring-2 ring-[#f9a87f]" : "border-gray-200"
              )}
              onClick={() => setIsProductDropdownOpen(!isProductDropdownOpen)}
            >
              <span className={selectedItemId ? "text-gray-900" : "text-gray-400"}>
                {selectedItemData ? `${selectedItemData.name} (${selectedItemData.qty} sold)` : "Search and select a product..."}
              </span>
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-gray-400 transform transition-transform">
                <path d="M6 9l6 6 6-6"/>
              </svg>
            </div>
            
            {isProductDropdownOpen && (
              <div className="absolute z-50 w-full mt-2 bg-white border border-gray-100 shadow-xl rounded-xl overflow-hidden">
                <div className="p-2 border-b border-gray-100">
                  <input
                    type="text"
                    autoFocus
                    placeholder="Type to search products..."
                    value={productSearch}
                    onChange={(e) => setProductSearch(e.target.value)}
                    className="w-full px-3 py-2 bg-gray-50 border border-transparent focus:border-[#f9a87f] focus:bg-white rounded-lg text-sm outline-none transition-all"
                  />
                </div>
                <div className="max-h-60 overflow-y-auto">
                  {soldItems.filter(item => item.name.toLowerCase().includes(productSearch.toLowerCase())).map(item => (
                    <div
                      key={item.id}
                      onClick={() => {
                        setSelectedItemId(item.id);
                        setIsProductDropdownOpen(false);
                        setProductSearch('');
                      }}
                      className={cn(
                        "px-4 py-3 cursor-pointer hover:bg-orange-50 transition-colors flex items-center justify-between",
                        selectedItemId === item.id && "bg-orange-50/50"
                      )}
                    >
                      <span className="font-medium text-gray-900">{item.name}</span>
                      <span className="text-xs font-bold text-orange-600 bg-orange-100 px-2 py-1 rounded-md">{item.qty} sold</span>
                    </div>
                  ))}
                  {soldItems.filter(item => item.name.toLowerCase().includes(productSearch.toLowerCase())).length === 0 && (
                    <div className="p-4 text-center text-sm text-gray-500">
                      No products found
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <label className="text-sm font-semibold text-[#4b5563]">Quantity</label>
            <input
              type="number"
              required
              placeholder="0"
              min="0.01"
              step="any"
              max={selectedItemData ? selectedItemData.qty : undefined}
              value={quantity}
              onChange={handleQuantityChange}
              className="w-full px-4 py-3.5 bg-white border border-gray-200 rounded-xl focus:ring-2 focus:ring-[#f9a87f] outline-none"
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-semibold text-[#4b5563]">Selling Price</label>
            <input
              type="text"
              required
              placeholder="0"
              value={sellingPrice}
              onChange={(e) => setSellingPrice(formatCurrencyInput(e.target.value))}
              className="w-full px-4 py-3.5 bg-white border border-gray-200 rounded-xl focus:ring-2 focus:ring-[#f9a87f] outline-none"
            />
          </div>
        </div>

        <div className="space-y-2">
          <label className="text-sm font-semibold text-[#4b5563]">Total Cost</label>
          <input
            type="text"
            required
            placeholder="0"
            value={totalCost}
            onChange={(e) => setTotalCost(formatCurrencyInput(e.target.value))}
            className="w-full px-4 py-3.5 bg-white border border-gray-200 rounded-xl focus:ring-2 focus:ring-[#f9a87f] outline-none"
          />
        </div>

        <div className="space-y-2">
          <label className="text-sm font-semibold text-[#4b5563]">Notes / Reason</label>
          <textarea
            required
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Reason for return..."
            rows={3}
            className="w-full px-4 py-3.5 bg-white border border-gray-200 rounded-xl focus:ring-2 focus:ring-[#f9a87f] resize-none outline-none"
          />
        </div>

        <div className="space-y-2">
          <label className="text-sm font-semibold text-[#4b5563]">Product Condition</label>
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setIsGoodForResale(true)}
              className={cn(
                "py-3 rounded-xl border font-bold text-sm transition-all",
                isGoodForResale ? "border-green-500 bg-white text-gray-900 shadow-sm ring-1 ring-green-500/20" : "border-gray-200 bg-white text-[#4b5563] hover:bg-gray-50"
              )}
            >
              Good for Resale
            </button>
            <button
              type="button"
              onClick={() => setIsGoodForResale(false)}
              className={cn(
                "py-3 rounded-xl border font-bold text-sm transition-all",
                !isGoodForResale ? "border-red-500 bg-white text-gray-900 shadow-sm ring-1 ring-red-500/20" : "border-gray-200 bg-white text-[#4b5563] hover:bg-gray-50"
              )}
            >
              Bad NOT for Resale
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <label className="text-sm font-semibold text-[#4b5563]">Date</label>
            <input
              type="date"
              required
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full px-4 py-3.5 bg-white border border-gray-200 rounded-xl focus:ring-2 focus:ring-[#f9a87f] outline-none text-gray-900"
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-semibold text-[#4b5563]">Time</label>
            <input
              type="time"
              required
              value={time}
              onChange={(e) => setTime(e.target.value)}
              className="w-full px-4 py-3.5 bg-white border border-gray-200 rounded-xl focus:ring-2 focus:ring-[#f9a87f] outline-none text-gray-900"
            />
          </div>
        </div>

        <button
          type="submit"
          className={cn(
            "w-full font-bold py-4 rounded-xl transition-all",
            isFormValid 
              ? "bg-[#ea580c] hover:bg-[#c2410c] text-white shadow-md shadow-orange-500/20" 
              : "bg-[#f9a87f] hover:bg-[#ed9266] text-white/90"
          )}
        >
          Submit Return Inwards
        </button>
      </form>

      {/* Recent list */}
      <div className="mt-12">
        <h3 className="text-black font-extrabold text-lg mb-4">Recent Returns Inwards</h3>
        <div className="space-y-3">
          {returnsInwards.slice(0, limit).map((t) => {
            const prod = products.find(p => p.id === t.productId);
            const variant = prod?.variants?.find(v => v.id === t.variantId);
            const displayName = variant ? `${prod?.name} - ${variant.name}` : (prod?.name || 'Unknown Product');
            return (
              <div key={t.id} className="bg-white rounded-[1.5rem] p-5 shadow-sm border border-gray-100 flex flex-col gap-2">
                <div className="flex justify-between items-start">
                  <div>
                    <h4 className="font-bold text-gray-900">{displayName}</h4>
                    <p className="text-xs text-gray-500 mt-0.5">
                      {format(parseToLocalDate(t.date), 'MMM dd, yyyy h:mm aa')}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-extrabold text-[#d97706]">UGX {Math.abs(t.amount || t.sales || 0).toLocaleString()}</p>
                    <p className="text-xs text-gray-500 mt-0.5">Qty: {t.quantity}</p>
                    <div className="flex justify-end gap-2 mt-2">
                      <button
                        onClick={() => handleEditReturnInward(t)}
                        className="p-1.5 bg-gray-50 text-gray-600 rounded hover:bg-gray-100 transition-colors"
                        title="Edit"
                      >
                        <Edit2 size={14} />
                      </button>
                      <button
                        onClick={() => handleDeleteReturnInward(t)}
                        className="p-1.5 bg-red-50 text-red-600 rounded hover:bg-red-100 transition-colors"
                        title="Delete"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                </div>
                
                <div className="flex items-center gap-2 mt-1">
                  <span className={cn(
                    "text-[10px] font-bold px-2 py-1 rounded-full uppercase tracking-wider",
                    t.isGoodForResale 
                      ? "bg-green-100/50 text-green-700" 
                      : "bg-red-100/50 text-red-700"
                  )}>
                    {t.isGoodForResale ? 'GOOD FOR RESALE' : 'BAD NOT FOR RESALE'}
                  </span>
                </div>

                {t.note && (
                  <p className="text-xs text-[#9ca3af] mt-1">Note: {t.note}</p>
                )}
              </div>
            );
          })}
          {returnsInwards.length === 0 && (
            <p className="text-center text-gray-400 py-4 text-sm">No recent returns</p>
          )}

          {limit < returnsInwards.length && (
            <div className="pt-2 flex justify-center pb-8 mt-4">
              <button
                onClick={() => setLimit(l => l + 20)}
                className="px-6 py-2.5 bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-300 text-sm font-bold rounded-xl transition-colors"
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

