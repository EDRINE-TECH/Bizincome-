import React, { useState, useEffect, useRef } from 'react';
import { useAppStore } from '../store/useStore';
import { Product, ProductVariant } from '../types';
import { ShoppingCart, Search, Plus, Minus, Trash2, CheckCircle, Settings, LogOut, ArrowLeft, Tag, FileText, X, MessageCircle, Mail, User, ScanBarcode, Printer } from 'lucide-react';
import { cn, formatUgandanPhone } from '../lib/utils';
import { useNavigate } from 'react-router-dom';
import { BarcodeScanner } from '../components/BarcodeScanner';

export function SaleScreen() {
  const { products, addTransaction, updateProduct, currentBusiness, addDebt, discounts } = useAppStore();
  const [cart, setCart] = useState<{ id: string; product: Product; quantity: number; variant?: ProductVariant }[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const barcodeBuffer = useRef('');

  // Global barcode scanner listener
  useEffect(() => {
    let timeout: ReturnType<typeof setTimeout>;
    
    const handleKeyDown = (e: KeyboardEvent) => {
      // Ignore if typing in an input field (unless they press Enter, we might want to still capture it)
      const target = e.target as HTMLElement;
      const isInput = target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT';

      if (e.key === 'Enter') {
        if (barcodeBuffer.current.trim()) {
          const sku = barcodeBuffer.current.trim();
          handleScannedBarcode(sku);
          barcodeBuffer.current = '';
        }
      } else if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
        if (!isInput) {
          barcodeBuffer.current = barcodeBuffer.current + e.key;
          clearTimeout(timeout);
          timeout = setTimeout(() => {
            barcodeBuffer.current = ''; // clear if typing is too slow to be a scanner
          }, 100);
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      clearTimeout(timeout);
    };
  }, [products]);

  const handleScannedBarcode = (sku: string) => {
    // Find product with this barcode
    const product = products.find(p => p.barcode === sku && !p.isArchived && p.businessId === currentBusiness?.id);
    if (product) {
      if (product.variants && product.variants.length > 0) {
        // Find base variant or prompt to select variant
        // Since we didn't add barcode to variants, we can just add the first one with stock or select product
        setSelectedProduct(product);
        setShowAddProducts(true);
      } else {
        addToCart(product);
      }
    } else {
      console.warn('Barcode not found:', sku);
    }
  };

  const handleSearchKeyPress = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      const sku = searchTerm.trim();
      handleScannedBarcode(sku);
      setSearchTerm('');
    }
  };
  const [showAddProducts, setShowAddProducts] = useState(false);
  const [showScanner, setShowScanner] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [paymentType, setPaymentType] = useState<'cash' | 'credit'>('cash');
  const [couponCode, setCouponCode] = useState('');
  
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const todayStr = new Date().toLocaleDateString('en-CA'); // gets YYYY-MM-DD in local time
  const [saleDate, setSaleDate] = useState(todayStr);
  const [dueDate, setDueDate] = useState('');
  const [completedSale, setCompletedSale] = useState<any | null>(null);
  const [saleSuccessState, setSaleSuccessState] = useState<'success' | 'receipt' | null>(null);
  const [productLimit, setProductLimit] = useState(20);
  const [receiptName, setReceiptName] = useState('');
  const [receiptPhone, setReceiptPhone] = useState('');
  const [receiptEmail, setReceiptEmail] = useState('');
  
  const { addCustomer } = useAppStore();

  const navigate = useNavigate();

  const activeProducts = [...products].filter(p => !p.isArchived && p.businessId === currentBusiness?.id).filter(p => {
    if (p.variants && p.variants.length > 0) {
      return p.variants.some(v => v.quantity > 0);
    }
    return (p.stock ?? p.quantity) > 0;
  }).sort((a, b) => a.name.localeCompare(b.name));
  const activeDiscounts = discounts.filter(d => d.businessId === currentBusiness?.id && d.isActive);

  const filteredProducts = activeProducts.filter(p => 
    p.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
    (p.barcode && p.barcode.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  const addToCart = (product: Product, variant?: ProductVariant) => {
    const itemId = `${product.id}-${variant?.id || 'base'}`;
    const existing = cart.find(c => c.id === itemId);
    
    const availableStock = variant ? variant.quantity : (product.stock ?? product.quantity);
    const currentCartQty = existing ? existing.quantity : 0;
    
    if (currentCartQty + 1 > availableStock) {
      alert(`Cannot add more than available stock (${availableStock})`);
      return;
    }

    if (existing) {
      setCart(cart.map(c => c.id === itemId ? { ...c, quantity: c.quantity + 1 } : c));
    } else {
      setCart([...cart, { id: itemId, product, quantity: 1, variant }]);
    }
  };

  const removeFromCart = (id: string) => {
    setCart(cart.filter(c => c.id !== id));
  };

  const updateQuantity = (id: string, delta: number) => {
    setCart(cart.map(c => {
      if (c.id === id) {
        const newQ = c.quantity + delta;
        const availableStock = c.variant ? c.variant.quantity : ((c.product.stock ?? c.product.quantity));
        if (delta > 0 && newQ > availableStock) {
          alert(`Cannot add more than available stock (${availableStock})`);
          return c;
        }
        return newQ > 0 ? { ...c, quantity: newQ } : c;
      }
      return c;
    }));
  };

  const setExactQuantity = (id: string, value: string) => {
    if (value === '') {
      setCart(cart.map(c => c.id === id ? { ...c, quantity: '' as any } : c));
      return;
    }
    const qty = parseInt(value, 10);
    if (isNaN(qty)) return;
    setCart(cart.map(c => {
      if (c.id === id) {
        const availableStock = c.variant ? c.variant.quantity : ((c.product.stock ?? c.product.quantity));
        const newQ = Math.min(qty, availableStock);
        return { ...c, quantity: Math.max(0, newQ) };
      }
      return c;
    }));
  };

  const handleProductClick = (product: Product) => {
    const availableStock = product.stock ?? product.quantity;
    if (availableStock <= 0 && (!product.variants || product.variants.length === 0)) {
      alert("Out of stock");
      return;
    }
    if (product.variants && product.variants.length > 0) {
      setSelectedProduct(product);
    } else {
      addToCart(product);
    }
  };

  const calculateTotal = () => {
    let subTotal = 0;
    
    const items = cart.map(c => {
      const price = c.variant ? c.variant.sellingPrice : (c.product.price || 0);
      const qty = Number(c.quantity) || 0;
      const itemTotal = price * qty;
      subTotal += itemTotal;
      return { ...c, price, itemTotal, quantity: qty };
    });

    let discountAmount = 0;
    let appliedDiscountName = '';

    // Find the applicable discount
    const candidateDiscounts = activeDiscounts.filter(d => {
      // 1. Check Coupon / Name match for manual entry
      if (couponCode) {
        // If a code is entered, it must match either the coupon code OR the discount name
        const matchesCode = d.isCoupon && d.couponCode?.toUpperCase() === couponCode.toUpperCase();
        const matchesName = d.name.toUpperCase() === couponCode.toUpperCase();
        if (!matchesCode && !matchesName) return false;
      } else {
        // If no code entered, only apply non-coupon automatic discounts
        if (d.isCoupon) return false;
      }

      // 2. Check Time Validity
      if (d.isTimeBased) {
        const today = new Date();
        today.setHours(0,0,0,0);
        const start = d.startDate ? new Date(d.startDate) : null;
        if (start) start.setHours(0,0,0,0);
        const end = d.endDate ? new Date(d.endDate) : null;
        if (end) end.setHours(23,59,59,999);

        if (start && today < start) return false;
        if (end && today > end) return false;
      }

      // 3. Check Min Spend
      if (d.minSpend && subTotal < d.minSpend) {
        return false;
      }

      // 4. Check Min Qty
      const totalItems = cart.reduce((acc, curr) => acc + curr.quantity, 0);
      if (d.minQty && totalItems < d.minQty) {
        return false;
      }

      return true;
    });

    // For simplicity, apply the first matching discount
    const activeDiscount = candidateDiscounts[0];

    if (activeDiscount) {
      if (activeDiscount.applyTo === 'all') {
        if (activeDiscount.type === 'percentage') {
          discountAmount = subTotal * (activeDiscount.value / 100);
        } else {
          discountAmount = activeDiscount.value;
        }
      } else if (activeDiscount.applyTo === 'specific') {
        let applicableSubTotal = 0;
        items.forEach(item => {
          if (activeDiscount.applicableProductIds?.includes(item.product.id)) {
            applicableSubTotal += item.itemTotal;
          }
        });

        if (applicableSubTotal > 0) {
          if (activeDiscount.type === 'percentage') {
            discountAmount = applicableSubTotal * (activeDiscount.value / 100);
          } else {
            // Fixed amount applied entirely if there's at least one applicable item
            discountAmount = Math.min(activeDiscount.value, applicableSubTotal);
          }
        }
      }
      if (discountAmount > 0) {
        appliedDiscountName = activeDiscount.name;
      }
    }

    const total = Math.max(0, subTotal - discountAmount);
    return { subTotal, discountAmount, total, appliedDiscountName };
  };

  const { subTotal, discountAmount, total, appliedDiscountName } = calculateTotal();

  const handleCheckout = () => {
    const validCart = cart.filter(c => Number(c.quantity) > 0);
    if (validCart.length === 0) return;
    
    const now = new Date();
    const timeStr = [
      now.getHours().toString().padStart(2, '0'),
      now.getMinutes().toString().padStart(2, '0'),
      now.getSeconds().toString().padStart(2, '0')
    ].join(':');
    const txDateIso = new Date(`${saleDate}T${timeStr}`).toISOString();

    if (paymentType === 'credit') {
      if (!customerName.trim() || !dueDate) {
        alert('Please enter customer name and due date for credit sales.');
        return;
      }
      addDebt({
        type: 'customer',
        name: customerName,
        customerName: customerName,
        phone: formatUgandanPhone(customerPhone),
        email: customerEmail,
        amount: total,
        totalCost: total,
        status: 'unpaid',
        date: txDateIso,
        dueDate: new Date(dueDate).toISOString(),
        product: validCart.map(c => c.product.name).join(', ')
      });
    }

    const tx = addTransaction({
      type: 'sale',
      amount: total,
      date: txDateIso,
      description: `Sale of ${validCart.length} items${appliedDiscountName ? ` (Discount: ${appliedDiscountName})` : ''}`,
      sales: total,
      expenses: 0,
      paymentType: paymentType,
      customerName: customerName || undefined,
      customerPhone: customerPhone || undefined,
      customerEmail: customerEmail || undefined,
      dueDate: dueDate ? new Date(dueDate).toISOString() : undefined,
      items: validCart.map(c => {
        const itemPrice = c.variant ? c.variant.sellingPrice : (c.product.price || 0);
        const itemName = c.variant ? `${c.product.name} - ${c.variant.name}` : c.product.name;
        // Make sure to parse quantity incase it was a string
        const qty = Number(c.quantity) || 1;
        return { 
          productId: c.product.id, 
          variantId: c.variant?.id,
          name: itemName, 
          quantity: qty, 
          price: itemPrice 
        };
      })
    });

    // Update stock
    validCart.forEach(c => {
      const qty = Number(c.quantity) || 1;
      if (c.variant) {
        const product = products.find(p => p.id === c.product.id);
        if (product && product.variants) {
          const updatedVariants = product.variants.map(v => 
            v.id === c.variant!.id ? { ...v, quantity: v.quantity - qty } : v
          );
          updateProduct(product.id, { 
            variants: updatedVariants,
            stock: (product.stock || 0) - qty
          });
        }
      } else {
        updateProduct(c.product.id, { stock: (c.product.stock || 0) - qty });
      }
    });

    setCompletedSale({
      receiptId: tx.id.substring(0, 8).toUpperCase(),
      date: tx.date,
      paymentType: paymentType.toUpperCase(),
      items: validCart.map(c => ({
         ...c,
         quantity: Number(c.quantity) || 1
      })),
      subTotal,
      discountAmount,
      total: total
    });
    setSaleSuccessState('success');

    setReceiptName(customerName || '');
    setReceiptPhone(customerPhone && customerPhone !== '+256' ? customerPhone : '');
    setReceiptEmail(customerEmail || '');

    setCart([]);
    setPaymentType('cash');
    setCouponCode('');
    setCustomerName('');
    setCustomerPhone('');
    setCustomerEmail('');
    setDueDate('');
  };

  const handleWhatsApp = () => {
    if (!completedSale || !currentBusiness) return;
    
    const formattedReceiptPhone = formatUgandanPhone(receiptPhone);
    if (receiptName && formattedReceiptPhone) {
      addCustomer({ name: receiptName, phone: formattedReceiptPhone });
    }
    
    let text = `*Receipt from ${currentBusiness.name}*\n`;
    text += `Location: ${currentBusiness.location || ''}\n`;
    text += `Date: ${new Date(completedSale.date).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}\n`;
    text += `Receipt No: ${completedSale.receiptId}\n\n`;
    text += `*Items*\n`;
    
    completedSale.items.forEach((item: any) => {
        const amount = item.variant ? item.variant.sellingPrice : (item.product.price || 0);
        const name = item.variant ? `${item.product.name} - ${item.variant.name}` : item.product.name;
        text += `${item.quantity}x ${name} - UGX ${(amount * item.quantity).toLocaleString()}\n`;
    });
    
    text += `\n*Total: UGX ${completedSale.total.toLocaleString()}*`;
    
    if (currentBusiness.receiptFooter) {
        text += `\n\n${currentBusiness.receiptFooter}`;
    }

    let phoneForLink = formattedReceiptPhone.replace(/\D/g, '');
    if (!phoneForLink) {
        alert('Please enter a WhatsApp number');
        return;
    }
    if (phoneForLink.startsWith('0')) {
        phoneForLink = '256' + phoneForLink.substring(1);
    } else if (!phoneForLink.startsWith('256')) {
        phoneForLink = '256' + phoneForLink;
    }

    const encodedText = encodeURIComponent(text);
    window.open(`https://wa.me/${phoneForLink}?text=${encodedText}`, '_blank');
  };

  const handleEmail = () => {
    if (!completedSale || !currentBusiness) return;
    
    if (receiptName && receiptEmail) {
      addCustomer({ name: receiptName, email: receiptEmail });
    }
    
    let subject = `Receipt from ${currentBusiness.name}`;
    let body = `Receipt from ${currentBusiness.name}\n`;
    body += `Location: ${currentBusiness.location || ''}\n`;
    body += `Date: ${new Date(completedSale.date).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}\n`;
    body += `Receipt No: ${completedSale.receiptId}\n\n`;
    body += `Items\n`;
    body += `------------------------\n`;
    
    completedSale.items.forEach((item: any) => {
        const amount = item.variant ? item.variant.sellingPrice : (item.product.price || 0);
        const name = item.variant ? `${item.product.name} - ${item.variant.name}` : item.product.name;
        body += `${item.quantity}x ${name} - UGX ${(amount * item.quantity).toLocaleString()}\n`;
    });
    
    body += `------------------------\n`;
    body += `Total: UGX ${completedSale.total.toLocaleString()}\n`;
    
    if (currentBusiness.receiptFooter) {
        body += `\n${currentBusiness.receiptFooter}`;
    }

    if (!receiptEmail) {
        alert('Please enter an email address');
        return;
    }

    const mailtoLink = `mailto:${receiptEmail}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    window.location.href = mailtoLink;
  };

  const handlePrintReceipt = () => {
    const receiptEl = document.getElementById('receipt-content');
    if (!receiptEl) return;
    
    // Add a class to body to hide everything else
    document.body.classList.add('print-mode');
    
    // Create a temporary div for printing
    const printContainer = document.createElement('div');
    printContainer.id = 'print-container';
    printContainer.innerHTML = receiptEl.innerHTML;
    
    // Copy the styles from the receipt element to the container
    const computedStyle = window.getComputedStyle(receiptEl);
    printContainer.style.color = computedStyle.color;
    printContainer.style.fontSize = computedStyle.fontSize;
    printContainer.style.fontFamily = computedStyle.fontFamily;
    printContainer.style.fontWeight = computedStyle.fontWeight;
    printContainer.style.fontStyle = computedStyle.fontStyle;
    printContainer.style.backgroundColor = '#ffffff';

    document.body.appendChild(printContainer);
    
    setTimeout(() => {
      window.print();
      
      // Cleanup
      document.body.removeChild(printContainer);
      document.body.classList.remove('print-mode');
    }, 100);
  };

  return (
    <div className="max-w-md mx-auto min-h-screen bg-[#fafafa] pb-24 relative sm:max-w-none sm:bg-transparent animate-in fade-in zoom-in-95 duration-200">
      
<div className="px-4 sm:px-0 space-y-6">
        <div className="flex justify-between items-center">
          <h2 className="text-xl font-bold uppercase tracking-widest text-[#111827]">NEW SALE</h2>
          <button onClick={() => navigate('/history?tab=sale')} className="bg-blue-50 text-blue-600 font-bold px-4 py-2 rounded-xl flex items-center gap-2 text-sm hover:bg-blue-100 transition-colors">
            <FileText size={16} /> HISTORY
          </button>
        </div>

        {/* ORDER ITEMS CARD */}
        <div className="bg-white rounded-[2rem] p-6 shadow-sm border border-gray-100">
          <div className="flex justify-between items-center mb-6">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 bg-blue-600 rounded-2xl flex items-center justify-center shadow-lg shadow-blue-600/30">
                <ShoppingCart className="text-white" size={24} />
              </div>
              <div>
                <h3 className="font-bold tracking-wide text-gray-900 text-sm">ORDER ITEMS</h3>
                <p className="text-xs font-bold text-gray-400 tracking-wider uppercase mt-1">{cart.length} ADDED</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button onClick={() => setShowScanner(true)} className="bg-white border border-gray-200 text-gray-700 hover:bg-gray-50 transition-colors px-4 sm:px-5 py-3 rounded-2xl font-bold flex items-center gap-2 text-sm shadow-sm">
                <ScanBarcode size={18} /> <span className="hidden sm:inline">SCAN</span>
              </button>
              <button onClick={() => setShowAddProducts(true)} className="bg-[#111827] hover:bg-gray-800 transition-colors text-white px-4 sm:px-5 py-3 rounded-2xl font-bold flex items-center gap-2 text-sm shadow-xl shadow-gray-900/20">
                <Plus size={18} /> ADD
              </button>
            </div>
          </div>
          
          {cart.length === 0 ? (
            <div className="py-12 flex flex-col items-center justify-center text-gray-200">
              <div className="w-24 h-24 bg-gray-50 rounded-full flex items-center justify-center mb-4">
                <ShoppingCart size={40} className="text-gray-200" />
              </div>
              <p className="text-xs font-bold tracking-[0.2em] text-gray-300">CART EMPTY</p>
            </div>
          ) : (
            <div className="space-y-4 max-h-[300px] overflow-y-auto pr-2">
              {cart.map(c => {
                const itemName = c.variant ? `${c.product.name} - ${c.variant.name}` : c.product.name;
                const itemPrice = c.variant ? c.variant.sellingPrice : (c.product.price || 0);
                return (
                <div key={c.id} className="flex items-center justify-between gap-3 p-3 bg-gray-50 rounded-2xl border border-gray-100">
                  <div className="flex-1 min-w-0">
                    <p className="font-bold text-gray-900 text-sm truncate">{itemName}</p>
                    <p className="text-xs font-bold text-blue-600 mt-0.5">UGX {itemPrice.toLocaleString()}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="flex items-center bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
                      <button onClick={() => updateQuantity(c.id, -1)} className="p-2 hover:bg-gray-50 text-gray-500">
                         <Minus size={14} />
                      </button>
                      <input
                        type="number"
                        min="1"
                        className="w-10 text-center font-bold text-sm text-gray-900 border-none focus:ring-0 p-0 m-0 outline-none bg-transparent [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                        value={c.quantity}
                        onChange={(e) => setExactQuantity(c.id, e.target.value)}
                      />
                      <button onClick={() => updateQuantity(c.id, 1)} className="p-2 hover:bg-gray-50 text-gray-500">
                         <Plus size={14} />
                      </button>
                    </div>
                    <button onClick={() => removeFromCart(c.id)} className="p-2.5 text-red-500 bg-red-50 hover:bg-red-100 rounded-xl transition-colors">
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
              )})}
            </div>
          )}
        </div>

        {/* SUMMARY CARD */}
        <div className="bg-white rounded-[2rem] p-6 shadow-sm border border-gray-100">
          <div className="relative mb-6">
            <Tag className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
            <select 
              className="w-full bg-gray-50 border-none rounded-2xl py-4 pl-12 pr-10 text-sm font-bold text-gray-800 placeholder:text-gray-400 placeholder:font-medium focus:ring-2 focus:ring-blue-500 outline-none transition-all uppercase appearance-none" 
              value={couponCode}
              onChange={(e) => setCouponCode(e.target.value)}
            >
              <option value="">Apply Discount (Optional)</option>
              {activeDiscounts.map(d => (
                <option key={d.id} value={d.isCoupon ? (d.couponCode || d.name).toUpperCase() : d.name.toUpperCase()}>
                  {d.name} {d.isCoupon && d.couponCode ? `(${d.couponCode})` : ''}
                </option>
              ))}
            </select>
            <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none">
              <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7"></path></svg>
            </div>
          </div>

          <div className="bg-[#1e5eff] rounded-[2rem] p-6 mb-6 shadow-xl shadow-blue-600/30 text-white space-y-4">
            {discountAmount > 0 ? (
              <>
                <div className="flex justify-between items-center text-sm opacity-80 font-medium">
                  <span>Subtotal</span>
                  <span>UGX {subTotal.toLocaleString()}</span>
                </div>
                <div className="flex justify-between items-center text-sm text-[#a3ffcc] font-medium">
                  <span>Discount {appliedDiscountName && `(${appliedDiscountName})`}</span>
                  <span>-UGX {discountAmount.toLocaleString()}</span>
                </div>
                <div className="pt-4 border-t border-white/20">
                  <p className="text-xs font-bold tracking-widest opacity-80 mb-1">GRAND TOTAL</p>
                  <p className="text-3xl sm:text-4xl font-black">UGX {total.toLocaleString()}</p>
                </div>
              </>
            ) : (
              <div>
                <p className="text-xs font-bold tracking-widest opacity-80 mb-2">GRAND TOTAL</p>
                <p className="text-3xl sm:text-4xl font-black">UGX {total.toLocaleString()}</p>
              </div>
            )}
          </div>
          
          <div className="mb-6">
            <label className="text-xs font-bold text-gray-500 uppercase tracking-widest mb-1.5 block">SALE DATE</label>
            <input 
              type="date" 
              className="w-full bg-white border border-gray-200 rounded-xl py-3 px-4 font-medium text-gray-800 outline-none focus:border-blue-500" 
              value={saleDate}
              onChange={(e) => setSaleDate(e.target.value)}
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-4 mb-6">
            <button 
              onClick={() => setPaymentType('cash')}
              className={cn(
                "py-4 rounded-2xl font-bold transition-all text-sm",
                paymentType === 'cash' 
                  ? "bg-[#1e5eff] text-white shadow-lg shadow-blue-600/20" 
                  : "bg-white text-gray-500 border-2 border-gray-100 hover:border-gray-200"
              )}
            >
              CASH
            </button>
            <button 
              onClick={() => setPaymentType('credit')}
              className={cn(
                "py-4 rounded-2xl font-bold transition-all text-sm",
                paymentType === 'credit' 
                  ? "bg-[#1e5eff] text-white shadow-lg shadow-blue-600/20" 
                  : "bg-white text-gray-500 border-2 border-gray-100 hover:border-gray-200"
              )}
            >
              CREDIT
            </button>
          </div>

          {paymentType === 'credit' && (
            <div className="space-y-4 mb-6 pt-4 border-t border-gray-100 p-4 bg-gray-50 rounded-2xl">
              <div>
                <label className="text-xs font-bold text-gray-500 uppercase tracking-widest mb-1.5 block">TOTAL DEBT</label>
                <input 
                  type="text" 
                  readOnly
                  className="w-full bg-gray-200 text-gray-500 border-none rounded-xl py-3 px-4 font-bold outline-none" 
                  value={`UGX ${total.toLocaleString()}`}
                />
              </div>
              <div>
                <label className="text-xs font-bold text-gray-500 uppercase tracking-widest mb-1.5 block">CUSTOMER NAME *</label>
                <input 
                  type="text" 
                  className="w-full bg-white border border-gray-200 rounded-xl py-3 px-4 font-medium text-gray-800 outline-none focus:border-blue-500" 
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-gray-500 uppercase tracking-widest mb-1.5 block">WHATSAPP NO.</label>
                  <input 
                    type="tel" 
                    className="w-full bg-white border border-gray-200 rounded-xl py-3 px-4 font-medium text-gray-800 outline-none focus:border-blue-500" 
                    value={customerPhone}
                    onChange={(e) => {
                      const val = e.target.value.replace(/\D/g, '');
                      if (val.length <= 10) setCustomerPhone(val);
                    }}
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-gray-500 uppercase tracking-widest mb-1.5 block">EMAIL ADDRESS</label>
                  <input 
                    type="email" 
                    className="w-full bg-white border border-gray-200 rounded-xl py-3 px-4 font-medium text-gray-800 outline-none focus:border-blue-500" 
                    value={customerEmail}
                    onChange={(e) => setCustomerEmail(e.target.value)}
                  />
                </div>
              </div>
              <div>
                <label className="text-xs font-bold text-gray-500 uppercase tracking-widest mb-1.5 block">DUE DATE *</label>
                <input 
                  type="date" 
                  min={new Date(Date.now() + 86400000).toISOString().split('T')[0]}
                  className="w-full bg-white border border-gray-200 rounded-xl py-3 px-4 font-medium text-gray-800 outline-none focus:border-blue-500" 
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  required
                />
              </div>
            </div>
          )}

          <button 
            disabled={cart.length === 0}
            onClick={handleCheckout}
            className={cn(
              "w-full py-[1.15rem] rounded-[2rem] font-bold transition-all shadow-sm text-sm tracking-wide uppercase",
              cart.length === 0 
                ? "bg-gray-300 text-white opacity-80 cursor-not-allowed" 
                : "bg-gray-900 text-white hover:bg-black shadow-xl shadow-gray-900/20"
            )}
          >
            COMPLETE SALE
          </button>
          
          <button 
            onClick={() => navigate('/customers')}
            className="w-full py-[1.15rem] rounded-[2rem] font-bold transition-all text-sm tracking-wide uppercase border-2 border-gray-200 text-gray-700 hover:border-gray-300 hover:bg-gray-50 flex items-center justify-center gap-2 mt-4"
          >
            <User size={18} />
            VIEW CUSTOMERS
          </button>
        </div>
      </div>

      {/* FULL SCREEN ADD PRODUCTS MODAL */}
      {showAddProducts && (
        <div className="fixed inset-0 bg-[#fafafa] z-[100] flex flex-col animate-in slide-in-from-right duration-200">
          <div className="flex items-center gap-4 p-4 lg:p-6 bg-white border-b border-gray-100 relative shadow-sm">
            <button onClick={() => setShowAddProducts(false)} className="p-2 -ml-2 text-gray-600 hover:bg-gray-100 rounded-xl transition-colors shrink-0">
              <ArrowLeft size={24} />
            </button>
            <h2 className="flex-1 text-center font-bold text-gray-900 tracking-wide text-base sm:text-lg absolute left-1/2 -translate-x-1/2">ADD PRODUCTS</h2>
          </div>

          <div className="p-4 lg:p-6 bg-white">
            <div className="relative flex gap-3">
              <div className="relative flex-1">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
                <input 
                  type="text"
                  placeholder="Search products or scan barcode..."
                  className="w-full bg-white border-2 border-blue-500 font-bold text-gray-800 rounded-2xl py-3.5 pl-12 pr-4 outline-none focus:ring-4 focus:ring-blue-500/10 placeholder:font-normal"
                  value={searchTerm}
                  onChange={e => setSearchTerm(e.target.value)}
                  onKeyDown={handleSearchKeyPress}
                />
              </div>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-4 lg:p-6 bg-gray-50/50">
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
              {filteredProducts.slice(0, productLimit).map(p => {
                const totalInCart = cart.filter(c => c.product.id === p.id).reduce((sum, c) => sum + c.quantity, 0);
                const isSelected = totalInCart > 0;
                return (
                  <button 
                    key={p.id}
                    onClick={() => handleProductClick(p)}
                    className={cn(
                      "bg-white p-5 rounded-3xl border-2 text-left transition-all aspect-square flex flex-col relative group",
                      isSelected 
                        ? "border-blue-500 shadow-md shadow-blue-500/10" 
                        : "border-transparent shadow-sm hover:shadow-md hover:border-gray-200 hover:-translate-y-1"
                    )}
                  >
                     <p className="font-bold text-gray-900 text-sm flex-1 leading-snug break-words pr-2">{p.name}</p>
                     <div className="mt-auto space-y-1">
                       <p className="text-blue-600 font-black text-sm">
                         {p.variants && p.variants.length > 0 ? "Select category" : `UGX ${(p.price || 0).toLocaleString()}`}
                       </p>
                       <p className="text-[10px] font-bold text-gray-400">Stock: {p.stock}</p>
                     </div>
                     {isSelected && (
                       <div className="absolute top-4 right-4 bg-blue-500 text-white w-6 h-6 flex items-center justify-center rounded-full text-xs font-bold shadow-sm animate-in zoom-in">
                         {totalInCart}
                       </div>
                     )}
                  </button>
                )
              })}
            </div>

            {filteredProducts.length > productLimit && (
              <div className="mt-8 flex justify-center">
                <button 
                  onClick={() => setProductLimit(prev => prev + 20)}
                  className="px-6 py-2.5 bg-gray-50 hover:bg-gray-100 text-gray-700 text-sm font-bold rounded-xl transition-colors"
                >
                  Load More
                </button>
              </div>
            )}
            
            {filteredProducts.length === 0 && (
              <div className="py-20 text-center flex flex-col items-center">
                 <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mb-4 text-gray-400">
                    <Search size={28} />
                 </div>
                 <p className="text-gray-500 font-bold mb-1">No products found</p>
                 <p className="text-sm text-gray-400">Try adjusting your search term.</p>
              </div>
            )}
            
            {/* VARIANT SELECTION MODAL */}
            {selectedProduct && selectedProduct.variants && (
              <div className="fixed inset-0 bg-black/60 z-[110] flex items-end sm:items-center justify-center sm:p-4 animate-in fade-in duration-200">
                <div className="bg-white w-full sm:max-w-md rounded-t-[2rem] sm:rounded-3xl p-6 shadow-2xl animate-in slide-in-from-bottom-8 duration-300">
                  <div className="flex justify-between items-center mb-6">
                    <div>
                      <h3 className="text-lg font-bold text-gray-900">{selectedProduct.name}</h3>
                      <p className="text-sm font-medium text-gray-500">Select Category</p>
                    </div>
                    <button onClick={() => setSelectedProduct(null)} className="p-2 bg-gray-100 hover:bg-gray-200 rounded-full transition-colors">
                      <X size={20} />
                    </button>
                  </div>
                  
                  <div className="space-y-3 max-h-[50vh] overflow-y-auto pr-1">
                    {selectedProduct.variants.filter(v => v.quantity > 0).map(v => {
                      const itemId = `${selectedProduct.id}-${v.id}`;
                      const cartItem = cart.find(c => c.id === itemId);
                      return (
                        <div key={v.id} className="flex items-center justify-between p-4 border border-gray-200 rounded-2xl bg-gray-50/50 hover:bg-gray-50 transition-colors">
                          <div>
                            <div className="font-bold text-gray-900">{v.name}</div>
                            <div className="text-xs font-bold text-blue-600 mt-1">UGX {v.sellingPrice.toLocaleString()}</div>
                          </div>
                          
                          {cartItem ? (
                            <div className="flex items-center bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
                              <button onClick={() => updateQuantity(itemId, -1)} className="p-2 hover:bg-gray-50 text-gray-500">
                                 <Minus size={16} />
                              </button>
                              <input
                                type="number"
                                min="1"
                                className="w-10 text-center font-bold text-sm text-gray-900 border-none focus:ring-0 p-0 m-0 outline-none bg-transparent [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                                value={cartItem.quantity}
                                onChange={(e) => setExactQuantity(itemId, e.target.value)}
                              />
                              <button onClick={() => updateQuantity(itemId, 1)} className="p-2 hover:bg-gray-50 text-gray-500">
                                 <Plus size={16} />
                              </button>
                            </div>
                          ) : (
                            <button 
                              onClick={() => addToCart(selectedProduct, v)} 
                              className="bg-blue-50 hover:bg-blue-100 text-blue-600 px-4 py-2 rounded-xl font-bold text-sm transition-colors"
                            >
                              ADD
                            </button>
                          )}
                        </div>
                      )
                    })}
                  </div>
                  
                  <button 
                    onClick={() => setSelectedProduct(null)} 
                    className="w-full mt-6 bg-[#111827] hover:bg-black text-white font-bold py-4 rounded-2xl transition-all shadow-lg shadow-gray-900/20"
                  >
                    DONE
                  </button>
                </div>
              </div>
            )}
          </div>

          <div className="p-4 lg:p-6 bg-white border-t border-gray-100 pb-8 sm:pb-6 shadow-[0_-10px_40px_rgba(0,0,0,0.05)]">
            <button 
              onClick={() => setShowAddProducts(false)} 
              className="w-full bg-[#111827] hover:bg-black text-white font-bold py-4 rounded-[2rem] shadow-xl shadow-gray-900/20 text-sm tracking-wide uppercase transition-all active:scale-[0.98]"
            >
              DONE ADDING
            </button>
          </div>
        </div>
      )}

      {/* SUCCESS POPUP */}
      {completedSale && saleSuccessState === 'success' && (
        <div className="fixed inset-0 bg-black/60 z-[120] flex items-center justify-center p-4 animate-in fade-in">
          <div className="bg-white w-full max-w-sm rounded-[24px] p-6 text-center shadow-2xl animate-in zoom-in-95 duration-200">
            <div className="w-16 h-16 bg-green-100 text-green-600 rounded-full flex items-center justify-center mx-auto mb-4">
              <CheckCircle size={32} strokeWidth={2.5} />
            </div>
            <h3 className="font-[600] text-xl text-gray-900 mb-2">Sale Completed!</h3>
            <p className="text-gray-500 mb-6 text-[15px]">The transaction has been successfully recorded.</p>
            
            <div className="space-y-3">
              <button 
                onClick={() => setSaleSuccessState('receipt')}
                className="w-full bg-[#1F66FF] text-white font-[600] py-3.5 rounded-[16px] hover:bg-blue-700 transition-colors shadow-sm"
              >
                View Receipt
              </button>
              <button 
                onClick={() => {
                  setCompletedSale(null);
                  setSaleSuccessState(null);
                }}
                className="w-full bg-gray-100 text-gray-700 font-[600] py-3.5 rounded-[16px] hover:bg-gray-200 transition-colors"
              >
                New Sale
              </button>
            </div>
          </div>
        </div>
      )}

      {/* RECEIPT PREVIEW MODAL */}
      {completedSale && saleSuccessState === 'receipt' && (
        <div className="fixed inset-0 bg-black/60 z-[120] flex flex-col justify-end sm:items-center sm:justify-center sm:p-4 animate-in fade-in duration-200">
          <div className="bg-[#f8f9fa] w-full sm:max-w-md rounded-t-[24px] sm:rounded-[24px] shadow-2xl animate-in slide-in-from-bottom-8 duration-300 overflow-hidden flex flex-col max-h-[90vh]">
            <div className="bg-white px-6 py-5 flex items-center justify-between shadow-sm z-10 shrink-0">
               <div className="flex items-center gap-3">
                 <FileText className="text-[#1F66FF]" size={20} strokeWidth={2.5} />
                 <h3 className="font-[600] text-gray-900 text-[18px]">Receipt Preview</h3>
               </div>
               <div className="flex items-center gap-2">
                 <button 
                   onClick={handlePrintReceipt}
                   className="text-gray-500 hover:text-gray-900 transition-colors p-2 bg-gray-50 hover:bg-gray-100 rounded-full"
                   title="Print Receipt"
                 >
                   <Printer size={20} />
                 </button>
                 <button 
                   onClick={() => {
                     setCompletedSale(null);
                     setSaleSuccessState(null);
                   }} 
                   className="text-gray-400 hover:text-gray-600 transition-colors p-2 -mr-2 bg-gray-50 hover:bg-gray-100 rounded-full"
                 >
                   <X size={20} />
                 </button>
               </div>
            </div>

            <div className="p-5 overflow-y-auto w-full space-y-4">
              {/* Receipt Card */}
              <div 
                id="receipt-content"
                className={cn(
                  "bg-white p-6 rounded-[20px] shadow-sm border border-gray-100 text-gray-800",
                  currentBusiness?.receiptDesign === 'modern' ? 'font-sans' : currentBusiness?.receiptDesign === 'minimal' ? 'font-sans opacity-90' : 'font-mono text-sm'
                )}
                style={{ 
                  color: currentBusiness?.receiptFontColor || '#1f2937', 
                  fontSize: currentBusiness?.receiptFontSize === 'sm' ? '12px' : currentBusiness?.receiptFontSize === 'lg' ? '16px' : currentBusiness?.receiptFontSize === 'xl' ? '18px' : '14px',
                  fontWeight: currentBusiness?.receiptBold ? 'bold' : 'normal',
                  fontStyle: currentBusiness?.receiptItalic ? 'italic' : 'normal'
                }}
              >
                <div className={cn("text-center mb-5", currentBusiness?.receiptDesign === 'minimal' && "text-left")}>
                  {currentBusiness?.logo && (
                    <div className={cn("flex mb-4 overflow-visible", currentBusiness?.receiptDesign === 'minimal' ? "justify-start" : "justify-center")}>
                      <img 
                        src={currentBusiness.logo} 
                        alt="Business Logo" 
                        className="object-contain rounded-md"
                        style={{
                          width: `${currentBusiness.receiptLogoWidth || 64}px`,
                          height: `${currentBusiness.receiptLogoHeight || 64}px`,
                          transform: `scale(${currentBusiness.receiptLogoScale || 1.0})`
                        }}
                      />
                    </div>
                  )}
                  <h2 
                    className={cn(
                      "font-bold uppercase tracking-widest",
                      currentBusiness?.receiptDesign === 'classic' ? 'font-sans' : ''
                    )}
                    style={{ 
                      color: currentBusiness?.businessDetailsFontColor || 'inherit', 
                      fontSize: currentBusiness?.businessDetailsFontSize === 'sm' ? '18px' : currentBusiness?.businessDetailsFontSize === 'lg' ? '28px' : currentBusiness?.businessDetailsFontSize === 'xl' ? '32px' : '24px',
                    }}
                  >
                    {currentBusiness?.name}
                  </h2>
                  <p 
                    className={cn(
                      "font-medium mt-1 opacity-80",
                      currentBusiness?.receiptDesign === 'classic' ? 'font-sans' : ''
                    )}
                    style={{ color: currentBusiness?.businessDetailsFontColor || 'inherit' }}
                  >
                    {currentBusiness?.location} <br/> {currentBusiness?.phone}
                  </p>
                </div>
                
                <div className={cn("border-b-[1.5px] pb-4 mb-4", currentBusiness?.receiptDesign === 'classic' ? 'border-dashed border-gray-300' : 'border-solid border-gray-200')}></div>
                
                <div className="space-y-1.5 mb-4 font-medium opacity-90">
                  <p>Receipt: {completedSale.receiptId}</p>
                  <p>Date: {new Date(completedSale.date).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}, {new Date(completedSale.date).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false })}</p>
                  <p>Payment: {completedSale.paymentType}</p>
                </div>

                <div className={cn("border-b-[1.5px] pb-4 mb-4", currentBusiness?.receiptDesign === 'classic' ? 'border-dashed border-gray-300' : 'border-solid border-gray-200')}></div>

                <div className="flex justify-between font-bold mb-3 text-[1.1em]">
                  <span>Item</span>
                  <span>Amount</span>
                </div>

                <div className="space-y-3 mb-5 font-medium">
                  {completedSale.items.map((item: any, i: number) => {
                     const amount = item.variant ? item.variant.sellingPrice : (item.product.price || 0);
                     const name = item.variant ? `${item.product.name} - ${item.variant.name}` : item.product.name;
                     return (
                       <div key={i} className="flex justify-between opacity-90">
                         <span className="flex-1 pr-2">{item.quantity}x {name}</span>
                         <span className="shrink-0 text-right">UGX {(amount * item.quantity).toLocaleString()}</span>
                       </div>
                     )
                  })}
                </div>

                <div className={cn("border-b-[1.5px] pb-4 mb-4", currentBusiness?.receiptDesign === 'classic' ? 'border-dashed border-gray-300' : 'border-solid border-gray-200')}></div>

                {completedSale.discountAmount > 0 ? (
                  <div className="space-y-2 mb-4">
                    <div className="flex justify-between opacity-80 text-[1.1em]">
                      <span>Subtotal</span>
                      <span>UGX {completedSale.subTotal.toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between font-bold opacity-80 text-[1.1em]">
                      <span>Discount</span>
                      <span>-UGX {completedSale.discountAmount.toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between text-[1.3em] font-bold pt-2">
                      <span>TOTAL</span>
                      <span>UGX {completedSale.total.toLocaleString()}</span>
                    </div>
                  </div>
                ) : (
                  <div className="flex justify-between text-[1.3em] font-bold">
                    <span>TOTAL</span>
                    <span>UGX {completedSale.total.toLocaleString()}</span>
                  </div>
                )}

                {currentBusiness?.receiptFooter && (
                  <div className="mt-8 text-center opacity-70">
                    <p>{currentBusiness.receiptFooter}</p>
                  </div>
                )}
              </div>

              {/* Form Card */}
              <div className="bg-white p-5 rounded-[20px] shadow-sm border border-gray-100 space-y-6">
                <div>
                   <label className="block text-[11px] font-bold text-gray-500 uppercase tracking-widest mb-2">CUSTOMER NAME</label>
                   <input type="text" className="w-full bg-white border border-gray-200 rounded-[14px] px-4 py-3.5 text-[15px] text-gray-900 outline-none focus:border-gray-500 focus:ring-1 focus:ring-gray-500 transition-all font-medium placeholder:text-gray-400 placeholder:font-normal mb-4" placeholder="e.g. John Doe" value={receiptName} onChange={(e) => setReceiptName(e.target.value)} />

                   <label className="block text-[11px] font-bold text-gray-500 uppercase tracking-widest mb-2">WHATSAPP NUMBER</label>
                   <input type="tel" className="w-full bg-white border border-gray-200 rounded-[14px] px-4 py-3.5 text-[15px] text-gray-900 outline-none focus:border-green-500 focus:ring-1 focus:ring-green-500 transition-all font-medium placeholder:text-gray-400 placeholder:font-normal" placeholder="e.g. 0712345678" value={receiptPhone} onChange={(e) => {
                      let val = e.target.value.replace(/[^\d+]/g, '');
                      if (!val || val === '+') {
                        setReceiptPhone(val);
                        return;
                      }
                      if (val.startsWith('0')) {
                        val = '+256' + val.substring(1);
                      } else if (val.length > 0 && !val.startsWith('+') && !val.startsWith('256')) {
                        val = '+256' + val;
                      } else if (val.startsWith('256')) {
                        val = '+' + val;
                      }
                      if (val.length <= 13) setReceiptPhone(val);
                   }} />
                   <p className="text-[11px] text-gray-500 mt-2.5 leading-relaxed font-medium">10 digits max (e.g. typing 0712345678 will automatically format as +256712345678)</p>
                   
                   <button onClick={handleWhatsApp} className="w-full bg-[#00A859] hover:bg-[#009650] text-white font-[600] py-4 rounded-[16px] transition-colors mt-4 text-[15px] flex items-center justify-center gap-2 shadow-sm">
                     <MessageCircle size={20} />
                     Send via WhatsApp
                   </button>
                </div>

                <div className="border-t border-gray-100 pt-6">
                   <label className="block text-[11px] font-bold text-gray-500 uppercase tracking-widest mb-2">EMAIL ADDRESS</label>
                   <input type="email" className="w-full bg-white border border-gray-200 rounded-[14px] px-4 py-3.5 text-[15px] text-gray-900 outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all font-medium placeholder:text-gray-400 placeholder:font-normal" placeholder="e.g. customer@email.com" value={receiptEmail} onChange={(e) => setReceiptEmail(e.target.value)} />
                   
                   <button onClick={handleEmail} className="w-full bg-[#1F66FF] hover:bg-blue-700 text-white font-[600] py-4 rounded-[16px] transition-colors mt-4 text-[15px] flex items-center justify-center gap-2 shadow-sm">
                     <Mail size={20} />
                     Send via Email
                   </button>
                </div>

                <div className="border-t border-gray-100 pt-6">
                   <button onClick={() => {
                     if (receiptName) {
                       const formatted = formatUgandanPhone(receiptPhone);
                       addCustomer({ name: receiptName, phone: formatted, email: receiptEmail });
                       alert('Customer saved successfully!');
                       setCompletedSale(null);
                     } else {
                       alert('Please enter a customer name');
                     }
                   }} className="w-full bg-gray-900 hover:bg-black text-white font-[600] py-4 rounded-[16px] transition-colors text-[15px] flex items-center justify-center gap-2 shadow-sm">
                     <User size={20} />
                     Save Customer
                   </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SCANNER MODAL */}
      {showScanner && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[110] flex items-center justify-center p-4">
          <div className="w-full max-w-md h-[400px]">
            <BarcodeScanner 
              onScan={(decodedText) => {
                handleScannedBarcode(decodedText);
                setShowScanner(false);
              }} 
              onClose={() => setShowScanner(false)} 
            />
          </div>
        </div>
      )}
    </div>
  );
}
