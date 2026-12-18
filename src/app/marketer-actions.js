'use server';
import bcrypt from 'bcryptjs';
import { revalidatePath } from 'next/cache';
import { database,nextId,withTransaction,audit,plain } from '../lib/db';
import { requireUser } from '../lib/auth';
import { idOf,textOf,assertActiveMarketer,assignInitial,CUSTOMER_ROLES,APPROVED } from '../lib/marketer-domain';
import { marketerSummary, customerSalesDetail, marketerOrderDetail } from '../lib/marketer-queries';
import { validateModeratorPhoto } from '../lib/moderator-photo';
const finish=()=>{for(const p of ['/dashboard','/users','/marketers','/customer-sales'])revalidatePath(p);return {ok:true}};
const fail=e=>({error:e?.code===11000?'Username, email or code already exists':e.message||'Operation failed'});
const basic={_id:0,id:1,name:1,username:1,email:1,phone:1,address:1,role:1,status:1,employee_id:1,dealer_code:1,mill_code:1,designation:1,created_at:1,introduced_by:1,introduced_at:1,reviewed_at:1,review_reason:1};
export async function listActiveMarketers(){await requireUser('admin');const db=await database();return plain(await db.collection('users').find({role:'marketer',status:'active'},{projection:{_id:0,id:1,name:1,employee_id:1}}).sort({name:1}).toArray())}
export async function saveMarketer(input){
 try{
  const actor=await requireUser('admin'),db=await database(),users=db.collection('users');
  const name=textOf(input.name),username=textOf(input.username,40).toLowerCase(),email=textOf(input.email,254).toLowerCase();
  if(!name||!/^[a-z0-9._-]{3,40}$/.test(username)||email&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))throw Error('Enter a valid name, username and email');
  const password=String(input.password||'');if(!input.id||password||input.confirmPassword){if(password.length<8||Buffer.byteLength(password)>72||password!==String(input.confirmPassword||''))throw Error('Enter matching passwords of 8–72 bytes');}
  const hash=password?await bcrypt.hash(password,12):null;
  const photo=input.photo===undefined?{}:{photo:validateModeratorPhoto(input.photo)};
  const contact={...photo,name,username,email:email||null,phone:textOf(input.phone),address:textOf(input.address),designation:textOf(input.designation)||'Marketer'};
  await withTransaction(async session=>{
    if(input.id){
      const id=idOf(input.id);
      const r=await users.updateOne({id,role:'marketer'},{$set:{...contact,...(hash?{password_hash:hash}:{}),status:input.status==='inactive'?'inactive':'active',updated_at:new Date().toISOString()},$inc:{registration_revision:1}},{session});
      if(r.matchedCount!==1)throw Error('Marketer not found');
      await audit(actor.id,'update','user',id,session);
    }else{
      const id=await nextId('users',session),code='MKT-'+String(await nextId('business_marketer',session)).padStart(3,'0');
      await users.insertOne({id,...contact,role:'marketer',employee_id:code,dealer_code:null,status:'active',password_hash:hash,created_by:actor.id,created_at:new Date().toISOString()},{session});
      await audit(actor.id,'create','user',id,session);
    }
  });return finish();
 }catch(e){return fail(e)}
}
export async function reviewRegistration(input){
 try{
  const actor=await requireUser('admin'),db=await database(),id=idOf(input.id),approve=input.approve===true;
  if(input.approve!==true&&input.approve!==false)throw Error('Invalid decision');
  const reason=textOf(input.reason);if(!approve&&!reason)throw Error('Enter rejection reason');
  await withTransaction(async session=>{
    const user=await db.collection('users').findOne({id,role:{$in:CUSTOMER_ROLES},status:'pending_approval'},{session});
    if(!user)throw Error('Registration already reviewed');
    let mid=null;
    if(approve){
      mid=input.marketer_id===undefined?user.introduced_by??null:input.marketer_id===null||input.marketer_id===''?null:idOf(input.marketer_id);
      if(mid!==null)await assertActiveMarketer(db,mid,session);
    }
    const at=new Date(),status=approve?'active':'rejected';
    const r=await db.collection('users').updateOne({id,status:'pending_approval'},{$set:{status,reviewed_by:actor.id,reviewed_at:at,review_reason:reason||null,updated_at:at.toISOString()},$inc:{assignment_revision:1}},{session});
    if(r.modifiedCount!==1)throw Error('Registration already reviewed');
    if(approve){
      await db.collection('parties').insertOne({id,user_id:id,code:user.dealer_code||user.mill_code,business_name:user.name,classification:user.role,phone:user.phone||'',address:user.address||'',location_codes:['FACTORY-001'],status:'active',bin:user.dealer_profile?.organization?.bin||'',tin:user.dealer_profile?.organization?.tin||'',created_at:at.toISOString()},{session});
      await assignInitial(db,session,id,mid,actor.id,at);
    }
    await audit(actor.id,approve?'approve registration':'reject registration','user',id,session,{new_marketer_id:mid});
  });return finish();
 }catch(e){return fail(e)}
}
export async function reassignCustomer(input){
 try{
  const actor=await requireUser('admin'),db=await database(),id=idOf(input.customer_id),mid=idOf(input.marketer_id),reason=textOf(input.reason);
  if(!reason)throw Error('Reassignment reason is required');
  await withTransaction(async session=>{
    const locked=await db.collection('users').updateOne({id,role:{$in:CUSTOMER_ROLES},status:{$in:APPROVED}},{$inc:{assignment_revision:1}},{session});
    if(!locked.matchedCount)throw Error('Approved customer not found');
    const c=db.collection('marketer_assignments'),prior=await c.findOne({customer_id:id,ended_at:null},{session});
    if((prior?.id??null)!==(input.expected_assignment_id==null?null:idOf(input.expected_assignment_id)))throw Error('Assignment changed. Refresh and retry.');
    if(prior?.marketer_id===mid)throw Error('Customer is already assigned to this marketer');
    await assertActiveMarketer(db,mid,session);
    const at=new Date();
    if(prior){
      if(+at<=+prior.assigned_at)throw Error('Assignment too recent; retry');
      const r=await c.updateOne({id:prior.id,ended_at:null},{$set:{ended_at:at,ended_by:actor.id,end_reason:reason}},{session});
      if(r.modifiedCount!==1)throw Error('Assignment changed');
    }
    await c.insertOne({id:await nextId('marketer_assignments',session),customer_id:id,marketer_id:mid,assigned_at:at,ended_at:null,assigned_by:actor.id,ended_by:null,end_reason:null,reason},{session});
    await audit(actor.id,'reassign marketer','user',id,session,{old_marketer_id:prior?.marketer_id??null,new_marketer_id:mid});
  });return finish();
 }catch(e){return fail(e)}
}
export async function getMarketerAdmin(){
 await requireUser('admin');const db=await database();
 const [marketers,registrations,assignments,customers]=await Promise.all([
  db.collection('users').find({role:'marketer'},{projection:{...basic,photo:1}}).sort({id:1}).toArray(),
  db.collection('users').find({role:{$in:CUSTOMER_ROLES},status:{$in:['pending_approval','rejected']}},{projection:basic}).sort({created_at:-1}).toArray(),
  db.collection('marketer_assignments').find({ended_at:null},{projection:{_id:0,id:1,customer_id:1,marketer_id:1,assigned_at:1}}).toArray(),
  db.collection('users').find({role:{$in:CUSTOMER_ROLES},status:{$in:APPROVED}},{projection:basic}).sort({name:1}).toArray()
 ]);
 const stats=await db.collection('invoices').aggregate([{$match:{status:'posted',type:'sale',marketer_id:{$ne:null}}},{$group:{_id:'$marketer_id',revenue:{$sum:'$total_minor'}}}]).toArray();
 return plain({marketers:marketers.map(m=>({...m,assigned:assignments.filter(a=>a.marketer_id===m.id).length,revenue:stats.find(s=>s._id===m.id)?.revenue||0})),registrations,assignments,customers});
}
export async function getMarketerOverview(marketerId){
 const actor=await requireUser(['admin','marketer']);
 const id=actor.role==='marketer'?actor.id:idOf(marketerId);
 if(actor.role==='marketer'&&marketerId!=null&&idOf(marketerId)!==id)throw Error('Not authorized');
 return marketerSummary(id,actor.role==='admin');
}
export async function getMarketerCustomer(customerId,marketerId){
 const actor=await requireUser(['admin','marketer']);
 const id=actor.role==='marketer'?actor.id:idOf(marketerId);
 return customerSalesDetail(id,idOf(customerId),actor.role==='admin');
}
export async function getMarketerOrder(orderId,marketerId){
 const actor=await requireUser(['admin','marketer']);
 return marketerOrderDetail(actor.role==='marketer'?actor.id:idOf(marketerId),idOf(orderId),actor.role==='admin');
}
export async function getCustomerAssignment(customerId){
 await requireUser('admin');const db=await database(),id=idOf(customerId);
 const user=await db.collection('users').findOne({id,role:{$in:CUSTOMER_ROLES}},{projection:{_id:0,introduced_by:1,introduced_at:1}});
 if(!user)throw Error('Customer not found');
 const history=await db.collection('marketer_assignments').find({customer_id:id},{projection:{_id:0}}).sort({assigned_at:-1}).toArray();
 const mids=[...new Set([user.introduced_by,...history.map(a=>a.marketer_id)].filter(Boolean))];
 const marketers=await db.collection('users').find({id:{$in:mids},role:'marketer'},{projection:{_id:0,id:1,name:1,employee_id:1}}).toArray();
 return plain({user,history,marketers});
}
