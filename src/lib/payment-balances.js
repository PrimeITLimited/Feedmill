export const saleFilter = {status:'posted',type:'sale'};
export const globalFilter = {erp:true,status:'processed',order_id:null};
export const sumDue = rows => rows.reduce((n,r)=>n+Math.max(0,(r.total_minor||0)-(r.allocated_minor||0)),0);
export const sumCredit = rows => rows.reduce((n,r)=>n+Math.max(0,r.unallocated_minor||0),0);
export async function paymentBalances(db, scope = {}) {
 const [invoices, credits] = await Promise.all([db.collection('invoices').find({...scope,...saleFilter}).toArray(),db.collection('payments').find({...scope,...globalFilter}).toArray()]);
 return {due:sumDue(invoices),unadjusted:sumCredit(credits)};
}
