# Invoice Generator & Time Tracker

A Next.js web app and Expo mobile companion for creating professional invoices and tracking billable hours. Features real-time calculations, custom branding, PDF export, and optional Supabase cloud sync.

## Features

- **Invoice Generator** — WYSIWYG invoice editor with customizable templates, currencies, colors, and fonts
- **Time Tracker** — Log hours and auto-generate weekly invoices from time entries
- **PDF Export** — Download high-fidelity invoice PDFs
- **Cloud Sync** — Optional Supabase authentication and draft/invoice persistence

## Prerequisites

- Node.js 18+
- npm

## Run Locally (Web)

1. Install dependencies:

   ```bash
   npm install
   ```

2. Copy environment variables:

   ```bash
   cp .env.example .env.local
   ```

3. Fill in your Supabase credentials in `.env.local` (see `.env.example` for required variables).

4. Start the development server:

   ```bash
   npm run dev
   ```

5. Open [http://localhost:3000](http://localhost:3000).

## Mobile App

See [mobile/README.md](mobile/README.md) for Expo setup instructions.

## Deploy to Vercel

1. Push your repository to GitHub.
2. Import the project in [Vercel](https://vercel.com).
3. Set the environment variables from `.env.example` in your Vercel project settings.
4. Deploy.

## Supabase Setup

In [Supabase Dashboard](https://supabase.com/dashboard) → your project → **SQL Editor**, run these in order:

1. **`supabase/schema.sql`** — creates `profiles`, `time_entries`, `invoices`, RLS policies, and table grants. **Run this first** if you see `relation "public.profiles" does not exist`.
2. **`supabase/repair-cloud-sync.sql`** — run if sign-in works but saves fail with `permission denied for table` or `hourly_rate does not exist` (adds columns + grants on an existing database).
3. **`supabase/rate-limits.sql`** — only if auth rate limiting is not set up yet (safe to re-run if unsure).
4. **`supabase/profile-preferences.sql`** — **skip** on a fresh install; only needed if you ran an older `schema.sql` before `hourly_rate` / `style_defaults` were added (use `repair-cloud-sync.sql` instead).

After running `schema.sql`, confirm in **Table Editor** that you see `profiles`, `time_entries`, and `invoices`.
