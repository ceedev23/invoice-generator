export interface InvoiceItem {
  id: string;
  name: string;
  quantity: number;
  rate: number;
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
  id: string;
  title: string;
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
  showShipTo: boolean;
  showPoNumber: boolean;
  showDiscount: boolean;
  showTax: boolean;
  showShipping: boolean;
  showAmountPaid: boolean;
  discountType: DiscountType;
  discountValue: number;
  taxType: TaxType;
  taxValue: number;
  shippingValue: number;
  amountPaid: number;
  currencySymbol: string;
  currencyCode: string;
  primaryColor: string;
  fontFamily: string;
  labels: InvoiceLabels;
}

export interface SavedInvoiceListItem {
  id: string;
  number: string;
  to: string;
  date: string;
  total: number;
  currencySymbol: string;
  updatedAt: string;
}
