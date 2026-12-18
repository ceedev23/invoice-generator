import test from 'node:test';
import assert from 'node:assert/strict';
import { receivables } from '../lib/receivables.ts';
const row = { id:'a', issued:true, currencyCode:'CAD', total:100, balanceDue:60.32, dueDate:'2026-12-17' };
const today = new Date(2026,11,18,12);
test('counts only unpaid portion once and keeps currencies separate', () => {
 const { groups } = receivables([row,row,{ ...row,id:'b',currencyCode:'USD',dueDate:'2026-12-18' }],today);
 assert.deepEqual(groups.get('CAD'),{ open:1,paid:0,outstanding:6032,overdue:6032 });
 assert.equal(groups.get('USD').overdue,0);
});
test('legacy drafts and missing amounts stay excluded', () => {
 for (const patch of [{ issued:undefined },{ issued:false },{ balanceDue:undefined },{ balanceDue:NaN },{ currencyCode:'' }])
  assert.equal(receivables([{...row,...patch}],today).groups.size,0);
});
test('customer overpayments cannot cancel another invoice', () => {
 const { groups } = receivables([row,{...row,id:'b',balanceDue:-10},{...row,id:'c',balanceDue:0}],today);
 assert.deepEqual(groups.get('CAD'),{ open:1,paid:2,outstanding:6032,overdue:6032 });
});
import { copyForBilling } from '../lib/copy-document.ts';
import { createBlankInvoice } from '../lib/utils.ts';
test('copied quotes get unique invoice numbers and do not carry payment information', () => {
 const source = {...createBlankInvoice(), title:'QUOTE', issued:true, amountPaid:35, showAmountPaid:true};
 const copy = copyForBilling(source,[{number:source.number+'-2'}]);
 assert.equal(copy.number,source.number+'-3');
 assert.notEqual(copy.id,source.id);
 assert.equal(copy.amountPaid,0);
 assert.equal(copy.issued,false);
 assert.equal(copy.labels.documentTitle,'INVOICE');
 assert.equal(source.amountPaid,35);
});
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { InvoiceHistory } from '../components/InvoiceHistory.tsx';
test('history renders a customer, balance, and quote conversion control', () => {
 const html = renderToStaticMarkup(React.createElement(InvoiceHistory, {
  currentInvoice:{...createBlankInvoice(),title:'QUOTE'},
  savedList:[{...row,number:'100',to:'Acme',currencySymbol:'$',date:'2026-01-01',updatedAt:'2026-01-02'}]
 }));
 assert.match(html,/60.32 outstanding/);
 assert.match(html,/Acme/);
 assert.match(html,/Create invoice from quote/);
});
