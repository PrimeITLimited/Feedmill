import 'server-only';
import { nextId, audit } from './db';
import { updateDailyFinancials } from './daily-financial-report';

// Caller must claim the order status in the same transaction before calling.
export async function releaseOrderCredit(db, session, order, actorId, action) {
  const party = await db.collection('parties').findOne({user_id:order.user_id},{session});
  if (!party) throw Error('Customer party missing');
  const payments = db.collection('payments');
  const receipts = await payments.find({party_id:party.id,order_id:order.id,erp:true,status:'processed',unallocated_minor:{$gt:0}},{session}).toArray();
  const at = new Date().toISOString();
  let amount = 0;
  const sources = [];
  for (const receipt of receipts) {
    const n = receipt.unallocated_minor;
    if (!Number.isSafeInteger(n) || n <= 0 || !Number.isSafeInteger(amount+n)) throw Error('Invalid order credit');
    const result = await payments.updateOne({_id:receipt._id,unallocated_minor:n},{$inc:{unallocated_minor:-n}},{session});
    if (result.modifiedCount !== 1) throw Error('Credit changed; retry');
    sources.push({payment_id:receipt.id,amount_minor:n}); amount += n;
  }
  if (amount) {
    const id = await nextId('payments',session);
    await payments.insertOne({id,code:`ALLOC-${String(id).padStart(8,'0')}`,party_id:party.id,user_id:order.user_id,order_id:null,payment_scope:'global',payment_source:'order_credit_release',internal_allocation:true,source_order_id:order.id,source_receipts:sources,transferred_minor:amount,amount_minor:0,amount_cents:0,unallocated_minor:amount,allocations:[],method:'Credit',reference:`ALLOC-${String(id).padStart(8,'0')}`,status:'processed',erp:true,verified_by:actorId,created_at:at},{session});
    await updateDailyFinancials(db,session,party.id);
  }
  const invoices = await db.collection('invoices').find({order_id:order.id,party_id:party.id,status:'posted',type:'sale'},{session}).toArray();
  await db.collection('orders').updateOne({id:order.id},{$set:{paid_cents:invoices.reduce((n,i)=>n+(i.allocated_minor||0),0)}},{session});
  await audit(actorId,action,'order',order.id,session,{credit_transferred_minor:amount});
  return amount;
}
