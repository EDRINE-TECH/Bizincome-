import React, { useEffect, useState } from 'react';
import { BrowserRouter as Router, Routes, Route, useLocation } from 'react-router-dom';

import { useAppStore } from './store/useStore';
import { cn } from './lib/utils';
import { SplashScreen } from './components/SplashScreen';

// Screens
import { Dashboard } from './screens/Dashboard';
import { Inventory } from './screens/Inventory';
import { Suppliers } from './screens/Suppliers';
import { TransactionHistory } from './screens/TransactionHistory';
import { Reports } from './screens/Reports';
import { Debts } from './screens/Debts';
import { Categories } from './screens/Categories';
import { Settings } from './screens/Settings';
import { SaleScreen } from './screens/SaleScreen';
import { LoginScreen } from './screens/LoginScreen';
import { SetupScreen } from './screens/SetupScreen';
import { SelectBusinessScreen } from './screens/SelectBusinessScreen';
import { AdminGenerator } from './screens/AdminGenerator';
import { AddExpense } from './screens/AddExpense';
import { AddPurchase } from './screens/AddPurchase';
import { AddOtherIncome } from './screens/AddOtherIncome';
import { Attendance } from './screens/Attendance';
import { Discrepancies } from './screens/Discrepancies';
import { BusinessManagement } from './screens/BusinessManagement';
import { DiscountManagement } from './screens/DiscountManagement';
import { Reminders } from './screens/Reminders';
import { ReturnInwards } from './screens/ReturnInwards';
import { ReturnOutwards } from './screens/ReturnOutwards';
import { Targets } from './screens/Targets';
import { CustomersScreen } from './screens/CustomersScreen';
import { SystemFormulas } from './screens/SystemFormulas';
import { DataManagement } from './screens/DataManagement';
import { ProductPerformance } from './screens/ProductPerformance';
import { ActivationScreen } from './screens/ActivationScreen';

import { Layout } from './components/Layout';
import { useAutoBackup } from './hooks/useAutoBackup';
import { useRecurringExpenses } from './hooks/useRecurringExpenses';
import { useAutoLogout } from './hooks/useAutoLogout';
import { useRealtimeSync } from './hooks/useRealtimeSync';
import { OfflineIndicator } from './components/OfflineIndicator';
import { InstallPWA } from './components/InstallPWA';

function AppContent() {
  const { currentUser, currentBusiness, businesses, users, setupInitialData, setCurrentBusiness, login, settings, _hasHydrated } = useAppStore();
  
  const [showSplash, setShowSplash] = useState(true);

  useAutoBackup();
  useRecurringExpenses();
  useAutoLogout();
  useRealtimeSync();

  const [_, setTick] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setTick(t => t + 1);
    }, 60000); // Check every minute
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    let id = localStorage.getItem('deviceId');
    if (!id) {
      const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
      let result = '';
      for (let i = 0; i < 10; i++) {
        result += chars.charAt(Math.floor(Math.random() * chars.length));
      }
      localStorage.setItem('deviceId', result);
    }
  }, []);

  useEffect(() => {
    if (!currentBusiness && (businesses?.length || 0) > 0) {
      setCurrentBusiness(businesses[0].id);
    }
  }, [(businesses?.length || 0), currentBusiness, setCurrentBusiness, currentUser]);

  const location = useLocation();
  const isSetupRoute = location.pathname === '/setup';
  const isFullPage = ['/admin', '/login'].includes(location.pathname);

  if (!isFullPage && showSplash && !isSetupRoute) {
    return <SplashScreen onComplete={() => setShowSplash(false)} isReady={_hasHydrated} />;
  }

  // Fallback if hydration takes slightly longer
  if (!_hasHydrated) {
    return <SplashScreen onComplete={() => setShowSplash(false)} isReady={false} />;
  }

  if (isFullPage) {
    return (
      <Routes>
        <Route path="/admin" element={<AdminGenerator />} />
        <Route path="*" element={<Dashboard />} />
      </Routes>
    );
  }

  if (!currentUser) {
    return (
      <LoginScreen />
    );
  }

  const isActivated = settings?.activationExpiresAt && settings.activationExpiresAt > Date.now();
  if (!isActivated && currentUser.role !== 'owner') {
    // We could restrict this or just show it for anyone logged in
  }

  if (!isActivated) {
    return (
      <ActivationScreen />
    );
  }

  if ((businesses?.length || 0) === 0) {
    return <SetupScreen />;
  }

  if (!currentBusiness) {
    return <div className="min-h-screen bg-gray-50 flex items-center justify-center font-bold text-gray-400">Loading...</div>;
  }

  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<Dashboard />} />
        <Route path="/add" element={<SaleScreen />} />
        <Route path="/revenue" element={<SaleScreen />} />
        <Route path="/expenses" element={<AddExpense />} />
        <Route path="/purchases" element={<AddPurchase />} />
        <Route path="/other-income" element={<AddOtherIncome />} />
        <Route path="/inventory" element={<Inventory />} />
        <Route path="/suppliers" element={<Suppliers />} />
        <Route path="/history" element={<TransactionHistory />} />
        <Route path="/reports" element={<Reports />} />
        <Route path="/debts" element={<Debts />} />
        <Route path="/categories" element={<Categories />} />
        <Route path="/settings" element={<Settings />} />
        <Route path="/setup" element={<SetupScreen />} />
        <Route path="/select-business" element={<SelectBusinessScreen />} />
        <Route path="/attendance" element={<Attendance />} />
        <Route path="/discrepancies" element={<Discrepancies />} />
        <Route path="/business" element={<BusinessManagement />} />
        <Route path="/discounts" element={<DiscountManagement />} />
        <Route path="/reminders" element={<Reminders />} />
        <Route path="/returns/in" element={<ReturnInwards />} />
        <Route path="/returns/out" element={<ReturnOutwards />} />
        <Route path="/return-inwards" element={<ReturnInwards />} />
        <Route path="/return-outwards" element={<ReturnOutwards />} />
        <Route path="/targets" element={<Targets />} />
        <Route path="/customers" element={<CustomersScreen />} />
        <Route path="/system-formulas" element={<SystemFormulas />} />
        <Route path="/data-management" element={<DataManagement />} />
        <Route path="/product-performance" element={<ProductPerformance />} />
        <Route path="*" element={<Dashboard />} />
      </Route>
    </Routes>
  );
}

function App() {
  const { settings } = useAppStore();

  useEffect(() => {
    if (settings?.theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [settings?.theme]);

  return (
    <Router>
      <AppContent />
      <OfflineIndicator />
      <InstallPWA />
    </Router>
  );
}

export default App;
