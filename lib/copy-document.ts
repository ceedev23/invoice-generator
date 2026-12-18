import type { Invoice, SavedInvoiceListItem } from './types';
import { createBlankInvoice } from './utils';

export function copyForBilling(source: Invoice, saved: SavedInvoiceListItem[]) {
  const fresh = createBlankInvoice();
  const taken = new Set([source.number, ...saved.map(item => item.number)]);
  let number = fresh.number;
  for (let i = 2; taken.has(number); i++) number = fresh.number + '-' + i;
  return {
    ...source, id: fresh.id, date: fresh.date, dueDate: fresh.dueDate, number,
    title: 'INVOICE', issued: false, payments: [], amountPaid: 0, showAmountPaid: false,
    labels: { ...source.labels, documentTitle: 'INVOICE' },
    paymentTerms: '', poNumber: '',
    notes: source.title === 'QUOTE' ? '' : source.notes,
    items: source.items.map(item => ({ ...item })),
  };
}
