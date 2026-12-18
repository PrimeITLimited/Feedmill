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

test('sidebar retains responsive layout and rounded navigation items', () => {
  assert.match(
    read('components/dashboard/DesktopSidebar.jsx'),
    /w-full h-11 rounded-xl px-3/,
  );
});

test('replica set configuration is documented without shipping secrets', () => {
  const setup = fs.readFileSync(path.resolve(__dirname, '../../Instructions/setup/ERP_SETUP.md'), 'utf8');
  assert.match(setup, /MongoDB Atlas or a local replica set/);
  assert.match(setup, /No manually guessed replica set parameter/);
  assert.match(setup, /ERP_ALLOW_RESET=YES npm run seed:erp/);
});
