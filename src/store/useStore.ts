import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { hashPin, verifyPin } from '../lib/auth';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { 
  Transaction, Product, Debt, Business, User, Attendance, DiscrepancyLog, Reminder, Target, DiscountRule, Supplier, Summary, AppSettings, Customer 
} from '../types';
import { resolveActivationCode } from '../lib/activation';
import { 
  liveSyncUpsert, 
  liveSyncDelete, 
  liveSyncBulkUpsert, 
  liveSyncSettingsUpsert, 
  pullAllFromSupabase,
  syncFullStateToSupabase,
  fromDbRecord
} from '../lib/supabaseSync';

export type { Transaction, Product, Debt, Business, User, Attendance };

const mergeData = (local: any[], remote: any[]) => {
  if (!remote || !remote.length) return local || [];
  if (!local || !local.length) return remote;
  const map = new Map(local.map(i => [i.id, i]));
  remote.forEach(i => map.set(i.id, i));
  return Array.from(map.values());
};

const mergeSettings = (prevSettings: any, newSettings: any) => {
  const merged = { theme: 'light', currency: 'UGX', ...prevSettings, ...newSettings };

  const prevUpdated = prevSettings?.updatedAt || 0;
  const newUpdated = newSettings?.updatedAt || 0;

  const prevHasCode = !!prevSettings?.activationCode;
  const newHasCode = !!newSettings?.activationCode;

  // Always preserve activation code if one side is missing it
  if (newUpdated > prevUpdated && newHasCode) {
    merged.activationExpiresAt = newSettings.activationExpiresAt || 0;
    merged.activationCode = newSettings.activationCode;
    merged.planType = newSettings.planType;
  } else if (prevUpdated > newUpdated && prevHasCode) {
    merged.activationExpiresAt = prevSettings.activationExpiresAt || 0;
    merged.activationCode = prevSettings.activationCode;
    merged.planType = prevSettings.planType;
  } else if (newHasCode && !prevHasCode) {
    merged.activationExpiresAt = newSettings.activationExpiresAt || 0;
    merged.activationCode = newSettings.activationCode;
    merged.planType = newSettings.planType;
  } else if (prevHasCode && !newHasCode) {
    merged.activationExpiresAt = prevSettings.activationExpiresAt || 0;
    merged.activationCode = prevSettings.activationCode;
    merged.planType = prevSettings.planType;
  } else {
    // fallback to ts parsing if updatedAt is not conclusive
    let prevTs = 0;
    try {
      if (prevSettings?.activationCode) {
        const p = JSON.parse(atob(resolveActivationCode(prevSettings.activationCode)));
        prevTs = p.ts || 0;
      }
    } catch(e) {}

    let newTs = 0;
    try {
      if (newSettings?.activationCode) {
        const p = JSON.parse(atob(resolveActivationCode(newSettings.activationCode)));
        newTs = p.ts || 0;
      }
    } catch(e) {}

    const hasPrev = !!prevSettings?.activationCode;
    const hasNew = !!newSettings?.activationCode;

    if (hasPrev && hasNew) {
      if (prevTs > newTs) {
        merged.activationExpiresAt = prevSettings.activationExpiresAt || 0;
        merged.activationCode = prevSettings.activationCode;
        merged.planType = prevSettings.planType;
      } else {
        merged.activationExpiresAt = newSettings.activationExpiresAt || 0;
        merged.activationCode = newSettings.activationCode;
        merged.planType = newSettings.planType;
      }
    } else if (hasNew) {
      merged.activationExpiresAt = newSettings.activationExpiresAt || 0;
      merged.activationCode = newSettings.activationCode;
      merged.planType = newSettings.planType;
    } else if (hasPrev) {
      merged.activationExpiresAt = prevSettings.activationExpiresAt || 0;
      merged.activationCode = prevSettings.activationCode;
      merged.planType = prevSettings.planType;
    } else {
      merged.activationExpiresAt = prevSettings?.activationExpiresAt || newSettings?.activationExpiresAt || 0;
    }
  }

  merged.updatedAt = Math.max(prevUpdated, newUpdated);
  return merged;
};

interface AppState {
  _hasHydrated: boolean;
  setHasHydrated: (state: boolean) => void;
  transactions: Transaction[];
  products: Product[];
  debts: Debt[];
  users: User[];
  businesses: Business[];
  currentBusiness: Business | null;
  currentUser: User | null;
  attendances: Attendance[];
  discrepancies: DiscrepancyLog[];
  reminders: Reminder[];
  targets: Target[];
  discounts: DiscountRule[];
  suppliers: Supplier[];
  customers: Customer[];
  summaries: Summary[];
  settings: AppSettings;
  adminPin: string;
  categories: string[];
  
  recoveryCode?: string;
  recoveryGeneratedTime?: number | null;
  recoveryAttempts: number;
  lockoutTime?: number | null;

  login: (userId: string, pin: string, businessId?: string) => boolean;
  logout: () => void;

  setCurrentBusiness: (id: string) => void;

  setupInitialData: (ownerName: string, pin: string, businessName: string, location: string, district: string, startingCapital: number) => void;
  recoverAdminUser: () => void;

  addCategory: (c: string) => void;
  renameCategory: (oldCat: string, newCat: string) => void;

  addBusiness: (b: Omit<Business, 'id'> & { id?: string }) => string;
  updateBusiness: (id: string, b: Partial<Business>) => void;

  addUser: (u: Omit<User, 'id'>) => string;
  updateUser: (id: string, u: Partial<User>) => void;
  removeUser: (id: string) => void;

  addProduct: (p: Omit<Product, 'id' | 'businessId'>) => string;
  addProducts: (products: Omit<Product, 'id' | 'businessId'>[]) => void;
  updateProduct: (id: string, p: Partial<Product>) => void;
  deleteProduct: (id: string) => void;

  addTransaction: (t: Omit<Transaction, 'id' | 'userId' | 'businessId' | 'profit'>, customerName?: string, customerPhone?: string, customerEmail?: string) => Transaction;
  addTransactions: (transactions: Omit<Transaction, 'id' | 'userId' | 'businessId' | 'profit'>[]) => void;
  updateTransaction: (id: string, t: Partial<Transaction>, customerName?: string, customerPhone?: string, customerEmail?: string) => void;
  deleteTransaction: (id: string) => void;

  addDebt: (d: Omit<Debt, 'id' | 'businessId'>) => string;
  updateDebt: (id: string, d: Partial<Debt>) => void;
  deleteDebt: (id: string) => void;
  markDebtPaid: (id: string) => void;

  addReminder: (r: Omit<Reminder, 'id' | 'businessId'>) => string;
  updateReminder: (id: string, r: Partial<Reminder>) => void;
  toggleReminder: (id: string) => void;
  deleteReminder: (id: string) => void;

  addTarget: (t: Omit<Target, 'id' | 'businessId'>) => string;
  updateTarget: (id: string, t: Partial<Target>) => void;
  deleteTarget: (id: string) => void;

  addDiscount: (d: Omit<DiscountRule, 'id' | 'businessId'>) => string;
  updateDiscount: (id: string, d: Partial<DiscountRule>) => void;
  deleteDiscount: (id: string) => void;

  addSupplier: (s: Omit<Supplier, 'id' | 'businessId'>) => string;
  updateSupplier: (id: string, s: Partial<Supplier>) => void;
  deleteSupplier: (id: string) => void;

  addCustomer: (c: Omit<Customer, 'id' | 'businessId' | 'createdAt'>) => string;
  updateCustomer: (id: string, c: Partial<Customer>) => void;
  deleteCustomer: (id: string) => void;

  addAttendance: (userId: string) => void;
  updateAttendance: (id: string, a: Partial<Attendance>) => void;
  checkoutAttendance: (userId: string) => void;
  recordFirstActivity: () => void;
  clearAttendances: () => void;
  deleteAttendance: (id: string) => void;
  deleteAttendances: (ids: string[]) => void;

  logAction: (actionType: string, entityType: string, entityId: string, description: string) => void;
  logDiscrepancy: (userId: string, userName: string, action: string, expectedAmount: number, typedAmount: number, difference: number, reason: string) => void;
  clearDiscrepancies: () => void;
  deleteDiscrepancy: (id: string) => void;
  
  clearTeamMembers: () => void;

  updateSettings: (s: Partial<AppSettings>) => void;
  updateAdminPin: (pin: string) => void;
  verifyAdminPin: (pin: string) => boolean;
  setRecoveryData: (data: any) => void;
  resetData: () => void;

  importData: (data: any) => void;
  syncToCloud: () => Promise<boolean>;
  pullFromCloud: () => Promise<boolean>;
  joinBusiness: (businessId: string) => Promise<{ success: boolean; error?: string }>;
  loginWithEmail: (email: string, password: string, activationCode?: string) => Promise<{ success: boolean; error?: string; isExpired?: boolean; businessId?: string }>;
  signupWithEmail: (email: string, password: string, businessName: string, location?: string, district?: string, whatsapp?: string) => Promise<{ success: boolean; error?: string }>;
  getBusinessCode: (email: string, password: string) => Promise<{ success: boolean; code?: string; error?: string }>;
  handleRealtimeSyncEvent: (table: string, eventType: string, newRecord: any, oldRecord: any) => void;
}

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      _hasHydrated: false,
      setHasHydrated: (state) => set({ _hasHydrated: state }),
      transactions: [],
      products: [],
      debts: [],
      users: [],
      businesses: [],
      currentBusiness: null,
      currentUser: null,
      attendances: [],
      discrepancies: [],
      reminders: [],
      targets: [],
      discounts: [],
      suppliers: [],
      customers: [],
      summaries: [],
      categories: ['General'],
      settings: { theme: 'light', currency: 'UGX' },
      adminPin: '202688',
      recoveryAttempts: 0,

      setupInitialData: (ownerName, pin, businessName, location, district, startingCapital) => {
        const ownerId = 'OWNER001';
        let businessId = crypto.randomUUID();

        // Read the activation code from localStorage
        const storedCode = localStorage.getItem('biz_activation_code') || '';
        let expiresAt = undefined;
        let planType = undefined;
        if (storedCode) {
          try {
            const resolvedCode = resolveActivationCode(storedCode.trim());
            const decoded = atob(resolvedCode);
            const payload = JSON.parse(decoded);
            expiresAt = payload.exp || 0;
            planType = payload.t || payload.p;
            if (payload.bId) {
              businessId = payload.bId.trim();
            }
          } catch(e) {}
        }

        const b: Business = { id: businessId, name: businessName, ownerId, location, district, startingCapital };
        const u: User = { id: ownerId, name: ownerName, role: 'owner', pin: hashPin(pin), businessIds: [businessId] };

        const initialSettings = { 
          theme: 'light' as const, 
          currency: 'UGX',
          updatedAt: Date.now(),
          ...(storedCode ? {
            activationCode: storedCode,
            activationExpiresAt: expiresAt,
            planType
          } : {})
        };

        set({ businesses: [b], users: [u], currentBusiness: b, currentUser: u, settings: initialSettings });
        
        // Async live sync to Cloud Database
        liveSyncUpsert('users', u);
        liveSyncUpsert('businesses', b);
        liveSyncSettingsUpsert(businessId, initialSettings);
      },

      recoverAdminUser: () => {
        set(state => {
           if ((state.users?.length || 0) > 0) return state;
           const bId = state.businesses?.length > 0 ? state.businesses[0].id : crypto.randomUUID();
           const u: User = { id: 'OWNER001', name: 'Admin', role: 'owner', pin: hashPin('1234'), businessIds: [bId] };
           liveSyncUpsert('users', u);
           return { users: [u] };
        });
      },

      addCategory: (c) => {
        set(state => ({ categories: [...state.categories, c] }));
        get().logAction('ADD_CATEGORY', 'category', c, `Added new category: ${c}`);
      },

      renameCategory: (oldCat, newCat) => {
        set(state => {
          const newCategories = state.categories.map(c => c === oldCat ? newCat : c);
          const newProducts = state.products.map(p => p.category === oldCat ? { ...p, category: newCat } : p);
          return { categories: newCategories, products: newProducts };
        });
        get().logAction('RENAME_CATEGORY', 'category', oldCat, `Renamed category from ${oldCat} to ${newCat}`);
      },

      login: (userId, pin, businessId) => {
        const state = get();
        const user = state.users.find(u => u.id === userId);
        
        let isValid = false;
        if (user) {
          if (user.pin.startsWith('$2a$') || user.pin.startsWith('$2b$') || user.pin.startsWith('$2y$')) {
            isValid = verifyPin(pin, user.pin);
          } else {
            isValid = user.pin === pin;
          }
        }

        if (user && isValid) {
          // If the user has access to multiple businesses, we pick the first one, unless businessId is explicitly requested
          const safeBusinessIds = user.businessIds || [];
          const activeBiz = businessId 
            ? state.businesses.find(b => b.id === businessId && safeBusinessIds.includes(b.id))
            : state.businesses.find(b => safeBusinessIds.includes(b.id));
            
          set({ currentUser: user, currentBusiness: activeBiz || null });
          get().addAttendance(user.id);
          get().logAction('LOGIN', 'user', user.id, `User ${user.name} logged in`);

          const currentSettings = get().settings;
          if (activeBiz?.id && currentSettings?.activationExpiresAt) {
            liveSyncSettingsUpsert(activeBiz.id, currentSettings);
          }

          // Background Pull to download and synchronize multi-device data from Cloud Supabase
          pullAllFromSupabase(safeBusinessIds, user.id).then(pulledData => {
            if (pulledData) {
              set(prev => ({
                businesses: mergeData(prev.businesses, pulledData.businesses),
                users: mergeData(prev.users, pulledData.users),
                products: mergeData(prev.products, pulledData.products),
                transactions: mergeData(prev.transactions, pulledData.transactions),
                debts: mergeData(prev.debts, pulledData.debts),
                suppliers: mergeData(prev.suppliers, pulledData.suppliers),
                customers: mergeData(prev.customers, pulledData.customers),
                attendances: mergeData(prev.attendances, pulledData.attendances),
                discrepancies: mergeData(prev.discrepancies, pulledData.discrepancies),
                reminders: mergeData(prev.reminders, pulledData.reminders),
                targets: mergeData(prev.targets, pulledData.targets),
                discounts: mergeData(prev.discounts, pulledData.discounts),
                settings: mergeSettings(prev.settings, pulledData.settings),
              }));

              // Refresh active business context based on downloaded profiles
              const refreshedState = get();
              const refreshedBiz = businessId 
                ? refreshedState.businesses.find(b => b.id === businessId && (user.businessIds || []).includes(b.id)) 
                : refreshedState.businesses.find(b => (user.businessIds || []).includes(b.id));
              set({ currentBusiness: refreshedBiz || null });
            }
          }).catch(err => {
            console.warn('Supabase synchronous load failed:', err);
          });

          return true;
        }
        return false;
      },

      logout: () => {
        const { currentUser } = get();
        if (currentUser) {
          get().checkoutAttendance(currentUser.id);
          get().logAction('LOGOUT', 'user', currentUser.id, `User ${currentUser.name} logged out`);
          set({ currentUser: null, currentBusiness: null });
        }
      },

      setCurrentBusiness: (id) => {
        const b = get().businesses.find(x => x.id === id);
        if (b) set({ currentBusiness: b });
      },

      addBusiness: (b) => {
        // Generate an 8-character code based on business name if id not provided
        const prefix = b.name.replace(/[^a-zA-Z0-9]/g, '').substring(0, 3).toUpperCase();
        const randStr = Math.random().toString(36).substring(2, 8).toUpperCase();
        const id = b.id || (prefix + randStr).substring(0, 8).padEnd(8, 'X');

        set(state => {
          const newB = { ...b, id };
          const newUsers = state.users.map(u => 
            u.id === b.ownerId ? { ...u, businessIds: [...u.businessIds, id] } : u
          );
          return { businesses: [...state.businesses, newB], users: newUsers };
        });
        const ownerUser = get().users.find(u => u.id === b.ownerId);
        if (ownerUser) {
          liveSyncUpsert('users', ownerUser);
        }
        liveSyncUpsert('businesses', { ...b, id });
        get().logAction('CREATE_BUSINESS', 'business', id, `Created business ${b.name}`);
        return id;
      },

      updateBusiness: (id, b) => {
        set(state => {
          const updatedBusinesses = state.businesses.map(x => x.id === id ? { ...x, ...b } : x);
          return {
            businesses: updatedBusinesses,
            currentBusiness: state.currentBusiness?.id === id ? { ...state.currentBusiness, ...b } : state.currentBusiness
          };
        });
        const updatedBiz = get().businesses.find(x => x.id === id);
        if (updatedBiz) {
          liveSyncUpsert('businesses', updatedBiz);
        }
        get().logAction('UPDATE_BUSINESS', 'business', id, `Updated business settings`);
      },

      addUser: (u) => {
        const state = get();
        let id = '';
        if ((u as any).id) {
          id = (u as any).id;
        } else if (u.role === 'owner') {
          id = `OWN-${Math.random().toString(36).substring(2, 8).toUpperCase()}`;
        } else {
          const employees = state.users.filter(user => user.role === 'employee');
          const nextNum = employees.length + 1;
          id = `EMP${nextNum.toString().padStart(3, '0')}`;
        }
        const hashedPin = hashPin(u.pin);
        
        set(state => ({ users: [...state.users, { ...u, id, pin: hashedPin }] }));
        const addedUser = get().users.find(x => x.id === id);
        if (addedUser) {
          liveSyncUpsert('users', addedUser);
        }
        get().logAction('ADD_USER', 'user', id, `Added user ${u.name}`);
        return id;
      },

      updateUser: (id, u) => {
        const existing = get().users.find(x => x.id === id);
        let updatedUser = { ...u };
        
        if (u.pin && u.pin !== existing?.pin) {
          updatedUser.pin = hashPin(u.pin);
        }

        set(state => ({
          users: state.users.map(x => x.id === id ? { ...x, ...updatedUser } : x)
        }));
        const updated = get().users.find(x => x.id === id);
        if (updated) {
          liveSyncUpsert('users', updated);
        }
        const userName = updatedUser.name || existing?.name || id;
        get().logAction('UPDATE_USER', 'user', id, `Updated user ${userName}`);
      },

      removeUser: (id) => {
        set(state => ({
          users: state.users.filter(x => x.id !== id)
        }));
        liveSyncDelete('users', id);
        get().logAction('DELETE_USER', 'user', id, `Removed user`);
      },

      addProduct: (p) => {
        const id = crypto.randomUUID();
        const { currentBusiness } = get();
        if (!currentBusiness) return '';
        const newItem = { ...p, id, businessId: currentBusiness.id };
        set(state => ({
          products: [...state.products, newItem]
        }));
        liveSyncUpsert('products', newItem);
        get().recordFirstActivity();
        get().logAction('CREATE_PRODUCT', 'product', id, `Added product: ${p.name}`);
        return id;
      },

      addProducts: (products) => {
        const { currentBusiness } = get();
        if (!currentBusiness) return;
        const newProducts = products.map(p => ({
          ...p,
          id: crypto.randomUUID(),
          businessId: currentBusiness.id
        }));
        set(state => ({
          products: [...state.products, ...newProducts]
        }));
        liveSyncBulkUpsert('products', newProducts);
        get().recordFirstActivity();
        get().logAction('CREATE_PRODUCTS', 'product', 'batch', `Added ${newProducts.length} multiple products`);
      },

      updateProduct: (id, p) => {
        const existing = get().products.find(x => x.id === id);
        set(state => ({
          products: state.products.map(x => x.id === id ? { ...x, ...p } : x)
        }));
        const updated = get().products.find(x => x.id === id);
        if (updated) {
          liveSyncUpsert('products', updated);
        }
        get().recordFirstActivity();
        const productName = p.name || existing?.name || id;
        get().logAction('UPDATE_PRODUCT', 'product', id, `Updated product: ${productName}`);
      },

      deleteProduct: (id) => {
        const product = get().products.find(p => p.id === id);
        set(state => ({
          products: state.products.map(x => x.id === id ? { ...x, isArchived: true } : x)
        }));
        const updated = get().products.find(x => x.id === id);
        if (updated) {
          liveSyncUpsert('products', updated);
        }
        get().recordFirstActivity();
        get().logAction('DELETE_PRODUCT', 'product', id, `Deleted product: ${product?.name || id}`);
      },

      addTransaction: (t, cName, cPhone, cEmail) => {
        const id = crypto.randomUUID();
        const { currentBusiness, currentUser } = get();
        if (!currentBusiness || !currentUser) return t as any;
        const newTx: Transaction = {
          ...t, id, businessId: currentBusiness.id, userId: currentUser.id, profit: (t.sales || 0) - (t.expenses || 0)
        };
        set(state => ({ transactions: [newTx, ...state.transactions] }));
        liveSyncUpsert('transactions', newTx);
        get().recordFirstActivity();
        const amount = t.type === 'expense' ? t.expenses : t.sales;
        const noteMsg = (t as any).note ? ` Reason: ${(t as any).note}` : '';
        get().logAction('CREATE_TRANSACTION', 'transaction', id, `Added transaction: ${(t.type || 'record').toUpperCase()} UGX ${amount || 0}.${noteMsg}`);
        return newTx;
      },

      addTransactions: (transactions) => {
        const { currentBusiness, currentUser } = get();
        if (!currentBusiness || !currentUser) return;
        const newTxs: Transaction[] = transactions.map(t => ({
          ...t,
          id: crypto.randomUUID(),
          businessId: currentBusiness.id,
          userId: currentUser.id,
          profit: (t.sales || t.amount || 0) - (t.expenses || 0)
        }));
        set(state => ({ transactions: [...newTxs, ...state.transactions] }));
        liveSyncBulkUpsert('transactions', newTxs);
        get().recordFirstActivity();
        get().logAction('CREATE_TRANSACTIONS', 'transaction', 'batch', `Added ${newTxs.length} multiple transactions`);
      },

      updateTransaction: (id, t) => {
        const existing = get().transactions.find(tx => tx.id === id);
        set(state => ({
          transactions: state.transactions.map(x => x.id === id ? { ...x, ...t, profit: (t.sales ?? x.sales) - (t.expenses ?? x.expenses) } : x)
        }));
        const updated = get().transactions.find(tx => tx.id === id);
        if (updated) {
          liveSyncUpsert('transactions', updated);
        }
        const amount = existing?.type === 'expense' ? existing?.expenses : existing?.sales;
        const noteMsg = (t as any).note || existing?.note ? ` Reason: ${(t as any).note || existing?.note}` : '';
        get().logAction('UPDATE_TRANSACTION', 'transaction', id, `Updated transaction: ${(existing?.type || 'record').toUpperCase()} UGX ${amount || 0}.${noteMsg}`);
      },

      deleteTransaction: (id) => {
        const existing = get().transactions.find(tx => tx.id === id);
        set(state => ({
          transactions: state.transactions.filter(x => x.id !== id)
        }));
        liveSyncDelete('transactions', id);
        const amount = existing?.type === 'expense' ? existing?.expenses : existing?.sales;
        const noteMsg = existing?.note ? ` Reason: ${existing?.note}` : '';
        get().logAction('DELETE_TRANSACTION', 'transaction', id, `Deleted transaction: ${(existing?.type || 'record').toUpperCase()} UGX ${amount || 0}.${noteMsg}`);
      },

      addDebt: (d) => {
        const id = crypto.randomUUID();
        const { currentBusiness } = get();
        if (!currentBusiness) return '';
        const item = { ...d, id, businessId: currentBusiness.id };
        set(state => ({ debts: [...state.debts, item] }));
        liveSyncUpsert('debts', item);
        get().logAction('CREATE_DEBT', 'debt', id, `Added debt for ${d.customerName} of UGX ${d.amount}`);
        return id;
      },

      updateDebt: (id, d) => {
        const existing = get().debts.find(x => x.id === id);
        set(state => ({
          debts: state.debts.map(x => x.id === id ? { ...x, ...d } : x)
        }));
        const updated = get().debts.find(x => x.id === id);
        if (updated) {
          liveSyncUpsert('debts', updated);
        }
        get().logAction('UPDATE_DEBT', 'debt', id, `Updated debt for ${existing?.customerName || 'customer'} of UGX ${existing?.amount || 0}`);
      },

      deleteDebt: (id) => {
        const existing = get().debts.find(x => x.id === id);
        if (!existing) return;
        set(state => ({
          debts: state.debts.map(x => x.id === id ? { ...x, isArchived: true } : x)
        }));
        const updated = get().debts.find(x => x.id === id);
        if (updated) liveSyncUpsert('debts', updated);
        get().logAction('DELETE_DEBT', 'debt', id, `Deleted debt for ${existing?.customerName || 'customer'} of UGX ${existing?.amount || 0}`);
      },

      markDebtPaid: (id) => {
        const existing = get().debts.find(x => x.id === id);
        set(state => ({
          debts: state.debts.map(x => x.id === id ? { ...x, status: 'paid' } : x)
        }));
        const updated = get().debts.find(x => x.id === id);
        if (updated) {
          liveSyncUpsert('debts', updated);
        }
        get().logAction('PAY_DEBT', 'debt', id, `Marked debt paid for ${existing?.customerName || 'customer'} of UGX ${existing?.amount || 0}`);
      },

      addReminder: (r) => {
        const id = crypto.randomUUID();
        const { currentBusiness } = get();
        if (!currentBusiness) return '';
        const item = { ...r, id, businessId: currentBusiness.id };
        set(state => ({ reminders: [...state.reminders, item] }));
        liveSyncUpsert('reminders', item);
        return id;
      },
      updateReminder: (id, r) => {
        set(state => ({
          reminders: state.reminders.map(x => x.id === id ? { ...x, ...r } : x)
        }));
        const updated = get().reminders.find(x => x.id === id);
        if (updated) {
          liveSyncUpsert('reminders', updated);
        }
      },
      toggleReminder: (id) => {
        set(state => ({
          reminders: state.reminders.map(x => x.id === id ? { ...x, isActive: !x.isActive } : x)
        }));
        const updated = get().reminders.find(x => x.id === id);
        if (updated) {
          liveSyncUpsert('reminders', updated);
        }
      },
      deleteReminder: (id) => {
        set(state => ({
          reminders: state.reminders.filter(x => x.id !== id)
        }));
        liveSyncDelete('reminders', id);
      },

      addTarget: (t) => {
        const id = crypto.randomUUID();
        const { currentBusiness } = get();
        if (!currentBusiness) return '';
        const item = { ...t, id, businessId: currentBusiness.id };
        set(state => ({ targets: [...state.targets, item] }));
        liveSyncUpsert('targets', item);
        get().logAction('CREATE_TARGET', 'target', id, `Added ${t.period} target for UGX ${t.targetAmount}`);
        return id;
      },
      updateTarget: (id, t) => {
        const existing = get().targets.find(x => x.id === id);
        set(state => ({
          targets: state.targets.map(x => x.id === id ? { ...x, ...t } : x)
        }));
        const updated = get().targets.find(x => x.id === id);
        if (updated) {
          liveSyncUpsert('targets', updated);
        }
        get().logAction('UPDATE_TARGET', 'target', id, `Updated ${existing?.period || ''} target for UGX ${existing?.targetAmount || 0}`);
      },
      deleteTarget: (id) => {
        const existing = get().targets.find(x => x.id === id);
        set(state => ({
          targets: state.targets.filter(x => x.id !== id)
        }));
        liveSyncDelete('targets', id);
        get().logAction('DELETE_TARGET', 'target', id, `Deleted ${existing?.period || ''} target for UGX ${existing?.targetAmount || 0}`);
      },

      addDiscount: (d) => {
        const id = crypto.randomUUID();
        const { currentBusiness } = get();
        if (!currentBusiness) return '';
        const item = { ...d, id, businessId: currentBusiness.id };
        set(state => ({ discounts: [...state.discounts, item] }));
        liveSyncUpsert('discounts', item);
        get().logAction('CREATE_DISCOUNT', 'discount', id, `Added discount: ${d.name}`);
        return id;
      },
      updateDiscount: (id, d) => {
        const existing = get().discounts.find(x => x.id === id);
        set(state => ({
          discounts: state.discounts.map(x => x.id === id ? { ...x, ...d } : x)
        }));
        const updated = get().discounts.find(x => x.id === id);
        if (updated) {
          liveSyncUpsert('discounts', updated);
        }
        get().logAction('UPDATE_DISCOUNT', 'discount', id, `Updated discount: ${existing?.name || ''}`);
      },
      deleteDiscount: (id) => {
        const existing = get().discounts.find(x => x.id === id);
        set(state => ({
          discounts: state.discounts.filter(x => x.id !== id)
        }));
        liveSyncDelete('discounts', id);
        get().logAction('DELETE_DISCOUNT', 'discount', id, `Deleted discount: ${existing?.name || ''}`);
      },

  addCustomer: (c) => {
    const id = crypto.randomUUID();
    const { currentBusiness } = get();
    if (!currentBusiness) return '';
    const item = { ...c, id, businessId: currentBusiness.id, createdAt: new Date().toISOString() };
    set(state => ({ customers: [...(state.customers || []), item] }));
    liveSyncUpsert('customers', item);
    get().logAction('CREATE_CUSTOMER', 'customer', id, `Added customer: ${c.name}`);
    return id;
  },
  updateCustomer: (id, c) => {
    const existing = get().customers?.find(x => x.id === id);
    set(state => ({
      customers: (state.customers || []).map(x => x.id === id ? { ...x, ...c } : x)
    }));
    const updated = get().customers?.find(x => x.id === id);
    if (updated) {
      liveSyncUpsert('customers', updated);
    }
    const customerName = c.name || existing?.name || id;
    get().logAction('UPDATE_CUSTOMER', 'customer', id, `Updated customer: ${customerName}`);
  },
  deleteCustomer: (id) => {
    const existing = get().customers?.find(x => x.id === id);
    if (!existing) return;
    set(state => ({
      customers: state.customers.map(x => x.id === id ? { ...x, isArchived: true } : x)
    }));
    const updated = get().customers.find(x => x.id === id);
    if (updated) liveSyncUpsert('customers', updated);
    get().logAction('DELETE_CUSTOMER', 'customer', id, `Deleted customer: ${existing?.name || ''}`);
  },

  addSupplier: (s) => {
        const id = crypto.randomUUID();
        const { currentBusiness } = get();
        if (!currentBusiness) return '';
        const item = { ...s, id, businessId: currentBusiness.id };
        set(state => ({ suppliers: [...(state.suppliers || []), item] }));
        liveSyncUpsert('suppliers', item);
        get().logAction('CREATE_SUPPLIER', 'supplier', id, `Added supplier: ${s.name}`);
        return id;
      },
      updateSupplier: (id, s) => {
        const existing = get().suppliers?.find(x => x.id === id);
        set(state => ({
          suppliers: (state.suppliers || []).map(x => x.id === id ? { ...x, ...s } : x)
        }));
        const updated = get().suppliers?.find(x => x.id === id);
        if (updated) {
          liveSyncUpsert('suppliers', updated);
        }
        const supplierName = s.name || existing?.name || id;
        get().logAction('UPDATE_SUPPLIER', 'supplier', id, `Updated supplier: ${supplierName}`);
      },
      deleteSupplier: (id) => {
        const existing = get().suppliers?.find(x => x.id === id);
        if (!existing) return;
        set(state => ({
          suppliers: state.suppliers.map(x => x.id === id ? { ...x, isActive: false } : x)
        }));
        const updated = get().suppliers.find(x => x.id === id);
        if (updated) liveSyncUpsert('suppliers', updated);
        get().logAction('DELETE_SUPPLIER', 'supplier', id, `Deleted supplier: ${existing?.name || ''}`);
      },

      addAttendance: (userId) => {
        const { currentBusiness } = get();
        if (!currentBusiness) return;
        const a: Attendance = {
          id: crypto.randomUUID(),
          userId,
          businessId: currentBusiness.id,
          loginTime: new Date().toISOString(),
          status: 'active',
          totalSales: 0
        };
        set(state => ({ attendances: [a, ...(state.attendances || [])] }));
        liveSyncUpsert('attendances', a);
      },
      updateAttendance: (id, a) => {
        set(state => ({
          attendances: state.attendances.map(x => x.id === id ? { ...x, ...a } : x)
        }));
        const updated = get().attendances.find(x => x.id === id);
        if (updated) {
          liveSyncUpsert('attendances', updated);
        }
      },
      checkoutAttendance: (userId) => set(state => {
        const now = new Date().toISOString();
        const next = state.attendances.map(a => 
          (a.userId === userId && a.status === 'active') 
            ? { ...a, status: 'logged_out' as const, logoutTime: now } 
            : a
        ) as Attendance[];
        next.forEach(a => {
          if (a.userId === userId && a.status === 'logged_out' && a.logoutTime === now) {
            liveSyncUpsert('attendances', a);
          }
        });
        return { attendances: next };
      }),
      recordFirstActivity: () => set(state => {
        const { currentUser } = get();
        if (!currentUser) return state;
        const now = new Date().toISOString();
        const next = state.attendances.map(a => 
          (a.userId === currentUser.id && a.status === 'active' && !a.firstActivityTime) 
            ? { ...a, firstActivityTime: now } 
            : a
        ) as Attendance[];
        next.forEach(a => {
          if (a.userId === currentUser.id && a.firstActivityTime === now) {
            liveSyncUpsert('attendances', a);
          }
        });
        return { attendances: next };
      }),
      clearAttendances: () => {
        const { currentBusiness } = get();
        set(state => {
          return { attendances: state.attendances.filter(a => a.businessId !== currentBusiness?.id) };
        });
        get().logAction('DELETE_ALL_ATTENDANCE', 'attendance', 'all', `Cleared all attendance records`);
      },
      deleteAttendance: (id) => {
        set(state => ({
          attendances: state.attendances.filter(a => a.id !== id)
        }));
        liveSyncDelete('attendances', id);
        get().logAction('DELETE_ATTENDANCE', 'attendance', id, `Deleted attendance record`);
      },
      deleteAttendances: (ids) => {
        set(state => ({
          attendances: state.attendances.filter(a => !ids.includes(a.id))
        }));
        ids.forEach(id => liveSyncDelete('attendances', id));
        get().logAction('DELETE_MULTIPLE_ATTENDANCE', 'attendance', 'multiple', `Deleted ${ids.length} attendance records`);
      },

      logAction: () => {}, // Disabled feature, but keeping method because it's used thoroughly

      logDiscrepancy: (userId, userName, action, expectedAmount, typedAmount, difference, reason) => {
        const { currentBusiness } = get();
        if (!currentBusiness) return;
        const log: DiscrepancyLog = {
          id: crypto.randomUUID(),
          businessId: currentBusiness.id,
          userId,
          userName,
          action,
          expectedAmount,
          typedAmount,
          difference,
          reason,
          timestamp: new Date().toISOString()
        };
        set(state => ({ discrepancies: [log, ...(state.discrepancies || [])] }));
        liveSyncUpsert('discrepancies', log);
      },
      clearDiscrepancies: () => set(state => {
         const cb = get().currentBusiness;
         return { discrepancies: (state.discrepancies || []).filter(a => a.businessId !== cb?.id) }
      }),
      deleteDiscrepancy: (id) => {
        set(state => ({
           discrepancies: (state.discrepancies || []).filter(a => a.id !== id)
        }));
        liveSyncDelete('discrepancies', id);
      },
      clearTeamMembers: () => set(state => {
        const cb = get().currentBusiness;
        return { users: state.users.filter(u => !(u.businessIds || []).includes(cb!.id) || u.role === 'owner') }
      }),
      
      updateSettings: (s) => {
        set(state => {
          const nextSettings = { ...state.settings, ...s, updatedAt: Date.now() };
          const cbId = state.currentBusiness?.id || (state.currentUser?.businessIds && state.currentUser.businessIds.length > 0 ? state.currentUser.businessIds[0] : null);
          if (cbId) {
            liveSyncSettingsUpsert(cbId, nextSettings);
          }
          return { settings: nextSettings };
        });
      },
      updateAdminPin: (adminPin) => set({ adminPin }),
      verifyAdminPin: (pin) => {
        const state = get();
        return state.adminPin === pin;
      },
      setRecoveryData: (d) => set(state => ({ ...state, ...d })),
      resetData: () => {
        localStorage.clear();
        set({
          transactions: [],
          products: [],
          debts: [],
          users: [],
          businesses: [],
          currentBusiness: null,
          currentUser: null,
          attendances: [],
          discrepancies: [],
          reminders: [],
          targets: [],
          discounts: [],
          suppliers: [],
          customers: [],
          summaries: [],
          settings: { theme: 'light', currency: 'UGX' },
        });
      },

      importData: (data) => set(state => ({ ...state, ...data })),
      syncToCloud: async () => {
        const state = get();
        await syncFullStateToSupabase(state);
        return true;
      },
      pullFromCloud: async () => {
        const { currentBusiness, currentUser } = get();
        if (!currentBusiness || !currentUser) return false;
        try {
          const safeBusinessIds = currentUser.businessIds || [];
          const pulledData = await pullAllFromSupabase(safeBusinessIds, currentUser.id);
          if (pulledData) {
            set(prev => {
              const newBusinesses = mergeData(prev.businesses, pulledData.businesses);
              const newUsers = mergeData(prev.users, pulledData.users);
              
              let newCurrentBusiness = prev.currentBusiness;
              if (newCurrentBusiness) {
                const refreshedBiz = newBusinesses.find((b: any) => b.id === newCurrentBusiness!.id);
                if (refreshedBiz) newCurrentBusiness = refreshedBiz;
              }

              let newCurrentUser = prev.currentUser;
              if (newCurrentUser) {
                const refreshedUser = newUsers.find((u: any) => u.id === newCurrentUser!.id);
                if (refreshedUser) newCurrentUser = refreshedUser;
              }

              return {
                businesses: newBusinesses,
                users: newUsers,
                currentBusiness: newCurrentBusiness,
                currentUser: newCurrentUser,
                products: mergeData(prev.products, pulledData.products),
                transactions: mergeData(prev.transactions, pulledData.transactions),
                debts: mergeData(prev.debts, pulledData.debts),
                suppliers: mergeData(prev.suppliers, pulledData.suppliers),
                customers: mergeData(prev.customers, pulledData.customers),
                attendances: mergeData(prev.attendances, pulledData.attendances),
                discrepancies: mergeData(prev.discrepancies, pulledData.discrepancies),
                reminders: mergeData(prev.reminders, pulledData.reminders),
                targets: mergeData(prev.targets, pulledData.targets),
                discounts: mergeData(prev.discounts, pulledData.discounts),
                settings: mergeSettings(prev.settings, pulledData.settings),
              };
            });
            return true;
          }
        } catch (e: any) {
          console.warn("Manual pull from cloud failed:", e.message);
        }
        return false;
      },
      joinBusiness: async (businessIdInput: string) => {
        try {
          const businessId = businessIdInput.trim();
          // Allow local testing: if the business is already in local state, we can simulate linking
          const matchingLocalBiz = get().businesses.find(b => b.id.toUpperCase() === businessId.toUpperCase());
          if (matchingLocalBiz) {
            set({ currentBusiness: matchingLocalBiz });
            return { success: true };
          }

          const pulledData = await pullAllFromSupabase([businessId], '');
          if (pulledData && pulledData.businesses && pulledData.businesses.length > 0) {
            const actualBusinessId = pulledData.businesses[0].id; // The exact casing stored in the database (e.g. lowercase uuid)
            
            set(prev => {
              const filterBiz = (items: any[]) => items.filter((x: any) => x.businessId?.toUpperCase() !== actualBusinessId.toUpperCase());
              const mergeUsers = [ ...prev.users.filter(u => !(u.businessIds || []).some((bId: string) => bId.toUpperCase() === actualBusinessId.toUpperCase())), ...(pulledData.users || []) ];
              const newBiz = [ ...prev.businesses.filter(b => b.id.toUpperCase() !== actualBusinessId.toUpperCase()), ...pulledData.businesses ];
              return {
                businesses: newBiz,
                users: mergeUsers,
                products: [ ...filterBiz(prev.products), ...(pulledData.products || []) ],
                transactions: [ ...filterBiz(prev.transactions), ...(pulledData.transactions || []) ],
                debts: [ ...filterBiz(prev.debts), ...(pulledData.debts || []) ],
                suppliers: [ ...filterBiz(prev.suppliers), ...(pulledData.suppliers || []) ],
                customers: [ ...filterBiz(prev.customers), ...(pulledData.customers || []) ],
                attendances: [ ...filterBiz(prev.attendances), ...(pulledData.attendances || []) ],
                discrepancies: [ ...filterBiz(prev.discrepancies), ...(pulledData.discrepancies || []) ],
                reminders: [ ...filterBiz(prev.reminders), ...(pulledData.reminders || []) ],
                targets: [ ...filterBiz(prev.targets), ...(pulledData.targets || []) ],
                discounts: [ ...filterBiz(prev.discounts), ...(pulledData.discounts || []) ],
                settings: mergeSettings(prev.settings, pulledData.settings),
              };
            });
            // Automatically set current business
            get().setCurrentBusiness(actualBusinessId);
            return { success: true };
          } else if (pulledData && pulledData.businesses && pulledData.businesses.length === 0) {
            return { success: false, error: "Business ID not found in database. Double check the ID was entered correctly." };
          } else if (pulledData === null) {
            return { success: false, error: "Database connection failed. Check your Supabase environment setup." };
          }
        } catch (e: any) {
          console.warn("Failed to join business from cloud:", e);
          return { success: false, error: e.message || "Network error occurred." };
        }
        return { success: false, error: "Unknown error occurred." };
      },
      loginWithEmail: async (email: string, password: string, activationCode?: string) => {
        try {
          // Normalize inputs
          const cleanEmail = email.trim();
          const cleanPwd = password.trim();

          const state = get();
          
          let user = state.users.find(u => u.name.toLowerCase() === cleanEmail.toLowerCase());

          let authSuccess = false;

          // If Supabase is configured, use it for Auth
          if (isSupabaseConfigured()) {
            try {
              const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
                email: cleanEmail,
                password: cleanPwd
              });
              
              if (authError) {
                 if (authError.message.includes("Failed to fetch") || authError.message.includes("Network")) {
                    console.warn("Network error, falling back to local auth.");
                 } else {
                    return { success: false, error: authError.message };
                 }
              } else if (authData?.user) {
                authSuccess = true;
                // if successful, find user in our 'users' table using authData.user.id
                const { data, error } = await supabase
                  .from('users')
                  .select('*')
                  .eq('id', authData.user.id)
                  .single();
                  
                if (data && !error) {
                   user = {
                     id: data.id,
                     name: data.name,
                     role: data.role as any,
                     pin: data.pin,
                     businessIds: data.business_ids || []
                   };
                 }
              }
            } catch (e: any) {
               console.warn("Exception during Supabase auth:", e);
            }
          }
          
          if (!authSuccess) {
             // Offline/No-Supabase mode
             if (!user) {
               return { success: false, error: "Invalid email." };
             }
             let isValid = false;
             if (user.pin.startsWith('$2a$') || user.pin.startsWith('$2b$') || user.pin.startsWith('$2y$')) {
               isValid = verifyPin(cleanPwd, user.pin);
             } else {
               isValid = user.pin === cleanPwd;
             }
             if (!isValid) {
               return { success: false, error: "Incorrect password." };
             }
          }

          if (!user) {
            return { success: false, error: "User account not found." };
          }

          // We found the user & verified password. Now pull their businesses.
          const safeBusinessIds = user.businessIds || [];
          let activeBiz = state.businesses.find(b => safeBusinessIds.includes(b.id));

          // If we are connected to cloud, pull latest data for these businesses
          if (isSupabaseConfigured() && safeBusinessIds.length > 0) {
            const pullPromise = pullAllFromSupabase(safeBusinessIds, user.id).then(pulledData => {
              if (pulledData) {
                set(prev => ({
                  businesses: mergeData(prev.businesses, pulledData.businesses),
                  users: mergeData([ ...prev.users.filter(u => u.id !== user!.id), user! ], pulledData.users),
                  products: mergeData(prev.products, pulledData.products),
                  transactions: mergeData(prev.transactions, pulledData.transactions),
                  debts: mergeData(prev.debts, pulledData.debts),
                  suppliers: mergeData(prev.suppliers, pulledData.suppliers),
                  customers: mergeData(prev.customers, pulledData.customers),
                  attendances: mergeData(prev.attendances, pulledData.attendances),
                  discrepancies: mergeData(prev.discrepancies, pulledData.discrepancies),
                  reminders: mergeData(prev.reminders, pulledData.reminders),
                  targets: mergeData(prev.targets, pulledData.targets),
                  discounts: mergeData(prev.discounts, pulledData.discounts),
                  settings: mergeSettings(prev.settings, pulledData.settings),
                }));
                // Set active business if it was missing before the pull finished
                const newActiveBiz = get().businesses.find(b => safeBusinessIds.includes(b.id));
                if (!get().currentBusiness && newActiveBiz) {
                  set({ currentBusiness: newActiveBiz });
                }
              }
            }).catch(err => {
              console.warn("Background pull failed:", err);
            });

            // Only block login if we are missing local business context
            if (!activeBiz) {
              await pullPromise;
              activeBiz = get().businesses.find(b => safeBusinessIds.includes(b.id));
            }
          } else if (!state.users.some(u => u.id === user!.id)) {
            // Add user locally if pulled from cloud and not in local state
            set(prev => ({ users: [...prev.users, user!] }));
          }

          if (!activeBiz && safeBusinessIds.length === 0) {
            // Edge case: user has no business assigned
            return { success: false, error: "This user has no assigned business." };
          }

          // Check activation status
          let checkSettings = get().settings;
          const isActivated = checkSettings?.activationExpiresAt && checkSettings.activationExpiresAt > Date.now();

          if (!isActivated) {
            // Subscription has expired (or is missing)
            // Let's check if they provided an activation code
            if (activationCode && activationCode.trim()) {
              try {
                const resolvedCode = resolveActivationCode(activationCode.trim());
                const decoded = JSON.parse(atob(resolvedCode));
                const bizId = safeBusinessIds[0] || (activeBiz?.id);
                if (decoded.bId && bizId && decoded.bId.trim().toUpperCase() !== bizId.trim().toUpperCase()) {
                  return { success: false, error: "The entered activation code belongs to a different business." };
                }
                if (decoded.codeExp && Date.now() > decoded.codeExp) {
                  return { success: false, error: "This activation code has expired (30m limit). Please request a new one." };
                }
                if (decoded.exp && Date.now() > decoded.exp) {
                  return { success: false, error: "The subscription duration for this code is already in the past." };
                }

                const expiresAt = decoded.exp || 0;
                
                // Code is valid! Save it and update settings
                localStorage.setItem('biz_activation_code', resolvedCode);
                localStorage.setItem('biz_activation_base_products', (get().products || []).filter(p => !p.isArchived).length.toString());

                const updatedSettings = {
                  ...checkSettings,
                  activationCode: resolvedCode,
                  activationExpiresAt: expiresAt,
                  planType: decoded.t || decoded.p,
                  updatedAt: Date.now()
                };

                set({ settings: updatedSettings });

                // Sync the settings to Supabase
                if (bizId) {
                  await liveSyncSettingsUpsert(bizId, updatedSettings);
                }
              } catch (e) {
                return { success: false, error: "Invalid activation code format." };
              }
            } else {
              // Block the login and return expired details
              return { 
                success: false, 
                error: "Your business subscription has expired. Please enter an activation code to unlock and login.", 
                isExpired: true,
                businessId: safeBusinessIds[0] || activeBiz?.id
              };
            }
          }

          // Set active state
          set({ currentUser: user, currentBusiness: activeBiz || null });
          get().addAttendance(user.id);
          get().logAction('LOGIN', 'user', user.id, `User ${user.name} logged in via Email`);

          const currentSettings = get().settings;
          if (activeBiz?.id && currentSettings?.activationExpiresAt) {
            liveSyncSettingsUpsert(activeBiz.id, currentSettings);
          }

          return { success: true };
        } catch (e: any) {
          console.warn("Login with email failed (network error):", e);
          return { success: false, error: "An error occurred during login. Please check your connection." };
        }
      },
      getBusinessCode: async (email: string, password: string) => {
        try {
          const cleanEmail = email.trim();
          const cleanPwd = password.trim();
          const state = get();
          let user = state.users.find(u => u.name.toLowerCase() === cleanEmail.toLowerCase());

          let authSuccess = false;
          if (isSupabaseConfigured()) {
            try {
              const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
                email: cleanEmail,
                password: cleanPwd
              });
              
              if (authError) {
                 if (authError.message.includes("Failed to fetch") || authError.message.includes("Network")) {
                    console.warn("Network error, falling back to local auth.");
                 } else {
                    return { success: false, error: authError.message };
                 }
              } else if (authData?.user) {
                authSuccess = true;
                const { data, error } = await supabase
                  .from('users')
                  .select('*')
                  .eq('id', authData.user.id)
                  .single();
                if (data && !error) {
                   user = {
                     id: data.id,
                     name: data.name,
                     role: data.role as any,
                     pin: data.pin,
                     businessIds: data.business_ids || []
                   };
                }
                // Immediately sign out in the background to not block the main thread
                supabase.auth.signOut().catch(err => console.warn("Supabase background signout failed:", err));
              }
            } catch (e: any) {
               console.warn("Exception during Supabase auth:", e);
            }
          }
          
          if (!authSuccess) {
             if (!user) return { success: false, error: "Invalid email." };
             let isValid = false;
             if (user.pin.startsWith('$2a$') || user.pin.startsWith('$2b$') || user.pin.startsWith('$2y$')) {
               isValid = verifyPin(cleanPwd, user.pin);
             } else {
               isValid = user.pin === cleanPwd;
             }
             if (!isValid) return { success: false, error: "Incorrect password." };
          }

          if (!user) return { success: false, error: "User account not found." };
          
          const safeBusinessIds = user.businessIds || [];
          if (safeBusinessIds.length === 0) return { success: false, error: "This user has no assigned business." };

          return { success: true, code: safeBusinessIds[0] };
        } catch (e: any) {
          console.warn("Get business code network error:", e);
          return { success: false, error: "An error occurred fetching the business code." };
        }
      },
      signupWithEmail: async (email: string, password: string, businessName: string, location?: string, district?: string, whatsapp?: string) => {
        try {
          const cleanEmail = email.trim();
          const cleanPwd = password.trim();
          const cleanBizName = businessName.trim();
          const cleanLocation = location?.trim();
          const cleanDistrict = district?.trim();
          const cleanWhatsapp = whatsapp?.trim();
          
          let userId = `OWN-${Math.random().toString(36).substring(2, 8).toUpperCase()}`;

          if (isSupabaseConfigured()) {
            try {
              const { data, error } = await supabase.auth.signUp({
                email: cleanEmail,
                password: cleanPwd
              });
              if (error) {
                 if (error.message.includes("Failed to fetch") || error.message.includes("Network")) {
                    console.warn("Network error during signup, creating account locally only.");
                 } else {
                    return { success: false, error: error.message };
                 }
              } else if (data?.user) {
                userId = data.user.id;
              }
            } catch (e: any) {
               console.warn("Exception during Supabase signup:", e);
            }
          }

          // Generate the business code
          const prefix = cleanBizName.replace(/[^a-zA-Z0-9]/g, '').substring(0, 3).toUpperCase();
          const randStr = Math.random().toString(36).substring(2, 8).toUpperCase();
          const newBizId = (prefix + randStr).substring(0, 8).padEnd(8, 'X');

          // Clear old data when a brand new account is registered
          set({
            transactions: [],
            products: [],
            debts: [],
            attendances: [],
            discrepancies: [],
            reminders: [],
            targets: [],
            discounts: [],
            suppliers: [],
            customers: [],
            summaries: []
          });

          // Create owner user (email acts as name, password acts as pin)
          get().addUser({
            id: userId,
            name: cleanEmail,
            role: 'owner',
            pin: cleanPwd, 
            businessIds: [newBizId]
          } as any);

          // Create business
          get().addBusiness({
            id: newBizId,
            name: cleanBizName,
            ownerId: userId,
            location: cleanLocation,
            district: cleanDistrict,
            whatsapp: cleanWhatsapp
          });

          // Establish clean, light theme settings natively for the new user/business
          const initialSettings: Partial<AppSettings> = { 
            theme: 'light', 
            currency: 'UGX', 
            updatedAt: Date.now()
          };
          set({ settings: initialSettings as AppSettings });
          if (isSupabaseConfigured()) {
            liveSyncSettingsUpsert(newBizId, initialSettings);
          }
          
          return { success: true };
        } catch (e: any) {
          console.warn("Signup with email failed (network):", e);
          return { success: false, error: e.message || "An error occurred during sign up." };
        }
      },
      handleRealtimeSyncEvent: (table, eventType, newRecord, oldRecord) => {
        const state = get() as any;

        if (table === 'app_settings') {
          if (eventType === 'INSERT' || eventType === 'UPDATE') {
            if (newRecord && newRecord.settings_data) {
               const cbId = state.currentBusiness?.id || (state.currentUser?.businessIds && state.currentUser.businessIds.length > 0 ? state.currentUser.businessIds[0] : null);
               if (cbId && newRecord.business_id === cbId) {
                  set({ settings: { ...state.settings, ...newRecord.settings_data } });
               }
            }
          }
          return;
        }

        // Find which state key matches this table
        // Reverse-map standard to custom tables for transactions
        let storeKey = '';
        if (['sales', 'expenses', 'returns_inwards', 'returns_outwards', 'transactions'].includes(table)) {
          storeKey = 'transactions';
        } else {
          storeKey = table; // Assuming table name matches state key (users, businesses, products, debts, suppliers, customers, attendances, discrepancies, reminders, targets, discounts)
        }
        
        const list = state[storeKey];
        if (!list || !Array.isArray(list)) return; // Not a managed collection or unrecognized table

        if (eventType === 'DELETE' && oldRecord && oldRecord.id) {
          console.log(`Realtime delete: ${storeKey} ${oldRecord.id}`);
          let deletePayload: any = {
            [storeKey]: list.filter((item: any) => item.id !== oldRecord.id)
          };
          if (storeKey === 'businesses' && state.currentBusiness?.id === oldRecord.id) {
            deletePayload.currentBusiness = null;
          }
          if (storeKey === 'users' && state.currentUser?.id === oldRecord.id) {
            deletePayload.currentUser = null;
          }
          set(deletePayload);
        } else if ((eventType === 'INSERT' || eventType === 'UPDATE') && newRecord && newRecord.id) {
          const parsedRecord = fromDbRecord(storeKey, newRecord);
          // Special case mapping for transactions since they are split among tables
          if (storeKey === 'transactions') {
            if (table === 'sales') parsedRecord.type = 'sale';
            if (table === 'expenses') parsedRecord.type = 'expense';
            if (table === 'returns_inwards') parsedRecord.type = 'return_inwards';
            if (table === 'returns_outwards') parsedRecord.type = 'return_outwards';
          }
          
          const index = list.findIndex((item: any) => item.id === parsedRecord.id);
          const newList = [...list];
          if (index >= 0) {
            newList[index] = { ...newList[index], ...parsedRecord };
          } else {
            // Unshift new item to put at top (most recent)
            newList.unshift(parsedRecord);
          }
          
          let updatePayload: any = { [storeKey]: newList };
          
          if (storeKey === 'businesses' && state.currentBusiness?.id === parsedRecord.id) {
            updatePayload.currentBusiness = { ...state.currentBusiness, ...parsedRecord };
          }
          if (storeKey === 'users' && state.currentUser?.id === parsedRecord.id) {
            updatePayload.currentUser = { ...state.currentUser, ...parsedRecord };
          }
          
          set(updatePayload);
        }
      }
    }),
    { 
      name: 'bizincome-storage',
      onRehydrateStorage: () => (state) => {
        state?.setHasHydrated(true);
      }
    }
  )
);
