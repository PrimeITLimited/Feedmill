import 'server-only';
import { MongoClient } from 'mongodb';
import idCounters from './id-counters.cjs';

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
  return idCounters.allocateId(await database(), name, session);
}
export async function audit(actor, action, entity, id, session, details = {}) {
  await (
    await collection('audit_logs')
  ).insertOne(
    {
      actor_id: actor,
      action,
      entity,
      entity_id: id,
      ...details,
      created_at: new Date().toISOString(),
    },
    { session },
  );
}
// ERP posting must be atomic. Standalone MongoDB is deliberately rejected.
export async function withTransaction(callback) {
  const db = await database();
  const hello = await db.admin().command({ hello: 1 });
  if (!hello.setName && hello.msg !== 'isdbgrid')
    throw Error('ERP requires MongoDB replica set transactions. Configure rs0 before posting.');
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
