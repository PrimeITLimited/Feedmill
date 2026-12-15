const { MongoClient } = require('mongodb');
const { syncCounters } = require('../lib/id-counters.cjs');
require('dotenv').config({path:'.env.local'});
async function main(){
  if(process.argv.slice(2).some(arg=>arg!=='--apply')) throw Error('Usage: node src/scripts/sync-counters.cjs [--apply]');
  if(!process.env.MONGODB_URI) throw Error('MONGODB_URI is required');
  const client=new MongoClient(process.env.MONGODB_URI);
  try {
    await client.connect();
    const db=client.db(process.env.MONGODB_DB||'feedmill');
    console.log(`Database: ${db.databaseName}`);
    if(!process.argv.includes('--apply')) {console.table(await syncCounters(db));console.log('Dry run; no changes.');return;}
    const session=client.startSession();
    try {
      const plan=await session.withTransaction(()=>syncCounters(db,{session,apply:true}),{readConcern:{level:'snapshot'},writeConcern:{w:'majority'}});
      console.table(plan);console.log('Counters synchronized. No business records changed.');
    } finally {await session.endSession();}
  } finally {await client.close();}
}
main().catch(e=>{console.error(e.message);process.exitCode=1;});
