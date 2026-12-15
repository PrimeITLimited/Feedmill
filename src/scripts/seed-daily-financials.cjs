// Rebuild only the reporting projection. Stop ERP writers before running.
const { MongoClient } = require('mongodb');
const { replay, zero } = require('../lib/daily-financials.cjs');
require('dotenv').config({ path: '.env.local' });

async function rebuildDailyFinancials(client, db) {
  const hello = await db.admin().command({ hello: 1 });
  if (!hello.setName && hello.msg !== 'isdbgrid') throw Error('ERP requires MongoDB replica set transactions.');
  await db.createCollection('daily_financials').catch(error => { if (error.code !== 48) throw error; });
  const session = client.startSession();
  try {
    const count = await session.withTransaction(async () => {
      const data = {};
      for (const name of ['invoices', 'payments', 'refunds', 'ledger_entries']) {
        data[name] = await db.collection(name).find({}, { session }).toArray();
      }
      const docs = replay(data);
      if (!docs.length) docs.push({ _id: '0001-01-01', business_date: '0001-01-01', parties: {}, totals: zero() });
      const collection = db.collection('daily_financials');
      await collection.deleteMany({}, { session });
      await collection.insertMany(docs, { session });
      return docs.length;
    }, { readConcern: { level: 'snapshot' }, writeConcern: { w: 'majority' } });
    console.log(`Rebuilt ${count} reporting documents in ${db.databaseName}; source records untouched.`);
    return count;
  } finally { await session.endSession(); }
}

async function main() {
  if (!process.argv.includes('--apply')) throw Error('Stop ERP writers, back up, then pass --apply to rebuild reporting only.');
  if (!process.env.MONGODB_URI) throw Error('MONGODB_URI required');
  const client = new MongoClient(process.env.MONGODB_URI);
  try {
    await client.connect();
    await rebuildDailyFinancials(client, client.db(process.env.MONGODB_DB || 'feedmill'));
  } finally { await client.close(); }
}
module.exports = { rebuildDailyFinancials };
if (require.main === module) main().catch(error => { console.error(error); process.exitCode = 1; });
