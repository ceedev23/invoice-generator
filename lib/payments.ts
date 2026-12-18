import type { Invoice } from './types';
import { calculateInvoice } from './utils';

export function addPayment(invoice: Invoice, amount: number, date: string): Partial<Invoice> {
  const cents = Math.round(amount * 100);
  if (!Number.isSafeInteger(cents) || cents <= 0 || Math.abs(amount * 100 - cents) > 0.00001)
    throw Error('Enter a positive payment with up to two decimal places.');
  const day = new Date(date + 'T00:00:00Z');
  if (!Number.isFinite(day.getTime()) || day.toISOString().slice(0,10) !== date)
    throw Error('Enter a valid payment date.');
  if (cents > Math.round(calculateInvoice(invoice).balanceDue * 100))
    throw Error('Payment exceeds the remaining balance.');
  const previous = invoice.showAmountPaid ? Math.round(invoice.amountPaid * 100) : 0;
  return { payments: [...(invoice.payments ?? []), {date, cents}], showAmountPaid:true,
    amountPaid:(previous + cents) / 100 };
}
