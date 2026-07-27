import { TimeEntry } from '@/lib/time-types';
import { getSupabase } from './client';

export async function fetchTimeEntries(userId: string): Promise<TimeEntry[]> {
  const supabase = getSupabase();
  const { data, error } = await supabase
    .from('time_entries')
    .select('id, hours, client_name, description, recorded_at')
    .eq('user_id', userId)
    .order('recorded_at', { ascending: false });

  if (error) throw error;

  return (data ?? []).map((row) => ({
    id: row.id,
    hours: Number(row.hours),
    clientName: row.client_name ?? '',
    description: row.description,
    recordedAt: row.recorded_at,
  }));
}

export async function insertTimeEntry(userId: string, entry: TimeEntry): Promise<void> {
  const supabase = getSupabase();
  const { error } = await supabase.from('time_entries').insert({
    id: entry.id,
    user_id: userId,
    hours: entry.hours,
    client_name: entry.clientName,
    description: entry.description,
    recorded_at: entry.recordedAt,
  });
  if (error) throw error;
}

export async function deleteTimeEntry(userId: string, id: string): Promise<void> {
  const supabase = getSupabase();
  const { error } = await supabase
    .from('time_entries')
    .delete()
    .eq('user_id', userId)
    .eq('id', id);
  if (error) throw error;
}

export async function upsertTimeEntries(userId: string, entries: TimeEntry[]): Promise<void> {
  if (entries.length === 0) return;
  const supabase = getSupabase();
  const rows = entries.map((entry) => ({
    id: entry.id,
    user_id: userId,
    hours: entry.hours,
    client_name: entry.clientName,
    description: entry.description,
    recorded_at: entry.recordedAt,
  }));
  const { error } = await supabase.from('time_entries').upsert(rows, { onConflict: 'user_id,id' });
  if (error) throw error;
}
