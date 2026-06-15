import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Professional Invoice Generator | Free PDF Invoice Creator',
  description: 'Create, customize, and download professional invoices as PDF.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="bg-slate-50 text-gray-900 antialiased selection:bg-blue-100 selection:text-blue-900">
        {children}
      </body>
    </html>
  );
}
