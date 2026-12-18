// Reset or initialize the configured application database from editable fixtures.
// Run only from a trusted maintenance terminal. Back up and stop writers first.
const { MongoClient } = require('mongodb');
const bcrypt = require('bcryptjs');
const { schema, ensureSchema } = require('./schema-v2.cjs');
const { readSeed, validateSeed, needsSeedPassword, makeSeed } = require('./validate-seed-v2.cjs');

function seedOptions(args, env) {
  const name = env.MONGODB_DB;
  if (!name || !name.trim() || /^(admin|local|config)$/i.test(name))
    throw Error('Set MONGODB_DB to your application database (not a MongoDB system database).');
  if (!env.MONGODB_URI) throw Error('Set MONGODB_URI.');
  if (args.length !== 1 || !['--fresh', '--reset'].includes(args[0]))
    throw Error('Select exactly one mode: --fresh or --reset.');
  const reset = args[0] === '--reset';
  if (reset && env.ERP_ALLOW_RESET !== 'YES')
    throw Error('Set ERP_ALLOW_RESET=YES to authorize replacing the configured database records.');
  return { name, reset };
}

async function assertEmpty(db, session) {
  for (const name of Object.keys(schema)) {
    if (await db.collection(name).findOne({}, { projection: { _id: 1 }, session }))
      throw Error('Collection ' + name + ' already contains records. Use ERP_ALLOW_RESET=YES npm run seed:erp to replace existing records.');
  }
}

// The same transaction handles all deletes and inserts, so an invalid insert
// does not leave the application with partially replaced data.
async function writeSeed(db, session, data, reset) {
  await session.withTransaction(async () => {
    if (reset) {
      for (const col of Object.keys(schema)) await db.collection(col).deleteMany({}, { session });
    } else {
      await assertEmpty(db, session);
    }
    for (const [col, docs] of Object.entries(data)) {
      if (docs.length) await db.collection(col).insertMany(docs, { session, ordered: true });
    }
  }, { readConcern: { level: 'snapshot' }, writeConcern: { w: 'majority' } });
}

async function main() {
  require('dotenv').config({ path: '.env.local' });
  const { name, reset } = seedOptions(process.argv.slice(2), process.env);
  const fixtures = readSeed();
  validateSeed(fixtures);
  let hash;
  if (needsSeedPassword(fixtures)) {
    const password = process.env.ERP_SEED_PASSWORD;
    if (!password || Buffer.byteLength(password) > 72)
      throw Error('Set ERP_SEED_PASSWORD (nonempty, at most 72 bytes) for users with the seed password marker.');
    hash = await bcrypt.hash(password, 12);
  }
  const data = makeSeed(fixtures, hash);
  const client = new MongoClient(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 10000 });
  try {
    await client.connect();
    const db = client.db(name);
    const hello = await db.admin().command({ hello: 1 });
    if (!hello.setName && hello.msg !== 'isdbgrid') throw Error('Use MongoDB Atlas or a local replica set.');
    if (!reset) await assertEmpty(db);
    // Use the same existing schema preparation policy for every database name.
    // Preserve unrelated collections and pre-existing validators.
    await ensureSchema(db);
    console.log((reset ? 'RESET' : 'INITIALIZE') + ' ' + db.databaseName + ' from seed-data/');
    const session = client.startSession();
    try {
      await writeSeed(db, session, data, reset);
    } finally {
      await session.endSession();
    }
    for (const [col, docs] of Object.entries(data)) {
      const n = await db.collection(col).countDocuments();
      if (n !== docs.length) throw Error('Seed count mismatch: ' + col + ' (expected ' + docs.length + ', got ' + n + ')');
      console.log(col + ': ' + n);
    }
    console.log('PASS: MongoDB seed complete in ' + name + '.');
  } finally {
    await client.close();
  }
}

if (require.main === module) main().catch(e => { console.error('FAIL', e.message); process.exitCode = 1; });
module.exports = { seedOptions, assertEmpty, writeSeed };
