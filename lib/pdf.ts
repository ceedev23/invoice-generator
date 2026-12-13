import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';
import { Invoice } from '@/lib/types';
import { calculateInvoice, formatCurrency, formatDisplayDate, getItemLineTotal } from '@/lib/utils';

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

const A4_WIDTH_MM = 210;
const A4_HEIGHT_MM = 297;

function isPixelNonWhite(data: Uint8ClampedArray, index: number): boolean {
  const alpha = data[index + 3];
  if (alpha <= 10) return false;
  return data[index] < 250 || data[index + 1] < 250 || data[index + 2] < 250;
}

function trimCanvasBottomWhitespace(canvas: HTMLCanvasElement): HTMLCanvasElement {
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  const { width, height } = canvas;
  let contentBottom = 0;

  for (let y = height - 1; y >= 0; y--) {
    const row = ctx.getImageData(0, y, width, 1).data;
    for (let x = 0; x < width; x += 6) {
      if (isPixelNonWhite(row, x * 4)) {
        contentBottom = y + 1;
        break;
      }
    }
    if (contentBottom > 0) break;
  }

  if (contentBottom === 0 || contentBottom >= height) return canvas;

  const trimmed = document.createElement('canvas');
  trimmed.width = width;
  trimmed.height = contentBottom;
  trimmed.getContext('2d')?.drawImage(canvas, 0, 0, width, contentBottom, 0, 0, width, contentBottom);
  return trimmed;
}

function isCanvasRegionBlank(canvas: HTMLCanvasElement, startY: number, endY: number): boolean {
  const ctx = canvas.getContext('2d');
  if (!ctx) return true;

  const sliceStart = Math.max(0, Math.floor(startY));
  const sliceEnd = Math.min(canvas.height, Math.ceil(endY));
  const sliceHeight = sliceEnd - sliceStart;
  if (sliceHeight <= 0) return true;

  const { width } = canvas;
  const imageData = ctx.getImageData(0, sliceStart, width, sliceHeight).data;

  for (let i = 0; i < imageData.length; i += 4 * 8) {
    if (isPixelNonWhite(imageData, i)) return false;
  }

  return true;
}

export function addCanvasToPdf(pdf: jsPDF, canvas: HTMLCanvasElement): void {
  const trimmedCanvas = trimCanvasBottomWhitespace(canvas);
  const imgData = trimmedCanvas.toDataURL('image/png');
  const imgHeightMm = (trimmedCanvas.height * A4_WIDTH_MM) / trimmedCanvas.width;

  let heightLeft = imgHeightMm;
  let position = 0;
  let pageIndex = 0;

  pdf.addImage(imgData, 'PNG', 0, position, A4_WIDTH_MM, imgHeightMm);
  heightLeft -= A4_HEIGHT_MM;

  while (heightLeft > 0) {
    pageIndex += 1;
    const pageStartPx = (pageIndex * A4_HEIGHT_MM * trimmedCanvas.width) / A4_WIDTH_MM;
    const pageEndPx = Math.min(
      trimmedCanvas.height,
      ((pageIndex + 1) * A4_HEIGHT_MM * trimmedCanvas.width) / A4_WIDTH_MM
    );

    if (isCanvasRegionBlank(trimmedCanvas, pageStartPx, pageEndPx)) {
      break;
    }

    position = heightLeft - imgHeightMm;
    pdf.addPage();
    pdf.addImage(imgData, 'PNG', 0, position, A4_WIDTH_MM, imgHeightMm);
    heightLeft -= A4_HEIGHT_MM;
  }
}

function waitForImages(root: HTMLElement): Promise<void> {
  const images = Array.from(root.querySelectorAll('img'));
  if (images.length === 0) return Promise.resolve();
  return Promise.all(
    images.map(
      (img) =>
        new Promise<void>((resolve) => {
          if (img.complete) {
            resolve();
            return;
          }
          img.onload = () => resolve();
          img.onerror = () => resolve();
        })
    )
  ).then(() => undefined);
}

export async function renderInvoice(invoice: Invoice, mode: 'download' | 'print' | 'share'): Promise<void> {
  const iframe = document.createElement('iframe');
  iframe.setAttribute('aria-hidden', 'true');
  iframe.style.position = 'fixed';
  iframe.style.left = '-10000px';
  iframe.style.top = '0';
  iframe.style.width = '794px';
  iframe.style.height = '1123px';
  iframe.style.border = 'none';
  document.body.appendChild(iframe);

  const doc = iframe.contentDocument;
  if (!doc) {
    document.body.removeChild(iframe);
    throw new Error('Could not create PDF render frame');
  }

  try {
    doc.open();
    doc.write(buildInvoiceHtml(invoice));
    doc.close();
    await waitForImages(doc.body);
    await doc.fonts.ready;
    if (mode === 'print') {
      const view = iframe.contentWindow;
      if (!view) throw Error('Print window unavailable');
      view.focus();
      view.print();
      return;
    }
    const canvas = await html2canvas(doc.body, {
      scale: 2,
      useCORS: true,
      logging: false,
      backgroundColor: '#ffffff',
      width: 794,
      windowWidth: 794,
    });

    const pdf = new jsPDF({ compress: true, orientation: 'portrait', unit: 'mm', format: 'a4' });
    addCanvasToPdf(pdf, canvas);

    const docTitle = invoice.labels.documentTitle || 'INVOICE';
    const docNo = invoice.number || '1';
    const filename = `${docTitle.replace(/\s+/g, '_')}_#${docNo}.pdf`;
    if (mode === 'share') {
      const file = new File([pdf.output('blob')], filename, {type: 'application/pdf'});
      if (navigator.share && navigator.canShare?.({files: [file]})) {
        try {
          await navigator.share({title: filename, files: [file]});
          return;
        } catch (error) {
          if (error instanceof Error && error.name === 'AbortError') return;
        }
      }
      alert('File sharing is unavailable. Downloading the PDF so you can attach it.');
    }
    pdf.save(filename);
  } finally {
    document.body.removeChild(iframe);
  }
}
