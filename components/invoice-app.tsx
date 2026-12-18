'use client';

import { copyForBilling } from '@/lib/copy-document';
import { paymentStatus } from '@/lib/payment-status';
import { useState, useEffect, useRef, useCallback } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Invoice, SavedInvoiceListItem } from '@/lib/types';
import {
  createBlankInvoice,
  calculateInvoice,
  generateInvoiceNumber,
  formatCurrency,
} from '@/lib/utils';
import {
  applyBranding,
  normalizeLoadedInvoice,
  recoverBrandingFromStorage,
  buildProfileFromInvoice,
  cacheProfileLocally,
} from '@/lib/storage';
import {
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
import { reconcileLocalDataToSupabase } from '@/lib/supabase/reconcile';
import { HOURLY_RATE_KEY } from '@/lib/invoice-from-time';
import { useAuth } from '@/components/auth-provider';
import { AUTH_SIGNED_OUT_EVENT } from '@/lib/clear-local-data';
import { InvoiceSheet } from '@/components/InvoiceSheet';
import { TemplateSettings } from '@/components/TemplateSettings';
import { InvoiceHistory } from '@/components/InvoiceHistory';
import { motion, AnimatePresence } from 'motion/react';
import { MobileNav, type MobileScreen } from '@/components/MobileNav';
import { AppSwitcher } from '@/components/AppSwitcher';
import { Download, Printer, History, Settings, HelpCircle, Sparkles, Share2, FilePlus, Save } from 'lucide-react';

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
  const profileSaveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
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
    function onSignedOut() {
      setInvoice(createBlankInvoice());
      setSavedList([]);
    }

    window.addEventListener(AUTH_SIGNED_OUT_EVENT, onSignedOut);
    return () => window.removeEventListener(AUTH_SIGNED_OUT_EVENT, onSignedOut);
  }, []);

  useEffect(() => {
    if (authLoading) return;

    let cancelled = false;

    async function load() {
      if (user) {
        try {
          await reconcileLocalDataToSupabase(user.id);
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

          if (profile) {
            cacheProfileLocally(profile);
            if (profile.hourlyRate) {
              localStorage.setItem(HOURLY_RATE_KEY, String(profile.hourlyRate));
            }
          }

          const branding = profile ?? recoverBrandingFromStorage();
          const loaded = resolveInitialInvoice(
            cloudDraftResult.invoice,
            cloudDraftResult.updatedAt,
            branding
          );
          setInvoice(loaded);
          setSavedList(cloudList);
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
    if (authLoading || !hydrated || user) return;

    function refreshFromLocalDraft(event: StorageEvent) {
      if (event.key === 'invoice_current_draft') {
        const draft = readLocalDraft().invoice;
        if (draft) setInvoice(draft);
      }
      if (event.key === 'invoice_saved_list') setSavedList(readLocalSavedList());
    }
    window.addEventListener('storage', refreshFromLocalDraft);
    return () => window.removeEventListener('storage', refreshFromLocalDraft);
  }, [authLoading, hydrated, user]);

  useEffect(() => {
    if (!hydrated || !invoice || !user) return;

    const profile = buildProfileFromInvoice(invoice);
    cacheProfileLocally(profile);

    if (profileSaveTimer.current) clearTimeout(profileSaveTimer.current);
    profileSaveTimer.current = setTimeout(() => {
      profileSaveTimer.current = null;
      upsertProfile(user.id, profile).catch((err) =>
        console.error('Failed to save profile:', err)
      );
    }, 800);

    return () => {
      if (profileSaveTimer.current) {
        clearTimeout(profileSaveTimer.current);
        profileSaveTimer.current = null;
      }
    };
  }, [invoice, hydrated, user]);

  useEffect(() => {
    if (!hydrated || !invoice) return;

    try {
      if (localStorage.getItem('invoice_current_draft') !== JSON.stringify(invoice)) writeLocalDraft(invoice);
    } catch {
      alert('Local draft storage is full or unavailable. Download your PDF before leaving.');
    }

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
    try {
      localStorage.setItem('invoice_saved_list', JSON.stringify(savedList));
    } catch {
      alert('Invoice history could not be saved in this browser.');
    }
  }, [savedList, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    if (searchParams.get('new') !== '1') {
      handledNewParam.current = false;
      return;
    }
    if (handledNewParam.current) return;

    handledNewParam.current = true;
    const previous = readLocalDraft().invoice;
    if (previous && (previous.to || previous.notes || previous.items.some(i => i.name || i.rate)) &&
        !window.confirm('Replace the open invoice with a blank one? Save your edits first if you want to keep them.')) {
      router.replace('/invoice');
      return;
    }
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
  const statusLabel = /^invoice$/i.test((invoice.title || 'Invoice').trim())
    ? paymentStatus(currentCalculations.total, currentCalculations.balanceDue, invoice.dueDate)
    : '';

  const handleInvoiceChange = (fields: Partial<Invoice>) => {
    setInvoice((prev) => {
      if (!prev) return prev;
      if (prev.payments?.length && !fields.payments &&
        (fields.amountPaid !== undefined || fields.showAmountPaid === false ||
         (fields.currencyCode && fields.currencyCode !== prev.currencyCode) ||
         (fields.title && fields.title !== prev.title))) {
        return prev;
      }
      const next = { ...prev, ...fields };
      if (fields.title && fields.title !== prev.title) next.issued = false;
      if (fields.date !== undefined && fields.date !== prev.date && prev.number === generateInvoiceNumber(prev.date)) {
        next.number = generateInvoiceNumber(fields.date);
      }
      return next;
    });
  };

  const handleCopy = () => {
    if (!invoice || !window.confirm('Create a new invoice with fresh dates and no payments? Save the current version first if you want to keep it.')) return;
    const copy = copyForBilling(invoice, savedList);
    if (draftSaveTimer.current) clearTimeout(draftSaveTimer.current);
    writeLocalDraft(copy);
    setInvoice(copy);
    setMobileScreen('invoice');
    setActiveTab('settings');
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

  const exportDocument = async (mode: 'download' | 'print' | 'share') => {
    if (isExporting) return;
    setIsExporting(true);
    try {
      const { renderInvoice } = await import('@/lib/pdf');
      await renderInvoice(invoice, mode);
    } catch (error) {
      console.error('Invoice export failed', error);
      alert('Could not export this invoice. Please try again.');
    } finally {
      setIsExporting(false);
    }
  };

  const handleSaveInvoice = async () => {
    if (!invoice || saveStatus === 'saving') return;

    setSaveStatus('saving');
    const saveId = invoice.id;
    const invoiceToSave = { ...invoice, id: saveId };
    const calculations = calculateInvoice(invoiceToSave);
    const newListItem: SavedInvoiceListItem = {
      id: saveId,
      number: invoiceToSave.number,
      to: invoiceToSave.to || 'No Client Name',
      date: invoiceToSave.date || 'No Date',
      total: calculations.total,
      issued: invoiceToSave.issued === true && /^invoice$/i.test(invoiceToSave.title.trim()),
      services: invoiceToSave.items.filter(item => item.name.trim()),
      balanceDue: calculations.balanceDue,
      dueDate: invoiceToSave.dueDate,
      currencyCode: invoiceToSave.currencyCode,
      currencySymbol: invoiceToSave.currencySymbol,
      updatedAt: new Date().toISOString(),
    };

    const filteredList = savedList.filter((item) => item.id !== saveId);
    try {
      localStorage.setItem(`invoice_full_state_${saveId}`, JSON.stringify(invoiceToSave));
      writeLocalDraft(invoiceToSave);
      const list = [newListItem, ...filteredList];
      localStorage.setItem('invoice_saved_list', JSON.stringify(list));
      setSavedList(list);
    } catch {
      setSaveStatus('idle');
      alert('Could not save this invoice. Free up browser storage or download a PDF.');
      return;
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
        onClick={() => exportDocument('download')}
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
        onClick={() => exportDocument('print')}
        className="w-full flex items-center justify-center gap-2 py-2.5 px-4 text-xs font-bold bg-slate-50 active:bg-slate-100 border border-slate-200 text-slate-700 rounded-xl transition-all cursor-pointer touch-manipulation"
      >
        <Printer className="h-4 w-4" />
        <span>Print Document</span>
      </button>
      <button
        onClick={() => exportDocument('share')}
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

    const normalized = normalizeLoadedInvoice(loaded);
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
      if (user) {
        try {
          await deleteInvoiceFromDb(user.id, id);
        } catch (err) {
          console.error('Failed to delete invoice:', err);
          alert('Could not delete invoice from the cloud. The local copy was kept.');
          return;
        }
      }
      setSavedList((prev) => prev.filter((item) => item.id !== id));
      localStorage.removeItem(`invoice_full_state_${id}`);
    }
  };

  return (
    <div className="min-h-screen bg-[#f8fafc] pb-16 lg:pb-16 workview relative selection:bg-blue-100 selection:text-blue-900 mobile-content-safe lg:mobile-content-reset">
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

      <AppSwitcher />
      <div className="worktitle no-print">
        <div>
          <h1>{invoice.title || 'Invoice'} #{invoice.number}</h1>
          <p>Select any field to edit</p>
        </div>
        <div>
          <p>{statusLabel ? statusLabel + ' · ' : ''}Balance due</p>
          <strong>{formatCurrency(currentCalculations.balanceDue, invoice.currencySymbol, invoice.currencyCode)}</strong>
        </div>
      </div>

      {/* Mobile: tabbed screens */}
      <div className="lg:hidden no-print">
        {mobileScreen === 'invoice' && (
          <div className="px-3 pt-3 space-y-3">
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
              <TemplateSettings invoice={invoice} onChange={handleInvoiceChange} onReset={handleReset} />
            </div>
          </div>
        )}

        {mobileScreen === 'drafts' && (
          <div className="px-3 pt-3 pb-4">
            <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-4">
              <h2 className="text-sm font-bold text-gray-800 mb-4 flex items-center gap-2">
                <History className="h-4 w-4 text-blue-500" />
                History ({savedList.length})
              </h2>
              <InvoiceHistory
                currentInvoice={invoice}
                onLoadInvoice={(id) => {
                  handleLoadInvoice(id);
                  setMobileScreen('invoice');
                }}
                onCopy={handleCopy} onEdit={handleInvoiceChange} onIssuedChange={(issued) => handleInvoiceChange({ issued })} onSaveInvoice={handleSaveInvoice}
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
          </div>
        )}

        <MobileNav active={mobileScreen} onChange={setMobileScreen} draftCount={savedList.length} />
      </div>

      {/* Desktop: two-column layout */}
      <main className="hidden lg:grid max-w-7xl mx-auto grid-cols-1 lg:grid-cols-12 gap-8 items-start px-0">
        <div className="lg:col-span-8 space-y-4">
          <div className="relative">
            <InvoiceSheet invoice={invoice} onChange={handleInvoiceChange} innerRef={invoiceRef} />
          </div>
        </div>

        <div className="lg:col-span-4 space-y-6 no-print">
          <div className="p-5 bg-white rounded-xl border border-gray-100 shadow-sm space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-gray-400">Invoice actions</h3>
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
                    {tab === 'settings' && 'Settings'}
                    {tab === 'history' && `Drafts (${savedList.length})`}
                    {tab === 'guide' && 'Help'}
                  </span>
                </button>
              ))}
            </div>

            <div className="p-5">
              <AnimatePresence mode="wait">
                {activeTab === 'settings' && (
                  <motion.div key="settings" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.15 }}>
                    <TemplateSettings invoice={invoice} onChange={handleInvoiceChange} onReset={handleReset} />
                  </motion.div>
                )}
                {activeTab === 'history' && (
                  <motion.div key="history" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.15 }}>
                    <InvoiceHistory
                      currentInvoice={invoice}
                      onLoadInvoice={handleLoadInvoice}
                      onCopy={handleCopy} onEdit={handleInvoiceChange} onIssuedChange={(issued) => handleInvoiceChange({ issued })} onSaveInvoice={handleSaveInvoice}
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
