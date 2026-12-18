// MongoDB v2 schema helpers. No drop and no replacement of production records.
const fs=require('node:fs'),path=require('node:path');
const schema=JSON.parse(fs.readFileSync(path.resolve(__dirname,'../../schema-v2/mongodb-schema.json'),'utf8')).collections;
function demoName(name){return /^(feedmill[_-](demo|dev|test|qa)([_-][a-z0-9]+)*)$/i.test(name||'')}
function keyEquals(a,b){return JSON.stringify(a)===JSON.stringify(b)}
function optionEquals(a,b){return Boolean(a.unique)===Boolean(b.unique)&&JSON.stringify(a.partialFilterExpression||null)===JSON.stringify(b.partialFilterExpression||null)}
async function ensureSchema(db,{demo=false}={}){
 for(const [name,spec] of Object.entries(schema)){
  const exists=(await db.listCollections({name},{nameOnly:true}).toArray()).length>0;
  if(!exists)await db.createCollection(name,demo||['notifications','marketer_assignments'].includes(name)?{validator:spec.validator,validationLevel:'strict',validationAction:'error'}:{});
  if(exists&&demo)await db.command({collMod:name,validator:spec.validator,validationLevel:'strict',validationAction:'error'});
  // Existing production validators are intentionally untouched; strict rollout after migration review.
  for(const index of spec.indexes){
    const indexes=await db.collection(name).indexes();
    const same=indexes.find(i=>keyEquals(i.key,index.key)&&optionEquals(i,index));
    if(same)continue;
    const conflict=indexes.find(i=>i.name===index.name||keyEquals(i.key,index.key));
    if(conflict){
      if(!demo)throw Error('Index conflict on '+name+' '+conflict.name+'; review existing data and index before cutover');
      await db.collection(name).dropIndex(conflict.name);
    }
    await db.collection(name).createIndex(index.key,Object.fromEntries(Object.entries(index).filter(([k])=>k!=='key')));
  }
 }
}
module.exports={schema,demoName,ensureSchema};
