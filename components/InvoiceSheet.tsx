import React, { useRef } from 'react';
import { Invoice, InvoiceItem, InvoiceLabels } from '@/lib/types';
import { calculateInvoice, createEmptyItem, formatCurrency, getItemLineTotal } from '@/lib/utils';
import { AutoGrowingTextarea } from './AutoGrowingTextarea';
import { Plus, RefreshCw, Trash2, Upload, X } from 'lucide-react';

interface InvoiceSheetProps {
  invoice: Invoice;
  onChange: (fields: Partial<Invoice>) => void;
  innerRef: React.RefObject<HTMLDivElement | null>;
}

const inputClass =
  'w-full text-sm text-gray-800 bg-white border border-gray-200 rounded-md px-3 py-2 focus:outline-none focus:border-gray-300 transition-colors';
const labelClass = 'text-sm text-gray-600 mb-1 block';
const addressLabelClass =
  'text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-2 block';
const addressBoxClass =
  'w-full text-sm text-gray-700 bg-white border border-dashed border-gray-300 rounded-xl px-5 py-4 focus:outline-none focus:border-gray-400 transition-colors leading-relaxed min-h-[120px] placeholder:text-gray-300';

export function InvoiceSheet({ invoice, onChange, innerRef }: InvoiceSheetProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const calculations = calculateInvoice(invoice);

  const handleLabelChange = (key: keyof InvoiceLabels, value: string) => {
    onChange({
      labels: {
        ...invoice.labels,
        [key]: value,
      },
    });
  };

  const handleAddItem = () => {
    onChange({ items: [...invoice.items, createEmptyItem()] });
  };

  const handleAddFlatAmountItem = () => {
    onChange({ items: [...invoice.items, createEmptyItem(true)] });
  };

  const toggleItemPricingMode = (id: string) => {
    onChange({
      items: invoice.items.map((item) => {
        if (item.id !== id) return item;
        if (item.amountOnly) {
          return { ...item, amountOnly: false, quantity: 1, rate: getItemLineTotal(item) };
        }
        return { ...item, amountOnly: true, quantity: 1, rate: getItemLineTotal(item) };
      }),
    });
  };

  const handleUpdateItem = (id: string, fields: Partial<InvoiceItem>) => {
    onChange({
      items: invoice.items.map((item) => (item.id === id ? { ...item, ...fields } : item)),
    });
  };

  const handleDeleteItem = (id: string) => {
    onChange({ items: invoice.items.filter((item) => item.id !== id) });
  };

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (!['image/jpeg', 'image/png', 'image/gif'].includes(file.type) || file.size > 2 * 1024 * 1024) {
        alert('Choose a JPG, PNG or GIF up to 2 MB.');
        e.target.value = '';
        return;
      }
      const reader = new FileReader();
      reader.onerror = () => alert('Could not read the selected logo.');
      reader.onload = () => {
        onChange({ logo: reader.result as string });
      };
      reader.readAsDataURL(file);
    }
  };

  const removeLogo = () => {
    onChange({ logo: null });
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  return (
    <div
      ref={innerRef}
      className={`bg-white shadow-sm border border-gray-200 rounded-lg p-4 sm:p-8 md:p-10 max-w-4xl w-full mx-auto print:shadow-none print:border-none print:p-0 ${invoice.fontFamily}`}
      id="invoice-document-sheet"
    >
      {/* Logo + document title */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-8 items-start">
        <div>
          {invoice.logo ? (
            <div className="relative group inline-block max-w-[240px]">
              <img
                src={invoice.logo}
                alt="Uploaded Logo"
                referrerPolicy="no-referrer"
                className="max-h-24 max-w-full object-contain rounded-md"
              />
              <button
                type="button"
                onClick={removeLogo}
                className="absolute -top-2 -right-2 p-1.5 bg-red-100 border border-red-200 active:bg-red-200 text-red-700 rounded-full cursor-pointer opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity duration-200 no-print touch-manipulation"
                title="Remove Logo"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          ) : (
            <div className="no-print">
              <input
                type="file"
                ref={fileInputRef}
                accept="image/jpeg,image/png,image/gif"
                onChange={handleLogoUpload}
                className="hidden"
                id="logo-upload-input"
              />
              <label
                htmlFor="logo-upload-input"
                className="flex flex-col items-center justify-center border-2 border-dashed border-gray-200 hover:border-gray-400 bg-gray-50/50 hover:bg-gray-50 rounded-xl p-5 cursor-pointer max-w-[240px] text-center transition-all group"
              >
                <Upload className="h-5 w-5 text-gray-400 group-hover:text-emerald-500 mb-1.5 transition-colors" />
                <span className="text-[11px] font-semibold text-gray-600 block">Add Your Logo</span>
                <span className="text-[9px] text-gray-400 block mt-0.5">JPG, PNG, GIF up to 2MB</span>
              </label>
            </div>
          )}
        </div>

        <div className="text-right space-y-2 md:ml-auto md:w-full">
          <input
            type="text"
            value={invoice.labels.documentTitle}
            onChange={(e) => handleLabelChange('documentTitle', e.target.value)}
            className="text-2xl sm:text-4xl font-extrabold uppercase tracking-tight text-right bg-transparent border border-transparent hover:border-gray-200 focus:border-gray-300 focus:bg-gray-50 rounded px-2 -mr-2 w-full focus:outline-none transition-all py-1"
            title="Document type"
            style={{ color: invoice.primaryColor }}
          />
          <div className="flex items-center justify-end gap-1.5">
            <span className="text-sm font-semibold text-gray-500">#</span>
            <input
              type="text"
              value={invoice.number}
              aria-label="Document number"
              onChange={(e) => onChange({number: e.target.value})}
              className="text-lg font-bold text-gray-800 text-right bg-gray-50/50 border border-transparent rounded px-2 py-1 cursor-text tabular-nums w-40"
              title="Edit document number"
            />
          </div>
        </div>
      </div>

      {/* From, Bill To, and Dates */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-8 items-start">
        <div className="space-y-6">
          <div>
            <input
              type="text"
              value={invoice.labels.from}
              onChange={(e) => handleLabelChange('from', e.target.value)}
              className={`${addressLabelClass} bg-transparent border-none p-0 focus:outline-none`}
            />
            <AutoGrowingTextarea
              value={invoice.from}
              onChange={(e) => onChange({ from: e.target.value })}
              placeholder={'Your Company Name\n123 Business Rd\nCity, State 12345\ncontact@yourcompany.com'}
              className={addressBoxClass}
            />
          </div>

          <div>
            <input
              type="text"
              value={invoice.labels.to}
              onChange={(e) => handleLabelChange('to', e.target.value)}
              className={`${addressLabelClass} bg-transparent border-none p-0 focus:outline-none`}
            />
            <AutoGrowingTextarea
              value={invoice.to}
              onChange={(e) => onChange({ to: e.target.value })}
              placeholder={'Client Name\nClient Company\nClient Address'}
              className={addressBoxClass}
            />
          </div>
        </div>

        <div className="space-y-3 w-full md:max-w-xs md:ml-auto">
          <div>
            <input
              type="text"
              value={invoice.labels.date}
              onChange={(e) => handleLabelChange('date', e.target.value)}
              className={`${labelClass} bg-transparent border-none p-0 focus:outline-none w-auto`}
            />
            <input
              type="date"
              value={invoice.date}
              onChange={(e) => onChange({ date: e.target.value })}
              className={inputClass}
            />
          </div>
          <div>
            <input
              type="text"
              value={invoice.labels.paymentTerms}
              onChange={(e) => handleLabelChange('paymentTerms', e.target.value)}
              className={`${labelClass} bg-transparent border-none p-0 focus:outline-none w-auto`}
            />
            <input
              type="text"
              value={invoice.paymentTerms}
              onChange={(e) => onChange({ paymentTerms: e.target.value })}
              className={inputClass}
            />
          </div>
          <div>
            <input
              type="text"
              value={invoice.labels.dueDate}
              onChange={(e) => handleLabelChange('dueDate', e.target.value)}
              className={`${labelClass} bg-transparent border-none p-0 focus:outline-none w-auto`}
            />
            <input
              type="date"
              value={invoice.dueDate}
              onChange={(e) => onChange({ dueDate: e.target.value })}
              className={inputClass}
            />
          </div>
          {invoice.showPoNumber && (
            <div>
              <input
                type="text"
                value={invoice.labels.poNumber}
                onChange={(e) => handleLabelChange('poNumber', e.target.value)}
                className={`${labelClass} bg-transparent border-none p-0 focus:outline-none w-auto`}
              />
              <input
                type="text"
                value={invoice.poNumber}
                onChange={(e) => onChange({ poNumber: e.target.value })}
                className={inputClass}
              />
            </div>
          )}
        </div>
      </div>

      {invoice.showShipTo && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-10">
          <div />
          <div>
            <input
              type="text"
              value={invoice.labels.shipTo}
              onChange={(e) => handleLabelChange('shipTo', e.target.value)}
              className={`${addressLabelClass} bg-transparent border-none p-0 focus:outline-none`}
            />
            <AutoGrowingTextarea
              value={invoice.shipTo}
              onChange={(e) => onChange({ shipTo: e.target.value })}
              placeholder="(optional)"
              className={`${addressBoxClass} placeholder:text-gray-400`}
            />
          </div>
        </div>
      )}

      {/* Line items table */}
      <div className="overflow-x-auto -mx-1 px-1 mb-4">
      <table id="invoice-items-table" className="w-full min-w-[480px] text-left border-collapse">
        <thead>
          <tr className="bg-[#1e2a3a] text-white">
            <th className="py-2.5 px-3 text-sm font-semibold text-left w-[48%] rounded-tl-md">
              <input
                type="text"
                value={invoice.labels.itemHeader}
                onChange={(e) => handleLabelChange('itemHeader', e.target.value)}
                className="font-semibold text-white bg-transparent border-none focus:outline-none w-full"
              />
            </th>
            <th className="py-2.5 px-2 text-sm font-semibold text-center w-[14%]">
              <input
                type="text"
                value={invoice.labels.quantityHeader}
                onChange={(e) => handleLabelChange('quantityHeader', e.target.value)}
                className="text-center font-semibold text-white bg-transparent border-none focus:outline-none w-full"
              />
            </th>
            <th className="py-2.5 px-2 text-sm font-semibold text-right w-[18%]">
              <input
                type="text"
                value={invoice.labels.rateHeader}
                onChange={(e) => handleLabelChange('rateHeader', e.target.value)}
                className="text-right font-semibold text-white bg-transparent border-none focus:outline-none w-full"
              />
            </th>
            <th className="py-2.5 px-3 text-sm font-semibold text-right w-[20%] rounded-tr-md">
              <input
                type="text"
                value={invoice.labels.amountHeader}
                onChange={(e) => handleLabelChange('amountHeader', e.target.value)}
                className="text-right font-semibold text-white bg-transparent border-none focus:outline-none w-full"
              />
            </th>
          </tr>
        </thead>
        <tbody>
          {invoice.items.map((item) => (
            <tr key={item.id} className="group">
              <td className="py-2 pr-2 align-middle">
                <div className="border border-gray-200 rounded-md">
                  <AutoGrowingTextarea
                    value={item.name}
                    onChange={(e) => handleUpdateItem(item.id, { name: e.target.value })}
                    placeholder="Item description"
                    className="w-full text-sm text-gray-800 bg-transparent px-3 py-2 focus:outline-none"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => toggleItemPricingMode(item.id)}
                  className="mt-1 text-[10px] font-semibold text-emerald-600 hover:text-emerald-700 no-print touch-manipulation"
                >
                  {item.amountOnly ? 'Switch to qty × rate' : 'Enter total amount only'}
                </button>
              </td>
              <td className="py-2 px-2 align-middle">
                {item.amountOnly ? (
                  <span className={`${inputClass} text-center text-gray-400 block`}>—</span>
                ) : (
                  <input
                    type="number"
                    step="any"
                    value={item.quantity === 0 ? '' : item.quantity}
                    onChange={(e) => handleUpdateItem(item.id, { quantity: parseFloat(e.target.value) || 0 })}
                    className={`${inputClass} text-center`}
                  />
                )}
              </td>
              <td className="py-2 px-2 align-middle">
                {item.amountOnly ? (
                  <span className={`${inputClass} text-center text-gray-400 block`}>—</span>
                ) : (
                  <div className={`flex items-center ${inputClass}`}>
                    <span className="text-gray-500 select-none mr-1">$</span>
                    <input
                      type="number"
                      step="any"
                      value={item.rate === 0 ? '' : item.rate}
                      onChange={(e) => handleUpdateItem(item.id, { rate: parseFloat(e.target.value) || 0 })}
                      className="w-full text-right bg-transparent border-none p-0 focus:outline-none"
                    />
                  </div>
                )}
              </td>
              <td className="py-2 pl-2 pr-0 align-middle text-right text-sm text-gray-800">
                <div className="flex items-center justify-end gap-2">
                  {item.amountOnly ? (
                    <div className={`flex items-center ${inputClass} min-w-[100px]`}>
                      <span className="text-gray-500 select-none mr-1">{invoice.currencySymbol}</span>
                      <input
                        type="number"
                        step="any"
                        value={item.rate === 0 ? '' : item.rate}
                        onChange={(e) => handleUpdateItem(item.id, { rate: parseFloat(e.target.value) || 0 })}
                        className="w-full text-right bg-transparent border-none p-0 focus:outline-none"
                      />
                    </div>
                  ) : (
                    <span>
                      {formatCurrency(getItemLineTotal(item), invoice.currencySymbol, invoice.currencyCode)}
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => handleDeleteItem(item.id)}
                    className="opacity-100 sm:opacity-0 sm:group-hover:opacity-100 text-gray-400 active:text-red-500 p-1 no-print transition-opacity touch-manipulation"
                    title="Delete item"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      </div>

      <div className="no-print mb-10 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={handleAddItem}
          className="text-sm font-medium py-1.5 px-3 border border-emerald-500 text-emerald-600 rounded-md hover:bg-emerald-50 transition-colors flex items-center gap-1 cursor-pointer touch-manipulation"
        >
          <Plus className="h-4 w-4" />
          <span>Line Item</span>
        </button>
        <button
          type="button"
          onClick={handleAddFlatAmountItem}
          className="text-sm font-medium py-1.5 px-3 border border-emerald-500 text-emerald-600 rounded-md hover:bg-emerald-50 transition-colors flex items-center gap-1 cursor-pointer touch-manipulation"
        >
          <Plus className="h-4 w-4" />
          <span>Flat Amount Line</span>
        </button>
      </div>

      {/* Notes / Terms + Totals */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-10 items-start">
        <div className="space-y-6">
          <div>
            <label className={labelClass}>Notes</label>
            <AutoGrowingTextarea
              value={invoice.notes}
              onChange={(e) => onChange({ notes: e.target.value })}
              placeholder="Notes - any relevant information not already covered"
              className={`${inputClass} leading-relaxed min-h-[80px] placeholder:text-gray-400`}
            />
          </div>
          <div>
            <label className={labelClass}>Terms</label>
            <AutoGrowingTextarea
              value={invoice.terms}
              onChange={(e) => onChange({ terms: e.target.value })}
              placeholder="Terms and conditions - late fees, payment methods, delivery schedule"
              className={`${inputClass} leading-relaxed min-h-[80px] placeholder:text-gray-400`}
            />
          </div>
        </div>

        <div className="md:max-w-sm md:ml-auto md:w-full space-y-2 text-sm">
          <div className="flex justify-between items-center py-1">
            <span className="text-gray-700">Subtotal</span>
            <span className="text-gray-900">
              {formatCurrency(calculations.subtotal, invoice.currencySymbol, invoice.currencyCode)}
            </span>
          </div>

          {invoice.showTax && (
            <div className="flex justify-between items-center py-1">
              <span className="text-gray-700">Tax</span>
              <div className="flex items-center border border-gray-200 rounded-md bg-white overflow-hidden">
                <input
                  type="number"
                  step="any"
                  value={invoice.taxValue === 0 ? '' : invoice.taxValue}
                  onChange={(e) => onChange({ taxValue: parseFloat(e.target.value) || 0 })}
                  className="w-10 text-center text-sm bg-transparent border-none py-1.5 px-1 focus:outline-none"
                />
                <span className="text-gray-500 text-sm pr-1">%</span>
                <button
                  type="button"
                  onClick={() => onChange({ taxType: invoice.taxType === 'percentage' ? 'fixed' : 'percentage' })}
                  className="px-1.5 py-1.5 text-gray-400 hover:text-gray-600 no-print border-l border-gray-200"
                  title="Toggle tax type"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          )}

          {invoice.showDiscount && (
            <div className="flex justify-between items-center py-1">
              <span className="text-gray-700">Discount</span>
              <div className="flex items-center gap-2">
                <div className="flex items-center border border-gray-200 rounded-md bg-white overflow-hidden">
                  <input
                    type="number"
                    step="any"
                    value={invoice.discountValue === 0 ? '' : invoice.discountValue}
                    onChange={(e) => onChange({ discountValue: parseFloat(e.target.value) || 0 })}
                    className="w-10 text-center text-sm bg-transparent border-none py-1.5 px-1 focus:outline-none"
                  />
                  <span className="text-gray-500 text-sm px-1">
                    {invoice.discountType === 'percentage' ? '%' : '$'}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      onChange({ discountType: invoice.discountType === 'percentage' ? 'fixed' : 'percentage' })
                    }
                    className="px-1.5 py-1.5 text-gray-400 hover:text-gray-600 no-print border-l border-gray-200"
                    title="Toggle discount type"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                  </button>
                </div>
                <span className="text-gray-900">
                  -{formatCurrency(calculations.discountAmount, invoice.currencySymbol, invoice.currencyCode)}
                </span>
              </div>
            </div>
          )}

          {invoice.showShipping && (
            <div className="flex justify-between items-center py-1">
              <span className="text-gray-700">Shipping</span>
              <div className="flex items-center border border-gray-200 rounded-md bg-white overflow-hidden px-2">
                <span className="text-gray-500 text-sm">$</span>
                <input
                  type="number"
                  step="any"
                  value={invoice.shippingValue === 0 ? '' : invoice.shippingValue}
                  onChange={(e) => onChange({ shippingValue: parseFloat(e.target.value) || 0 })}
                  className="w-16 text-right text-sm bg-transparent border-none py-1.5 focus:outline-none"
                />
              </div>
            </div>
          )}

          <div className="flex items-center gap-4 no-print">
            {!invoice.showDiscount && (
              <button
                type="button"
                onClick={() => onChange({ showDiscount: true })}
                className="text-sm text-emerald-600 hover:text-emerald-700 cursor-pointer"
              >
                + Discount
              </button>
            )}
            {!invoice.showShipping && (
              <button
                type="button"
                onClick={() => onChange({ showShipping: true })}
                className="text-sm text-emerald-600 hover:text-emerald-700 cursor-pointer"
              >
                + Shipping
              </button>
            )}
          </div>

          <hr className="border-gray-200 my-2" />

          <div className="flex justify-between items-center py-1 font-semibold text-gray-900">
            <span>Total</span>
            <span>{formatCurrency(calculations.total, invoice.currencySymbol, invoice.currencyCode)}</span>
          </div>

          {invoice.showAmountPaid && (
            <div className="flex justify-between items-center py-1">
              <span className="text-gray-700">Amount Paid</span>
              <div className={`flex items-center ${inputClass} w-28 py-1.5`}>
                <span className="text-gray-500 select-none mr-1">$</span>
                <input
                  type="number"
                  step="any"
                  value={invoice.amountPaid === 0 ? '' : invoice.amountPaid}
                  onChange={(e) => onChange({ amountPaid: parseFloat(e.target.value) || 0 })}
                  placeholder="0"
                  className="w-full text-right bg-transparent border-none p-0 focus:outline-none"
                />
              </div>
            </div>
          )}

          <hr className="border-gray-200 my-2" />

          <div className="flex justify-between items-center py-1 font-semibold text-gray-900">
            <span>Balance Due</span>
            <span>{formatCurrency(calculations.balanceDue, invoice.currencySymbol, invoice.currencyCode)}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
