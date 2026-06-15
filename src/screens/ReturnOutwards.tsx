import React, { useState, useEffect } from 'react';
import { useAppStore } from '../store/useStore';
import { format } from 'date-fns';
import { ArrowLeft } from 'lucide-react';
import { cn, formatCurrencyInput, parseCurrencyInput, parseToLocalDate } from '../lib/utils';
import { useNavigate } from 'react-router-dom';

export function ReturnOutwards() {
  const { transactions, currentBusiness, addTransaction, products, updateProduct, suppliers, debts, updateDebt, logAction } = useAppStore();
  const navigate = useNavigate();

  const activeTransactions = transactions.filter(t => t.businessId === currentBusiness?.id);
  const returnsOutwards = activeTransactions
    .filter(t => t.type === 'return_outwards')
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  const [date, setDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [time, setTime] = useState(format(new Date(), 'HH:mm'));
  const [limit, setLimit] = useState(20);

  const todayReturnsTotalCash = returnsOutwards
    .filter(t => {
      if (format(parseToLocalDate(t.date), 'yyyy-MM-dd') !== date) return false;
      const p = products.find(prod => prod.id === t.productId);
      return p?.paymentMethod !== 'credit';
    })
    .reduce((sum, t) => sum + Math.abs(t.amount || 0), 0);

  const todayReturnsTotalCredit = returnsOutwards
    .filter(t => {
      if (format(parseToLocalDate(t.date), 'yyyy-MM-dd') !== date) return false;
      const p = products.find(prod => prod.id === t.productId);
      return p?.paymentMethod === 'credit';
    })
    .reduce((sum, t) => sum + Math.abs(t.amount || 0), 0);

  
  const [productId, setProductId] = useState('');
  const [quantity, setQuantity] = useState('');
  const [costPrice, setCostPrice] = useState('');
  const [totalCost, setTotalCost] = useState('');
  const [supplierName, setSupplierName] = useState('');
  const [note, setNote] = useState('');

  // Auto-calculate Total Cost
  useEffect(() => {
    const qty = parseFloat(quantity) || 0;
    const price = parseCurrencyInput(costPrice) || 0;
    if (qty && price) {
      setTotalCost(formatCurrencyInput((qty * price).toString()));
    } else if (!totalCost) {
      setTotalCost('');
    }
  }, [quantity, costPrice]);

  // Pre-fill cost price and supplier when product changes
  useEffect(() => {
    if (productId) {
      const product = products.find(p => p.id === productId);
      if (product) {
        const costToUse = product.buyingPrice || product.costPrice || 0;
        if (costToUse > 0) {
          setCostPrice(formatCurrencyInput(costToUse.toString()));
        } else {
          setCostPrice('');
        }

        const activeSuppliers = (suppliers || []).filter(s => s.businessId === currentBusiness?.id && s.isActive !== false);
        const linkedSupplier = activeSuppliers.find(s => s.suppliedProducts?.includes(product.name));
        if (linkedSupplier) {
          setSupplierName(linkedSupplier.name);
        } else {
          setSupplierName('');
        }
      }
    } else {
      setCostPrice('');
      setSupplierName('');
    }
  }, [productId, products, suppliers, currentBusiness]);

  const purchasedQuantities = React.useMemo(() => {
    const qtyPurchased: Record<string, number> = {};
    
    // Iterate through purchase transactions or inventory
    // Currently relying on existing stock for maximum returned
    products.forEach(p => {
        qtyPurchased[p.id] = p.stock || p.quantity || 0;
    });

    return qtyPurchased;
  }, [products]);

  const availableProductsForReturn = products.filter(p => !p.isArchived && (purchasedQuantities[p.id] || 0) > 0).sort((a, b) => a.name.localeCompare(b.name));

  const handleQuantityChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    if (val === '') {
      setQuantity('');
      return;
    }
    const num = parseFloat(val);
    const maxQty = productId && purchasedQuantities[productId] ? purchasedQuantities[productId] : 0;
    
    if (maxQty > 0 && num > maxQty) {
      setQuantity(maxQty.toString());
    } else {
      setQuantity(val);
    }
  };

  const isFormValid = productId && parseFloat(quantity) > 0 && parseCurrencyInput(costPrice) > 0 && supplierName.trim().length > 0 && note.trim().length > 0;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const amountNum = parseCurrencyInput(totalCost);
    if (!productId || amountNum <= 0) return;

    const product = products.find(p => p.id === productId);
    const qtyNum = parseFloat(quantity) || 1;

    // Combine date and time
    const combinedDateObj = new Date(`${date}T${time}`);

    addTransaction({
      type: 'return_outwards',
      direction: 'IN', // Receiving money back from supplier
      amount: amountNum, 
      date: combinedDateObj.toISOString(),
      sales: 0, 
      expenses: -amountNum, // Reduces expenses
      paymentType: 'cash', 
      category: 'Returns',
      note: `${supplierName ? `Supplier: ${supplierName} - ` : ''}${note}`,
      productId: productId,
      quantity: qtyNum,
    });

    logAction('RETURN_OUTWARDS', 'transaction', productId || 'unknown', `Processed return outwards for ${qtyNum} of ${product?.name || 'unknown'}`);

    // Reduce inventory since we return goods out to supplier
    if (product) {
      updateProduct(productId, { 
        stock: Math.max(0, (product.stock || 0) - qtyNum),
        quantity: Math.max(0, (product.quantity || 0) - qtyNum)
      });

      // Reduce debt if this product was bought on credit
      let remainingToReduce = amountNum;
      const supplierDebts = debts.filter(d => 
        !d.isArchived &&
        d.businessId === currentBusiness?.id && 
        d.type === 'supplier' && 
        d.product === product.name &&
        d.amount > 0
      );

      for (const debt of supplierDebts) {
        if (remainingToReduce <= 0) break;
        
        const reduceBy = Math.min(debt.amount, remainingToReduce);
        remainingToReduce -= reduceBy;
        updateDebt(debt.id, {
          amount: debt.amount - reduceBy,
          status: (debt.amount - reduceBy) <= 0 ? 'paid' : debt.status
        });
      }
    }

    // Reset form
    setProductId('');
    setQuantity('');
    setCostPrice('');
    setTotalCost('');
    setSupplierName('');
    setNote('');
  };

  return (
    <div className="h-full flex flex-col max-w-2xl mx-auto pb-24">
      <div className="flex items-center mb-6">
        <button onClick={() => navigate(-1)} className="p-2 mr-3 bg-white rounded-full shadow-sm border border-gray-100">
          <ArrowLeft size={20} className="text-gray-900" />
        </button>
        <h2 className="text-2xl font-bold text-[#111827]">Return Outwards</h2>
      </div>
      
      {/* Top Total Box */}
      <div className="grid grid-cols-2 gap-4 mb-8">
        {(!productId || products.find(p => p.id === productId)?.paymentMethod !== 'credit') && (
          <div className={cn("bg-emerald-50 border border-emerald-100 rounded-2xl p-4 text-center shadow-sm", productId ? "col-span-2" : "")}>
            <p className="text-emerald-700 font-bold text-xs mb-1">Total Income from Supplier (Cash Returns)</p>
            <p className="text-emerald-700 font-black text-xl">UGX {todayReturnsTotalCash.toLocaleString()}</p>
          </div>
        )}
        {(!productId || products.find(p => p.id === productId)?.paymentMethod === 'credit') && (
          <div className={cn("bg-blue-50 border border-blue-100 rounded-2xl p-4 text-center shadow-sm", productId ? "col-span-2" : "")}>
            <p className="text-blue-700 font-bold text-xs mb-1">Total Credit Reduction (Credit Returns)</p>
            <p className="text-blue-700 font-black text-xl">UGX {todayReturnsTotalCredit.toLocaleString()}</p>
          </div>
        )}
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="space-y-2">
          <label className="text-sm font-semibold text-[#4b5563]">Product</label>
          <div className="relative">
            <select
              required
              value={productId}
              onChange={(e) => setProductId(e.target.value)}
              className="w-full px-4 py-3.5 bg-white border border-gray-200 rounded-xl focus:ring-2 focus:ring-[#60a5fa] outline-none appearance-none"
            >
              <option value="">Select a product...</option>
              {availableProductsForReturn.map(p => (
                <option key={p.id} value={p.id}>{p.name} ({purchasedQuantities[p.id]} in stock)</option>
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
              max={productId ? purchasedQuantities[productId] : undefined}
              value={quantity}
              onChange={handleQuantityChange}
              className="w-full px-4 py-3.5 bg-white border border-gray-200 rounded-xl focus:ring-2 focus:ring-[#60a5fa] outline-none"
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-semibold text-[#4b5563]">Cost Price</label>
            <input
              type="text"
              required
              placeholder="0"
              value={costPrice}
              onChange={(e) => setCostPrice(formatCurrencyInput(e.target.value))}
              className="w-full px-4 py-3.5 bg-white border border-gray-200 rounded-xl focus:ring-2 focus:ring-[#60a5fa] outline-none"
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
            className="w-full px-4 py-3.5 bg-white border border-gray-200 rounded-xl focus:ring-2 focus:ring-[#60a5fa] outline-none"
          />
        </div>

        <div className="space-y-2">
          <label className="text-sm font-semibold text-[#4b5563]">Supplier's Name</label>
          <input
            type="text"
            required
            placeholder="Auto-filled if linked, or type name"
            value={supplierName}
            onChange={(e) => setSupplierName(e.target.value)}
            className="w-full px-4 py-3.5 bg-white border border-gray-200 rounded-xl focus:ring-2 focus:ring-[#60a5fa] outline-none text-gray-900"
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
            className="w-full px-4 py-3.5 bg-white border border-gray-200 rounded-xl focus:ring-2 focus:ring-[#60a5fa] resize-none outline-none"
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <label className="text-sm font-semibold text-[#4b5563]">Date</label>
            <input
              type="date"
              required
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full px-4 py-3.5 bg-white border border-gray-200 rounded-xl focus:ring-2 focus:ring-[#60a5fa] outline-none text-gray-900"
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-semibold text-[#4b5563]">Time</label>
            <input
              type="time"
              required
              value={time}
              onChange={(e) => setTime(e.target.value)}
              className="w-full px-4 py-3.5 bg-white border border-gray-200 rounded-xl focus:ring-2 focus:ring-[#60a5fa] outline-none text-gray-900"
            />
          </div>
        </div>

        <button
          type="submit"
          className={cn(
            "w-full font-bold py-4 rounded-xl transition-all",
            isFormValid 
              ? "bg-[#3b82f6] hover:bg-[#2563eb] text-white shadow-md shadow-blue-500/20" 
              : "bg-[#93c5fd] hover:bg-[#60a5fa] text-white/90"
          )}
        >
          Submit Return Outwards
        </button>
      </form>

      {/* Recent list */}
      <div className="mt-12">
        <h3 className="text-black font-extrabold text-lg mb-4">Recent Returns Outwards</h3>
        <div className="space-y-3">
          {returnsOutwards.slice(0, limit).map((t) => {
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
                    <p className="font-extrabold text-[#0369a1]">UGX {Math.abs(t.amount || 0).toLocaleString()}</p>
                    <p className="text-xs text-gray-500 mt-0.5">Qty: {t.quantity}</p>
                  </div>
                </div>

                {t.note && (
                  <p className="text-xs text-[#9ca3af] mt-1">Note: {t.note}</p>
                )}
              </div>
            );
          })}
          {returnsOutwards.length === 0 && (
            <p className="text-center text-gray-400 py-4 text-sm">No recent returns</p>
          )}

          {limit < returnsOutwards.length && (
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

