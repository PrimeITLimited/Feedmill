import 'server-only';
import { nextId } from './db';
export const CUSTOMER_ROLES=['dealer','mill'];
export const TRADING_ROLES=['admin','moderator',...CUSTOMER_ROLES];
export const APPROVED=['active','inactive'];
export const idOf=x=>{const n=Number(x);if(!Number.isSafeInteger(n)||n<1)throw Error('Invalid identifier');return n;};
export const textOf=(x,max=500)=>{const s=String(x??'').trim();if(s.length>max)throw Error('Input is too long');return s;};
export async function assertActiveMarketer(db,id,session){
  const u=await db.collection('users').findOne({id:idOf(id),role:'marketer',status:'active'},{session,projection:{id:1}});
  if(!u) throw Error('Select an active marketer');
  // Serialize eligibility with marketer deactivation.
  const changed=await db.collection('users').updateOne({id:u.id,status:'active',role:'marketer'},{$inc:{registration_revision:1}},{session});
  if(changed.matchedCount!==1)throw Error('Marketer no longer active');
  return u.id;
}
export async function assignInitial(db,session,customerId,marketerId,actorId,at){
  if(marketerId==null)return;
  await db.collection('marketer_assignments').insertOne({id:await nextId('marketer_assignments',session),customer_id:customerId,marketer_id:marketerId,assigned_at:at,ended_at:null,assigned_by:actorId,ended_by:null,end_reason:null,reason:'Initial approved assignment'},{session});
}
// Both posting and reassigning acquire the same customer write fence.
export async function snapshotAttribution(db,session,customerId,allowInactive=false){
  const locked=await db.collection('users').updateOne({id:customerId,role:{$in:CUSTOMER_ROLES},status:{$in:allowInactive?APPROVED:['active']}},{$inc:{assignment_revision:1}},{session});
  if(locked.matchedCount!==1)throw Error('Customer is not active');
  const at=new Date();
  const a=await db.collection('marketer_assignments').findOne({customer_id:customerId,ended_at:null,assigned_at:{$lte:at}},{session});
  return {at,fields:{marketer_id:a?.marketer_id??null,marketer_assignment_id:a?.id??null}};
}
