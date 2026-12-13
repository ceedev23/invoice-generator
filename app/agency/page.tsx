'use client';
import { useEffect, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Plus,
  Trash2,
  Printer,
  Building2,
  Clock3,
  SlidersHorizontal,
  ChevronDown,
} from 'lucide-react';
import { AppSwitcher } from '@/components/AppSwitcher';
import { useAuth } from '@/components/auth-provider';
import {
  blankWeek,
  estimate,
  interval,
  type Week,
  type Shift,
} from '@/lib/agency';
import './style.css';

const money = (v: number) =>
  v.toLocaleString('en-CA', { style: 'currency', currency: 'CAD' });
const iso = (d: Date) =>
  [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, '0'),
    String(d.getDate()).padStart(2, '0'),
  ].join('-');
function day(date: string, n: number) {
  const d = new Date(date + 'T12:00:00');
  d.setDate(d.getDate() + n);
  return d;
}
const label = (date: string, n: number) =>
  day(date, n).toLocaleDateString('en-CA', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
const options = [
  'Health and dental',
  'Life insurance',
  'Disability insurance',
  'Union dues',
  'Pension',
  'Group RRSP',
  'Garnishment',
  'Support order',
  'Payroll advance',
  'Loan repayment',
  'Transportation',
  'Meals',
  'Parking',
  'Additional income tax',
  'Charity',
  'Other authorized deduction',
];
export default function Agency() {
  const { user, loading } = useAuth();
  return (
    <div className="agency">
      <AppSwitcher />
      {!loading && (
        <Sheet key={user?.id ?? 'guest'} owner={user?.id ?? 'guest'} />
      )}
    </div>
  );
}
function Sheet({ owner }: { owner: string }) {
  const [expanded, setExpanded] = useState(false);
  const [date, setDate] = useState(() => {
    const d = new Date();
    return iso(day(iso(d), -((d.getDay() + 6) % 7)));
  });
  const [weeks, setWeeks] = useState<Record<string, Week>>({});
  const [status, setStatus] = useState('Loading…');
  const key = 'agency-v1:' + owner;
  useEffect(() => {
    function refresh(event?: StorageEvent) {
      if (event && event.key !== key && event.key !== null) return;
      try {
        const data = JSON.parse(localStorage.getItem(key) || '{}');
        if (
          !data ||
          typeof data !== 'object' ||
          Array.isArray(data) ||
          !Object.values(data).every((week) => {
            const row = week as Week;
            return (
              row &&
              Array.isArray(row.shifts) &&
              row.shifts.every(Boolean) &&
              Array.isArray(row.deductions) &&
              row.deductions.every(Boolean) &&
              row.overrides
            );
          })
        )
          throw Error();
        setWeeks(data);
        setStatus('');
      } catch {
        setStatus('Could not read saved weeks. Changes will not be saved.');
      }
    }
    refresh();
    window.addEventListener('storage', refresh);
    return () => window.removeEventListener('storage', refresh);
  }, [key]);
  if (status === 'Loading…') return <p>{status}</p>;
  const w = weeks[date] ?? blankWeek();
  function update(values: Partial<Week>) {
    const next = { ...weeks, [date]: { ...w, ...values } };
    save(next);
  }
  function save(next: Record<string, Week>) {
    setWeeks(next);
    if (status.startsWith('Could not read')) return;
    try {
      // Merge only the edited week so another tab's history survives.
      const latest = JSON.parse(localStorage.getItem(key) || '{}');
      if (next[date]) latest[date] = next[date];
      else delete latest[date];
      localStorage.setItem(key, JSON.stringify(latest));
      setWeeks(latest);
      setStatus('');
    } catch {
      setStatus('Changes not saved. Check browser storage.');
    }
  }
  function shift(i: number, values: Partial<Shift>) {
    update({
      shifts: w.shifts.map((s, j) => (j === i ? { ...s, ...values } : s)),
    });
  }
  function removeWeek() {
    if (
      !confirm(
        'Delete all shifts and settings for the week starting ' +
          date +
          ' from this browser?',
      )
    )
      return;
    const next = { ...weeks };
    delete next[date];
    save(next);
  }
  const previous = weeks[iso(day(date, -7))];
  const normalShift = {
    start: '09:00',
    end: '17:00',
    breakMin: '0',
    multiple: '1',
    premium: '0',
  };
  function weekdays() {
    update({
      shifts: Array.from({ length: 7 }, (_, i) => i)
        .filter((i) => ![0, 6].includes(day(date, i).getDay()))
        .map((day) => ({ ...normalShift, day })),
    });
  }
  function add() {
    const next = w.shifts.length
      ? Math.min(6, w.shifts[w.shifts.length - 1].day + 1)
      : 0;
    update({
      shifts: [
        ...w.shifts,
        {
          ...normalShift,
          ...w.shifts.at(-1),
          day: next,
        },
      ],
    });
  }
  let p: ReturnType<typeof estimate> | undefined,
    error = '';
  try {
    p = estimate(w);
  } catch (e) {
    error = (e as Error).message;
  }
  const field = (
    title: string,
    value: string,
    onChange: (v: string) => void,
    type = 'number',
    placeholder = '',
  ) => (
    <label>
      {title}
      <input
        type={type}
        min={type === 'number' ? 0 : undefined}
        step={type === 'number' ? 'any' : undefined}
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
      />
    </label>
  );
  const line = (title: string, value: number) => (
    <div className="flex justify-between gap-3 py-1.5 break-words" key={title}>
      <span className="min-w-0">{title}</span>
      <b>{money(value)}</b>
    </div>
  );
  return (
    <main className="max-w-6xl mx-auto py-7">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
        <div>
          <p className="text-xs font-bold text-blue-700 uppercase tracking-wider">
            Agency pay · Ontario
          </p>
          <h1 className="week-title">
            {label(date, 0)} – {label(date, 6)}, {day(date, 6).getFullYear()}
          </h1>
        </div>
        <div className="flex gap-2 items-end no-print">
          <button
            aria-label="Previous week"
            onClick={() => setDate(iso(day(date, -7)))}
          >
            <ChevronLeft size={18} />
          </button>
          <label>
            Week starting
            <input
              type="date"
              value={date}
              onChange={(e) => {
                if (e.target.value && e.target.value.length === 10)
                  setDate(e.target.value);
              }}
            />
          </label>
          <button
            aria-label="Next week"
            onClick={() => setDate(iso(day(date, 7)))}
          >
            <ChevronRight size={18} />
          </button>
          <button aria-label="Print or save PDF" onClick={() => window.print()}>
            <Printer size={18} />
          </button>
        </div>
      </div>
      <p className="mb-4 text-slate-600 no-print">
        {status ||
          'Saved on this browser only. Match the week start to your agency’s schedule.'}
      </p>
      {Object.keys(weeks).length > 0 && (
        <label className="block mb-4 max-w-xs no-print">
          Saved weeks
          <select
            value={weeks[date] ? date : ''}
            onChange={(e) => setDate(e.target.value)}
          >
            <option value="" disabled>
              Select week
            </option>
            {Object.keys(weeks)
              .sort()
              .reverse()
              .map((d) => (
                <option key={d}>{d}</option>
              ))}
          </select>
        </label>
      )}
      <div className="grid lg:grid-cols-[minmax(0,1fr)_360px] gap-5 items-start">
        <div className="space-y-5 min-w-0">
          <section>
            <h3>
              <Building2 />
              Assignment
            </h3>
            {previous && !weeks[date] && (
              <button
                onClick={() =>
                  update({
                    ...previous,
                    shifts: [],
                    extra: '0',
                    overrides: {},
                    deductions: [],
                  })
                }
              >
                Copy last week’s assignment and rates
              </button>
            )}
            <div className="grid sm:grid-cols-3 gap-3">
              {field(
                'Staffing agency',
                w.agency,
                (v) => update({ agency: v }),
                'text',
                'Who pays you',
              )}
              {field(
                'Host company',
                w.company,
                (v) => update({ company: v }),
                'text',
                'Where you work',
              )}
              {field(
                'Hourly rate ($)',
                w.rate,
                (v) => update({ rate: v }),
                'number',
                'e.g. 21',
              )}
            </div>
            <button
              className="expand"
              aria-expanded={expanded}
              aria-controls="pay-rules"
              onClick={() => setExpanded(!expanded)}
            >
              Overtime, vacation and other pay <ChevronDown size={16} />
            </button>
            <div
              id="pay-rules"
              className={expanded ? '' : 'hidden print:block'}
            >
              <div className="grid sm:grid-cols-2 gap-3">
                {field('Overtime after (hours)', w.threshold, (v) =>
                  update({ threshold: v }),
                )}
                {field('Overtime multiplier', w.ot, (v) => update({ ot: v }))}
                {field('Vacation paid this week (%)', w.vacation, (v) =>
                  update({ vacation: v }),
                )}
                {field('Other taxable pay ($)', w.extra, (v) =>
                  update({ extra: v }),
                )}
              </div>
              <p>
                Use 0% for banked vacation. The percentage applies to all
                earnings above, including other pay.
              </p>
            </div>
          </section>
          <section>
            <div className="flex justify-between items-center">
              <h3>
                <Clock3 />
                Shifts
              </h3>
              <button className="primary" onClick={add}>
                <Plus size={16} />
                Add shift
              </button>
            </div>
            {!w.shifts.length && (
              <div className="shift-empty no-print">
                <p>
                  Add your first shift. You can also start with a Monday to
                  Friday schedule and edit each day.
                </p>
                <button onClick={weekdays}>Add weekdays · 9 am – 5 pm</button>
              </div>
            )}
            {w.shifts.map((s, i) => {
              let duration = 'Check times';
              try {
                duration =
                  (interval(s).paid / 60).toFixed(2) +
                  ' h' +
                  (s.end < s.start ? ' · overnight' : '');
              } catch {}
              return (
                <div
                  key={i}
                  className="border-t border-slate-200 pt-3 mt-4 break-inside-avoid"
                >
                  <div className="flex justify-between items-center mb-2">
                    <strong>
                      Shift {i + 1} · {duration}
                    </strong>
                    <button
                      aria-label={'Remove shift ' + (i + 1)}
                      onClick={() =>
                        update({ shifts: w.shifts.filter((_, j) => i !== j) })
                      }
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    <label>
                      Day
                      <select
                        value={s.day}
                        onChange={(e) => shift(i, { day: +e.target.value })}
                      >
                        {Array.from({ length: 7 }, (_, n) => (
                          <option value={n} key={n}>
                            {label(date, n)}
                          </option>
                        ))}
                      </select>
                    </label>
                    {field(
                      'Start',
                      s.start,
                      (v) => shift(i, { start: v }),
                      'time',
                    )}
                    {field('End', s.end, (v) => shift(i, { end: v }), 'time')}
                    {field('Unpaid break (min)', s.breakMin, (v) =>
                      shift(i, { breakMin: v }),
                    )}
                    {field('Pay multiplier', s.multiple, (v) =>
                      shift(i, { multiple: v }),
                    )}
                    {field('Premium ($/hr)', s.premium, (v) =>
                      shift(i, { premium: v }),
                    )}
                  </div>
                </div>
              );
            })}
            {w.shifts.length > 0 && (
              <>
                <p>
                  An earlier end time means overnight. Use 2 for double time.
                  The higher multiplier wins, then the hourly premium is added.
                </p>
                <button onClick={add}>Add another shift</button>
              </>
            )}
          </section>
          <section>
            <h3>
              <SlidersHorizontal />
              Other deductions
            </h3>
            <p>
              Enter only amounts that apply to this week. Ontario agencies
              cannot charge you for finding work. Check each deduction against
              your pay stub and authorization.
            </p>
            <datalist id="categories">
              {options.map((o) => (
                <option key={o} value={o} />
              ))}
            </datalist>
            {w.deductions.map((d, i) => {
              const edit = (patch: Partial<typeof d>) =>
                update({
                  deductions: w.deductions.map((item, j) =>
                    i === j ? { ...item, ...patch } : item,
                  ),
                });
              return (
                <div
                  key={i}
                  className="my-4 grid grid-cols-2 sm:grid-cols-3 gap-3 border-t border-slate-200 pt-3"
                >
                  <label className="col-span-2 sm:col-span-1">
                    Deduction
                    <input
                      list="categories"
                      placeholder="Choose or type"
                      value={d.name}
                      onChange={(e) => edit({ name: e.target.value })}
                    />
                  </label>
                  {field('Amount', d.amount, (v) => edit({ amount: v }))}
                  <label>
                    Unit
                    <select
                      value={+d.percent}
                      onChange={(e) => edit({ percent: !!+e.target.value })}
                    >
                      <option value="0">$ per week</option>
                      <option value="1">% of gross</option>
                    </select>
                  </label>
                  <label className="col-span-2">
                    <input
                      type="checkbox"
                      checked={d.beforeTax}
                      onChange={(e) => edit({ beforeTax: e.target.checked })}
                    />{' '}
                    Reduces taxable income
                  </label>
                  <button
                    onClick={() =>
                      update({
                        deductions: w.deductions.filter((_, j) => i !== j),
                      })
                    }
                  >
                    Remove
                  </button>
                </div>
              );
            })}
            <button
              onClick={() =>
                update({
                  deductions: [
                    ...w.deductions,
                    { name: '', amount: '0', percent: false, beforeTax: false },
                  ],
                })
              }
            >
              <Plus size={16} />
              Add deduction
            </button>
            <p>
              Examples include benefits, dues, pension, RRSP, garnishments,
              advances and extra tax. Check the box only if payroll reduces
              taxable income for that item. CPP and EI still use gross pay.
            </p>
          </section>
          {weeks[date] && (
            <button className="remove" onClick={removeWeek}>
              Delete this week
            </button>
          )}
        </div>
        <aside id="pay-summary" className="space-y-4">
          <section aria-live="polite">
            <div className="pay-total">
              <div>Estimated take-home · CAD</div>
              <div className="font-bold text-4xl my-2">
                {p ? money(p.net) : '—'}
              </div>
              {p && <div>{(p.regular + p.overtime).toFixed(2)} paid hours</div>}
            </div>
            {error && (
              <>
                <strong className="text-amber-800">{error}</strong>
                {Object.values(w.overrides).some(Boolean) && (
                  <button onClick={() => update({ overrides: {} })}>
                    Reset payroll adjustments
                  </button>
                )}
              </>
            )}
            {p && (
              <>
                {line('Regular · ' + p.regular.toFixed(2) + ' h', p.wages)}
                {line(
                  'Overtime · ' + p.overtime.toFixed(2) + ' h',
                  p.extraHours,
                )}
                {line('Shift premiums', p.premiums)}
                {line('Other pay', +w.extra)}
                {line('Vacation pay', p.vacation)}
                <strong>{line('Gross pay', p.gross)}</strong>
                <hr className="my-3 border-slate-200" />
                {p.statutory.map((s) =>
                  line(s.name + (w.overrides[s.name] ? ' *' : ''), s.value),
                )}
                {p.items.map((v, i) =>
                  line(i + 1 + '. ' + (w.deductions[i].name || 'Other'), v),
                )}
                <strong>{line('Total deductions', p.deductions)}</strong>
                {p.net < 0 && (
                  <p role="alert">
                    Deductions exceed gross pay. Check the amounts.
                  </p>
                )}
                <details className="mt-3 no-print">
                  <summary className="cursor-pointer font-semibold text-blue-700">
                    Adjust payroll deductions
                  </summary>
                  <p>
                    Enter weekly dollars to replace estimates. Clear to reset.
                    Split out the health premium only once.
                  </p>
                  {p.statutory.map((s) => (
                    <div key={s.name}>
                      {field(
                        s.name,
                        s.name in w.overrides ? w.overrides[s.name] : '',
                        (v) =>
                          update({
                            overrides: { ...w.overrides, [s.name]: v },
                          }),
                        'number',
                        s.automatic.toFixed(2),
                      )}
                    </div>
                  ))}
                </details>
                {Object.values(w.overrides).some(Boolean) && (
                  <p>* Manually adjusted</p>
                )}
              </>
            )}
          </section>
          <section>
            <h3>About this estimate</h3>
            <p>
              2026 Ontario rates only. Assumes one employer, basic personal
              credits and 52 identical weeks. CPP, CPP2 and EI are averaged
              across the year. Actual withholding varies with year-to-date
              earnings, TD1 claims and payroll dates.
            </p>
            <p>
              One assignment per sheet. Enter holiday pay manually. Check your
              agreement for exceptions.
            </p>
            <a href="https://www.canada.ca/en/revenue-agency/services/e-services/digital-services-businesses/payroll-deductions-online-calculator.html">
              Check with CRA payroll calculator ↗
            </a>
          </section>
        </aside>
        <a href="#pay-summary" className="pay-jump no-print">
          Take-home pay <b>{p ? money(p.net) : 'View details'} ↓</b>
        </a>
      </div>
    </main>
  );
}
