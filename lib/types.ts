export interface InvoiceItem {
  id: string;
  name: string;
  quantity: number;
  rate: number;
  /** When true, line total is `rate` only (no quantity × rate). */
  amountOnly?: boolean;
}

export type DiscountType = 'percentage' | 'fixed';
export type TaxType = 'percentage' | 'fixed';

export interface InvoiceLabels {
  documentTitle: string;
  invoiceNumber: string;
  from: string;
  to: string;
  shipTo: string;
  date: string;
  paymentTerms: string;
  dueDate: string;
  poNumber: string;
  itemHeader: string;
  quantityHeader: string;
  rateHeader: string;
  amountHeader: string;
  subtotal: string;
  discount: string;
  tax: string;
  shipping: string;
  total: string;
  amountPaid: string;
  balanceDue: string;
  notes: string;
  terms: string;
}

export interface Invoice {
  payments?: { date: string; cents: number }[];
  issued?: boolean;
  id: string;
  title: string; // The selected document template type
  number: string;
  logo: string | null;
  from: string;
  to: string;
  shipTo: string;
  date: string;
  paymentTerms: string;
  dueDate: string;
  poNumber: string;
  items: InvoiceItem[];
  notes: string;
  terms: string;
  
  // Toggles for optional fields
  showShipTo: boolean;
  showPoNumber: boolean;
  showDiscount: boolean;
  showTax: boolean;
  showShipping: boolean;
  showAmountPaid: boolean;
  
  // Dynamic fields
  discountType: DiscountType;
  discountValue: number;
  taxType: TaxType;
  taxValue: number;
  shippingValue: number;
  amountPaid: number;
  
  currencySymbol: string;
  currencyCode: string;
  primaryColor: string; // Tailwind color or Hex
  fontFamily: string; // Inter, Playfair, custom, etc.
  
  labels: InvoiceLabels;
}

export interface SavedInvoiceListItem {
  services?: InvoiceItem[];
  issued?: boolean;
  balanceDue?: number;
  dueDate?: string;
  currencyCode?: string;
  id: string;
  number: string;
  to: string;
  date: string;
  total: number;
  currencySymbol: string;
  updatedAt: string;
}
