'use client';

import { useState, useEffect } from 'react';
import { Clock, Plus } from 'lucide-react';
import { formatDate, formatLiveClock, parseDateInput, parseHoursInput, parseHourlyRateInput, toDateInputValue } from '@/lib/time-utils';
import { getStoredHourlyRate, saveHourlyRate } from '@/lib/invoice-from-time';
import { useAuth } from '@/components/auth-provider';

interface TimeEntryFormProps {
  onSubmit: (
    hours: number,
    clientName: string,
    description: string,
    hourlyRate: number,
    recordedAt?: Date
  ) => void;
}

const QUICK_HOURS = [4, 6, 8];

export function TimeEntryForm({ onSubmit }: TimeEntryFormProps) {
  const { user } = useAuth();
  const [hoursInput, setHoursInput] = useState('');
  const [clientName, setClientName] = useState('');
  const [description, setDescription] = useState('');
  const [hourlyRateInput, setHourlyRateInput] = useState(() => {
    const stored = getStoredHourlyRate();
    return stored !== null ? String(stored) : '';
  });
  const [error, setError] = useState('');
  const [now, setNow] = useState(() => new Date());
  const [useManualDate, setUseManualDate] = useState(false);
  const [manualDate, setManualDate] = useState(() => toDateInputValue(new Date()));

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const hours = parseHoursInput(hoursInput);
    if (hours === null || hours <= 0) {
      setError('Enter a valid number of hours (e.g. 8, 7.5, or 8h 30m).');
      return;
    }
    if (hours > 24) {
      setError('Hours cannot exceed 24 per entry.');
      return;
    }
    const hourlyRate = parseHourlyRateInput(hourlyRateInput);
    if (hourlyRate === null) {
      setError('Enter a valid hourly rate (e.g. 75 or 120).');
      return;
    }
    let recordedAt: Date | undefined;
    if (useManualDate) {
      const parsed = parseDateInput(manualDate);
      if (!parsed) {
        setError('Enter a valid date.');
        return;
      }
      const today = new Date();
      today.setHours(23, 59, 59, 999);
      if (parsed > today) {
        setError('Date cannot be in the future.');
        return;
      }
      recordedAt = parsed;
    }

    setError('');
    try {
      saveHourlyRate(hourlyRate, user?.id ?? null);
    } catch {
      setError('Storage is unavailable. Free up browser space before saving hours.');
      return;
    }
    onSubmit(hours, clientName, description, hourlyRate, recordedAt);
    setHoursInput('');
    setClientName('');
    setDescription('');
    setUseManualDate(false);
    setManualDate(toDateInputValue(new Date()));
  };

  const applyQuickHours = (h: number) => {
    setHoursInput(String(h));
    setError('');
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="rounded-xl bg-gradient-to-br from-blue-600 to-blue-700 p-4 text-white shadow-lg shadow-blue-200/50">
        <div className="flex items-start gap-3">
          <div className="h-10 w-10 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
            <Clock className="h-5 w-5" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-[10px] font-bold uppercase tracking-wider text-blue-100 mb-1">
              {useManualDate ? 'Entry date' : 'Current date & time'}
            </p>
            <p className="text-sm font-semibold leading-snug tabular-nums">
              {useManualDate
                ? formatDate(parseDateInput(manualDate)?.toISOString() ?? now.toISOString())
                : formatLiveClock(now)}
            </p>
            <p className="text-[11px] text-blue-100/80 mt-1.5">
              {useManualDate
                ? 'Hours will be logged for the date you choose below.'
                : 'Timestamp is saved automatically when you log your hours.'}
            </p>
          </div>
        </div>
      </div>

      <div className="space-y-2">
        <label className="flex items-center gap-2.5 cursor-pointer touch-manipulation">
          <input
            type="checkbox"
            checked={useManualDate}
            onChange={(e) => {
              setUseManualDate(e.target.checked);
              setError('');
            }}
            className="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500/30"
          />
          <span className="text-sm font-medium text-gray-700">Log for a different date</span>
        </label>
        {useManualDate && (
          <input
            id="entryDate"
            type="date"
            value={manualDate}
            max={toDateInputValue(now)}
            onChange={(e) => {
              setManualDate(e.target.value);
              setError('');
            }}
            className="w-full px-4 py-3 text-sm text-gray-900 bg-white border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-400 transition-shadow"
          />
        )}
      </div>

      <div>
        <label htmlFor="hours" className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">
          Hours worked
        </label>
        <input
          id="hours"
          type="text"
          inputMode="decimal"
          placeholder="e.g. 8 or 7.5 or 8h 30m"
          value={hoursInput}
          onChange={(e) => {
            setHoursInput(e.target.value);
            setError('');
          }}
          className="w-full px-4 py-3 text-lg font-bold text-gray-900 bg-white border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-400 transition-shadow"
        />
        <div className="flex gap-2 mt-2">
          {QUICK_HOURS.map((h) => (
            <button
              key={h}
              type="button"
              onClick={() => applyQuickHours(h)}
              className="flex-1 py-2 text-xs font-bold text-blue-700 bg-blue-50 hover:bg-blue-100 active:bg-blue-100 border border-blue-100 rounded-lg transition-colors touch-manipulation"
            >
              {h}h
            </button>
          ))}
        </div>
      </div>

      <div>
        <label htmlFor="hourlyRate" className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">
          Hourly rate
        </label>
        <input
          id="hourlyRate"
          type="text"
          inputMode="decimal"
          placeholder="e.g. 75"
          value={hourlyRateInput}
          onChange={(e) => {
            setHourlyRateInput(e.target.value);
            setError('');
          }}
          className="w-full px-4 py-3 text-sm text-gray-900 bg-white border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-400 transition-shadow"
        />
        <p className="text-[11px] text-gray-400 mt-1.5">Used to generate your invoice line item automatically.</p>
      </div>

      <div>
        <label htmlFor="clientName" className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">
          Client name <span className="font-normal normal-case text-gray-400">(optional)</span>
        </label>
        <input
          id="clientName"
          type="text"
          placeholder="Who did you work for?"
          value={clientName}
          onChange={(e) => setClientName(e.target.value)}
          className="w-full px-4 py-3 text-sm text-gray-900 bg-white border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-400 transition-shadow"
        />
      </div>

      <div>
        <label htmlFor="description" className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">
          Description <span className="font-normal normal-case text-gray-400">(optional)</span>
        </label>
        <input
          id="description"
          type="text"
          placeholder="What did you work on?"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          className="w-full px-4 py-3 text-sm text-gray-900 bg-white border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-400 transition-shadow"
        />
      </div>

      {error && (
        <p className="text-xs font-medium text-red-600 bg-red-50 border border-red-100 rounded-lg px-3 py-2">
          {error}
        </p>
      )}

      <button
        type="submit"
        className="w-full flex items-center justify-center gap-2 py-3.5 px-4 text-sm font-bold text-white bg-blue-600 hover:bg-blue-700 active:bg-blue-700 rounded-xl shadow-lg shadow-blue-200/60 transition-all active:scale-[0.98] touch-manipulation"
      >
        <Plus className="h-4.5 w-4.5" />
        Log hours
      </button>
    </form>
  );
}
