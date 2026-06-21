export type TransactionType = 'sale' | 'expense' | 'purchase' | 'return_inwards' | 'return_outwards' | 'other_income';

export interface TransactionItem {
  productId: string;
  variantId?: string;
  name: string;
  quantity: number;
  price: number;
}

export interface Transaction {
  id: string;
  type?: TransactionType;
  direction?: 'IN' | 'OUT';
  amount?: number;
  date: string;
  description?: string;
  sales: number;
  expenses: number;
  profit: number;
  paymentType: 'cash' | 'credit';
  items?: TransactionItem[];
  productId?: string;
  variantId?: string;
  quantity?: number;
  businessId: string;
  userId: string;
  note?: string;
  category?: string;
  debtId?: string;
  discountAmount?: number;
  appliedDiscountIds?: string[];
  couponCode?: string;
  dueDate?: string;
  isRecurring?: boolean;
  recurringFrequency?: 'daily' | 'weekly' | 'monthly' | 'yearly' | 'none';
  autoDeduct?: boolean;
  isGoodForResale?: boolean;
  customerName?: string;
  customerPhone?: string;
  customerEmail?: string;
}

export interface ProductVariant {
  id: string;
  name: string;
  quantity: number;
  buyingPrice: number;
  sellingPrice: number;
  lowStockThreshold: number;
  expenses: { name: string; amount: number }[];
  accumulatedCost?: number;
}

export interface ProductExpense {
  name: string;
  amount: number;
}

export interface Product {
  id: string;
  name: string;
  category?: string;
  quantity: number;
  stock?: number;
  price?: number;
  costPrice?: number;
  minStock?: number;
  buyingPrice?: number;
  sellingPrice?: number;
  expiryDate?: string;
  lowStockThreshold?: number;
  barcode?: string;
  businessId: string;
  isArchived?: boolean;
  paymentMethod?: 'cash' | 'credit';
  variants?: ProductVariant[];
  expenses?: ProductExpense[];
  expenseAmount?: number;
  expenseName?: string;
  accumulatedCost?: number;
}

export interface Debt {
  id: string;
  businessId: string;
  name?: string;
  customerName?: string;
  phone?: string;
  email?: string;
  amount: number;
  totalCost?: number;
  type?: 'customer' | 'supplier';
  status: 'unpaid' | 'paid' | 'pending';
  date: string;
  dueDate?: string;
  product?: string;
  location?: string;
  quantity?: number;
  isArchived?: boolean;
}

export interface Customer {
  id: string;
  businessId: string;
  name: string;
  phone?: string;
  email?: string;
  location?: string;
  whatsappNumber?: string;
  productTaken?: string;
  frequency?: 'daily' | 'weekly' | 'monthly';
  createdAt: string;
  isArchived?: boolean;
}

export interface Business {
  id: string;
  name: string;
  ownerId?: string;
  type?: string;
  location?: string;
  district?: string;
  phone?: string;
  whatsapp?: string;
  startingCapital?: number;
  logo?: string;
  appLogoWidth?: number;
  appLogoHeight?: number;
  appLogoScale?: number;
  receiptLogoWidth?: number;
  receiptLogoHeight?: number;
  receiptLogoScale?: number;
  receiptFooter?: string;
  receiptDesign?: 'classic' | 'modern' | 'minimal';
  receiptFontColor?: string;
  receiptFontSize?: 'sm' | 'base' | 'lg' | 'xl';
  receiptBold?: boolean;
  receiptItalic?: boolean;
  businessDetailsFontColor?: string;
  businessDetailsFontSize?: 'sm' | 'base' | 'lg' | 'xl';
  lastDrawerAmount?: number;
}

export interface User {
  id: string;
  name: string;
  role: 'owner' | 'employee' | 'admin';
  pin: string;
  businessIds: string[];
}

export interface Attendance {
  id: string;
  userId: string;
  businessId: string;
  loginTime: string;
  logoutTime?: string;
  firstActivityTime?: string;
  status: 'active' | 'logged_out';
  totalSales: number;
}

export interface DiscrepancyLog {
  id: string;
  businessId: string;
  userId: string;
  userName: string;
  action: string;
  expectedAmount: number;
  typedAmount: number;
  difference: number;
  reason: string;
  timestamp: string;
}

export interface Reminder {
  id: string;
  businessId: string;
  title: string;
  description?: string;
  time?: string;
  frequency?: 'daily' | 'weekly' | 'monthly' | 'once';
  isActive?: boolean;
  dueDate?: string;
  dueTime?: string;
  status?: 'pending' | 'completed';
}

export interface Target {
  id: string;
  businessId: string;
  category?: 'Sales' | 'Profits';
  period?: 'daily' | 'weekly' | 'monthly';
  targetAmount?: number;
  targetDate?: string;
  targetType?: 'daily' | 'weekly' | 'monthly';
  targetMetric?: 'sales' | 'profit';
  targetValue?: number;
  currentValue?: number;
  startDate?: string;
  endDate?: string;
}

export interface DiscountRule {
  id: string;
  businessId: string;
  name: string;
  type: 'percentage' | 'fixed';
  value: number;
  minSpend?: number;
  minQty?: number;
  startDate?: string;
  endDate?: string;
  isActive: boolean;
  applyTo?: 'all' | 'specific';
  applicableProductIds?: string[];
  customerType?: 'all' | 'specific';
  applicableCustomerIds?: string[];
  isTimeBased?: boolean;
  isCoupon?: boolean;
  couponCode?: string;
  usageLimit?: number;
  currentUsage?: number;
}

export interface Supplier {
  id: string;
  businessId: string;
  name: string;
  companyName?: string;
  phone?: string;
  email?: string;
  address?: string;
  suppliedProducts?: string[];
  isActive: boolean;
}

export interface Summary {
  id: string;
  businessId: string;
  date: string;
  period: 'daily' | 'weekly' | 'monthly';
  totalSales: number;
  totalExpenses: number;
  netProfit: number;
  transactionCount: number;
  cashSales: number;
  creditSales: number;
}

export interface AppSettings {
  currency: string;
  receiptPrinterType?: '58mm' | '80mm';
  expectedStartTime?: string;
  expectedEndTime?: string;
  theme?: 'light' | 'dark';
  activationExpiresAt?: number;
  activationCode?: string;
  planType?: string;
  updatedAt?: number;
  stockAlertMinLevel?: number;
  autoDownloadAuditSettings?: {
    frequency: 'never' | 'daily' | '3days' | 'weekly';
    time: string;
    lastDownloadedDate?: string;
  };
  autoBackupSettings?: {
    frequency: 'None' | 'Daily' | 'Weekly' | 'Monthly';
    time: string;
    lastBackupDate?: string;
    lastAutoBackupDate?: string;
  };
}
