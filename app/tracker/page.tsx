import type { Metadata } from 'next';
import { TimeTrackerApp } from '@/components/time-tracker-app';

export const metadata: Metadata = {
  title: 'Time Tracker',
  description: 'Log your work hours and generate invoices from tracked time.',
};

export default function TrackerPage() {
  return <TimeTrackerApp />;
}
