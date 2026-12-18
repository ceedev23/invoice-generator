# Project goal
Support invoicing and separate agency employee timesheets with weekly take-home estimates.

## What is completed
Integrated develop through ff136d3 on feature/agency-timesheets. Added /agency, navigation, weekly local storage, printable statements, payroll estimates, optional deductions and seven payroll tests.

## What is in progress
Web build, seven payroll tests and guest browser checks at 375 and 1280 px passed. No deployment in progress.

## What is next
Compare against agency pay stubs before relying on estimates. Verify signed-in sync separately with a configured test backend.

## Constraints and limits
Never work, commit or push to main without explicit user approval. Agency sheets are browser-only, one assignment per week start. Web only. Ontario 2026 annual averages, basic credits, no actual YTD.

## Decisions made and why
Use Ontario based on user location. Separate employee wages from billable hours to prevent duplicate invoices. Use configurable deductions because benefits and withholding vary.

## Open questions
Unknown agency rules for premiums, vacation and deductions. Unknown need for native Expo support and cloud storage of employee records.

## Files changed in the last chunk
PROJECT_STATE.md, README.md, package.json, components/AppSwitcher.tsx, components/landing-page.tsx, app/agency/page.tsx, app/agency/style.css, lib/agency.ts, tests/agency.test.mjs.

## Current chunk and total chunks
3 of 3 for web implementation.

## Interface redesign follow-up
- Goal and progress — Web UI refresh, chunk 1 of 1. Shared navigation, home calculator, responsive layouts, weekday shortcut and mobile take-home link implemented.
- Decisions — Keep calculator scenarios separate from stored shifts. Reuse the Ontario payroll model. Keep existing invoice templates and account flows.
- Checks — Seven payroll tests passed. Browser checks covered 320, 375, 768 and 1280 px, including schedule creation and adjusting vacation pay.
- Next — Verify the feature preview. Signed-in cloud sync and native Expo screens remain outside this UI change. Production and main remain untouched.
- Changed files — PROJECT_STATE.md, app/agency/page.tsx, app/agency/style.css, app/globals.css, app/layout.tsx, components/AppSwitcher.tsx, components/invoice-app.tsx, components/landing-page.tsx, components/time-tracker-app.tsx, package.json and package-lock.json.

## Functional review follow-up
- Project goal — Protect invoice accuracy, preserve drafts and verify the app across web and Expo.
- Completed — Fixed duration parsing, invoice grouping and rounding, draft restoration, rate handling, exports, sign-in UI, profile patching and mobile build dependencies. See QA.md.
- In progress — No active code changes pending. Live cloud and physical device verification remain open.
- Next — Validate two-user sync on isolated Supabase and device sharing. Compare agency estimates to real pay stubs.
- Constraints — Feature branch only. No changes to main or production. No live test credentials supplied.
- Decisions — Preserve custom numbers, separate different clients, prompt before fallback rates, keep time entries at two decimal hours to match storage.
- Open questions — Unknown whether any historical logs need manual corrections.
- Files changed — QA.md, PROJECT_STATE.md, package manifests and lockfiles, tests/billing.test.mjs, agency page, invoice, tracker and auth components, time and billing helpers, PDF modules, profile reconciliation, Expo invoice context and templates, Supabase check scripts.
- Current chunk and total chunks — 1 of 1 for this review.

## Small-business invoicing — chunk 1 of 4 in progress
- Goal: Launch a phone-friendly invoice workflow for small businesses.
- Completed: Editor balance status logic. Eight isolated Node checks passed.
- In progress: Receivables dashboard and core invoicing.
- Next: Verify editor build and UI, then customers, services, estimates, duplicates and deposit history. Later approvals, reminders, receipts, recurrence, QA and beta.
- Constraints: Feature branch only, no bank connections. Agency tools remain separate.
- Decision: Reuse the existing balance so payments are deducted once.
- Open questions: Which deployment and test backend should be used? Live cloud and phone checks pending.
- Files changed: components/invoice-app.tsx, lib/payment-status.ts, tests/payment-status.test.mjs, PROJECT_STATE.md.

## Small-business invoicing — chunk 1 of 4, updated
- Goal: Web invoicing and payment tracking for small businesses.
- Completed: Issued-only dashboard by currency, filters, customer and service reuse, invoice copies, quote conversion, dated deposits and partial payments. Production build passed. Local /invoice returned HTTP 200. All 37 Node tests passed.
- In progress: Browser, physical phone and two-account Supabase verification. Local Chromium launcher lacks its executable.
- Next: Verify interactions and sync, then customer approvals, recurring invoices, reminders and receipts.
- Constraints: No bank links, main changes or production release. Older local records require resaving for service reuse and confirmation for issued status.
- Decisions: Separate different rates within one currency. Exclude other currencies, drafts and quotes from relevant totals.
- Open questions: Which test backend and preview deployment should be used?
- Files changed: components/InvoiceHistory.tsx, components/invoice-app.tsx, lib/types.ts, lib/receivables.ts, lib/copy-document.ts, lib/payments.ts, lib/supabase/invoices.ts, tests/receivables.test.mjs, PROJECT_STATE.md.
