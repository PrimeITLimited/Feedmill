const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const source = fs.readFileSync(path.join(__dirname,'../lib/erp-finance.js'),'utf8');
const { partyPosition } = awaitImport();
function awaitImport() { const m = source.match(/export function partyPosition\([\s\S]*$/)[0].replace('export function','function'); return Function(`${m};return {partyPosition};`)(); }
const taka = x => x*100;
test('Scenario 1: excess prepayment remains unadjusted',()=>{
  assert.deepEqual(partyPosition({receipts:[taka(250000)],invoices:[taka(144000)]}),{received:taka(250000),invoiced:taka(144000),refunded:0,due:0,unadjusted:taka(106000)});
});
test('Scenario 2: short payment then extra payment creates unadjusted',()=>{
  const first=partyPosition({receipts:[taka(20000)],invoices:[taka(40000)]});
  assert.equal(first.due,taka(20000));
  const next=partyPosition({receipts:[taka(20000),taka(30000)],invoices:[taka(40000)]});
  assert.equal(next.due,0);assert.equal(next.unadjusted,taka(10000));
});
test('Timeline: prepaid multiple products, partial and final dispatch',()=>{
  const initial=partyPosition({receipts:[taka(850000),taka(100000)]});
  assert.equal(initial.unadjusted,taka(950000));
  const partial=partyPosition({receipts:[taka(850000),taka(100000)],invoices:[taka(783000)]});
  assert.equal(partial.unadjusted,taka(167000));
  const final=partyPosition({receipts:[taka(850000),taka(100000)],invoices:[taka(783000),taka(191000)]});
  assert.equal(final.due,taka(24000));
  assert.equal(partyPosition({receipts:[taka(850000),taka(100000),taka(24000)],invoices:[taka(783000),taka(191000)]}).due,0);
});
test('Accepted and paid refund decreases unadjusted, declined proposal does not',()=>{
  assert.equal(partyPosition({receipts:[taka(950000)],invoices:[taka(783000)]}).unadjusted,taka(167000));
  assert.equal(partyPosition({receipts:[taka(950000)],invoices:[taka(783000)],settledRefunds:[taka(167000)]}).unadjusted,0);
  assert.equal(partyPosition({receipts:[taka(950000),taka(100000)],invoices:[taka(783000)]}).unadjusted,taka(267000));
});
