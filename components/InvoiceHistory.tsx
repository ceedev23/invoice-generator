import React from 'react';
import { Invoice, SavedInvoiceListItem } from '@/lib/types';
import { calculateInvoice } from '@/lib/utils';
import { History, Save, Trash2, Calendar, User, ArrowUpRight, FilePlus } from 'lucide-react';

interface InvoiceHistoryProps {
  currentInvoice: Invoice;
  onLoadInvoice: (id: string) => void;
  onSaveInvoice: () => void;
  onNewInvoice?: () => void;
  savedList: SavedInvoiceListItem[];
  onDeleteInvoice: (id: string) => void;
}

export function InvoiceHistory({
  currentInvoice,
  onLoadInvoice,
  onSaveInvoice,
  onNewInvoice,
  savedList,
  onDeleteInvoice,
}: InvoiceHistoryProps) {
  const currentCalculations = calculateInvoice(currentInvoice);

  return (
    <div className="space-y-6">
      {/* Quick Save Current Draft */}
      <div id="history-save-section" className="p-4 bg-white rounded-xl border border-gray-100 shadow-xs space-y-3">
        <div className="flex items-center gap-2 text-sm font-semibold text-gray-700">
          <Save className="h-4 w-4 text-emerald-500" />
          <span>Save Current Invoice</span>
        </div>
        <p className="text-xs text-gray-400 leading-normal">
          Save this document as a template or draft in your browser&apos;s local storage. This lets you reload or edit it later.
        </p>
        <button
          onClick={onSaveInvoice}
          className="w-full flex items-center justify-center gap-2 py-2.5 px-4 text-xs font-semibold bg-emerald-500 hover:bg-emerald-600 active:bg-emerald-700 text-white rounded-lg shadow-sm shadow-emerald-100 transition-all cursor-pointer"
        >
          <Save className="h-4 w-4" />
          <span>Save invoice</span>
        </button>
        {onNewInvoice && (
          <button
            type="button"
            onClick={onNewInvoice}
            className="w-full flex items-center justify-center gap-2 py-2.5 px-4 text-xs font-semibold bg-white hover:bg-blue-50 active:bg-blue-100 text-blue-700 border border-blue-200 rounded-lg transition-all cursor-pointer"
          >
            <FilePlus className="h-4 w-4" />
            <span>New blank invoice</span>
          </button>
        )}
      </div>

      {/* History List */}
      <div id="history-list-section" className="p-4 bg-white rounded-xl border border-gray-100 shadow-xs space-y-3">
        <div className="flex items-center gap-2 text-sm font-semibold text-gray-700">
          <History className="h-4 w-4 text-blue-500" />
          <span>Recent Documents ({savedList.length})</span>
        </div>

        {savedList.length === 0 ? (
          <div className="py-6 px-4 text-center rounded-lg border border-dashed border-gray-100 bg-gray-50/50">
            <p className="text-xs text-gray-400 italic">No saved invoices found in your browser history.</p>
          </div>
        ) : (
          <div className="space-y-2.5 max-h-[50vh] sm:max-h-[300px] overflow-y-auto pr-1">
            {savedList.map((item) => {
              // Extract a clean short name from the billing destination
              const clientLine = item.to.split('\n')[0] || 'Unknown Client';
              const cleanClient = clientLine.length > 22 ? clientLine.substring(0, 22) + '...' : clientLine;

              return (
                <div
                  key={item.id}
                  className="group relative p-3 bg-gray-50 hover:bg-gray-100/70 border border-gray-100 rounded-lg hover:border-gray-200 transition-all flex items-start justify-between"
                >
                  <div className="space-y-1 pr-6 flex-1 min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-bold text-gray-700 truncate block">
                        #{item.number || 'Unnamed'}
                      </span>
                      <span className="text-[10px] text-gray-400 font-medium">
                        {item.currencySymbol}
                        {item.total.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                      </span>
                    </div>

                    <div className="flex flex-col gap-0.5 text-[10px] text-gray-400">
                      <span className="flex items-center gap-1">
                        <User className="h-2.5 w-2.5 text-gray-400 shrink-0" />
                        <span className="truncate">{cleanClient}</span>
                      </span>
                      <span className="flex items-center gap-1">
                        <Calendar className="h-2.5 w-2.5 text-gray-400 shrink-0" />
                        <span>{item.date || 'No Date'}</span>
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      onClick={() => onLoadInvoice(item.id)}
                      className="p-1 px-2 text-[10px] font-bold text-blue-600 bg-blue-50 hover:bg-blue-100 rounded-md transition-all flex items-center gap-0.5 cursor-pointer"
                      title="Load this invoice"
                    >
                      <span>Load</span>
                      <ArrowUpRight className="h-3 w-3" />
                    </button>
                    <button
                      onClick={() => onDeleteInvoice(item.id)}
                      className="p-1.5 text-gray-300 hover:text-red-500 rounded hover:bg-white transition-all cursor-pointer"
                      title="Delete draft"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
