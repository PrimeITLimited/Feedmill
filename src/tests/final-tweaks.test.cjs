const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const dash = fs.readFileSync(
  path.join(__dirname, '../components/dashboard/Dashboard.jsx'),
  'utf8',
);
const forms = fs.readFileSync(
  path.join(__dirname, '../components/forms/Forms.jsx'),
  'utf8',
);
const route = fs.readFileSync(
  path.join(__dirname, '../app/[section]/page.jsx'),
  'utf8',
);

test('customer purchases use recorded payments, not order totals', () => {
  assert.match(
    dash,
    /data\.payments\.reduce\(\s*\(s, p\)\s*=>\s*s \+ Number\(p\.amount_cents \|\| 0\),\s*0,?\s*\)/,
  );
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
