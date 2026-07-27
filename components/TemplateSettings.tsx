import React, { useState } from 'react';
import { Invoice, DiscountType, TaxType } from '@/lib/types';
import { COMMON_CURRENCIES, COLOR_OPTIONS, FONT_OPTIONS, DOCUMENT_TEMPLATES, generateInvoiceNumber } from '@/lib/utils';
import { FileText, Coins, Palette, Settings, RotateCcw, FileSpreadsheet, Eye, EyeOff } from 'lucide-react';

interface TemplateSettingsProps {
  invoice: Invoice;
  onChange: (fields: Partial<Invoice>) => void;
  onReset: () => void;
  onLoadSample: () => void;
}

export function TemplateSettings({ invoice, onChange, onReset, onLoadSample }: TemplateSettingsProps) {
  const [customCurrency, setCustomCurrency] = useState(false);
  const [customSymbol, setCustomSymbol] = useState(invoice.currencySymbol);

  const handleTemplateChange = (title: string) => {
    const template = DOCUMENT_TEMPLATES.find(t => t.title === title);
    if (template) {
      // Keep everything else, but update Title, number placeholder, and labels
      const updatedLabels = { ...invoice.labels, documentTitle: template.title };
      onChange({
        title,
        number: generateInvoiceNumber(invoice.date),
        labels: updatedLabels,
      });
    }
  };

  const handleCurrencySelect = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const val = e.target.value;
    if (val === 'CUSTOM') {
      setCustomCurrency(true);
    } else {
      setCustomCurrency(false);
      const curr = COMMON_CURRENCIES.find(c => c.code === val);
      if (curr) {
        onChange({
          currencyCode: curr.code,
          currencySymbol: curr.symbol,
        });
      }
    }
  };

  const handleCustomCurrencySubmit = (symbol: string, code: string) => {
    onChange({
      currencySymbol: symbol,
      currencyCode: code.toUpperCase(),
    });
  };

  return (
    <div className="space-y-6">
      {/* Document Template Selector */}
      <div id="settings-template-type" className="p-4 bg-white rounded-xl border border-gray-100 shadow-xs space-y-3">
        <div className="flex items-center gap-2 text-sm font-semibold text-gray-700">
          <FileText className="h-4 w-4 text-blue-500" />
          <span>Document Type</span>
        </div>
        <div className="grid grid-cols-2 gap-2">
          {DOCUMENT_TEMPLATES.map((tpl) => (
            <button
              key={tpl.title}
              onClick={() => handleTemplateChange(tpl.title)}
              className={`p-2.5 text-xs font-medium rounded-lg text-left transition-all border ${
                invoice.title === tpl.title
                  ? 'border-blue-500 bg-blue-50/50 text-blue-700'
                  : 'border-gray-200 bg-white text-gray-600 hover:bg-gray-50'
              }`}
            >
              {tpl.title}
            </button>
          ))}
        </div>
      </div>

      {/* Currency, Colors, Fonts */}
      <div id="settings-design-pane" className="p-4 bg-white rounded-xl border border-gray-100 shadow-xs space-y-4">
        <div className="flex items-center gap-2 text-sm font-semibold text-gray-700">
          <Palette className="h-4 w-4 text-blue-500" />
          <span>Design & Currency</span>
        </div>

        {/* Currency select */}
        <div className="space-y-1.5">
          <label className="text-xs font-medium text-gray-500">Currency</label>
          <div className="flex gap-2">
            <select
              value={customCurrency ? 'CUSTOM' : invoice.currencyCode}
              onChange={handleCurrencySelect}
              className="flex-1 text-sm bg-gray-50 border border-gray-200 rounded-lg p-2 focus:ring-2 focus:ring-blue-100 focus:outline-none transition-all"
            >
              {COMMON_CURRENCIES.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.name}
                </option>
              ))}
              <option value="CUSTOM">Custom Currency...</option>
            </select>
          </div>

          {customCurrency && (
            <div className="flex gap-2 mt-2 p-3 bg-gray-50/50 rounded-lg border border-gray-20/50 animate-fade-in">
              <div className="flex-1">
                <label className="text-[10px] font-semibold text-gray-400 block mb-0.5">Symbol</label>
                <input
                  type="text"
                  maxLength={5}
                  value={invoice.currencySymbol}
                  onChange={(e) => handleCustomCurrencySubmit(e.target.value, invoice.currencyCode)}
                  placeholder="e.g. ₦"
                  className="w-full text-xs bg-white border border-gray-200 rounded-md p-1.5 focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
              </div>
              <div className="flex-1">
                <label className="text-[10px] font-semibold text-gray-400 block mb-0.5">Code</label>
                <input
                  type="text"
                  maxLength={3}
                  value={invoice.currencyCode}
                  onChange={(e) => handleCustomCurrencySubmit(invoice.currencySymbol, e.target.value)}
                  placeholder="e.g. NGN"
                  className="w-full text-xs bg-white border border-gray-200 rounded-md p-1.5 focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
              </div>
            </div>
          )}
        </div>

        {/* Colors Palette */}
        <div className="space-y-1.5">
          <label className="text-xs font-medium text-gray-500 block">Accent Color</label>
          <div className="flex flex-wrap gap-2">
            {COLOR_OPTIONS.map((col) => (
              <button
                key={col.value}
                onClick={() => onChange({ primaryColor: col.value })}
                title={col.name}
                style={{ backgroundColor: col.value }}
                className={`w-6 h-6 rounded-full cursor-pointer transition-all ${
                  invoice.primaryColor === col.value
                    ? 'ring-2 ring-offset-2 ring-gray-400 scale-110'
                    : 'opacity-85 hover:opacity-100 hover:scale-105'
                }`}
              />
            ))}
            {/* Custom hex color input */}
            <input
              type="color"
              value={invoice.primaryColor}
              onChange={(e) => onChange({ primaryColor: e.target.value })}
              title="Custom Hex Color"
              className="w-6 h-6 rounded-md border-0 p-0 cursor-pointer overflow-hidden opacity-90 hover:opacity-100 scale-105"
            />
          </div>
        </div>

        {/* Fonts Palette */}
        <div className="space-y-1.5">
          <label className="text-xs font-medium text-gray-500 block">Brand Typography</label>
          <div className="grid grid-cols-2 gap-1.5">
            {FONT_OPTIONS.map((f) => (
              <button
                key={f.value}
                onClick={() => onChange({ fontFamily: f.value })}
                className={`py-1.5 px-2 text-xs font-medium rounded-md border transition-all truncate ${
                  invoice.fontFamily === f.value
                    ? 'border-blue-500 bg-blue-50/20 text-blue-700'
                    : 'border-gray-100 bg-white text-gray-600 hover:bg-gray-50'
                }`}
              >
                {f.name}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Advanced Feature/Field Toggles */}
      <div id="settings-optional-fields" className="p-4 bg-white rounded-xl border border-gray-100 shadow-xs space-y-3">
        <div className="flex items-center gap-2 text-sm font-semibold text-gray-700">
          <Settings className="h-4 w-4 text-blue-500" />
          <span>Optional / Subtotal Fields</span>
        </div>
        
        <div className="space-y-2">
          {/* Shipping Address toggle */}
          <label className="flex items-center justify-between p-2 hover:bg-gray-50 rounded-lg cursor-pointer transition-all">
            <span className="text-xs font-medium text-gray-600">Include "Ship To" Area</span>
            <input
              type="checkbox"
              checked={invoice.showShipTo}
              onChange={(e) => onChange({ showShipTo: e.target.checked })}
              className="h-4 w-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500 cursor-pointer"
            />
          </label>

          {/* PO Number toggle */}
          <label className="flex items-center justify-between p-2 hover:bg-gray-50 rounded-lg cursor-pointer transition-all">
            <span className="text-xs font-medium text-gray-600">Include "PO Number" Field</span>
            <input
              type="checkbox"
              checked={invoice.showPoNumber}
              onChange={(e) => onChange({ showPoNumber: e.target.checked })}
              className="h-4 w-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500 cursor-pointer"
            />
          </label>

          {/* Discount toggle */}
          <label className="flex items-center justify-between p-2 hover:bg-gray-50 rounded-lg cursor-pointer transition-all">
            <span className="text-xs font-medium text-gray-600">Add Discount</span>
            <input
              type="checkbox"
              checked={invoice.showDiscount}
              onChange={(e) => onChange({ showDiscount: e.target.checked })}
              className="h-4 w-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500 cursor-pointer"
            />
          </label>

          {/* Tax toggle */}
          <label className="flex items-center justify-between p-2 hover:bg-gray-50 rounded-lg cursor-pointer transition-all">
            <span className="text-xs font-medium text-gray-600">Add Taxes</span>
            <input
              type="checkbox"
              checked={invoice.showTax}
              onChange={(e) => onChange({ showTax: e.target.checked })}
              className="h-4 w-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500 cursor-pointer"
            />
          </label>

          {/* Shipping fee toggle */}
          <label className="flex items-center justify-between p-2 hover:bg-gray-50 rounded-lg cursor-pointer transition-all">
            <span className="text-xs font-medium text-gray-600">Add Shipping Charge</span>
            <input
              type="checkbox"
              checked={invoice.showShipping}
              onChange={(e) => onChange({ showShipping: e.target.checked })}
              className="h-4 w-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500 cursor-pointer"
            />
          </label>

          {/* Amount Paid toggle */}
          <label className="flex items-center justify-between p-2 hover:bg-gray-50 rounded-lg cursor-pointer transition-all">
            <span className="text-xs font-medium text-gray-600">Add "Amount Paid" Adjustment</span>
            <input
              type="checkbox"
              checked={invoice.showAmountPaid}
              onChange={(e) => onChange({ showAmountPaid: e.target.checked })}
              className="h-4 w-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500 cursor-pointer"
            />
          </label>
        </div>
      </div>

      {/* Template Actions */}
      <div className="flex gap-2">
        <button
          onClick={onReset}
          className="flex-1 flex items-center justify-center gap-1.5 py-2.5 px-3 text-xs font-medium border border-gray-200 text-gray-600 rounded-lg hover:bg-gray-50 transition-all cursor-pointer"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span>Clear Form</span>
        </button>
        <button
          onClick={onLoadSample}
          className="flex-1 flex items-center justify-center gap-1.5 py-2.5 px-3 text-xs font-medium bg-gray-50 hover:bg-gray-100 text-gray-700 rounded-lg transition-all border border-gray-200 cursor-pointer"
        >
          <FileSpreadsheet className="h-3.5 w-3.5" />
          <span>Example Data</span>
        </button>
      </div>
    </div>
  );
}
