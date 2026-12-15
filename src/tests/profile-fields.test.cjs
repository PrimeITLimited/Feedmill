const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const profile=()=>import('../lib/dealer-profile.js');
test('empty customer profile is accepted',async()=>{
 const {validateDealerProfile}=await profile();
 const p=validateDealerProfile({});
 assert.equal(p.organization.name,''); assert.equal(p.owner.mobile,'');
 assert.equal(p.owner.bank.account_holder_name,''); assert.equal(p.nominee.bank.account_holder_name,'');
});
test('owner and nominee bank holder names are independent',async()=>{
 const {validateDealerProfile}=await profile();
 const p=validateDealerProfile({owner:{bank:{account_holder_name:' Owner ',account_number:'001'}},nominee:{bank:{account_holder_name:'Nominee'}}});
 assert.equal(p.owner.bank.account_holder_name,'Owner'); assert.equal(p.owner.bank.account_number,'001'); assert.equal(p.nominee.bank.account_holder_name,'Nominee');
 assert.throws(()=>validateDealerProfile({owner:{email:'invalid'}}),/Invalid email/);
});
test('customer seed records contain both optional bank holder fields',()=>{
 const users=JSON.parse(fs.readFileSync(path.join(__dirname,'../../seed-data/users.json'),'utf8'));
 for(const u of users.filter(u=>['dealer','mill'].includes(u.role))) for(const k of ['owner','nominee']) assert.equal(u.dealer_profile[k].bank.account_holder_name,'');
});
test('three independent bank accounts preserve routing and SWIFT strings',async()=>{
 const {validateDealerProfile}=await profile();
 const p=validateDealerProfile({organization:{bank:{routing_number:'001234567',swift_code:'TESTBDDH'}},owner:{bank:{routing_number:'002'}},nominee:{bank:{swift_code:'OTHERBDDH'}}});
 assert.equal(p.organization.bank.routing_number,'001234567'); assert.equal(p.organization.bank.swift_code,'TESTBDDH'); assert.equal(p.owner.bank.routing_number,'002'); assert.equal(p.nominee.bank.swift_code,'OTHERBDDH'); assert.equal(p.nominee.bank.routing_number,'');
 assert.equal(validateDealerProfile({}).organization.bank.swift_code,'');
});
test('seed includes new optional bank fields and moderator employment data',()=>{
 const users=JSON.parse(fs.readFileSync(path.join(__dirname,'../../seed-data/users.json'),'utf8'));
 for(const u of users.filter(u=>['dealer','mill'].includes(u.role))) for(const k of ['organization','owner','nominee']) for(const f of ['name','account_holder_name','account_number','branch','routing_number','swift_code']) assert.equal(typeof u.dealer_profile[k].bank[f],'string');
 for(const u of users.filter(u=>u.role==='moderator')) {assert.equal(typeof u.employee_id,'string');assert.equal(typeof u.designation,'string');}
});
