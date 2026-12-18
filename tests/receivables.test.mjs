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
  savedList:[{...row,services:[{name:'Window washing',rate:54}],number:'100',to:'Acme',currencySymbol:'$',date:'2026-01-01',updatedAt:'2026-01-02'}]
 }));
 assert.match(html,/60.32 outstanding/);
 assert.match(html,/Acme/);
 assert.match(html,/Window washing/);
 assert.match(html,/Create invoice from quote/);
});
import { addPayment } from '../lib/payments.ts';
test('deposits accumulate, retain prior paid amounts and never copy', () => {
 const invoice = {...createBlankInvoice(), showTax:false, showAmountPaid:true, amountPaid:10,items:[{name:'Job',quantity:1,rate:100}]};
 const updated = {...invoice,...addPayment(invoice,20.01,'2026-12-01')};
 const paid = {...updated,...addPayment(updated,69.99,'2026-12-02')};
 assert.equal(paid.amountPaid,100);
 assert.equal(paid.payments.length,2);
 assert.deepEqual(copyForBilling(paid,[]).payments,[]);
 for (const amount of [0,-1,0.001,NaN,100]) assert.throws(()=>addPayment(updated,amount,'2026-12-03'));
});
test('service picker preserves distinct rates, deduplicates and filters currency', () => {
 const service = { name:'Mowing', rate:45 };
 const html = renderToStaticMarkup(React.createElement(InvoiceHistory, {
   currentInvoice:{...createBlankInvoice(),currencyCode:'CAD'},
   savedList:[{...row,number:'101',to:'A',currencySymbol:'$',services:[service,service,{...service,rate:55}]},
     {...row,id:'other',number:'102',to:'B',currencySymbol:'$',currencyCode:'USD',services:[{...service,rate:95}]}]
 }));
 assert.equal(html.split('Mowing · CAD 45.00').length,2);
 assert.match(html,/Mowing · CAD 55.00/);
 assert.doesNotMatch(html,/Mowing · [A-Z]* 95\.00/);
});
