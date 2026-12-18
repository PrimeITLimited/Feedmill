// Production/non-demo preparation is additive only. Back up and stop writers first.
const {MongoClient}=require('mongodb');const {ensureSchema}=require('./schema-v2.cjs');const {syncCounters}=require('../lib/id-counters.cjs');
require('dotenv').config({path:'.env.local'});
async function main(){
 const name=process.env.MONGODB_DB;if(!name||process.env.ERP_SCHEMA_CONFIRM_DB!==name||!process.argv.includes('--apply'))throw Error('Set ERP_SCHEMA_CONFIRM_DB to exact MONGODB_DB, stop writers, back up, then pass --apply.');
 if(!process.env.MONGODB_URI)throw Error('Missing MONGODB_URI');
 const client=new MongoClient(process.env.MONGODB_URI,{serverSelectionTimeoutMS:10000});await client.connect();
 try{
  const db=client.db(name);await ensureSchema(db);
  await syncCounters(db,{apply:true});
  console.log('Additive indexes/collections/counters prepared. Existing records were not rewritten. Review schema-v2 migration notes before production cutover.');
 }finally{await client.close()}
}
main().catch(e=>{console.error('FAIL',e.message);process.exitCode=1});
