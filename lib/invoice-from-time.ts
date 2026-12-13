import { TimeEntry } from '@/lib/time-types';
import { Invoice, InvoiceItem, SavedInvoiceListItem } from '@/lib/types';
import { applyBranding, normalizeLoadedInvoice, recoverBrandingFromStorage } from '@/lib/storage';
import {
  calculateInvoice,
  createBlankInvoice,
  generateInvoiceNumber,
} from '@/lib/utils';
import {
  toDateInputValue,
  formatDate,
  formatHours,
  formatTime,
  getWeekStartISO,
  normalizeClientName,
} from '@/lib/time-utils';
import {
  readLocalDraft,
  writeLocalDraft,
  readLocalSavedList,
  readLocalInvoiceById,
  SAVED_LIST_KEY,
} from '@/lib/invoice-load';
import { upsertDraft, saveInvoice, fetchInvoice, deleteInvoice } from '@/lib/supabase/invoices';
import { upsertProfile } from '@/lib/supabase/profiles';

export const HOURLY_RATE_KEY = 'time_tracker_hourly_rate';

export function getStoredHourlyRate(): number | null {
  if (typeof window === 'undefined') return null;
  const raw = localStorage.getItem(HOURLY_RATE_KEY);
  const parsed = raw ? parseFloat(raw) : NaN;
  return !Number.isNaN(parsed) && parsed > 0 ? parsed : null;
}

export function saveHourlyRate(rate: number, userId?: string | null): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(HOURLY_RATE_KEY, String(rate));

  if (userId) {
    upsertProfile(userId, { hourlyRate: rate }).catch((err) =>
      console.error('Failed to sync hourly rate:', err)
    );
  }
}

function clientNameToSlug(name: string): string {
  const key = normalizeClientName(name);
  if (!key) return 'unassigned';
  // Preserve common legacy IDs, encode punctuation and non-Latin names losslessly.
  if (key !== 'unassigned' && key.length <= 40 && /^[a-z0-9]+( [a-z0-9]+)*$/.test(key)) {
    return key.replaceAll(' ', '-');
  }
  return '~' + encodeURIComponent(key);
}

/** Stable invoice id: one per client per week (Monday start). */
export function getWeeklyInvoiceId(clientName: string, recordedAt: string): string {
  const weekStart = getWeekStartISO(recordedAt);
  return `inv_${weekStart}_${clientNameToSlug(clientName)}`;
}

function getEntryTimestampFromItemId(itemId: string): number {
  const match = itemId.match(/^item_te_(\d+)_/);
  return match ? parseInt(match[1], 10) : 0;
}

function sortLineItemsByRecordedAt(items: InvoiceItem[]): InvoiceItem[] {
  return [...items].sort(
    (a, b) => getEntryTimestampFromItemId(a.id) - getEntryTimestampFromItemId(b.id)
  );
}

export function buildLineItemFromTimeEntry(entry: TimeEntry, hourlyRate: number): InvoiceItem {
  const dateLabel = formatDate(entry.recordedAt);
  const timeLabel = formatTime(entry.recordedAt);
  const hoursLabel = formatHours(entry.hours);
  const name = entry.description
    ? `${entry.description} — ${dateLabel} ${timeLabel} (${hoursLabel})`
    : `Professional services — ${dateLabel} ${timeLabel} (${hoursLabel})`;

  return {
    id: `item_${entry.id}`,
    name,
    quantity: entry.hours,
    rate: hourlyRate,
  };
}

export async function findWeeklyInvoiceForEntry(
  entry: TimeEntry,
  userId: string | null
): Promise<Invoice | null> {
  const id = getWeeklyInvoiceId(entry.clientName, entry.recordedAt);

  const read = async (key: string) => {
    const draft = readLocalDraft().invoice;
    if (draft?.id === key) return draft;
    const local = readLocalInvoiceById(key);
    return local ?? (userId ? await fetchInvoice(userId, key) : null);
  };
  const current = await read(id);
  if (current) {
    if (current.items.some(item => item.id === 'item_' + entry.id)) return current;
    if (normalizeClientName(current.to.split('\n')[0]) === normalizeClientName(entry.clientName)) return current;
    throw Error('Weekly invoice belongs to another recipient. Check the saved invoice.');
  }
  // Older punctuation-based IDs are consulted only to remove a matching line.
  const legacy = normalizeClientName(entry.clientName).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40);
  const oldId = 'inv_' + getWeekStartISO(entry.recordedAt) + '_' + legacy;
  if (entry.clientName && oldId !== id) {
    const old = await read(oldId);
    if (old?.items.some(item => item.id === 'item_' + entry.id)) return old;
  }
  return null;
}

export function buildOrUpdateWeeklyInvoice(
  entry: TimeEntry,
  hourlyRate: number,
  existing: Invoice | null,
  branding = recoverBrandingFromStorage()
): { invoice: Invoice; isNew: boolean } {
  const weekStart = getWeekStartISO(entry.recordedAt);
  const id = getWeeklyInvoiceId(entry.clientName, entry.recordedAt);
  const lineItem = buildLineItemFromTimeEntry(entry, hourlyRate);

  if (existing && existing.id === id) {
    if (existing.items.some((item) => item.id === lineItem.id)) {
      return { invoice: existing, isNew: false };
    }

    const invoice: Invoice = {
      ...existing,
      items: sortLineItemsByRecordedAt([...existing.items, lineItem]),
    };
    return { invoice, isNew: false };
  }

  const due = new Date(`${weekStart}T00:00:00Z`);
  due.setUTCDate(due.getUTCDate() + 30);
  const dueDate = due.toISOString().split('T')[0];
  const weekLabel = formatDate(`${weekStart}T12:00:00`);

  const base = normalizeLoadedInvoice(createBlankInvoice());
  const invoice: Invoice = {
    ...base,
    id,
    number: generateInvoiceNumber(weekStart),
    date: weekStart,
    dueDate,
    to: entry.clientName,
    items: [lineItem],
    notes: `Weekly invoice — week starting ${weekLabel}`,
    terms: '',
    amountPaid: 0,
    showAmountPaid: false,
    showDiscount: false,
  };

  return { invoice: applyBranding(invoice, branding), isNew: true };
}

/** @deprecated Use buildOrUpdateWeeklyInvoice instead. */
export function buildInvoiceFromTimeEntry(
  entry: TimeEntry,
  hourlyRate: number,
  branding = recoverBrandingFromStorage()
): Invoice {
  return buildOrUpdateWeeklyInvoice(entry, hourlyRate, null, branding).invoice;
}

/** Build an invoice containing only the selected time entries. */
export function buildInvoiceFromSelectedEntries(
  entries: TimeEntry[],
  hourlyRate: number,
  branding = recoverBrandingFromStorage(),
  rates: ReadonlyMap<string, number> = new Map()
): { invoice: Invoice; mixedClients: boolean } {
  if (entries.length === 0) {
    throw new Error('No entries selected');
  }

  const sorted = [...entries].sort(
    (a, b) => new Date(a.recordedAt).getTime() - new Date(b.recordedAt).getTime()
  );

  const clientKeys = new Set(
    sorted.map((e) => normalizeClientName(e.clientName)).filter((k) => k.length > 0)
  );
  const mixedClients = clientKeys.size > 1;
  const clientName = sorted.find((e) => e.clientName.trim())?.clientName ?? '';

  const earliest = toDateInputValue(new Date(sorted[0].recordedAt));
  const due = new Date(`${earliest}T00:00:00Z`);
  due.setUTCDate(due.getUTCDate() + 30);
  const dueDate = due.toISOString().split('T')[0];

  const items = sortLineItemsByRecordedAt(
    sorted.map((entry) => buildLineItemFromTimeEntry(entry, rates.get(entry.id) ?? hourlyRate))
  );

  // Each explicit selection creates a separate document, even with a shared prefix.
  const base = normalizeLoadedInvoice(createBlankInvoice());
  const invoice: Invoice = {
    ...base,
    number: generateInvoiceNumber(earliest),
    date: earliest,
    dueDate,
    to: clientName,
    items,
    notes: `Invoice from ${sorted.length} selected time ${sorted.length === 1 ? 'entry' : 'entries'}`,
    terms: '',
    amountPaid: 0,
    showAmountPaid: false,
    showDiscount: false,
  };

  return { invoice: applyBranding(invoice, branding), mixedClients };
}

function toSavedListItem(invoice: Invoice): SavedInvoiceListItem {
  const calculations = calculateInvoice(invoice);
  return {
    id: invoice.id,
    number: invoice.number,
    to: invoice.to || 'No Client Name',
    date: invoice.date || 'No Date',
    total: calculations.total,
    currencySymbol: invoice.currencySymbol,
    updatedAt: new Date().toISOString(),
  };
}

function persistToLocalStorage(invoice: Invoice, activate = true): void {
  const listItem = toSavedListItem(invoice);
  localStorage.setItem(`invoice_full_state_${invoice.id}`, JSON.stringify(invoice));
  if (activate) writeLocalDraft(invoice);

  const list = readLocalSavedList().filter((item) => item.id !== invoice.id);
  localStorage.setItem(SAVED_LIST_KEY, JSON.stringify([listItem, ...list]));
}

function removeFromLocalStorage(invoiceId: string): void {
  localStorage.removeItem(`invoice_full_state_${invoiceId}`);
  const list = readLocalSavedList().filter((item) => item.id !== invoiceId);
  localStorage.setItem(SAVED_LIST_KEY, JSON.stringify(list));
}

/** Save a time-based invoice to storage and open it as the current draft. */
export async function persistAutoGeneratedInvoice(
  invoice: Invoice,
  userId: string | null
): Promise<{ cloudSynced: boolean }> {
  const previous = readLocalDraft().invoice;
  if (previous && previous.id !== invoice.id) {
    const saved = readLocalInvoiceById(previous.id);
    const meaningful = previous.to || previous.notes || previous.terms || previous.poNumber ||
      previous.items.some(item => item.name || item.rate);
    if (meaningful && JSON.stringify(previous) !== JSON.stringify(saved)) {
      const backup = saved ? { ...previous, id: createBlankInvoice().id } : previous;
      persistToLocalStorage(backup, false);
      if (userId) await saveInvoice(userId, backup);
    }
  }
  persistToLocalStorage(invoice);

  if (!userId) return { cloudSynced: true };

  try {
    await Promise.all([saveInvoice(userId, invoice), upsertDraft(userId, invoice)]);
    return { cloudSynced: true };
  } catch (err) {
    console.error('Failed to sync invoice to cloud:', err);
    return { cloudSynced: false };
  }
}

/** Remove a time entry's line item from its weekly invoice, or delete the invoice if empty. */
export async function removeTimeEntryFromWeeklyInvoice(
  entry: TimeEntry,
  userId: string | null
): Promise<void> {
  const existing = await findWeeklyInvoiceForEntry(entry, userId);
  if (!existing) return;

  const itemId = `item_${entry.id}`;
  const remainingItems = existing.items.filter((item) => item.id !== itemId);
  if (remainingItems.length === existing.items.length) return;

  const active = readLocalDraft().invoice?.id === existing.id;
  if (remainingItems.length === 0) {
    if (active) {
      const blank = applyBranding(createBlankInvoice(), recoverBrandingFromStorage());
      writeLocalDraft(blank);
      if (userId) await upsertDraft(userId, blank);
    }
    removeFromLocalStorage(existing.id);
    if (userId) {
      await deleteInvoice(userId, existing.id);
    }
    return;
  }

  const updated: Invoice = { ...existing, items: remainingItems };
  persistToLocalStorage(updated, active);
  if (userId) {
    await saveInvoice(userId, updated);
    if (active) await upsertDraft(userId, updated);
  }
}
