import type { SavedInvoiceListItem } from './types';
import { paymentStatus } from './payment-status';

export function receivables(rows: SavedInvoiceListItem[], now = new Date()) {
  const groups = new Map<string, { outstanding: number; overdue: number; paid: number; open: number }>();
  const statuses = new Map<string, string>();
  for (const row of rows) {
    const { currencyCode, balanceDue, dueDate } = row;
    if (!row.issued || !currencyCode || balanceDue == null || statuses.has(row.id)) continue;
    const status = paymentStatus(row.total, balanceDue, dueDate || '', now);
    if (!status) continue;
    statuses.set(row.id, status);
    const group = groups.get(currencyCode) ?? { outstanding: 0, overdue: 0, paid: 0, open: 0 };
    const cents = Math.round(balanceDue * 100);
    if (cents > 0) {
      group.open++;
      group.outstanding += cents;
      if (status.startsWith('Overdue')) group.overdue += cents;
    } else group.paid++;
    groups.set(currencyCode, group);
  }
  return { groups, statuses };
}
