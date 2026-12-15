'use server';
import { releaseOrderCredit } from '../../lib/cancellation-credit';
import { updateDailyFinancials } from '../../lib/daily-financial-report';
import { revalidatePath } from 'next/cache';
import { database, withTransaction, nextId, audit } from '../../lib/db';
import { requireUser } from '../../lib/auth';
import { partyForUser, postLedger, erpEvent, DEFAULT_LOCATION } from '../../lib/erp-db';
import { cents, paymentRemaining, refundableAmount, allocateAmounts } from '../../lib/erp-finance';
const customerMethods = ['Bank transfer','bKash','Nagad','Rocket','Card Payment'];
const staff = ['admin', 'moderator'];
const idOf = x => { const n = Number(x); if (!Number.isSafeInteger(n) || n < 1) throw Error('Invalid ID'); return n; };
const done = async fn => { try { const value = await fn(); for (const path of ['/dashboard','/orders','/payments','/deliveries','/invoices','/ledger','/refunds','/reports']) revalidatePath(path); return { ok: true, ...value }; } catch(e) { return { error: e.message }; } };

/** Apply verified customer-level receipts oldest-first to posted invoices.
 * Only receipts reserved for this order are eligible. */
async function allocatePartyReceipts(db, session, partyId, actorId, orderId) {
  if (!orderId) return;
  const invoices = await db.collection('invoices').find({ party_id: partyId, order_id: orderId, status: 'posted', type: 'sale' }, { session }).sort({ posted_at: 1, id: 1 }).toArray();
  const receipts = await db.collection('payments').find({ party_id: partyId, order_id: orderId, erp: true, status: 'processed', unallocated_minor: { $gt: 0 } }, { session }).sort({ created_at: 1, id: 1 }).toArray();
  for (const receipt of receipts) {
    let remaining = receipt.unallocated_minor;
    for (const invoice of invoices) {
      if (!remaining) break;
      const due = Math.max(0, invoice.total_minor - (invoice.allocated_minor || 0));
      const amount = Math.min(remaining, due);
      if (!amount) continue;
      const updated = await db.collection('invoices').updateOne({ id: invoice.id, party_id: partyId, allocated_minor: invoice.allocated_minor || 0 }, { $inc: { allocated_minor: amount } }, { session });
      if (updated.modifiedCount !== 1) throw Error('Concurrent invoice adjustment; please retry');
      invoice.allocated_minor = (invoice.allocated_minor || 0) + amount;
      const paid = await db.collection('payments').updateOne({ id: receipt.id, unallocated_minor: { $gte: amount } }, { $inc: { unallocated_minor: -amount }, $push: { allocations: { invoice_id: invoice.id, amount_minor: amount, at: new Date(), actor_id: actorId } } }, { session });
      if (paid.modifiedCount !== 1) throw Error('Concurrent receipt adjustment; please retry');
      remaining -= amount;
    }
  }
}

/** Staff may receive any amount, even before a customer has placed an order. */
async function recordScopedPayment(input, orderId = null, internal = false, requestId = null, simulated = false) {
  return done(async () => {
    if (simulated && (process.env.NODE_ENV !== 'development')) throw Error('Test payments are available only in development mode');
    const actor = await requireUser(simulated ? ['dealer','mill'] : internal ? [...staff,'dealer','mill'] : staff), db = await database();
    const partyId = idOf(input.party_id), amount = cents(input.amount);
    const method = String(input.method || 'Cash');
    if (!(simulated ? customerMethods : ['Cash','Bank transfer','bKash','Nagad','Cheque','Other',...customerMethods]).includes(method)) throw Error('Invalid payment method');
    let paymentId;
    await withTransaction(async session => {
      const party = await db.collection('parties').findOne({ id: partyId }, { session });
      if (!party || (!staff.includes(actor.role) && party.user_id !== actor.id)) throw Error('Customer not found');
      if (simulated) {
        await db.collection('parties').updateOne({_id:party._id},{$inc:{payment_request_revision:1}},{session});
        if(await db.collection('payments').findOne({party_id:partyId,method,reference:input.reference,status:{$in:['processed','pending_verification']}},{session})) throw Error('Duplicate payment reference');
      }
      if (orderId) {
        const order = await db.collection('orders').findOne({id:orderId,user_id:party.user_id,status:{$in:['approved','partially_fulfilled','ready_to_deliver','dispatched','delivered']}},{session});
        if (!order) throw Error('Order is not eligible for payment');
        const invoices = await db.collection('invoices').find({order_id:orderId,status:'posted',type:'sale'},{session}).toArray();
        const credits = await db.collection('payments').find({order_id:orderId,erp:true,status:'processed'},{session}).toArray();
        const funded = invoices.reduce((n,i)=>n+(i.allocated_minor||0),0)+credits.reduce((n,r)=>n+(r.unallocated_minor||0),0);
        if(amount>Math.max(0,order.total_cents-funded)) throw Error('Payment exceeds remaining order payable');
        await db.collection('orders').updateOne({_id:order._id},{$set:{paid_cents:funded+amount},$inc:{payment_revision:1}},{session});
      }
      if (requestId) {
        const claimed = await db.collection('payments').updateOne({id:requestId,party_id:partyId,order_id:orderId,status:'pending_verification',payment_source:'customer_request',amount_minor:amount,method,reference:input.reference},{$set:{status:'processed',verified_by:actor.id,verified_at:new Date(),unallocated_minor:amount}},{session});
        if(claimed.modifiedCount!==1) throw Error('Payment request changed or already reviewed');
      }
      const sources = [];
      if (internal) {
        if (!orderId) throw Error('Order required');
        let left = amount;
        const receipts = await db.collection('payments').find({party_id:partyId,order_id:null,erp:true,status:'processed',unallocated_minor:{$gt:0}},{session}).sort({id:1}).toArray();
        for (const receipt of receipts) {
          const used = Math.min(left, receipt.unallocated_minor);
          if (!used) break;
          const updated = await db.collection('payments').updateOne({_id:receipt._id,unallocated_minor:{$gte:used}},{$inc:{unallocated_minor:-used},$push:{order_transfers:{order_id:orderId,amount_minor:used,actor_id:actor.id,at:new Date()}}},{session});
          if (updated.modifiedCount !== 1) throw Error('Credit changed; retry');
          sources.push({payment_id:receipt.id,amount_minor:used});
          left -= used;
        }
        if (left) throw Error('Insufficient global credit');
      }
      paymentId = requestId || await nextId('payments', session);
      if (!requestId) await db.collection('payments').insertOne({
        id: paymentId, code: `${internal?'ALLOC':'MR'}-${String(paymentId).padStart(8,'0')}`,
        party_id: party.id, user_id: party.user_id,
        order_id: orderId, payment_scope: orderId ? 'order' : 'global', payment_source: internal?'internal_credit':simulated?'development_simulation':'admin', internal_allocation:internal, source_receipts:sources, transferred_minor:internal?amount:0, amount_cents: internal?0:amount, amount_minor: internal?0:amount, unallocated_minor: amount,
        allocations: [], method:internal?'Unadjusted credit':method, reference: internal?`ALLOC-${String(paymentId).padStart(8,'0')}`:String(input.reference || '').trim() || `MR-${String(paymentId).padStart(8,'0')}`,
        status: 'processed', erp: true, verified_by: actor.id, created_at: new Date().toISOString(),
      }, { session });
      if (!internal) await postLedger({ partyId: party.id, sourceType: 'payment', sourceId: paymentId, kind: 'payment', amountMinor: -amount, actorId: actor.id, session, key: `payment:${paymentId}:credit` });
      await allocatePartyReceipts(db, session, party.id, actor.id, orderId);
      await audit(actor.id, internal?'allocate global credit':simulated?'simulate payment':'verify', 'payment', paymentId, session);
      await updateDailyFinancials(db,session,party.id,{received:internal?0:amount});
      await erpEvent({ type: internal?'payment.credit_allocated':'payment.verified', entityType: 'payment', entityId: paymentId, partyId: party.id, actorId: actor.id, session });
    });
    return { paymentId };
  });
}

export async function recordPartyPayment(input) { return recordScopedPayment(input); }

/** Order-scoped manual receipt. */
export async function recordOrderPayment(input) { return orderPayment(input, false); }
export async function payOrderFromUnadjusted(input) { return orderPayment(input, true); }
async function orderPayment(input, internal) {
  const actor = await requireUser(internal ? [...staff,'dealer','mill'] : staff);
  const db = await database();
  const order = await db.collection('orders').findOne({ id: idOf(input.order_id), ...(staff.includes(actor.role)?{}:{user_id:actor.id}) });
  if (!order) return { error: 'Order not found' };
  const party = await db.collection('parties').findOne({ user_id: order.user_id });
  if (!party) return { error: 'Customer account not found' };
  return recordScopedPayment({ ...input, party_id: party.id }, order.id, internal);
}

export async function cancelRemainingOrder(input) {
  return done(async () => {
    const actor = await requireUser(staff), db = await database(), orderId = idOf(input.order_id);
    const reason = String(input.reason || '').trim();
    if (reason.length < 8 || reason.length > 500) throw Error('Enter a reason (8–500 characters)');
    let creditTransferred = 0;
    await withTransaction(async session => {
      const order = await db.collection('orders').findOne({ id: orderId, status: { $in: ['approved','partially_fulfilled'] } }, { session });
      if (!order) throw Error('Only an approved order with remaining goods can be cancelled');
      const items = await db.collection('order_items').find({ order_id: orderId }, { session }).toArray();
      const remaining = items.filter(x => x.quantity > (x.fulfilled_qty || 0));
      if (!remaining.length) throw Error('Nothing remains to cancel');
      for (const line of remaining) {
        const qty = line.quantity - (line.fulfilled_qty || 0);
        const update = await db.collection('stock_balances').updateOne({ location_code: DEFAULT_LOCATION, product_id: line.product_id, reserved_bags: { $gte: qty } }, { $inc: { reserved_bags: -qty } }, { session });
        if (update.modifiedCount !== 1) throw Error('Reservation mismatch; reconcile stock before cancellation');
      }
      const claim = await db.collection('orders').updateOne({ id: orderId, status: order.status }, { $set: { status: 'partially_cancelled', refund_reason: reason, updated_at: new Date().toISOString() } }, { session });
      if (claim.modifiedCount !== 1) throw Error('Order changed; retry');
      creditTransferred = await releaseOrderCredit(db,session,order,actor.id,'cancel_remaining');
    });
    return { creditTransferred };
  });
}

export async function refundUnadjustedPayment(input) {
  return done(async () => {
    const actor = await requireUser(staff), db = await database();
    const partyId = idOf(input.party_id), amount = cents(input.amount);
    const method = String(input.method || 'Cash');
    const reason = String(input.reason || '').trim();
    if (!['Cash','Bank transfer','bKash','Nagad','Cheque','Other'].includes(method)) throw Error('Invalid refund method');
    if (reason.length < 8 || reason.length > 500) throw Error('Refund reason must be 8–500 characters');
    let refundId;
    await withTransaction(async session => {
      const party = await db.collection('parties').findOne({ id: partyId }, { session });
      if (!party) throw Error('Customer not found');
      const entries = await db.collection('ledger_entries').aggregate([
        { $match: { party_id: partyId } },
        { $group: { _id: null, balance: { $sum: '$amount_minor' } } },
      ], { session }).toArray();
      const pending = await db.collection('refunds').aggregate([
        { $match: { party_id: partyId, status: { $in: ['pending','accepted'] } } },
        { $group: { _id: null, amount: { $sum: '$amount_minor' } } },
      ], { session }).toArray();
      const available = (await db.collection('payments').find({party_id:partyId,order_id:null,erp:true,status:'processed'},{session}).toArray()).reduce((n,r)=>n+(r.unallocated_minor||0),0);
      if (amount > available) throw Error('Refund exceeds available credit');
      // Consume unapplied receipt funds so later invoice allocation cannot reuse refunded money.
      let left = amount;
      const receipts = await db.collection('payments').find({ party_id: partyId, order_id: null, erp: true, status: 'processed', unallocated_minor: { $gt: 0 } }, { session }).sort({ id: 1 }).toArray();
      for (const receipt of receipts) {
        const use = Math.min(left, receipt.unallocated_minor);
        if (!use) break;
        const result = await db.collection('payments').updateOne({ id: receipt.id, unallocated_minor: { $gte: use } }, { $inc: { unallocated_minor: -use } }, { session });
        if (result.modifiedCount !== 1) throw Error('Receipt changed; please retry');
        left -= use;
      }
      if (left) throw Error('Credit receipts do not cover refund; reconcile account');
      refundId = await nextId('refunds', session);
      await db.collection('refunds').insertOne({ id: refundId, code: `REF-${String(refundId).padStart(8,'0')}`, party_id: partyId, user_id: party.user_id, order_id: null, amount_minor: amount, reason, method, reference: String(input.reference || '').trim(), status: 'refunded', created_at: new Date(), refunded_at: new Date(), created_by: actor.id, confirmed_by: actor.id }, { session });
      await postLedger({ partyId, sourceType: 'refund', sourceId: refundId, kind: 'refund', amountMinor: amount, actorId: actor.id, session, key: `refund:${refundId}:debit` });
      await updateDailyFinancials(db,session,partyId,{refunded:amount});
      await audit(actor.id, 'refund', 'refund', refundId, session);
      await erpEvent({ type: 'refund.completed', entityType: 'refund', entityId: refundId, partyId, actorId: actor.id, session });
    });
    return { refundId };
  });
}

/** Customer claims are not receipts until staff verifies external funds. */
export async function submitCustomerPayment(input) {
  return done(async()=>{
    if(process.env.NODE_ENV !== 'development') throw Error('Test payments are available only in development mode');
    const actor=await requireUser(['dealer','mill']);
    const method=String(input.method||''), reference=String(input.reference||'').trim();
    if(!customerMethods.includes(method)||!reference||reference.length>150) throw Error('Enter a valid non-cash payment method and reference');
    const party=await partyForUser(actor);
    const result=await recordScopedPayment({party_id:party.id,amount:input.amount,method,reference},input.order_id==null?null:idOf(input.order_id),false,null,true);
    if(result.error) throw Error(result.error);
    return result;
  });
}
export async function reviewCustomerPayment(input){
  const actor=await requireUser(staff),db=await database(),id=idOf(input.payment_id);
  if(input.approve!==true) return done(async()=>{
    await withTransaction(async session=>{
      const r=await db.collection('payments').updateOne({id,status:'pending_verification',payment_source:'customer_request'},{$set:{status:'rejected',reviewed_by:actor.id,reviewed_at:new Date()}},{session});
      if(r.modifiedCount!==1) throw Error('Request already reviewed');
      await audit(actor.id,'reject payment request','payment',id,session);
    });return {};
  });
  const p=await db.collection('payments').findOne({id,status:'pending_verification',payment_source:'customer_request'});
  if(!p) return {error:'Request already reviewed'};
  return recordScopedPayment({party_id:p.party_id,amount:p.amount_minor/100,method:p.method,reference:p.reference},p.order_id??null,false,id);
}
