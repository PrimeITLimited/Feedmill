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
  assert.match(source,/requireUser\(\['admin','moderator','dealer','mill'\]\)/);
  assert.match(source,/party_id = party\.id/);
  assert.match(source,/countDocuments\(filter\)/);
  assert.match(source,/\.skip\(\(current-1\)\*limit\)\.limit\(limit\)/);
  assert.match(source,/Number\(requestedLimit\)%5===0/);
});
test('current finance pages use searchable records and no payment verification/refund request workflow',()=>{
  const source=read('components/operations/CoreFinance.jsx');
  assert.match(source,/section="ledger"/);
  assert.match(source,/section="payments"/);
  const table=read('components/operations/RecordsTable.jsx');
  assert.match(table,/searchErpRecords\(/);
  assert.match(read('components/operations/InvoiceOverview.jsx'),/getInvoiceOverview/);
  assert.doesNotMatch(source,/confirmRefund|verifyPayment|proposeRefund/);
});
test('order invoice due and payment badges use invoice allocations',()=>{
  const source=read('components/dashboard/OrderStatus.jsx');
  assert.match(source,/invoice_due_cents/);
  assert.match(source,/invoice_paid_cents/);
  assert.match(source,/const due = paymentDue\(order\)/);
});
