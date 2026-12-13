# Invoice Generator & Time Tracker

A Next.js web app and Expo mobile companion for creating professional invoices and tracking billable hours. Features real-time calculations, custom branding, PDF export, and optional Supabase cloud sync.

## Features

- **Agency pay** — Track employee shifts and estimate Ontario weekly pay at /agency. Run `npm test` for payroll checks.

- **Invoice Generator** — WYSIWYG invoice editor with customizable templates, currencies, colors, and fonts
- **Time Tracker** — Log hours and auto-generate weekly invoices from time entries
- **PDF Export** — Download high-fidelity invoice PDFs
- **Cloud Sync** — Optional Supabase authentication and draft/invoice persistence

## Prerequisites

- Node.js 24 for the app and built-in TypeScript tests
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

Guest mode works locally. For account features see .env.example and supabase/schema.sql. Agency weeks stay in local browser storage even when signed in. A browser profile is not secure shared storage. Export before clearing site data. Each account or guest has one sheet per start date. Keep a consistent weekday. The separate Expo app in mobile has its own README and does not include Agency pay.

## Ontario weekly estimate

2026 CAD. This is a planning tool. The model assumes basic personal credits, one job, 52 identical weeks, full CPP/EI eligibility and annual contribution limits spread over 52 weeks. It does not track actual YTD limits, special TD1 elections, irregular bonus withholding or other years. Compare the result with your pay stub and use Adjust payroll deductions to replace individual weekly amounts. The Ontario health premium appears separately here, so avoid counting it again in provincial tax.

Paid time is wall-clock time less breaks. Adjust manually across daylight saving changes. Split shifts at the week boundary. Weekly overtime defaults to 1.5 after 44 paid hours. A higher shift multiplier replaces overtime where applicable. Flat premiums are added per paid hour. Enter vacation as zero if banked and enter holiday amounts manually. Copying the previous assignment excludes shifts, other pay, overrides and optional deductions.

Add any number of named deductions in dollars or percent of gross. Select the taxable-income option only for eligible amounts. The app does not determine legal authorization, calculate garnishment limits or subtract employer costs or placement fees.

### References

- [CRA T4127 formulas and 2026 tables](https://www.canada.ca/en/revenue-agency/services/forms-publications/payroll/payroll-deductions-t4127-payroll-deductions-formulas/t4127-jan-122nd-edition-effective-january-1-2026/t4127-jan-payroll-deductions-formulas-computer-programs.html)
- [Ontario overtime](https://www.ontario.ca/document/your-guide-employment-standards-act-0/overtime-pay)
- [Ontario temporary help agencies](https://www.ontario.ca/document/your-guide-employment-standards-act-0/temporary-help-agencies)
- [Ontario wage deductions](https://www.ontario.ca/document/your-guide-employment-standards-act-0/payment-wages)
