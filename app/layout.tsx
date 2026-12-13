import '@fontsource-variable/manrope/index.css';
import type { Metadata, Viewport } from 'next';
import './globals.css';
import { AuthProvider } from '@/components/auth-provider';

export const metadata: Metadata = {
  title: {
    default: 'Invoice Generator & Time Tracker',
    template: '%s | Invoice Generator',
  },
  description: 'Create professional invoices, track billable hours, and export PDFs.',
  applicationName: 'Invoice Generator',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'Invoice Generator',
  },
  formatDetection: {
    telephone: false,
  },
  manifest: '/manifest.webmanifest',
  icons: {
    icon: [{ url: '/icons/icon-192.svg', type: 'image/svg+xml' }],
    apple: [{ url: '/icons/icon-192.svg', type: 'image/svg+xml' }],
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#2563eb' },
    { media: '(prefers-color-scheme: dark)', color: '#1e40af' },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="bg-slate-50 text-gray-900 antialiased selection:bg-blue-100 selection:text-blue-900 mobile-app-body">
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}
