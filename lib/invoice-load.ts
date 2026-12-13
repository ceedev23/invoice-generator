import { Invoice, SavedInvoiceListItem } from '@/lib/types';
import { applyBranding, normalizeLoadedInvoice, recoverBrandingFromStorage } from '@/lib/storage';
import { createBlankInvoice } from '@/lib/utils';

export const DRAFT_KEY = 'invoice_current_draft';
export const DRAFT_UPDATED_AT_KEY = 'invoice_current_draft_updated_at';
export const SAVED_LIST_KEY = 'invoice_saved_list';

export function readLocalDraft(): { invoice: Invoice | null; updatedAt: string | null } {
  if (typeof window === 'undefined') return { invoice: null, updatedAt: null };

  const raw = localStorage.getItem(DRAFT_KEY);
  if (!raw) return { invoice: null, updatedAt: null };

  try {
    return {
      invoice: normalizeLoadedInvoice(JSON.parse(raw) as Partial<Invoice>),
      updatedAt: localStorage.getItem(DRAFT_UPDATED_AT_KEY),
    };
  } catch {
    return { invoice: null, updatedAt: null };
  }
}

export function writeLocalDraft(invoice: Invoice): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(DRAFT_KEY, JSON.stringify(invoice));
  localStorage.setItem(DRAFT_UPDATED_AT_KEY, new Date().toISOString());
}

export function readLocalInvoiceById(id: string): Invoice | null {
  if (typeof window === 'undefined') return null;

  const raw = localStorage.getItem(`invoice_full_state_${id}`);
  if (!raw) return null;

  try {
    return normalizeLoadedInvoice(JSON.parse(raw) as Partial<Invoice>);
  } catch {
    return null;
  }
}

export function readLocalSavedList(): SavedInvoiceListItem[] {
  if (typeof window === 'undefined') return [];

  const raw = localStorage.getItem(SAVED_LIST_KEY);
  if (!raw) return [];

  try {
    const list = JSON.parse(raw);
    return Array.isArray(list) ? list.filter(item => typeof item?.id === 'string') : [];
  } catch {
    return [];
  }
}

export function pickPreferredDraft(
  cloud: Invoice | null,
  cloudUpdatedAt: string | null,
  local: Invoice | null,
  localUpdatedAt: string | null
): Invoice | null {
  if (cloud && local) {
    const cloudTime = cloudUpdatedAt ? Date.parse(cloudUpdatedAt) : 0;
    const localTime = localUpdatedAt ? Date.parse(localUpdatedAt) : 0;
    return localTime >= cloudTime ? local : cloud;
  }
  return local ?? cloud;
}

export function mergeSavedLists(
  cloud: SavedInvoiceListItem[],
  local: SavedInvoiceListItem[]
): SavedInvoiceListItem[] {
  const byId = new Map<string, SavedInvoiceListItem>();

  for (const item of cloud) byId.set(item.id, item);
  for (const item of local) {
    const existing = byId.get(item.id);
    if (!existing || Date.parse(item.updatedAt) >= Date.parse(existing.updatedAt)) {
      byId.set(item.id, item);
    }
  }

  return [...byId.values()].sort(
    (a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt)
  );
}

export function resolveInitialInvoice(
  cloud: Invoice | null,
  cloudUpdatedAt: string | null,
  branding = recoverBrandingFromStorage()
): Invoice {
  const { invoice: local, updatedAt: localUpdatedAt } = readLocalDraft();
  const preferred = pickPreferredDraft(cloud, cloudUpdatedAt, local, localUpdatedAt);
  return preferred ? normalizeLoadedInvoice(preferred) : applyBranding(createBlankInvoice(), branding);
}

export function withTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
  return Promise.race([
    promise,
    new Promise<T>((_, reject) => {
      setTimeout(() => reject(new Error(`${label} timed out after ${ms}ms`)), ms);
    }),
  ]);
}
