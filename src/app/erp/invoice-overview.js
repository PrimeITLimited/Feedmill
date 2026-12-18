'use server';
import { database } from '../../lib/db';
import { requireUser } from '../../lib/auth';

export async function getInvoiceOverview(value) {
  const actor = await requireUser(['admin','moderator','dealer','mill']);
  const id = Number(value);
  if (!Number.isSafeInteger(id) || id < 1) throw Error('Invalid invoice');
  const db = await database();
  const staff = ['admin','moderator'].includes(actor.role);
  const filter = { id };
  if (!staff) {
    const party = await db.collection('parties').findOne({ user_id: actor.id });
    if (!party) throw Error('Invoice not found');
    filter.party_id = party.id;
    filter.user_id = actor.id;
  }
  const invoice = await db.collection('invoices').findOne(filter);
  if (!invoice) throw Error('Invoice not found');
  const [party, user, order, event, receipts] = await Promise.all([
    db.collection('parties').findOne({id:invoice.party_id}),
    db.collection('users').findOne({id:invoice.user_id},{projection:{name:1,email:1,phone:1,address:1}}),
    db.collection('orders').findOne({id:invoice.order_id,user_id:invoice.user_id},{projection:{order_code:1,delivery_destination:1}}),
    db.collection('activity_events').findOne({type:'invoice.posted',entity_type:'invoice',entity_id:id,party_id:invoice.party_id},{sort:{created_at:1}}),
    db.collection('payments').find({party_id:invoice.party_id,erp:true,status:'processed','allocations.invoice_id':id},{projection:{code:1,method:1,allocations:1}}).toArray()
  ]);
  const allocations = receipts.flatMap(r=>(r.allocations||[]).filter(a=>a.invoice_id===id).map(a=>({code:r.code,method:r.method,amount_minor:a.amount_minor,at:a.at}))).sort((a,b)=>new Date(a.at)-new Date(b.at));
  const total=invoice.total_minor, currentPaid=invoice.allocated_minor||0;
  let historicalPaid=null, historicalDue=null, historySource='unavailable';
  if (Number.isSafeInteger(invoice.paid_at_creation_minor)&&Number.isSafeInteger(invoice.due_at_creation_minor)) {
    historicalPaid=invoice.paid_at_creation_minor; historicalDue=invoice.due_at_creation_minor; historySource='snapshot';
  } else if (currentPaid===0) {
    historicalPaid=0; historicalDue=total; historySource='allocation history';
  } else if (event && Number.isFinite(+new Date(event.created_at)) && allocations.every(a=>a.at&&Number.isFinite(+new Date(a.at))) && allocations.reduce((s,a)=>s+a.amount_minor,0)===currentPaid) {
    // Posting event follows initial allocations inside the dispatch transaction.
    historicalPaid=allocations.filter(a=>+new Date(a.at)<=+new Date(event.created_at)).reduce((s,a)=>s+a.amount_minor,0);
    historicalDue=Math.max(0,total-historicalPaid); historySource='allocation history';
  }
  return JSON.parse(JSON.stringify({id,printCopyRole:staff?null:actor.role,code:invoice.code,orderCode:order?.order_code||'Reference unavailable',postedAt:invoice.posted_at,status:invoice.status,type:invoice.type,location:invoice.location_code,deliveryStatus:invoice.delivery_status||'delivered',...(staff?{tpCost:invoice.tp_cost_minor??null,canDispatch:true,canEditDestination:actor.role==='admin'}:{}),destination:invoice.delivery_destination||invoice.destination_address||invoice.delivery_address||order?.delivery_destination||'',vehicle:[invoice.vehicle_type,invoice.vehicle_number].filter(Boolean).join(' / '),customer:{bin:party?.bin||party?.vat_bin||user?.bin||'',name:party?.business_name||user?.name,code:party?.code,email:user?.email,phone:user?.phone,address:user?.address},items:(invoice.items||[]).map(i=>({...i})),total,currentPaid,currentDue:Math.max(0,total-currentPaid),historicalPaid,historicalDue,historySource,allocations,company:{bin:process.env.INVOICE_COMPANY_BIN||'',...(staff?{authorizedName:invoice.authorized_person_name||'',designation:invoice.authorized_person_designation||''}:{}),name:process.env.INVOICE_COMPANY_NAME||'FeedMill',address:process.env.INVOICE_COMPANY_ADDRESS||'',phone:process.env.INVOICE_COMPANY_PHONE||'',email:process.env.INVOICE_COMPANY_EMAIL||''}}));
}
