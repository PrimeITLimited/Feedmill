const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const read = p => fs.readFileSync(path.join(root,p),'utf8');
test('statistics tab and route are removed',()=>{
  assert.doesNotMatch(read('components/dashboard/Dashboard.jsx'), /\['stats', 'Statistics'/);
  assert.doesNotMatch(read('app/[section]/page.jsx'), /'stats'/);
});
test('ERP search is permission-scoped and database-paginated',()=>{
  const source=read('app/erp/search.js');
  assert.match(source,/requireUser\(\)/);
  assert.match(source,/party_id = party\.id/);
  assert.match(source,/countDocuments\(filter\)/);
  assert.match(source,/\.skip\(\(current-1\)\*limit\)\.limit\(limit\)/);
  assert.match(source,/const limit = 10/);
});
test('invoice pages use searchable tables and refund requests are retired',()=>{
  const source=read('components/operations/Operations.jsx');
  for (const section of ['invoices','inventory','deliveries']) assert.match(source,new RegExp(`section=\\"${section}\\"`));
  assert.match(source,/section==='reports'/);
  assert.match(source,/dispatchOrder/);
  assert.doesNotMatch(source,/confirmRefund/);
});
test('order invoice due and payment badges use invoice allocations',()=>{
  const source=read('components/dashboard/OrderStatus.jsx');
  assert.match(source,/invoice_due_cents/);
  assert.match(source,/invoice_paid_cents/);
  assert.match(source,/const due = paymentDue\(order\)/);
});
