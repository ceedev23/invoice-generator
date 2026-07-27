import { Invoice } from '@/lib/types';
import { createDefaultInvoice } from '@/lib/utils';

const PROFILE_KEY = 'invoice_business_profile';

export interface BusinessProfile {
  logo: string | null;
  from: string;
}

export function loadBusinessProfile(): BusinessProfile | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(PROFILE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as BusinessProfile;
  } catch {
    return null;
  }
}

export function saveBusinessProfile(profile: BusinessProfile): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
}

const PLACEHOLDER_FROM = 'Your Company Name';

function isPlaceholderFrom(from: string): boolean {
  return !from || from.startsWith(PLACEHOLDER_FROM);
}

export function recoverBrandingFromStorage(): Partial<BusinessProfile> {
  const saved = loadBusinessProfile();
  if (saved?.logo || (saved?.from && !isPlaceholderFrom(saved.from))) {
    return saved;
  }

  const recovered: Partial<BusinessProfile> = {};
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (!key?.startsWith('invoice_full_state_')) continue;
    try {
      const invoice = JSON.parse(localStorage.getItem(key)!) as Invoice;
      if (invoice.logo && !recovered.logo) recovered.logo = invoice.logo;
      if (invoice.from && !isPlaceholderFrom(invoice.from) && !recovered.from) {
        recovered.from = invoice.from;
      }
    } catch {
      // Skip invalid entries
    }
  }

  const draftRaw = localStorage.getItem('invoice_current_draft');
  if (draftRaw) {
    try {
      const draft = JSON.parse(draftRaw) as Invoice;
      if (draft.logo && !recovered.logo) recovered.logo = draft.logo;
      if (draft.from && !isPlaceholderFrom(draft.from) && !recovered.from) {
        recovered.from = draft.from;
      }
    } catch {
      // Skip invalid draft
    }
  }

  return recovered;
}

export function applyBranding(invoice: Invoice, branding: Partial<BusinessProfile>): Invoice {
  const next = { ...invoice };
  if (branding.logo && !next.logo) next.logo = branding.logo;
  if (branding.from && isPlaceholderFrom(next.from)) next.from = branding.from;
  return next;
}

export function normalizeLoadedInvoice(raw: Partial<Invoice>): Invoice {
  const defaults = createDefaultInvoice();
  const merged: Invoice = {
    ...defaults,
    ...raw,
    labels: { ...defaults.labels, ...raw.labels },
    items: raw.items?.length ? raw.items : defaults.items,
  };
  if (isPlaceholderFrom(merged.from)) merged.from = defaults.from;
  return merged;
}
