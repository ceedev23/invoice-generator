import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { Alert } from 'react-native';
import { Invoice, SavedInvoiceListItem } from '../lib/types';
import {
  createDefaultInvoice,
  createEmptyItem,
  calculateInvoice,
  generateInvoiceNumber,
} from '../lib/utils';
import {
  loadDraft,
  saveDraft,
  loadSavedList,
  saveSavedList,
  loadFullInvoice,
  saveFullInvoice,
  deleteFullInvoice,
  recoverBrandingFromStorage,
  applyBranding,
  normalizeLoadedInvoice,
  saveBusinessProfile,
} from '../lib/storage';
import { exportInvoicePdf } from '../lib/pdf';

interface InvoiceContextValue {
  invoice: Invoice;
  savedList: SavedInvoiceListItem[];
  hydrated: boolean;
  isExporting: boolean;
  calculations: ReturnType<typeof calculateInvoice>;
  updateInvoice: (fields: Partial<Invoice>) => void;
  resetInvoice: () => void;
  loadSample: () => void;
  saveCurrent: () => Promise<void>;
  loadSaved: (id: string) => Promise<boolean>;
  deleteSaved: (id: string) => Promise<void>;
  downloadPdf: () => Promise<void>;
}

const InvoiceContext = createContext<InvoiceContextValue | null>(null);

export function InvoiceProvider({ children }: { children: React.ReactNode }) {
  const [invoice, setInvoice] = useState<Invoice>(createDefaultInvoice);
  const [savedList, setSavedList] = useState<SavedInvoiceListItem[]>([]);
  const [hydrated, setHydrated] = useState(false);
  const [isExporting, setIsExporting] = useState(false);

  useEffect(() => {
    (async () => {
      const [draft, list, branding] = await Promise.all([
        loadDraft(),
        loadSavedList(),
        recoverBrandingFromStorage(),
      ]);
      if (draft) {
        setInvoice(applyBranding(normalizeLoadedInvoice(draft), branding));
      } else {
        setInvoice(applyBranding(createDefaultInvoice(), branding));
      }
      setSavedList(list);
      setHydrated(true);
    })();
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    if (invoice.logo || (invoice.from && !invoice.from.startsWith('Your Company Name'))) {
      saveBusinessProfile({ logo: invoice.logo, from: invoice.from });
    }
  }, [invoice.logo, invoice.from, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    saveDraft(invoice);
  }, [invoice, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    saveSavedList(savedList);
  }, [savedList, hydrated]);

  const updateInvoice = useCallback((fields: Partial<Invoice>) => {
    setInvoice((prev) => {
      const next = { ...prev, ...fields };
      if (fields.date !== undefined && fields.date !== prev.date) {
        next.number = generateInvoiceNumber(fields.date);
      }
      return next;
    });
  }, []);

  const resetInvoice = useCallback(() => {
    Alert.alert('Clear Form', 'Are you sure? All unsaved inputs will be lost.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Clear',
        style: 'destructive',
        onPress: () => {
          setInvoice((prev) => {
            const empty = createDefaultInvoice();
            empty.items = [createEmptyItem()];
            empty.from = prev.from;
            empty.logo = prev.logo;
            empty.to = '';
            empty.notes = '';
            empty.terms = '';
            return empty;
          });
        },
      },
    ]);
  }, []);

  const loadSample = useCallback(() => {
    setInvoice(createDefaultInvoice());
  }, []);

  const saveCurrent = useCallback(async () => {
    const calc = calculateInvoice(invoice);
    const item: SavedInvoiceListItem = {
      id: invoice.id,
      number: invoice.number,
      to: invoice.to || 'No Client Name',
      date: invoice.date || 'No Date',
      total: calc.total,
      currencySymbol: invoice.currencySymbol,
      updatedAt: new Date().toISOString(),
    };
    await saveFullInvoice(invoice);
    setSavedList((prev) => [item, ...prev.filter((i) => i.id !== invoice.id)]);
  }, [invoice]);

  const loadSaved = useCallback(async (id: string) => {
    const full = await loadFullInvoice(id);
    if (full) {
      setInvoice(full);
      return true;
    }
    Alert.alert('Error', 'Could not load saved invoice.');
    return false;
  }, []);

  const deleteSaved = useCallback(async (id: string) => {
    Alert.alert('Delete Draft', 'This cannot be undone.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          setSavedList((prev) => prev.filter((i) => i.id !== id));
          await deleteFullInvoice(id);
        },
      },
    ]);
  }, []);

  const downloadPdf = useCallback(async () => {
    setIsExporting(true);
    try {
      await exportInvoicePdf(invoice);
    } catch (err) {
      console.error(err);
      Alert.alert('Export Failed', 'Could not generate PDF. Please try again.');
    } finally {
      setIsExporting(false);
    }
  }, [invoice]);

  const calculations = calculateInvoice(invoice);

  return (
    <InvoiceContext.Provider
      value={{
        invoice,
        savedList,
        hydrated,
        isExporting,
        calculations,
        updateInvoice,
        resetInvoice,
        loadSample,
        saveCurrent,
        loadSaved,
        deleteSaved,
        downloadPdf,
      }}
    >
      {children}
    </InvoiceContext.Provider>
  );
}

export function useInvoice() {
  const ctx = useContext(InvoiceContext);
  if (!ctx) throw new Error('useInvoice must be used within InvoiceProvider');
  return ctx;
}
