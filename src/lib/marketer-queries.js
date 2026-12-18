import 'server-only';
import { database,plain,withTransaction } from './db';
import { CUSTOMER_ROLES,APPROVED } from './marketer-domain';
const userProjection={_id:0,id:1,name:1,username:1,email:1,phone:1,address:1,role:1,status:1,dealer_code:1,mill_code:1,employee_id:1,designation:1,created_at:1,introduced_at:1,introduced_by:1};
const invoiceScope={status:'posted',type:'sale'};
const sumDue={$sum:{$max:[0,{$subtract:['$total_minor',{$ifNull:['$allocated_minor',0]}]}]}};
const units=(field)=>({$sum:{$sum:{$ifNull:['$items.'+field,[]]}}});
const invoiceGroup={revenue:{$sum:'$total_minor'},due:sumDue,bags:units('bags'),grams:units('quantity_grams'),invoices:{$sum:1}};
const orderProjection={_id:0,id:1,order_code:1,user_id:1,status:1,total_cents:1,created_at:1,delivery_destination:1};
const itemProjection={_id:0,id:1,order_id:1,product_id:1,product_name:1,feed_code:1,quantity:1,fulfilled_qty:1,bag_size_kg:1,unit_price_cents:1};
const empty={revenue:0,due:0,bags:0,grams:0,invoices:0};
function merge(map,k){return map.find(x=>x._id===k)||empty}
async function currentCustomerIds(db,mid,session){
  const assignments=await db.collection('marketer_assignments').find({marketer_id:mid,ended_at:null},{session,projection:{_id:0,id:1,customer_id:1,assigned_at:1}}).toArray();
  return assignments;
}
async function recent(db,ids,session){
 if(!ids.length)return [];
 return db.collection('orders').find({user_id:{$in:ids}},{projection:orderProjection,session}).sort({created_at:-1,id:-1}).limit(15).toArray();
}
export async function marketerSummary(mid,admin=false){
 const db=await database();
 return withTransaction(async session=>{
  const m=await db.collection('users').findOne({id:mid,role:'marketer',...(admin?{}:{status:'active'})},{session,projection:{...userProjection,photo:1}});
  if(!m)throw Error('Marketer unavailable');
  const assignments=await currentCustomerIds(db,mid,session),ids=assignments.map(a=>a.customer_id);
  const customers=await db.collection('users').find({id:{$in:ids},role:{$in:CUSTOMER_ROLES},status:{$in:APPROVED}},{session,projection:userProjection}).sort({name:1}).toArray();
  const customerIds=customers.map(c=>c.id);
  const current=await db.collection('invoices').aggregate([{$match:{...invoiceScope,user_id:{$in:customerIds}}},{$group:{_id:'$user_id',...invoiceGroup}}],{session}).toArray();
  const attributed=await db.collection('invoices').aggregate([{$match:{...invoiceScope,marketer_id:mid}},{$group:{_id:'$user_id',...invoiceGroup}}],{session}).toArray();
  const months=await db.collection('invoices').aggregate([{$match:{...invoiceScope,marketer_id:mid}},{$group:{_id:{$dateToString:{format:'%Y-%m',date:{$toDate:'$posted_at'},timezone:'Asia/Dhaka'}},revenue:{$sum:'$total_minor'},bags:units('bags'),grams:units('quantity_grams')}},{$sort:{_id:1}}],{session}).toArray();
  const counts=await db.collection('orders').aggregate([{$match:{user_id:{$in:customerIds}}},{$group:{_id:'$user_id',orders:{$sum:1}}}],{session}).toArray();
  const attributedCount=await db.collection('orders').countDocuments({marketer_id:mid},{session});
  const registrations=await db.collection('users').find({introduced_by:mid,role:{$in:CUSTOMER_ROLES},status:{$in:['pending_approval','rejected']}},{session,projection:{_id:0,id:1,name:1,dealer_code:1,mill_code:1,role:1,status:1,created_at:1,review_reason:1}}).sort({created_at:-1}).toArray();
  const introductionCount=await db.collection('users').countDocuments({introduced_by:mid,role:{$in:CUSTOMER_ROLES}},{session});
  const recentOrders=await recent(db,customerIds,session);
  const rows=customers.map(c=>({...c,assigned_at:assignments.find(a=>a.customer_id===c.id)?.assigned_at,...merge(current,c.id),attributedRevenue:merge(attributed,c.id).revenue,orders:counts.find(x=>x._id===c.id)?.orders||0}));
  const totals=attributed.reduce((v,p)=>({revenue:v.revenue+p.revenue,bags:v.bags+p.bags,grams:v.grams+p.grams}),{revenue:0,bags:0,grams:0});
  const history=admin?await db.collection('marketer_assignments').find({marketer_id:mid},{session,projection:{_id:0}}).sort({assigned_at:-1}).toArray():[];
  const historyUsers=admin?await db.collection('users').find({id:{$in:history.map(x=>x.customer_id)}},{session,projection:{_id:0,id:1,name:1,dealer_code:1,mill_code:1}}).toArray():[];
  const historySales=admin?await db.collection('invoices').aggregate([{$match:{...invoiceScope,marketer_id:mid}},{$group:{_id:'$marketer_assignment_id',revenue:{$sum:'$total_minor'}}}],{session}).toArray():[];
  return plain({marketer:m,customers:rows,months:months.map(x=>({month:x._id,revenue:x.revenue,bags:x.bags,grams:x.grams})),registrations,history:history.map(a=>({...a,customer:historyUsers.find(u=>u.id===a.customer_id),revenue:historySales.find(h=>h._id===a.id)?.revenue||0})),recentOrders:recentOrders.map(o=>({...o,customer:customers.find(c=>c.id===o.user_id)?.name||''})),
    stats:{...totals,customers:rows.length,active:rows.filter(c=>c.status==='active').length,dealers:rows.filter(c=>c.role==='dealer').length,millers:rows.filter(c=>c.role==='mill').length,due:rows.reduce((n,c)=>n+c.due,0),orders:attributedCount,introductions:introductionCount,pending:registrations.filter(c=>c.status==='pending_approval').length,noOrders:rows.filter(c=>!c.orders).length}});
 });
}
async function assertScopedCustomer(db,session,mid,cid,admin){
 const a=await db.collection('marketer_assignments').findOne({marketer_id:mid,customer_id:cid,...(admin?{}:{ended_at:null})},{session,projection:{id:1,assigned_at:1}});
 if(!a)throw Error('Customer is not assigned to this marketer');
 const customer=await db.collection('users').findOne({id:cid,role:{$in:CUSTOMER_ROLES},status:{$in:APPROVED}},{session,projection:userProjection});
 if(!customer)throw Error('Customer not found');
 return customer;
}
export async function customerSalesDetail(mid,cid,admin){
 const db=await database();
 return withTransaction(async session=>{
  const customer=await assertScopedCustomer(db,session,mid,cid,admin);
  const totals=(await db.collection('invoices').aggregate([{$match:{...invoiceScope,user_id:cid}},{$group:{_id:null,...invoiceGroup}}],{session}).toArray())[0]||empty;
  const credited=(await db.collection('invoices').aggregate([{$match:{...invoiceScope,user_id:cid,marketer_id:mid}},{$group:{_id:null,...invoiceGroup}}],{session}).toArray())[0]||empty;
  const products=await db.collection('invoices').aggregate([{$match:{...invoiceScope,user_id:cid}},{$unwind:'$items'},{$group:{_id:'$items.product_id',name:{$first:'$items.product_name'},bags:{$sum:'$items.bags'},grams:{$sum:'$items.quantity_grams'},revenue:{$sum:'$items.line_total_minor'}}},{$sort:{bags:-1}}],{session}).toArray();
  const orders=await db.collection('orders').countDocuments({user_id:cid},{session});
  const active=await db.collection('marketer_assignments').findOne({customer_id:cid,ended_at:null},{session,projection:{_id:0,assigned_at:1,marketer_id:1}});
  return plain({customer,totals,credited,products:products.map(p=>({id:p._id,...p})),orders,recentOrders:await recent(db,[cid],session),assigned_at:active?.assigned_at});
 });
}
export async function marketerOrderDetail(mid,oid,admin){
 const db=await database();
 return withTransaction(async session=>{
  const o=await db.collection('orders').findOne({id:oid},{projection:orderProjection,session});
  if(!o)throw Error('Order not found');
  await assertScopedCustomer(db,session,mid,o.user_id,admin);
  const items=await db.collection('order_items').find({order_id:oid},{projection:itemProjection,session}).toArray();
  return plain({order:o,items});
 });
}
