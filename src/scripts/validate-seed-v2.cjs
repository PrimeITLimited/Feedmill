/* Validate editable seed fixtures against the canonical collection schema.
 * No fixed record counts, stock quantities, IDs, dates or transaction totals. */
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { BSON } = require('mongodb');
const { schema } = require('./schema-v2.cjs');
const root = path.resolve(__dirname, '../..');
const placeholder = '__GENERATED_BY_SEED__';
const sampleHash = '$2b$12$' + 'A'.repeat(53);
const hashPattern = new RegExp(schema.users.validator.$jsonSchema.properties.password_hash.pattern);

function readSeed(dir = path.join(root, 'seed-data')) {
  return Object.fromEntries(Object.keys(schema).map(name => {
    const file = path.join(dir, name + '.json');
    try {
      return [name, BSON.EJSON.parse(fs.readFileSync(file, 'utf8'), { relaxed: true })];
    } catch (err) {
      throw Error('Cannot read ' + file + ': ' + err.message);
    }
  }));
}

function bsonType(value) {
  if (value === null) return 'null';
  if (value instanceof Date) return 'date';
  if (Array.isArray(value)) return 'array';
  if (value?._bsontype) return ({
    Int32: 'int', Long: 'long', Double: 'double', Decimal128: 'decimal', ObjectId: 'objectId'
  })[value._bsontype] || value._bsontype;
  if (typeof value === 'number') return Number.isInteger(value) && value >= -2147483648 && value <= 2147483647 ? 'int' : 'double';
  if (typeof value === 'boolean') return 'bool';
  return typeof value;
}

function numeric(value) {
  return typeof value === 'number' ? value : Number(value.toString());
}

function shape(x, s, p) {
  if (s.anyOf) {
    const errors = [];
    for (const branch of s.anyOf) {
      try { shape(x, branch, p); return; } catch (error) { errors.push(error.message); }
    }
    throw Error(p + ' does not match any allowed schema type: ' + errors.join('; '));
  }
  if (s.enum) assert(s.enum.includes(x), p + ' must be one of ' + s.enum.join(', '));
  if (s.bsonType) {
    const type = bsonType(x);
    const types = [s.bsonType].flat();
    assert(types.includes(type) && (type !== 'date' || Number.isFinite(+x)), p + ' must have BSON type ' + types.join(' or ') + ' (got ' + type + ')');
  }
  if (s.minimum !== undefined || s.maximum !== undefined || s.multipleOf !== undefined) {
    const n = numeric(x);
    assert(Number.isFinite(n), p + ' must be a finite number');
    if (s.minimum !== undefined) assert(n >= s.minimum, p + ' must be >= ' + s.minimum + ' (got ' + n + ')');
    if (s.maximum !== undefined) assert(n <= s.maximum, p + ' must be <= ' + s.maximum + ' (got ' + n + ')');
    if (s.multipleOf !== undefined) assert(n % s.multipleOf === 0, p + ' must be a multiple of ' + s.multipleOf + ' (got ' + n + ')');
  }
  if (s.pattern) assert(typeof x === 'string' && new RegExp(s.pattern).test(x), p + ' does not match the schema pattern');
  if (s.required) for (const k of s.required) assert(Object.hasOwn(x, k), p + '.' + k + ' is required');
  if (s.properties) for (const [k, v] of Object.entries(s.properties)) if (Object.hasOwn(x, k)) shape(x[k], v, p + '.' + k);
  if (s.items) for (const [i, v] of x.entries()) shape(v, s.items, p + '[' + i + ']');
  if (s.additionalProperties && typeof s.additionalProperties === 'object')
    for (const [k, v] of Object.entries(x)) if (!s.properties || !Object.hasOwn(s.properties, k)) shape(v, s.additionalProperties, p + '.' + k);
}

function partial(row, filter) {
  return !filter || Object.entries(filter).every(([k, v]) => bsonType(row[k]) === v.$type);
}

function indexKey(value) {
  const type = bsonType(value);
  if (['int', 'long', 'double', 'decimal'].includes(type)) return ['number', numeric(value)];
  return [type, BSON.EJSON.stringify(value ?? null, { relaxed: false })];
}

function validateSeed(data) {
  assert.deepEqual(Object.keys(data).sort(), Object.keys(schema).sort(), 'Seed collections must match the canonical schema');
  const counts = {};
  for (const [name, records] of Object.entries(data)) {
    assert(Array.isArray(records), name + '.json must contain an array');
    counts[name] = records.length;
    for (const [i, doc] of records.entries()) {
      // Accept the documented seed password marker, but validate actual supplied hashes.
      const row = name === 'users' && doc?.password_hash === placeholder ? { ...doc, password_hash: sampleHash } : doc;
      shape(row, schema[name].validator.$jsonSchema, name + '[' + i + ']');
    }
    for (const idx of schema[name].indexes.filter(i => i.unique)) {
      const keys = records.filter(row => partial(row, idx.partialFilterExpression))
        .map(row => JSON.stringify(Object.keys(idx.key).map(k => indexKey(row[k] ?? null))));
      assert.equal(new Set(keys).size, keys.length, name + ' contains duplicates for unique index ' + idx.name);
    }
    const ids = records.filter(row => Object.hasOwn(row, '_id')).map(row => JSON.stringify(indexKey(row._id)));
    assert.equal(new Set(ids).size, ids.length, name + ' contains duplicate _id values');
  }
  return { counts };
}

function needsSeedPassword(data) {
  return data.users.some(user => user.password_hash === placeholder);
}

function makeSeed(data, hash) {
  if (needsSeedPassword(data)) assert(typeof hash === 'string' && hashPattern.test(hash), 'ERP_SEED_PASSWORD must generate a valid bcrypt hash');
  // Preserve every fixture value (including IDs, stock, timestamps, financials,
  // existing password hashes and all non-user documents). Replace only markers.
  // Shallow-copy each document to retain MongoDB BSON values such as ObjectId.
  return Object.fromEntries(Object.entries(data).map(([name, rows]) => [name, rows.map(row =>
    name === 'users' && row.password_hash === placeholder ? { ...row, password_hash: hash } : { ...row }
  )]));
}

if (require.main === module) {
  try {
    console.log(JSON.stringify(validateSeed(readSeed()), null, 2));
    console.log('PASS: seed fixtures match the schema and unique indexes (offline).');
  } catch (err) {
    console.error('FAIL', err.message);
    process.exitCode = 1;
  }
}

module.exports = { readSeed, validateSeed, needsSeedPassword, makeSeed };
