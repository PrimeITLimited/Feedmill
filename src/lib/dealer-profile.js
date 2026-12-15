export const customerRole = role => ['dealer','mill'].includes(role);
export const organizationFields = [['name','Organization name',true],['address','Organization address',true],['bin','BIN',true],['tin','Company TIN',true]];
export const personFields = [['name','Full name',true],['address','Address',true],['nid','NID',true],['tin','TIN',true],['mobile','Mobile number',true],['email','Email',true]];
export const bankFields = [['name','Bank name',true],['account_holder_name','Account Holder Name',true],['account_number','Account number',true],['branch','Branch name',true],['routing_number','Routing number',true],['swift_code','SWIFT code',true]];
export function validateDealerProfile(input, { editing = false } = {}) {
  const fields=(source,definitions)=>Object.fromEntries(definitions.map(([key,label,optional])=>{const value=String(source?.[key]??'').trim();if(!optional&&!value)throw Error(`${label} is required`);if(value.length>500)throw Error(`${label} is too long`);if(key==='email'&&value&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value))throw Error('Invalid email');return [key,value];}));
  const person=(source,nominee)=>{const photo=String(source?.photo||'');if(photo && (!/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(photo)||photo.length>350000))throw Error('Photo must be JPEG, PNG or WebP under 250 KB');return {...fields(source,[...personFields.map(f=>nominee?[f[0],f[1],true]:f),...(nominee?[['relationship','Relationship',true]]:[])]),photo,bank:fields(source?.bank,bankFields)};};
  return {organization:{...fields(input?.organization,organizationFields),bank:fields(input?.organization?.bank,bankFields)},owner:person(input?.owner,false),nominee:person(input?.nominee,true)};
}
