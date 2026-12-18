'use server';
import { requireUser } from '../../lib/auth';
import { database } from '../../lib/db';

export async function getCustomerOverview(customerId) {
  const actor = await requireUser(['admin', 'moderator']);
  const id = Number(customerId);
  if (!Number.isSafeInteger(id) || id < 1) throw Error('Invalid customer');
  const db = await database();
  const customer = await db.collection('users').findOne({ id, role: { $in: ['dealer','mill'] }, status:{$in:['active','inactive']} }, { projection: { _id:0, id:1, name:1, email:1, phone:1, address:1, role:1, status:1, dealer_code:1, mill_code:1, created_at:1, ...(actor.role==='admin'?{dealer_profile:1}:{}) } });
  if (!customer) throw Error('Customer not found');
  const assignment=actor.role==='admin'?await db.collection('marketer_assignments').find({customer_id:id},{projection:{_id:0}}).sort({assigned_at:-1}).toArray():[];
  const original=actor.role==='admin'?await db.collection('users').findOne({id},{projection:{_id:0,introduced_by:1,introduced_at:1}}):null;
  const mids=[...new Set([original?.introduced_by,...assignment.map(a=>a.marketer_id)].filter(Boolean))];
  const marketers=actor.role==='admin'?await db.collection('users').find({id:{$in:mids}},{projection:{_id:0,id:1,name:1,employee_id:1}}).toArray():[];
  if(actor.role==='admin')customer.marketer_reference={original,assignment,marketers};
  const party = await db.collection('parties').findOne({ user_id:id }, { projection:{id:1} });
  const scope = party ? { party_id:party.id } : { user_id:id };
  const [orders, invoices, payments, refunds, ledger] = await Promise.all([
    db.collection('orders').aggregate([{ $match:{user_id:id} },{ $sort:{created_at:-1,id:-1} },{ $lookup:{from:'order_items',localField:'id',foreignField:'order_id',as:'items'} }]).toArray(),
    db.collection('invoices').find({...scope,status:'posted',type:'sale'}).sort({posted_at:-1,id:-1}).toArray(),
    db.collection('payments').find({...scope,erp:true}).sort({created_at:-1,id:-1}).toArray(),
    db.collection('refunds').find(scope).sort({created_at:-1,id:-1}).toArray(),
    party ? db.collection('ledger_entries').find({party_id:party.id}).sort({effective_at:-1,_id:-1}).toArray() : [],
  ]);
  const n = v => Number(v)||0;
  const sum = (rows,key) => rows.reduce((s,r)=>s+n(r[key]),0);
  const verified = payments.filter(p=>p.status==='processed');
  const completedRefunds = refunds.filter(r=>r.status==='refunded');
  const openRefunds = refunds.filter(r=>['pending','accepted'].includes(r.status));
  const balance = sum(ledger,'amount_minor');
  const products = new Map();
  const totals = {ordered:0,dispatched:0,remaining:0,cancelled:0,remainingValue:0,cancelledValue:0};
  let pending=0, completed=0, cancelledOrders=0;
  const recentOrders = orders.map(o=>{
    const closed=['cancelled','partially_cancelled','rejected'].includes(o.status);
    let remaining=0;
    for(const i of o.items){
      const ordered=Math.max(0,n(i.quantity)), dispatched=Math.min(ordered,Math.max(0,n(i.fulfilled_qty))), cancelled=closed?ordered-dispatched:0, left=ordered-dispatched-cancelled;
      const key=i.product_id ?? i.product_name;
      const p=products.get(key)||{name:i.product_name||i.name||'Product reference unavailable',ordered:0,dispatched:0,remaining:0,cancelled:0,remainingValue:0,cancelledValue:0};
      const values={ordered,dispatched,remaining:left,cancelled,remainingValue:left*n(i.unit_price_cents),cancelledValue:cancelled*n(i.unit_price_cents)};
      for(const k of Object.keys(values)){p[k]+=values[k];totals[k]+=values[k];}
      products.set(key,p);remaining+=left;
    }
    const inv=invoices.filter(i=>i.order_id===o.id), invoiced=sum(inv,'total_minor'), paid=sum(inv,'allocated_minor'), due=Math.max(0,invoiced-paid);
    const open=inv.some(i=>['ready_to_deliver','dispatched'].includes(i.delivery_status))||due>0||(!closed&&(o.status==='pending'||remaining>0));
    if(open)pending++; else if(closed)cancelledOrders++; else completed++;
    return {id:o.id,code:o.order_code,status:o.status,date:o.created_at,total:o.total_cents,invoiced,paid,due,remaining};
  });
  return JSON.parse(JSON.stringify({customer,financial:{paid:sum(verified,'amount_minor'),invoiced:sum(invoices,'total_minor'),allocated:sum(invoices,'allocated_minor'),due:invoices.reduce((s,i)=>s+Math.max(0,n(i.total_minor)-n(i.allocated_minor)),0),unadjusted:sum(verified.filter(p=>p.order_id==null),'unallocated_minor'),invoiceDue:invoices.reduce((s,i)=>s+Math.max(0,n(i.total_minor)-n(i.allocated_minor)),0),orderValue:sum(orders,'total_cents'),refunded:sum(completedRefunds,'amount_minor'),pendingRefund:sum(openRefunds,'amount_minor'),verifiedCount:verified.length,invoiceCount:invoices.length,settledCount:invoices.filter(i=>n(i.allocated_minor)>=n(i.total_minor)).length,refundCount:completedRefunds.length,pendingRefundCount:openRefunds.length},counts:{total:orders.length,pending,completed,cancelled:cancelledOrders},totals,products:[...products.values()],recentOrders:recentOrders.slice(0,10),recentTransactions:ledger.slice(0,10).map(l=>({kind:l.kind,source:l.source_id,date:l.effective_at,amount:l.amount_minor})),activity:{order:orders[0]?.created_at,payment:verified[0]?.created_at,dispatch:invoices[0]?.posted_at},hasParty:!!party}));
}
