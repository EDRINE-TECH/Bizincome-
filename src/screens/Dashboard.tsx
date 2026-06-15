import React, { useState, useMemo, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { cn, parseToLocalDate, formatLocalDateWithoutTime } from '../lib/utils';
import { useAppStore } from '../store/useStore';
import { 
  TrendingUp, 
  TrendingDown, 
  Package, 
  ArrowUpRight,
  ArrowDownRight,
  DollarSign,
  CheckSquare,
  ShoppingCart,
  Layers,
  Target
} from 'lucide-react';
import { format, isWithinInterval, startOfDay, endOfDay, startOfWeek, endOfWeek, startOfMonth, endOfMonth, startOfYear, endOfYear, subDays } from 'date-fns';

type FilterType = 'Today' | 'Week' | 'Month' | 'Year' | 'Custom';

export function Dashboard() {
  const navigate = useNavigate();
  const { transactions, products, currentUser, debts, currentBusiness, settings, targets } = useAppStore();
  const [filterType, setFilterType] = useState<FilterType>('Today');
  const [customDate, setCustomDate] = useState<string>(format(new Date(), 'yyyy-MM-dd'));
  const [txTab, setTxTab] = useState<'All' | 'Sales' | 'Expenses'>('All');

  useEffect(() => {
    if (currentUser && currentUser.role !== 'owner') {
      navigate('/add', { replace: true });
    }
  }, [currentUser, navigate]);

  if (currentUser && currentUser.role !== 'owner') {
    return null;
  }

  const activeTransactions = useMemo(() => transactions.filter(t => t.businessId === currentBusiness?.id), [transactions, currentBusiness]);
  const activeProducts = useMemo(() => products.filter(p => p.businessId === currentBusiness?.id && !p.isArchived), [products, currentBusiness]);
  const activeDebts = useMemo(() => debts.filter(d => d.businessId === currentBusiness?.id && !d.isArchived), [debts, currentBusiness]);
  const activeTargets = useMemo(() => targets.filter(t => t.businessId === currentBusiness?.id), [targets, currentBusiness]);

  const dateRange = useMemo(() => {
    const now = new Date();
    switch (filterType) {
      case 'Today':
        return { start: startOfDay(now), end: endOfDay(now) };
      case 'Week':
        return { start: startOfWeek(now, { weekStartsOn: 1 }), end: endOfWeek(now, { weekStartsOn: 1 }) };
      case 'Month':
        return { start: startOfMonth(now), end: endOfMonth(now) };
      case 'Year':
        return { start: startOfYear(now), end: endOfYear(now) };
      case 'Custom': {
        const selected = customDate ? new Date(`${customDate}T00:00:00`) : new Date();
        if (isNaN(selected.getTime())) {
           return { start: startOfDay(now), end: endOfDay(now) };
        }
        return { start: startOfDay(selected), end: endOfDay(selected) };
      }
      default:
        return { start: startOfDay(now), end: endOfDay(now) };
    }
  }, [filterType, customDate]);
  
  const filteredTransactions = useMemo(() => {
    return activeTransactions.filter(t => {
      const tDate = parseToLocalDate(t.date);
      return isWithinInterval(tDate, dateRange);
    });
  }, [activeTransactions, dateRange]);

  const totalSalesAllTime = activeTransactions
    .filter(t => t.type === 'sale')
    .reduce((sum, t) => sum + Math.abs(t.amount || 0), 0);

  const totalCostOfGoods = activeProducts.reduce((sum, p) => {
    if ((p as any).variants && (p as any).variants.length > 0) {
      return sum + (p as any).variants.reduce((vSum: number, v: any) => {
        const qty = v.quantity || 0;
        const bp = v.buyingPrice || 0;
        const exps = (v.expenses || []).reduce((eSum: number, e: any) => eSum + (e.amount || 0), 0);
        return vSum + (qty * bp) + exps;
      }, 0);
    } else {
      const qty = p.stock || (p as any).quantity || 0;
      const bp = (p as any).costPrice || (p as any).buyingPrice || 0;
      const exps = ((p as any).expenses || []).reduce((eSum: number, e: any) => eSum + (e.amount || 0), 0);
      return sum + (qty * bp) + exps;
    }
  }, 0);

  const totalPurchases = totalCostOfGoods;
  const goodsAvailableForSale = totalCostOfGoods - totalSalesAllTime;

  const totalSales = filteredTransactions.reduce((acc, t) => acc + (t.sales || 0), 0);
  const totalExpenses = filteredTransactions.reduce((acc, t) => acc + (t.expenses || 0), 0);
  const netProfit = totalSales - totalExpenses;

  const productPerformance = useMemo(() => {
    const stats: Record<string, { id: string; name: string; stock: number; sold: number; sales: number; profit: number }> = {};
    activeProducts.forEach(p => {
       stats[p.id] = { id: p.id, name: p.name, stock: p.stock || 0, sold: 0, sales: 0, profit: 0 };
    });
    
    filteredTransactions.filter(t => t.type === 'sale').forEach(t => {
       if (t.items && Array.isArray(t.items)) {
         t.items.forEach(item => {
           const pid = item.productId;
           if (pid && stats[pid]) {
             stats[pid].sold += item.quantity || 1;
             stats[pid].sales += (item.quantity || 1) * (item.price || 0);
             const p = activeProducts.find(x => x.id === pid);
             const cost = p ? (p.costPrice || (p as any).expenseAmount || 0) : 0;
             const profit = ((item.price || 0) - cost) * (item.quantity || 1);
             stats[pid].profit += profit;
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

    const productsArray = Object.values(stats);
    if (productsArray.length === 0) return { best: null, worst: null };

    productsArray.sort((a, b) => {
      if (b.sold !== a.sold) return b.sold - a.sold;
      return b.sales - a.sales;
    });
    
    const best = productsArray[0];
    const worst = productsArray[productsArray.length - 1];

    if (!best || best.sold === 0) {
       // if even best is 0, just return first and last as is, or none
       return { best: productsArray[0] || null, worst: productsArray[productsArray.length - 1] || null };
    }

    return { best, worst };
  }, [filteredTransactions, activeProducts]);

  // Outstanding debts
  const totalDebitsCustomers = activeDebts
    .filter(d => d.type === 'customer' && d.status !== 'paid')
    .reduce((sum, d) => sum + d.amount, 0);

  const totalDebitsSuppliers = activeDebts
    .filter(d => d.type === 'supplier' && d.status !== 'paid')
    .reduce((sum, d) => sum + d.amount, 0);

  // Profit Insights best and worst days for the CURRENT MONTH
  const dailyStats = useMemo(() => {
    const daily: Record<string, { income: number; expenses: number }> = {};
    const now = new Date();
    
    // Filter transactions to only include the current month
    const currentMonthTransactions = activeTransactions.filter(t => {
      const tDate = parseToLocalDate(t.date);
      return tDate.getMonth() === now.getMonth() && tDate.getFullYear() === now.getFullYear();
    });

    let currentMonthNetProfit = 0;

    currentMonthTransactions.forEach(t => {
      const day = t.date ? t.date.split('T')[0] : new Date().toLocaleDateString('en-CA');
      if (!daily[day]) daily[day] = { income: 0, expenses: 0 };
      daily[day].income += (t.sales || 0);
      daily[day].expenses += (t.expenses || 0);
      currentMonthNetProfit += (t.sales || 0) - (t.expenses || 0);
    });
    
    let bestDay = { date: format(new Date(), 'yyyy-MM-dd'), profit: 0 };
    let worstDay = { date: format(new Date(), 'yyyy-MM-dd'), profit: 0 };
    
    Object.entries(daily).forEach(([day, stats], idx) => {
      const p = stats.income - stats.expenses;
      if (idx === 0 || p > bestDay.profit) bestDay = { date: day, profit: p };
      if (idx === 0 || p < worstDay.profit) worstDay = { date: day, profit: p };
    });
    
    const daysInPeriod = Object.keys(daily).length || 1;
    const avg = currentMonthNetProfit / (daysInPeriod > 0 ? daysInPeriod : 1);
    
    return { bestDay, worstDay, avg };
  }, [activeTransactions]);

  // Tx lists
  const displayTxs = useMemo(() => {
    let list = [...filteredTransactions].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    if (txTab === 'Sales') list = list.filter(t => t.type === 'sale');
    if (txTab === 'Expenses') list = list.filter(t => t.type === 'expense');
    return list.slice(0, 5); // top 5 recent
  }, [filteredTransactions, txTab]);

  // Recurring Expenses Alert
  const recurringAlerts = useMemo(() => {
    return activeTransactions.filter(t => t.isRecurring && t.dueDate).filter(t => {
      const due = new Date(t.dueDate!);
      const today = new Date();
      const diffTime = due.getTime() - today.getTime();
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      return diffDays >= 0 && diffDays <= 3; // within next 3 days including today
    });
  }, [activeTransactions]);

  // Low Stock Alert
  const lowStockAlerts = useMemo(() => {
    return activeProducts.filter(p => {
      const currentStock = p.stock || (p as any).quantity || 0;
      const threshold = p.minStock ?? p.lowStockThreshold ?? 5;
      return currentStock <= threshold;
    });
  }, [activeProducts]);

  // Debts Alert
  const debtAlerts = useMemo(() => {
    return activeDebts.filter(d => d.status !== 'paid' && d.dueDate).filter(d => {
      const due = new Date(d.dueDate!);
      const today = new Date();
      const diffTime = due.getTime() - today.getTime();
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      return diffDays >= 0 && diffDays <= 3; // within next 3 days including today
    });
  }, [activeDebts]);

  // Product Expiry Alert
  const expiryAlerts = useMemo(() => {
    const alerts: { product: string; daysLeft: number; threshold: string; expiryDate: string }[] = [];
    activeProducts.forEach(p => {
      if (p.expiryDate) {
        const expiry = new Date(p.expiryDate);
        const today = new Date();
        expiry.setHours(0,0,0,0);
        today.setHours(0,0,0,0);
        
        const diffTime = expiry.getTime() - today.getTime();
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
        
        if (diffDays <= 365) {
          let threshold = '';
          if (diffDays < 0) threshold = 'Expired';
          else if (diffDays <= 1) threshold = '1 day';
          else if (diffDays <= 3) threshold = '3 days';
          else if (diffDays <= 21) threshold = '3 weeks';
          else if (diffDays <= 30) threshold = '1 month';
          else threshold = '1 year';
          
          alerts.push({ product: p.name, daysLeft: diffDays, threshold, expiryDate: p.expiryDate });
        }
      }
    });
    // Sort by days left (closest first)
    return alerts.sort((a, b) => a.daysLeft - b.daysLeft);
  }, [activeProducts]);

  return (
    <div className="pb-10 pt-2 space-y-6">
      <div className="flex flex-col gap-4 mb-4">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-black text-gray-900 tracking-tight">Overview</h1>
            <p className="text-gray-500 text-sm mt-0.5">Welcome back,<br/>{currentUser?.name || 'John'}</p>
          </div>
        </div>
        <div className="flex flex-col gap-2">
          <div className="flex bg-white rounded-xl shadow-sm border border-gray-100 p-1 divide-x divide-gray-50 max-w-full overflow-x-auto no-scrollbar">
            {(['Today', 'Week', 'Month', 'Year', 'Custom'] as FilterType[]).map(tab => (
              <button 
                key={tab}
                onClick={() => setFilterType(tab)}
                className={cn(
                  "px-3 py-1.5 text-sm font-medium transition-all rounded-lg whitespace-nowrap flex-1",
                  filterType === tab ? "text-blue-600 bg-blue-50" : "text-gray-500 hover:text-gray-900 hover:bg-gray-50"
                )}
              >
                {tab}
              </button>
            ))}
          </div>
          {filterType === 'Custom' && (
            <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-3 animate-in slide-in-from-top-2 duration-200">
               <label className="block text-xs font-bold text-gray-500 uppercase tracking-widest mb-2">Select Date</label>
               <input 
                 type="date" 
                 value={customDate}
                 onChange={e => setCustomDate(e.target.value)}
                 className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2 text-sm outline-none focus:border-blue-500" 
               />
            </div>
          )}
        </div>
      </div>

      {lowStockAlerts.length > 0 && (
        <div className="bg-red-50 border border-red-200 rounded-[1.25rem] p-4 flex flex-col gap-3 mb-6">
          <h3 className="text-red-800 font-bold flex items-center gap-2 text-sm">
            <span>⚠️</span> Low Stock Alerts
          </h3>
          <div className="space-y-2 max-h-48 overflow-y-auto pr-1 custom-scrollbar">
            {lowStockAlerts.map(p => (
              <div key={p.id} className="bg-white/60 p-3 rounded-lg flex justify-between items-center text-sm">
                <div>
                  <p className="font-bold text-red-900">{p.name}</p>
                  <p className="text-xs text-red-700 mt-0.5">Threshold: {p.minStock ?? p.lowStockThreshold ?? 5}</p>
                </div>
                <div className="text-right">
                  <p className="font-bold text-red-900">{p.stock || (p as any).quantity || 0} in stock</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {recurringAlerts.length > 0 && (
        <div className="bg-yellow-50 border border-yellow-200 rounded-[1.25rem] p-4 flex flex-col gap-3 mb-6">
          <h3 className="text-yellow-800 font-bold flex items-center gap-2 text-sm">
            <span>⚠️</span> Upcoming Recurring Expenses
          </h3>
          <div className="space-y-2">
            {recurringAlerts.map(t => (
              <div key={t.id} className="bg-white/60 p-3 rounded-lg flex justify-between items-center text-sm">
                <div>
                  <p className="font-bold text-yellow-900">{t.description || t.category || 'Expense'}</p>
                  <p className="text-xs text-yellow-700 mt-0.5">Due: {new Date(t.dueDate!).toLocaleDateString()}</p>
                </div>
                <div className="text-right">
                  <p className="font-bold text-yellow-900">UGX {(t.amount || t.expenses || 0).toLocaleString()}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {debtAlerts.length > 0 && (
        <div className="bg-orange-50 border border-orange-200 rounded-[1.25rem] p-4 flex flex-col gap-3 mb-6">
          <h3 className="text-orange-800 font-bold flex items-center gap-2 text-sm">
            <span>⚠️</span> Upcoming Debits Due
          </h3>
          <div className="space-y-2">
            {debtAlerts.map(d => (
              <div key={d.id} className="bg-white/60 p-3 rounded-lg flex justify-between items-center text-sm">
                <div>
                  <p className="font-bold text-orange-900">
                    <span className="capitalize">{d.type || 'Customer'}</span>: {d.customerName || d.name || 'Unknown'}
                  </p>
                  <p className="text-xs text-orange-700 mt-0.5">Due: {new Date(d.dueDate!).toLocaleDateString()}</p>
                </div>
                <div className="text-right">
                  <p className="font-bold text-orange-900">UGX {(d.amount || 0).toLocaleString()}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {expiryAlerts.length > 0 && (
        <div className="bg-purple-50 border border-purple-200 rounded-[1.25rem] p-4 flex flex-col gap-3 mb-6">
          <h3 className="text-purple-800 font-bold flex items-center gap-2 text-sm">
            <span>⚠️</span> Product Expiry Alerts
          </h3>
          <div className="space-y-2 max-h-48 overflow-y-auto pr-1 custom-scrollbar">
            {expiryAlerts.map((alert, i) => (
              <div key={i} className="bg-white/60 p-3 rounded-lg flex justify-between items-center text-sm">
                <div>
                  <p className="font-bold text-purple-900">{alert.product}</p>
                  <p className="text-xs text-purple-700 mt-0.5">Expiring in: {alert.threshold}</p>
                </div>
                <div className="text-right">
                  <p className="font-medium text-purple-800 text-xs">{new Date(alert.expiryDate).toLocaleDateString()}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeProducts.reduce((acc, p) => acc + (p.stock || 0), 0) > (settings.stockAlertMinLevel ?? 10) ? (
        <div className="bg-[#f0fdf4] border border-[#dcfce7] rounded-[1.25rem] p-4 flex items-start gap-4 mb-6">
          <div className="bg-[#16a34a] text-white rounded p-1 mt-0.5"><CheckSquare size={16}/></div>
          <div>
            <h3 className="text-[#16a34a] font-bold">Stock level is sufficient.</h3>
            <p className="text-[#16a34a] text-sm opacity-85 mt-0.5">Total stock: {activeProducts.reduce((acc, p) => acc + (p.stock || 0), 0)}</p>
          </div>
        </div>
      ) : (
        <div className="bg-[#fef3f2] border border-[#fee4e2] rounded-[1.25rem] p-4 flex items-start gap-4 mb-6">
          <div className="bg-[#d92d20] text-white rounded p-1 mt-0.5">
             <svg width="16" height="16" viewBox="0 0 12 12" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M6 3V6M6 9H6.01M1 11H11L6 1L1 11Z" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
             </svg>
          </div>
          <div>
            <h3 className="text-[#d92d20] font-bold">Stock level insufficient.</h3>
            <p className="text-[#d92d20] text-sm opacity-85 mt-0.5">Total stock: {activeProducts.reduce((acc, p) => acc + (p.stock || 0), 0)}</p>
          </div>
        </div>
      )}

      {/* Main Blue Card */}
      <div className="bg-[#1e5eff] rounded-[2rem] p-7 text-white flex flex-col relative overflow-hidden shadow-xl shadow-blue-600/20">
        <div className="flex justify-between items-start mb-6">
          <div className="bg-white/20 p-3 rounded-2xl">
            <DollarSign size={24} />
          </div>
          <div className="bg-white/20 px-4 py-1.5 rounded-full text-sm font-medium backdrop-blur-sm">
            {filterType}
          </div>
        </div>
        <p className="text-white text-[11px] font-bold uppercase tracking-[0.2em] mb-2 opacity-90">
          {filterType === 'Today' ? 'TODAYS TOTAL SALES' : filterType === 'Custom' ? 'CUSTOM TOTAL SALES' : `${filterType.toUpperCase()}S TOTAL SALES`}
        </p>
        <div className="flex items-baseline gap-1.5 mb-5">
          <span className="text-xl font-bold opacity-90 mr-1">UGX</span>
          <span className="text-4xl font-black">{totalSales.toLocaleString()}</span>
        </div>
        <div className="mt-1">
          <span className={cn(
            "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium",
            netProfit >= 0 ? "bg-[#35df74]/20 text-[#35df74]" : "bg-[#605BFF] text-white/90" 
          )}>
            {netProfit >= 0 ? <TrendingUp size={16} /> : <TrendingDown size={16} />}
            {netProfit >= 0 ? 'Net Profit:' : 'Net Loss:'} UGX {netProfit.toLocaleString()}
          </span>
        </div>
      </div>

      {/* Scrollable Summary Cards */}
      <div className="flex overflow-x-auto gap-4 pb-2 snap-x [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
        <div className="min-w-[75%] sm:min-w-[240px] flex-shrink-0 snap-start bg-white rounded-3xl p-6 border border-gray-100 shadow-sm flex flex-col">
          <div className="flex items-center gap-3 mb-5">
            <div className="bg-red-50 text-red-600 p-2.5 rounded-[0.8rem] shrink-0">
              <ArrowDownRight size={20} strokeWidth={2.5} />
            </div>
            <span className="text-sm text-gray-500 font-medium tracking-wide leading-tight">Total Expenses</span>
          </div>
          <div className="mt-auto pt-2 break-words text-wrap">
             <span className="text-xs text-gray-400 font-bold mr-1.5">UGX</span>
             <span className="text-2xl font-black text-gray-900 tracking-tight break-all">{totalExpenses.toLocaleString()}</span>
          </div>
        </div>
        
        <div className="min-w-[75%] sm:min-w-[240px] flex-shrink-0 snap-start bg-white rounded-3xl p-6 border border-gray-100 shadow-sm flex flex-col">
          <div className="flex items-center gap-3 mb-5">
            <div className="bg-blue-50 text-blue-600 p-2.5 rounded-[0.8rem] shrink-0">
              <ShoppingCart size={20} strokeWidth={2.5} />
            </div>
            <span className="text-sm text-gray-500 font-medium tracking-wide leading-tight">Total Purchases</span>
          </div>
          <div className="mt-auto pt-2 break-words text-wrap">
             <span className="text-xs text-gray-400 font-bold mr-1.5">UGX</span>
             <span className="text-2xl font-black text-gray-900 tracking-tight break-all">{totalPurchases.toLocaleString()}</span>
          </div>
        </div>

        <div className="min-w-[75%] sm:min-w-[240px] flex-shrink-0 snap-start bg-white rounded-3xl p-6 border border-gray-100 shadow-sm flex flex-col">
          <div className="flex items-center gap-3 mb-5">
            <div className="bg-purple-50 text-purple-600 p-2.5 rounded-[0.8rem] shrink-0">
              <Layers size={20} strokeWidth={2.5} />
            </div>
            <span className="text-sm text-gray-500 font-medium tracking-wide leading-tight">Goods Available for Sale</span>
          </div>
          <div className="mt-auto pt-2 break-words text-wrap">
             <span className="text-xs text-gray-400 font-bold mr-1.5">UGX</span>
             <span className="text-2xl font-black text-gray-900 tracking-tight break-all">{goodsAvailableForSale.toLocaleString()}</span>
          </div>
        </div>
      </div>

      {activeTargets.length > 0 && (
        <div className="bg-white rounded-3xl p-6 border border-gray-100 shadow-sm">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-2">
              <div className="text-emerald-500"><Target size={18} strokeWidth={2.5} /></div>
              <h3 className="font-bold text-gray-900 tracking-wide text-base">Targets</h3>
            </div>
            <button onClick={() => navigate('/targets')} className="text-xs font-bold text-blue-600 flex items-center gap-0.5 tracking-wide">
              Manage <ArrowUpRight size={14}/>
            </button>
          </div>
          
          <div className="grid gap-4">
            {activeTargets.map((target) => {
              const now = new Date();
              let start = startOfDay(now);
              let end = endOfDay(now);
              if (target.period === 'weekly') {
                start = startOfWeek(now, { weekStartsOn: 1 });
                end = endOfWeek(now, { weekStartsOn: 1 });
              } else if (target.period === 'monthly') {
                start = startOfMonth(now);
                end = endOfMonth(now);
              }
              
              const periodTransactions = activeTransactions.filter(t => {
                const tDate = parseToLocalDate(t.date);
                return tDate >= start && tDate <= end;
              });
              
              const achieved = periodTransactions.reduce((sum, t) => sum + (target.category === 'Profits' ? ((t.sales || 0) - (t.expenses || 0)) : (t.sales || 0)), 0);
              const progress = Math.min((achieved / (target.targetAmount || 1)) * 100, 100);

              return (
                <div key={target.id} className="bg-gray-50 rounded-2xl p-4 transition-colors hover:bg-gray-100">
                   <div className="flex justify-between items-center mb-2.5">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-gray-900 text-sm capitalize">{target.period} {target.category || 'Sales'}</span>
                      </div>
                      <span className="text-xs font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-md">{progress.toFixed(1)}%</span>
                   </div>
                   <div className="h-2 w-full bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden mb-3">
                      <div 
                        className={cn(
                          "h-full rounded-full transition-all duration-1000",
                          progress >= 100 ? "bg-green-500" : "bg-emerald-500"
                        )}
                        style={{ width: `${progress}%` }}
                      />
                   </div>
                   <div className="flex justify-between items-center text-xs">
                     <span className="text-gray-500 font-medium tracking-wide">Achieved: <span className="font-bold text-gray-900">UGX {achieved.toLocaleString()}</span></span>
                     <span className="text-gray-500 font-medium tracking-wide">Target: <span className="font-bold text-gray-900">UGX {target.targetAmount?.toLocaleString()}</span></span>
                   </div>
                </div>
              )
            })}
          </div>
        </div>
      )}

      {/* Profit Insights */}
      <div className="bg-white rounded-3xl p-6 border border-gray-100 shadow-sm">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-2">
            <div className="text-yellow-500"><TrendingUp size={18} strokeWidth={2.5}/></div> 
            <h3 className="font-bold text-gray-900 tracking-wide text-base">Profit Insights ({format(new Date(), 'MMMM')})</h3>
          </div>
          <button onClick={() => navigate('/product-performance')} className="text-xs font-bold text-blue-600 flex items-center gap-0.5 tracking-wide">
            View all <ArrowUpRight size={14}/>
          </button>
        </div>
        
        <div className="bg-gray-50 rounded-2xl p-4 mb-3 flex flex-col sm:flex-row justify-between sm:items-center gap-2 transition-colors hover:bg-gray-100">
          <div>
            <p className="text-xs text-gray-500 font-medium mb-0.5">Best Day</p>
            <p className="font-bold text-gray-900 text-sm tracking-wide">{dailyStats.bestDay.date}</p>
          </div>
          <div className="break-words text-wrap max-w-[100%] sm:max-w-[60%] sm:text-right">
            <p className="font-bold text-green-600 text-lg sm:text-base break-all">+UGX {dailyStats.bestDay.profit.toLocaleString()}</p>
          </div>
        </div>
        
        <div className="bg-gray-50 rounded-2xl p-4 mb-3 flex flex-col sm:flex-row justify-between sm:items-center gap-2 transition-colors hover:bg-gray-100">
          <div>
            <p className="text-xs text-gray-500 font-medium mb-0.5">Worst Day</p>
            <p className="font-bold text-gray-900 text-sm tracking-wide">{dailyStats.worstDay.date}</p>
          </div>
          <div className="break-words text-wrap max-w-[100%] sm:max-w-[60%] sm:text-right">
            <p className="font-bold text-red-600 text-lg sm:text-base break-all">{dailyStats.worstDay.profit > 0 ? '+' : ''}UGX {dailyStats.worstDay.profit.toLocaleString()}</p>
          </div>
        </div>
        
        <div className="bg-gray-50 rounded-2xl p-4 flex flex-col sm:flex-row justify-between sm:items-center gap-2 transition-colors hover:bg-gray-100">
          <p className="text-xs sm:text-[13px] text-gray-500 font-medium">Daily Average</p>
          <div className="break-words text-wrap max-w-[100%] sm:max-w-[60%] sm:text-right">
            <p className="font-bold text-blue-600 text-lg sm:text-base break-all">UGX {dailyStats.avg.toLocaleString(undefined, {maximumFractionDigits:0})}</p>
          </div>
        </div>
      </div>

      {/* Product Performance placeholder block */}
      <div className="bg-white rounded-3xl p-6 border border-gray-100 shadow-sm">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-2">
            <Package size={18} strokeWidth={2.5} className="text-purple-600" />
            <h3 className="font-bold text-gray-900 tracking-wide text-base">Product Performance</h3>
          </div>
          <button onClick={() => navigate('/product-performance')} className="text-xs font-bold text-blue-600 flex items-center gap-0.5 tracking-wide">
            View all <ArrowUpRight size={14}/>
          </button>
        </div>
        
        {productPerformance.best ? (
          <div className="bg-[#f0fdf4] rounded-[1.25rem] p-5 mb-4">
             <div className="flex justify-between items-start mb-5">
               <div>
                 <p className="text-[10px] font-bold text-green-600 uppercase tracking-widest mb-1.5">MOST SOLD</p>
                 <p className="font-bold text-gray-900 text-[1.1rem]">{(productPerformance.best as any).name || 'Unknown'}</p>
               </div>
               <div className="text-right">
                 <p className="text-[11px] text-gray-500 font-medium mb-1">In Stock</p>
                 <p className="font-bold text-gray-900 text-sm">{(productPerformance.best as any).stock || 0}</p>
               </div>
             </div>
             <div className="flex justify-between items-center border-t border-green-100/60 pt-4">
               <div>
                 <p className="text-[10px] text-gray-500 font-medium mb-1">SOLD</p>
                 <p className="font-bold text-gray-900">{(productPerformance.best as any).sold || 0}</p>
               </div>
               <div>
                 <p className="text-[10px] text-gray-500 font-medium mb-1">SALES</p>
                 <p className="font-bold text-gray-900">UGX {(productPerformance.best as any).sales?.toLocaleString() || 0}</p>
               </div>
               <div>
                 <p className="text-[10px] text-gray-500 font-medium mb-1">PROFIT</p>
                 <p className="font-bold text-green-600">UGX {(productPerformance.best as any).profit?.toLocaleString() || 0}</p>
               </div>
             </div>
          </div>
        ) : null}

        {productPerformance.worst ? (
          <div className="bg-[#fff1f2] rounded-[1.25rem] p-5">
             <div className="flex justify-between items-start mb-5">
               <div>
                 <p className="text-[10px] font-bold text-red-600 uppercase tracking-widest mb-1.5">WORST PRODUCT</p>
                 <p className="font-bold text-gray-900 text-[1.1rem]">{(productPerformance.worst as any).name || 'Unknown'}</p>
               </div>
               <div className="text-right">
                 <p className="text-[11px] text-gray-500 font-medium mb-1">In Stock</p>
                 <p className="font-bold text-gray-900 text-sm">{(productPerformance.worst as any).stock || 0}</p>
               </div>
             </div>
             <div className="flex justify-between items-center border-t border-red-100/60 pt-4">
               <div>
                 <p className="text-[10px] text-gray-500 font-medium mb-1">SOLD</p>
                 <p className="font-bold text-gray-900">{(productPerformance.worst as any).sold || 0}</p>
               </div>
               <div>
                 <p className="text-[10px] text-gray-500 font-medium mb-1">SALES</p>
                 <p className="font-bold text-gray-900">UGX {(productPerformance.worst as any).sales?.toLocaleString() || 0}</p>
               </div>
               <div>
                 <p className="text-[10px] text-gray-500 font-medium mb-1">PROFIT</p>
                 <p className="font-bold text-green-600">UGX {(productPerformance.worst as any).profit?.toLocaleString() || 0}</p>
               </div>
             </div>
          </div>
        ) : null}

        {!productPerformance.best && !productPerformance.worst && (
          <div className="text-center py-6 bg-gray-50 rounded-2xl">
            <p className="text-sm text-gray-500">No product performance data for this period.</p>
          </div>
        )}
      </div>

      {/* Outstanding Debts */}
      <div className="bg-white rounded-3xl p-6 border border-gray-100 shadow-sm">
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-2">
            <div className="text-red-500"><TrendingDown size={18} strokeWidth={2.5}/></div>
            <h3 className="font-bold text-gray-900 tracking-wide text-base">Outstanding Debts</h3>
          </div>
          <ArrowUpRight size={18} className="text-gray-400" />
        </div>
        
        <div className="flex justify-end mb-4">
          <button onClick={() => navigate('/debts')} className="text-xs font-bold text-blue-600 flex items-center gap-0.5 tracking-wide">View all <ArrowUpRight size={14}/></button>
        </div>
        
        <div className="bg-[#f0fdf4] rounded-[1.25rem] p-4.5 mb-3 flex justify-between items-center">
          <div className="flex gap-3.5 items-center">
            <div className="bg-green-100/70 text-green-600 p-2.5 rounded-[0.8rem]"><ArrowDownRight size={18} strokeWidth={2.5}/></div>
            <div>
              <p className="font-bold text-[13px] text-gray-900">To Receive</p>
              <p className="text-[11px] text-gray-500 font-medium mt-0.5">From customers</p>
            </div>
          </div>
          <p className="font-bold text-green-600 text-[1.1rem]">UGX {totalDebitsCustomers.toLocaleString()}</p>
        </div>
        
        <div className="bg-[#fff1f2] rounded-[1.25rem] p-4.5 flex justify-between items-center">
          <div className="flex gap-3.5 items-center">
            <div className="bg-red-100/70 text-red-600 p-2.5 rounded-[0.8rem]"><ArrowUpRight size={18} strokeWidth={2.5}/></div>
            <div>
              <p className="font-bold text-[13px] text-gray-900">To Pay</p>
              <p className="text-[11px] text-gray-500 font-medium mt-0.5">To suppliers</p>
            </div>
          </div>
          <p className="font-bold text-red-600 text-[1.1rem]">UGX {totalDebitsSuppliers.toLocaleString()}</p>
        </div>
      </div>

      {/* Recent Transactions */}
      <div className="bg-white rounded-3xl p-6 border border-gray-100 shadow-sm">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-2">
            <DollarSign size={18} strokeWidth={2.5} className="text-[#16a34a]" />
            <h3 className="font-bold text-gray-900 tracking-wide text-base">Recent Transactions</h3>
          </div>
          <ArrowUpRight size={18} className="text-gray-400" />
        </div>
        
        <div className="flex gap-1.5 p-1 bg-gray-50 rounded-[0.9rem] mb-6 w-fit border border-gray-100/50">
          <button className={`px-4 py-1.5 text-xs font-bold rounded-lg transition-colors ${txTab === 'All' ? 'bg-white shadow-sm text-gray-900' : 'text-gray-400 hover:text-gray-700'}`} onClick={() => setTxTab('All')}>All</button>
          <button className={`px-4 py-1.5 text-xs font-bold rounded-lg transition-colors ${txTab === 'Sales' ? 'bg-white shadow-sm text-gray-900' : 'text-gray-400 hover:text-gray-700'}`} onClick={() => setTxTab('Sales')}>Sales</button>
          <button className={`px-4 py-1.5 text-xs font-bold rounded-lg transition-colors ${txTab === 'Expenses' ? 'bg-white shadow-sm text-gray-900' : 'text-gray-400 hover:text-gray-700'}`} onClick={() => setTxTab('Expenses')}>Expenses</button>
        </div>
        
        <div className="flex justify-start mb-5">
           <button onClick={() => navigate('/history')} className="text-xs font-bold text-blue-600 flex items-center gap-0.5 tracking-wide">View all <ArrowUpRight size={14}/></button>
        </div>

        <div className="space-y-4">
          {displayTxs.length === 0 ? (
             <p className="text-sm text-gray-500 py-4 text-center bg-gray-50/50 rounded-2xl">No recent transactions to display.</p>
          ) : (
            displayTxs.map(t => (
             <div key={t.id} className="border border-gray-100 rounded-[1.25rem] p-4 flex justify-between items-center bg-white shadow-[0_2px_10px_-4px_rgba(0,0,0,0.05)] hover:border-gray-200 transition-colors">
               <div className="flex gap-3 items-center">
                  <div className={`p-2.5 rounded-[0.8rem] ${t.type === 'sale' ? 'bg-green-50 text-green-600' : 'bg-red-50 text-red-600'}`}>
                     {t.type === 'sale' ? <TrendingUp size={18} strokeWidth={2.5}/> : <TrendingDown size={18} strokeWidth={2.5}/>}
                  </div>
                  <div>
                     <div className="flex items-center gap-2 mb-1">
                       <p className="font-bold text-gray-900 text-sm tracking-wide">{t.type === 'sale' ? 'Sale' : 'Expense'}</p>
                       <span className="text-[10px] font-semibold bg-gray-100 text-gray-500 px-2 py-0.5 rounded-md tracking-wider uppercase">{t.category || (t.type === 'sale' ? 'Sale' : 'Expense')}</span>
                     </div>
                     <div className="flex items-center gap-1.5 text-gray-400 text-[11px] font-medium">
                       <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
                       <span>{formatLocalDateWithoutTime(t.date)}</span>
                     </div>
                  </div>
               </div>
               <div className="text-right">
                 <p className={`font-bold text-[13px] ${t.type === 'sale' ? 'text-green-600' : 'text-red-600'}`}>
                   {t.type === 'sale' ? '+' : ''}{t.amount?.toLocaleString()}
                 </p>
                 <p className="text-[10px] text-gray-400 font-bold mt-1.5 tracking-wider uppercase">{t.paymentType || 'CASH'}</p>
               </div>
             </div>
            ))
          )}
        </div>
      </div>

      <div className="py-2"></div>
    </div>
  );
}
