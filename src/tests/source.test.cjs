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
    'scripts/seed-erp.cjs',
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

test('ID allocator delegates to shared counter helper with transaction session', () => {
  assert.match(db, /idCounters\.allocateId\(await database\(\), name, session\)/);
});

test('ERP order creation records requirements without deducting physical stock', () => {
  const part = actions.split('export async function createOrder(')[1].split('export async function updateOrder(')[0];
  assert.match(part, /collection\('orders'\)\.insertOne/);
  assert.match(part, /collection\('order_items'\)\.insertOne/);
  assert.match(part, /collection\('stock_balances'\)/);
  assert.doesNotMatch(part, /\$inc: \{ stock: -qty/);
  assert.match(part, /withTransaction/);
});

test('Staff record processed receipts directly; order credit is allocated to posted invoices', () => {
  const ops = fs.readFileSync(path.join(__dirname, '../app/erp/operations.js'), 'utf8');
  const erp = fs.readFileSync(path.join(__dirname, '../app/erp/actions.js'), 'utf8');
  assert.match(ops, /export async function recordOrderPayment/);
  assert.match(ops, /requireUser\(staff\)/);
  assert.match(ops, /allocatePartyReceipts/);
  assert.match(ops, /status: 'processed', erp: true/);
  assert.match(erp, /order_id: orderId, erp: true, status: 'processed', unallocated_minor/);
  assert.match(ops, /Test payments are available only in development mode/);
  assert.doesNotMatch(erp, /export async function allocateAdvance/);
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
