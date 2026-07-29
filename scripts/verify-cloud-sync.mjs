/**
 * Verifies signed-in cloud sync against Supabase.
 * Run: node scripts/verify-cloud-sync.mjs
 */
import fs from 'fs';
import { createClient } from '@supabase/supabase-js';

const env = Object.fromEntries(
  fs
    .readFileSync('.env.local', 'utf8')
    .split(/\r?\n/)
    .filter((line) => line && !line.startsWith('#'))
    .map((line) => {
      const i = line.indexOf('=');
      return [line.slice(0, i), line.slice(i + 1).replace(/^"|"$/g, '')];
    })
);

const supabase = createClient(
  env.NEXT_PUBLIC_SUPABASE_URL,
  env.NEXT_PUBLIC_SUPABASE_ANON_KEY
);

const testEmail = `sync.test.${Date.now()}@gmail.com`;
const testPassword = 'TestPass123!';

const results = [];

function record(name, ok, detail) {
  results.push({ name, ok, detail });
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${detail ? `: ${detail}` : ''}`);
}

const { data: signUpData, error: signUpError } = await supabase.auth.signUp({
  email: testEmail,
  password: testPassword,
});

if (signUpError || !signUpData.user) {
  record('sign up', false, signUpError?.message ?? 'no user');
  process.exit(1);
}

const userId = signUpData.user.id;
record('sign up', true, userId);

const { error: profileError } = await supabase.from('profiles').upsert({
  id: userId,
  logo: null,
  from_address: 'Sync Test Co',
  hourly_rate: 85,
  style_defaults: { primaryColor: '#3b82f6', currencyCode: 'CAD' },
  updated_at: new Date().toISOString(),
});

record('save profile', !profileError, profileError?.message);

const entryId = `te_verify_${Date.now()}`;
const { error: timeError } = await supabase.from('time_entries').insert({
  id: entryId,
  user_id: userId,
  hours: 2,
  client_name: 'Verify Client',
  description: 'Cloud sync test',
  recorded_at: new Date().toISOString(),
});

record('save time entry', !timeError, timeError?.message);

const invoiceId = `inv_verify_${Date.now()}`;
const invoiceData = {
  id: invoiceId,
  title: 'INVOICE',
  number: '26001',
  logo: null,
  from: 'Sync Test Co',
  to: 'Verify Client',
  shipTo: '',
  date: '2026-07-28',
  paymentTerms: '',
  dueDate: '2026-08-28',
  poNumber: '',
  items: [{ id: 'item-1', name: 'Test work', quantity: 2, rate: 85 }],
  notes: '',
  terms: '',
  showShipTo: false,
  showPoNumber: false,
  showDiscount: false,
  showTax: true,
  showShipping: false,
  showAmountPaid: false,
  discountType: 'percentage',
  discountValue: 0,
  taxType: 'percentage',
  taxValue: 13,
  shippingValue: 0,
  amountPaid: 0,
  currencySymbol: '$',
  currencyCode: 'CAD',
  primaryColor: '#3b82f6',
  fontFamily: 'font-inter',
  labels: {},
};

const { error: savedInvoiceError } = await supabase.from('invoices').upsert({
  id: invoiceId,
  user_id: userId,
  is_draft: false,
  data: invoiceData,
  number: invoiceData.number,
  client_name: invoiceData.to,
  invoice_date: invoiceData.date,
  total: 192.1,
  currency_symbol: '$',
  updated_at: new Date().toISOString(),
});

record('save invoice history', !savedInvoiceError, savedInvoiceError?.message);

const { error: draftError } = await supabase.from('invoices').upsert({
  id: '__draft__',
  user_id: userId,
  is_draft: true,
  data: { ...invoiceData, notes: 'draft test' },
  number: invoiceData.number,
  client_name: invoiceData.to,
  invoice_date: invoiceData.date,
  total: 192.1,
  currency_symbol: '$',
  updated_at: new Date().toISOString(),
});

record('save draft', !draftError, draftError?.message);

const { data: profileRead, error: profileReadError } = await supabase
  .from('profiles')
  .select('from_address, hourly_rate, style_defaults')
  .eq('id', userId)
  .maybeSingle();

record(
  'read profile back',
  !profileReadError && profileRead?.from_address === 'Sync Test Co',
  profileReadError?.message ?? JSON.stringify(profileRead)
);

const { data: timeRead, error: timeReadError } = await supabase
  .from('time_entries')
  .select('id')
  .eq('user_id', userId)
  .eq('id', entryId)
  .maybeSingle();

record('read time entry back', !timeReadError && !!timeRead, timeReadError?.message);

const { data: invoiceRead, error: invoiceReadError } = await supabase
  .from('invoices')
  .select('id')
  .eq('user_id', userId)
  .eq('id', invoiceId)
  .maybeSingle();

record('read invoice back', !invoiceReadError && !!invoiceRead, invoiceReadError?.message);

const { data: draftRead, error: draftReadError } = await supabase
  .from('invoices')
  .select('data')
  .eq('user_id', userId)
  .eq('is_draft', true)
  .maybeSingle();

record(
  'read draft back',
  !draftReadError && draftRead?.data?.notes === 'draft test',
  draftReadError?.message
);

// cleanup
await supabase.from('time_entries').delete().eq('user_id', userId);
await supabase.from('invoices').delete().eq('user_id', userId);
await supabase.from('profiles').delete().eq('id', userId);

const failed = results.filter((r) => !r.ok);
console.log('\n---');
console.log(failed.length === 0 ? 'All cloud sync checks passed.' : `${failed.length} check(s) failed.`);
process.exit(failed.length === 0 ? 0 : 1);
