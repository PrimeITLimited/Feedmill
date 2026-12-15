const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const replay=require('../lib/daily-financials.cjs').replay;
test('release preserves cash totals and invoice allocations on historical replay',()=>{
 const at='2026-12-01T00:00:00Z',later='2026-12-02T00:00:00Z';
 const data={invoices:[{status:'posted',type:'sale',party_id:1,total_minor:300,allocated_minor:300,posted_at:at}],payments:[{id:1,party_id:1,order_id:1,erp:true,status:'processed',amount_minor:1000,unallocated_minor:0,allocations:[{at,amount_minor:300}]},{id:2,party_id:1,order_id:null,erp:true,status:'processed',internal_allocation:true,payment_source:'order_credit_release',transferred_minor:700,amount_minor:0,unallocated_minor:700,source_receipts:[{payment_id:1,amount_minor:700}],created_at:later}],refunds:[],ledger_entries:[{posting_key:'payment:1:credit',effective_at:at}]};
 const docs=replay(data);assert.equal(docs[0].totals.received_minor,1000);assert.equal(docs[1].totals.received_minor,0);assert.equal(docs[1].totals.global_unadjusted_minor,700);assert.equal(docs[1].totals.order_unadjusted_minor,0);assert.equal(docs[1].totals.due_minor,0);
});
