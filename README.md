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

Run the SQL migrations in the `supabase/` folder against your Supabase project to create the required tables and rate-limit functions.
