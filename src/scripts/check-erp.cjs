// Read-only current-state v2 reconciliation (no resets).
const {MongoClient}=require('mongodb');const assert=require('node:assert/strict');
const {schema}=require('./schema-v2.cjs');const {replay,zero}=require('../lib/daily-financials.cjs');
require('dotenv').config({path:'.env.local'});
const sum=(rows,fn)=>rows.reduce((n,x)=>{const v=n+fn(x);assert(Number.isSafeInteger(v),'Unsafe amount');return v},0);
async function main(){
 if(!process.env.MONGODB_URI||!process.env.MONGODB_DB)throw Error('Set MONGODB_URI and MONGODB_DB');
 const client=new MongoClient(process.env.MONGODB_URI,{serverSelectionTimeoutMS:10000});await client.connect();
 try{
  const db=client.db(process.env.MONGODB_DB);await db.command({ping:1});console.log('PASS Connected to '+db.databaseName);
  const hello=await db.admin().command({hello:1});assert(hello.setName||hello.msg==='isdbgrid','Transactions required');
  const names=new Set((await db.listCollections({},{nameOnly:true}).toArray()).map(c=>c.name));
  for(const n of Object.keys(schema))assert(names.has(n),'Missing collection: '+n);
  const d={};for(const n of Object.keys(schema))d[n]=await db.collection(n).find({},n==='users'?{projection:{password_hash:0,dealer_profile:0,photo:0}}:{}).toArray();
  const users=new Map(d.users.map(u=>[u.id,u])),orders=new Map(d.orders.map(o=>[o.id,o])),parties=new Map(d.parties.map(p=>[p.id,p]));
  for(const u of d.users){
   assert(['admin','moderator','dealer','mill','marketer'].includes(u.role),'Invalid role');
   const approved=['dealer','mill'].includes(u.role)&&['active','inactive'].includes(u.status);
   assert.equal(d.parties.filter(p=>p.user_id===u.id).length,approved?1:0,'Party approval mapping '+u.id);
  }
  for(const p of d.parties)assert(users.has(p.user_id),'Orphan party');
  for(const c of d.marketer_assignments){
   assert(users.get(c.marketer_id)?.role==='marketer'&&['dealer','mill'].includes(users.get(c.customer_id)?.role),'Assignment invalid');
   const peers=d.marketer_assignments.filter(a=>a.customer_id===c.customer_id&&a.id!==c.id);
   const end=a=>a.ended_at==null?Infinity:+new Date(a.ended_at);
   assert(!peers.some(a=>+new Date(a.assigned_at)<end(c)&&+new Date(c.assigned_at)<end(a)),'Overlapping assignments');
  }
  for(const b of d.stock_balances){
   const p=d.products.find(x=>x.id===b.product_id);assert(p&&p.stock===b.on_hand_bags&&b.reserved_bags>=0&&b.reserved_bags<=b.on_hand_bags,'Stock mismatch');
   const reserved=sum(d.order_items.filter(i=>i.product_id===b.product_id&&['approved','partially_fulfilled'].includes(orders.get(i.order_id)?.status)),i=>i.quantity-(i.fulfilled_qty||0));assert.equal(b.reserved_bags,reserved,'Reservation mismatch');
   assert.equal(sum(d.stock_movements.filter(m=>m.product_id===b.product_id&&(m.location_code||'FACTORY-001')===b.location_code),m=>m.change_qty),b.on_hand_bags,'Movement mismatch');
  }
  for(const o of d.orders){assert(users.has(o.user_id),'Order owner');assert.equal(sum(d.order_items.filter(i=>i.order_id===o.id),i=>i.quantity*i.unit_price_cents),o.total_cents,'Order total mismatch');}
  for(const i of d.invoices){
   assert(parties.get(i.party_id)?.user_id===i.user_id&&orders.get(i.order_id)?.user_id===i.user_id,'Invoice relationship');
   assert(Number.isSafeInteger(i.total_minor)&&Number.isSafeInteger(i.allocated_minor)&&i.allocated_minor>=0&&i.allocated_minor<=i.total_minor,'Invoice allocation');
   assert.equal(sum(d.payments.filter(p=>p.status==='processed'),p=>sum((p.allocations||[]).filter(a=>a.invoice_id===i.id),a=>a.amount_minor)),i.allocated_minor,'Invoice allocation history');
   assert.equal(sum(i.items,x=>x.line_total_minor),i.total_minor,'Invoice line totals');
   if(i.marketer_assignment_id!=null){const a=d.marketer_assignments.find(a=>a.id===i.marketer_assignment_id);assert(a&&a.customer_id===i.user_id&&a.marketer_id===i.marketer_id&&+new Date(a.assigned_at)<=+new Date(i.posted_at)&&(a.ended_at==null||+new Date(i.posted_at)<+new Date(a.ended_at)),'Invoice attribution mismatch');}
  }
  const keys=new Set(d.ledger_entries.map(l=>l.posting_key));assert.equal(keys.size,d.ledger_entries.length,'Duplicate ledger postings');
  const recomputed=replay(d),last=recomputed.at(-1),stored=d.daily_financials.sort((a,b)=>String(a._id).localeCompare(String(b._id))).at(-1);
  assert(stored,'Daily financial reporting is not initialized');
  for(const k of ['due_minor','global_unadjusted_minor','order_unadjusted_minor'])assert.equal((last?.totals||zero())[k],stored.totals?.[k],'Daily closing mismatch '+k);
  console.log('PASS roles, party ownership, assignments, stock, orders, invoices, ledger uniqueness and daily financial replay');
  for(const n of Object.keys(schema))console.log(n+': '+d[n].length);
 }finally{await client.close()}
}
main().catch(e=>{console.error('FAIL',e.message);process.exitCode=1});
