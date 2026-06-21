import React, { useState, useMemo, useRef } from 'react';
import { useAppStore, Product } from '../store/useStore';
import { ProductVariant } from '../types';
import { Plus, Search, Edit2, Trash2, Package, AlertTriangle, FileText, FileType2, RotateCw } from 'lucide-react';
import { cn, formatCurrency, formatCurrencyInput, parseCurrencyInput, formatUgandanPhone } from '../lib/utils';
import { useNavigate } from 'react-router-dom';
import { getMaxProductsLimit, getBaseProductsCount } from '../lib/activation';
import { jsPDF } from 'jspdf';
import html2canvas from 'html2canvas';
import { downloadBarcodePDF, printBarcodeLabel, downloadBarcodeWordDoc } from '../lib/barcode';

export function Inventory() {
  const { transactions, products, addProduct, updateProduct, deleteProduct, categories, addCategory, currentBusiness, suppliers, addSupplier, updateSupplier, addDebt } = useAppStore();
  const [searchTerm, setSearchTerm] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [limit, setLimit] = useState(20);
  const navigate = useNavigate();
  
  const [showAddCategory, setShowAddCategory] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');
  
  const activeSuppliers = (suppliers || []).filter(s => s.businessId === currentBusiness?.id && s.isActive !== false);
  
  const handleSaveCategory = () => {
    if (newCategoryName.trim()) {
      addCategory(newCategoryName.trim());
      setNewProduct({ ...newProduct, category: newCategoryName.trim() });
      setNewCategoryName('');
      setShowAddCategory(false);
    }
  };

  const [limitReachedError, setLimitReachedError] = useState(false);
  const [limitValue, setLimitValue] = useState<number>(0);
  const [newProduct, setNewProduct] = useState<Partial<Product>>({
    name: '',
    category: 'General',
    price: 0,
    costPrice: 0,
    stock: 0,
    minStock: 5
  });

  const filteredProducts = [...products].filter(p => {
    // Exclude archived products
    if (p.isArchived) return false;
    // Only show products for current business
    if (currentBusiness && p.businessId !== currentBusiness.id) {
      return false;
    }
    const matchesSearch = p.name.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesSearch;
  }).sort((a, b) => a.name.localeCompare(b.name));

  const { totalCostOfGoods, totalExpectedSales } = useMemo(() => {
    let cost = 0;
    let expectedSales = 0;

    filteredProducts.forEach(p => {
      if ((p as any).variants && (p as any).variants.length > 0) {
        (p as any).variants.forEach((v: any) => {
          const qty = v.quantity || 0;
          const bp = v.buyingPrice || 0;
          const sp = v.sellingPrice || p.price || 0;
          const exps = (v.expenses || []).reduce((s: number, e: any) => s + (e.amount || 0), 0);
          cost += v.accumulatedCost !== undefined ? v.accumulatedCost : ((qty * bp) + exps);
          expectedSales += (qty * sp);
        });
      } else {
        const qty = p.stock || p.quantity || 0;
        const bp = p.costPrice || p.buyingPrice || 0;
        const sp = p.price || p.sellingPrice || 0;
        const exps = ((p as any).expenses || []).reduce((s: number, e: any) => s + (e.amount || 0), 0);
        cost += p.accumulatedCost !== undefined ? p.accumulatedCost : ((qty * bp) + exps);
        expectedSales += (qty * sp);
      }
    });

    return { totalCostOfGoods: cost, totalExpectedSales: expectedSales };
  }, [filteredProducts]);

  const [hasManyCategories, setHasManyCategories] = useState(false);
  const [showExpenseForm, setShowExpenseForm] = useState(false);
  const [expenseName, setExpenseName] = useState('');
  const [expenseAmount, setExpenseAmount] = useState('');
  const [expenses, setExpenses] = useState<{name: string, amount: number}[]>([]);

  const [buyingPrice, setBuyingPrice] = useState('');
  const [expenseAtQty, setExpenseAtQty] = useState('');
  const [profitInput, setProfitInput] = useState('');
  const [profitMarginInput, setProfitMarginInput] = useState('');
  const [lastEditedProfit, setLastEditedProfit] = useState<'amount'|'margin'>('margin');
  const [paymentMethod, setPaymentMethod] = useState<'cash'|'credit'>('cash');
  const [autoCalcSP, setAutoCalcSP] = useState(true);
  const [manualSellingPrice, setManualSellingPrice] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [variants, setVariants] = useState<ProductVariant[]>([]);
  const [variantName, setVariantName] = useState('');

  const [amountPaid, setAmountPaid] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [supplierId, setSupplierId] = useState('new');
  const [supplierName, setSupplierName] = useState('');
  const [supplierPhone, setSupplierPhone] = useState('');
  const [supplierEmail, setSupplierEmail] = useState('');

  const handleOpenAddModal = () => {
    setLimitReachedError(false);
    setEditingId(null);
    setNewProduct({
      name: '',
      category: 'General',
      price: 0,
      costPrice: 0,
      stock: 0,
      minStock: 5,
      barcode: ''
    });
    setBuyingPrice('');
    setExpenses([]);
    setExpenseAtQty('');
    setManualSellingPrice('');
    setAutoCalcSP(true);
    setProfitInput('');
    setProfitMarginInput('');
    setVariants([]);
    setVariantName('');
    setHasManyCategories(false);
    setIsModalOpen(true);
  };

  const handleEditClick = (p: Product) => {
    setLimitReachedError(false);
    setEditingId(p.id);
    setNewProduct(p);
    setBuyingPrice(p.costPrice?.toString() || '');
    setExpenses(p.expenses || []);
    setManualSellingPrice(p.price?.toString() || '');
    setAutoCalcSP(false);
    setVariants(p.variants || []);
    setVariantName('');
    setHasManyCategories(!!(p.variants && p.variants.length > 0));
    setPaymentMethod('cash');
    setAmountPaid('');
    setSupplierId('new');
    setSupplierName('');
    setSupplierPhone('');
    setSupplierEmail('');
    setIsModalOpen(true);
  };

  const handleAddExpense = () => {
    if (expenseName && expenseAmount) {
      setExpenses([...expenses, { name: expenseName, amount: parseCurrencyInput(expenseAmount) }]);
      setExpenseName('');
      setExpenseAmount('');
      setShowExpenseForm(false);
    }
  };

  const handleRemoveExpense = (index: number) => {
    setExpenses(expenses.filter((_, i) => i !== index));
  };

  const generateAutoSku = () => {
    // Generate a unique 13-digit barcode
    let sku = '';
    for (let i = 0; i < 13; i++) {
      if (i === 0) {
        sku += Math.floor(Math.random() * 9) + 1; // 1-9 to avoid leading zero
      } else {
        sku += Math.floor(Math.random() * 10); // 0-9
      }
    }
    setNewProduct({...newProduct, barcode: sku});
  };

  const handleDownloadBarcodePDF = async () => {
    if (!newProduct.barcode) {
      alert("Please generate or enter a Barcode first.");
      return;
    }
    await downloadBarcodePDF(
      newProduct.barcode, 
      newProduct.name || 'Unknown Product', 
      currentBusiness?.name || 'My Business', 
      currentBusiness?.location || '', 
      currentBusiness?.phone || '',
      currentBusiness?.logo
    );
  };

  const handleDownloadBarcodeWord = async () => {
    if (!newProduct.barcode) {
      alert("Please generate or enter a Barcode first.");
      return;
    }
    await downloadBarcodeWordDoc(
      newProduct.barcode, 
      newProduct.name || 'Unknown Product', 
      currentBusiness?.name || 'My Business', 
      currentBusiness?.location || '', 
      currentBusiness?.phone || '',
      currentBusiness?.logo
    );
  };

  const handlePrintBarcode = async () => {
    if (!newProduct.barcode) {
      alert("Please generate or enter a Barcode first.");
      return;
    }
    await printBarcodeLabel(
      newProduct.barcode, 
      newProduct.name || 'Unknown Product', 
      currentBusiness?.name || 'My Business', 
      currentBusiness?.location || '', 
      currentBusiness?.phone || '',
      currentBusiness?.logo
    );
  };

  const qty = newProduct.stock || 0;
  const effectiveQty = qty > 0 ? qty : 1;
  const unitBP = parseCurrencyInput(buyingPrice) || 0;
  const totalCost = unitBP * effectiveQty;

  const handleAmountPaidChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    let val = parseCurrencyInput(e.target.value) || 0;
    if (val > totalCost) {
      val = totalCost;
    }
    setAmountPaid(val === 0 && e.target.value === '' ? '' : formatCurrencyInput(val));
  };

  
  const totalPrdtExp = expenses.reduce((sum, e) => sum + e.amount, 0);
  const unitExp = qty > 0 ? totalPrdtExp / qty : totalPrdtExp;
  
  const cogs = totalCost + totalPrdtExp;

  let expectedProfitAmount = 0;
  let marginPct = 0;

  if (lastEditedProfit === 'margin') {
    marginPct = parseCurrencyInput(profitMarginInput) || 0;
    expectedProfitAmount = (marginPct / 100) * cogs;
  } else {
    expectedProfitAmount = parseCurrencyInput(profitInput) || 0;
    marginPct = cogs > 0 ? (expectedProfitAmount / cogs) * 100 : 0;
  }

  let finalSellingPriceUnit = 0;

  if (autoCalcSP) {
    const totalRev = cogs + expectedProfitAmount;
    finalSellingPriceUnit = totalRev / effectiveQty;
  } else {
    finalSellingPriceUnit = parseCurrencyInput(manualSellingPrice) || 0;
    const totalRev = finalSellingPriceUnit * effectiveQty;
    expectedProfitAmount = totalRev - cogs;
    marginPct = cogs > 0 ? (expectedProfitAmount / cogs) * 100 : 0;
  }

  let displayProfitAmount = expectedProfitAmount;
  let displayMarginPct = marginPct;

  if (!autoCalcSP) {
    const totalRev = finalSellingPriceUnit * effectiveQty;
    displayProfitAmount = totalRev - cogs;
    displayMarginPct = cogs > 0 ? (displayProfitAmount / cogs) * 100 : 0;
  }

  const handleAddVariant = () => {
    if (!variantName) return;
    setVariants([...variants, {
      id: Math.random().toString(),
      name: variantName,
      quantity: newProduct.stock || 0,
      buyingPrice: parseCurrencyInput(buyingPrice) || 0,
      sellingPrice: finalSellingPriceUnit,
      lowStockThreshold: newProduct.minStock || 5,
      expenses
    }]);

    setVariantName('');
    setNewProduct({...newProduct, stock: 0, minStock: 5});
    setBuyingPrice('');
    setExpenses([]);
    setProfitInput('');
    setProfitMarginInput('');
    setManualSellingPrice('');
    setAutoCalcSP(true);
  };

  const handleRemoveVariant = (id: string) => {
    setVariants(variants.filter(v => v.id !== id));
  };

  const handleEditVariant = (v: ProductVariant) => {
    setVariantName(v.name);
    setNewProduct({...newProduct, stock: v.quantity, minStock: v.lowStockThreshold});
    setBuyingPrice(v.buyingPrice.toString());
    setExpenses(v.expenses || []);
    setAutoCalcSP(false);
    setManualSellingPrice(v.sellingPrice.toString());
    
    // Reverse engineer profit for editing
    const totalPrdtExp = (v.expenses || []).reduce((sum, e) => sum + e.amount, 0);
    const unitExp = v.quantity > 0 ? totalPrdtExp / v.quantity : totalPrdtExp;
    const cogs = v.buyingPrice + totalPrdtExp;
    const totalRev = v.sellingPrice * v.quantity;
    const expectedProfitAmount = totalRev - cogs;
    
    setProfitInput(expectedProfitAmount.toFixed(2));
    setProfitMarginInput('');
    setLastEditedProfit('amount');
    
    setVariants(variants.filter(item => item.id !== v.id));
  };

  const handleAddProduct = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newProduct.name) return;
    
    let productData: any = {
      ...newProduct as Omit<Product, 'id' | 'businessId'>,
      paymentMethod
    };

    if (hasManyCategories) {
      let finalVariants = [...variants];
      if (variantName.trim() !== '') {
        const vQty = newProduct.stock || 0;
        const vBP = parseCurrencyInput(buyingPrice) || 0;
        const vExps = expenses.reduce((sum, e) => sum + e.amount, 0);
        finalVariants.push({
          id: Math.random().toString(),
          name: variantName,
          quantity: vQty,
          buyingPrice: vBP,
          sellingPrice: finalSellingPriceUnit,
          lowStockThreshold: newProduct.minStock || 5,
          expenses,
          accumulatedCost: (vQty * vBP) + vExps
        });
      }

      const totalStock = finalVariants.reduce((sum, v) => sum + v.quantity, 0);
      productData = {
        ...productData,
        stock: totalStock,
        variants: finalVariants,
      };
    } else {
      productData = {
        ...productData,
        costPrice: unitBP,
        expenseAmount: unitExp,
        price: finalSellingPriceUnit,
        expenses,
        variants: [],
        accumulatedCost: cogs
      };
    }

    if (editingId) {
      updateProduct(editingId, productData);
    } else {
      const maxLimit = getMaxProductsLimit();
      const baseCount = getBaseProductsCount();
      const currentProductsCount = products.filter(p => !p.isArchived && p.businessId === currentBusiness?.id).length;
      if (currentProductsCount - baseCount >= maxLimit) {
        setLimitReachedError(true);
        // Alert is removed in favor of inline error message, but we could also pass the limit to state
        setLimitValue(maxLimit);
        return;
      }
      setLimitReachedError(false);
      addProduct(productData);
    }

    if (paymentMethod === 'credit') {
      const paid = parseCurrencyInput(amountPaid) || 0;
      const totalCostVal = totalCost || 0;
      const owed = totalCostVal - paid;
      
      let finalSupplierId = supplierId;
      if (supplierId === 'new') {
        if (supplierName.trim() && currentBusiness) {
           const formattedPhone = formatUgandanPhone(supplierPhone.trim());
           finalSupplierId = addSupplier({
              name: supplierName.trim(),
              phone: formattedPhone,
              email: supplierEmail,
              isActive: true,
              suppliedProducts: [productData.name]
           });
        }
      } else if (supplierId && finalSupplierId !== 'new') {
         // Update existing supplier's products
         const suppliersFromStore = useAppStore.getState().suppliers || [];
         const existingSupplier = suppliersFromStore.find(s => s.id === finalSupplierId);
         if (existingSupplier) {
            const currentSupplied = existingSupplier.suppliedProducts || [];
            if (!currentSupplied.includes(productData.name)) {
               updateSupplier(finalSupplierId, {
                  suppliedProducts: [...currentSupplied, productData.name]
               });
            }
         }
      }

      // We record a debt if owed > 0 (even on edit, since paymentMethod resets to cash on open)
      if (owed > 0 && currentBusiness) {
         const formattedPhone = formatUgandanPhone(supplierPhone.trim());
         addDebt({
           name: supplierName.trim() || activeSuppliers.find(s => s.id === finalSupplierId)?.name || 'Supplier',
           customerName: supplierName.trim() || activeSuppliers.find(s => s.id === finalSupplierId)?.name || 'Supplier',
           phone: formattedPhone || activeSuppliers.find(s => s.id === finalSupplierId)?.phone,
           email: supplierEmail.trim() || activeSuppliers.find(s => s.id === finalSupplierId)?.email,
           type: 'supplier',
           amount: owed,
           totalCost: totalCostVal,
           status: 'unpaid',
           date: new Date().toISOString(),
           dueDate: dueDate || undefined,
           product: productData.name,
           quantity: effectiveQty
         });
      }
    }
    
    alert(editingId ? 'Product updated successfully' : 'Product and supplier saved successfully');
    setIsModalOpen(false);
    setEditingId(null);
    setNewProduct({
      name: '',
      category: 'General',
      price: 0,
      costPrice: 0,
      stock: 0,
      minStock: 5,
      barcode: ''
    });
    setExpenses([]);
    setExpenseAtQty('');
    setSupplierId('new');
    setSupplierName('');
    setSupplierPhone('');
    setSupplierEmail('');
    setAmountPaid('');
    setDueDate('');
    setPaymentMethod('cash');
    setHasManyCategories(false);
    setBuyingPrice('');
    setExpenseAtQty('');
    setProfitInput('');
    setProfitMarginInput('');
    setManualSellingPrice('');
    setAutoCalcSP(true);
    setLastEditedProfit('margin');
    setPaymentMethod('cash');
    setEditingId(null);
  };

  return (
    <div className="space-y-5 pb-32 animate-in fade-in zoom-in-95 duration-200">
      {/* Segmented Control */}
      <div className="flex bg-gray-100 dark:bg-gray-800/80 p-1.5 rounded-2xl shadow-inner">
        <button className="flex-1 bg-white dark:bg-gray-900 text-blue-600 dark:text-blue-400 py-2.5 rounded-xl font-bold text-sm shadow-sm transition-all text-center">
          Products
        </button>
        <button 
          onClick={() => navigate('/suppliers')}
          className="flex-1 text-gray-500 dark:text-gray-400 py-2.5 rounded-xl font-semibold text-sm hover:text-gray-700 dark:hover:text-gray-300 transition-colors text-center"
        >
          Suppliers
        </button>
        <button 
          onClick={() => navigate('/debts')}
          className="flex-1 text-gray-500 dark:text-gray-400 py-2.5 rounded-xl font-semibold text-sm hover:text-gray-700 dark:hover:text-gray-300 transition-colors text-center"
        >
          Debts
        </button>
      </div>

      {/* Search Bar */}
      <div className="flex items-center gap-3">
        <span className="text-xs font-bold text-gray-500 dark:text-gray-400 tracking-widest uppercase">PRODUCTS</span>
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
          <input 
            type="text" 
            placeholder="Search products by name"
            className="w-full pl-10 pr-4 py-3 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl focus:ring-2 focus:ring-blue-500 text-sm outline-none dark:text-white transition-all shadow-sm placeholder:text-gray-400"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
      </div>

      {/* Stats Banners */}
      <div className="space-y-2.5">
        <div className="bg-purple-50 dark:bg-purple-900/20 text-purple-700 dark:text-purple-400 px-4 py-3 rounded-xl text-xs sm:text-sm font-bold flex justify-between items-center tracking-tight border border-purple-100/50 dark:border-purple-800/30">
          <span>Total Costs of Goods:</span>
          <span>{formatCurrency(totalCostOfGoods)}</span>
        </div>
        <div className="bg-[#eefcf2] dark:bg-green-900/20 text-[#15803d] dark:text-green-400 px-4 py-3 rounded-xl text-xs sm:text-sm font-bold flex justify-between items-center tracking-tight border border-green-100/50 dark:border-green-800/30">
          <span>Goods available for sale:</span>
          <span>{formatCurrency(totalExpectedSales)}</span>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="space-y-3">
        <button 
           onClick={handleOpenAddModal}
           className="w-full flex items-center justify-center gap-2 bg-blue-600/90 hover:bg-blue-600 text-white py-3.5 rounded-2xl text-[15px] font-bold transition-all shadow-lg shadow-blue-500/20 active:scale-[0.98]">
          <Plus size={20} strokeWidth={2.5} />
          Add Product
        </button>
      </div>

      {/* Product List or Form */}
      {isModalOpen ? (
        <div className="bg-white dark:bg-gray-900 rounded-[1.25rem] p-5 shadow-sm border border-gray-100 dark:border-gray-800 animate-in fade-in zoom-in-95 duration-200 mt-6">
          <form 
            onSubmit={handleAddProduct} 
            className="space-y-4 pb-32"
            onFocusCapture={(e) => {
              if (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT' || e.target.tagName === 'TEXTAREA') {
                setTimeout(() => {
                  e.target.scrollIntoView({ behavior: 'smooth', block: 'center' });
                }, 400);
              }
            }}
          >
            {/* Product Name */}
            <div>
              <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-widest mb-2">NAME</label>
              <input 
                type="text" 
                required
                autoFocus={true}
                placeholder="e.g. Ggg"
                className="w-full px-4 py-3 border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-950 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none transition-shadow text-gray-900 dark:text-white"
                value={newProduct.name || ''}
                onChange={e => setNewProduct({...newProduct, name: e.target.value})}
              />
            </div>

            {/* Barcode / SKU field */}
            <div>
              <div className="flex justify-between items-center mb-2">
                <label className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-widest">BAR CODE</label>
                <div className="flex gap-2">
                  <button 
                    type="button" 
                    onClick={generateAutoSku}
                    className="text-xs font-bold text-blue-600 dark:text-blue-400 hover:text-blue-700 transition-colors"
                  >
                    Auto Generate
                  </button>
                  {newProduct.barcode && (
                    <>
                      <button 
                        type="button" 
                        onClick={handlePrintBarcode}
                        className="text-xs font-bold text-gray-600 dark:text-gray-400 hover:text-gray-900 transition-colors mr-1"
                      >
                        Print Label
                      </button>
                      <button 
                        type="button" 
                        onClick={handleDownloadBarcodeWord}
                        className="text-xs font-bold text-emerald-600 dark:text-emerald-400 hover:text-emerald-700 transition-colors flex items-center gap-1"
                      >
                        <FileType2 className="w-3 h-3" />
                        DOC
                      </button>
                      <button 
                        type="button" 
                        onClick={handleDownloadBarcodePDF}
                        className="text-xs font-bold text-red-600 dark:text-red-400 hover:text-red-700 transition-colors flex items-center gap-1"
                      >
                        <FileText className="w-3 h-3" />
                        PDF
                      </button>
                    </>
                  )}
                </div>
              </div>
              <input 
                type="text" 
                placeholder="Scanner input or auto-generate"
                className="w-full px-4 py-3 border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-950 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none transition-shadow text-gray-900 dark:text-white font-mono"
                value={newProduct.barcode || ''}
                onChange={e => setNewProduct({...newProduct, barcode: e.target.value})}
              />
            </div>

            <div>
              <div className="flex justify-between items-center mb-2">
                <label className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-widest">CATEGORY</label>
                <button 
                  type="button" 
                  onClick={() => setShowAddCategory(!showAddCategory)}
                  className="text-xs font-bold text-blue-600 dark:text-blue-400 hover:text-blue-700 transition-colors"
                >
                  {showAddCategory ? "Cancel" : "+ Add New Category"}
                </button>
              </div>
              
              {showAddCategory ? (
                <div className="flex gap-2">
                  <input 
                    type="text" 
                    placeholder="New category name"
                    className="flex-1 px-4 py-3 border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-950 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none transition-shadow text-gray-900 dark:text-white"
                    value={newCategoryName}
                    onChange={e => setNewCategoryName(e.target.value)}
                  />
                  <button 
                    type="button"
                    onClick={handleSaveCategory}
                    className="px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl transition-colors shadow-sm"
                  >
                    Save
                  </button>
                </div>
              ) : (
                <select 
                  className="w-full px-4 py-3 border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-950 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none transition-shadow text-gray-900 dark:text-white"
                  value={newProduct.category || ''}
                  onChange={e => setNewProduct({...newProduct, category: e.target.value})}
                >
                  <option value="" disabled>Select a category</option>
                  {categories.map(c => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              )}
            </div>

            {/* Has many categories */}
            <label className="flex items-center gap-3 py-2 cursor-pointer group">
              <input 
                type="checkbox" 
                className="w-5 h-5 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                checked={hasManyCategories}
                onChange={(e) => setHasManyCategories(e.target.checked)}
              />
              <span className="text-[15px] text-gray-700 dark:text-gray-300">This product has different categories</span>
            </label>

            {hasManyCategories && variants.length > 0 && (
              <div className="space-y-3 mb-4">
                <h4 className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-widest">Added Categories ({variants.length})</h4>
                {variants.map(v => (
                  <div key={v.id} className="flex justify-between items-center bg-gray-50 dark:bg-gray-800 p-3 rounded-xl border border-gray-200 dark:border-gray-700">
                    <div>
                      <div className="font-bold text-gray-900 dark:text-white">{v.name}</div>
                      <div className="text-xs text-gray-500">Qty: {v.quantity} | Price: {formatCurrency(v.sellingPrice)}</div>
                    </div>
                    <div className="flex items-center gap-1">
                      <button type="button" onClick={() => handleEditVariant(v)} className="text-blue-500 hover:bg-blue-50 dark:hover:bg-blue-900/20 p-2 rounded-lg">
                        <Edit2 size={16} />
                      </button>
                      <button type="button" onClick={() => handleRemoveVariant(v.id)} className="text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 p-2 rounded-lg">
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {hasManyCategories && (
              <div>
                <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-widest mb-2">CATEGORY NAME</label>
                <input 
                  type="text" 
                  placeholder="e.g. Size M, Red"
                  className="w-full px-4 py-3 border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-950 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none transition-shadow text-gray-900 dark:text-white"
                  value={variantName}
                  onChange={e => setVariantName(e.target.value)}
                />
              </div>
            )}

            {/* Quantity and Low Stock */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-widest mb-2">Quantity</label>
                <input 
                  type="text" 
                  inputMode="decimal"
                  pattern="[0-9.,]*"
                  placeholder="0"
                  className="w-full px-4 py-3 border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-950 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none transition-shadow text-gray-900 dark:text-white font-mono"
                  value={newProduct.stock === 0 ? '' : formatCurrencyInput(newProduct.stock || 0)}
                  onChange={e => setNewProduct({...newProduct, stock: parseCurrencyInput(e.target.value)})}
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-widest mb-2">Low Stock Field</label>
                <input 
                  type="text" 
                  placeholder="5"
                  className="w-full px-4 py-3 border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-950 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none transition-shadow text-gray-900 dark:text-white font-mono"
                  value={newProduct.minStock === 0 ? '' : formatCurrencyInput(newProduct.minStock || 0)}
                  onChange={e => setNewProduct({...newProduct, minStock: parseCurrencyInput(e.target.value)})}
                />
              </div>
            </div>

            {/* Buying Price & Total Cost */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-widest mb-2">BUYING PRICE @ QTY</label>
                <input 
                  type="text" 
                  inputMode="decimal"
                  pattern="[0-9.,]*"
                  className="w-full px-4 py-3 border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-950 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none transition-shadow text-gray-900 dark:text-white"
                  value={formatCurrencyInput(buyingPrice)}
                  onChange={e => setBuyingPrice(e.target.value)}
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-widest mb-2">TOTAL COST</label>
                <div className="w-full px-4 py-3 border border-gray-100 dark:border-gray-800 bg-gray-50 dark:bg-gray-900/50 rounded-xl text-gray-900 dark:text-gray-300 font-medium">
                  {totalCost.toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2})}
                </div>
              </div>
            </div>

            {/* Expenses @ Qty & Total Prdt Expenses */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-widest mb-2">EXPENSES @ QTY</label>
                <div className="w-full px-4 py-3 border border-gray-100 dark:border-gray-800 bg-gray-50 dark:bg-gray-900/50 rounded-xl text-gray-900 dark:text-gray-300 font-medium">
                  {unitExp.toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2})}
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-widest mb-2">TOTAL PRDT EXPENSES</label>
                <div className="w-full px-4 py-3 border border-gray-100 dark:border-gray-800 bg-gray-50 dark:bg-gray-900/50 rounded-xl text-gray-900 dark:text-gray-300 font-medium">
                  {totalPrdtExp.toLocaleString()}
                </div>
              </div>
            </div>

            {/* COG */}
            <div>
              <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-widest mb-2">COST OF GOOD(COG)</label>
              <div className="w-full px-4 py-4 border border-gray-200 dark:border-gray-700 bg-gray-200/50 dark:bg-gray-800 rounded-xl text-gray-900 dark:text-white font-medium text-lg">
                {cogs.toLocaleString()}
              </div>
            </div>

            {/* Other Expenses */}
            <div>
              <div className="flex justify-between items-center mb-2">
                <label className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-widest">OTHER EXPENSES</label>
                <button 
                  type="button" 
                  onClick={() => setShowExpenseForm(!showExpenseForm)}
                  className="text-sm font-semibold text-blue-600 dark:text-blue-400"
                >
                  + Add Expense
                </button>
              </div>
              
              {showExpenseForm && (
                <div className="flex gap-2 items-center bg-white dark:bg-gray-800 p-2 rounded-lg border border-gray-200 dark:border-gray-700 mb-2 w-full overflow-hidden">
                  <input 
                    type="text" placeholder="Expense name" 
                    className="flex-1 min-w-0 px-2 py-2 bg-transparent text-sm outline-none dark:text-white"
                    value={expenseName} onChange={e => setExpenseName(e.target.value)}
                  />
                  <input 
                    type="text" placeholder="Amount" 
                    className="w-20 px-2 py-2 bg-transparent text-sm outline-none dark:text-white font-mono"
                    value={formatCurrencyInput(expenseAmount)} onChange={e => setExpenseAmount(e.target.value)}
                  />
                  <button type="button" onClick={handleAddExpense} className="px-3 py-2 bg-gray-900 dark:bg-white text-white dark:text-gray-900 rounded-md text-sm font-bold whitespace-nowrap shrink-0">Add</button>
                </div>
              )}

              {expenses.length > 0 && (
                <div className="space-y-2 mb-4">
                  {expenses.map((exp, i) => (
                    <div key={i} className="flex justify-between items-center text-sm py-2 px-3 bg-white dark:bg-gray-950 rounded-xl border border-gray-100 dark:border-gray-800">
                      <span className="text-gray-700 dark:text-gray-300 font-medium">{exp.name}</span>
                      <div className="flex items-center gap-3">
                        <span className="font-mono font-bold">{formatCurrency(exp.amount)}</span>
                        <button type="button" onClick={() => handleRemoveExpense(i)} className="text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 p-1 rounded">
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Expected Profit & Margin */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-widest mb-2">EXPECTED PROFIT</label>
                <input 
                  type="text" 
                  inputMode="decimal"
                  placeholder={lastEditedProfit === 'margin' && autoCalcSP && profitMarginInput ? formatCurrencyInput(displayProfitAmount.toFixed(2)) : "0.00"}
                  readOnly={!autoCalcSP}
                  className={cn("w-full px-4 py-3 border border-gray-200 dark:border-gray-700 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none transition-shadow font-medium", !autoCalcSP ? "bg-gray-50 text-gray-500 dark:bg-gray-900/50 dark:text-gray-400" : "bg-white text-gray-900 dark:bg-gray-950 dark:text-white")}
                  value={!autoCalcSP ? formatCurrencyInput(displayProfitAmount.toFixed(2)) : formatCurrencyInput(profitInput)}
                  onChange={e => {
                    setProfitInput(e.target.value);
                    setProfitMarginInput('');
                    setLastEditedProfit('amount');
                  }}
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-widest mb-2">PROFIT MARGIN (%)</label>
                <input 
                  type="text" 
                  inputMode="decimal"
                  placeholder={lastEditedProfit === 'amount' && autoCalcSP && profitInput ? formatCurrencyInput(displayMarginPct.toFixed(2)) : "e.g., 20"}
                  readOnly={!autoCalcSP}
                  className={cn("w-full px-4 py-3 border border-gray-200 dark:border-gray-700 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none transition-shadow font-medium", !autoCalcSP ? "bg-gray-50 text-gray-500 dark:bg-gray-900/50 dark:text-gray-400" : "bg-white text-gray-900 dark:bg-gray-950 dark:text-white")}
                  value={!autoCalcSP ? formatCurrencyInput(displayMarginPct.toFixed(2)) : formatCurrencyInput(profitMarginInput)}
                  onChange={e => {
                    setProfitMarginInput(e.target.value);
                    setProfitInput('');
                    setLastEditedProfit('margin');
                  }}
                />
              </div>
            </div>

            <hr className="border-gray-100 dark:border-gray-800 my-2" />

            {/* Payment Method */}
            <div>
              <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-widest mb-3">PAYMENT METHOD</label>
              <div className="flex flex-wrap items-center gap-6">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="radio" name="paymentMethod" value="cash" checked={paymentMethod === 'cash'} onChange={() => setPaymentMethod('cash')} className="w-5 h-5 text-blue-600 focus:ring-blue-500 border-gray-300" />
                  <span className="text-[15px] font-medium text-gray-900 dark:text-gray-200">Cash (Paid in full)</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="radio" name="paymentMethod" value="credit" checked={paymentMethod === 'credit'} onChange={() => setPaymentMethod('credit')} className="w-5 h-5 text-blue-600 focus:ring-blue-500 border-gray-300" />
                  <span className="text-[15px] font-medium text-gray-900 dark:text-gray-200">Credit (Owe Supplier)</span>
                </label>
              </div>
            </div>

            {paymentMethod === 'credit' && (
              <div className="bg-gray-50 dark:bg-gray-900/50 p-5 rounded-2xl border border-gray-100 dark:border-gray-800 space-y-4">
                <h4 className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-widest">CREDIT PURCHASE DETAILS</h4>
                
                <div>
                  <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-widest mb-2">AMOUNT PAID (DEPOSIT)</label>
                  <input 
                    type="text" 
                    placeholder="0.00"
                    inputMode="decimal"
                    pattern="[0-9.,]*"
                    className="w-full px-4 py-3 border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-950 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none transition-shadow text-gray-900 dark:text-white"
                    value={amountPaid}
                    onChange={handleAmountPaidChange}
                  />
                  <p className="text-[11px] text-gray-500 mt-1">Leave empty if no deposit was paid</p>
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-widest mb-2">DUE DATE</label>
                  <input 
                    type="date" 
                    min={new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().split('T')[0]}
                    className="w-full px-4 py-3 border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-950 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none transition-shadow text-gray-900 dark:text-white"
                    value={dueDate}
                    onChange={e => setDueDate(e.target.value)}
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-widest mb-2">SELECT SUPPLIER</label>
                  <select 
                    className="w-full px-4 py-3 border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-950 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none transition-shadow text-gray-900 dark:text-white"
                    value={supplierId}
                    onChange={e => setSupplierId(e.target.value)}
                  >
                    <option value="new">+ Add New Supplier</option>
                    {activeSuppliers.map(s => (
                      <option key={s.id} value={s.id}>{s.name} {s.phone ? `(${s.phone})` : ''}</option>
                    ))}
                  </select>
                </div>

                {supplierId === 'new' && (
                  <div className="space-y-4 pt-4 border-t border-gray-200 dark:border-gray-700">
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-widest mb-2">SUPPLIER NAME *</label>
                        <input 
                          type="text" 
                          placeholder="Supplier Name"
                          className="w-full px-4 py-3 border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-950 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none transition-shadow text-gray-900 dark:text-white"
                          value={supplierName}
                          onChange={e => setSupplierName(e.target.value)}
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-widest mb-2">SUPPLIER PHONE</label>
                        <input 
                          type="tel" 
                          inputMode="numeric"
                          placeholder="e.g. 0785..."
                          className="w-full px-4 py-3 border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-950 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none transition-shadow text-gray-900 dark:text-white"
                          value={supplierPhone}
                          onChange={e => {
                            const val = e.target.value.replace(/\D/g, '');
                            if (val.length <= 10) setSupplierPhone(val);
                          }}
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-widest mb-2">SUPPLIER EMAIL</label>
                      <input 
                        type="email" 
                        placeholder="Email address (optional)"
                        className="w-full px-4 py-3 border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-950 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none transition-shadow text-gray-900 dark:text-white"
                        value={supplierEmail}
                        onChange={e => setSupplierEmail(e.target.value)}
                      />
                    </div>
                  </div>
                )}
              </div>
            )}

            <div>
              <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-widest mb-2">PRODUCT EXPIRY DATE (OPTIONAL)</label>
              <input 
                type="date" 
                min={new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().split('T')[0]}
                className="w-full px-4 py-3 border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-950 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none transition-shadow text-gray-900 dark:text-white"
                value={newProduct.expiryDate || ''}
                onChange={e => setNewProduct({...newProduct, expiryDate: e.target.value})}
              />
            </div>

            <hr className="border-gray-100 dark:border-gray-800 my-2" />

            {/* Selling Price */}
            <div>
              <div className="flex justify-between items-center mb-3">
                <label className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-widest">SELLING PRICE</label>
                <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400">
                  Auto-calculate
                  <button 
                    type="button"
                    onClick={() => setAutoCalcSP(!autoCalcSP)}
                    className={cn(
                      "w-11 h-6 rounded-full transition-colors relative", 
                      autoCalcSP ? "bg-blue-600" : "bg-gray-300 dark:bg-gray-600"
                    )}
                  >
                    <div className={cn("absolute top-1 left-1 w-4 h-4 rounded-full bg-white transition-transform", autoCalcSP && "transform translate-x-5")} />
                  </button>
                </div>
              </div>
              {autoCalcSP ? (
                <div className="w-full px-4 py-4 border border-gray-100 dark:border-gray-800 bg-gray-50 dark:bg-gray-900/50 rounded-xl text-gray-900 dark:text-white font-medium text-lg">
                  {formatCurrency(finalSellingPriceUnit)}
                </div>
              ) : (
                <input 
                  type="text" 
                  placeholder="Enter selling price"
                  className="w-full px-4 py-4 border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-950 rounded-xl shadow-sm focus:ring-2 focus:ring-blue-500 outline-none transition-shadow text-gray-900 dark:text-white font-medium text-lg"
                  value={formatCurrencyInput(manualSellingPrice)}
                  onChange={e => setManualSellingPrice(e.target.value)}
                />
              )}
            </div>

            {hasManyCategories && (
              <div className="pt-2">
                <button 
                  type="button" 
                  onClick={handleAddVariant}
                  className="w-full bg-indigo-50 dark:bg-indigo-900/20 text-indigo-600 dark:text-indigo-400 font-bold py-3.5 rounded-xl border border-indigo-200 dark:border-indigo-800 hover:bg-indigo-100 dark:hover:bg-indigo-900/40 transition-colors"
                >
                  + Add This Category
                </button>
              </div>
            )}

            <div className="pt-4 flex gap-3">
              <button 
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="flex-1 bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 font-bold py-3.5 rounded-xl hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors"
              >
                Cancel
              </button>
              <button 
                type="submit"
                className="flex-1 bg-blue-600 text-white font-bold py-3.5 rounded-xl hover:bg-blue-700 transition-colors shadow-lg shadow-blue-600/20"
              >
                {editingId ? "Update Product" : "Save Product"}
              </button>
            </div>
            
            {limitReachedError && (
              <div className="mt-4 p-3 bg-red-50 border border-red-200 rounded-xl flex items-start gap-2">
                <AlertTriangle size={18} className="text-red-500 mt-0.5 shrink-0" />
                <p className="text-xs font-semibold text-red-600 leading-relaxed">
                  Please you have reached your product limit of {limitValue}. Upgrade plan to add more products.
                </p>
              </div>
            )}
          </form>
        </div>
      ) : (
        <div className="space-y-4 pt-2">
          {filteredProducts.slice(0, limit).map(p => (
            <div key={p.id} className="bg-white dark:bg-gray-900 rounded-[1.25rem] p-5 shadow-sm border border-gray-100 dark:border-gray-800 flex flex-col transition-all hover:shadow-md">
              <div className="flex justify-between items-start mb-1">
                <div className="flex gap-3 items-center flex-wrap">
                  <h3 className="font-bold text-[17px] text-gray-900 dark:text-white mb-1">{p.name}</h3>
                  {p.barcode && (
                    <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-bold tracking-wide bg-gray-100 text-gray-600 border border-gray-200">
                      Barcode: {p.barcode}
                    </span>
                  )}
                  {p.paymentMethod === 'credit' && (
                    <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-bold tracking-wide bg-blue-50 text-blue-600 border border-blue-100">Credit</span>
                  )}
                  {p.paymentMethod === 'cash' && (
                    <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-bold tracking-wide bg-emerald-50 text-emerald-600 border border-emerald-100">Cash</span>
                  )}
                  {(p.stock || 0) <= (p.minStock || 0) && (
                    <span className="inline-flex items-center gap-1.5 bg-[#fff8e6] dark:bg-orange-900/20 text-[#d97706] dark:text-orange-400 px-2 py-1 rounded-md text-[10px] font-bold tracking-wide border border-orange-200/50">
                      <AlertTriangle size={12} strokeWidth={2.5} />
                      Low Stock
                    </span>
                  )}
                </div>

                <div className="text-right flex flex-col items-end">
                  <div className="font-bold text-[15px] leading-tight text-gray-900 dark:text-white">
                    {p.variants && p.variants.length > 0 ? "Select category" : formatCurrency(p.price || 0)}
                  </div>
                  <div className="text-[10px] text-gray-400 dark:text-gray-500 tracking-[0.1em] font-bold mt-1">
                    PRICE
                  </div>
                </div>
              </div>
              
              <div className="flex items-center gap-1 mb-4">
                  <span className="text-[13px] text-gray-500 dark:text-gray-400">Stock:</span>
                  <strong className="text-[15px] text-gray-900 dark:text-white">{p.stock || 0}</strong>
              </div>

              {p.variants && p.variants.length > 0 && (
                <div className="mb-4">
                  <div className="text-[11px] font-bold text-gray-500 uppercase tracking-wider mb-2">Categories</div>
                  <div className="flex flex-wrap gap-2">
                    {p.variants.map(v => (
                      <span key={v.id} className="inline-flex items-center gap-1 bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 px-2 py-1 rounded text-xs font-medium border border-gray-200 dark:border-gray-700">
                        {v.name}
                        <span className="text-gray-400 ml-1">({v.quantity})</span>
                      </span>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex justify-end gap-3 mt-1">
                <button className="p-2.5 bg-gray-50 dark:bg-gray-800 hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-600 dark:text-gray-300 rounded-xl transition-colors border border-gray-200/60 dark:border-gray-700">
                  <FileText size={18} />
                </button>
                <button onClick={() => handleEditClick(p)} className="p-2.5 bg-[#eff6ff] dark:bg-blue-900/20 hover:bg-blue-100 dark:hover:bg-blue-900/40 text-blue-600 dark:text-blue-400 rounded-xl transition-colors border border-blue-100 dark:border-blue-800/50">
                  <Edit2 size={18} />
                </button>
                <button 
                  onClick={() => deleteProduct(p.id)}
                  className="p-2.5 bg-[#fef2f2] dark:bg-red-900/20 hover:bg-red-100 dark:hover:bg-red-900/40 text-red-500 dark:text-red-400 rounded-xl transition-colors border border-red-100 dark:border-red-800/50"
                >
                  <Trash2 size={18} />
                </button>
              </div>
            </div>
          ))}
          {filteredProducts.length === 0 && (
            <div className="text-center text-gray-400 py-12 bg-white dark:bg-gray-900 rounded-2xl border border-dashed border-gray-200 dark:border-gray-800 mt-4">
              <Package size={48} className="mx-auto mb-4 text-gray-300 dark:text-gray-700" />
              <p className="font-medium text-gray-500 dark:text-gray-400 text-sm">No products found</p>
            </div>
          )}
          
          {limit < filteredProducts.length && (
            <div className="pt-2 flex justify-center pb-8">
              <button
                onClick={() => setLimit(l => l + 20)}
                className="px-6 py-2.5 bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-300 text-sm font-bold rounded-xl transition-colors"
              >
                Load More
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
