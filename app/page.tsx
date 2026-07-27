import type { Metadata } from 'next';
import { LandingPage } from '@/components/landing-page';

export const metadata: Metadata = {
  title: 'Invoice Generator & Time Tracker',
  description:
    'Create professional invoices, track billable hours, and export PDFs. Optional cloud sync included.',
};

export default function Home() {
  return <LandingPage />;
}
