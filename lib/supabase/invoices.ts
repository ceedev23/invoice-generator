import { Invoice, SavedInvoiceListItem } from '@/lib/types';
import { calculateInvoice } from '@/lib/utils';
import { getSupabase } from './client';

export const DRAFT_ID = '__draft__';

function rowToListItem(row: {
  id: string;
  number: string | null;
  client_name: string | null;
  invoice_date: string | null;
  total: number;
  currency_symbol: string;
  updated_at: string;
  services?: unknown;
  issued?: unknown;
  title?: unknown;
  due?: unknown;
  code?: unknown;
  paid?: unknown;
  show_paid?: unknown;
}): SavedInvoiceListItem {
  return {
    id: row.id,
    number: row.number ?? '',
    to: row.client_name ?? 'No Client Name',
    date: row.invoice_date ?? 'No Date',
    total: Number(row.total),
    services: Array.isArray(row.services) ? row.services : [],
    issued: row.issued === true && String(row.title).trim().toUpperCase() === 'INVOICE',
    dueDate: String(row.due ?? ''),
    currencyCode: String(row.code ?? ''),
    balanceDue: (Math.round(Number(row.total) * 100) -
      (row.show_paid === true ? Math.round(Number(row.paid ?? 0) * 100) : 0)) / 100,
    currencySymbol: row.currency_symbol,
    updatedAt: row.updated_at,
  };
}

function invoiceToRow(userId: string, invoice: Invoice, isDraft: boolean) {
  const calculations = calculateInvoice(invoice);
  return {
    id: isDraft ? DRAFT_ID : invoice.id,
    user_id: userId,
    is_draft: isDraft,
    data: invoice,
    number: invoice.number,
    client_name: invoice.to || 'No Client Name',
    invoice_date: invoice.date || 'No Date',
    total: calculations.total,
    currency_symbol: invoice.currencySymbol,
    updated_at: new Date().toISOString(),
  };
}

export async function fetchDraft(
  userId: string
): Promise<{ invoice: Invoice | null; updatedAt: string | null }> {
  const supabase = getSupabase();
  const { data, error } = await supabase
    .from('invoices')
    .select('data, updated_at')
    .eq('user_id', userId)
    .eq('is_draft', true)
    .maybeSingle();

  if (error) throw error;
  return {
    invoice: data?.data ? (data.data as Invoice) : null,
    updatedAt: data?.updated_at ?? null,
  };
}

export async function fetchSavedList(userId: string): Promise<SavedInvoiceListItem[]> {
  const supabase = getSupabase();
  const { data, error } = await supabase
    .from('invoices')
    .select('id, number, client_name, invoice_date, total, currency_symbol, updated_at, services:data->items, issued:data->issued, title:data->title, due:data->dueDate, code:data->currencyCode, paid:data->amountPaid, show_paid:data->showAmountPaid')
    .eq('user_id', userId)
    .eq('is_draft', false)
    .order('updated_at', { ascending: false });

  if (error) throw error;
  return (data ?? []).map(rowToListItem);
}

export async function fetchInvoice(userId: string, id: string): Promise<Invoice | null> {
  const supabase = getSupabase();
  const { data, error } = await supabase
    .from('invoices')
    .select('data')
    .eq('user_id', userId)
    .eq('id', id)
    .maybeSingle();

  if (error) throw error;
  return data?.data ? (data.data as Invoice) : null;
}

export async function upsertDraft(userId: string, invoice: Invoice): Promise<void> {
  const supabase = getSupabase();
  const row = invoiceToRow(userId, invoice, true);
  const { error } = await supabase
    .from('invoices')
    .upsert(row, { onConflict: 'user_id,id', ignoreDuplicates: false });
  if (error) throw error;
}

export async function saveInvoice(userId: string, invoice: Invoice): Promise<void> {
  const supabase = getSupabase();
  const { error } = await supabase
    .from('invoices')
    .upsert(invoiceToRow(userId, invoice, false), { onConflict: 'user_id,id' });
  if (error) throw error;
}

export async function deleteInvoice(userId: string, id: string): Promise<void> {
  const supabase = getSupabase();
  const { error } = await supabase
    .from('invoices')
    .delete()
    .eq('user_id', userId)
    .eq('id', id);
  if (error) throw error;
}
