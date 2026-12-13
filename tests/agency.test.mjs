import test from 'node:test';
import assert from 'node:assert/strict';
import { blankWeek, estimate, interval, payroll } from '../lib/agency.ts';
const shift = {
  day: 0,
  start: '08:00',
  end: '16:30',
  breakMin: '30',
  multiple: '1',
  premium: '0',
};
const week = {
  ...blankWeek(),
  rate: '21',
  shifts: Array.from({ length: 5 }, (_, day) => ({ ...shift, day })),
};
test('40 hours at $21', () => {
  const p = estimate(week);
  assert.equal(p.gross, 840);
  assert.equal(p.statutory[3].value, 45.98);
  assert.equal(p.statutory[5].value, 13.69);
  assert.equal(p.net, 840 - p.deductions);
});
test('weekly overtime and Sunday double time do not stack', () => {
  const p = estimate({
    ...week,
    shifts: [
      ...week.shifts,
      { ...shift, day: 5 },
      { ...shift, day: 6, multiple: '2' },
    ],
  });
  assert.equal(p.overtime, 12);
  assert.equal(p.gross, 44 * 21 + 4 * 31.5 + 8 * 42);
});
test('overnight, overlap, bad break and week boundary', () => {
  const night = { ...shift, start: '22:00', end: '06:30' };
  assert.equal(interval(night).paid, 480);
  assert.throws(() => interval({ ...night, day: 6 }));
  assert.throws(() => interval({ ...shift, breakMin: '510' }));
  assert.throws(() => estimate({ ...week, shifts: [...week.shifts, shift] }));
});
test('paid vacation, percentage, fixed withholding and manual override', () => {
  const p = estimate({
    ...week,
    vacation: '4',
    overrides: { CPP: '0' },
    deductions: [
      { amount: '5', percent: true, beforeTax: true },
      { amount: '20' },
    ],
  });
  assert.equal(p.gross, 873.6);
  assert.deepEqual(p.items, [43.68, 20]);
  assert.equal(p.statutory[3].value, 0);
  assert.ok(p.statutory[0].value < payroll(p.gross, 0)['Federal tax']);
});
test('annual caps and zero earnings', () => {
  assert.equal(payroll(3000, 0).CPP2, 8);
  assert.equal(payroll(3000, 0).EI, 21.6);
  assert.equal(estimate({ ...week, shifts: [] }).net, 0);
});
test('health premium and tax credit calculation for standard week', () => {
  assert.deepEqual(payroll(840, 0), {
    'Federal tax': 60.91,
    'Ontario tax': 26.79,
    'Ontario health premium': 8.65,
    CPP: 45.98,
    CPP2: 0,
    EI: 13.69,
  });
  assert.equal(estimate(week).net, 683.98);
});
test('flat premium, out of order shifts and invalid amounts', () => {
  const shifts = [{ ...shift, day: 6, premium: '2' }, ...week.shifts];
  assert.equal(estimate({ ...week, shifts }).gross, 44 * 21 + 4 * 31.5 + 16);
  assert.throws(() => estimate({ ...week, rate: '-1' }));
  assert.throws(() =>
    estimate({ ...week, deductions: [{ amount: '105', percent: true }] }),
  );
});
