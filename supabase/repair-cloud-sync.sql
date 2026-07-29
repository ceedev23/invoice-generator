-- Repair cloud sync for existing Supabase projects.
-- Run in Dashboard → SQL Editor if signed-in saves fail with
-- "permission denied for table ..." or "hourly_rate does not exist".
--
-- Safe to re-run (uses IF NOT EXISTS / idempotent grants).

-- 1) Profile preference columns (skip if you ran fresh schema.sql)
alter table public.profiles
  add column if not exists hourly_rate numeric(10, 2) check (hourly_rate is null or hourly_rate > 0),
  add column if not exists style_defaults jsonb;

-- 2) Table privileges — required for authenticated users and service_role
grant usage on schema public to authenticated, service_role;

grant select, insert, update, delete on table public.profiles to authenticated, service_role;
grant select, insert, update, delete on table public.time_entries to authenticated, service_role;
grant select, insert, update, delete on table public.invoices to authenticated, service_role;
grant select, insert, update, delete on table public.rate_limits to service_role;

-- 3) Ensure RLS policies exist (no-op if already created by schema.sql)
alter table public.profiles enable row level security;
alter table public.time_entries enable row level security;
alter table public.invoices enable row level security;

do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'profiles' and policyname = 'Users manage own profile'
  ) then
    create policy "Users manage own profile"
      on public.profiles for all
      using (auth.uid() = id)
      with check (auth.uid() = id);
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'time_entries' and policyname = 'Users manage own time entries'
  ) then
    create policy "Users manage own time entries"
      on public.time_entries for all
      using (auth.uid() = user_id)
      with check (auth.uid() = user_id);
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'invoices' and policyname = 'Users manage own invoices'
  ) then
    create policy "Users manage own invoices"
      on public.invoices for all
      using (auth.uid() = user_id)
      with check (auth.uid() = user_id);
  end if;
end $$;
