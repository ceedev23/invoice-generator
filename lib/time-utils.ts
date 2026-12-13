import { TimeEntry, TimeSummary } from './time-types';

export const STORAGE_KEY = 'time_tracker_entries';

export function createEntryId(): string {
  return `te_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}

export function toDateInputValue(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** Parse YYYY-MM-DD to local noon (avoids timezone day-shift for backdated entries). */
export function parseDateInput(value: string): Date | null {
  const match = value.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return null;
  const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]), 12, 0, 0, 0);
  if (Number.isNaN(date.getTime()) || toDateInputValue(date) !== value) return null;
  return date;
}

export function createTimeEntry(
  hours: number,
  clientName: string,
  description: string,
  recordedAt?: Date
): TimeEntry {
  return {
    id: createEntryId(),
    hours,
    clientName: clientName.trim(),
    description: description.trim(),
    recordedAt: (recordedAt ?? new Date()).toISOString(),
  };
}

export function normalizeTimeEntry(entry: Partial<TimeEntry> & Pick<TimeEntry, 'id' | 'hours' | 'recordedAt'>): TimeEntry {
  return {
    id: entry.id,
    hours: entry.hours,
    clientName: entry.clientName?.trim() ?? '',
    description: entry.description?.trim() ?? '',
    recordedAt: entry.recordedAt,
  };
}

/** Merge entry lists by id; prefer the newer recordedAt when duplicates exist. */
export function mergeTimeEntries(primary: TimeEntry[], secondary: TimeEntry[]): TimeEntry[] {
  const byId = new Map<string, TimeEntry>();

  for (const entry of secondary) {
    byId.set(entry.id, entry);
  }

  for (const entry of primary) {
    const existing = byId.get(entry.id);
    if (!existing) {
      byId.set(entry.id, entry);
      continue;
    }
    const primaryTime = new Date(entry.recordedAt).getTime();
    const existingTime = new Date(existing.recordedAt).getTime();
    if (primaryTime >= existingTime) {
      byId.set(entry.id, entry);
    }
  }

  return [...byId.values()].sort(
    (a, b) => new Date(b.recordedAt).getTime() - new Date(a.recordedAt).getTime()
  );
}

export function readStoredTimeEntries(): TimeEntry[] {
  if (typeof window === 'undefined') return [];
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    const parsed: unknown[] = saved ? JSON.parse(saved) : [];
    return parsed.map((entry) => normalizeTimeEntry(entry as TimeEntry));
  } catch {
    return [];
  }
}

export function writeStoredTimeEntries(entries: TimeEntry[]): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
}

export function formatHours(hours: number): string {
  if (hours <= 0) return '0h';
  const total = Math.round(hours * 60);
  const whole = Math.floor(total / 60);
  const minutes = total % 60;
  if (minutes === 0) return `${whole}h`;
  if (whole === 0) return `${minutes}m`;
  return `${whole}h ${minutes}m`;
}

export function formatDecimalHours(hours: number): string {
  const rounded = Math.round(hours * 100) / 100;
  return rounded % 1 === 0 ? String(rounded) : rounded.toFixed(2);
}

export function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatTime(iso: string): string {
  return new Date(iso).toLocaleTimeString(undefined, {
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function formatDateTime(iso: string): string {
  return `${formatDate(iso)} at ${formatTime(iso)}`;
}

export function formatLiveClock(now: Date): string {
  return now.toLocaleString(undefined, {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    second: '2-digit',
  });
}

function startOfDay(date: Date): Date {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
}

export function startOfWeek(date: Date): Date {
  const d = startOfDay(date);
  const day = d.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  d.setDate(d.getDate() + diff);
  return d;
}

/** ISO date string (YYYY-MM-DD) for the Monday that starts the week containing `isoOrDate`. */
export function getWeekStartISO(isoOrDate: string | Date): string {
  const date = typeof isoOrDate === 'string' ? (parseDateInput(isoOrDate) ?? new Date(isoOrDate)) : isoOrDate;
  const monday = startOfWeek(date);
  const y = monday.getFullYear();
  const m = String(monday.getMonth() + 1).padStart(2, '0');
  const d = String(monday.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function normalizeClientName(name: string): string {
  return name.trim().toLowerCase();
}

function startOfMonth(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}

function isSameDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

export function sumHours(entries: TimeEntry[]): number {
  return entries.reduce((sum, e) => sum + e.hours, 0);
}

export function calculateSummary(entries: TimeEntry[], now = new Date()): TimeSummary {
  const todayStart = startOfDay(now);
  const weekStart = startOfWeek(now);
  const monthStart = startOfMonth(now);

  const weekEnd = new Date(weekStart);
  weekEnd.setDate(weekEnd.getDate() + 7);
  const monthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 1);
  let today = 0;
  let thisWeek = 0;
  let thisMonth = 0;

  for (const entry of entries) {
    const recorded = new Date(entry.recordedAt);
    if (isSameDay(recorded, now)) today += entry.hours;
    if (recorded >= weekStart && recorded < weekEnd) thisWeek += entry.hours;
    if (recorded >= monthStart && recorded < monthEnd) thisMonth += entry.hours;
  }

  return {
    today,
    thisWeek,
    thisMonth,
    allTime: sumHours(entries),
  };
}

export function groupEntriesByDate(entries: TimeEntry[]): Map<string, TimeEntry[]> {
  const sorted = [...entries].sort(
    (a, b) => new Date(b.recordedAt).getTime() - new Date(a.recordedAt).getTime()
  );

  const groups = new Map<string, TimeEntry[]>();
  for (const entry of sorted) {
    const key = new Date(entry.recordedAt).toDateString();
    const list = groups.get(key) ?? [];
    list.push(entry);
    groups.set(key, list);
  }
  return groups;
}

export function parseHoursInput(value: string): number | null {
  const input = value.trim().toLowerCase().replace(',', '.');
  const clock = input.match(/^(\d+):(\d{2})$/);
  const parts = input.match(/^(\d+)\s*h(?:\s*(\d+)\s*m)?$/);
  const minutes = input.match(/^(\d+)\s*m$/);
  let hours: number;
  if (clock || parts) {
    const [, h, m = '0'] = (clock ?? parts)!;
    if (+m >= 60) return null;
    hours = +h + +m / 60;
  } else if (minutes) {
    hours = +minutes[1] / 60;
  } else if (/^(?:\d+(?:\.\d+)?|\.\d+)\s*h?$/.test(input)) {
    hours = parseFloat(input);
  } else return null;
  const rounded = Math.round(hours * 100) / 100;
  return Number.isFinite(rounded) && rounded > 0 ? rounded : null;
}

/** Parse a monetary hourly rate (not a duration). Rejects values like "75m" or "8h". */
export function parseHourlyRateInput(value: string): number | null {
  const trimmed = value.trim().replace(',', '.');
  if (!trimmed) return null;

  // Require a plain positive number (optional leading currency symbol)
  if (!/^\$?\d+(\.\d+)?$/.test(trimmed)) return null;

  const amount = parseFloat(trimmed.replace(/^\$/, ''));
  if (!Number.isSafeInteger(Math.round(amount * 100)) || amount < 0.005) return null;

  return Math.round(amount * 100) / 100;
}
