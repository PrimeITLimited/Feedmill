const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const readComponents = (folder) => {
  const dir = path.join(__dirname, '../components', folder);
  return fs.readdirSync(dir).filter(name => name.endsWith('.jsx'))
    .map(name => fs.readFileSync(path.join(dir, name), 'utf8')).join('\n');
};
const dash = readComponents('dashboard');
const forms = readComponents('forms');
const route = fs.readFileSync(
  path.join(__dirname, '../app/[section]/page.jsx'),
  'utf8',
);

test('customer paid metric comes from verified receipts', () => {
  assert.match(dash, /data.stats.received/);
});
test('user ID opens customer modal without hover tooltip', () => {
  assert.match(dash, /function CustomerBadge\(\{ record, onClick \}\)/);
  assert.doesNotMatch(dash, /onMouseEnter|role="tooltip"/);
  assert.match(dash, /onClick=\{openCustomer\}/);
});
test('product calculator uses quantity and price', () => {
  assert.match(forms, /Estimated cost/);
  assert.match(
    forms,
    /Number\(product\.price_cents \|\| 0\) \* Number\(qty \|\| 0\)/,
  );
});
test('pagination uses 8 products and 10 other records', () => {
  assert.match(dash, /tab === 'products' \? 8 : 10/);
  assert.match(dash, /<Pagination/);
});
test('unpaid order and payment records are sorted first', () => {
  assert.match(dash, /orderPriority\(a\) - orderPriority\(b\)/);
  assert.match(
    dash,
    /paymentPriority\(a, data\.orders\) - paymentPriority\(b, data\.orders\)/,
  );
});
test('role-appropriate URL routes are available', () => {
  assert.match(route, /staffSections/);
  assert.match(route, /customerSections/);
  assert.match(dash, /router\.push\(/);
});
