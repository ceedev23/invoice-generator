import { DiscountType, Invoice, TaxType } from '@/lib/types';
import { createBlankInvoice } from '@/lib/utils';

export const PROFILE_KEY = 'invoice_business_profile';

export interface StyleDefaults {
  title?: string;
  currencySymbol?: string;
  currencyCode?: string;
  primaryColor?: string;
  fontFamily?: string;
  showShipTo?: boolean;
  showPoNumber?: boolean;
  showDiscount?: boolean;
  showTax?: boolean;
  showShipping?: boolean;
  showAmountPaid?: boolean;
  discountType?: DiscountType;
  taxType?: TaxType;
  taxValue?: number;
}

export interface BusinessProfile {
  logo: string | null;
  from: string;
  hourlyRate?: number | null;
  styleDefaults?: StyleDefaults;
}

export function extractStyleDefaults(invoice: Invoice): StyleDefaults {
  return {
    title: invoice.title,
    currencySymbol: invoice.currencySymbol,
    currencyCode: invoice.currencyCode,
    primaryColor: invoice.primaryColor,
    fontFamily: invoice.fontFamily,
    showShipTo: invoice.showShipTo,
    showPoNumber: invoice.showPoNumber,
    showDiscount: invoice.showDiscount,
    showTax: invoice.showTax,
    showShipping: invoice.showShipping,
    showAmountPaid: invoice.showAmountPaid,
    discountType: invoice.discountType,
    taxType: invoice.taxType,
    taxValue: invoice.taxValue,
  };
}

export function applyStyleDefaults(invoice: Invoice, defaults?: StyleDefaults): Invoice {
  if (!defaults) return invoice;

  const next = { ...invoice };
  if (defaults.title !== undefined) next.title = defaults.title;
  if (defaults.currencySymbol !== undefined) next.currencySymbol = defaults.currencySymbol;
  if (defaults.currencyCode !== undefined) next.currencyCode = defaults.currencyCode;
  if (defaults.primaryColor !== undefined) next.primaryColor = defaults.primaryColor;
  if (defaults.fontFamily !== undefined) next.fontFamily = defaults.fontFamily;
  if (defaults.showShipTo !== undefined) next.showShipTo = defaults.showShipTo;
  if (defaults.showPoNumber !== undefined) next.showPoNumber = defaults.showPoNumber;
  if (defaults.showDiscount !== undefined) next.showDiscount = defaults.showDiscount;
  if (defaults.showTax !== undefined) next.showTax = defaults.showTax;
  if (defaults.showShipping !== undefined) next.showShipping = defaults.showShipping;
  if (defaults.showAmountPaid !== undefined) next.showAmountPaid = defaults.showAmountPaid;
  if (defaults.discountType !== undefined) next.discountType = defaults.discountType;
  if (defaults.taxType !== undefined) next.taxType = defaults.taxType;
  if (defaults.taxValue !== undefined) next.taxValue = defaults.taxValue;
  return next;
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

function isEmptyFrom(from: string): boolean {
  return !from.trim();
}

function mergeStyleDefaults(
  primary?: StyleDefaults,
  fallback?: StyleDefaults
): StyleDefaults | undefined {
  if (!primary && !fallback) return undefined;
  return { ...fallback, ...primary };
}

export function recoverBrandingFromStorage(): Partial<BusinessProfile> {
  const saved = loadBusinessProfile();
  if (
    saved?.logo ||
    (saved?.from && !isEmptyFrom(saved.from)) ||
    saved?.styleDefaults ||
    saved?.hourlyRate
  ) {
    return saved;
  }

  const recovered: Partial<BusinessProfile> = {};
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (!key?.startsWith('invoice_full_state_')) continue;
    try {
      const invoice = JSON.parse(localStorage.getItem(key)!) as Invoice;
      if (invoice.logo && !recovered.logo) recovered.logo = invoice.logo;
      if (invoice.from && !isEmptyFrom(invoice.from) && !recovered.from) {
        recovered.from = invoice.from;
      }
      if (!recovered.styleDefaults) {
        recovered.styleDefaults = extractStyleDefaults(invoice);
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
      if (draft.from && !isEmptyFrom(draft.from) && !recovered.from) {
        recovered.from = draft.from;
      }
      recovered.styleDefaults = mergeStyleDefaults(
        extractStyleDefaults(draft),
        recovered.styleDefaults
      );
    } catch {
      // Skip invalid draft
    }
  }

  return recovered;
}

export function applyBranding(invoice: Invoice, branding: Partial<BusinessProfile>): Invoice {
  let next = { ...invoice };
  if (branding.logo && !next.logo) next.logo = branding.logo;
  if (branding.from && isEmptyFrom(next.from)) next.from = branding.from;
  next = applyStyleDefaults(next, branding.styleDefaults);
  return next;
}

export function normalizeLoadedInvoice(raw: Partial<Invoice>): Invoice {
  const defaults = createBlankInvoice();
  return {
    ...defaults,
    ...raw,
    labels: { ...defaults.labels, ...raw.labels },
    items: raw.items?.length ? raw.items : defaults.items,
  };
}

export function buildProfileFromInvoice(invoice: Invoice, hourlyRate?: number | null): BusinessProfile {
  const existing = loadBusinessProfile();
  return {
    logo: invoice.logo,
    from: invoice.from,
    hourlyRate: hourlyRate !== undefined ? hourlyRate : (existing?.hourlyRate ?? null),
    styleDefaults: extractStyleDefaults(invoice),
  };
}

export function cacheProfileLocally(profile: BusinessProfile): void {
  saveBusinessProfile(profile);
}
