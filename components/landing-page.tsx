import Link from 'next/link';
import { Clock, FileText, Download, Palette, Cloud } from 'lucide-react';
import { AuthButton } from '@/components/auth-button';

const features = [
  {
    icon: FileText,
    title: 'Invoice Editor',
    description: 'Build polished invoices with live editing, custom branding, and PDF export.',
  },
  {
    icon: Clock,
    title: 'Time Tracking',
    description: 'Log billable hours and generate invoices from your tracked time.',
  },
  {
    icon: Cloud,
    title: 'Cloud Sync',
    description: 'Optionally save drafts and sync across devices.',
  },
] as const;

export function LandingPage() {
  return (
    <div className="min-h-screen bg-[#f8fafc] flex flex-col">
      <header className="border-b border-gray-100 bg-white/80 backdrop-blur-sm sticky top-0 z-10">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-2.5 min-w-0">
            <div className="h-8 w-8 rounded-lg bg-blue-600 flex items-center justify-center font-extrabold text-white shadow-sm shadow-blue-200 shrink-0">
              <span className="italic text-sm">iG</span>
            </div>
            <span className="font-bold text-slate-800 text-sm truncate">Invoice Generator</span>
          </Link>

          <nav className="hidden sm:flex items-center gap-6 text-sm font-medium text-gray-600">
            <Link href="/invoice" className="hover:text-gray-900 transition-colors">
              Invoices
            </Link>
            <Link href="/tracker" className="hover:text-gray-900 transition-colors">
              Time Tracker
            </Link>
            <Link href="/agency" className="hover:text-gray-900 transition-colors">Agency pay</Link>
          </nav>

          <AuthButton />
        </div>
      </header>

      <main className="flex-1">
        <section className="max-w-5xl mx-auto px-4 sm:px-6 pt-16 pb-20 sm:pt-24 sm:pb-28 text-center">
          <p className="text-xs font-semibold uppercase tracking-wider text-blue-600 mb-4">
            Invoices &amp; time tracking
          </p>
          <h1 className="text-3xl sm:text-4xl md:text-5xl font-extrabold text-slate-900 tracking-tight max-w-2xl mx-auto leading-tight">
            Create invoices and track billable hours in one place
          </h1>
          <p className="mt-4 text-base sm:text-lg text-gray-500 max-w-xl mx-auto leading-relaxed">
            Create client invoices, log billable time or estimate your weekly take-home pay as an agency employee.
          </p>

          <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3">
            <Link
              href="/invoice"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-blue-600 text-white text-sm font-semibold shadow-md shadow-blue-200 hover:bg-blue-700 transition-colors"
            >
              <FileText className="h-4 w-4" />
              Create Invoice
            </Link>
            <Link
              href="/tracker"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-white text-gray-700 text-sm font-semibold border border-gray-200 hover:bg-gray-50 transition-colors"
            >
              <Clock className="h-4 w-4" />
              Track Time
            </Link>
            <Link href="/agency" className="w-full sm:w-auto inline-flex justify-center px-6 py-3 rounded-xl bg-white text-gray-700 text-sm font-semibold border border-gray-200 hover:bg-gray-50">Estimate agency pay</Link>
          </div>
        </section>

        <section className="border-t border-gray-100 bg-white">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 py-16 sm:py-20">
            <div className="grid sm:grid-cols-3 gap-6">
              {features.map(({ icon: Icon, title, description }) => (
                <div
                  key={title}
                  className="rounded-xl border border-gray-100 bg-[#f8fafc] p-6 text-left"
                >
                  <div className="h-9 w-9 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center mb-4">
                    <Icon className="h-4.5 w-4.5" />
                  </div>
                  <h2 className="text-sm font-bold text-slate-800 mb-2">{title}</h2>
                  <p className="text-sm text-gray-500 leading-relaxed">{description}</p>
                </div>
              ))}
            </div>

            <div className="mt-12 flex flex-wrap items-center justify-center gap-x-8 gap-y-3 text-xs text-gray-400">
              <span className="inline-flex items-center gap-1.5">
                <Palette className="h-3.5 w-3.5" />
                Custom branding
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Download className="h-3.5 w-3.5" />
                PDF export
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5" />
                Weekly summaries
              </span>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-gray-100 py-6 text-center text-xs text-gray-400">
        Invoice Generator &amp; Time Tracker
      </footer>
    </div>
  );
}
