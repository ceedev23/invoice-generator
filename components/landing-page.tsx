'use client';
import Link from 'next/link';
import { useState } from 'react';
import {
  ArrowUpRight,
  FileText,
  Clock3,
  Wallet,
  ArrowRight,
  Calculator,
  Info,
} from 'lucide-react';
import { AppSwitcher } from './AppSwitcher';
import { payroll } from '@/lib/agency';

const tools = [
  {
    url: '/invoice',
    icon: FileText,
    title: 'Invoices',
    description: 'Edit a draft, add your logo and download a PDF.',
    action: 'Open invoice editor',
  },
  {
    url: '/tracker',
    icon: Clock3,
    title: 'Time tracker',
    description: 'Log billable hours and turn client work into invoices.',
    action: 'Log hours',
  },
  {
    url: '/agency',
    icon: Wallet,
    title: 'Agency pay',
    description: 'Track shifts, overtime and deductions for the week.',
    action: 'Estimate agency pay',
  },
];
const cad = new Intl.NumberFormat('en-CA', {
  style: 'currency',
  currency: 'CAD',
});
export function LandingPage() {
  const [rate, setRate] = useState('21');
  const [hours, setHours] = useState(40);
  const valid = +rate > 0 && +rate <= 10000;
  const gross =
    Math.round(+rate * (hours + Math.max(0, hours - 44) * 0.5) * 100) / 100;
  const withheld = Object.values(payroll(gross, 0)).reduce((a, b) => a + b, 0);
  const display = (v: number) => (valid ? cad.format(v) : '—');
  return (
    <>
      <AppSwitcher />
      <main className="desk">
        <h1>Your workspace</h1>
        <p>What would you like to do today?</p>
        <div className="choices">
          {tools.map(({ url, icon: Icon, title, description, action }) => (
            <Link href={url} key={url}>
              <div className="flex justify-between items-center">
                <span className="toolmark">
                  <Icon size={26} />
                </span>
                <ArrowUpRight className="corner" size={21} />
              </div>
              <h2>{title}</h2>
              <p>{description}</p>
              <strong>
                {action}
                <ArrowRight size={16} />
              </strong>
            </Link>
          ))}
        </div>
        <section className="quick">
          <div className="landscape">
            <h2>
              <Calculator size={19} />
              Weekly pay calculator
            </h2>
            <p>Estimated take-home pay</p>
            <output aria-live="polite">{display(gross - withheld)}</output>
            <span>CAD · Ontario · 2026</span>
            <div aria-hidden="true" className="sun" />
            <div aria-hidden="true" className="hills">
              <i />
              <i />
              <i />
              <i />
            </div>
          </div>
          <div className="controls">
            <label>
              Hourly rate{' '}
              <span className="rate">
                $
                <input
                  type="number"
                  min="0.01"
                  step="0.01"
                  max="10000"
                  value={rate}
                  onChange={(e) => setRate(e.target.value)}
                  aria-label="Hourly rate in dollars"
                />
              </span>
            </label>
            {!valid && (
              <p role="alert">Enter a rate above $0 and up to $10,000.</p>
            )}
            <label htmlFor="hours">
              Hours this week <b>{hours} h</b>
            </label>
            <input
              id="hours"
              type="range"
              min="0"
              max="80"
              step=".5"
              value={hours}
              onChange={(e) => setHours(+e.target.value)}
              style={{
                background:
                  'linear-gradient(to right,#2559eb ' +
                  hours * 1.25 +
                  '%,#e7ecf5 0)',
              }}
            />
            <div className="figures">
              <div>
                Gross pay<b>{display(gross)}</b>
              </div>
              <div>
                Estimated deductions<b>{display(withheld)}</b>
              </div>
            </div>
          </div>
        </section>
        <p className="footnote">
          <Info size={16} />
          Try different rates and hours here without changing your timesheet.
          Includes 1.5× pay after 44 hours and standard payroll deductions
          averaged over 52 weeks.
        </p>
      </main>
    </>
  );
}
