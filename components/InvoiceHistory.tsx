import React from 'react';
import { receivables } from '@/lib/receivables';
import { Invoice, SavedInvoiceListItem } from '@/lib/types';
import { addPayment } from '@/lib/payments';
import { getTodayDateString, calculateInvoice } from '@/lib/utils';
import { History, Save, Trash2, Calendar, User, ArrowUpRight, FilePlus } from 'lucide-react';

interface InvoiceHistoryProps {
  currentInvoice: Invoice;
  onLoadInvoice: (id: string) => void;
  onCopy: () => void;
  onEdit: (fields: Partial<Invoice>) => void;
  onIssuedChange: (issued: boolean) => void;
  onSaveInvoice: () => void;
  onNewInvoice?: () => void;
  savedList: SavedInvoiceListItem[];
  onDeleteInvoice: (id: string) => void;
}

export function InvoiceHistory({
  currentInvoice,
  onLoadInvoice,
  onCopy, onEdit, onIssuedChange,
  onSaveInvoice,
  onNewInvoice,
  savedList,
  onDeleteInvoice,
}: InvoiceHistoryProps) {
  const { groups, statuses } = receivables(savedList);
  const [query, setQuery] = React.useState('');
  const [filter, setFilter] = React.useState('All');
  const visible = savedList.filter(row => {
    const status = statuses.get(row.id);
    return (row.to + ' ' + row.number).toLowerCase().includes(query.trim().toLowerCase()) &&
      (filter === 'All' || (filter === 'Open' ? !!status && Number(row.balanceDue) > 0 :
      filter === 'Paid' ? status === 'Paid' || status === 'Overpaid' : status?.startsWith('Overdue')));
  });
  const currentCalculations = calculateInvoice(currentInvoice);
  const catalog = savedList.filter(row => row.currencyCode === currentInvoice.currencyCode)
    .flatMap(row => row.services ?? [])
    .filter(item => item?.name?.trim() && Number.isFinite(item.rate));
  const services = Array.from(new Map(catalog.map(item => [
    JSON.stringify([item.name,item.rate,!!item.amountOnly]),item
  ])).values());
  const payments = currentInvoice.payments ?? [];
  const opening = Math.round(currentInvoice.amountPaid * 100) - payments.reduce((sum,p) => sum+p.cents,0);

  return (
    <div className="space-y-6">
      <section className="rounded-2xl bg-slate-900 p-4 text-white space-y-3">
        <h2 className="text-sm font-semibold">Issued invoices</h2>
        {groups.size === 0 && <p className="text-xs text-slate-300">Mark an invoice as issued and save it to start tracking balances. Older documents need confirmation.</p>}
        {Array.from(groups).map(([code, group]) => (
          <div key={code} className="space-y-1 break-words">
            <p className="text-xs text-slate-300">{code} · {group.open} open · {group.paid} paid</p>
            <p className="text-xl font-semibold">{(group.outstanding / 100).toFixed(2)} outstanding</p>
            <p className="text-xs text-amber-200">Includes {(group.overdue / 100).toFixed(2)} overdue</p>
          </div>
        ))}
      </section>
      {/^invoice$/i.test(currentInvoice.title.trim()) && (
        <label className="flex gap-2 items-center text-sm text-slate-700">
          <input type="checkbox" checked={!!currentInvoice.issued} onChange={e => onIssuedChange(e.target.checked)} />
          Mark as issued on save
        </label>
      )}
      <div className="space-y-2">
        {['QUOTE','INVOICE'].includes(currentInvoice.title) && (
          <button type="button" className="w-full rounded-lg bg-blue-700 text-white p-3 text-sm font-semibold" onClick={onCopy}>
            {currentInvoice.title === 'QUOTE' ? 'Create invoice from quote' : 'Duplicate as new invoice'}
          </button>
        )}
        <select aria-label="Reuse customer" value="" className="w-full min-w-0 rounded-lg bg-white border p-2 text-sm" onChange={e => {
          if (e.target.value) onEdit({ to: e.target.value, shipTo: '' });
        }}>
          <option value="">Reuse a saved customer</option>
          {Array.from(new Set(savedList.map(row => row.to).filter(name => name && name !== 'No Client Name'))).map(name =>
            <option key={name} value={name}>{name.split('\n').join(' · ')}</option>)}
        </select>
        {services.length > 0 && (
          <select aria-label="Reuse service" value="" className="w-full min-w-0 rounded-lg bg-white border p-2 text-sm" onChange={e => {
            if (!e.target.value) return;
            const service = services[Number(e.target.value)];
            const existing = currentInvoice.items.length === 1 && !currentInvoice.items[0].name && !currentInvoice.items[0].rate ? [] : currentInvoice.items;
            onEdit({ items: [...existing,{...service,id:crypto.randomUUID(),quantity:1}] });
          }}>
            <option value="">Add a saved service</option>
            {services.map((item,index) => <option key={index} value={index}>{item.name} · {currentInvoice.currencyCode} {item.rate.toFixed(2)}</option>)}
          </select>
        )}
      </div>
      {currentInvoice.title === 'INVOICE' && currentInvoice.issued && (
        <section className="space-y-2 rounded-xl border bg-white p-3 text-sm">
          <h3 className="font-semibold">Payments · {currentInvoice.currencyCode}</h3>
          {opening > 0 && currentInvoice.showAmountPaid && <p>Prior amount paid: {(opening/100).toFixed(2)}</p>}
          {payments.map((entry,i) => (
            <div key={i} className="flex justify-between gap-1">
              <span>{entry.date} · {(entry.cents/100).toFixed(2)}</span>
              <button type="button" className="text-red-700" onClick={() => {
                if (window.confirm('Remove this payment from the invoice?')) onEdit({
                  payments: payments.filter((_,index) => index !== i),
                  amountPaid: (Math.round(currentInvoice.amountPaid*100)-entry.cents)/100
                });
              }}>Remove</button>
            </div>
          ))}
          {currentCalculations.balanceDue > 0 && (
            <form key={currentInvoice.id} className="grid gap-2" onSubmit={event => {
              event.preventDefault();
              const data = new FormData(event.currentTarget);
              try {
                onEdit(addPayment(currentInvoice,Number(data.get('amount')),String(data.get('date'))));
                event.currentTarget.reset();
              } catch (error) { window.alert((error as Error).message); }
            }}>
              <input aria-label="Payment date" name="date" type="date" required defaultValue={getTodayDateString()} className="min-w-0 rounded border p-2" />
              <input aria-label="Payment amount" name="amount" type="number" min="0.01" max={currentCalculations.balanceDue} step="0.01" required placeholder="Deposit or payment" className="min-w-0 rounded border p-2" />
              <button type="submit" className="rounded-lg bg-blue-700 p-2 text-white">Add payment</button>
            </form>
          )}
          <p>Balance: {currentCalculations.balanceDue.toFixed(2)}</p>
          <p className="text-xs">Save invoice below to update history. Remove dated payments before changing currency or document type.</p>
        </section>
      )}
      <div id="history-save-section" className="p-4 bg-white rounded-xl border border-gray-100 shadow-xs space-y-3">
        <div className="flex items-center gap-2 text-sm font-semibold text-gray-700">
          <Save className="h-4 w-4 text-emerald-500" />
          <span>Save Current Invoice</span>
        </div>
        <p className="text-xs text-gray-400 leading-normal">
          Save changes to update history. Only issued invoices count toward outstanding balances.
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

        <input type="search" aria-label="Search customers or invoice numbers" placeholder="Customer or invoice number" value={query} onChange={e => setQuery(e.target.value)} className="w-full rounded-lg border p-2 text-sm" />
        <div className="flex flex-wrap gap-1">
          {['All','Open','Overdue','Paid'].map(name => <button type="button" key={name} aria-pressed={filter === name} onClick={() => setFilter(name)} className="rounded-lg px-2 py-2 text-xs bg-slate-100 text-slate-700 aria-pressed:bg-blue-700 aria-pressed:text-white">{name}</button>)}
        </div>
        {visible.length === 0 ? (
          <div className="py-6 px-4 text-center rounded-lg border border-dashed border-gray-100 bg-gray-50/50">
            <p className="text-xs text-gray-400 italic">No matching documents.</p>
          </div>
        ) : (
          <div className="space-y-2.5 max-h-[50vh] sm:max-h-[300px] overflow-y-auto pr-1">
            {visible.map((item) => {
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
                        {statuses.has(item.id) && <span className="block text-xs font-medium text-blue-700">{statuses.get(item.id)} · {item.currencyCode} {item.balanceDue?.toFixed(2)} balance</span>}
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
