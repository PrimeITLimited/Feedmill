// Read-only diagnostics for a live MongoDB instance. Does not seed or delete data.
const { MongoClient } = require('mongodb');
require('dotenv').config({ path: '.env.local' });
async function main() {
  if (!process.env.MONGODB_URI)
    throw Error('MONGODB_URI missing in .env.local');
  const client = new MongoClient(process.env.MONGODB_URI, {
    serverSelectionTimeoutMS: 10000,
  });
  let failures = 0;
  const check = (ok, message) => {
    console.log(`${ok ? 'PASS' : 'FAIL'} ${message}`);
    if (!ok) failures++;
  };
  try {
    await client.connect();
    const db = client.db(process.env.MONGODB_DB || 'feedmill');
    await db.command({ ping: 1 });
    check(true, `Connected to ${db.databaseName}`);
    const collections = await db.listCollections().toArray();
    const names = new Set(collections.map((x) => x.name));
    const users = db.collection('users'),
      products = db.collection('products'),
      orders = db.collection('orders'),
      payments = db.collection('payments'),
      items = db.collection('order_items');
    check(names.has('users'), 'users collection exists');
    const userDocs = await users.find().toArray();
    const productDocs = await products.find().toArray();
    const orderDocs = await orders.find().toArray();
    const paymentDocs = await payments.find().toArray();
    const itemDocs = await items.find().toArray();
    const numericUnique = (docs, label) => {
      const ids = docs.map((x) => x.id);
      check(
        ids.every(Number.isSafeInteger) && new Set(ids).size === ids.length,
        `${label}: unique numeric internal IDs`,
      );
    };
    numericUnique(userDocs, 'users');
    numericUnique(productDocs, 'products');
    numericUnique(orderDocs, 'orders');
    numericUnique(paymentDocs, 'payments');
    numericUnique(itemDocs, 'order_items');
    check(
      userDocs.every(
        (x) =>
          ['admin', 'moderator', 'dealer', 'mill'].includes(x.role) &&
          typeof x.password_hash === 'string',
      ),
      'users have roles and hashed-password fields',
    );
    check(
      productDocs.every(
        (x) =>
          Number.isSafeInteger(x.price_cents) &&
          x.price_cents >= 0 &&
          Number.isSafeInteger(x.stock) &&
          x.stock >= 0,
      ),
      'products have valid integer TP prices and non-negative stock',
    );
    const userIds = new Set(userDocs.map((x) => x.id)),
      productIds = new Set(productDocs.map((x) => x.id)),
      orderIds = new Set(orderDocs.map((x) => x.id));
    check(
      orderDocs.every((x) => userIds.has(x.user_id)),
      'orders reference existing users',
    );
    check(
      itemDocs.every(
        (x) => orderIds.has(x.order_id) && productIds.has(x.product_id),
      ),
      'order_items reference existing orders and products',
    );
    check(
      paymentDocs.every(
        (x) => orderIds.has(x.order_id) && userIds.has(x.user_id),
      ),
      'payments reference existing orders and users',
    );
    const sums = new Map();
    for (const p of paymentDocs)
      sums.set(p.order_id, (sums.get(p.order_id) || 0) + p.amount_cents);
    check(
      orderDocs.every((o) => (sums.get(o.id) || 0) === (o.paid_cents || 0)),
      'order paid balances equal payment history',
    );
    check(
      orderDocs.every(
        (o) =>
          Number.isSafeInteger(o.total_cents) &&
          o.total_cents >= 0 &&
          (o.paid_cents || 0) <= o.total_cents,
      ),
      'order totals and due amounts are valid',
    );
    const session = client.startSession();
    try {
      await session.withTransaction(async () => {
        await users.findOne({}, { session });
      });
      check(true, 'MongoDB transactions available');
    } catch (e) {
      console.log(
        `INFO Standalone MongoDB: multi-document transactions unavailable; application uses guarded writes and best-effort compensation. For production atomicity use a replica set. (${e.message})`,
      );
    } finally {
      await session.endSession();
    }
    console.log(
      `Records: ${userDocs.length} users, ${productDocs.length} products, ${orderDocs.length} orders, ${itemDocs.length} items, ${paymentDocs.length} payments.`,
    );
    if (failures) {
      process.exitCode = 1;
      console.error(`${failures} checks failed. See errors above.`);
    } else console.log('All database integrity checks passed.');
  } finally {
    await client.close();
  }
}
main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
