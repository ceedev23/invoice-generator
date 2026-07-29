-- Fresh Supabase schema for Invoice Generator + Time Tracker
-- Run once in Dashboard → SQL Editor → New query → Run

-- ---------------------------------------------------------------------------
-- Profiles (business branding: logo + from address)
-- ---------------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  logo text,
  from_address text not null default '',
  hourly_rate numeric(10, 2) check (hourly_rate is null or hourly_rate > 0),
  style_defaults jsonb,
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Time entries (logged work hours)
-- ---------------------------------------------------------------------------
create table public.time_entries (
  id text not null,
  user_id uuid not null references auth.users (id) on delete cascade,
  hours numeric(5, 2) not null check (hours > 0 and hours <= 24),
  client_name text not null default '',
  description text not null default '',
  recorded_at timestamptz not null default now(),
  primary key (user_id, id)
);

create index time_entries_user_recorded_idx
  on public.time_entries (user_id, recorded_at desc);

-- ---------------------------------------------------------------------------
-- Invoices (drafts + saved invoices; full document in data jsonb)
-- Draft row uses id = '__draft__' (one per user via partial unique index)
-- ---------------------------------------------------------------------------
create table public.invoices (
  id text not null,
  user_id uuid not null references auth.users (id) on delete cascade,
  is_draft boolean not null default false,
  data jsonb not null,
  number text,
  client_name text,
  invoice_date text,
  total numeric(12, 2) not null default 0,
  currency_symbol text not null default '$',
  updated_at timestamptz not null default now(),
  primary key (user_id, id)
);

create index invoices_user_updated_idx
  on public.invoices (user_id, updated_at desc);

create unique index invoices_one_draft_per_user
  on public.invoices (user_id)
  where is_draft = true;

-- ---------------------------------------------------------------------------
-- Rate limits (server-side durable limiting across serverless instances)
-- Written only via SECURITY DEFINER RPC + service_role. No client access.
-- ---------------------------------------------------------------------------
create table public.rate_limits (
  key text primary key,
  count integer not null default 0 check (count >= 0),
  reset_at timestamptz not null,
  updated_at timestamptz not null default now()
);

create index rate_limits_reset_at_idx on public.rate_limits (reset_at);

alter table public.rate_limits enable row level security;
-- Intentionally no policies: only service_role (bypasses RLS) can read/write rows.

create or replace function public.check_rate_limit(
  p_key text,
  p_limit integer,
  p_window_seconds integer
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_now timestamptz := now();
  v_count integer;
  v_reset timestamptz;
  v_window interval;
begin
  if p_key is null or length(trim(p_key)) = 0 then
    raise exception 'rate limit key required';
  end if;
  if p_limit is null or p_limit < 1 then
    raise exception 'rate limit must be >= 1';
  end if;
  if p_window_seconds is null or p_window_seconds < 1 then
    raise exception 'window seconds must be >= 1';
  end if;

  v_window := make_interval(secs => p_window_seconds);

  select count, reset_at
    into v_count, v_reset
  from public.rate_limits
  where key = p_key
  for update;

  if not found or v_reset <= v_now then
    insert into public.rate_limits as rl (key, count, reset_at, updated_at)
    values (p_key, 1, v_now + v_window, v_now)
    on conflict (key) do update
      set count = 1,
          reset_at = excluded.reset_at,
          updated_at = excluded.updated_at
    returning rl.count, rl.reset_at into v_count, v_reset;

    return jsonb_build_object(
      'success', true,
      'limit', p_limit,
      'remaining', greatest(p_limit - v_count, 0),
      'reset', (extract(epoch from v_reset) * 1000)::bigint
    );
  end if;

  if v_count >= p_limit then
    return jsonb_build_object(
      'success', false,
      'limit', p_limit,
      'remaining', 0,
      'reset', (extract(epoch from v_reset) * 1000)::bigint
    );
  end if;

  update public.rate_limits
     set count = count + 1,
         updated_at = v_now
   where key = p_key
   returning count, reset_at into v_count, v_reset;

  return jsonb_build_object(
    'success', true,
    'limit', p_limit,
    'remaining', greatest(p_limit - v_count, 0),
    'reset', (extract(epoch from v_reset) * 1000)::bigint
  );
end;
$$;

revoke all on function public.check_rate_limit(text, integer, integer) from public;
grant execute on function public.check_rate_limit(text, integer, integer) to service_role;

-- Row Level Security
-- Isolates every user's invoices/time entries — required for multi-tenant scale.
-- ---------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.time_entries enable row level security;
alter table public.invoices enable row level security;

create policy "Users manage own profile"
  on public.profiles
  for all
  using (auth.uid() = id)
  with check (auth.uid() = id);

create policy "Users manage own time entries"
  on public.time_entries
  for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users manage own invoices"
  on public.invoices
  for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Privileges — signed-in users use the "authenticated" role via JWT
-- ---------------------------------------------------------------------------
grant usage on schema public to authenticated, service_role;

grant select, insert, update, delete on table public.profiles to authenticated, service_role;
grant select, insert, update, delete on table public.time_entries to authenticated, service_role;
grant select, insert, update, delete on table public.invoices to authenticated, service_role;
grant select, insert, update, delete on table public.rate_limits to service_role;
