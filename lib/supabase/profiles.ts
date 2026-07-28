import { BusinessProfile, StyleDefaults } from '@/lib/storage';
import { getSupabase } from './client';

type ProfileRow = {
  logo: string | null;
  from_address: string;
  hourly_rate: number | null;
  style_defaults: StyleDefaults | null;
};

function rowToProfile(row: ProfileRow): BusinessProfile {
  return {
    logo: row.logo,
    from: row.from_address ?? '',
    hourlyRate: row.hourly_rate != null ? Number(row.hourly_rate) : null,
    styleDefaults: row.style_defaults ?? undefined,
  };
}

function profileToRow(userId: string, profile: BusinessProfile) {
  return {
    id: userId,
    logo: profile.logo,
    from_address: profile.from,
    hourly_rate: profile.hourlyRate ?? null,
    style_defaults: profile.styleDefaults ?? null,
    updated_at: new Date().toISOString(),
  };
}

export async function fetchProfile(userId: string): Promise<BusinessProfile | null> {
  const supabase = getSupabase();
  const { data, error } = await supabase
    .from('profiles')
    .select('logo, from_address, hourly_rate, style_defaults')
    .eq('id', userId)
    .maybeSingle();

  if (error) throw error;
  if (!data) return null;
  return rowToProfile(data as ProfileRow);
}

export async function upsertProfile(
  userId: string,
  patch: Partial<BusinessProfile>
): Promise<void> {
  const existing = await fetchProfile(userId);
  const merged: BusinessProfile = {
    logo: patch.logo !== undefined ? patch.logo : (existing?.logo ?? null),
    from: patch.from !== undefined ? patch.from : (existing?.from ?? ''),
    hourlyRate:
      patch.hourlyRate !== undefined ? patch.hourlyRate : (existing?.hourlyRate ?? null),
    styleDefaults: patch.styleDefaults ?? existing?.styleDefaults,
  };

  const supabase = getSupabase();
  const { error } = await supabase.from('profiles').upsert(profileToRow(userId, merged));
  if (error) throw error;
}
