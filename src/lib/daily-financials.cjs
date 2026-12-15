const fields=['due_minor','global_unadjusted_minor','order_unadjusted_minor'];
const flows=['received_minor','refunded_minor'];
const zero=()=>Object.fromEntries([...fields,...flows].map(k=>[k,0]));
const dayKey=value=>{const d=new Date(value);if(!Number.isFinite(+d))throw Error('Invalid financial timestamp');return new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Dhaka',year:'numeric',month:'2-digit',day:'2-digit'}).format(d);};
const shift=(day,n)=>{const d=new Date(day+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10);};
function carry(doc){return Object.fromEntries(Object.entries(doc?.parties||{}).map(([id,p])=>[id,{...p,received_minor:0,refunded_minor:0}]));}
function totals(parties){const t=zero();for(const p of Object.values(parties))for(const k of [...fields,...flows]){t[k]+=p[k];if(!Number.isSafeInteger(t[k]))throw Error('Financial total overflow');}return t;}
function replay({invoices,payments,refunds,ledger_entries}){
 const events=new Map(), add=(at,id,k,n)=>{if(!Number.isSafeInteger(n))throw Error('Invalid amount');const day=dayKey(at);if(!events.has(day))events.set(day,[]);events.get(day).push([String(id),k,n]);};
 const receipts=new Map(payments.map(p=>[p.id,p])); const ledger=new Map(ledger_entries.map(l=>[l.posting_key,l]));
 for(const i of invoices.filter(i=>i.status==='posted'&&i.type==='sale'))add(i.posted_at,i.party_id,'due_minor',i.total_minor);
 for(const p of payments.filter(p=>p.erp&&p.status==='processed')){
  const k=p.order_id==null?'global_unadjusted_minor':'order_unadjusted_minor';
  const at=p.internal_allocation?p.created_at:ledger.get(`payment:${p.id}:credit`)?.effective_at;
  if(!at)throw Error(`Missing receipt posting ${p.id}`);
  add(at,p.party_id,k,p.internal_allocation?p.transferred_minor:p.amount_minor);
  if(!p.internal_allocation)add(at,p.party_id,'received_minor',p.amount_minor);
  if(p.internal_allocation)for(const s of p.source_receipts||[])add(at,p.party_id,p.payment_source==='order_credit_release'?'order_unadjusted_minor':'global_unadjusted_minor',-s.amount_minor);
  for(const a of p.allocations||[]){add(a.at,p.party_id,k,-a.amount_minor);add(a.at,p.party_id,'due_minor',-a.amount_minor);}
 }
 for(const r of refunds){if(!['pending','accepted','declined','refunded'].includes(r.status))throw Error('Unknown refund status');
  if(r.reserved_receipts?.length){for(const s of r.reserved_receipts){const p=receipts.get(s.payment_id);if(!p||p.party_id!==r.party_id)throw Error('Invalid refund source');const k=p.order_id==null?'global_unadjusted_minor':'order_unadjusted_minor';add(r.created_at,r.party_id,k,-s.amount_minor);if(r.status==='declined')add(r.responded_at,r.party_id,k,s.amount_minor);}}
  else if(r.status==='refunded')add(r.refunded_at,r.party_id,r.order_id==null?'global_unadjusted_minor':'order_unadjusted_minor',-r.amount_minor);
  else throw Error('Missing refund reservation history');
  if(r.status==='refunded')add(r.refunded_at,r.party_id,'refunded_minor',r.amount_minor);
 }
 let previous;const docs=[];for(const day of [...events.keys()].sort()){const parties=carry(previous);for(const [id,k,n] of events.get(day)){parties[id]??=zero();parties[id][k]+=n;}for(const p of Object.values(parties))for(const k of [...fields,...flows])if(!Number.isSafeInteger(p[k])||p[k]<0)throw Error(`Invalid historical balance ${day} ${k}: ${p[k]}`);previous={_id:day,business_date:day,parties,totals:totals(parties)};docs.push(previous);}
 const expected={};for(const i of invoices.filter(i=>i.status==='posted'&&i.type==='sale')){expected[i.party_id]??=zero();expected[i.party_id].due_minor+=i.total_minor-(i.allocated_minor||0);}for(const p of payments.filter(p=>p.erp&&p.status==='processed')){expected[p.party_id]??=zero();expected[p.party_id][p.order_id==null?'global_unadjusted_minor':'order_unadjusted_minor']+=p.unallocated_minor||0;}for(const [id,p] of Object.entries(expected))for(const k of fields)if(p[k]!==previous?.parties[id]?.[k])throw Error(`Closing reconciliation failed: ${id} ${k}`);
 return docs;
}
module.exports={fields,flows,zero,dayKey,shift,carry,totals,replay};
