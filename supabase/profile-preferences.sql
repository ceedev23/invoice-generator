-- Extend profiles with hourly rate and reusable invoice style defaults.
--
-- ONLY run this if you already created the database from an OLD schema.sql
-- that did NOT include hourly_rate / style_defaults.
--
-- If profiles does not exist yet, run supabase/schema.sql first instead.
-- Fresh installs: schema.sql already includes these columns — skip this file.

alter table public.profiles
  add column if not exists hourly_rate numeric(10, 2) check (hourly_rate is null or hourly_rate > 0),
  add column if not exists style_defaults jsonb;
