/** QA initialization into a new empty database only. */
const { MongoClient } = require('mongodb');
const { syncCounters } = require('../lib/id-counters.cjs');
const bcrypt = require('bcryptjs');
const fs = require('fs');
const path = require('path');
require('dotenv').config({ path: '.env.local' });
const base = path.resolve(__dirname, '../../seed-data');
const collections = ['users','parties','locations','products','orders','order_items','invoices','payments','ledger_entries','stock_balances','stock_movements','activity_events','import_batches','audit_logs','notification_read_states','refunds','counters'];
async function main() {
  if (!process.argv.includes('--initialize')) throw Error('Explicit --initialize flag required by existing command; only an empty QA database is accepted.');
  
  const password = process.env.ERP_SEED_PASSWORD;
  if (!password || password.length < 12) throw Error('ERP_SEED_PASSWORD must be set to at least 12 characters');
  const uri = process.env.MONGODB_URI;
  if (!uri) throw Error('MONGODB_URI is required');
  const client = new MongoClient(uri);
  await client.connect();
  try {
    const target = process.env.ERP_SEED_DB;
    if (!target || !/^FeedMill_QA_[A-Za-z0-9_]+$/.test(target)) throw Error('Set ERP_SEED_DB to a separate FeedMill_QA_* database');
    const db = client.db(target);
    for (const name of collections) if (await db.collection(name).countDocuments({})) throw Error('Target database is not empty; choose a new QA database');
    const hello = await db.admin().command({ hello: 1 });
    if (!hello.setName && hello.msg !== 'isdbgrid') throw Error('ERP requires MongoDB replica set (rs0)');
    for(const idx of await db.collection('users').indexes().catch(e=>{if(e.code===26)return [];throw e;})) if(idx.key.email===1 && !idx.partialFilterExpression) await db.collection('users').dropIndex(idx.name);
    // Empty QA database only; never delete existing records.
    const date = new Date().toISOString();
    const hash = await bcrypt.hash(password, 12);
    for (const name of ['users','parties','locations','products','stock_balances','stock_movements','orders','order_items','invoices','payments','ledger_entries','activity_events','import_batches','audit_logs','notification_read_states','refunds']) {
      const file = path.join(base, `${name}.json`);
      const docs = (fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : []).map(row => {
        const x = JSON.parse(JSON.stringify(row));
        for (const [k,v] of Object.entries(x)) if (v === '__SEED_DATE__') x[k] = date;
        if(name==='invoices') Object.assign(x,{delivery_status:'ready_to_deliver',delivery_destination:'',vehicle_type:'',vehicle_number:'',authorized_person_name:'',authorized_person_designation:'',tp_cost_minor:null,dispatched_at:null,dispatched_by:null,delivered_at:null,delivered_by:null,...x});
        for (const field of ({invoices:['posted_at','dispatched_at','delivered_at'],ledger_entries:['effective_at','created_at'],activity_events:['created_at'],refunds:['created_at','refunded_at']}[name] || [])) if(x[field]) x[field]=new Date(x[field]);
        if(name==='payments') for(const a of x.allocations || []) a.at=new Date(a.at);
        if (name === 'users') { x.password_hash = hash; if(!x.email) x.email=null; }
        return x;
      });
      if (docs.length) await db.collection(name).insertMany(docs);
      console.log(`${name}: ${docs.length}`);
    }
    const indexes = [
      ['users',{id:1},{unique:true}],['users',{username:1},{unique:true}],['users',{email:1},{unique:true,partialFilterExpression:{email:{$type:'string'}}}],
      ['users',{dealer_code:1},{unique:true,partialFilterExpression:{dealer_code:{$type:'string'}}}],
      ['parties',{id:1},{unique:true}],['parties',{user_id:1},{unique:true}],['parties',{code:1},{unique:true}],
      ['locations',{code:1},{unique:true}],['products',{id:1},{unique:true}],['products',{sku:1},{unique:true}],
      ['orders',{id:1},{unique:true}],['orders',{order_code:1},{unique:true}],
      ['order_items',{id:1},{unique:true}],['invoices',{id:1},{unique:true}],['invoices',{code:1},{unique:true}],
      ['payments',{id:1},{unique:true}],['refunds',{id:1},{unique:true}],['refunds',{user_id:1,created_at:-1},{}],['ledger_entries',{posting_key:1},{unique:true}],
      ['stock_balances',{location_code:1,product_id:1},{unique:true}],
      ['ledger_entries',{party_id:1,effective_at:1},{}],['invoices',{party_id:1,posted_at:-1},{}],['invoices',{delivery_status:1,posted_at:-1},{}],
      ['payments',{party_id:1,created_at:-1},{}],['stock_movements',{product_id:1,created_at:-1},{}],
    ];
    for (const [name,key,options] of indexes) await db.collection(name).createIndex(key,options);
    await syncCounters(db, { apply: true });
    console.log('QA dataset initialized. Accounts use ERP_SEED_PASSWORD. Catalogue prices are fictional.');
  } finally { await client.close(); }
}
main().catch(e => { console.error(e.message); process.exitCode=1; });
