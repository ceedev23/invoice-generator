export interface TimeEntry {
  id: string;
  hours: number;
  clientName: string;
  description: string;
  /** ISO timestamp — set automatically when the entry is saved */
  recordedAt: string;
}

export interface TimeSummary {
  today: number;
  thisWeek: number;
  thisMonth: number;
  allTime: number;
}
