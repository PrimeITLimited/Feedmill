import { NextResponse } from 'next/server';
import { currentUser } from '../../../lib/auth';
import { database,withTransaction } from '../../../lib/db';
import { materializeProductNotices } from '../../../lib/notification-events';
export const dynamic='force-dynamic';
const sections={admin:['overview','users','marketers','products','orders','payments','invoices','deliveries','ledger','profile'],moderator:['overview','users','products','orders','payments','invoices','deliveries','ledger','profile'],marketer:['overview','users','customer-sales','profile'],dealer:['overview','products','orders','payments','invoices','ledger','profile'],mill:['overview','products','orders','payments','invoices','ledger','profile']};
const json=(x,status=200)=>NextResponse.json(x,{status,headers:{'Cache-Control':'private, no-store'}});
async function visibility(db,user){
 const query={recipient_id:user.id,section:{$in:sections[user.role]||[]},event_type:{$nin:['payment.requested','payment.rejected','payment.reject_payment_request']}};
 if(user.role==='marketer'){
  const [current,applications]=await Promise.all([
   db.collection('marketer_assignments').distinct('customer_id',{marketer_id:user.id,ended_at:null}),
   db.collection('users').distinct('id',{introduced_by:user.id,status:{$in:['pending_approval','rejected']}})
  ]);
  query.$or=[
   {entity_type:'user',entity_id:user.id},
   {entity_type:'user',entity_id:{$in:[...current,...applications]}},
   {event_type:'marketer.reassigned'}
  ];
 }
 return query;
}
export async function GET(request){
 const user=await currentUser();if(!user)return json({error:'Unauthorized'},401);
 try{
  const db=await database();await materializeProductNotices(db,user,withTransaction);
  const q=await visibility(db,user),limit=40,raw=Number(new URL(request.url).searchParams.get('page')||1),page=Number.isSafeInteger(raw)&&raw>0&&raw<=500?raw:1;
  const col=db.collection('notifications');
  const [items,counts,total]=await Promise.all([col.find(q).sort({created_at:-1,id:-1}).skip((page-1)*limit).limit(limit).toArray(),col.aggregate([{$match:{...q,read_at:null}},{$group:{_id:'$section',total:{$sum:1}}}]).toArray(),col.countDocuments(q)]);
  return json({notifications:items.map(n=>({id:n.id,section:n.section,message:n.event_type==='payment.verify'?n.message.replace(/Payment verify(?:ied)?/gi,'Payment recorded'):n.message,title:['payment.verified','payment.verify','payment.record'].includes(n.event_type)?'Payment recorded':n.title,createdAt:n.created_at,unread:n.read_at==null})),counts:Object.fromEntries(counts.map(c=>[c._id,c.total])),total,page,pages:Math.max(1,Math.ceil(total/limit))});
 }catch{return json({error:'Unable to check notifications'},500)}
}
export async function POST(request){
 const user=await currentUser();if(!user)return json({error:'Unauthorized'},401);
 try{
  const db=await database(),q=await visibility(db,user),body=await request.json();
  if(body.all===true){}else if(Number.isSafeInteger(body.id)&&body.id>0)q.id=body.id;else if((sections[user.role]||[]).includes(body.section))q.section=body.section;else return json({error:'Invalid notification'},400);
  await db.collection('notifications').updateMany({...q,read_at:null},{$set:{read_at:new Date()}});
  return json({ok:true});
 }catch{return json({error:'Unable to mark notifications read'},500)}
}
