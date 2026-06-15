import { Invoice, InvoiceItem, InvoiceLabels } from '@/lib/types';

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

export const createEmptyItem = (): InvoiceItem => ({
  id: Math.random().toString(36).substr(2, 9),
  name: '',
  quantity: 1,
  rate: 0,
});

export const createDefaultInvoice = (): Invoice => {
  const today = getTodayDateString();
  const due = new Date();
  due.setDate(due.getDate() + 30);
  const dueString = due.toISOString().split('T')[0];

  return {
    id: Math.random().toString(36).substr(2, 9),
    title: 'INVOICE',
    number: '1',
    logo: null,
    from: 'Your Company Name\n123 Business Rd\nCity, State 12345\ncontact@yourcompany.com',
    to: 'Client Name\nClient Company Ltd\n456 Developer Avenue\nSuite 100',
    shipTo: '',
    date: today,
    paymentTerms: 'Net 30',
    dueDate: dueString,
    poNumber: '',
    items: [
      {
        id: 'item-1',
        name: 'Professional Web Design & Development (Custom Design, responsive layouts, CMS integration)',
        quantity: 1,
        rate: 2500,
      },
      {
        id: 'item-2',
        name: 'Cloud Hosting Setup and API Integration Services (AWS deployment, DNS mapping, SSL)',
        quantity: 15,
        rate: 120,
      },
    ],
    notes: 'Thank you for your business! Please let us know if you have any questions regarding this invoice.',
    terms: 'Please pay within 30 days of the invoice date. Late payments are subject to a 1.5% fee per month or the maximum rate permitted by law.',
    
    showShipTo: false,
    showPoNumber: false,
    showDiscount: true,
    showTax: true,
    showShipping: false,
    showAmountPaid: true,
    
    discountType: 'percentage',
    discountValue: 10,
    taxType: 'percentage',
    taxValue: 13,
    shippingValue: 0,
    amountPaid: 200,
    
    currencySymbol: '$',
    currencyCode: 'CAD',
    primaryColor: '#0ea5e9', // Elegant teal/blue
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
  const subtotal = invoice.items.reduce((sum, item) => sum + (item.quantity * item.rate), 0);
  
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
  { title: 'INVOICE', placeholderNo: '1', defaultNotes: 'Thank you for your business!' },
  { title: 'CREDIT NOTE', placeholderNo: 'CN-1', defaultNotes: 'Credit note adjustment' },
  { title: 'QUOTE', placeholderNo: 'QT-1', defaultNotes: 'Quote is valid for 30 days.' },
  { title: 'PURCHASE ORDER', placeholderNo: 'PO-1', defaultNotes: 'Please deliver to the address specified.' },
  { title: 'RECEIPT', placeholderNo: 'RC-1', defaultNotes: 'Thank you for your payment!' },
];
