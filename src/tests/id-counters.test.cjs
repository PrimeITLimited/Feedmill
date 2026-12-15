const test=require('node:test');
const assert=require('node:assert/strict');
const {allocateId,syncCounters,sequenceFloor}=require('../lib/id-counters.cjs');
// In-memory test double: evaluates only the aggregation operators used by the allocator.
function evaluate(e,row){
  if(typeof e==='string'&&e.startsWith('$')) return row[e.slice(1)];
  if(!e||typeof e!=='object')return e;
  const [op,a]=Object.entries(e)[0];
  const v=()=>a.map(x=>evaluate(x,row));
  switch(op){
    case '$type':return evaluate(a,row)===undefined?'missing':typeof evaluate(a,row);
    case '$isNumber':return typeof evaluate(a,row)==='number';
    case '$cond':return evaluate(a[0],row)?evaluate(a[1],row):evaluate(a[2],row);
    case '$and':return v().every(Boolean);
    case '$gte':return v()[0]>=v()[1];
    case '$lt':return v()[0]<v()[1];
    case '$eq':return v()[0]===v()[1];
    case '$trunc':return Math.trunc(evaluate(a,row));
    case '$max':return Math.max(...v());
    case '$add':{const values=v();if(values.some(x=>typeof x!=='number'))throw Error('invalid counter');return values.reduce((x,y)=>x+y,0);}
    default:throw Error(op);
  }
}
function fake(data={},initial={}){
  const counters=new Map(Object.entries(initial));
  const calls=[];
  return {counters,calls,collection(name){return {
    async findOne(q,o){calls.push(o?.session);if(name==='counters')return counters.has(q._id)?{value:counters.get(q._id)}:null;return (data[name]||[]).filter(x=>typeof x.id==='number').sort((a,b)=>b.id-a.id)[0]||null;},
    find(q,o){calls.push(o?.session);const [field,re]=Object.entries(q)[0];return (data[name]||[]).filter(x=>typeof x[field]==='string'&&re.test(x[field]));},
    async findOneAndUpdate(q,p,o){calls.push(o.session);assert.equal(o.upsert,true);assert.equal(o.returnDocument,'after');const row=counters.has(q._id)?{value:counters.get(q._id)}:{};const value=evaluate(p[0].$set.value,row);counters.set(q._id,value);return {value};},
    async updateOne(q,p,o){calls.push(o.session);counters.set(q._id,Math.max(counters.get(q._id)||0,p.$max.value));}
  };}};
}
test('missing and stale payment counters recover from highest ID, not count',async()=>{
  for(const initial of [{},{payments:1}]){const db=fake({payments:[{id:1},{id:114}]},initial);assert.equal(await allocateId(db,'payments'),115);assert.equal(await allocateId(db,'payments'),116);}
});
test('higher counter preserved; simultaneous allocations distinct in atomic test double',async()=>{
  const db=fake({payments:[{id:114}]},{payments:200});const ids=await Promise.all(Array.from({length:20},()=>allocateId(db,'payments')));assert.equal(new Set(ids).size,20);assert.equal(Math.min(...ids),201);assert.equal(Math.max(...ids),220);
});
test('shared user namespace and business code floors include party and legacy mill records',async()=>{
  const db=fake({users:[{id:20,mill_code:'MILL-012',dealer_code:'DLR-003'}],parties:[{id:25,code:'DLR-010'}]});assert.equal(await allocateId(db,'users'),26);assert.equal(await allocateId(db,'business_dealer'),11);assert.equal(await allocateId(db,'business_mill'),13);
});
test('repair dry run, monotonic apply and repeated repair',async()=>{
  const db=fake({payments:[{id:114}],orders:[{id:136}]},{orders:150});const session={};const plan=await syncCounters(db,{session});assert.equal(db.counters.has('payments'),false);assert.equal(plan.find(x=>x.name==='payments').target,114);await syncCounters(db,{session,apply:true});await syncCounters(db,{session,apply:true});assert.equal(db.counters.get('payments'),114);assert.equal(db.counters.get('orders'),150);assert.ok(db.calls.every(x=>x===session));
});
test('invalid and exhausted counters fail without allocating; unknown sequence rejected',async()=>{
  for(const value of [-1,1.5,'12',null,Number.MAX_SAFE_INTEGER]){const db=fake({}, {payments:value});await assert.rejects(allocateId(db,'payments'));assert.equal(db.counters.get('payments'),value);}
  await assert.rejects(sequenceFloor(fake(),'unknown'));
});
