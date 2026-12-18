'use server';
import { paymentBalances, sumCredit, sumDue } from '../../lib/payment-balances';
import { orderQuantityKg, invoiceQuantityKg } from '../../lib/quantity';
import { database } from '../../lib/db';
import { requireUser } from '../../lib/auth';
import { partyForUser } from '../../lib/erp-db';

const REFERENCE_COLLECTIONS = {invoice:'invoices',payment:'payments',refund:'refunds'};
const STAFF = ['admin','moderator'];
const SECTIONS = new Set(['deliveries','pending-payments','invoices','payments','refunds','inventory','ledger','reports','users','orders']);
const rx = value => new RegExp(String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
const asPlain = x => JSON.parse(JSON.stringify(x));

/** Server-side, permission-scoped search. No browser-side filtering of a preloaded page. */
export async function searchErpRecords({ section, query = '', page = 1, status = 'all', limit: requestedLimit = 5, sortBy = 'newest', customer = '' } = {}) {
  const actor = await requireUser(['admin','moderator','dealer','mill']);
  if (!SECTIONS.has(section)) throw Error('Unknown section');
  const staff = STAFF.includes(actor.role);
  if (!staff && ['deliveries','pending-payments','inventory','reports','users'].includes(section)) throw Error('Not authorized');
  const db = await database();
  const party = staff ? null : await partyForUser(actor);
  const term = String(query).trim().slice(0,100);
  let current = Number.isSafeInteger(Number(page)) && Number(page)>0 ? Number(page) : 1;
  const limit = Number(requestedLimit) >= 5 && Number(requestedLimit) <= 100 && Number(requestedLimit)%5===0 ? Number(requestedLimit) : 5;
  const partyIds = term ? await db.collection('parties').find({ $or: [{ code: rx(term) }, { business_name: rx(term) }, { name: rx(term) }] }, { projection: { id: 1, user_id: 1 } }).toArray() : [];
  const ids = partyIds.map(p=>p.id);
  const userIds = partyIds.map(p=>p.user_id);
  if(term && section==='orders') { const matches=await db.collection('users').find({$or:[{name:rx(term)},{dealer_code:rx(term)},{mill_code:rx(term)},{email:rx(term)},{'dealer_profile.owner.name':rx(term)}]},{projection:{id:1}}).toArray(); userIds.push(...matches.map(u=>u.id)); }
  const orderMatches = term && ['invoices','payments','refunds'].includes(section) ? await db.collection('orders').find({order_code:rx(term),...(!staff?{user_id:actor.id}:{})},{projection:{id:1}}).toArray() : [];
  const matchingOrderIds = [Number(term)||-1,...orderMatches.map(o=>o.id)];
  let collection, filter = {}, sort = { created_at: -1, id: -1 };
  if (section === 'deliveries' || section === 'pending-payments' || section === 'orders') {
    collection = 'orders';
    if (section === 'deliveries') filter.status = { $in: ['approved','partially_fulfilled'] };
    if (section === 'pending-payments') { filter.status = { $in: ['approved','partially_fulfilled','ready_to_deliver','dispatched','delivered'] }; filter.$expr = { $gt: ['$total_cents', { $ifNull: ['$paid_cents', 0] }] }; }
    if (!staff) filter.user_id = actor.id;
    if (term) filter.$or = [{ order_code: rx(term) }, { status: rx(term) }, { id: Number(term) || -1 }, { user_id: { $in: userIds } }];
  } else if (section === 'invoices') {
    collection = 'invoices'; sort = { posted_at: -1, id: -1 };
    if (!staff) filter.party_id = party.id;
    if (term) filter.$or = [{ code: rx(term) }, { id: Number(term) || -1 }, { order_id: { $in: matchingOrderIds } }, { party_id: { $in: ids } }];
  } else if (section === 'payments') {
    filter.internal_allocation = {$ne:true};
    collection = 'payments'; filter.erp = true; filter.status='processed';
    if (!staff) filter.party_id = party.id;
    if (term) filter.$or = [{ code: rx(term) }, { id: Number(term) || -1 }, { reference: rx(term) }, { order_id: { $in: matchingOrderIds } }, { party_id: { $in: ids } }];
  } else if (section === 'refunds') {
    if (!['admin','moderator'].includes(actor.role)) throw Error('Forbidden');
    collection = 'refunds';
    if (!staff) filter.party_id = party.id;
    if (term) filter.$or = [{ code: rx(term) }, { reason: rx(term) }, { order_id: { $in: matchingOrderIds } }, { party_id: { $in: ids } }];
  } else if (section === 'inventory') {
    collection = 'stock_balances';
    if (term) {
      const products = await db.collection('products').find({ $or: [{ name: rx(term) }, { product_name: rx(term) }, { product_code: rx(term) }, { code: rx(term) }] }, { projection: { id: 1 } }).toArray();
      filter.product_id = { $in: products.map(p=>p.id).concat(Number(term) || -1) };
    }
    sort = { updated_at: -1, product_id: -1, _id: -1 };
  } else if (section === 'ledger' || section === 'reports') {
    collection = 'ledger_entries';
    if (!staff) filter.party_id = party.id;
    if (term) {
      const matches = await Promise.all(Object.entries(REFERENCE_COLLECTIONS).map(async ([type, name]) => {
        const records = await db.collection(name).find({code:rx(term),...(!staff?{party_id:party.id}:{})},{projection:{id:1}}).toArray();
        return {source_type:type,source_id:{$in:records.map(r=>r.id)}};
      }));
      filter.$or = [{ party_id: { $in: ids } }, { source_id: Number(term) || -1 }, { kind: rx(term) }, ...matches];
    }
    sort = { effective_at: -1, _id: -1 };
  } else if (section === 'users') {
    collection = 'users'; filter.role = { $in: ['dealer','mill'] }; filter.status={$in:['active','inactive']};
    if (term) filter.$or = [{ name: rx(term) }, { email: rx(term) }, { dealer_code: rx(term) }, { mill_code: rx(term) }, { id: Number(term) || -1 }];
  }
  if (staff && customer && collection !== 'stock_balances') {
    const customerId = Number(customer);
    const valid = Number.isSafeInteger(customerId) && customerId > 0;
    const account = valid ? await db.collection('parties').findOne({user_id:customerId}) : null;
    if (collection === 'orders' || collection === 'users') filter[collection === 'orders' ? 'user_id' : 'id'] = valid ? customerId : -1;
    else if (account) filter.party_id = account.id;
    else if (valid && collection !== 'ledger_entries') filter.user_id = customerId;
    else filter.party_id = -1;
  }
  if(section==='invoices' && ['ready_to_deliver','dispatched','delivered'].includes(status)) { if(status==='delivered') filter.delivery_status={$in:['delivered',null]}; else filter.delivery_status=status; }
  if (section === 'invoices' && ['sale','settled','outstanding'].includes(status)) {
    filter.status='posted'; filter.type='sale';
    if(status !== 'sale') filter.$expr = {[status==='settled'?'$gte':'$lt']:[{$ifNull:['$allocated_minor',0]},'$total_minor']};
  }
  if(section==='refunds' && status==='processing') filter.status={$in:['pending','accepted']};
  if (status !== 'all' && ['invoices','refunds','orders'].includes(section)) {
    if (status !== 'due' && !(section === 'orders' && ['open','overview_open','overview_completed','overview_closed','remaining','dispatched','cancelled_goods'].includes(status)) && !(section==='invoices' && ['sale','settled','outstanding','ready_to_deliver','dispatched','delivered'].includes(status)) && !(section==='refunds' && status==='processing') && section !== 'deliveries') filter.status = String(status).slice(0,30);
  }
  const col = db.collection(collection);
  let rows, total;
  if (section === 'orders') {
    const pipeline = [{$match: filter}, {$lookup:{from:'invoices',let:{order:'$id'},pipeline:[{$match:{$expr:{$and:[{$eq:['$order_id','$$order']},{$eq:['$status','posted']}]}}},{$group:{_id:null,total:{$sum:'$total_minor'},paid:{$sum:'$allocated_minor'},deliveryPending:{$sum:{$cond:[{$in:['$delivery_status',['ready_to_deliver','dispatched']]},1,0]}}}}],as:'invoiceTotals'}},
      {$set:{invoiced_cents:{$ifNull:[{$arrayElemAt:['$invoiceTotals.total',0]},0]},invoice_paid_cents:{$ifNull:[{$arrayElemAt:['$invoiceTotals.paid',0]},0]}}},
      {$set:{deliveryPending:{$ifNull:[{$arrayElemAt:['$invoiceTotals.deliveryPending',0]},0]},invoice_due_cents:{$subtract:['$invoiced_cents','$invoice_paid_cents']},applied_cents:'$invoice_paid_cents'}},
      ...(status==='due'?[{$match:{invoice_due_cents:{$gt:0}}}]:[]),
      ...(status==='open'?[{$lookup:{from:'order_items',localField:'id',foreignField:'order_id',as:'pendingItems'}},{$match:{$or:[{deliveryPending:{$gt:0}},{invoice_due_cents:{$gt:0}},{status:{$nin:['rejected','cancelled','partially_cancelled','delivered','completed']},$or:[{status:'pending'},{$expr:{$anyElementTrue:[{$map:{input:'$pendingItems',as:'item',in:{$gt:['$$item.quantity',{$ifNull:['$$item.fulfilled_qty',0]}]}}}]}}]}]}},{$unset:'pendingItems'}]:[])];
    if (['overview_open','overview_completed','overview_closed','remaining','dispatched','cancelled_goods'].includes(status)) {
      pipeline.push({$lookup:{from:'order_items',localField:'id',foreignField:'order_id',as:'overviewItems'}},{$set:{overviewClosed:{$in:['$status',['cancelled','partially_cancelled','rejected']]},overviewLeft:{$anyElementTrue:[{$map:{input:'$overviewItems',as:'i',in:{$gt:['$$i.quantity',{$ifNull:['$$i.fulfilled_qty',0]}]}}}]},overviewSent:{$anyElementTrue:[{$map:{input:'$overviewItems',as:'i',in:{$gt:[{$ifNull:['$$i.fulfilled_qty',0]},0]}}}]}}},{$set:{overviewOpen:{$or:[{$gt:['$deliveryPending',0]},{$gt:['$invoice_due_cents',0]},{$and:[{$not:['$overviewClosed']},{$or:[{$eq:['$status','pending']},'$overviewLeft']}]}]}}});
      const conditions={overview_open:{overviewOpen:true},overview_completed:{overviewOpen:false,overviewClosed:false},overview_closed:{overviewOpen:false,overviewClosed:true},remaining:{overviewClosed:false,overviewLeft:true},dispatched:{overviewSent:true},cancelled_goods:{overviewClosed:true,overviewLeft:true}};
      pipeline.push({$match:conditions[status]},{$unset:['overviewItems','overviewClosed','overviewLeft','overviewSent','overviewOpen']});
    }
    total = (await col.aggregate([...pipeline,{$count:'total'}]).toArray())[0]?.total || 0;
    if(current>Math.max(1,Math.ceil(total/limit))) current=1;
    const orderSort = sortBy==='oldest'?{created_at:1,id:1}:sortBy==='amountAsc'?{total_cents:1,created_at:-1,id:-1}:sortBy==='amountDesc'?{total_cents:-1,created_at:-1,id:-1}:{created_at:-1,id:-1};
    rows=await col.aggregate([...pipeline,{$sort:orderSort},{$skip:(current-1)*limit},{$limit:limit},{$lookup:{from:'payments',localField:'id',foreignField:'order_id',let:{owner:'$user_id'},pipeline:[{$match:{erp:true,status:'processed',$expr:{$eq:['$user_id','$$owner']}}},{$group:{_id:null,total:{$sum:{$max:[0,{$ifNull:['$unallocated_minor',0]}]}}}}],as:'orderCredits'}},{$set:{order_credit_cents:{$ifNull:[{$arrayElemAt:['$orderCredits.total',0]},0]}}},{$unset:'orderCredits'},{$lookup:{from:'users',localField:'user_id',foreignField:'id',as:'customerDoc'}},{$lookup:{from:'order_items',localField:'id',foreignField:'order_id',as:'items'}}]).toArray();
    rows=rows.map(({customerDoc,invoiceTotals,...o})=>{const u=customerDoc[0]||{};return {...o,customer:u.name||'Unknown',customer_code:u.dealer_code||u.mill_code||'',customer_email:u.email||'',customer_phone:u.phone||'',customer_address:u.address||'',customer_status:u.status||''};});
  } else {
    total=await col.countDocuments(filter);
    if(current>Math.max(1,Math.ceil(total/limit))) current=1;
    if(sortBy==='oldest') sort=Object.fromEntries(Object.entries(sort).map(([k,v])=>[k,-v]));
    rows=await col.find(filter,{projection:collection==='users'?{password_hash:0,dealer_profile:0}:collection==='invoices'&&!staff?{tp_cost_minor:0,authorized_person_name:0,authorized_person_designation:0}:undefined}).sort(sort).skip((current-1)*limit).limit(limit).toArray();
  }
  const relatedParties = await db.collection('parties').find({ $or: [{ id: { $in: [...new Set(rows.map(r=>r.party_id).filter(Boolean))] } }, { user_id: { $in: rows.map(r=>r.user_id).filter(Boolean) } }] }, { projection: { id: 1, user_id: 1, code: 1, business_name: 1 } }).toArray();
  const positions = await Promise.all(relatedParties.map(async p=>[p.id,await paymentBalances(db,{party_id:p.id})]));
  const partyBalanceMap = Object.fromEntries(positions);
  const partyMap = Object.fromEntries(relatedParties.map(p=>[p.id,p]));
  const userPartyMap = Object.fromEntries(relatedParties.map(p=>[p.user_id,p]));
  const productMap = section === 'inventory' ? Object.fromEntries((await db.collection('products').find({ id: { $in: rows.map(r=>r.product_id) } }, { projection: { id: 1, name: 1, product_name: 1, product_code: 1, code: 1 } }).toArray()).map(p=>[p.id,p])) : {};
  if (['orders','deliveries','pending-payments'].includes(section)) {
    const items = await db.collection('order_items').find({order_id: {$in: rows.map(r=>r.id)}}).toArray();
    const grouped = new Map();
    for (const item of items) {
      if (!grouped.has(item.order_id)) grouped.set(item.order_id, []);
      grouped.get(item.order_id).push(item);
    }
    for (const row of rows) row.quantity_kg = orderQuantityKg(grouped.get(row.id) || []);
  }
  if (section === 'invoices') for (const row of rows) row.quantity_kg = invoiceQuantityKg(row.items || []);
  // Resolve only references on this authorized page; never synthesize codes.
  if (['invoices','payments','refunds'].includes(section)) {
    const orders = await db.collection('orders').find({id:{$in:rows.map(r=>r.order_id).filter(id=>id!=null)},...(!staff?{user_id:actor.id}:{})},{projection:{id:1,order_code:1}}).toArray();
    const codes = new Map(orders.map(o=>[o.id,o.order_code]));
    for (const row of rows) row.order_reference = codes.get(row.order_id) || null;
  }
  if (['ledger','reports'].includes(section)) {
    await Promise.all(Object.entries(REFERENCE_COLLECTIONS).map(async ([type,name])=>{
      const relevant = rows.filter(r=>r.source_type===type);
      if (!relevant.length) return;
      const records = await db.collection(name).find({id:{$in:relevant.map(r=>r.source_id)},...(!staff?{party_id:party.id}:{})},{projection:{id:1,code:1,party_id:1,internal_allocation:1}}).toArray();
      const byId = new Map(records.map(r=>[r.id,r]));
      for (const row of relevant) {
        const record = byId.get(row.source_id);
        if (record && record.party_id===row.party_id) {
          row.source_reference = record.code || null;
          row.source_section = type==='refund' || record.internal_allocation ? null : name;
        }
      }
    }));
  }
  return asPlain({ rows, total, limit, page: current, pages: Math.max(1,Math.ceil(total/limit)), partyMap, partyBalanceMap, userPartyMap, productMap });
}

/** Fetch the complete selected order on demand; never depend on the dashboard's first page. */
export async function getOperationalOrder(orderId) {
  const actor = await requireUser(['admin','moderator','dealer','mill']);
  if (!STAFF.includes(actor.role)) throw Error('Not authorized');
  const id = Number(orderId);
  if (!Number.isSafeInteger(id) || id < 1) throw Error('Invalid order');
  const db = await database();
  const order = await db.collection('orders').findOne({ id });
  if (!order) throw Error('Order not found');
  const items = await db.collection('order_items').find({ order_id: id }).toArray();
  const party = await db.collection('parties').findOne({ user_id: order.user_id });
  const invoices = await db.collection('invoices').find({ order_id: id, status: 'posted' }).toArray();
  const ledger = party ? await db.collection('ledger_entries').aggregate([{ $match: { party_id: party.id } }, { $group: { _id: null, balance: { $sum: '$amount_minor' } } }]).toArray() : [];
  const balance = ledger[0]?.balance || 0;
  return asPlain({ order, items, party, balance, ...(party?await paymentBalances(db,{party_id:party.id}):{due:0,unadjusted:0}), invoiced: invoices.reduce((s,x)=>s+(x.total_minor||0),0) });
}

/** Search all customers in MongoDB, not just the dashboard's loaded snapshot. */
export async function searchCustomerBalances({ query = '', page = 1, limit: requestedLimit = 5, status = 'all', sortBy = 'newest', customer = '' } = {}) {
  const actor = await requireUser(STAFF);
  const db = await database();
  const q = String(query).trim().slice(0,100);
  let current = Number.isSafeInteger(Number(page)) && Number(page)>0 ? Number(page) : 1;
  const limit = Number(requestedLimit)>=5 && Number(requestedLimit)<=100 && Number(requestedLimit)%5===0 ? Number(requestedLimit):5;
  const filter = q ? { $or: [{ code: rx(q) }, { business_name: rx(q) }, { name: rx(q) }] } : {};
  if(customer) filter.user_id=Number.isSafeInteger(Number(customer))&&Number(customer)>0?Number(customer):-1;
  const pipeline=[{$match:filter},{$lookup:{from:'ledger_entries',let:{party:'$id'},pipeline:[{$match:{$expr:{$eq:['$party_id','$$party']}}},{$group:{_id:null,balance:{$sum:'$amount_minor'}}}],as:'entries'}},{$set:{balance:{$ifNull:[{$arrayElemAt:['$entries.balance',0]},0]}}},{$unset:'entries'},{$lookup:{from:'invoices',localField:'id',foreignField:'party_id',pipeline:[{$match:{status:'posted',type:'sale'}},{$group:{_id:null,value:{$sum:{$max:[0,{$subtract:['$total_minor',{$ifNull:['$allocated_minor',0]}]}]}}}}],as:'dues'}},{$lookup:{from:'payments',localField:'id',foreignField:'party_id',pipeline:[{$match:{erp:true,status:'processed',order_id:null}},{$group:{_id:null,value:{$sum:'$unallocated_minor'}}}],as:'credits'}},{$set:{due:{$ifNull:[{$arrayElemAt:['$dues.value',0]},0]},unadjusted:{$ifNull:[{$arrayElemAt:['$credits.value',0]},0]}}},{$unset:['dues','credits']},...(status==='unadjusted'?[{$match:{unadjusted:{$gt:0}}}]:status==='due'?[{$match:{due:{$gt:0}}}]:[])];
  const col=db.collection('parties');
  const total=(await col.aggregate([...pipeline,{$count:'total'}]).toArray())[0]?.total||0;
  const pages=Math.max(1,Math.ceil(total/limit));
  if(current>pages)current=1;
  const rows=await col.aggregate([...pipeline,{$sort:{created_at:sortBy==='oldest'?1:-1,id:sortBy==='oldest'?1:-1}},{$skip:(current-1)*limit},{$limit:limit}]).toArray();
  return asPlain({rows,total,page:current,pages,limit});
}

/** Resolve an order into its customer account for a contextual payment form. */
export async function getPaymentContextForOrder(orderId) {
  const actor = await requireUser([...STAFF,'dealer','mill']);
  const id = Number(orderId);
  if (!Number.isSafeInteger(id) || id < 1) throw Error('Invalid order ID');
  const db = await database();
  const order = await db.collection('orders').findOne({ id, ...(STAFF.includes(actor.role)?{}:{user_id:actor.id}) });
  if (!order) throw Error('Order not found');
  const party = await db.collection('parties').findOne({ user_id: order.user_id });
  if (!party) throw Error('Customer account not found');
  const entries = await db.collection('ledger_entries').aggregate([
    { $match: { party_id: party.id } },
    { $group: { _id: null, balance: { $sum: '$amount_minor' }, invoiced: { $sum: { $cond: [{ $eq: ['$kind', 'invoice'] }, '$amount_minor', 0] } }, received: { $sum: { $cond: [{ $eq: ['$kind', 'payment'] }, { $multiply: ['$amount_minor', -1] }, 0] } } } },
  ]).toArray();
  const balance = entries[0]?.balance || 0;
  const inv = await db.collection('invoices').find({order_id:id,status:'posted',type:'sale'}).toArray();
  const reserved = sumCredit(await db.collection('payments').find({order_id:id,erp:true,status:'processed'}).toArray());
  const allocated = inv.reduce((n,i)=>n+(i.allocated_minor||0),0);
  return asPlain({ ...party, balance, ...(await paymentBalances(db,{party_id:party.id})), order_due:sumDue(inv), order_reserved:reserved, order_allocated:allocated, order_remaining:Math.max(0,order.total_cents-allocated-reserved), invoiced: entries[0]?.invoiced || 0, received: entries[0]?.received || 0, order_code: order.order_code, order_id: order.id });
}

/** Read-only order overview, scoped to the authenticated customer or staff. */
export async function getOrderOverview(orderId) {
  const actor = await requireUser(['admin','moderator','dealer','mill']);
  const id = Number(orderId);
  if (!Number.isSafeInteger(id) || id < 1) throw Error('Invalid order');
  const db = await database();
  const order = await db.collection('orders').findOne({ id, ...(STAFF.includes(actor.role) ? {} : { user_id: actor.id }) });
  if (!order) throw Error('Order not found');
  const [items, invoices, credits] = await Promise.all([
    db.collection('order_items').find({ order_id: id }).sort({ id: 1 }).toArray(),
    db.collection('invoices').find({ order_id: id, status: 'posted' }, {projection:{tp_cost_minor:0,authorized_person_name:0,authorized_person_designation:0}}).sort({ id: 1 }).toArray(),
    db.collection('payments').find({ order_id: id, user_id: order.user_id, erp: true, status: 'processed' }, { projection: { unallocated_minor: 1 } }).toArray(),
  ]);
  const staff = STAFF.includes(actor.role);
  const missing = staff ? items.filter(i => i.original_price_cents == null) : [];
  const products = missing.length ? await db.collection('products').find({ id: { $in: missing.map(i => i.product_id) } }, { projection: { id: 1, price_cents: 1 } }).toArray() : [];
  const prices = new Map(products.map(p => [p.id, p.price_cents]));
  const overviewItems = items.map(i => {
    const { original_price_cents, ...line } = i;
    if (!staff) return line;
    return { ...line, original_price_cents: original_price_cents ?? null, current_catalog_price_cents: original_price_cents == null ? prices.get(i.product_id) ?? null : null };
  });
  return asPlain({ order: { ...order, order_credit_cents: sumCredit(credits) }, items: overviewItems, invoices });
}

export async function getOwnPaymentContext(){
  const actor=await requireUser(['dealer','mill']),db=await database(),party=await partyForUser(actor);
  return asPlain({id:party.id,code:party.code,business_name:party.business_name,...await paymentBalances(db,{party_id:party.id})});
}
