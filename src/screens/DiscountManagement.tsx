import React, { useState } from 'react';
import { useAppStore } from '../store/useStore';
import { Plus, Tag, Trash2, Edit2, Percent, CheckCircle2 } from 'lucide-react';
import { cn } from '../lib/utils';
import { format } from 'date-fns';

export function DiscountManagement() {
  const { discounts, currentBusiness, products, customers, addDiscount, updateDiscount, deleteDiscount } = useAppStore();
  const [showAdd, setShowAdd] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  const activeProducts = products.filter(p => !p.isArchived && p.businessId === currentBusiness?.id);
  const activeCustomers = customers?.filter(c => c.businessId === currentBusiness?.id && !c.isArchived) || [];
  const activeDiscounts = (discounts || []).filter(d => d.businessId === currentBusiness?.id);

  const [name, setName] = useState('');
  const [value, setValue] = useState('');
  const [type, setType] = useState<'percentage' | 'fixed'>('percentage');
  const [isActive, setIsActive] = useState(true);
  const [applyTo, setApplyTo] = useState<'all' | 'specific'>('all');
  const [customerType, setCustomerType] = useState<'all' | 'specific'>('all');
  const [isCoupon, setIsCoupon] = useState(false);
  const [couponCode, setCouponCode] = useState('');
  const [usageLimit, setUsageLimit] = useState('');
  const [isTimeBased, setIsTimeBased] = useState(false);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [minQty, setMinQty] = useState('');
  const [minSpend, setMinSpend] = useState('');
  const [applicableProductIds, setApplicableProductIds] = useState<string[]>([]);
  const [applicableCustomerIds, setApplicableCustomerIds] = useState<string[]>([]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const numValue = parseFloat(value);
    if (!name || isNaN(numValue)) return;

    const discountData = {
      name,
      type,
      value: numValue,
      isActive,
      applyTo,
      ...(applyTo === 'specific' ? { applicableProductIds } : {}),
      customerType,
      ...(customerType === 'specific' ? { applicableCustomerIds } : {}),
      isCoupon,
      ...(isCoupon ? { couponCode: couponCode || undefined, usageLimit: usageLimit ? parseInt(usageLimit) : undefined } : {}),
      isTimeBased,
      ...(isTimeBased ? { startDate: startDate || undefined, endDate: endDate || undefined } : {}),
      ...(minQty ? { minQty: parseInt(minQty) } : {}),
      ...(minSpend ? { minSpend: parseInt(minSpend) } : {})
    };

    if (editingId) {
      updateDiscount(editingId, discountData);
    } else {
      addDiscount(discountData);
    }

    resetForm();
  };

  const resetForm = () => {
    setName('');
    setValue('');
    setType('percentage');
    setIsActive(true);
    setApplyTo('all');
    setApplicableProductIds([]);
    setCustomerType('all');
    setApplicableCustomerIds([]);
    setIsCoupon(false);
    setCouponCode('');
    setUsageLimit('');
    setIsTimeBased(false);
    setStartDate('');
    setEndDate('');
    setMinQty('');
    setMinSpend('');
    setEditingId(null);
    setShowAdd(false);
  };

  const startEdit = (d: any) => {
    setName(d.name);
    setValue(d.value.toString());
    setType(d.type);
    setIsActive(d.isActive ?? true);
    setApplyTo(d.applyTo || 'all');
    setApplicableProductIds(d.applicableProductIds || []);
    setCustomerType(d.customerType || 'all');
    setApplicableCustomerIds(d.applicableCustomerIds || []);
    setIsCoupon(d.isCoupon || false);
    setCouponCode(d.couponCode || '');
    setUsageLimit(d.usageLimit ? d.usageLimit.toString() : '');
    setIsTimeBased(d.isTimeBased || false);
    setStartDate(d.startDate || '');
    setEndDate(d.endDate || '');
    setMinQty(d.minQty ? d.minQty.toString() : '');
    setMinSpend(d.minSpend ? d.minSpend.toString() : '');
    setEditingId(d.id);
    setShowAdd(true);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Discounts & Offers</h2>
          <p className="text-sm text-gray-500 dark:text-gray-400">Manage global or specific discounts</p>
        </div>
        <button
          onClick={() => { resetForm(); setShowAdd(true); }}
          className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-xl hover:bg-blue-700 transition-colors font-medium text-sm shadow-sm"
        >
          <Plus size={18} className="mr-2" />
          Add Discount
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {activeDiscounts.map((discount: any) => (
          <div key={discount.id} className="bg-white dark:bg-gray-900 p-5 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-800 space-y-4">
            <div className="flex justify-between items-start">
              <div className="flex items-center space-x-3">
                <div className={cn(
                  "w-10 h-10 rounded-xl flex items-center justify-center",
                  discount.isActive !== false ? "bg-green-100 dark:bg-green-900/30 text-green-600 dark:text-green-400" : "bg-gray-100 dark:bg-gray-800 text-gray-500 dark:text-gray-400"
                )}>
                  {discount.type === 'percentage' ? <Percent size={20} /> : <Tag size={20} />}
                </div>
                <div>
                  <h3 className="font-bold text-gray-900 dark:text-white">{discount.name}</h3>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    {discount.type === 'percentage' ? `${discount.value}% off` : `UGX ${discount.value.toLocaleString()} off`}
                  </p>
                </div>
              </div>
              <span className={cn(
                "px-2 py-1 text-[10px] font-bold rounded-md uppercase tracking-wider",
                discount.isActive !== false ? "bg-green-50 text-green-700 dark:bg-green-900/20 dark:text-green-400" : "bg-gray-100 text-gray-500 dark:bg-gray-800 dark:text-gray-400"
              )}>
                {discount.isActive !== false ? 'Active' : 'Inactive'}
              </span>
            </div>

            {discount.isCoupon && discount.couponCode && (
               <div className="text-xs font-medium text-blue-600 bg-blue-50 dark:bg-blue-900/20 px-2 py-1.5 rounded inline-block">
                 Code: {discount.couponCode}
               </div>
            )}

            <div className="flex items-center justify-end space-x-2 pt-2 border-t border-gray-50 dark:border-gray-800/50">
              <button
                onClick={() => startEdit(discount)}
                className="p-2 text-gray-400 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded-lg transition-colors"
                title="Edit Discount"
              >
                <Edit2 size={16} />
              </button>
              <button
                onClick={() => deleteDiscount(discount.id)}
                className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors"
                title="Delete Discount"
              >
                <Trash2 size={16} />
              </button>
            </div>
          </div>
        ))}
        {activeDiscounts.length === 0 && (
          <div className="col-span-full py-12 text-center text-gray-500 dark:text-gray-400">
            <Tag size={48} className="mx-auto mb-4 opacity-20" />
            <p>No discounts created yet.</p>
          </div>
        )}
      </div>

      {showAdd && (
        <div className="fixed inset-0 bg-black/50 z-50 flex flex-col justify-end sm:justify-center p-0 sm:p-4 backdrop-blur-sm overflow-y-auto">
          <div className="bg-white dark:bg-gray-900 rounded-t-[2rem] sm:rounded-3xl p-6 w-full max-w-sm mx-auto shadow-xl border border-gray-100 dark:border-gray-800 animate-in slide-in-from-bottom-8 sm:zoom-in-95 my-auto max-h-[90vh] overflow-y-auto">
            <h3 className="text-xl font-bold mb-6 text-gray-900 dark:text-white">
              {editingId ? 'Edit Discount' : 'Create Discount'}
            </h3>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-500 uppercase tracking-widest mb-2">Discount Name</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-4 py-3 bg-white dark:bg-gray-950 border border-gray-200 dark:border-gray-800 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none text-gray-900 dark:text-white font-medium"
                  placeholder="e.g. Summer Sale, 10% Off"
                />
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-500 uppercase tracking-widest mb-2">Type</label>
                  <select
                    value={type}
                    onChange={(e: any) => setType(e.target.value)}
                    className="w-full px-4 py-3 bg-white dark:bg-gray-950 border border-gray-200 dark:border-gray-800 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none text-gray-900 dark:text-white font-medium"
                  >
                    <option value="percentage">Percentage (%)</option>
                    <option value="fixed">Fixed Amount</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-500 uppercase tracking-widest mb-2">Value</label>
                  <input
                    type="number"
                    required
                    min="0"
                    step="any"
                    value={value}
                    onChange={(e) => setValue(e.target.value)}
                    className="w-full px-4 py-3 bg-white dark:bg-gray-950 border border-gray-200 dark:border-gray-800 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none text-gray-900 dark:text-white font-medium"
                    placeholder="10"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-500 uppercase tracking-widest mb-2">Apply To</label>
                <select
                  value={applyTo}
                  onChange={(e: any) => setApplyTo(e.target.value)}
                  className="w-full px-4 py-3 bg-white dark:bg-gray-950 border border-gray-200 dark:border-gray-800 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none text-gray-900 dark:text-white font-medium"
                >
                  <option value="all">All Products</option>
                  <option value="specific">Specific Products</option>
                </select>
                {applyTo === 'specific' && (
                  <div className="mt-3 max-h-40 overflow-y-auto border border-gray-200 dark:border-gray-800 rounded-xl p-2 space-y-1">
                     {activeProducts.length === 0 ? (
                       <p className="text-sm text-gray-500 p-2 text-center">No products available</p>
                     ) : activeProducts.map((p: any) => (
                       <label key={p.id} className="flex items-center space-x-3 p-2 hover:bg-gray-50 dark:hover:bg-gray-900 rounded-lg cursor-pointer">
                         <input 
                           type="checkbox"
                           checked={applicableProductIds.includes(p.id)}
                           onChange={(e) => {
                             if (e.target.checked) setApplicableProductIds([...applicableProductIds, p.id]);
                             else setApplicableProductIds(applicableProductIds.filter(id => id !== p.id));
                           }}
                           className="text-blue-600 rounded border-gray-300 w-4 h-4"
                         />
                         <span className="text-sm font-medium text-gray-900 dark:text-white">{p.name}</span>
                       </label>
                     ))}
                  </div>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-500 uppercase tracking-widest mb-2">Customer Type</label>
                <select
                  value={customerType}
                  onChange={(e: any) => setCustomerType(e.target.value)}
                  className="w-full px-4 py-3 bg-white dark:bg-gray-950 border border-gray-200 dark:border-gray-800 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none text-gray-900 dark:text-white font-medium"
                >
                  <option value="all">All Customers</option>
                  <option value="specific">Specific Customers</option>
                </select>
                {customerType === 'specific' && (
                  <div className="mt-3 max-h-40 overflow-y-auto border border-gray-200 dark:border-gray-800 rounded-xl p-2 space-y-1">
                     {activeCustomers.length === 0 ? (
                       <p className="text-sm text-gray-500 p-2 text-center">No customers available</p>
                     ) : activeCustomers.map((c: any) => (
                       <label key={c.id} className="flex items-center space-x-3 p-2 hover:bg-gray-50 dark:hover:bg-gray-900 rounded-lg cursor-pointer">
                         <input 
                           type="checkbox"
                           checked={applicableCustomerIds.includes(c.id)}
                           onChange={(e) => {
                             if (e.target.checked) setApplicableCustomerIds([...applicableCustomerIds, c.id]);
                             else setApplicableCustomerIds(applicableCustomerIds.filter(id => id !== c.id));
                           }}
                           className="text-blue-600 rounded border-gray-300 w-4 h-4"
                         />
                         <span className="text-sm font-medium text-gray-900 dark:text-white">{c.name} {c.phone ? `(${c.phone})` : ''}</span>
                       </label>
                     ))}
                  </div>
                )}
              </div>

              <div className="border border-gray-200 dark:border-gray-800 rounded-xl px-4 py-3 bg-white dark:bg-gray-950 transition-all">
                <div className="flex items-center space-x-3 cursor-pointer" onClick={() => setIsCoupon(!isCoupon)}>
                  <input
                    type="checkbox"
                    checked={isCoupon}
                    readOnly
                    className="w-5 h-5 text-blue-600 rounded border-gray-300 focus:ring-blue-500 pointer-events-none"
                  />
                  <span className="text-[15px] font-medium text-gray-900 dark:text-white flex-1 select-none">Require Coupon Code</span>
                </div>
                {isCoupon && (
                  <div className="mt-4 pt-4 border-t border-gray-100 dark:border-gray-800 grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-[11px] font-bold text-gray-500 uppercase tracking-widest mb-1.5">Code</label>
                      <input
                        type="text"
                        value={couponCode}
                        onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                        className="w-full px-3 py-2 bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-gray-900 dark:text-white font-medium text-sm uppercase"
                        placeholder="E.G. SAVE20"
                        required={isCoupon}
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-gray-500 uppercase tracking-widest mb-1.5">Usage Limit (Optional)</label>
                      <input
                        type="number"
                        min="1"
                        value={usageLimit}
                        onChange={(e) => setUsageLimit(e.target.value)}
                        className="w-full px-3 py-2 bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-gray-900 dark:text-white font-medium text-sm"
                        placeholder="e.g. 100"
                      />
                    </div>
                  </div>
                )}
              </div>

              <div className="border border-gray-200 dark:border-gray-800 rounded-xl px-4 py-3 bg-white dark:bg-gray-950 transition-all">
                <div className="flex items-center space-x-3 cursor-pointer" onClick={() => setIsTimeBased(!isTimeBased)}>
                  <input
                    type="checkbox"
                    checked={isTimeBased}
                    readOnly
                    className="w-5 h-5 text-blue-600 rounded border-gray-300 focus:ring-blue-500 pointer-events-none"
                  />
                  <span className="text-[15px] font-medium text-gray-900 dark:text-white flex-1 select-none">Time Based (Valid Period)</span>
                </div>
                {isTimeBased && (
                  <div className="mt-4 pt-4 border-t border-gray-100 dark:border-gray-800 grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-[11px] font-bold text-gray-500 uppercase tracking-widest mb-1.5">Start Date</label>
                      <input
                        type="date"
                        value={startDate}
                        onChange={(e) => setStartDate(e.target.value)}
                        className="w-full px-3 py-2 bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-gray-900 dark:text-white font-medium text-sm"
                        required={isTimeBased}
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-gray-500 uppercase tracking-widest mb-1.5">End Date (Optional)</label>
                      <input
                        type="date"
                        value={endDate}
                        onChange={(e) => setEndDate(e.target.value)}
                        className="w-full px-3 py-2 bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-gray-900 dark:text-white font-medium text-sm"
                      />
                    </div>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-500 uppercase tracking-widest mb-2">Min Qty (Optional)</label>
                  <input
                    type="number"
                    min="1"
                    value={minQty}
                    onChange={(e) => setMinQty(e.target.value)}
                    className="w-full px-4 py-3 bg-white dark:bg-gray-950 border border-gray-200 dark:border-gray-800 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none text-gray-900 dark:text-white font-medium"
                    placeholder="e.g. 3"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-500 uppercase tracking-widest mb-2">Min Spend (UGX) (Optional)</label>
                  <input
                    type="number"
                    min="0"
                    value={minSpend}
                    onChange={(e) => setMinSpend(e.target.value)}
                    className="w-full px-4 py-3 bg-white dark:bg-gray-950 border border-gray-200 dark:border-gray-800 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none text-gray-900 dark:text-white font-medium"
                    placeholder="e.g. 50,000"
                  />
                </div>
              </div>

              <div className="flex items-center space-x-3 py-2 cursor-pointer" onClick={() => setIsActive(!isActive)}>
                <input
                  type="checkbox"
                  id="isActive"
                  checked={isActive}
                  readOnly
                  className="w-5 h-5 text-blue-600 rounded border-gray-300 focus:ring-blue-500 pointer-events-none"
                />
                <label className="text-[15px] font-medium text-gray-900 dark:text-white select-none">
                  Active
                </label>
              </div>

              <div className="pt-2 flex gap-3">
                <button
                  type="button"
                  onClick={resetForm}
                  className="flex-1 px-4 py-3.5 bg-gray-50 dark:bg-gray-800 text-gray-700 dark:text-gray-300 font-[600] rounded-xl hover:bg-gray-100 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 px-4 py-3.5 bg-[#1F66FF] text-white font-[600] rounded-xl hover:bg-blue-700 transition-colors shadow-sm"
                >
                  {editingId ? 'Update Discount' : 'Save Discount'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
