const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{execFileSync}=require('node:child_process'),{BSON}=require('mongodb');
const root=path.resolve(__dirname,'../..'),read=p=>fs.readFileSync(path.join(root,p),'utf8');
const {schema}=require('../scripts/schema-v2.cjs');
test('all canonical fixtures can be parsed by the actual MongoDB driver',()=>{
 for(const n of Object.keys(schema))assert(Array.isArray(BSON.EJSON.parse(read('seed-data/'+n+'.json'))));
});
test('seed fixtures validate against the actual schema',()=>{
 const out=execFileSync(process.execPath,[path.join(root,'src/scripts/validate-seed-v2.cjs')],{encoding:'utf8'});assert.match(out,/PASS: seed fixtures match the schema/);
});
test('marketer route and server permission boundary is explicit',()=>{
 const route=read('src/app/[section]/page.jsx'),actions=read('src/app/actions.js'),marketer=read('src/app/marketer-actions.js'),q=read('src/lib/marketer-queries.js');
 assert.match(route,/\['dashboard','users','customer-sales','profile'\]\.includes\(section\)/);
 assert.match(actions,/Marketers can only register new customers/);
 assert.match(actions,/marketing\?'pending_approval':'active'/);
 assert.match(actions,/requireUser\(\['dealer', 'mill'\]\)/);
 assert.match(marketer,/const actor=await requireUser\('admin'\).*?id=idOf\(input\.id\)/s);
 assert.match(q,/admin\?\{\}:\{ended_at:null\}/);
 assert.doesNotMatch(q,/password_hash|dealer_profile|ledger_entries|collection\('payments'\)/);
});
test('assignment and invoice snapshots use the same customer mutation fence',()=>{
 assert.match(read('src/lib/marketer-domain.js'),/\$inc:\{assignment_revision:1\}/);
 assert.match(read('src/app/marketer-actions.js'),/expected_assignment_id/);
 assert.match(read('src/app/erp/actions.js'),/snapshotAttribution\(db,session,order.user_id,true\)/);
 const idx=schema.marketer_assignments.indexes.find(i=>i.key.customer_id===1&&i.unique&&i.partialFilterExpression);assert(idx);
});
test('notification read state is server-scoped and persisted per recipient',()=>{
 assert(schema.notifications.indexes.some(i=>i.unique&&i.key.event_key===1&&i.key.recipient_id===1));
 const route=read('src/app/api/activity-notifications/route.js');assert.match(route,/recipient_id:user.id/);assert.match(route,/read_at:new Date\(\)/);assert.match(route,/private, no-store/);
});

test('reset accepts configured application database and only requires ERP_ALLOW_RESET=YES',()=>{
 const {seedOptions}=require('../scripts/seed-erp.cjs');
 const env={MONGODB_URI:'mongodb://example.invalid',MONGODB_DB:'FeedMill_fresh'};
 assert.deepEqual(seedOptions(['--fresh'],env),{name:'FeedMill_fresh',reset:false});
 assert.throws(()=>seedOptions(['--reset'],env),/ERP_ALLOW_RESET=YES/);
 for(const name of ['FeedMill','FeedMill_fresh','FeedMill_dev','my-test-db','client_database']){
  assert.deepEqual(seedOptions(['--reset'],{...env,MONGODB_DB:name,ERP_ALLOW_RESET:'YES',NODE_ENV:'production',ERP_SEED_CONFIRM_DB:'stale-name'}),{name,reset:true});
 }
 assert.throws(()=>seedOptions(['--fresh','--reset'],env),/exactly one/);
 for(const name of ['admin','local','config',''])assert.throws(()=>seedOptions(['--reset'],{...env,MONGODB_DB:name,ERP_ALLOW_RESET:'YES'}),/application database/);
});
test('fresh mode rejects records in any seeded collection',async()=>{
 const {assertEmpty}=require('../scripts/seed-erp.cjs');
 const fakeDb=populated=>({collection:name=>({findOne:async()=>name===populated?{_id:1}:null})});
 await assertEmpty(fakeDb(null));
 await assert.rejects(assertEmpty(fakeDb('payments')),/already contains records/);
});
test('seed uses editable fixture values, counts and existing password hashes', async()=>{
 const {readSeed,validateSeed,makeSeed,needsSeedPassword}=require('../scripts/validate-seed-v2.cjs');
 const bcrypt=require('bcryptjs'), fixtures=readSeed();
 const hash=await bcrypt.hash('test-only-password',4);
 const existingHash=await bcrypt.hash('another-test-password',4);
 const original=fixtures.users[0];
 // Reproduce the reported nonzero stock error and also change IDs/counts.
 fixtures.products[0].stock=200;
 fixtures.products[0].stock_units=200;
 fixtures.stock_balances[0].on_hand_bags=200;
 fixtures.stock_balances[0].reserved_bags=10;
 fixtures.products.push({...fixtures.products[0],id:100,sku:'TEST-100',feed_code:'TEST-100',stock:500,stock_units:500});
 fixtures.users.push({...original,id:9,username:'secondadmin',password_hash:existingHash,created_at:'2026-12-17T19:00:00.000Z'});
 fixtures.users.push({...original,id:11,username:'thirdadmin',created_at:'2026-12-17T20:00:00.000Z'});
 fixtures.counters.find(c=>c._id==='products').value=120;
 fixtures.daily_financials[0].totals.due_minor=200;
 const report=validateSeed(fixtures);
 assert.equal(report.counts.products,fixtures.products.length);
 assert.equal(report.counts.users,fixtures.users.length);
 assert(needsSeedPassword(fixtures));
 const seeded=makeSeed(fixtures,hash);
 assert(await bcrypt.compare('test-only-password',seeded.users[0].password_hash));
 assert.equal(seeded.users[1].password_hash,existingHash);
 assert.equal(seeded.users[2].password_hash,hash);
 assert.equal(original.password_hash,'__GENERATED_BY_SEED__');
 assert.equal(seeded.users[1].created_at,'2026-12-17T19:00:00.000Z');
 for(const [name,rows] of Object.entries(fixtures))if(name!=='users')assert.deepEqual(seeded[name],rows);
 assert(!needsSeedPassword(seeded));
 assert.deepEqual(makeSeed(seeded),seeded);
 validateSeed(seeded);
});
test('seed rejects real schema errors with collection, record and field',()=>{
 const {readSeed,validateSeed}=require('../scripts/validate-seed-v2.cjs');
 const fixtures=readSeed();
 fixtures.products[0].stock=-1;
 assert.throws(()=>validateSeed(fixtures),/products\[0\]\.stock must be >= 0/);
 fixtures.products[0].stock=200;
 fixtures.users[0].password_hash='not-a-valid-hash';
 assert.throws(()=>validateSeed(fixtures),/users\[0\]\.password_hash/);
 fixtures.users[0].password_hash='__GENERATED_BY_SEED__';
 fixtures.products.push({...fixtures.products[0]});
 assert.throws(()=>validateSeed(fixtures),/products contains duplicates/);
});
test('repeated resets replace all known collection data with the latest supplied fixtures', async()=>{
 const {writeSeed}=require('../scripts/seed-erp.cjs');
 const {readSeed,makeSeed}=require('../scripts/validate-seed-v2.cjs');
 const store=Object.fromEntries(Object.keys(schema).map(name=>[name,[{old:true}]]));
 store.unrelated=[{keep:true}];
 const session={withTransaction:async fn=>fn()};
 const db={collection:name=>({
  deleteMany:async(filter,options)=>{assert.equal(options.session,session);store[name]=[];},
  insertMany:async(docs,options)=>{assert.equal(options.session,session);store[name].push(...structuredClone(docs));}
 })};
 const fixtures=readSeed();
 const data=makeSeed(fixtures,'$2b$12$'+'A'.repeat(53));
 await writeSeed(db,session,data,true);
 for(const name of Object.keys(schema))assert.deepEqual(store[name],data[name]);
 data.products[0].stock=200;
 data.products[0].stock_units=200;
 await writeSeed(db,session,data,true);
 for(const name of Object.keys(schema))assert.deepEqual(store[name],data[name]);
 assert.deepEqual(store.unrelated,[{keep:true}]);
});
