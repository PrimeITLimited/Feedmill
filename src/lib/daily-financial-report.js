import 'server-only';
import model from './daily-financials.cjs';
const {dayKey,shift,zero,carry,totals}=model;
// Called once at the end of each financial transaction, in the same session.
export async function updateDailyFinancials(db,session,partyId,{received=0,refunded=0}={}){
 const now=new Date(),day=dayKey(now),c=db.collection('daily_financials');
 const last=await c.findOne({}, {sort:{_id:-1},session});
 if(!last)throw Error('Initialize daily financial reporting before posting (seed-daily-financials.cjs).');
 if(last._id>day)throw Error('Financial business date precedes latest reporting date; reconcile first.');
 const parties=last._id===day?last.parties:carry(last);
 const p=parties[partyId]||zero();
 const invoices=await db.collection('invoices').find({party_id:partyId,status:'posted',type:'sale'},{session,projection:{total_minor:1,allocated_minor:1}}).toArray();
 const payments=await db.collection('payments').find({party_id:partyId,erp:true,status:'processed'},{session,projection:{order_id:1,unallocated_minor:1}}).toArray();
 const next={...zero(),received_minor:p.received_minor+received,refunded_minor:p.refunded_minor+refunded};
 for(const i of invoices)next.due_minor+=Math.max(0,i.total_minor-(i.allocated_minor||0));
 for(const r of payments)next[r.order_id==null?'global_unadjusted_minor':'order_unadjusted_minor']+=Math.max(0,r.unallocated_minor||0);
 parties[partyId]=next;
 const summary=totals(parties);
 if(Buffer.byteLength(JSON.stringify(parties))>8*1024*1024)throw Error('Daily reporting document requires partitioning; contact administrator.');
 if(last._id===day){
  const delta=Object.fromEntries(Object.keys(next).map(k=>[`totals.${k}`,next[k]-p[k]]));
  await c.updateOne({_id:day},{$set:{[`parties.${partyId}`]:next,updated_at:now},$inc:delta},{session});
 }else await c.updateOne({_id:day},{$set:{business_date:day,parties,totals:summary,updated_at:now},$setOnInsert:{created_at:now}},{session,upsert:true});
}
export async function readDailyFinancials(db,partyId,end,period){
 const today=dayKey(new Date());end=end||today;
 if(![7,14].includes(period)||!/^\d{4}-\d{2}-\d{2}$/.test(end)||shift(end,0)!==end||end>today)throw Error('Invalid reporting period');
 const c=db.collection('daily_financials'),start=shift(end,1-period),projection=partyId==null?{totals:1}:{[`parties.${partyId}`]:1};
 const opening=await c.findOne({_id:{$lt:start}},{sort:{_id:-1},projection});
 const docs=await c.find({_id:{$gte:start,$lte:end}},{projection}).sort({_id:1}).toArray();
 if(!opening&&!docs.length&&!(await c.findOne({},{projection:{_id:1}})))throw Error('Financial reporting has not been initialized.');
 const pick=d=>partyId==null?d?.totals:d?.parties?.[partyId];let previous=pick(opening)||zero();const byDay=new Map(docs.map(d=>[d._id,d]));
 return Array.from({length:period},(_,i)=>{const day=shift(start,i),doc=byDay.get(day);previous=doc?(pick(doc)||zero()):{...previous,received_minor:0,refunded_minor:0};const {received_minor:paid,due_minor:due,global_unadjusted_minor:advance,order_unadjusted_minor:reserved}=previous;return {day,paid,due,advance,reserved,total:paid+due+advance};});
}
