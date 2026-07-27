import { Invoice, InvoiceItem, InvoiceLabels } from '@/lib/types';

export const formatDisplayDate = (isoDate: string): string => {
  if (!isoDate) return '';
  const d = new Date(`${isoDate}T00:00:00`);
  if (isNaN(d.getTime())) return isoDate;
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
};

export const formatCurrency = (amount: number, symbol: string, code: string): string => {
  const formatted = amount.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  if (symbol === 'C$' || (symbol === '$' && code === 'CAD')) return `CA$${formatted}`;
  if (symbol === 'A$' || (symbol === '$' && code === 'AUD')) return `A$${formatted}`;
  if (symbol === '$' && code && code !== 'USD') return `${code}${symbol}${formatted}`;
  return `${symbol}${formatted}`;
};

export const DEFAULT_LABELS: InvoiceLabels = {
  documentTitle: 'INVOICE',
  invoiceNumber: 'Invoice #',
  from: 'Who is this invoice from?',
  to: 'Bill To',
  shipTo: 'Ship To',
  date: 'Date',
  paymentTerms: 'Payment Terms',
  dueDate: 'Due Date',
  poNumber: 'PO Number',
  itemHeader: 'Item',
  quantityHeader: 'Quantity',
  rateHeader: 'Rate',
  amountHeader: 'Amount',
  subtotal: 'Subtotal',
  discount: 'Discount',
  tax: 'Tax',
  shipping: 'Shipping',
  total: 'Total',
  amountPaid: 'Amount Paid',
  balanceDue: 'Balance Due',
  notes: 'Notes',
  terms: 'Terms',
};

export const getTodayDateString = (): string => {
  const today = new Date();
  const yyyy = today.getFullYear();
  const mm = String(today.getMonth() + 1).padStart(2, '0');
  const dd = String(today.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
};

/** 5-digit invoice number from date: YY + day-of-year (e.g. 2026-06-14 → 26165). */
export const generateInvoiceNumber = (date: string): string => {
  const [year, month, day] = date.split('-').map(Number);
  if (!year || !month || !day) return '00001';

  const yearStart = Date.UTC(year, 0, 1);
  const invoiceDate = Date.UTC(year, month - 1, day);
  const dayOfYear = Math.floor((invoiceDate - yearStart) / (1000 * 60 * 60 * 24)) + 1;
  const yy = String(year % 100).padStart(2, '0');
  const ddd = String(dayOfYear).padStart(3, '0');

  return `${yy}${ddd}`;
};

export const createEmptyItem = (amountOnly = false): InvoiceItem => ({
  id: Math.random().toString(36).substr(2, 9),
  name: '',
  quantity: 1,
  rate: 0,
  amountOnly,
});

export const getItemLineTotal = (item: InvoiceItem): number => {
  if (item.amountOnly) return item.rate;
  return item.quantity * item.rate;
};

/** Blank invoice for manual entry (no time-tracker hours required). */
export const createBlankInvoice = (): Invoice => {
  const date = getTodayDateString();
  const due = new Date(`${date}T12:00:00`);
  due.setDate(due.getDate() + 30);
  const dueDate = due.toISOString().split('T')[0];

  return {
    id: `inv_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`,
    title: 'INVOICE',
    number: generateInvoiceNumber(date),
    logo: null,
    from: '',
    to: '',
    shipTo: '',
    date,
    paymentTerms: '',
    dueDate,
    poNumber: '',
    items: [createEmptyItem()],
    notes: '',
    terms: '',

    showShipTo: false,
    showPoNumber: false,
    showDiscount: false,
    showTax: true,
    showShipping: false,
    showAmountPaid: false,

    discountType: 'percentage',
    discountValue: 0,
    taxType: 'percentage',
    taxValue: 13,
    shippingValue: 0,
    amountPaid: 0,

    currencySymbol: '$',
    currencyCode: 'CAD',
    primaryColor: '#3b82f6',
    fontFamily: 'font-inter',

    labels: { ...DEFAULT_LABELS },
  };
};

export const createDefaultInvoice = (): Invoice => {
  const date = '2026-05-25';
  const dueDate = '2026-06-08';

  return {
    id: 'inv_default',
    title: 'INVOICE',
    number: generateInvoiceNumber(date),
    logo: null,
    from: 'Chinedum Akpala',
    to: 'The Crystal Clean Team\n1046 Kent Avenue, Oakville, Ontario\n416-906-1878\ninfo@thecrystalcleanteam.com',
    shipTo: '',
    date,
    paymentTerms: '',
    dueDate,
    poNumber: '',
    items: [
      {
        id: 'item-1',
        name: 'Cleaning Service',
        quantity: 1,
        rate: 200,
      },
      {
        id: 'item-2',
        name: 'Cleaning Service',
        quantity: 7,
        rate: 23,
      },
    ],
    notes: '',
    terms: '',

    showShipTo: true,
    showPoNumber: true,
    showDiscount: false,
    showTax: true,
    showShipping: false,
    showAmountPaid: true,

    discountType: 'percentage',
    discountValue: 0,
    taxType: 'percentage',
    taxValue: 13,
    shippingValue: 0,
    amountPaid: 0,

    currencySymbol: '$',
    currencyCode: 'CAD',
    primaryColor: '#3b82f6',
    fontFamily: 'font-inter',

    labels: { ...DEFAULT_LABELS },
  };
};

export interface InvoiceCalculations {
  subtotal: number;
  discountAmount: number;
  taxAmount: number;
  total: number;
  balanceDue: number;
}

export const calculateInvoice = (invoice: Invoice): InvoiceCalculations => {
  const subtotal = invoice.items.reduce((sum, item) => sum + getItemLineTotal(item), 0);
  
  let discountAmount = 0;
  if (invoice.showDiscount && invoice.discountValue > 0) {
    if (invoice.discountType === 'percentage') {
      discountAmount = subtotal * (invoice.discountValue / 100);
    } else {
      discountAmount = invoice.discountValue;
    }
  }
  
  const subtotalAfterDiscount = Math.max(0, subtotal - discountAmount);
  
  let taxAmount = 0;
  if (invoice.showTax && invoice.taxValue > 0) {
    if (invoice.taxType === 'percentage') {
      taxAmount = subtotalAfterDiscount * (invoice.taxValue / 100);
    } else {
      taxAmount = invoice.taxValue;
    }
  }
  
  const shipping = invoice.showShipping ? invoice.shippingValue : 0;
  const total = parseFloat((subtotalAfterDiscount + taxAmount + shipping).toFixed(2));
  
  const paid = invoice.showAmountPaid ? invoice.amountPaid : 0;
  const balanceDue = parseFloat((total - paid).toFixed(2));
  
  return {
    subtotal: parseFloat(subtotal.toFixed(2)),
    discountAmount: parseFloat(discountAmount.toFixed(2)),
    taxAmount: parseFloat(taxAmount.toFixed(2)),
    total,
    balanceDue,
  };
};

export const COMMON_CURRENCIES = [
  { symbol: '$', code: 'USD', name: 'US Dollar ($)' },
  { symbol: '€', code: 'EUR', name: 'Euro (€)' },
  { symbol: '£', code: 'GBP', name: 'British Pound (£)' },
  { symbol: '¥', code: 'JPY', name: 'Japanese Yen (¥)' },
  { symbol: 'C$', code: 'CAD', name: 'Canadian Dollar (C$)' },
  { symbol: 'A$', code: 'AUD', name: 'Australian Dollar (A$)' },
  { symbol: '₹', code: 'INR', name: 'Indian Rupee (₹)' },
  { symbol: 'CHF', code: 'CHF', name: 'Swiss Franc (CHF)' },
  { symbol: 'R$', code: 'BRL', name: 'Brazilian Real (R$)' },
  { symbol: 'kr', code: 'SEK', name: 'Swedish Krona (kr)' },
  { symbol: '₱', code: 'PHP', name: 'Philippine Peso (₱)' },
  { symbol: '₫', code: 'VND', name: 'Vietnamese Dong (₫)' },
  { symbol: '₪', code: 'ILS', name: 'Israeli New Shekel (₪)' },
];

export const COLOR_OPTIONS = [
  { value: '#3b82f6', name: 'Blue', bgClass: 'bg-blue-500' },
  { value: '#10b981', name: 'Emerald', bgClass: 'bg-emerald-500' },
  { value: '#ef4444', name: 'Crimson', bgClass: 'bg-red-500' },
  { value: '#f59e0b', name: 'Amber', bgClass: 'bg-amber-500' },
  { value: '#6366f1', name: 'Indigo', bgClass: 'bg-indigo-500' },
  { value: '#8b5cf6', name: 'Purple', bgClass: 'bg-purple-500' },
  { value: '#ec4899', name: 'Pink', bgClass: 'bg-pink-500' },
  { value: '#14b8a6', name: 'Teal', bgClass: 'bg-teal-500' },
  { value: '#1f2937', name: 'Charcoal', bgClass: 'bg-gray-800' },
];

export const FONT_OPTIONS = [
  { value: 'font-inter', name: 'Inter (Modern)' },
  { value: 'font-plus-jakarta', name: 'Plus Jakarta (Elegant)' },
  { value: 'font-playfair', name: 'Playfair Display (Classic Serif)' },
  { value: 'font-jetbrains', name: 'JetBrains Mono (Technical)' },
];

export const DOCUMENT_TEMPLATES = [
  { title: 'INVOICE', defaultNotes: 'Thank you for your business!' },
  { title: 'CREDIT NOTE', defaultNotes: 'Credit note adjustment' },
  { title: 'QUOTE', defaultNotes: 'Quote is valid for 30 days.' },
  { title: 'PURCHASE ORDER', defaultNotes: 'Please deliver to the address specified.' },
  { title: 'RECEIPT', defaultNotes: 'Thank you for your payment!' },
];
