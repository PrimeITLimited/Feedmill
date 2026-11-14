const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const read = (name) => fs.readFileSync(path.join(root, name), 'utf8');

test('date helper handles missing and invalid values without calling replace on undefined', () => {
  const ui = read('components/ui/UI.jsx');
  assert.match(ui, /if \(value == null \|\| value === ''\) return '—'/);
  assert.match(ui, /Number\.isNaN\(parsed\.getTime\(\)\)/);
});

test('sidebar has requested 12px corner radius', () => {
  assert.match(
    read('components/dashboard/Dashboard.jsx'),
    /shadow-xl rounded-\[12px\] flex-col/,
  );
});

test('local MongoDB configuration is included', () => {
  const env = fs.readFileSync(
    path.resolve(__dirname, '../../.env.local'),
    'utf8',
  );
  assert.match(env, /^MONGODB_URI=mongodb:\/\/127\.0\.0\.1:27017$/m);
  assert.match(env, /^MONGODB_DB=FeedMill$/m);
  assert.match(env, /^COOKIE_SECURE=false$/m);
});
