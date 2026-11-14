const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');
const actions = read('app/actions.js');
const db = read('lib/db.js');
const queries = read('lib/queries.js');

test('MongoDB-only project has no SQLite imports', () => {
  for (const file of [
    'app/actions.js',
    'lib/db.js',
    'lib/queries.js',
    'lib/auth.js',
    'scripts/seed.cjs',
  ]) {
    assert.doesNotMatch(
      read(file),
      /node:sqlite|better-sqlite3|from ['"]sqlite/,
    );
  }
  assert.equal(
    require('../../package.json').dependencies.mongodb.startsWith('^'),
    true,
  );
});

test('ID allocator supports MongoDB Node driver 6 document result', async () => {
  const match = db.match(
    /export async function nextId\(name, session\) \{([\s\S]*?)\n\}/,
  );
  assert.ok(match, 'nextId function present');
  const body = match[1];
  let value = 0;
  const collection = async () => ({
    findOneAndUpdate: async () => ({ value: ++value }),
  });
  const nextId = new Function(
    'collection',
    `return async function nextId(name, session) {${body}}`,
  )(collection);
  assert.equal(await nextId('orders'), 1);
  assert.equal(await nextId('orders'), 2);
});

test('Order creation records business data and reserves stock', () => {
  const part = actions
    .split('export async function createOrder(')[1]
    .split('export async function updateOrder(')[0];
  for (const collectionName of [
    'orders',
    'order_items',
    'products',
    'stock_movements',
  ]) {
    assert.match(part, new RegExp(`collection\\('${collectionName}'\\)`));
  }
  assert.match(part, /withTransaction/);
  assert.match(part, /unit_price_cents:\s*p\.price_cents/);
});

test('Payments are staff-verified and saved as individual documents', () => {
  const part = actions
    .split('export async function verifyPayment(')[1]
    .split('export async function payOrder(')[0];
  assert.match(part, /requireUser\(manager\)/);
  assert.match(part, /collection\('payments'\)\s*\.insertOne/);
  assert.match(part, /collection\('orders'\)\s*\.updateOne/);
  assert.match(part, /withTransaction/);
});

test('Dealer order modification is disabled', () => {
  assert.match(
    actions,
    /export async function changeOrderQuantity\(\)\s*\{\s*return\s*\{\s*error:/,
  );
  assert.match(
    actions,
    /requireUser\(manager\),\s*d\s*=\s*await database\(\);\s*id\s*=\s*positiveInt\(id\)/,
  );
});

test('Role visibility and mill accounts are supported', () => {
  assert.match(actions, /\['dealer', 'mill', 'moderator'\]/);
  assert.match(
    queries,
    /usersAll\.filter\(\(u\)\s*=>\s*\['dealer',\s*'mill'\]\.includes\(u\.role\)\)/,
  );
});
