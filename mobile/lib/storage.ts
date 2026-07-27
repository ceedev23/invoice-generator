import AsyncStorage from '@react-native-async-storage/async-storage';
import { Invoice, SavedInvoiceListItem } from './types';
import { createDefaultInvoice } from './utils';

const DRAFT_KEY = 'invoice_current_draft';
const LIST_KEY = 'invoice_saved_list';
const PROFILE_KEY = 'invoice_business_profile';

export interface BusinessProfile {
  logo: string | null;
  from: string;
}

const PLACEHOLDER_FROM = 'Your Company Name';

function isPlaceholderFrom(from: string): boolean {
  return !from || from.startsWith(PLACEHOLDER_FROM);
}

export async function loadBusinessProfile(): Promise<BusinessProfile | null> {
  const raw = await AsyncStorage.getItem(PROFILE_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as BusinessProfile;
  } catch {
    return null;
  }
}

export async function saveBusinessProfile(profile: BusinessProfile): Promise<void> {
  await AsyncStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
}

export async function recoverBrandingFromStorage(): Promise<Partial<BusinessProfile>> {
  const saved = await loadBusinessProfile();
  if (saved?.logo || (saved?.from && !isPlaceholderFrom(saved.from))) {
    return saved;
  }

  const recovered: Partial<BusinessProfile> = {};
  const keys = await AsyncStorage.getAllKeys();
  for (const key of keys) {
    if (!key.startsWith('invoice_full_state_')) continue;
    try {
      const raw = await AsyncStorage.getItem(key);
      if (!raw) continue;
      const invoice = JSON.parse(raw) as Invoice;
      if (invoice.logo && !recovered.logo) recovered.logo = invoice.logo;
      if (invoice.from && !isPlaceholderFrom(invoice.from) && !recovered.from) {
        recovered.from = invoice.from;
      }
    } catch {
      // Skip invalid entries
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

export async function loadDraft(): Promise<Invoice | null> {
  const raw = await AsyncStorage.getItem(DRAFT_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as Invoice;
  } catch {
    return null;
  }
}

export async function saveDraft(invoice: Invoice): Promise<void> {
  await AsyncStorage.setItem(DRAFT_KEY, JSON.stringify(invoice));
}

export async function loadSavedList(): Promise<SavedInvoiceListItem[]> {
  const raw = await AsyncStorage.getItem(LIST_KEY);
  if (!raw) return [];
  try {
    return JSON.parse(raw) as SavedInvoiceListItem[];
  } catch {
    return [];
  }
}

export async function saveSavedList(list: SavedInvoiceListItem[]): Promise<void> {
  await AsyncStorage.setItem(LIST_KEY, JSON.stringify(list));
}

export async function loadFullInvoice(id: string): Promise<Invoice | null> {
  const raw = await AsyncStorage.getItem(`invoice_full_state_${id}`);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as Invoice;
  } catch {
    return null;
  }
}

export async function saveFullInvoice(invoice: Invoice): Promise<void> {
  await AsyncStorage.setItem(`invoice_full_state_${invoice.id}`, JSON.stringify(invoice));
}

export async function deleteFullInvoice(id: string): Promise<void> {
  await AsyncStorage.removeItem(`invoice_full_state_${id}`);
}
