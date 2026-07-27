import { Invoice, SavedInvoiceListItem } from '@/lib/types';
import { TimeEntry } from '@/lib/time-types';
import { readStoredTimeEntries } from '@/lib/time-utils';
import { saveInvoice, upsertDraft } from './invoices';
import { upsertTimeEntries } from './time-entries';
import { upsertProfile } from './profiles';
import { loadBusinessProfile } from '@/lib/storage';

function readLocalTimeEntries(): TimeEntry[] {
  return readStoredTimeEntries();
}

function readLocalSavedList(): SavedInvoiceListItem[] {
  try {
    const raw = localStorage.getItem('invoice_saved_list');
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function readLocalInvoice(id: string): Invoice | null {
  try {
    const raw = localStorage.getItem(`invoice_full_state_${id}`);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function readLocalDraft(): Invoice | null {
  try {
    const raw = localStorage.getItem('invoice_current_draft');
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

/** Push localStorage data to Supabase after first sign-in. */
export async function migrateLocalDataToSupabase(userId: string): Promise<void> {
  const timeEntries = readLocalTimeEntries();
  if (timeEntries.length > 0) {
    await upsertTimeEntries(userId, timeEntries);
  }

  const profile = loadBusinessProfile();
  if (profile?.logo || profile?.from) {
    await upsertProfile(userId, profile);
  }

  const draft = readLocalDraft();
  if (draft) {
    await upsertDraft(userId, draft);
  }

  const savedList = readLocalSavedList();
  for (const item of savedList) {
    const invoice = readLocalInvoice(item.id);
    if (invoice) {
      await saveInvoice(userId, invoice);
    }
  }
}
