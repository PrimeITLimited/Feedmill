'use server';
import { snapshotAttribution } from '../../lib/marketer-domain';
import { updateDailyFinancials } from '../../lib/daily-financial-report';
import { revalidatePath } from 'next/cache';
import { database, audit } from '../../lib/db';
import { requireUser } from '../../lib/auth';
import { partyForUser, postLedger, erpEvent, withTransaction, nextId, DEFAULT_LOCATION } from '../../lib/erp-db';

const managers = ['admin', 'moderator'];
const positive = (v) => { const n = Number(v); if (!Number.isSafeInteger(n) || n <= 0) throw Error('Enter a positive integer'); return n; };
const result = async (callback) => { try { const value = await callback(); revalidatePath('/'); revalidatePath('/erp'); return { ok: true, ...value }; } catch (e) { return { error: e.message }; } };

export async function dispatchOrder(input) {
  return result(async () => {
    const actor = await requireUser(managers);
    const db = await database();
    const orderId = positive(input.order_id);
    const quantities = (input.lines || []).map(x => ({ item_id: positive(x.item_id), bags: positive(x.bags) }));
    if (!quantities.length) throw Error('Select products to dispatch');
    let invoiceId;
    await withTransaction(async (session) => {
      const order = await db.collection('orders').findOne({ id: orderId, status: { $in: ['approved', 'partially_fulfilled'] } }, { session });
      if (!order) throw Error('Approved order not found');
      const party = await db.collection('parties').findOne({ user_id: order.user_id }, { session });
      if (!party) throw Error('Customer party missing');
      const items = await db.collection('order_items').find({ order_id: orderId }, { session }).toArray();
      const seen = new Set(); const invoiceItems = []; let total = 0;
      for (const q of quantities) {
        if (seen.has(q.item_id)) throw Error('Duplicate line'); seen.add(q.item_id);
        const item = items.find(i => i.id === q.item_id);
        if (!item || q.bags > item.quantity - (item.fulfilled_qty || 0)) throw Error('Dispatch exceeds remaining order quantity');
        const balance = await db.collection('stock_balances').findOne({ location_code: DEFAULT_LOCATION, product_id: item.product_id }, { session });
        if (!balance || balance.on_hand_bags < q.bags || balance.reserved_bags < q.bags) throw Error(`Insufficient reserved/physical stock for ${item.product_name}`);
        const moved = await db.collection('stock_balances').updateOne({ _id: balance._id, on_hand_bags: { $gte: q.bags }, reserved_bags: { $gte: q.bags } },
          { $inc: { on_hand_bags: -q.bags, reserved_bags: -q.bags } }, { session });
        if (moved.modifiedCount !== 1) throw Error('Stock changed; retry');
        await db.collection('products').updateOne({ id: item.product_id }, { $inc: { stock: -q.bags, stock_units: -q.bags } }, { session });
        await db.collection('order_items').updateOne({ _id: item._id }, { $inc: { fulfilled_qty: q.bags } }, { session });
        const lineTotal = item.unit_price_cents * q.bags;
        total += lineTotal;
        invoiceItems.push({ order_item_id: item.id, product_id: item.product_id, product_name: item.product_name, bags: q.bags,
          quantity_grams: Math.round(item.bag_size_kg * 1000 * q.bags), unit_price_minor: item.unit_price_cents, line_total_minor: lineTotal });
      }
      if (!Number.isSafeInteger(total)) throw Error('Invoice amount overflow');
      invoiceId = await nextId('invoices', session);
      const code = `INV-${String(invoiceId).padStart(8, '0')}`;
      const attribution=await snapshotAttribution(db,session,order.user_id,true);
      await db.collection('invoices').insertOne({ id: invoiceId, code, type: 'sale', party_id: party.id, user_id: order.user_id,
        order_id: orderId, location_code: DEFAULT_LOCATION, items: invoiceItems, total_minor: total, allocated_minor: 0,
        delivery_status: 'ready_to_deliver', delivery_destination: order.delivery_destination || '', vehicle_type: '', vehicle_number: '', authorized_person_name: '', authorized_person_designation: '', tp_cost_minor: null, dispatched_at: null, dispatched_by: null, delivered_at: null, delivered_by: null, status: 'posted', posted_at: attribution.at, ...attribution.fields, created_by: actor.id }, { session });
      // Only verified credit reserved for this order may be applied.
      const receipts = await db.collection('payments').find({ party_id: party.id, order_id: orderId, erp: true, status: 'processed', unallocated_minor: { $gt: 0 } }, { session }).sort({ created_at: 1, id: 1 }).toArray();
      let dueToAllocate = total;
      for (const receipt of receipts) {
        if (!dueToAllocate) break;
        const amount = Math.min(dueToAllocate, receipt.unallocated_minor);
        const paid = await db.collection('payments').updateOne({ id: receipt.id, unallocated_minor: { $gte: amount } }, { $inc: { unallocated_minor: -amount }, $push: { allocations: { invoice_id: invoiceId, amount_minor: amount, at: new Date(), actor_id: actor.id } } }, { session });
        if (paid.modifiedCount !== 1) throw Error('Receipt allocation conflict');
        await db.collection('invoices').updateOne({ id: invoiceId }, { $inc: { allocated_minor: amount } }, { session });
        dueToAllocate -= amount;
      }
      await db.collection('invoices').updateOne({ id: invoiceId }, { $set: { paid_at_creation_minor: total - dueToAllocate, due_at_creation_minor: dueToAllocate } }, { session });
      for (const line of invoiceItems) {
        await db.collection('stock_movements').insertOne({ product_id: line.product_id, order_id: orderId, invoice_id: invoiceId,
          change_qty: -line.bags, reason: 'erp dispatch', location_code: DEFAULT_LOCATION, created_at: new Date().toISOString(), actor_id: actor.id }, { session });
      }
      await postLedger({ partyId: party.id, sourceType: 'invoice', sourceId: invoiceId, kind: 'invoice', amountMinor: total,
        actorId: actor.id, session, key: `invoice:${invoiceId}:debit` });
      const fulfilled = await db.collection('order_items').find({ order_id: orderId }, { session }).toArray();
      const complete = fulfilled.every(i => (i.fulfilled_qty || 0) >= i.quantity);
      await db.collection('orders').updateOne({ id: orderId }, { $set: { status: complete ? 'ready_to_deliver' : 'partially_fulfilled', updated_at: new Date().toISOString() } }, { session });
      await audit(actor.id, 'invoice prepared', 'order', orderId, session);
      await updateDailyFinancials(db,session,party.id);
      await erpEvent({ type: 'invoice.posted', entityType: 'invoice', entityId: invoiceId, partyId: party.id, actorId: actor.id, session });
    });
    return { invoiceId };
  });
}

export async function erpSnapshot() {
  const actor = await requireUser(['admin','moderator','dealer','mill']);
  const db = await database();
  const staff = managers.includes(actor.role);
  const party = staff ? null : await partyForUser(actor);
  const filter = staff ? {} : { party_id: party.id };
  const [parties, invoices, payments, entries, stock, orders, refunds] = await Promise.all([
    staff ? db.collection('parties').find().sort({ id: 1 }).limit(250).toArray() : Promise.resolve([party]),
    db.collection('invoices').find(filter, staff ? {} : {projection:{tp_cost_minor:0,authorized_person_name:0,authorized_person_designation:0}}).sort({ posted_at: -1, id: -1 }).toArray(),
    db.collection('payments').find(staff ? { erp: true } : { party_id: party.id, erp: true }).sort({ created_at: -1, id: -1 }).toArray(),
    db.collection('ledger_entries').find(filter).sort({ effective_at: -1, _id: -1 }).toArray(),
    staff ? db.collection('stock_balances').find().limit(250).toArray() : Promise.resolve([]),
    db.collection('orders').find(staff ? {} : { user_id: actor.id }).sort({ created_at: -1, id: -1 }).toArray(),
    db.collection('refunds').find(staff ? {} : { user_id: actor.id }).sort({ created_at: -1, id: -1 }).toArray(),
  ]);
  const items = await db.collection('order_items').find({ order_id: { $in: orders.map(o => o.id) } }, staff ? {} : {projection:{original_price_cents:0}}).toArray();
  const balances = Object.fromEntries(parties.map(p => [p.id, 0]));
  // Full ledger aggregation, not the capped recent-entry list.
  const aggregates = await db.collection('ledger_entries').aggregate([
    { $match: filter }, { $group: { _id: '$party_id', amount: { $sum: '$amount_minor' } } },
  ]).toArray();
  for (const row of aggregates) balances[row._id] = row.amount;
  const clean = x => JSON.parse(JSON.stringify(x));
  return clean({ actor: { id: actor.id, role: actor.role }, parties, invoices, payments, entries, stock, orders, items, refunds, balances });
}

export async function updateInvoiceDelivery(input) {
 return result(async()=>{
  const actor=await requireUser(managers), db=await database(), id=positive(input.invoice_id);
  const dispatch=input.action==='dispatch';
  if(!dispatch && input.action!=='deliver') throw Error('Invalid action');
  const text=(v)=>{const x=String(v??'').trim();if(!x||x.length>500)throw Error('Complete all delivery fields');return x;};
  let fields;
  if(dispatch){
   const type=text(input.vehicle_type);
   if(!['Easybike','Truck','Pickup','Van','Covered Van','Mini Truck','Cargo Three-wheeler','Other'].includes(type))throw Error('Invalid vehicle type');
   const cost=String(input.tp_cost??'').trim();
   if(!/^\d+(\.\d{1,2})?$/.test(cost)||!Number.isSafeInteger(Math.round(Number(cost)*100)))throw Error('Enter a valid TP cost');
   fields={delivery_status:'dispatched',delivery_destination:text(input.destination),vehicle_type:type==='Other'?text(input.custom_vehicle):type,vehicle_number:text(input.vehicle_number),authorized_person_name:text(input.authorized_name),authorized_person_designation:text(input.designation),tp_cost_minor:Math.round(Number(cost)*100),dispatched_at:new Date(),dispatched_by:actor.id};
  }else fields={delivery_status:'delivered',delivered_at:new Date(),delivered_by:actor.id};
  await withTransaction(async session=>{
   const invoice=await db.collection('invoices').findOne({id,type:'sale',status:'posted',delivery_status:dispatch?'ready_to_deliver':'dispatched'},{session});
   if(!invoice)throw Error('Invoice is not in the required delivery stage');
   if(dispatch && actor.role !== 'admin'){const sourceOrder=await db.collection('orders').findOne({id:invoice.order_id},{session});const original=invoice.delivery_destination||sourceOrder?.delivery_destination;if(original&&fields.delivery_destination!==original)throw Error('Only an admin can change the delivery destination');}
   const updated=await db.collection('invoices').updateOne({_id:invoice._id,delivery_status:invoice.delivery_status},{$set:fields},{session});
   if(updated.modifiedCount!==1)throw Error('Delivery status changed; retry');
   const order=await db.collection('orders').findOne({id:invoice.order_id},{session});
   const items=await db.collection('order_items').find({order_id:invoice.order_id},{session}).toArray();
   const pending=await db.collection('invoices').find({order_id:invoice.order_id,status:'posted',delivery_status:{$in:['ready_to_deliver','dispatched']}},{session}).toArray();
   if(order&&!['cancelled','partially_cancelled','rejected'].includes(order.status)&&items.every(i=>(i.fulfilled_qty||0)>=i.quantity)){
    await db.collection('orders').updateOne({id:order.id},{$set:{status:pending.some(i=>i.delivery_status==='ready_to_deliver')?'ready_to_deliver':pending.length?'dispatched':'delivered',updated_at:new Date().toISOString()}},{session});
   }
   await erpEvent({type:dispatch?'invoice.dispatched':'invoice.delivered',entityType:'invoice',entityId:id,partyId:invoice.party_id,actorId:actor.id,session});
   await audit(actor.id,dispatch?'vehicle assigned':'delivery confirmed','invoice',id,session);
  });
  return {};
 });
}
