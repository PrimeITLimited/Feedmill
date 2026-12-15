const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');

test('customer count includes dealers and mills, not staff', () => {
  const source = read('lib/queries.js');
  assert.match(
    source,
    /customers:\s*usersAll\.filter\(\(u\)\s*=>\s*\['dealer',\s*'mill'\]\.includes\(u\.role\)\)\s*\.length/,
  );
});

test('categories distinguish feed types inside a broad group', () => {
  const source = read('lib/queries.js');
  assert.match(source, /p\.type_species\s*\|\|\s*p\.species/);
});

test('customer and staff see their own relevant overview metrics', () => {
  const source = read('components/dashboard/OverviewSection.jsx');
  assert.match(source, /Total customers/);
  assert.match(source, /Total credit/);
  assert.match(source, /Stock units/);
  assert.doesNotMatch(source, /Stock categories/);
});
