import React, { useState } from 'react';
import { Outlet, NavLink, useLocation, Link, useNavigate } from 'react-router-dom';
import { Home, PlusCircle, MinusCircle, BarChart3, Settings, Package, CreditCard, Building2, LogOut, Users, ClipboardCheck, ArrowDownToLine, ShoppingCart, GripHorizontal } from 'lucide-react';
import { cn } from '../lib/utils';
import { useAppStore } from '../store/useStore';
import { EmployeeLogoutModal } from './EmployeeLogoutModal';
import { Footer } from './Footer';
import { isSupabaseConfigured } from '../lib/supabase';

export function Layout() {
  const location = useLocation();
  const navigate = useNavigate();
  const { currentBusiness, currentUser, setCurrentBusiness, logout } = useAppStore();
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const [showReturnsMenu, setShowReturnsMenu] = useState(false);

  const isOwner = currentUser?.role === 'owner';

  const getTitle = () => {
    switch (location.pathname) {
      case '/': return 'Dashboard';
      case '/add': return 'Add Sale';
      case '/expenses': return 'Add Expense';
      case '/add-purchase': return 'Add Purchase';
      case '/add-revenue': return 'Add Other Income';
      case '/inventory': return 'Products';
      case '/suppliers': return 'Suppliers';
      case '/summary': return 'Summary';
      case '/debts': return 'Debts';
      case '/reports': return 'Reports';
      case '/settings': return 'Settings';
      case '/attendance': return 'Attendance';
      default: return 'BizIncome';
    }
  };

  const handleLogout = () => {
    logout();
  };

  return (
    <div className="flex flex-col min-h-[100dvh] bg-gray-50 dark:bg-gray-950 text-gray-900 dark:text-gray-100 font-sans transition-colors">
      {/* Header */}
      <header className="bg-white dark:bg-gray-900 px-6 py-4 shadow-sm z-10 flex items-center justify-between sticky top-0 transition-colors">
        <div className="flex flex-col">
          <h1 className="text-xl font-semibold tracking-tight text-gray-900 dark:text-white">{getTitle()}</h1>
          {isSupabaseConfigured() && (
            <span className="text-[10px] font-semibold text-emerald-600 dark:text-emerald-400 flex items-center mt-0.5">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 mr-1 animate-pulse" />
              Cloud Sync Active
            </span>
          )}
        </div>
        
        <div className="flex items-center space-x-1">
          <button 
            onClick={() => setCurrentBusiness('')} // This will trigger SelectBusinessScreen
            className="flex items-center text-sm font-semibold text-gray-700 bg-gray-50/80 hover:bg-gray-100 rounded-xl py-1.5 px-3 mr-2 dark:text-gray-200 dark:bg-gray-800/50 dark:hover:bg-gray-800 transition-colors"
          >
            {currentBusiness?.logo ? (
              <div className="overflow-visible flex items-center justify-center mr-2">
                <img 
                  src={currentBusiness.logo} 
                  alt="Logo" 
                  className="object-contain rounded-md"
                  style={{
                    width: `${currentBusiness.appLogoWidth || 24}px`,
                    height: `${currentBusiness.appLogoHeight || 24}px`,
                    transform: `scale(${currentBusiness.appLogoScale || 1.0})`
                  }}
                />
              </div>
            ) : (
              <Building2 size={16} className="mr-2" />
            )}
            {currentBusiness?.name}
          </button>

          {isOwner && (
            <Link to="/settings" className="p-2 text-gray-500 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white transition-colors">
              <Settings size={20} />
            </Link>
          )}
          <button 
            onClick={() => setShowLogoutConfirm(true)}
            className="p-2 text-gray-500 hover:text-red-600 hover:bg-red-50 active:bg-red-100 dark:text-gray-400 dark:hover:text-red-400 dark:hover:bg-red-900/30 dark:active:bg-red-900/50 rounded-lg transition-colors"
            title="Log Out"
          >
            <LogOut size={20} />
          </button>
        </div>
      </header>

      {/* Logout Confirmation Modal */}
      {showLogoutConfirm && (
        <EmployeeLogoutModal 
          onCancel={() => setShowLogoutConfirm(false)}
          onConfirm={handleLogout}
        />
      )}

      {/* Returns Menu Modal */}
      {showReturnsMenu && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-xl max-w-sm w-full p-6 border border-gray-100 dark:border-gray-800 relative space-y-4">
            <h3 className="text-lg font-bold text-gray-900 dark:text-white text-center">Select Return Type</h3>
            <button
              onClick={() => { setShowReturnsMenu(false); navigate('/returns/in'); }}
              className="w-full py-3.5 px-4 bg-orange-100 dark:bg-orange-900/30 text-orange-700 dark:text-orange-400 font-semibold rounded-xl hover:bg-orange-200 dark:hover:bg-orange-900/50 transition-colors flex items-center justify-center"
            >
              <ArrowDownToLine size={20} className="mr-2" />
              Return In Wards
            </button>
            <button
              onClick={() => { setShowReturnsMenu(false); navigate('/returns/out'); }}
              className="w-full py-3.5 px-4 bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400 font-semibold rounded-xl hover:bg-blue-200 dark:hover:bg-blue-900/50 transition-colors flex items-center justify-center"
            >
              <ArrowDownToLine size={20} className="mr-2 rotate-180" />
              Return Out Wards
            </button>
            <button
              onClick={() => setShowReturnsMenu(false)}
              className="w-full py-2.5 px-4 mt-2 bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 font-medium rounded-xl hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1 p-4 pb-24">
        <div className="max-w-md mx-auto flex flex-col min-h-[calc(100vh-160px)]">
          <div className="flex-1">
            <Outlet />
          </div>
          
          <Footer />
        </div>
      </main>

      {/* Bottom Navigation */}
      <nav className="fixed bottom-0 left-0 right-0 bg-white dark:bg-gray-900 border-t border-gray-200 dark:border-gray-800 pb-safe transition-colors overflow-x-auto">
        <div className="max-w-md mx-auto flex justify-between items-center h-16 px-2 md:px-6 gap-1 md:gap-2">
          {isOwner && <NavItem to="/" icon={<Home size={22} />} label="Home" />}
          <NavItem to="/add" icon={<PlusCircle size={22} />} label="Sales" />
          <NavItem to="/expenses" icon={<MinusCircle size={22} />} label="Expenses" />
          {isOwner && (
            <button 
              onClick={() => setShowReturnsMenu(true)}
              className="flex flex-col items-center justify-center px-3 h-full space-y-1 transition-colors active:opacity-70 text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200"
            >
              <ArrowDownToLine size={22} />
              <span className="text-[9px] font-medium uppercase tracking-wider whitespace-nowrap">Returns</span>
            </button>
          )}
          {isOwner && <NavItem to="/inventory" icon={<Package size={22} />} label="Products" />}
          {isOwner && <NavItem to="/reports" icon={<BarChart3 size={22} />} label="Reports" />}
        </div>
      </nav>
    </div>
  );
}

function NavItem({ to, icon, label }: { to: string; icon: React.ReactNode; label: string }) {
  return (
    <NavLink
      to={to}
      className={({ isActive }) =>
        cn(
          "flex flex-col items-center justify-center px-3 h-full space-y-1 transition-colors active:opacity-70",
          isActive ? "text-blue-600 dark:text-blue-400" : "text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200"
        )
      }
    >
      {icon}
      <span className="text-[9px] font-medium uppercase tracking-wider whitespace-nowrap">{label}</span>
    </NavLink>
  );
}
