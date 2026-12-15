const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const operations = fs.readFileSync(path.join(__dirname,'../app/erp/operations.js'),'utf8');
const dispatch = fs.readFileSync(path.join(__dirname,'../app/erp/actions.js'),'utf8');
const dashboard = fs.readFileSync(path.join(__dirname,'../components/dashboard/Dashboard.jsx'),'utf8');
test('staff alone records and verifies external payments',()=>{
  assert.match(operations,/export async function recordOrderPayment/);
  assert.match(operations,/requireUser\(staff\)/);
  assert.match(operations,/method.*Cash/);
});
test('receipt allocation is automatic on payment and dispatch',()=>{
  assert.match(operations,/allocatePartyReceipts\(db, session, party\.id/);
  assert.match(dispatch,/unallocated_minor: \{ \$gt: 0 \}/);
  assert.match(dispatch,/invoice\.posted/);
});
test('cancellation releases credit without refund requests',()=>{
  assert.match(operations,/export async function cancelRemainingOrder/);
  assert.match(operations,/collection\('refunds'\)\.insertOne/);
  assert.match(operations,/releaseOrderCredit\(db,session,order/);
  assert.doesNotMatch(operations,/export async function requestPartyRefund/);
  assert.match(dispatch,/\{ user_id: actor\.id \}/);
});
test('new operations appear in primary sidebar, without standalone ERP link',()=>{
  for(const tab of ['overview','users','products','orders','payments','ledger']) assert.match(dashboard,new RegExp(`\\['${tab}'`));
  assert.doesNotMatch(dashboard,/href="\/erp\/ledger"/);
});
