import test from 'node:test';
import assert from 'node:assert/strict';
import { paymentStatus } from '../lib/payment-status.ts';

for (const [total, balance, due, expected] of [
  [0,0,'',''], [100,0,'2026-01-01','Paid'], [100,-5,'','Overpaid'],
  [100,100,'2026-12-18','Unpaid'], [100,100,'2026-12-17','Overdue'],
  [100,75,'2026-12-17','Overdue · Partially paid'], [100,75,'','Partially paid'],
  [100,100,'2026-02-30','Unpaid']
]) test('Payment status: ' + expected + ' ' + due, () => {
  assert.equal(paymentStatus(total, balance, due, new Date(2026,11,18,12)), expected);
});
