'use client';

import { Trash2 } from 'lucide-react';
import { TimeEntry } from '@/lib/time-types';
import { formatHours, formatTime, groupEntriesByDate, sumHours } from '@/lib/time-utils';

interface TimeEntryListProps {
  entries: TimeEntry[];
  onDelete: (id: string) => void;
  selectedIds?: Set<string>;
  onToggleSelect?: (id: string) => void;
  onToggleDaySelect?: (ids: string[], select: boolean) => void;
}

export function TimeEntryList({
  entries,
  onDelete,
  selectedIds,
  onToggleSelect,
  onToggleDaySelect,
}: TimeEntryListProps) {
  const selectionEnabled = Boolean(selectedIds && onToggleSelect);

  if (entries.length === 0) {
    return (
      <div className="text-center py-12 px-4">
        <p className="text-sm font-semibold text-gray-500">No entries yet</p>
        <p className="text-xs text-gray-400 mt-1">Log your first work session to see it here.</p>
      </div>
    );
  }

  const groups = groupEntriesByDate(entries);

  return (
    <div className="space-y-5">
      {Array.from(groups.entries()).map(([dateKey, dayEntries]) => {
        const dayTotal = sumHours(dayEntries);
        const dayIds = dayEntries.map((e) => e.id);
        const selectedInDay = dayIds.filter((id) => selectedIds?.has(id)).length;
        const allDaySelected = selectionEnabled && selectedInDay === dayEntries.length;
        const someDaySelected = selectionEnabled && selectedInDay > 0 && !allDaySelected;

        const displayDate = new Date(dayEntries[0].recordedAt).toLocaleDateString(undefined, {
          weekday: 'long',
          month: 'long',
          day: 'numeric',
          year: 'numeric',
        });

        return (
          <section key={dateKey}>
            <div className="flex items-center justify-between mb-2 px-1 gap-2">
              <div className="flex items-center gap-2 min-w-0">
                {selectionEnabled && onToggleDaySelect && (
                  <input
                    type="checkbox"
                    checked={allDaySelected}
                    ref={(el) => {
                      if (el) el.indeterminate = someDaySelected;
                    }}
                    onChange={() => onToggleDaySelect(dayIds, !allDaySelected)}
                    className="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500/30 shrink-0"
                    aria-label={`Select all entries for ${displayDate}`}
                  />
                )}
                <h3 className="text-xs font-bold text-gray-500 uppercase tracking-wider truncate">
                  {displayDate}
                </h3>
              </div>
              <span className="text-xs font-bold text-blue-600 tabular-nums shrink-0">
                {formatHours(dayTotal)}
              </span>
            </div>
            <ul className="space-y-2">
              {dayEntries.map((entry) => {
                const isSelected = selectedIds?.has(entry.id) ?? false;

                return (
                  <li
                    key={entry.id}
                    className={`flex items-center gap-3 p-3.5 bg-white border rounded-xl shadow-sm transition-colors ${
                      isSelected ? 'border-blue-300 bg-blue-50/40' : 'border-gray-100'
                    }`}
                  >
                    {selectionEnabled && (
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => onToggleSelect?.(entry.id)}
                        className="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500/30 shrink-0"
                        aria-label={`Select ${entry.description || 'work session'}`}
                      />
                    )}
                    <div className="h-10 w-10 rounded-xl bg-blue-50 flex items-center justify-center shrink-0">
                      <span className="text-sm font-extrabold text-blue-700 tabular-nums">
                        {entry.hours % 1 === 0 ? entry.hours : entry.hours.toFixed(1)}
                      </span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-gray-800 truncate">
                        {entry.description || 'Work session'}
                      </p>
                      <p className="text-[11px] text-gray-400 tabular-nums">
                        {entry.clientName ? (
                          <>
                            <span className="text-gray-500 font-medium">{entry.clientName}</span>
                            <span className="mx-1">·</span>
                          </>
                        ) : null}
                        Logged at {formatTime(entry.recordedAt)}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onDelete(entry.id)}
                      className="p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors touch-manipulation shrink-0"
                      aria-label="Delete entry"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
