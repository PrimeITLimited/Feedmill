// Shared by runtime and maintenance scripts. Never allocate from document counts.
const names = ['users','products','orders','order_items','invoices','payments','refunds','business_dealer','business_mill','business_marketer','marketer_assignments','notifications'];
function checked(value, label) {
  if (!Number.isSafeInteger(value) || value < 0) throw Error(`Invalid ${label}: expected a nonnegative safe integer`);
  return value;
}
async function highestId(db, collection, session) {
  const row = await db.collection(collection).findOne({id: {$type:'number'}}, {sort:{id:-1}, projection:{id:1,_id:0}, session});
  return checked(row?.id ?? 0, `${collection} ID`);
}
async function sequenceFloor(db, name, session) {
  if (!names.includes(name)) throw Error(`Unknown ID sequence: ${name}`);
  if (name.startsWith('business_')) {
    const prefix = name === 'business_dealer' ? 'DLR' : name === 'business_marketer' ? 'MKT' : 'MILL';
    const pattern = new RegExp(`^${prefix}-(\\d+)$`);
    let max = 0;
    for (const [collection, field] of (name==='business_marketer' ? [['users','employee_id']] : [['users','dealer_code'],['users','mill_code'],['parties','code']])) {
      for await (const row of db.collection(collection).find({[field]:pattern},{projection:{[field]:1,_id:0},session})) {
        max = Math.max(max, checked(Number(pattern.exec(row[field])[1]), name));
      }
    }
    return max;
  }
  const max = await highestId(db,name,session);
  // Party IDs share the user ID namespace.
  return name === 'users' ? Math.max(max,await highestId(db,'parties',session)) : max;
}
async function allocateId(db,name,session) {
  const floor = await sequenceFloor(db,name,session);
  const counters = db.collection('counters');
  // The pipeline takes the greater of the persisted counter and actual ID floor,
  // then increments in ONE atomic write. Invalid/exhausted counters fail closed.
  const valid = {$and:[{$isNumber:'$value'},{$gte:['$value',0]},{$lt:['$value',Number.MAX_SAFE_INTEGER]},{$eq:['$value',{$trunc:{$cond:[{$isNumber:'$value'},'$value',-1]}}]}]};
  if (floor >= Number.MAX_SAFE_INTEGER) throw Error(`ID sequence exhausted: ${name}`);
  const result = await counters.findOneAndUpdate({_id:name},[{$set:{value:{$cond:[{$eq:[{$type:'$value'},'missing']},floor+1,{$cond:[valid,{$add:[{$max:[floor,'$value']},1]},{$add:['$value','INVALID_COUNTER']}]}]}}}],{upsert:true,returnDocument:'after',session});
  const doc = result?.value && typeof result.value === 'object' ? result.value : result;
  if (!Number.isSafeInteger(doc?.value) || doc.value < 1) throw Error(`Failed to allocate ${name} ID`);
  return doc.value;
}
async function syncCounters(db, {session, apply=false}={}) {
  const counters=db.collection('counters');
  const plan=[];
  for (const name of names) {
    const floor=await sequenceFloor(db,name,session);
    const row=await counters.findOne({_id:name},{session});
    const current=row ? checked(row.value,`${name} counter`) : 0;
    plan.push({name,floor,current:row?current:null,target:Math.max(current,floor)});
  }
  if(apply) for(const {name,target} of plan) await counters.updateOne({_id:name},{$max:{value:target}},{upsert:true,session});
  return plan;
}
module.exports={allocateId,sequenceFloor,syncCounters};
