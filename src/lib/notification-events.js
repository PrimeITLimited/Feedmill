import 'server-only';
import counters from './id-counters.cjs';
const customers=['dealer','mill'];
export async function writeNotice(db,session,entry){
  const col=db.collection('notifications');
  if(await col.findOne({event_key:entry.event_key,recipient_id:entry.recipient_id},{session,projection:{id:1}}))return;
  const id=await counters.allocateId(db,'notifications',session);
  await col.insertOne({id,...entry,read_at:null},{session});
}
export async function notifyAudit(db,session,log,eventId){
  const {actor_id:actor,entity,entity_id:id,action}=log;
  let record, section, eventType, title, message, recipientIds=[], staffRoles=['admin','moderator'];
  const event_key='audit:'+eventId.toString(),created_at=new Date(log.created_at);
  if(entity==='user'){
    record=await db.collection('users').findOne({id},{session,projection:{id:1,role:1,username:1,employee_id:1,dealer_code:1,mill_code:1,introduced_by:1,status:1}});
    if(!record)return;
    staffRoles=['admin'];section=record.role==='marketer'?'marketers':'users';
    const code=record.dealer_code||record.mill_code||record.employee_id||record.username;
    eventType=action==='register'?'customer.registered':action==='approve registration'?'customer.approved':action==='reject registration'?'customer.rejected':action==='reassign marketer'?'marketer.reassigned':record.role==='marketer'?'marketer.'+(action==='create'?'created':'updated'):'user.updated';
    title=action==='register'?'Customer registration awaiting review':action==='approve registration'?'Customer registration approved':action==='reject registration'?'Customer registration rejected':action==='reassign marketer'?'Customer assignment changed':'Account '+action;
    message=code+' — '+title;
    if(record.status==='active'||record.status==='inactive')recipientIds.push(id);
    if(['register','approve registration','reject registration'].includes(action)&&record.introduced_by)recipientIds.push(record.introduced_by);
    if(action==='reassign marketer')recipientIds.push(log.old_marketer_id,log.new_marketer_id);
    if(['approve registration','create'].includes(action)&&log.new_marketer_id)recipientIds.push(log.new_marketer_id);
  }else if(entity==='product'){
    record=await db.collection('products').findOne({id},{session,projection:{feed_code:1,sku:1,name:1}});
    if(!record)return;
    section='products';eventType='product.updated';title='Product catalog updated';message=(record.feed_code||record.sku||record.name)+' — '+action;
    // Durable product broadcast outbox; customers materialize unread messages on their next poll.
    await db.collection('activity_events').insertOne({type:eventType,entity_type:entity,entity_id:id,party_id:null,actor_id:actor,created_at,delivery_status:'pending',event_key,notification_audience:'customers',notification_title:title,notification_message:message,notification_section:section},{session});
  }else {
    const names={order:'orders',invoice:'invoices',payment:'payments',refund:'refunds'};
    if(!names[entity])return;
    record=await db.collection(names[entity]).findOne({id},{session,projection:{user_id:1,code:1,order_code:1}});
    if(!record)return;
    recipientIds.push(record.user_id);
    section=entity==='order'?(action==='invoice prepared'?'invoices':'orders'):entity==='invoice'?'invoices':'payments';
    if(entity==='invoice'&&['vehicle assigned','delivery confirmed'].includes(action))section='invoices';
    eventType=entity+'.'+action.replace(/[^a-z0-9]+/gi,'_').toLowerCase();
    title=entity==='order'&&action==='invoice prepared'?'Invoice prepared':entity.charAt(0).toUpperCase()+entity.slice(1)+' '+action.replaceAll('_',' ');
    message=(record.code||record.order_code||'Record '+id)+' — '+title;
  }
  const staff=await db.collection('users').find({role:{$in:staffRoles},status:'active'},{session,projection:{id:1}}).toArray();
  recipientIds.push(...staff.map(u=>u.id));
  const ids=[...new Set(recipientIds.filter(n=>Number.isSafeInteger(n)&&n!==actor))];
  const recipients=await db.collection('users').find({id:{$in:ids}},{session,projection:{id:1,role:1,status:1}}).toArray();
  for(const r of recipients){
    if(r.role==='marketer'&&entity!=='user')continue;
    const target=(entity==='user'&&r.id===id)?'profile':r.role==='marketer'?'users':section;
    await writeNotice(db,session,{event_key,recipient_id:r.id,event_type:eventType,entity_type:entity,entity_id:id,actor_id:actor,title,message,section:target,created_at});
  }
}
export async function materializeProductNotices(db,actor,transaction){
  if(!customers.includes(actor.role))return;
  const floor=new Date(actor.created_at||0);
  if(!Number.isFinite(+floor))return;
  // Bounded self-fanout; key is unique per recipient. No old legacy audit replay.
  const events=await db.collection('activity_events').aggregate([
    {$match:{notification_audience:'customers',created_at:{$gte:floor}}},
    {$sort:{created_at:-1,_id:-1}},{$lookup:{from:'notifications',let:{key:'$event_key'},pipeline:[{$match:{$expr:{$and:[{$eq:['$event_key','$$key']},{$eq:['$recipient_id',actor.id]}]}}},{$limit:1}],as:'existing'}},
    {$match:{'existing.0':{$exists:false}}},{$limit:20}
  ]).toArray();
  if(!events.length)return;
  await transaction(async session=>{
    for(const e of events)await writeNotice(db,session,{event_key:e.event_key,recipient_id:actor.id,event_type:e.type,entity_type:e.entity_type,entity_id:e.entity_id,actor_id:e.actor_id,title:e.notification_title,message:e.notification_message,section:'products',created_at:e.created_at});
  });
}
