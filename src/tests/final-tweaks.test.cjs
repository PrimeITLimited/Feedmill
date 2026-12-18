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

test('customer paid metric comes from recorded receipts', () => {
  assert.match(dash, /data.stats.received/);
});
test('user ID opens customer modal without hover tooltip', () => {
  const users=fs.readFileSync(path.join(__dirname,'../components/dashboard/UsersSection.jsx'),'utf8');
  assert.match(users, /onClick=\{\(\) => setModal\(\{ type: u.role==='moderator'\?'moderatorDetails':'userDetails', item: u \}\)\}/);
  assert.doesNotMatch(users, /onMouseEnter|role="tooltip"/);
});
test('product calculator uses quantity and price', () => {
  assert.match(forms, /Estimated cost/);
  assert.match(
    forms,
    /Number\(product\.price_cents \|\| 0\) \* Number\(qty \|\| 0\)/,
  );
});
test('catalog and customer pages use shared selectable page size controls', () => {
  assert.match(dash, /<ProductPagination/);
  assert.match(dash, /<CustomerPagination/);
  assert.match(dash, /limit: 5/);
  assert.match(dash, /aria-label="Items per page"/);
});
test('due overview prioritizes largest unpaid invoices and order table uses database sorting', () => {
  assert.match(dash, /paymentDue\(o\) > 0/);
  assert.match(dash, /paymentDue\(b\) - paymentDue\(a\)/);
  const search = fs.readFileSync(path.join(__dirname,'../app/erp/search.js'),'utf8');
  assert.match(search, /status==='due'\?\[\{\$match:\{invoice_due_cents:\{\$gt:0\}\}/);
  assert.match(search, /sortBy==='oldest'/);
  assert.match(search, /\$sort:orderSort/);
});
test('role-appropriate URL routes are available', () => {
  assert.match(route, /staffSections/);
  assert.match(route, /customerSections/);
  assert.match(dash, /router\.push\(/);
});
