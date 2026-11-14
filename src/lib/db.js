import 'server-only';
import { MongoClient } from 'mongodb';

const globalStore = globalThis;
export async function database() {
  const uri = process.env.MONGODB_URI;
  if (!uri) throw Error('MONGODB_URI is missing. Configure .env.local');
  if (
    !globalStore.__feedmillMongoClient ||
    globalStore.__feedmillMongoURI !== uri
  ) {
    globalStore.__feedmillMongoURI = uri;
    globalStore.__feedmillMongoClient = new MongoClient(uri, {
      maxPoolSize: 15,
      serverSelectionTimeoutMS: 10000,
    });
    globalStore.__feedmillMongoConnection = undefined;
  }
  if (!globalStore.__feedmillMongoConnection) {
    globalStore.__feedmillMongoConnection = globalStore.__feedmillMongoClient
      .connect()
      .catch((err) => {
        globalStore.__feedmillMongoConnection = undefined;
        throw err;
      });
  }
  await globalStore.__feedmillMongoConnection;
  return globalStore.__feedmillMongoClient.db(
    process.env.MONGODB_DB || 'feedmill',
  );
}
export async function collection(name) {
  return (await database()).collection(name);
}
export async function nextId(name, session) {
  const counters = await collection('counters');
  const result = await counters.findOneAndUpdate(
    { _id: name },
    { $inc: { value: 1 } },
    { upsert: true, returnDocument: 'after', session },
  );
  // MongoDB Node driver 6 returns the document directly; older drivers returned {value: document}.
  const doc =
    result?.value && typeof result.value === 'object' ? result.value : result;
  if (!Number.isSafeInteger(doc?.value) || doc.value < 1)
    throw Error(`Failed to allocate ${name} ID`);
  return doc.value;
}
export async function audit(actor, action, entity, id, session) {
  await (
    await collection('audit_logs')
  ).insertOne(
    {
      actor_id: actor,
      action,
      entity,
      entity_id: id,
      created_at: new Date().toISOString(),
    },
    { session },
  );
}
// MongoDB standalone supports normal writes, but not multi-document transactions.
// Detect deployment before opening a session so local development can proceed.
// Callers that modify several collections must register compensating writes for
// standalone failures. Production should use a replica set for true atomicity.
export async function withTransaction(callback) {
  const db = await database();
  const hello = await db.admin().command({ hello: 1 });
  if (!hello.setName && hello.msg !== 'isdbgrid') {
    return callback(undefined, true);
  }
  const session = globalStore.__feedmillMongoClient.startSession();
  try {
    return await session.withTransaction(() => callback(session, false), {
      readConcern: { level: 'snapshot' },
      writeConcern: { w: 'majority' },
    });
  } finally {
    await session.endSession();
  }
}
export function plain(value) {
  if (Array.isArray(value)) return value.map(plain);
  if (value instanceof Date) return value.toISOString();
  if (value && typeof value === 'object') {
    const result = {};
    for (const [key, v] of Object.entries(value)) {
      if (key === '_id' || key === 'password_hash') continue;
      result[key] = plain(v);
    }
    return result;
  }
  return value;
}
