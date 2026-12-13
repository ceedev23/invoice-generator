import test from 'node:test';
import assert from 'node:assert/strict';
import * as time from '../lib/time-utils.ts';
import * as web from '../lib/utils.ts';
import * as mobile from '../mobile/lib/utils.ts';
import * as billing from '../lib/invoice-from-time.ts';
import * as store from '../lib/invoice-load.ts';
import { buildInvoiceHtml } from '../lib/pdf.ts';
import { normalizeLoadedInvoice, applyBranding } from '../lib/storage.ts';

const memory = new Map();
globalThis.window = {};
globalThis.localStorage = {
  getItem: (k) => memory.get(k) ?? null,
  setItem: (k, v) => memory.set(k, v),
  removeItem: (k) => memory.delete(k),
  get length() {
    return memory.size;
  },
  key: (i) => [...memory.keys()][i],
};
const entry = (id = 'a', name = 'Acme') => ({
  ...time.createTimeEntry(1.5, name, 'Project', new Date(2026, 11, 13, 22)),
  id,
});
test('hours parse completely before billing', () => {
  for (const [input, want] of [
    ['8h 30m', 8.5],
    ['30m', 0.5],
    ['1:15', 1.25],
    ['7,5', 7.5],
    ['.5', 0.5],
    ['3H', 3],
    ['8h 60m', null],
    ['8:99', null],
    ['1foo', null],
    ['Infinity', null],
    ['0', null],
  ])
    assert.equal(time.parseHoursInput(input), want, input);
  assert.equal(time.formatHours(1.999), '2h');
  assert.equal(time.parseHourlyRateInput('$21.25'), 21.25);
  assert.equal(time.parseHourlyRateInput('30m'), null);
});
test('local week, date validation and reporting period boundaries', () => {
  assert.equal(time.parseDateInput('2026-02-29'), null);
  assert.equal(time.getWeekStartISO('2026-12-07'), '2026-12-07');
  assert.equal(time.getWeekStartISO(entry().recordedAt), '2026-12-07');
  assert.deepEqual(
    time.calculateSummary(
      [entry(), { ...entry('b'), recordedAt: '2027-01-15T12:00:00Z' }],
      new Date(2026, 11, 13),
    ),
    { today: 1.5, thisWeek: 1.5, thisMonth: 1.5, allTime: 3 },
  );
});
test('time history merges and round trips', () => {
  const all = time.mergeTimeEntries([entry(), entry('b')], [entry()]);
  time.writeStoredTimeEntries(all);
  assert.deepEqual(time.readStoredTimeEntries(), all);
  assert.equal(time.groupEntriesByDate(all).size, 1);
  assert.equal(time.sumHours(all), 3);
});
for (const [name, api] of [
  ['web', web],
  ['native', mobile],
]) {
  test(name + ' displayed rows reconcile with money totals', () => {
    const inv = api.createBlankInvoice();
    inv.items = [
      { quantity: 3, rate: 0.335 },
      { quantity: 99, rate: 1.005, amountOnly: true },
    ];
    inv.showTax = false;
    assert.equal(api.calculateInvoice(inv).total, 2.02);
    Object.assign(inv, {
      items: [{ quantity: 2, rate: 50 }],
      showDiscount: true,
      discountValue: 10,
      showTax: true,
      taxValue: 13,
      showShipping: true,
      shippingValue: 4,
      showAmountPaid: true,
      amountPaid: 25,
    });
    assert.deepEqual(api.calculateInvoice(inv), {
      subtotal: 100,
      discountAmount: 10,
      taxAmount: 11.7,
      total: 105.7,
      balanceDue: 80.7,
    });
    Object.assign(inv, {
      discountType: 'flat',
      discountValue: 200,
      showTax: false,
      showShipping: false,
      showAmountPaid: false,
    });
    assert.equal(api.calculateInvoice(inv).discountAmount, 100);
    assert.equal(api.calculateInvoice(inv).total, 0);
  });
  test(name + ' document dates and formatting', () => {
    assert.equal(api.generateInvoiceNumber('2024-12-31'), '24366');
    assert.equal(api.formatCurrency(10, '$', 'CAD'), 'CA$10.00');
    const inv = api.createBlankInvoice();
    assert.equal(Date.parse(inv.dueDate) - Date.parse(inv.date), 30 * 86400000);
  });
}
test('weekly ids distinguish punctuation, Unicode and unassigned clients', () => {
  const id = (n) => billing.getWeeklyInvoiceId(n, entry().recordedAt);
  assert.equal(id(' Acme '), id('acme'));
  assert.equal(
    new Set(
      [
        'A&B',
        'A B',
        'A-B',
        '李',
        '王',
        '',
        'unassigned',
        'a'.repeat(43),
        'a'.repeat(44),
      ].map(id),
    ).size,
    9,
  );
});
test('weekly invoices preserve edits and avoid duplicate lines', () => {
  const first = billing.buildInvoiceFromTimeEntry(entry(), 21, {});
  first.taxValue = 7;
  const second = billing.buildOrUpdateWeeklyInvoice(entry('b'), 30, first, {
    styleDefaults: { taxValue: 13 },
  }).invoice;
  assert.equal(second.taxValue, 7);
  assert.deepEqual(
    second.items.map((i) => i.rate),
    [21, 30],
  );
  assert.equal(
    billing.buildOrUpdateWeeklyInvoice(entry('b'), 30, second, {}).invoice.items
      .length,
    2,
  );
});
test('selection uses local date and unique document IDs', () => {
  const select = (id) =>
    billing.buildInvoiceFromSelectedEntries(
      [entry('a'.repeat(65)), entry(id)],
      21,
      {},
    ).invoice;
  assert.equal(select('b').date, '2026-12-13');
  assert.notEqual(select('b').id, select('c').id);
});
test('manual draft retained and last time entry removed from active draft', async () => {
  memory.clear();
  const manual = {
    ...web.createBlankInvoice(),
    to: 'Private client',
    taxValue: 5,
  };
  store.writeLocalDraft(manual);
  assert.equal(
    store.resolveInitialInvoice(null, null, { styleDefaults: { taxValue: 13 } })
      .taxValue,
    5,
  );
  const inv = billing.buildInvoiceFromTimeEntry(entry(), 21, {});
  await billing.persistAutoGeneratedInvoice(inv, null);
  assert.equal(store.readLocalInvoiceById(manual.id).to, 'Private client');
  assert.equal(store.readLocalSavedList().length, 2);
  await billing.removeTimeEntryFromWeeklyInvoice(entry(), null);
  assert.equal(store.readLocalInvoiceById(inv.id), null);
  assert.notEqual(store.readLocalDraft().invoice.id, inv.id);
  assert.equal(store.readLocalSavedList().length, 1);
});
test('restore newer document and normalize older invoice labels', () => {
  const a = web.createBlankInvoice(),
    b = web.createBlankInvoice();
  assert.equal(store.pickPreferredDraft(a, '2026-01-02', b, '2026-01-01'), a);
  assert.equal(
    store.mergeSavedLists(
      [{ id: '1', updatedAt: '2026-01-01' }],
      [{ id: '1', updatedAt: '2026-01-03' }],
    )[0].updatedAt,
    '2026-01-03',
  );
  assert.equal(
    applyBranding(normalizeLoadedInvoice({ labels: { to: 'Buyer' } }), {
      from: 'Office',
    }).labels.total,
    'Total',
  );
});
test('print template includes invoice fields, custom labels and escaped text', () => {
  const invoice = web.createBlankInvoice();
  Object.assign(invoice, {
    to: 'A & B',
    notes: 'First\nSecond',
    showPoNumber: true,
    poNumber: 'PO-123',
    showShipTo: true,
    shipTo: 'Oakville',
  });
  invoice.labels.total = 'Montant';
  invoice.items[0].rate = 100;
  const html = buildInvoiceHtml(invoice);
  for (const value of [
    'A &amp; B',
    'First<br/>Second',
    'PO-123',
    'Oakville',
    'Montant',
    'CA$113.00',
  ])
    assert.ok(html.includes(value), value);
});
test('selected sessions keep their different historical rates', () => {
  const rates = new Map([
    ['a', 21],
    ['b', 42],
  ]);
  const result = billing.buildInvoiceFromSelectedEntries(
    [entry(), entry('b')],
    100,
    {},
    rates,
  );
  assert.equal(web.calculateInvoice(result.invoice).subtotal, 94.5);
});
test('deleting a session leaves unrelated active invoices alone', async () => {
  memory.clear();
  const first = billing.buildInvoiceFromTimeEntry(entry(), 30, {});
  const second = billing.buildOrUpdateWeeklyInvoice(
    entry('b'),
    20,
    first,
    {},
  ).invoice;
  await billing.persistAutoGeneratedInvoice(second, null);
  const other = web.createBlankInvoice();
  store.writeLocalDraft(other);
  await billing.removeTimeEntryFromWeeklyInvoice(entry(), null);
  assert.equal(store.readLocalDraft().invoice.id, other.id);
  assert.equal(store.readLocalInvoiceById(second.id).items.length, 1);
});
