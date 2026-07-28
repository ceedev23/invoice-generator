import { STORAGE_KEY } from '@/lib/time-utils';
import { HOURLY_RATE_KEY } from '@/lib/invoice-from-time';
import { DRAFT_KEY, DRAFT_UPDATED_AT_KEY, SAVED_LIST_KEY } from '@/lib/invoice-load';

const PROFILE_KEY = 'invoice_business_profile';

export const AUTH_SIGNED_OUT_EVENT = 'auth:signed-out';

/** Remove all invoice, time-tracker, and profile data from localStorage. */
export function clearLocalUserData(): void {
  if (typeof window === 'undefined') return;

  localStorage.removeItem(STORAGE_KEY);
  localStorage.removeItem(HOURLY_RATE_KEY);
  localStorage.removeItem(DRAFT_KEY);
  localStorage.removeItem(DRAFT_UPDATED_AT_KEY);
  localStorage.removeItem(SAVED_LIST_KEY);
  localStorage.removeItem(PROFILE_KEY);

  const keysToRemove: string[] = [];
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (key?.startsWith('invoice_full_state_')) keysToRemove.push(key);
  }
  for (const key of keysToRemove) {
    localStorage.removeItem(key);
  }
}

export function notifySignedOut(): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new Event(AUTH_SIGNED_OUT_EVENT));
}

/** Clear persisted data and tell open app views to reset in-memory state. */
export function handleAuthSignedOut(): void {
  clearLocalUserData();
  notifySignedOut();
}
