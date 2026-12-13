import { Platform } from 'react-native';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { Invoice } from './types';
import { calculateInvoice, formatCurrency, formatDisplayDate, getItemLineTotal } from './utils';

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/\n/g, '<br/>');
}

export function buildInvoiceHtml(invoice: Invoice): string {
  const calc = calculateInvoice(invoice);
  const sym = escapeHtml(invoice.currencySymbol);
  const code = escapeHtml(invoice.currencyCode);
  const color = /^#[a-f0-9]{6}$/i.test(invoice.primaryColor) ? invoice.primaryColor : '#3b82f6';

  const itemRows = invoice.items
    .map(
      (item) => `
      <tr>
        <td style="padding:8px;border-bottom:1px solid #e5e7eb;">${escapeHtml(item.name)}</td>
        <td style="padding:8px;border-bottom:1px solid #e5e7eb;text-align:center;">${item.amountOnly ? '—' : item.quantity}</td>
        <td style="padding:8px;border-bottom:1px solid #e5e7eb;text-align:right;">${item.amountOnly ? '—' : formatCurrency(item.rate, sym, code)}</td>
        <td style="padding:8px;border-bottom:1px solid #e5e7eb;text-align:right;">${formatCurrency(getItemLineTotal(item), sym, code)}</td>
      </tr>`
    )
    .join('');

  const logoHtml = invoice.logo
    ? `<img src="${escapeHtml(invoice.logo)}" style="max-height:80px;max-width:200px;object-fit:contain;" crossorigin="anonymous" />`
    : '';

  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8"/>
  <style>td, div { overflow-wrap: anywhere } tr { break-inside: avoid }</style>
  <style>
    * { box-sizing: border-box; }
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; color: #1f2937; padding: 40px; font-size: 13px; margin: 0; background: #ffffff; width: 794px; }
    h1 { color: ${color}; font-size: 32px; margin: 0; text-transform: uppercase; }
    .header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 32px; }
    .label { font-size: 11px; font-weight: 600; color: #94a3b8; text-transform: uppercase; margin-bottom: 4px; }
    .grid { display: flex; gap: 40px; margin-bottom: 24px; }
    .col { flex: 1; }
    table { width: 100%; border-collapse: collapse; margin: 24px 0; }
    th { background: #1e2a3a; color: white; padding: 10px 8px; text-align: left; font-size: 12px; }
    th:nth-child(2) { text-align: center; }
    th:nth-child(3), th:nth-child(4) { text-align: right; }
    .totals { margin-left: auto; width: 280px; }
    .totals div { display: flex; justify-content: space-between; padding: 4px 0; }
    .totals .bold { font-weight: 700; border-top: 1px solid #e5e7eb; margin-top: 8px; padding-top: 8px; }
  </style>
</head>
<body>
  <div class="header">
    <div>${logoHtml}</div>
    <div style="text-align:right;">
      <h1>${escapeHtml(invoice.labels.documentTitle)}</h1>
      <div style="font-size:18px;font-weight:700;">#${escapeHtml(invoice.number)}</div>
    </div>
  </div>

  <div class="grid">
    <div class="col">
      <div class="label">${escapeHtml(invoice.labels.from)}</div>
      <div>${escapeHtml(invoice.from)}</div>
      <br/>
      <div class="label">${escapeHtml(invoice.labels.to)}</div>
      <div>${escapeHtml(invoice.to)}</div>
    </div>
    <div class="col" style="max-width:220px;">
      <div class="label">${escapeHtml(invoice.labels.date)}</div>
      <div>${escapeHtml(formatDisplayDate(invoice.date))}</div>
      ${invoice.paymentTerms ? `<br/><div class="label">${escapeHtml(invoice.labels.paymentTerms)}</div><div>${escapeHtml(invoice.paymentTerms)}</div>` : ''}
      <br/><div class="label">${escapeHtml(invoice.labels.dueDate)}</div>
      <div>${escapeHtml(formatDisplayDate(invoice.dueDate))}</div>
      ${invoice.showPoNumber && invoice.poNumber ? `<br/><div class="label">${escapeHtml(invoice.labels.poNumber)}</div><div>${escapeHtml(invoice.poNumber)}</div>` : ''}
    </div>
  </div>

  ${
    invoice.showShipTo && invoice.shipTo
      ? `<div style="margin-bottom:24px;"><div class="label">${escapeHtml(invoice.labels.shipTo)}</div><div>${escapeHtml(invoice.shipTo)}</div></div>`
      : ''
  }

  <table>
    <thead>
      <tr>
        <th>${escapeHtml(invoice.labels.itemHeader)}</th>
        <th>${escapeHtml(invoice.labels.quantityHeader)}</th>
        <th>${escapeHtml(invoice.labels.rateHeader)}</th>
        <th>${escapeHtml(invoice.labels.amountHeader)}</th>
      </tr>
    </thead>
    <tbody>${itemRows}</tbody>
  </table>

  <div style="display:flex;gap:40px;">
    <div style="flex:1;">
      ${invoice.notes ? `<div class="label">${escapeHtml(invoice.labels.notes)}</div><div>${escapeHtml(invoice.notes)}</div><br/>` : ''}
      ${invoice.terms ? `<div class="label">${escapeHtml(invoice.labels.terms)}</div><div>${escapeHtml(invoice.terms)}</div>` : ''}
    </div>
    <div class="totals">
      <div><span>${escapeHtml(invoice.labels.subtotal)}</span><span>${formatCurrency(calc.subtotal, sym, code)}</span></div>
      ${invoice.showDiscount ? `<div><span>${escapeHtml(invoice.labels.discount)}</span><span>-${formatCurrency(calc.discountAmount, sym, code)}</span></div>` : ''}
      ${invoice.showTax ? `<div><span>${escapeHtml(invoice.labels.tax)} (${invoice.taxValue}${invoice.taxType === 'percentage' ? '%' : ''})</span><span>${formatCurrency(calc.taxAmount, sym, code)}</span></div>` : ''}
      ${invoice.showShipping ? `<div><span>${escapeHtml(invoice.labels.shipping)}</span><span>${formatCurrency(invoice.shippingValue, sym, code)}</span></div>` : ''}
      <div class="bold"><span>${escapeHtml(invoice.labels.total)}</span><span>${formatCurrency(calc.total, sym, code)}</span></div>
      ${invoice.showAmountPaid ? `<div><span>${escapeHtml(invoice.labels.amountPaid)}</span><span>${formatCurrency(invoice.amountPaid, sym, code)}</span></div>` : ''}
      <div class="bold"><span>${escapeHtml(invoice.labels.balanceDue)}</span><span>${formatCurrency(calc.balanceDue, sym, code)}</span></div>
    </div>
  </div>
</body>
</html>`;
}

export async function exportInvoicePdf(invoice: Invoice): Promise<void> {
  const html = buildInvoiceHtml(invoice);
  if (Platform.OS === 'web') {
    await Print.printAsync({ html });
    return;
  }
  const canShare = await Sharing.isAvailableAsync();
  if (!canShare) {
    await Print.printAsync({html});
    return;
  }
  const { uri } = await Print.printToFileAsync({ html });
  await Sharing.shareAsync(uri, {
      mimeType: 'application/pdf',
      dialogTitle: `${invoice.labels.documentTitle} #${invoice.number}`,
      UTI: 'com.adobe.pdf',
  });
}
