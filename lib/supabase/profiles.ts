import { BusinessProfile } from '@/lib/storage';
import { getSupabase } from './client';

export async function fetchProfile(userId: string): Promise<BusinessProfile | null> {
  const supabase = getSupabase();
  const { data, error } = await supabase
    .from('profiles')
    .select('logo, from_address')
    .eq('id', userId)
    .maybeSingle();

  if (error) throw error;
  if (!data) return null;
  return { logo: data.logo, from: data.from_address ?? '' };
}

export async function upsertProfile(userId: string, profile: BusinessProfile): Promise<void> {
  const supabase = getSupabase();
  const { error } = await supabase.from('profiles').upsert({
    id: userId,
    logo: profile.logo,
    from_address: profile.from,
    updated_at: new Date().toISOString(),
  });
  if (error) throw error;
}
