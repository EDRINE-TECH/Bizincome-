import React, { useState, useEffect } from 'react';
import { useAppStore } from '../store/useStore';
import { format } from 'date-fns';
import { ArrowLeft } from 'lucide-react';
import { cn, formatCurrencyInput, parseCurrencyInput, parseToLocalDate } from '../lib/utils';
import { useNavigate } from 'react-router-dom';

export function ReturnInwards() {
  const { transactions, currentBusiness, addTransaction, products, updateProduct, logAction } = useAppStore();
  const navigate = useNavigate();

  const [date, setDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [time, setTime] = useState(format(new Date(), 'HH:mm'));
  
  const [productId, setProductId] = useState('');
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

  // Pre-fill selling price when product changes
  useEffect(() => {
    if (productId) {
      const product = products.find(p => p.id === productId);
      if (product) {
        const priceToUse = product.sellingPrice || product.price || 0;
        if (priceToUse > 0) {
          setSellingPrice(formatCurrencyInput(priceToUse.toString()));
        } else {
          setSellingPrice('');
        }
      }
    } else {
      setSellingPrice('');
    }
  }, [productId, products]);

  const activeTransactions = transactions.filter(t => t.businessId === currentBusiness?.id);

  const soldQuantities = React.useMemo(() => {
    const qtySold: Record<string, number> = {};
    
    // First iterate through sales transactions
    activeTransactions.filter(t => t.type === 'sale').forEach(sale => {
      sale.items?.forEach(item => {
        if (!qtySold[item.productId]) qtySold[item.productId] = 0;
        qtySold[item.productId] += item.quantity;
      });
    });

    // Subtract existing returns
    activeTransactions.filter(t => t.type === 'return_inwards').forEach(ret => {
      if (ret.productId && ret.quantity) {
        if (!qtySold[ret.productId]) qtySold[ret.productId] = 0;
        qtySold[ret.productId] -= ret.quantity;
      }
    });

    return qtySold;
  }, [activeTransactions]);

  const availableProductsForReturn = products.filter(p => !p.isArchived && (soldQuantities[p.id] || 0) > 0).sort((a, b) => a.name.localeCompare(b.name));

  const returnsInwards = activeTransactions
    .filter(t => t.type === 'return_inwards')
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  const todayReturnsTotalGood = returnsInwards
    .filter(t => format(parseToLocalDate(t.date), 'yyyy-MM-dd') === date && t.isGoodForResale !== false)
    .reduce((sum, t) => sum + Math.abs(t.amount || 0), 0);

  const todayReturnsTotalBad = returnsInwards
    .filter(t => format(parseToLocalDate(t.date), 'yyyy-MM-dd') === date && t.isGoodForResale === false)
    .reduce((sum, t) => sum + Math.abs(t.amount || 0), 0);

  const handleQuantityChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    if (val === '') {
      setQuantity('');
      return;
    }
    const num = parseFloat(val);
    const maxQty = productId && soldQuantities[productId] ? soldQuantities[productId] : 0;
    
    if (maxQty > 0 && num > maxQty) {
      setQuantity(maxQty.toString());
    } else {
      setQuantity(val);
    }
  };

  const isFormValid = productId && parseFloat(quantity) > 0 && parseCurrencyInput(sellingPrice) > 0 && note.trim().length > 0;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const amountNum = parseCurrencyInput(totalCost);
    if (!productId || amountNum <= 0) return;

    const product = products.find(p => p.id === productId);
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
      productId: productId,
      quantity: qtyNum,
      isGoodForResale: isGoodForResale
    });

    logAction('RETURN_INWARDS', 'transaction', productId || 'unknown', `Processed return inwards for ${qtyNum} of ${product?.name || 'unknown'}`);

    if (isGoodForResale && product) {
      updateProduct(productId, {
        stock: (product.stock || 0) + qtyNum,
        quantity: (product.quantity || 0) + qtyNum
      });
    }

    // Reset form
    setProductId('');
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
          <div className="relative">
            <select
              required
              value={productId}
              onChange={(e) => setProductId(e.target.value)}
              className="w-full px-4 py-3.5 bg-white border border-gray-200 rounded-xl focus:ring-2 focus:ring-[#f9a87f] outline-none appearance-none"
            >
              <option value="">Select a product...</option>
              {availableProductsForReturn.map(p => (
                <option key={p.id} value={p.id}>{p.name} ({soldQuantities[p.id]} sold)</option>
              ))}
            </select>
            <div className="absolute inset-y-0 right-4 flex items-center pointer-events-none">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-gray-400">
                <path d="M6 9l6 6 6-6"/>
              </svg>
            </div>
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
              max={productId ? soldQuantities[productId] : undefined}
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
            return (
              <div key={t.id} className="bg-white rounded-[1.5rem] p-5 shadow-sm border border-gray-100 flex flex-col gap-2">
                <div className="flex justify-between items-start">
                  <div>
                    <h4 className="font-bold text-gray-900">{prod?.name || 'Unknown Product'}</h4>
                    <p className="text-xs text-gray-500 mt-0.5">
                      {format(parseToLocalDate(t.date), 'MMM dd, yyyy h:mm aa')}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-extrabold text-[#d97706]">UGX {(t.amount || 0).toLocaleString()}</p>
                    <p className="text-xs text-gray-500 mt-0.5">Qty: {t.quantity}</p>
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

