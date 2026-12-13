import {
  readLocalDraft,
  readLocalInvoiceById,
  readLocalSavedList,
  pickPreferredDraft,
} from '@/lib/invoice-load';
import { HOURLY_RATE_KEY } from '@/lib/invoice-from-time';
import { loadBusinessProfile, BusinessProfile, cacheProfileLocally } from '@/lib/storage';
import { readStoredTimeEntries } from '@/lib/time-utils';
import { fetchDraft, fetchSavedList, saveInvoice, upsertDraft } from './invoices';
import { upsertTimeEntries } from './time-entries';
import { fetchProfile, upsertProfile } from './profiles';

function readLocalHourlyRate(): number | null {
  if (typeof window === 'undefined') return null;
  const raw = localStorage.getItem(HOURLY_RATE_KEY);
  const parsed = raw ? parseFloat(raw) : NaN;
  return !Number.isNaN(parsed) && parsed > 0 ? parsed : null;
}

function buildLocalProfile(): Partial<BusinessProfile> {
  const stored = loadBusinessProfile();
  const hourlyRate = readLocalHourlyRate();
  // A device with only a cached hourly rate has no authority to clear branding.
  return {
    ...(stored ?? {}),
    hourlyRate: hourlyRate ?? stored?.hourlyRate ?? undefined,
  };
}

/** Push any local-only data to Supabase for a signed-in user. */
export async function reconcileLocalDataToSupabase(userId: string): Promise<void> {
  const localEntries = readStoredTimeEntries();
  if (localEntries.length > 0) {
    await upsertTimeEntries(userId, localEntries);
  }

  const localProfile = buildLocalProfile();
  if (
    localProfile.logo ||
    localProfile.from?.trim() ||
    localProfile.hourlyRate ||
    localProfile.styleDefaults
  ) {
    await upsertProfile(userId, localProfile);
  }

  const cloudList = await fetchSavedList(userId);
  const localList = readLocalSavedList();

  for (const item of localList) {
    const localInvoice = readLocalInvoiceById(item.id);
    if (!localInvoice) continue;

    const cloudItem = cloudList.find((row) => row.id === item.id);
    const localTime = Date.parse(item.updatedAt);
    const cloudTime = cloudItem ? Date.parse(cloudItem.updatedAt) : 0;

    if (!cloudItem || localTime >= cloudTime) {
      await saveInvoice(userId, localInvoice);
    }
  }

  const { invoice: localDraft, updatedAt: localUpdatedAt } = readLocalDraft();
  const { invoice: cloudDraft, updatedAt: cloudUpdatedAt } = await fetchDraft(userId);
  const preferredDraft = pickPreferredDraft(
    cloudDraft,
    cloudUpdatedAt,
    localDraft,
    localUpdatedAt
  );
  if (preferredDraft) {
    await upsertDraft(userId, preferredDraft);
  }
}

/** Push localStorage data to Supabase after first sign-in, then cache cloud profile locally. */
export async function migrateLocalDataToSupabase(userId: string): Promise<void> {
  await reconcileLocalDataToSupabase(userId);

  const profile = await fetchProfile(userId);
  if (profile) {
    cacheProfileLocally(profile);
    if (profile.hourlyRate) {
      localStorage.setItem(HOURLY_RATE_KEY, String(profile.hourlyRate));
    }
  }
}
