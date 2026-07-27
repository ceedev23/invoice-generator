'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Invoice, SavedInvoiceListItem } from '@/lib/types';
import {
  createBlankInvoice,
  createDefaultInvoice,
  calculateInvoice,
  generateInvoiceNumber,
  formatCurrency,
} from '@/lib/utils';
import {
  applyBranding,
  normalizeLoadedInvoice,
  recoverBrandingFromStorage,
  saveBusinessProfile,
} from '@/lib/storage';
import {
  mergeSavedLists,
  readLocalDraft,
  readLocalInvoiceById,
  readLocalSavedList,
  resolveInitialInvoice,
  writeLocalDraft,
  withTimeout,
} from '@/lib/invoice-load';
import {
  fetchDraft,
  fetchSavedList,
  fetchInvoice,
  upsertDraft,
  saveInvoice as saveInvoiceToDb,
  deleteInvoice as deleteInvoiceFromDb,
} from '@/lib/supabase/invoices';
import { fetchProfile, upsertProfile } from '@/lib/supabase/profiles';
import { useAuth } from '@/components/auth-provider';
import { InvoiceSheet } from '@/components/InvoiceSheet';
import { TemplateSettings } from '@/components/TemplateSettings';
import { InvoiceHistory } from '@/components/InvoiceHistory';
import { motion, AnimatePresence } from 'motion/react';
import { MobileNav, type MobileScreen } from '@/components/MobileNav';
import { AppSwitcher } from '@/components/AppSwitcher';
import { Download, Printer, History, Settings, HelpCircle, Sparkles, Info, Share2, FilePlus, Save } from 'lucide-react';

export function InvoiceApp() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, loading: authLoading } = useAuth();
  const [invoice, setInvoice] = useState<Invoice | null>(null);
  const [savedList, setSavedList] = useState<SavedInvoiceListItem[]>([]);
  const [hydrated, setHydrated] = useState(false);
  const [activeTab, setActiveTab] = useState<'settings' | 'history' | 'guide'>('settings');
  const [mobileScreen, setMobileScreen] = useState<MobileScreen>('invoice');
  const [isExporting, setIsExporting] = useState(false);
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'saved'>('idle');
  const invoiceRef = useRef<HTMLDivElement | null>(null);
  const draftSaveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const invoiceForSaveRef = useRef(invoice);
  const userForSaveRef = useRef(user);
  const handledNewParam = useRef(false);
  invoiceForSaveRef.current = invoice;
  userForSaveRef.current = user;

  const loadFromLocal = useCallback(() => {
    const branding = recoverBrandingFromStorage();
    setInvoice(resolveInitialInvoice(null, null, branding));
    setSavedList(readLocalSavedList());
  }, []);

  useEffect(() => {
    if (authLoading) return;

    let cancelled = false;

    async function load() {
      if (user) {
        try {
          const [cloudDraftResult, cloudList, profile] = await withTimeout(
            Promise.all([
              fetchDraft(user.id),
              fetchSavedList(user.id),
              fetchProfile(user.id),
            ]),
            8000,
            'Invoice sync'
          );
          if (cancelled) return;

          const branding = profile ?? recoverBrandingFromStorage();
          const loaded = resolveInitialInvoice(
            cloudDraftResult.invoice,
            cloudDraftResult.updatedAt,
            branding
          );
          setInvoice(loaded);
          setSavedList(mergeSavedLists(cloudList, readLocalSavedList()));
        } catch (err) {
          console.error('Failed to load from Supabase:', err);
          if (!cancelled) loadFromLocal();
        }
      } else {
        loadFromLocal();
      }
      if (!cancelled) setHydrated(true);
    }

    setHydrated(false);
    load();
    return () => { cancelled = true; };
  }, [user, authLoading, loadFromLocal]);

  useEffect(() => {
    if (authLoading || !hydrated) return;

    function refreshFromLocalDraft() {
      const { invoice: localDraft, updatedAt: localUpdatedAt } = readLocalDraft();
      if (!localDraft) return;

      setInvoice((current) => {
        const branding = recoverBrandingFromStorage();
        const normalized = applyBranding(normalizeLoadedInvoice(localDraft), branding);
        if (!current) return normalized;

        const currentUpdatedAt = localStorage.getItem('invoice_current_draft_updated_at');
        const currentTime = currentUpdatedAt ? Date.parse(currentUpdatedAt) : 0;
        const localTime = localUpdatedAt ? Date.parse(localUpdatedAt) : 0;
        if (localTime > currentTime) return normalized;
        return current;
      });
      setSavedList((current) => mergeSavedLists(current, readLocalSavedList()));
    }

    function handleVisibility() {
      if (document.visibilityState === 'visible') refreshFromLocalDraft();
    }

    window.addEventListener('focus', refreshFromLocalDraft);
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      window.removeEventListener('focus', refreshFromLocalDraft);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [authLoading, hydrated]);

  useEffect(() => {
    if (!hydrated || !invoice) return;
    if (invoice.logo || (invoice.from && !invoice.from.startsWith('Your Company Name'))) {
      const profile = { logo: invoice.logo, from: invoice.from };
      saveBusinessProfile(profile);
      if (user) {
        upsertProfile(user.id, profile).catch((err) =>
          console.error('Failed to save profile:', err)
        );
      }
    }
  }, [invoice?.logo, invoice?.from, hydrated, invoice, user]);

  useEffect(() => {
    if (!hydrated || !invoice) return;

    writeLocalDraft(invoice);

    if (!user) return;

    if (draftSaveTimer.current) clearTimeout(draftSaveTimer.current);
    draftSaveTimer.current = setTimeout(() => {
      draftSaveTimer.current = null;
      upsertDraft(user.id, invoice).catch((err) =>
        console.error('Failed to save draft:', err)
      );
    }, 800);

    return () => {
      if (draftSaveTimer.current) {
        clearTimeout(draftSaveTimer.current);
        draftSaveTimer.current = null;
      }
    };
  }, [invoice, hydrated, user]);

  useEffect(() => {
    return () => {
      const pendingUser = userForSaveRef.current;
      const pendingInvoice = invoiceForSaveRef.current;
      if (!pendingUser || !pendingInvoice) return;
      upsertDraft(pendingUser.id, pendingInvoice).catch((err) =>
        console.error('Failed to flush draft on exit:', err)
      );
    };
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    localStorage.setItem('invoice_saved_list', JSON.stringify(savedList));
  }, [savedList, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    if (searchParams.get('new') !== '1') {
      handledNewParam.current = false;
      return;
    }
    if (handledNewParam.current) return;

    handledNewParam.current = true;
    const branding = recoverBrandingFromStorage();
    const blank = applyBranding(createBlankInvoice(), branding);
    writeLocalDraft(blank);
    setInvoice(blank);
    setMobileScreen('invoice');
    router.replace('/invoice', { scroll: false });
  }, [hydrated, searchParams, router]);

  if (!hydrated || authLoading || !invoice) {
    return (
      <div className="min-h-screen bg-[#f8fafc] flex items-center justify-center">
        <div className="h-8 w-8 rounded-full border-2 border-blue-600 border-t-transparent animate-spin" />
      </div>
    );
  }

  const currentCalculations = calculateInvoice(invoice);

  const handleInvoiceChange = (fields: Partial<Invoice>) => {
    setInvoice((prev) => {
      if (!prev) return prev;
      const next = { ...prev, ...fields };
      if (fields.date !== undefined && fields.date !== prev.date) {
        next.number = generateInvoiceNumber(fields.date);
      }
      return next;
    });
  };

  const handleReset = () => {
    if (window.confirm('Are you sure you want to clear the current invoice? All unsaved inputs will be lost.')) {
      handleNewBlankInvoice(false);
    }
  };

  const handleNewBlankInvoice = (confirmIfDirty = true) => {
    if (
      confirmIfDirty &&
      !window.confirm('Start a new blank invoice? Your current draft will be replaced (saved history is kept).')
    ) {
      return;
    }

    if (draftSaveTimer.current) {
      clearTimeout(draftSaveTimer.current);
      draftSaveTimer.current = null;
    }

    const branding = recoverBrandingFromStorage();
    const blank = applyBranding(createBlankInvoice(), branding);
    writeLocalDraft(blank);
    setInvoice(blank);
    setMobileScreen('invoice');
    setActiveTab('settings');

    if (user) {
      upsertDraft(user.id, blank).catch((err) =>
        console.error('Failed to sync blank draft:', err)
      );
    }
  };

  const handleLoadSample = () => {
    setInvoice(createDefaultInvoice());
  };

  const handleDownloadPDF = async () => {
    if (!invoice) return;
    setIsExporting(true);
    try {
      const { downloadInvoicePdf } = await import('@/lib/pdf');
      await downloadInvoicePdf(invoice);
    } catch (err) {
      console.error('Error generating PDF:', err);
      alert('Could not compile PDF. Please check your inputs and try again.');
    } finally {
      setIsExporting(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const handleShare = async () => {
    const shareData = {
      title: `${invoice.labels.documentTitle || 'Invoice'} #${invoice.number}`,
      text: `Invoice for ${invoice.to.split('\n')[0] || 'client'} — ${formatCurrency(currentCalculations.balanceDue, invoice.currencySymbol, invoice.currencyCode)} due`,
      url: window.location.href,
    };
    if (navigator.share) {
      try {
        await navigator.share(shareData);
      } catch {
        // User cancelled or share failed
      }
    } else {
      await navigator.clipboard.writeText(window.location.href);
      alert('Link copied to clipboard');
    }
  };

  const handleSaveInvoice = async () => {
    if (!invoice || saveStatus === 'saving') return;

    setSaveStatus('saving');
    const saveId =
      invoice.id === 'inv_default'
        ? `inv_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`
        : invoice.id;
    const invoiceToSave = { ...invoice, id: saveId };
    const calculations = calculateInvoice(invoiceToSave);
    const newListItem: SavedInvoiceListItem = {
      id: saveId,
      number: invoiceToSave.number,
      to: invoiceToSave.to || 'No Client Name',
      date: invoiceToSave.date || 'No Date',
      total: calculations.total,
      currencySymbol: invoiceToSave.currencySymbol,
      updatedAt: new Date().toISOString(),
    };

    const filteredList = savedList.filter((item) => item.id !== saveId);
    setSavedList([newListItem, ...filteredList]);
    localStorage.setItem(`invoice_full_state_${saveId}`, JSON.stringify(invoiceToSave));
    writeLocalDraft(invoiceToSave);
    if (saveId !== invoice.id) {
      setInvoice(invoiceToSave);
    }

    if (user) {
      try {
        await saveInvoiceToDb(user.id, invoiceToSave);
      } catch (err) {
        console.error('Failed to save invoice:', err);
        alert('Could not save invoice to the cloud. Your copy was saved on this device.');
      }
    }

    setSaveStatus('saved');
    window.setTimeout(() => setSaveStatus('idle'), 2000);
  };

  const guideContent = (
    <div className="space-y-4 text-xs text-gray-600 leading-relaxed">
      <div className="p-3.5 bg-yellow-50/50 rounded-xl border border-yellow-100/60 text-yellow-800 space-y-1.5">
        <h4 className="font-bold flex items-center gap-1">
          <Sparkles className="h-3.5 w-3.5 text-yellow-600" />
          <span>Localization Secret</span>
        </h4>
        <p>
          Translate your entire invoice with ease. Standard labels on the sheet page (e.g. &quot;Bill To&quot;, &quot;Date&quot;) can be modified by typing directly on them.
        </p>
      </div>
      <div className="space-y-2">
        <h4 className="font-bold text-gray-700">Helpful Shortcuts & Tips</h4>
        <ul className="list-disc pl-4 space-y-2">
          <li><strong>Auto-Save:</strong> The current draft is automatically saved so you won&apos;t lose changes if you reload your browser tab.</li>
          <li><strong>Branded Styling:</strong> Pick colors from the color palette to apply bespoke theme accents on headers, active values, and subtotal borders.</li>
          <li><strong>Images:</strong> Click the <em>&quot;Add Your Logo&quot;</em> panel to embed your corporate branding assets.</li>
          <li><strong>Install App:</strong> Add to your home screen from the browser menu for a full-screen app experience.</li>
        </ul>
      </div>
    </div>
  );

  const primaryActions = (
    <div className="space-y-2.5">
      <button
        type="button"
        onClick={handleDownloadPDF}
        disabled={isExporting}
        className="w-full flex items-center justify-center gap-2 py-3 px-4 text-sm font-bold text-white rounded-xl shadow-lg transition-all transform active:scale-[0.98] cursor-pointer touch-manipulation disabled:opacity-60 disabled:cursor-not-allowed disabled:active:scale-100"
        style={{
          backgroundColor: invoice.primaryColor,
          boxShadow: `0 8px 16px -4px ${invoice.primaryColor}30`,
        }}
      >
        <Download className="h-4.5 w-4.5" />
        <span>{isExporting ? 'Generating PDF…' : 'Download PDF Invoice'}</span>
      </button>
      <button
        type="button"
        onClick={() => {
          void handleSaveInvoice();
        }}
        disabled={saveStatus === 'saving'}
        className="w-full flex items-center justify-center gap-2 py-2.5 px-4 text-xs font-bold text-white bg-emerald-500 hover:bg-emerald-600 active:bg-emerald-700 disabled:opacity-60 rounded-xl shadow-sm shadow-emerald-100 transition-all cursor-pointer touch-manipulation"
      >
        <Save className="h-4 w-4" />
        <span>
          {saveStatus === 'saving'
            ? 'Saving…'
            : saveStatus === 'saved'
              ? 'Saved to history'
              : 'Save invoice'}
        </span>
      </button>
      <button
        type="button"
        onClick={() => handleNewBlankInvoice(true)}
        className="w-full flex items-center justify-center gap-2 py-2.5 px-4 text-xs font-bold bg-white active:bg-blue-50 border border-blue-200 text-blue-700 rounded-xl transition-all cursor-pointer touch-manipulation"
      >
        <FilePlus className="h-4 w-4" />
        <span>New blank invoice</span>
      </button>
      <button
        onClick={handlePrint}
        className="w-full flex items-center justify-center gap-2 py-2.5 px-4 text-xs font-bold bg-slate-50 active:bg-slate-100 border border-slate-200 text-slate-700 rounded-xl transition-all cursor-pointer touch-manipulation"
      >
        <Printer className="h-4 w-4" />
        <span>Print Document</span>
      </button>
      <button
        onClick={handleShare}
        className="lg:hidden w-full flex items-center justify-center gap-2 py-2.5 px-4 text-xs font-bold bg-blue-50 active:bg-blue-100 border border-blue-200 text-blue-700 rounded-xl transition-all cursor-pointer touch-manipulation"
      >
        <Share2 className="h-4 w-4" />
        <span>Share Invoice</span>
      </button>
    </div>
  );

  const handleLoadInvoice = async (id: string) => {
    let loaded: Invoice | null = null;

    if (user) {
      try {
        loaded = await fetchInvoice(user.id, id);
      } catch (err) {
        console.error('Failed to load invoice from cloud:', err);
      }
    }

    if (!loaded) {
      loaded = readLocalInvoiceById(id);
    }

    if (!loaded) {
      alert('Invoice could not be found.');
      return;
    }

    if (draftSaveTimer.current) {
      clearTimeout(draftSaveTimer.current);
      draftSaveTimer.current = null;
    }

    const branding = recoverBrandingFromStorage();
    const normalized = applyBranding(normalizeLoadedInvoice(loaded), branding);
    writeLocalDraft(normalized);
    setInvoice(normalized);

    if (user) {
      upsertDraft(user.id, normalized).catch((err) =>
        console.error('Failed to sync loaded draft:', err)
      );
    }
  };

  const handleDeleteInvoice = async (id: string) => {
    if (window.confirm('Delete this saved invoice draft? This operation cannot be undone.')) {
      setSavedList((prev) => prev.filter((item) => item.id !== id));
      if (user) {
        try {
          await deleteInvoiceFromDb(user.id, id);
        } catch (err) {
          console.error('Failed to delete invoice:', err);
          alert('Could not delete invoice from the cloud.');
        }
      } else {
        localStorage.removeItem(`invoice_full_state_${id}`);
      }
    }
  };

  return (
    <div className="min-h-screen bg-[#f8fafc] pb-16 lg:pb-16 pt-0 lg:pt-6 px-0 lg:px-8 relative selection:bg-blue-100 selection:text-blue-900 mobile-content-safe lg:mobile-content-reset">
      {isExporting && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex flex-col items-center justify-center text-white">
          <div className="bg-slate-900 p-6 rounded-2xl shadow-xl flex flex-col items-center space-y-4 max-w-sm text-center border border-slate-800 mx-4">
            <div className="relative flex h-10 w-10">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-10 w-10 bg-blue-500 items-center justify-center">
                <Download className="h-5 w-5 text-white" />
              </span>
            </div>
            <div>
              <p className="font-bold text-sm tracking-tight">Generating PDF Invoice</p>
              <p className="text-xs text-gray-400 mt-1">Rendering high-resolution layers...</p>
            </div>
          </div>
        </div>
      )}

      {/* Mobile header */}
      <header className="lg:hidden sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-gray-100 no-print mobile-header-safe">
        <div className="flex items-center justify-between px-4 py-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="h-9 w-9 rounded-xl bg-blue-600 flex items-center justify-center font-extrabold text-white shadow-md shadow-blue-200 shrink-0">
              <span className="italic text-base">iG</span>
            </div>
            <div className="min-w-0">
              <h1 className="text-sm font-extrabold text-slate-800 tracking-tight truncate">
                {invoice.title} #{invoice.number}
              </h1>
              <p className="text-[10px] text-gray-500 truncate">Tap fields to edit</p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0 pl-3">
            <div className="text-right">
              <span className="text-[10px] text-gray-400 block font-medium">Balance Due</span>
              <span className="font-extrabold text-sm text-gray-800">
                {formatCurrency(currentCalculations.balanceDue, invoice.currencySymbol, invoice.currencyCode)}
              </span>
            </div>
            <AppSwitcher />
          </div>
        </div>
      </header>

      {/* Desktop header */}
      <header className="hidden lg:flex max-w-7xl mx-auto mb-6 flex-col sm:flex-row sm:items-center sm:justify-between gap-4 no-print border-b border-gray-100 pb-5 px-0">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-blue-600 flex items-center justify-center font-extrabold text-white shadow-md shadow-blue-200">
            <span className="italic text-lg">iG</span>
          </div>
          <div>
            <h1 className="text-lg font-extrabold text-slate-800 tracking-tight flex items-center gap-1.5">
              <span>Invoice Generator</span>
              <span className="text-[10px] font-bold py-0.5 px-2 bg-blue-50 text-blue-700 rounded-md border border-blue-100/30">PRO</span>
            </h1>
            <p className="text-xs text-gray-500">Click any element directly on the page to customize layout labels & language!</p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <AppSwitcher />
          <div className="flex items-center gap-4 bg-white border border-gray-200/60 p-2.5 rounded-xl text-xs shadow-xs">
          <div className="pr-4 border-r border-gray-100">
            <span className="text-gray-400 block mb-0.5 font-medium">Draft Title</span>
            <span className="font-bold text-gray-700">{invoice.title} #{invoice.number}</span>
          </div>
          <div>
            <span className="text-gray-400 block mb-0.5 font-medium">Balance Due</span>
            <span className="font-extrabold text-gray-800">
              {formatCurrency(currentCalculations.balanceDue, invoice.currencySymbol, invoice.currencyCode)}
            </span>
          </div>
          </div>
        </div>
      </header>

      {/* Mobile: tabbed screens */}
      <div className="lg:hidden no-print">
        {mobileScreen === 'invoice' && (
          <div className="px-3 pt-3 space-y-3">
            <div className="bg-blue-50/50 border border-blue-100/50 rounded-xl p-3 text-xs text-blue-800 flex items-start gap-2">
              <Info className="h-4 w-4 text-blue-500 shrink-0 mt-0.5" />
              <span>
                <strong>WYSIWYG:</strong> Tap any label or field to edit it directly on the invoice.
              </span>
            </div>
            <InvoiceSheet invoice={invoice} onChange={handleInvoiceChange} innerRef={invoiceRef} />
            <div className="p-4 bg-white rounded-xl border border-gray-100 shadow-sm">
              <h3 className="text-xs font-bold uppercase tracking-wider text-gray-400 mb-3">Export</h3>
              {primaryActions}
            </div>
          </div>
        )}

        {mobileScreen === 'settings' && (
          <div className="px-3 pt-3 pb-4">
            <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-4">
              <h2 className="text-sm font-bold text-gray-800 mb-4 flex items-center gap-2">
                <Settings className="h-4 w-4 text-blue-500" />
                Format Settings
              </h2>
              <TemplateSettings invoice={invoice} onChange={handleInvoiceChange} onReset={handleReset} onLoadSample={handleLoadSample} />
            </div>
          </div>
        )}

        {mobileScreen === 'drafts' && (
          <div className="px-3 pt-3 pb-4">
            <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-4">
              <h2 className="text-sm font-bold text-gray-800 mb-4 flex items-center gap-2">
                <History className="h-4 w-4 text-blue-500" />
                My Drafts ({savedList.length})
              </h2>
              <InvoiceHistory
                currentInvoice={invoice}
                onLoadInvoice={(id) => {
                  handleLoadInvoice(id);
                  setMobileScreen('invoice');
                }}
                onSaveInvoice={handleSaveInvoice}
                onNewInvoice={() => handleNewBlankInvoice(true)}
                savedList={savedList}
                onDeleteInvoice={handleDeleteInvoice}
              />
            </div>
          </div>
        )}

        {mobileScreen === 'more' && (
          <div className="px-3 pt-3 pb-4 space-y-4">
            <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-4">
              <h2 className="text-sm font-bold text-gray-800 mb-4 flex items-center gap-2">
                <HelpCircle className="h-4 w-4 text-blue-500" />
                Guide & Tips
              </h2>
              {guideContent}
            </div>
            <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-4">
              <button
                onClick={handleLoadSample}
                className="w-full py-2.5 text-xs font-bold text-blue-700 bg-blue-50 active:bg-blue-100 rounded-xl border border-blue-100 touch-manipulation"
              >
                Reset to Demo Data
              </button>
            </div>
          </div>
        )}

        <MobileNav active={mobileScreen} onChange={setMobileScreen} draftCount={savedList.length} />
      </div>

      {/* Desktop: two-column layout */}
      <main className="hidden lg:grid max-w-7xl mx-auto grid-cols-1 lg:grid-cols-12 gap-8 items-start px-0">
        <div className="lg:col-span-8 space-y-4">
          <div className="no-print bg-blue-50/50 border border-blue-100/50 rounded-xl p-3 px-4 text-xs text-blue-800 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Info className="h-4 w-4 text-blue-500 shrink-0" />
              <span>
                <strong>WYSIWYG Mode:</strong> Tap or double-click text labels to edit them (e.g. rename &quot;Tax&quot; or &quot;Due Date&quot; into Spanish or French).
              </span>
            </div>
            <button onClick={handleLoadSample} className="text-[10px] font-bold text-blue-700 hover:underline shrink-0">
              Reset to Demo Data &rarr;
            </button>
          </div>

          <div className="relative">
            <InvoiceSheet invoice={invoice} onChange={handleInvoiceChange} innerRef={invoiceRef} />
          </div>
        </div>

        <div className="lg:col-span-4 space-y-6 no-print">
          <div className="p-5 bg-white rounded-xl border border-gray-100 shadow-sm space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-gray-400">Primary Actions</h3>
            {primaryActions}
          </div>

          <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
            <div className="flex border-b border-gray-100 p-1 bg-gray-50/50">
              {(['settings', 'history', 'guide'] as const).map((tab) => (
                <button
                  key={tab}
                  onClick={() => setActiveTab(tab)}
                  className={`flex-1 flex items-center justify-center gap-1.5 py-2.5 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                    activeTab === tab
                      ? 'bg-white text-blue-600 shadow-xs border border-gray-100'
                      : 'text-gray-500 hover:text-gray-900 hover:bg-gray-100/50'
                  }`}
                >
                  {tab === 'settings' && <Settings className="h-3.5 w-3.5" />}
                  {tab === 'history' && <History className="h-3.5 w-3.5" />}
                  {tab === 'guide' && <HelpCircle className="h-3.5 w-3.5" />}
                  <span>
                    {tab === 'settings' && 'Format Settings'}
                    {tab === 'history' && `My Drafts (${savedList.length})`}
                    {tab === 'guide' && 'Guide Info'}
                  </span>
                </button>
              ))}
            </div>

            <div className="p-5">
              <AnimatePresence mode="wait">
                {activeTab === 'settings' && (
                  <motion.div key="settings" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.15 }}>
                    <TemplateSettings invoice={invoice} onChange={handleInvoiceChange} onReset={handleReset} onLoadSample={handleLoadSample} />
                  </motion.div>
                )}
                {activeTab === 'history' && (
                  <motion.div key="history" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.15 }}>
                    <InvoiceHistory
                      currentInvoice={invoice}
                      onLoadInvoice={handleLoadInvoice}
                      onSaveInvoice={handleSaveInvoice}
                      onNewInvoice={() => handleNewBlankInvoice(true)}
                      savedList={savedList}
                      onDeleteInvoice={handleDeleteInvoice}
                    />
                  </motion.div>
                )}
                {activeTab === 'guide' && (
                  <motion.div
                    key="guide"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    transition={{ duration: 0.15 }}
                  >
                    {guideContent}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
