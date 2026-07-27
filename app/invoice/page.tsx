import type { Metadata } from 'next';
import { Suspense } from 'react';
import { InvoiceApp } from '@/components/invoice-app';

export const metadata: Metadata = {
  title: 'Invoice Generator',
  description: 'Create, customize, and export professional invoices with your logo and branding.',
};

function InvoiceLoading() {
  return (
    <div className="min-h-screen bg-[#f8fafc] flex items-center justify-center">
      <div className="h-8 w-8 rounded-full border-2 border-blue-600 border-t-transparent animate-spin" />
    </div>
  );
}

export default function InvoicePage() {
  return (
    <Suspense fallback={<InvoiceLoading />}>
      <InvoiceApp />
    </Suspense>
  );
}
