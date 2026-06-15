import React, { useState, useEffect, useRef } from 'react';
import { Invoice, SavedInvoiceListItem } from './types';
import {
  createDefaultInvoice,
  createEmptyItem,
  calculateInvoice,
  DEFAULT_LABELS,
} from './utils';
import { InvoiceSheet } from './components/InvoiceSheet';
import { TemplateSettings } from './components/TemplateSettings';
import { InvoiceHistory } from './components/InvoiceHistory';
import { motion, AnimatePresence } from 'motion/react';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import {
  Download,
  Printer,
  History,
  FileCheck,
  Settings,
  HelpCircle,
  Sparkles,
  Info,
  Layers,
  ChevronRight,
  TrendingUp,
} from 'lucide-react';

// --- HELPER TO CONVERT OKLCH TO sRGB FOR HTML2CANVAS COMPATIBILITY ---
function oklchToRgb(l: number, c: number, h: number, a: number = 1): string {
  const hRad = (h * Math.PI) / 180;
  const oklabA = c * Math.cos(hRad);
  const oklabB = c * Math.sin(hRad);

  const lLms = l + 0.3963377774 * oklabA + 0.2158037573 * oklabB;
  const mLms = l - 0.1055613458 * oklabA - 0.0638541728 * oklabB;
  const sLms = l - 0.0894841775 * oklabA - 1.291485548 * oklabB;

  const lCube = lLms * lLms * lLms;
  const mCube = mLms * mLms * mLms;
  const sCube = sLms * sLms * sLms;

  const rLin = +4.0767416621 * lCube - 3.3077115913 * mCube + 0.2309699292 * sCube;
  const gLin = -1.2684380046 * lCube + 2.6097574011 * mCube - 0.3413193965 * sCube;
  const bLin = -0.0041960863 * lCube - 0.7034186147 * mCube + 1.707614701 * sCube;

  const toSrgb = (val: number) => {
    const clamped = Math.max(0, Math.min(1, val));
    return clamped <= 0.0031308
      ? clamped * 12.92
      : 1.055 * Math.pow(clamped, 1 / 2.4) - 0.055;
  };

  const r = Math.round(toSrgb(rLin) * 255);
  const g = Math.round(toSrgb(gLin) * 255);
  const b = Math.round(toSrgb(bLin) * 255);

  return a < 1 ? `rgba(${r}, ${g}, ${b}, ${a})` : `rgb(${r}, ${g}, ${b})`;
}

function sanitizeOklchString(cssText: string): string {
  return cssText.replace(/oklch\s*\(([^)]+)\)/gi, (match, contents) => {
    try {
      const parts = contents
        .trim()
        .split(/[\s,/;]+/)
        .filter((p: string) => p.length > 0);

      if (parts.length >= 3) {
        const l = parseFloat(parts[0]);
        const c = parseFloat(parts[1]);
        const h = parseFloat(parts[2]);
        let a = 1;
        if (parts.length >= 4) {
          const alphaStr = parts[3];
          if (alphaStr.endsWith('%')) {
            a = parseFloat(alphaStr) / 100;
          } else {
            a = parseFloat(alphaStr);
          }
        }

        if (!isNaN(l) && !isNaN(c) && !isNaN(h)) {
          const cleanL = parts[0].endsWith('%') ? l / 100 : l;
          const cleanC = parts[1].endsWith('%') ? c / 100 : c;
          const cleanH = h;
          return oklchToRgb(cleanL, cleanC, cleanH, a);
        }
      }
    } catch (e) {
      console.warn('Error parsing single oklch value:', match, e);
    }
    return 'rgb(120, 120, 120)';
  });
}

function sanitizeOklchInStyleSheets(): () => void {
  const backups: { sheet: CSSStyleSheet; index: number; originalCssText: string }[] = [];
  const linkBackups: { element: HTMLLinkElement; href: string; styleEl: HTMLStyleElement }[] = [];

  try {
    for (const sheet of Array.from(document.styleSheets)) {
      try {
        const rules = sheet.cssRules;
        if (!rules) continue;

        const ownerNode = sheet.ownerNode;
        if (ownerNode && ownerNode.nodeName === 'STYLE') {
          const styleEl = ownerNode as HTMLStyleElement;
          const original = styleEl.innerHTML;
          if (original.includes('oklch')) {
            const sanitized = sanitizeOklchString(original);
            styleEl.innerHTML = sanitized;
            backups.push({
              sheet: sheet as CSSStyleSheet,
              index: -1,
              originalCssText: original,
            });
          }
        } else if (ownerNode && ownerNode.nodeName === 'LINK') {
          const linkEl = ownerNode as HTMLLinkElement;
          const originalRules: string[] = [];
          let hasOklch = false;

          for (let i = 0; i < rules.length; i++) {
            const ruleCss = rules[i].cssText;
            originalRules.push(ruleCss);
            if (ruleCss.includes('oklch')) {
              hasOklch = true;
            }
          }

          if (hasOklch) {
            const fullCssText = originalRules.join('\n');
            const sanitizedCssText = sanitizeOklchString(fullCssText);

            const tempStyle = document.createElement('style');
            tempStyle.innerHTML = sanitizedCssText;
            document.head.appendChild(tempStyle);

            linkEl.disabled = true;
            linkBackups.push({
              element: linkEl,
              href: linkEl.href,
              styleEl: tempStyle,
            });
          }
        }
      } catch (e) {
        // Skip cross-origin sheets peacefully
      }
    }
  } catch (globalErr) {
    console.error('Error during stylesheet oklch sanitization:', globalErr);
  }

  return () => {
    backups.forEach((b) => {
      if (b.index === -1 && b.sheet.ownerNode) {
        (b.sheet.ownerNode as HTMLStyleElement).innerHTML = b.originalCssText;
      }
    });

    linkBackups.forEach((b) => {
      b.element.disabled = false;
      if (b.styleEl.parentNode) {
        b.styleEl.parentNode.removeChild(b.styleEl);
      }
    });
  };
}

export default function App() {
  const [invoice, setInvoice] = useState<Invoice>(() => {
    const savedDraft = localStorage.getItem('invoice_current_draft');
    if (savedDraft) {
      try {
        return JSON.parse(savedDraft);
      } catch (e) {
        // Fallback to default
      }
    }
    return createDefaultInvoice();
  });

  const [savedList, setSavedList] = useState<SavedInvoiceListItem[]>(() => {
    const saved = localStorage.getItem('invoice_saved_list');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        // Fallback to empty
      }
    }
    return [];
  });

  const [activeTab, setActiveTab] = useState<'settings' | 'history' | 'guide'>('settings');
  const [isExporting, setIsExporting] = useState(false);
  const invoiceRef = useRef<HTMLDivElement | null>(null);

  // Sync draft state to localStorage automatically on update
  useEffect(() => {
    localStorage.setItem('invoice_current_draft', JSON.stringify(invoice));
  }, [invoice]);

  // Sync index list to localStorage
  useEffect(() => {
    localStorage.setItem('invoice_saved_list', JSON.stringify(savedList));
  }, [savedList]);

  const handleInvoiceChange = (fields: Partial<Invoice>) => {
    setInvoice((prev) => ({
      ...prev,
      ...fields,
    }));
  };

  const handleReset = () => {
    if (window.confirm('Are you sure you want to clear the current invoice? All unsaved inputs will be lost.')) {
      const emptyInvoice = createDefaultInvoice();
      // Zero out common details to leave a truly clean paper sheet
      emptyInvoice.items = [createEmptyItem()];
      emptyInvoice.from = '';
      emptyInvoice.to = '';
      emptyInvoice.notes = '';
      emptyInvoice.terms = '';
      emptyInvoice.logo = null;
      emptyInvoice.number = '1';
      setInvoice(emptyInvoice);
    }
  };

  const handleLoadSample = () => {
    setInvoice(createDefaultInvoice());
  };

  // Generate and instant-download high fidelity PDF
  const handleDownloadPDF = async () => {
    setIsExporting(true);
    let restoreStyles: (() => void) | null = null;
    try {
      // Temporarily sanitize style sheets to replace oklch custom properties with safe, fallbacked RGB colors
      restoreStyles = sanitizeOklchInStyleSheets();

      // Small timeout to guarantee DOM repaint and layout flush before canvas capture
      await new Promise((resolve) => setTimeout(resolve, 150));

      const element = invoiceRef.current;
      if (!element) {
        throw new Error('Invoice container ref is null');
      }

      // Configure html2canvas for high quality export
      const canvas = await html2canvas(element, {
        scale: 2.5, // Enhances text crispness and prevents blurry PDFs
        useCORS: true,
        logging: false,
        backgroundColor: '#ffffff',
        ignoreElements: (el) => {
          return el.classList.contains('no-print');
        },
      });

      // Restore style sheets immediately after canvas capturing is done
      if (restoreStyles) {
        restoreStyles();
        restoreStyles = null;
      }

      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4',
      });

      const imgWidth = 210; // A4 page width in mm
      const pageHeight = 297; // A4 page height in mm
      const imgHeight = (canvas.height * imgWidth) / canvas.width;
      let heightLeft = imgHeight;
      let position = 0;

      // Add cover/first page
      pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
      heightLeft -= pageHeight;

      // Handle multi-page spilling automatically
      while (heightLeft >= 0) {
        position = heightLeft - imgHeight;
        pdf.addPage();
        pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
        heightLeft -= pageHeight;
      }

      const docTitle = invoice.labels.documentTitle || 'INVOICE';
      const docNo = invoice.number || '1';
      const safeFilename = `${docTitle.replace(/\s+/g, '_')}_#${docNo}`;
      
      pdf.save(`${safeFilename}.pdf`);
    } catch (err) {
      console.error('Error generating high quality PDF:', err);
      alert('Could not compile PDF. Please check your inputs and try again.');
    } finally {
      setIsExporting(false);
      // Fallback cleanup if an error occurred before canvas capture succeeded
      if (restoreStyles) {
        restoreStyles();
      }
    }
  };

  // Static browser native Printing triggers
  const handlePrint = () => {
    window.print();
  };

  // Save current invoice template to local browser index list
  const handleSaveInvoice = () => {
    const calculations = calculateInvoice(invoice);

    const newListItem: SavedInvoiceListItem = {
      id: invoice.id,
      number: invoice.number,
      to: invoice.to || 'No Client Name',
      date: invoice.date || 'No Date',
      total: calculations.total,
      currencySymbol: invoice.currencySymbol,
      updatedAt: new Date().toISOString(),
    };

    // Filter out existing matching ID, and prepend fresh copy
    const filteredList = savedList.filter((item) => item.id !== invoice.id);
    const updatedList = [newListItem, ...filteredList];

    // Store full invoice raw state under individual key to load back
    localStorage.setItem(`invoice_full_state_${invoice.id}`, JSON.stringify(invoice));
    setSavedList(updatedList);
  };

  // Load a previously saved full state
  const handleLoadInvoice = (id: string) => {
    const fullStateString = localStorage.getItem(`invoice_full_state_${id}`);
    if (fullStateString) {
      try {
        const fullInvoice = JSON.parse(fullStateString);
        setInvoice(fullInvoice);
      } catch (err) {
        alert('Could not read saved invoice details.');
      }
    } else {
      // If full state is missing but index exists, let's warn
      alert('Invoice state could not be located in local storage.');
    }
  };

  // Delete matching state completely
  const handleDeleteInvoice = (id: string) => {
    if (window.confirm('Delete this saved invoice draft? This operation cannot be undone.')) {
      setSavedList((prev) => prev.filter((item) => item.id !== id));
      localStorage.removeItem(`invoice_full_state_${id}`);
    }
  };

  // Calculate totals for quick top info bars
  const currentCalculations = calculateInvoice(invoice);

  return (
    <div className="min-h-screen bg-[#f8fafc] pb-16 pt-6 px-4 md:px-8 relative selection:bg-blue-100 selection:text-blue-900">
      
      {/* Loading Overlay */}
      {isExporting && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex flex-col items-center justify-center text-white">
          <div className="bg-slate-900 p-6 rounded-2xl shadow-xl flex flex-col items-center space-y-4 max-w-sm text-center border border-slate-800">
            <div className="relative flex h-10 w-10">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-10 w-10 bg-blue-500 items-center justify-center">
                <Download className="h-5 w-5 text-white" />
              </span>
            </div>
            <div>
              <p className="font-bold text-sm tracking-tight">Generating PDF Invoice</p>
              <p className="text-xs text-gray-400 mt-1">Rendering high-resolution vector layers and embedding styling assets...</p>
            </div>
          </div>
        </div>
      )}

      {/* Main Header / Top Action bar */}
      <header className="max-w-7xl mx-auto mb-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 no-print border-b border-gray-100 pb-5">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-blue-600 flex items-center justify-center font-extrabold text-white shadow-md shadow-blue-200">
            <span className="italic text-lg">iG</span>
          </div>
          <div>
            <h1 className="text-lg font-extrabold text-slate-800 tracking-tight flex items-center gap-1.5">
              <span>Invoice Generator</span>
              <span className="text-[10px] font-bold py-0.5 px-2 bg-blue-50 text-blue-700 rounded-md border border-blue-100/30">
                PRO
              </span>
            </h1>
            <p className="text-xs text-gray-500">
              Click any element directly on the page to customize layout labels & language!
            </p>
          </div>
        </div>

        {/* Global summary stats bar */}
        <div className="flex items-center gap-4 bg-white border border-gray-200/60 p-2.5 rounded-xl text-xs shadow-xs">
          <div className="pr-4 border-r border-gray-100">
            <span className="text-gray-400 block mb-0.5 font-medium">Draft Title</span>
            <span className="font-bold text-gray-700">{invoice.title} #{invoice.number}</span>
          </div>
          <div>
            <span className="text-gray-400 block mb-0.5 font-medium">Balance Due</span>
            <span className="font-extrabold text-gray-800">
              {invoice.currencySymbol}
              {currentCalculations.balanceDue.toLocaleString('en-US', { minimumFractionDigits: 2 })}
            </span>
          </div>
        </div>
      </header>

      {/* Primary Layout Wrapper */}
      <main className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        
        {/* Left column: Real-time Invoice Canvas Sheet (Col span 8 on big desktops) */}
        <div className="lg:col-span-8 space-y-4">
          
          {/* Quick banner indicating on-screen editability */}
          <div className="no-print bg-blue-50/50 border border-blue-100/50 rounded-xl p-3 px-4 text-xs text-blue-800 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Info className="h-4 w-4 text-blue-500 shrink-0" />
              <span>
                <strong>WYSIWYG Mode:</strong> Tap or double-click text labels to edit them (e.g. rename "Tax" or "Due Date" into Spanish or French).
              </span>
            </div>
            <button
              onClick={handleLoadSample}
              className="text-[10px] font-bold text-blue-700 hover:underline shrink-0"
            >
              Reset to Demo Data &rarr;
            </button>
          </div>

          <div className="relative">
            {/* The actual Invoice white paper component */}
            <InvoiceSheet
              invoice={invoice}
              onChange={handleInvoiceChange}
              innerRef={invoiceRef}
            />
          </div>
        </div>

        {/* Right column: Action panel & Tools (Col span 4) */}
        <div className="lg:col-span-4 space-y-6 no-print">
          
          {/* Direct Download/Export Primary Actions card */}
          <div className="p-5 bg-white rounded-xl border border-gray-100 shadow-sm space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-gray-400">Primary Actions</h3>
            
            <div className="space-y-2.5">
              <button
                onClick={handleDownloadPDF}
                className="w-full flex items-center justify-center gap-2 py-3 px-4 text-sm font-bold text-white rounded-xl shadow-lg transition-all transform hover:-translate-y-0.5 cursor-pointer"
                style={{
                  backgroundColor: invoice.primaryColor,
                  boxShadow: `0 8px 16px -4px ${invoice.primaryColor}30`,
                }}
              >
                <Download className="h-4.5 w-4.5 animate-bounce-slow" />
                <span>Download PDF Invoice</span>
              </button>

              <button
                onClick={handlePrint}
                className="w-full flex items-center justify-center gap-2 py-2.5 px-4 text-xs font-bold bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-700 rounded-xl transition-all cursor-pointer"
              >
                <Printer className="h-4 w-4" />
                <span>Print Document</span>
              </button>
            </div>
          </div>

          {/* Configuration sidebar container */}
          <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
            {/* Tab Header Selector */}
            <div className="flex border-b border-gray-100 p-1 bg-gray-50/50">
              <button
                onClick={() => setActiveTab('settings')}
                className={`flex-1 flex items-center justify-center gap-1.5 py-2.5 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                  activeTab === 'settings'
                    ? 'bg-white text-blue-600 shadow-xs border border-gray-100'
                    : 'text-gray-500 hover:text-gray-900 hover:bg-gray-100/50'
                }`}
              >
                <Settings className="h-3.5 w-3.5" />
                <span>Format Settings</span>
              </button>

              <button
                onClick={() => setActiveTab('history')}
                className={`flex-1 flex items-center justify-center gap-1.5 py-2.5 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                  activeTab === 'history'
                    ? 'bg-white text-blue-600 shadow-xs border border-gray-100'
                    : 'text-gray-500 hover:text-gray-900 hover:bg-gray-100/50'
                }`}
              >
                <History className="h-3.5 w-3.5" />
                <span>My Drafts ({savedList.length})</span>
              </button>

              <button
                onClick={() => setActiveTab('guide')}
                className={`flex-1 flex items-center justify-center gap-1.5 py-2.5 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                  activeTab === 'guide'
                    ? 'bg-white text-blue-600 shadow-xs border border-gray-100'
                    : 'text-gray-500 hover:text-gray-900 hover:bg-gray-100/50'
                }`}
              >
                <HelpCircle className="h-3.5 w-3.5" />
                <span>Guide Info</span>
              </button>
            </div>

            {/* Tab content area with transition animations */}
            <div className="p-5">
              <AnimatePresence mode="wait">
                {activeTab === 'settings' && (
                  <motion.div
                    key="settings"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    transition={{ duration: 0.15 }}
                  >
                    <TemplateSettings
                      invoice={invoice}
                      onChange={handleInvoiceChange}
                      onReset={handleReset}
                      onLoadSample={handleLoadSample}
                    />
                  </motion.div>
                )}

                {activeTab === 'history' && (
                  <motion.div
                    key="history"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    transition={{ duration: 0.15 }}
                  >
                    <InvoiceHistory
                      currentInvoice={invoice}
                      onLoadInvoice={handleLoadInvoice}
                      onSaveInvoice={handleSaveInvoice}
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
                    className="space-y-4 text-xs text-gray-600 leading-relaxed"
                  >
                    <div className="p-3.5 bg-yellow-50/50 rounded-xl border border-yellow-100/60 text-yellow-800 space-y-1.5">
                      <h4 className="font-bold flex items-center gap-1">
                        <Sparkles className="h-3.5 w-3.5 text-yellow-600" />
                        <span>Localization Secret</span>
                      </h4>
                      <p>
                        Translate your entire invoice with ease. Standard labels on the sheet page (e.g. "Bill To", "Date") can be modified by typing directly on them. Change them to "Factura", "Rechnung", or "Facture" and export as PDF!
                      </p>
                    </div>

                    <div className="space-y-2">
                      <h4 className="font-bold text-gray-700">Helpful Shortcuts & Tips</h4>
                      <ul className="list-disc pl-4 space-y-2">
                        <li>
                          <strong>Auto-Save:</strong> The current draft is automatically saved so you won't lose changes if you reload your browser tab.
                        </li>
                        <li>
                          <strong>Branded Styling:</strong> Pick colors from the color palette to apply bespoke theme accents on headers, active values, and subtotal borders.
                        </li>
                        <li>
                          <strong>Images:</strong> Click the <em>"Add Your Logo"</em> panel to embed your corporate branding assets. Custom logos are safely stored inside your browser's persistent draft storage!
                        </li>
                      </ul>
                    </div>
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
