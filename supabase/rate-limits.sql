-- Optional migration if you already ran an older schema.sql
-- Run in Supabase SQL Editor once.

create table if not exists public.rate_limits (
  key text primary key,
  count integer not null default 0 check (count >= 0),
  reset_at timestamptz not null,
  updated_at timestamptz not null default now()
);

create index if not exists rate_limits_reset_at_idx on public.rate_limits (reset_at);

alter table public.rate_limits enable row level security;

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
