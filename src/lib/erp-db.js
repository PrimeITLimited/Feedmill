import 'server-only';
import { database, withTransaction, nextId } from './db';

export const DEFAULT_LOCATION = 'FACTORY-001';
export async function ensureErpIndexes() {
  const db = await database();
  const specs = [
    ['parties', { user_id: 1 }, { unique: true, partialFilterExpression: { user_id: { $type: 'number' } } }],
    ['parties', { code: 1 }, { unique: true }],
    ['locations', { code: 1 }, { unique: true }],
    ['invoices', { code: 1 }, { unique: true }],
    ['invoices', { party_id: 1, posted_at: -1 }, {}],
    ['payments', { party_id: 1, status: 1, created_at: -1 }, {}],
    ['ledger_entries', { party_id: 1, effective_at: 1, _id: 1 }, {}],
    ['ledger_entries', { posting_key: 1 }, { unique: true }],
    ['stock_balances', { location_code: 1, product_id: 1 }, { unique: true }],
    ['stock_movements', { product_id: 1, created_at: -1 }, {}],
    ['activity_events', { entity_type: 1, entity_id: 1, created_at: -1 }, {}],
    ['import_batches', { checksum: 1 }, { unique: true }],
  ];
  for (const [name, key, options] of specs) await db.collection(name).createIndex(key, options);
}
export async function partyForUser(user, session) {
  const db = await database();
  const party = await db.collection('parties').findOne({ user_id: user.id }, { session });
  if (!party) throw Error('Customer party is not initialized. Contact an administrator to reconcile the account.');
  return party;
}
export async function postLedger({ partyId, sourceType, sourceId, kind, amountMinor, actorId, session, key, note = '' }) {
  if (!Number.isSafeInteger(amountMinor)) throw Error('Invalid ledger amount');
  const db = await database();
  await db.collection('ledger_entries').insertOne({
    party_id: partyId, source_type: sourceType, source_id: sourceId,
    kind, amount_minor: amountMinor, posting_key: key,
    effective_at: new Date(), created_at: new Date(), actor_id: actorId, note,
  }, { session });
}
export async function erpEvent({ type, entityType, entityId, partyId, actorId, session }) {
  const db = await database();
  await db.collection('activity_events').insertOne({
    type, entity_type: entityType, entity_id: entityId,
    party_id: partyId, actor_id: actorId, created_at: new Date(),
    delivery_status: 'pending',
  }, { session });
}
export { withTransaction, nextId };
