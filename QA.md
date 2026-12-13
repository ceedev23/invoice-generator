# Invoice and time tracker review

The checks below cover the feature branch. Passing a build confirms that a bundle can be produced. It does not exercise every device feature or every path in the source.

| Area | Checked | Coverage limit |
| --- | --- | --- |
| Time logging | Decimal, minutes, combined and clock input, local dates, period totals, grouping, duplicate merges and client grouping | Existing entries with incorrect hours cannot be reconstructed from the saved number |
| Billing | Line rounding, flat charges, discounts, tax, shipping, payments, rates, invoice selections, weekly invoice deletion and preserving a separate manual draft | Review old documents before reissuing. Sub-cent amounts may now round differently. Document numbers are editable and still default to a date-based value. |
| Agency | Week switching, copy, delete, regular and overnight shifts, breaks, premiums, overlapping shifts, vacation, deductions, manual overrides, caps and PDF printing | Ontario 2026 estimates. One employer and 52 equal weeks. Compare with real pay stubs. Same-week edits in concurrent tabs can still conflict. |
| Browser | Chromium at 320, 375, 768 and 1280 pixels for navigation, calculator and weekday entry. Desktop and phone widths for log-to-invoice, saving, reloading and exporting. | Print and Web Share used browser mocks to inspect the outgoing contents. No file was sent externally. |
| APIs | Health endpoint, invalid sign-in and registration input, missing configuration, mobile dialog, password confirmation | No live account registration, Supabase data writes, RLS or two-device sync tests |
| Expo | Type checking and Android, iOS and web exports. Invoice math tests use native and web modules. | No physical-device check of logo permissions, offline recovery, printing or sharing. The Expo app is an invoice companion. |

## Repeatable checks

Use Node 24. From the root run `npm ci`, `npm test`, then `npm run build`. The tests also ran in America/Toronto, UTC and Pacific/Auckland. In mobile run `npm ci`, `npx tsc --noEmit` and `npx expo export --platform all`.

## Backend checks

Use an isolated test project. The schema check needs NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY on the server. Run `node scripts/check-supabase-schema.mjs`. This verifies table access only.

The optional `node scripts/verify-cloud-sync.mjs` uses NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY, SYNC_TEST_EMAIL and SYNC_TEST_PASSWORD. It creates a disposable account and expects an immediate test session. It checks sample rows and attempts cleanup. The Auth account remains. Keep credentials outside version control. Test cross-account separation and sign-out in independent browsers before relying on sync.
