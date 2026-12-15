// Stop all ERP writers and back up before applying. Accepted requests require manual reconciliation.
const {MongoClient}=require('mongodb');
const {rebuildDailyFinancials}=require('./seed-daily-financials.cjs');
require('dotenv').config({path:'.env.local'});
async function main(){
 const client=new MongoClient(process.env.MONGODB_URI); await client.connect();
 try{
 const db=client.db(process.env.MONGODB_DB||'feedmill');
 const requests=db.collection('refunds');
 const rows=await requests.find({status:{$in:['pending','accepted']}}).toArray();
 console.log(db.databaseName,rows.map(r=>({id:r.id,status:r.status,amount_minor:r.amount_minor})));
 if(!process.argv.includes('--apply'))return;
 if(rows.some(r=>r.status==='accepted'))throw Error('Accepted requests require reconciliation of actual disbursement before applying.');
 const session=client.startSession();
 try{await session.withTransaction(async()=>{
 for(const r of rows){
 const sources=r.reserved_receipts||[];
 if(!Number.isSafeInteger(r.amount_minor)||r.amount_minor<=0||sources.some(a=>!Number.isSafeInteger(a.amount_minor)||a.amount_minor<=0)||sources.reduce((n,a)=>n+a.amount_minor,0)!==r.amount_minor)throw Error(`Invalid reservation ${r.id}`);
 const claim=await requests.updateOne({_id:r._id,status:'pending'},{$set:{status:'declined',responded_at:new Date(),retired_request:true}},{session});
 if(claim.modifiedCount!==1)throw Error('Request changed; retry');
 for(const a of sources){const result=await db.collection('payments').updateOne({id:a.payment_id,party_id:r.party_id,erp:true,status:'processed'},{$inc:{unallocated_minor:a.amount_minor}},{session});if(result.modifiedCount!==1)throw Error('Missing receipt');}
 }
 });}finally{await session.endSession();}
 await rebuildDailyFinancials(client,db);
 }finally{await client.close();}
}
main().catch(e=>{console.error(e.message);process.exitCode=1;});
