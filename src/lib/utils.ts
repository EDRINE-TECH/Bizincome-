import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export const formatCurrencyInput = (value: string | number): string => {
  if (value === undefined || value === null) return '';
  const stringValue = value.toString();
  const numericString = stringValue.replace(/[^0-9.]/g, '');
  if (!numericString) return '';
  
  const parts = numericString.split('.');
  parts[0] = new Intl.NumberFormat('en-US').format(parseInt(parts[0] || '0', 10));
  
  if (parts.length > 1) {
    return `${parts[0]}.${parts[1].slice(0, 2)}`;
  }
  
  if (stringValue.endsWith('.')) {
    return `${parts[0]}.`;
  }
  
  return parts[0];
};

export const formatCurrency = (amount: number): string => {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'UGX',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0
  }).format(amount).replace('UGX', 'UGX ');
};

export const formatUgandanPhone = (phone?: string): string => {
  if (!phone) return '';
  const digits = phone.replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('0')) return '+256' + digits.substring(1);
  if (digits.startsWith('256')) return '+' + digits;
  return '+256' + digits;
};

export const parseCurrencyInput = (value: string | number | undefined | null): number => {
  if (value === undefined || value === null) return 0;
  if (typeof value === 'number') return value;
  const numericString = value.toString().replace(/[^0-9.]/g, '');
  if (!numericString) return 0;
  return parseFloat(numericString);
};

export function parseToLocalDate(dateStr: string): Date {
  if (!dateStr) return new Date();
  
  if (dateStr.includes('T')) {
    const parsed = new Date(dateStr);
    if (!isNaN(parsed.getTime())) {
      return parsed;
    }
  }
  
  const match = dateStr.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (match) {
    const year = parseInt(match[1], 10);
    const month = parseInt(match[2], 10) - 1;
    const day = parseInt(match[3], 10);
    return new Date(year, month, day);
  }
  
  const d = new Date(dateStr);
  if (!isNaN(d.getTime())) {
    return d;
  }
  return new Date();
}

export function formatLocalDateWithoutTime(date: Date | string): string {
  const d = typeof date === 'string' ? parseToLocalDate(date) : date;
  const y = d.getFullYear();
  const m = (d.getMonth() + 1).toString().padStart(2, '0');
  const r = d.getDate().toString().padStart(2, '0');
  return `${y}-${m}-${r}`;
}

