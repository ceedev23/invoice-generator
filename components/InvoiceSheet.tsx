import React, { useRef } from 'react';
import { Invoice, InvoiceItem, InvoiceLabels } from '@/lib/types';
import { calculateInvoice, createEmptyItem } from '@/lib/utils';
import { AutoGrowingTextarea } from './AutoGrowingTextarea';
import { Plus, Trash2, Upload, X } from 'lucide-react';

interface InvoiceSheetProps {
  invoice: Invoice;
  onChange: (fields: Partial<Invoice>) => void;
  innerRef: React.RefObject<HTMLDivElement | null>;
}

export function InvoiceSheet({ invoice, onChange, innerRef }: InvoiceSheetProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const calculations = calculateInvoice(invoice);

  // Handle label updates dynamically
  const handleLabelChange = (key: keyof InvoiceLabels, value: string) => {
    onChange({
      labels: {
        ...invoice.labels,
        [key]: value,
      },
    });
  };

  // Add line item
  const handleAddItem = () => {
    const newItem = createEmptyItem();
    onChange({
      items: [...invoice.items, newItem],
    });
  };

  // Update line item
  const handleUpdateItem = (id: string, fields: Partial<InvoiceItem>) => {
    const updated = invoice.items.map((item) => {
      if (item.id === id) {
        return { ...item, ...fields };
      }
      return item;
    });
    onChange({ items: updated });
  };

  // Delete line item
  const handleDeleteItem = (id: string) => {
    const updated = invoice.items.filter((item) => item.id !== id);
    onChange({ items: updated });
  };

  // Keep logo image uploading base64
  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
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

  // Dynamic style bindings based on typography
  const fontClass = invoice.fontFamily;

  return (
    <div
      ref={innerRef}
      className={`bg-white shadow-xl border border-gray-100 rounded-xl p-8 md:p-12 max-w-4xl w-full mx-auto print:shadow-none print:border-none print:p-0 ${fontClass}`}
      id="invoice-document-sheet"
    >
      {/* Upper header section */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-10 items-start">
        {/* Logo container */}
        <div className="space-y-2">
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
                className="absolute -top-2 -right-2 p-1 bg-red-100 border border-red-200 hover:bg-red-200 text-red-700 rounded-full cursor-pointer opacity-0 group-hover:opacity-100 transition-opacity duration-200"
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
                accept="image/*"
                onChange={handleLogoUpload}
                className="hidden"
                id="logo-upload-input"
              />
              <label
                htmlFor="logo-upload-input"
                className="flex flex-col items-center justify-center border-2 border-dashed border-gray-200 hover:border-gray-400 bg-gray-50/50 hover:bg-gray-50 rounded-xl p-5 cursor-pointer max-w-[240px] text-center transition-all group"
              >
                <Upload className="h-5 w-5 text-gray-400 group-hover:text-blue-500 mb-1.5 transition-colors" />
                <span className="text-[11px] font-semibold text-gray-600 block">Add Your Logo</span>
                <span className="text-[9px] text-gray-400 block mt-0.5">JPG, PNG, GIF up to 2MB</span>
              </label>
            </div>
          )}
        </div>

        {/* Invoice Title & Number */}
        <div className="text-right space-y-3">
          <input
            type="text"
            value={invoice.labels.documentTitle}
            onChange={(e) => handleLabelChange('documentTitle', e.target.value)}
            className="text-4xl font-extrabold uppercase tracking-tight text-gray-800 text-right bg-transparent border border-transparent hover:border-gray-200 focus:border-gray-300 focus:bg-gray-50 rounded px-2 -mr-2 w-full focus:outline-none transition-all py-1 selection:bg-blue-100"
            title="Update header title"
            style={{ color: invoice.primaryColor }}
          />
          
          <div className="flex items-center justify-end gap-1.5">
            <span className="text-sm font-semibold text-gray-500">#</span>
            <input
              type="text"
              value={invoice.number}
              onChange={(e) => onChange({ number: e.target.value })}
              className="text-lg font-bold text-gray-800 text-right w-40 bg-transparent border border-transparent hover:border-gray-200 focus:border-gray-300 focus:bg-gray-50 rounded px-2 w-full focus:outline-none transition-all py-1"
              placeholder="1"
            />
          </div>
        </div>
      </div>

      {/* From and To addresses */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-10">
        <div className="space-y-2">
          {/* Editable Label */}
          <input
            type="text"
            value={invoice.labels.from}
            onChange={(e) => handleLabelChange('from', e.target.value)}
            className="text-xs font-bold uppercase tracking-wider text-gray-400 bg-transparent border border-transparent hover:border-gray-200 focus:border-gray-300 focus:bg-gray-50 rounded px-1 -mx-1 py-0.5 w-full focus:outline-none transition-all"
          />
          <AutoGrowingTextarea
            value={invoice.from}
            onChange={(e) => onChange({ from: e.target.value })}
            placeholder="Introduce your business name, address, contact, tax registration, etc."
            className="text-sm text-gray-700 bg-transparent hover:bg-gray-50/50 focus:bg-gray-50 p-2 border border-dashed border-gray-200 focus:border-gray-400 rounded-lg w-full transition-all leading-relaxed placeholder-gray-300"
          />
        </div>

        <div className="space-y-4">
          <div className="space-y-2">
            <input
              type="text"
              value={invoice.labels.to}
              onChange={(e) => handleLabelChange('to', e.target.value)}
              className="text-xs font-bold uppercase tracking-wider text-gray-400 bg-transparent border border-transparent hover:border-gray-200 focus:border-gray-300 focus:bg-gray-50 rounded px-1 -mx-1 py-0.5 w-full focus:outline-none transition-all"
            />
            <AutoGrowingTextarea
              value={invoice.to}
              onChange={(e) => onChange({ to: e.target.value })}
              placeholder="Who is this invoice to? Standard address and details details..."
              className="text-sm text-gray-700 bg-transparent hover:bg-gray-50/50 focus:bg-gray-50 p-2 border border-dashed border-gray-200 focus:border-gray-400 rounded-lg w-full transition-all leading-relaxed placeholder-gray-300"
            />
          </div>

          {/* Conditional Ship to address */}
          {invoice.showShipTo && (
            <div className="space-y-2 animate-fade-in mt-4">
              <input
                type="text"
                value={invoice.labels.shipTo}
                onChange={(e) => handleLabelChange('shipTo', e.target.value)}
                className="text-xs font-bold uppercase tracking-wider text-gray-400 bg-transparent border border-transparent hover:border-gray-200 focus:border-gray-300 focus:bg-gray-50 rounded px-1 -mx-1 py-0.5 w-full focus:outline-none transition-all"
              />
              <AutoGrowingTextarea
                value={invoice.shipTo}
                onChange={(e) => onChange({ shipTo: e.target.value })}
                placeholder="Where should items be shipped?"
                className="text-sm text-gray-700 bg-transparent hover:bg-gray-50/50 focus:bg-gray-50 p-2 border border-dashed border-gray-200 focus:border-gray-400 rounded-lg w-full transition-all leading-relaxed placeholder-gray-300"
              />
            </div>
          )}
        </div>
      </div>

      {/* Invoice Dates & Terms */}
      <div className="bg-gray-50/40 border border-gray-100 rounded-xl p-5 mb-10 grid grid-cols-2 sm:grid-cols-4 gap-4 print:bg-transparent print:border-none print:p-0 print:mb-6">
        <div>
          <input
            type="text"
            value={invoice.labels.date}
            onChange={(e) => handleLabelChange('date', e.target.value)}
            className="text-[10px] font-bold uppercase tracking-wider text-gray-400 bg-transparent border border-transparent hover:border-gray-200 focus:border-gray-300 focus:bg-white rounded px-1 py-0.5 w-full focus:outline-none transition-all block mb-1"
          />
          <input
            type="date"
            value={invoice.date}
            onChange={(e) => onChange({ date: e.target.value })}
            className="text-xs font-medium text-gray-800 bg-transparent focus:bg-white hover:bg-gray-100/50 p-1 rounded border-gray-200 border border-transparent focus:border-gray-300 focus:outline-none w-full transition-all cursor-pointer"
          />
        </div>

        <div>
          <input
            type="text"
            value={invoice.labels.paymentTerms}
            onChange={(e) => handleLabelChange('paymentTerms', e.target.value)}
            className="text-[10px] font-bold uppercase tracking-wider text-gray-400 bg-transparent border border-transparent hover:border-gray-200 focus:border-gray-300 focus:bg-white rounded px-1 py-0.5 w-full focus:outline-none transition-all block mb-1"
          />
          <input
            type="text"
            value={invoice.paymentTerms}
            onChange={(e) => onChange({ paymentTerms: e.target.value })}
            placeholder="e.g. Due on Receipt"
            className="text-xs font-medium text-gray-800 bg-transparent focus:bg-white hover:bg-gray-100/50 p-1 rounded border-gray-200 border border-transparent focus:border-gray-300 focus:outline-none w-full transition-all"
          />
        </div>

        <div>
          <input
            type="text"
            value={invoice.labels.dueDate}
            onChange={(e) => handleLabelChange('dueDate', e.target.value)}
            className="text-[10px] font-bold uppercase tracking-wider text-gray-400 bg-transparent border border-transparent hover:border-gray-200 focus:border-gray-300 focus:bg-white rounded px-1 py-0.5 w-full focus:outline-none transition-all block mb-1"
          />
          <input
            type="date"
            value={invoice.dueDate}
            onChange={(e) => onChange({ dueDate: e.target.value })}
            className="text-xs font-medium text-gray-800 bg-transparent focus:bg-white hover:bg-gray-100/50 p-1 rounded border-gray-200 border border-transparent focus:border-gray-300 focus:outline-none w-full transition-all cursor-pointer"
          />
        </div>

        <div>
          {invoice.showPoNumber ? (
            <div className="animate-fade-in">
              <input
                type="text"
                value={invoice.labels.poNumber}
                onChange={(e) => handleLabelChange('poNumber', e.target.value)}
                className="text-[10px] font-bold uppercase tracking-wider text-gray-400 bg-transparent border border-transparent hover:border-gray-200 focus:border-gray-300 focus:bg-white rounded px-1 py-0.5 w-full focus:outline-none transition-all block mb-1"
              />
              <input
                type="text"
                value={invoice.poNumber}
                onChange={(e) => onChange({ poNumber: e.target.value })}
                placeholder="PO-9923"
                className="text-xs font-medium text-gray-800 bg-transparent focus:bg-white hover:bg-gray-100/50 p-1 rounded border-gray-200 border border-transparent focus:border-gray-300 focus:outline-none w-full transition-all"
              />
            </div>
          ) : (
            <div className="flex items-center justify-center h-full no-print">
              <button
                type="button"
                onClick={() => onChange({ showPoNumber: true })}
                className="text-[10px] font-semibold text-gray-400 hover:text-blue-500 border border-dashed border-gray-200 hover:border-blue-200 hover:bg-blue-50/20 py-2 px-3 rounded-lg transition-all flex items-center gap-1 cursor-pointer"
              >
                <Plus className="h-3 w-3" />
                <span>Add PO Number</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Invoice Items Table */}
      <table id="invoice-items-table" className="w-full text-left mb-6 border-collapse">
        <thead>
          <tr className="bg-slate-900 text-white rounded-lg overflow-hidden">
            <th className="py-3 px-4 text-xs font-bold uppercase tracking-wider text-white rounded-l-lg w-[50%]">
              <input
                type="text"
                value={invoice.labels.itemHeader}
                onChange={(e) => handleLabelChange('itemHeader', e.target.value)}
                className="font-bold text-white bg-transparent border border-transparent focus:outline-none w-full"
              />
            </th>
            <th className="py-3 px-2 text-center text-xs font-bold uppercase tracking-wider text-white w-[15%]">
              <input
                type="text"
                value={invoice.labels.quantityHeader}
                onChange={(e) => handleLabelChange('quantityHeader', e.target.value)}
                className="text-center font-bold text-white bg-transparent border border-transparent focus:outline-none w-full"
              />
            </th>
            <th className="py-3 px-2 text-right text-xs font-bold uppercase tracking-wider text-white w-[15%]">
              <input
                type="text"
                value={invoice.labels.rateHeader}
                onChange={(e) => handleLabelChange('rateHeader', e.target.value)}
                className="text-right font-bold text-white bg-transparent border border-transparent focus:outline-none w-full"
              />
            </th>
            <th className="py-3 pr-4 pl-2 text-right text-xs font-bold uppercase tracking-wider text-white rounded-r-lg w-[16%]">
              <input
                type="text"
                value={invoice.labels.amountHeader}
                onChange={(e) => handleLabelChange('amountHeader', e.target.value)}
                className="text-right font-bold text-white bg-transparent border border-transparent focus:outline-none w-full"
              />
            </th>
            <th className="w-[4%] no-print"></th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-100">
          {invoice.items.length === 0 ? (
            <tr>
              <td colSpan={5} className="py-8 text-center text-xs text-gray-400 italic">
                No items added yet. Click "+ Add Line Item" below to initialize.
              </td>
            </tr>
          ) : (
            invoice.items.map((item) => (
              <tr key={item.id} className="group hover:bg-gray-50/20 print:hover:bg-transparent">
                <td className="py-2.5 pr-2 pl-0.5 align-middle">
                  <div className="border border-gray-200 focus-within:border-emerald-500 focus-within:ring-1 focus-within:ring-emerald-100 rounded-lg p-2 bg-white transition-all">
                    <AutoGrowingTextarea
                      value={item.name}
                      onChange={(e) => handleUpdateItem(item.id, { name: e.target.value })}
                      placeholder="Description of service or product..."
                      className="w-full text-xs text-gray-700 bg-transparent placeholder-gray-350 p-0 focus:outline-none"
                    />
                  </div>
                </td>
                <td className="py-2.5 px-2 align-middle text-xs">
                  <input
                    type="number"
                    step="any"
                    value={item.quantity === 0 ? '' : item.quantity}
                    onChange={(e) => handleUpdateItem(item.id, { quantity: parseFloat(e.target.value) || 0 })}
                    placeholder="1"
                    className="w-full text-center border border-gray-200 focus:border-emerald-500 focus:ring-1 focus:ring-emerald-100 rounded-lg p-2 bg-white focus:outline-none transition-all"
                  />
                </td>
                <td className="py-2.5 px-2 align-middle text-xs">
                  <div className="flex items-center border border-gray-200 focus-within:border-emerald-500 focus-within:ring-1 focus-within:ring-emerald-100 rounded-lg p-2 bg-white transition-all">
                    <span className="text-gray-400 select-none mr-1 font-medium">{invoice.currencySymbol}</span>
                    <input
                      type="number"
                      step="any"
                      value={item.rate === 0 ? '' : item.rate}
                      onChange={(e) => handleUpdateItem(item.id, { rate: parseFloat(e.target.value) || 0 })}
                      placeholder="0"
                      className="w-full text-right bg-transparent border-none p-0 focus:outline-none"
                    />
                  </div>
                </td>
                <td className="py-2.5 pr-4 pl-2 align-middle text-right text-xs text-slate-800 font-semibold select-none">
                  {invoice.currencySymbol === '$' && invoice.currencyCode && invoice.currencyCode !== 'USD' ? invoice.currencyCode : ''}
                  {invoice.currencySymbol}
                  {(item.quantity * item.rate).toLocaleString('en-US', {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}
                </td>
                <td className="py-2.5 text-right align-middle no-print select-none">
                  <button
                    type="button"
                    onClick={() => handleDeleteItem(item.id)}
                    className="opacity-0 group-hover:opacity-100 hover:text-red-600 text-gray-300 p-1 cursor-pointer transition-opacity"
                    title="Delete item"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>

      {/* Add Line button */}
      <div className="no-print mb-8">
        <button
          type="button"
          onClick={handleAddItem}
          className="text-xs font-extrabold py-2 px-3.5 border border-emerald-500 hover:bg-emerald-50 text-emerald-600 rounded-lg transition-all flex items-center gap-1 cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          <span>Line Item</span>
        </button>
      </div>

      {/* Total Calculations and Bottom inputs */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-start">
        {/* Notes & Terms */}
        <div className="space-y-6">
          <div className="space-y-1.5">
            <label className="text-xs font-extrabold text-gray-600 block">Notes</label>
            <AutoGrowingTextarea
              value={invoice.notes}
              onChange={(e) => onChange({ notes: e.target.value })}
              placeholder="Notes - any relevant information not already covered"
              className="text-xs text-gray-650 bg-white hover:bg-gray-50/20 focus:bg-white p-3 border border-gray-200 rounded-lg w-full transition-all leading-relaxed placeholder-gray-400 min-h-[96px]"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-extrabold text-gray-600 block">Terms</label>
            <AutoGrowingTextarea
              value={invoice.terms}
              onChange={(e) => onChange({ terms: e.target.value })}
              placeholder="Terms and conditions - late fees, payment methods, delivery schedule"
              className="text-xs text-gray-650 bg-white hover:bg-gray-50/20 focus:bg-white p-3 border border-gray-200 rounded-lg w-full transition-all leading-relaxed placeholder-gray-400 min-h-[96px]"
            />
          </div>
        </div>

        {/* Dynamic Totals Panel */}
        <div className="space-y-3 text-sm">
          {/* Subtotal */}
          <div className="flex justify-between items-center py-1">
            <span className="text-slate-500 font-medium text-xs">Subtotal</span>
            <span className="text-xs font-bold text-slate-800">
              {invoice.currencySymbol === '$' && invoice.currencyCode && invoice.currencyCode !== 'USD' ? invoice.currencyCode : ''}
              {invoice.currencySymbol}
              {calculations.subtotal.toLocaleString('en-US', { minimumFractionDigits: 2 })}
            </span>
          </div>

          {/* Discount Field */}
          {invoice.showDiscount && (
            <div className="flex justify-between items-center py-1 animate-fade-in text-xs">
              <span className="text-slate-500 font-medium">Discount</span>
              <div className="flex items-center gap-3">
                <div className="flex items-center border border-gray-200 rounded-lg bg-white overflow-hidden text-xs h-9">
                  <input
                    type="number"
                    step="any"
                    value={invoice.discountValue === 0 ? '' : invoice.discountValue}
                    onChange={(e) => onChange({ discountValue: parseFloat(e.target.value) || 0 })}
                    placeholder="0"
                    className="w-12 text-center bg-transparent border-none p-0 focus:outline-none h-full"
                  />
                  <span className="px-2 text-gray-400 select-none bg-gray-50/50 h-full flex items-center justify-center border-l border-r border-gray-100 font-medium">
                    {invoice.discountType === 'percentage' ? '%' : invoice.currencySymbol}
                  </span>
                  <button
                    type="button"
                    onClick={() => onChange({ discountType: invoice.discountType === 'percentage' ? 'fixed' : 'percentage' })}
                    className="px-2 hover:bg-gray-50 text-gray-400 hover:text-gray-650 cursor-pointer h-full flex items-center justify-center transition-colors select-none no-print"
                    title="Toggle Discount type"
                  >
                    <span className="text-sm font-semibold">⇄</span>
                  </button>
                </div>
                <span className="font-bold text-slate-800 text-right min-w-20">
                  -{invoice.currencySymbol === '$' && invoice.currencyCode && invoice.currencyCode !== 'USD' ? invoice.currencyCode : ''}
                  {invoice.currencySymbol}
                  {calculations.discountAmount.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                </span>
              </div>
            </div>
          )}

          {/* Tax Field */}
          {invoice.showTax && (
            <div className="flex justify-between items-center py-1 animate-fade-in text-xs">
              <span className="text-slate-500 font-medium">Tax</span>
              <div className="flex items-center gap-3">
                <div className="flex items-center border border-gray-200 rounded-lg bg-white overflow-hidden text-xs h-9">
                  <input
                    type="number"
                    step="any"
                    value={invoice.taxValue === 0 ? '' : invoice.taxValue}
                    onChange={(e) => onChange({ taxValue: parseFloat(e.target.value) || 0 })}
                    placeholder="0"
                    className="w-12 text-center bg-transparent border-none p-0 focus:outline-none h-full"
                  />
                  <span className="px-2 text-gray-400 select-none bg-gray-50/50 h-full flex items-center justify-center border-l border-r border-gray-100 font-medium">
                    {invoice.taxType === 'percentage' ? '%' : invoice.currencySymbol}
                  </span>
                  <button
                    type="button"
                    onClick={() => onChange({ taxType: invoice.taxType === 'percentage' ? 'fixed' : 'percentage' })}
                    className="px-2 hover:bg-gray-50 text-gray-400 hover:text-gray-650 cursor-pointer h-full flex items-center justify-center transition-colors select-none no-print"
                    title="Toggle Tax unit"
                  >
                    <span className="text-sm font-semibold">⇄</span>
                  </button>
                </div>
                <span className="font-bold text-slate-800 text-right min-w-20">
                  {invoice.currencySymbol === '$' && invoice.currencyCode && invoice.currencyCode !== 'USD' ? invoice.currencyCode : ''}
                  {invoice.currencySymbol}
                  {calculations.taxAmount.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                </span>
              </div>
            </div>
          )}

          {/* Shipping Field */}
          {invoice.showShipping && (
            <div className="flex justify-between items-center py-1 animate-fade-in text-xs">
              <span className="text-slate-500 font-medium">Shipping</span>
              <div className="flex items-center gap-3">
                <div className="flex items-center border border-gray-200 rounded-lg bg-white overflow-hidden text-xs h-9">
                  <span className="pl-2.5 pr-1.5 text-gray-400 select-none font-medium">{invoice.currencySymbol}</span>
                  <input
                    type="number"
                    step="any"
                    value={invoice.shippingValue === 0 ? '' : invoice.shippingValue}
                    onChange={(e) => onChange({ shippingValue: parseFloat(e.target.value) || 0 })}
                    placeholder="0"
                    className="w-14 text-right bg-transparent border-none p-0 pr-2 focus:outline-none h-full"
                  />
                </div>
                <span className="font-bold text-slate-800 text-right min-w-20">
                  +{invoice.currencySymbol === '$' && invoice.currencyCode && invoice.currencyCode !== 'USD' ? invoice.currencyCode : ''}
                  {invoice.currencySymbol}
                  {invoice.shippingValue.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                </span>
              </div>
            </div>
          )}

          {/* Quick interactive trigger controls directly on the canvas sheet */}
          <div className="flex items-center gap-3 pt-1 pb-1.5 no-print select-none">
            {!invoice.showDiscount && (
              <button
                type="button"
                onClick={() => onChange({ showDiscount: true })}
                className="text-xs font-bold text-emerald-600 hover:text-emerald-700 flex items-center gap-0.5 cursor-pointer"
              >
                <span>+ Discount</span>
              </button>
            )}
            {!invoice.showShipping && (
              <button
                type="button"
                onClick={() => onChange({ showShipping: true })}
                className="text-xs font-bold text-emerald-600 hover:text-emerald-700 flex items-center gap-0.5 cursor-pointer"
              >
                <span>+ Shipping</span>
              </button>
            )}
            {!invoice.showTax && (
              <button
                type="button"
                onClick={() => onChange({ showTax: true })}
                className="text-xs font-bold text-emerald-600 hover:text-emerald-700 flex items-center gap-0.5 cursor-pointer"
              >
                <span>+ Tax</span>
              </button>
            )}
          </div>

          <hr className="my-1.5 border-gray-200" />

          {/* Total Row */}
          <div className="flex justify-between items-center py-1.5 text-sm font-bold">
            <span className="text-slate-800">Total</span>
            <span className="text-sm font-extrabold text-slate-900">
              {invoice.currencySymbol === '$' && invoice.currencyCode && invoice.currencyCode !== 'USD' ? invoice.currencyCode : ''}
              {invoice.currencySymbol}
              {calculations.total.toLocaleString('en-US', { minimumFractionDigits: 2 })}
            </span>
          </div>

          {/* Amount Paid Field */}
          {invoice.showAmountPaid && (
            <div className="flex justify-between items-center py-1.5 animate-fade-in text-xs">
              <span className="text-slate-500 font-medium">Amount Paid</span>
              <div className="flex items-center border border-gray-200 rounded-lg bg-white overflow-hidden text-xs h-9 px-3 w-32 ml-auto">
                <span className="text-gray-400 select-none mr-2 font-medium">{invoice.currencySymbol}</span>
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

          <hr className="my-1.5 border-gray-200" />

          {/* Balance Due Row */}
          <div className="flex justify-between items-center py-1.5">
            <span className="text-sm font-bold text-slate-800">Balance Due</span>
            <span className="text-sm font-extrabold text-slate-900">
              {invoice.currencySymbol === '$' && invoice.currencyCode && invoice.currencyCode !== 'USD' ? invoice.currencyCode : ''}
              {invoice.currencySymbol}
              {calculations.balanceDue.toLocaleString('en-US', { minimumFractionDigits: 2 })}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
