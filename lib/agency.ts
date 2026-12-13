export type Shift = {
  day: number;
  start: string;
  end: string;
  breakMin: string;
  premium: string;
  multiple: string;
};
export type Deduction = {
  name: string;
  amount: string;
  percent: boolean;
  beforeTax: boolean;
};
export function blankWeek() {
  return {
    agency: '',
    company: '',
    rate: '',
    threshold: '44',
    ot: '1.5',
    vacation: '0',
    extra: '0',
    shifts: [] as Shift[],
    deductions: [] as Deduction[],
    overrides: {} as Record<string, string>,
  };
}
export type Week = ReturnType<typeof blankWeek>;
const positive = (x: number) => Math.max(0, x);
const round = (x: number) => Math.round((x + 1e-9) * 100) / 100;
function number(value: string, max = 1000000, min = 0) {
  const n = Number(value);
  if (!value.trim() || !Number.isFinite(n) || n < min || n > max)
    throw Error('Enter values between ' + min + ' and ' + max + '.');
  return n;
}
function minutes(time: string) {
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(time))
    throw Error('Complete both shift times.');
  return +time.slice(0, 2) * 60 + +time.slice(3);
}
export function interval(s: Shift) {
  const from = minutes(s.start),
    to = minutes(s.end);
  const elapsed = (to - from + 1440) % 1440;
  const paid = elapsed - number(s.breakMin, 1440);
  if (paid <= 0)
    throw Error(
      'Check shift times and unpaid break. Paid time must be positive.',
    );
  const start = s.day * 1440 + from;
  if (start + elapsed > 7 * 1440)
    throw Error('Split the shift at midnight and enter the rest next week.');
  return { start, end: start + elapsed, paid };
}
function tax(income: number, bands: number[][]) {
  return bands.reduce(
    (sum, [floor, rate], i) =>
      sum + positive(income - floor) * (rate - (bands[i - 1]?.[1] ?? 0)),
    0,
  );
}
// Annual average, 52 identical weeks. CRA T4127 January 2026, basic claims only.
export function payroll(gross: number, pretax: number) {
  const yearly = gross * 52;
  const pensionable = Math.min(71100, positive(yearly - 3500));
  const second = Math.min(416, positive(yearly - 74600) * 0.04);
  const ei = Math.min(1123.07, yearly * 0.0163);
  const credits = pensionable * 0.0495 + ei;
  const income = positive(yearly - pretax * 52 - pensionable * 0.01 - second);
  const basic =
    16452 - Math.min(1623, (positive(income - 181440) * 1623) / 77042);
  const federal = positive(
    tax(income, [
      [0, 0.14],
      [58523, 0.205],
      [117045, 0.26],
      [181440, 0.29],
      [258482, 0.33],
    ]) -
      0.14 * (basic + credits + Math.min(yearly, 1501)),
  );
  const base = positive(
    tax(income, [
      [0, 0.0505],
      [53891, 0.0915],
      [107785, 0.1116],
      [150000, 0.1216],
      [220000, 0.1316],
    ]) -
      0.0505 * (12989 + credits),
  );
  const provincial =
    base + 0.2 * positive(base - 5818) + 0.36 * positive(base - 7446);
  const health = [
    [20000, 300, 0.06],
    [36000, 150, 0.06],
    [48000, 150, 0.25],
    [72000, 150, 0.25],
    [200000, 150, 0.25],
  ].reduce(
    (sum, [floor, cap, rate]) =>
      sum + Math.min(cap, positive(income - floor) * rate),
    0,
  );
  return {
    'Federal tax': round(federal / 52),
    'Ontario tax': round(
      positive(provincial - positive(600 - provincial)) / 52,
    ),
    'Ontario health premium': round(health / 52),
    CPP: round((pensionable * 0.0595) / 52),
    CPP2: round(second / 52),
    EI: round(ei / 52),
  };
}
export function estimate(w: Week) {
  if (!w.rate) throw Error('Enter your hourly rate to see take-home pay.');
  const rate = number(w.rate, 10000, 0.01),
    limit = number(w.threshold, 168) * 60,
    ot = number(w.ot, 10, 1);
  let total = 0,
    previous = 0,
    premiums = 0;
  for (const s of [...w.shifts].sort(
    (a, b) => interval(a).start - interval(b).start,
  )) {
    const { start, end, paid } = interval(s);
    if (start < previous)
      throw Error('Shifts overlap. Check start and end times.');
    previous = end;
    const overtime = Math.min(paid, positive(total + paid - limit));
    const multiple = number(s.multiple, 10, 1);
    // Higher of shift multiplier and weekly overtime, plus flat differential.
    premiums +=
      (((paid - overtime) * (multiple - 1) +
        overtime * positive(multiple - ot)) *
        rate) /
        60 +
      (paid * number(s.premium, 10000)) / 60;
    total += paid;
  }
  const regular = Math.min(total, limit) / 60,
    overtime = positive(total - limit) / 60;
  const wages = round(regular * rate),
    extraHours = round(overtime * rate * ot);
  const subtotal = round(
    wages + extraHours + round(premiums) + round(number(w.extra)),
  );
  const vacation = round((subtotal * number(w.vacation, 100)) / 100);
  const gross = round(subtotal + vacation);
  const items = w.deductions.map((d) =>
    round(d.percent ? (gross * number(d.amount, 100)) / 100 : number(d.amount)),
  );
  const before = items.reduce(
    (sum, v, i) => sum + (w.deductions[i].beforeTax ? v : 0),
    0,
  );
  const automatic = payroll(gross, before);
  const statutory = Object.entries(automatic).map(([name, value]) => ({
    name,
    value: w.overrides[name] ? round(number(w.overrides[name])) : value,
    automatic: value,
  }));
  const deductions = round(
    [...items, ...statutory.map((s) => s.value)].reduce((a, b) => a + b, 0),
  );
  return {
    regular,
    overtime,
    wages,
    extraHours,
    premiums: round(premiums),
    vacation,
    gross,
    statutory,
    items,
    deductions,
    net: round(gross - deductions),
  };
}
