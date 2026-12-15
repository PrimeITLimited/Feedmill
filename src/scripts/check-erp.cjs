const { MongoClient } = require('mongodb');
require('dotenv').config({ path: '.env.local' });
async function main() {
  const client = new MongoClient(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 5000 });
  await client.connect();
  try {
    const db = client.db(process.env.MONGODB_DB || 'FeedMill');
    const hello = await db.admin().command({ hello: 1 });
    if (!hello.setName && hello.msg !== 'isdbgrid') throw Error('MongoDB transactions unavailable; configure replica set');
    const users = await db.collection('users').find({ role: { $in: ['dealer','mill'] } }).toArray();
    for (const user of users) {
      const parties = await db.collection('parties').countDocuments({ user_id: user.id });
      if (parties !== 1) throw Error(`User ${user.id} must map to exactly one party (found ${parties})`);
    }
    const stock = await db.collection('stock_balances').find().toArray();
    for (const row of stock) {
      if (row.reserved_bags < 0 || row.on_hand_bags < row.reserved_bags) throw Error(`Invalid stock for ${row.product_id}`);
      const product = await db.collection('products').findOne({ id: row.product_id });
      if (!product || product.stock !== row.on_hand_bags) throw Error(`Stock mirror mismatch for ${row.product_id}`);
    }
    const invoices = await db.collection('invoices').find().toArray();
    for (const invoice of invoices) {
      if (!Number.isSafeInteger(invoice.total_minor) || !Number.isSafeInteger(invoice.allocated_minor || 0) || invoice.allocated_minor < 0 || invoice.allocated_minor > invoice.total_minor) throw Error(`Invalid invoice settlement: ${invoice.code}`);
    }
    const payments = await db.collection('payments').find({ erp: true }).toArray();
    for (const payment of payments) {
      const allocated = (payment.allocations || []).reduce((s,a)=>s+a.amount_minor,0);
      if (payment.unallocated_minor < 0 || allocated > payment.amount_minor) throw Error(`Invalid receipt allocation: ${payment.code}`);
    }
    const refunds = await db.collection('refunds').find().toArray();
    for (const refund of refunds) {
      if (!['pending','refunded'].includes(refund.status) || refund.amount_minor <= 0) throw Error(`Invalid refund: ${refund.code}`);
      const owner = await db.collection('parties').findOne({ id: refund.party_id, user_id: refund.user_id });
      if (!owner) throw Error(`Refund owner mismatch: ${refund.code}`);
    }
    const duplicatePosting = await db.collection('ledger_entries').aggregate([{ $group: { _id: '$posting_key', n: { $sum: 1 } } },{ $match: { n: { $gt: 1 } } }]).toArray();
    if (duplicatePosting.length) throw Error('Duplicate financial posting keys');
    console.log(`PASS replica set; ${users.length} customer accounts with one party each; ${stock.length} stock balances; ledger posting keys unique`);
  } finally { await client.close(); }
}
main().catch(e => { console.error('FAIL',e.message); process.exitCode=1; });
