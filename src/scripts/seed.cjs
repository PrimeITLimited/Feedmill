const { MongoClient } = require('mongodb');
const bcrypt = require('bcryptjs');
require('dotenv').config({ path: '.env.local' });

async function main() {
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error('MONGODB_URI missing in .env.local');
  const client = new MongoClient(uri, { serverSelectionTimeoutMS: 10000 });
  await client.connect();
  try {
    const db = client.db(process.env.MONGODB_DB || 'feedmill');
    const users = db.collection('users');
    const indexes = [
      ['users', 'email'],
      ['users', 'username'],
      ['users', 'dealer_code'],
      ['products', 'sku'],
      ['products', 'feed_code'],
      ['orders', 'order_code'],
    ];
    for (const [name, field] of indexes) {
      await db.collection(name).createIndex(
        { [field]: 1 },
        {
          unique: true,
          partialFilterExpression: { [field]: { $type: 'string' } },
        },
      );
    }

    const accounts = [
      ['Administrator', 'admin@mail.com', 'admin', null],
      ['Moderator One', 'mod1@mail.com', 'moderator', null],
      ['Moderator Two', 'mod2@mail.com', 'moderator', null],
      ['One Dealer', 'one@mail.com', 'dealer', 'DLR-001'],
      ['Two Dealer', 'two@mail.com', 'dealer', 'DLR-002'],
      ['Three Dealer', 'three@mail.com', 'dealer', 'DLR-003'],
      ['Four Dealer', 'four@mail.com', 'dealer', 'DLR-004'],
      ['One Mill', 'mill1@mail.com', 'mill', 'MILL-001'],
      ['Two Mill', 'mill2@mail.com', 'mill', 'MILL-002'],
      ['Three Mill', 'mill3@mail.com', 'mill', 'MILL-003'],
    ];
    const hash = await bcrypt.hash('12345678', 12);
    let created = 0,
      existing = 0,
      skipped = 0;
    const warnings = [];
    // Never update existing users, including their passwords or roles.
    // IDs are allocated from the current maximum, not from the sample row number.
    const maxExisting = await users
      .aggregate([
        { $match: { id: { $type: 'number' } } },
        { $group: { _id: null, max: { $max: '$id' } } },
      ])
      .toArray();
    let nextUserId = Math.max(
      Number(maxExisting[0]?.max) || 0,
      Number(
        (await db.collection('counters').findOne({ _id: 'users' }))?.value,
      ) || 0,
    );

    // Imported Compass JSON documents can lack the numeric id required by
    // dashboard queries and order ownership. Backfill IDs without changing
    // credentials, roles, business IDs, or existing user data.
    const missingIds = await users
      .find({ $or: [{ id: { $exists: false } }, { id: null }] })
      .sort({ _id: 1 })
      .toArray();
    for (const user of missingIds) {
      const id = ++nextUserId;
      await users.updateOne(
        { _id: user._id, $or: [{ id: { $exists: false } }, { id: null }] },
        { $set: { id } },
      );
      console.log(
        `Assigned internal id ${id} to existing account ${user.email || user._id}`,
      );
    }

    for (const [name, email, role, dealer_code] of accounts) {
      const username = email.split('@')[0];
      if (await users.findOne({ email })) {
        existing++;
        continue;
      }
      const conflicting = await users.findOne(
        { $or: [{ username }, ...(dealer_code ? [{ dealer_code }] : [])] },
        { projection: { email: 1, username: 1, dealer_code: 1 } },
      );
      if (conflicting) {
        skipped++;
        warnings.push(
          `${email}: ${dealer_code || username} already belongs to ${conflicting.email || '(existing user)'}. Skipped; existing data preserved.`,
        );
        continue;
      }
      try {
        await users.insertOne({
          id: ++nextUserId,
          name,
          email,
          username,
          role,
          dealer_code,
          password_hash: hash,
          phone: '',
          address: '',
          status: 'active',
          created_at: new Date().toISOString(),
        });
        created++;
      } catch (err) {
        if (err.code !== 11000) throw err;
        skipped++;
        warnings.push(
          `${email}: unique key conflict while inserting. Skipped; existing data preserved.`,
        );
      }
    }
    // Normalize products imported from MongoDB Compass (PDF-based JSON has no
    // numeric id/sku/stock/price_cents). Do not change PDF price fields.
    const products = db.collection('products');
    const productMax = await products
      .aggregate([
        { $match: { id: { $type: 'number' } } },
        { $group: { _id: null, max: { $max: '$id' } } },
      ])
      .toArray();
    let nextProductId = Math.max(
      Number(productMax[0]?.max) || 0,
      Number(
        (await db.collection('counters').findOne({ _id: 'products' }))?.value,
      ) || 0,
    );
    const productDocs = await products.find().sort({ _id: 1 }).toArray();
    let normalized = 0;
    for (const p of productDocs) {
      const patch = {};
      if (!Number.isSafeInteger(p.id) || p.id < 1) patch.id = ++nextProductId;
      const sku = String(p.feed_code || p.sku || '')
        .trim()
        .toUpperCase();
      if (sku && !p.sku) patch.sku = sku;
      if (sku && !p.feed_code) patch.feed_code = sku;
      const species =
        p.type_species ||
        p.species ||
        p.category ||
        p.category_group ||
        'Other';
      if (!p.category) patch.category = species;
      if (!p.type_species) patch.type_species = species;
      if (!p.category_group) patch.category_group = 'Poultry & Cattle';
      const bag = Number(p.bag_size_kg || parseFloat(p.weight) || 50);
      if (!p.bag_size_kg) patch.bag_size_kg = bag;
      if (!p.weight) patch.weight = `${bag} kg`;
      if (!p.unit) patch.unit = 'bag';
      if (!p.description) patch.description = p.name || sku;
      const stock = Number(p.stock_units ?? p.stock ?? 0);
      if (p.stock === undefined) patch.stock = stock;
      if (p.stock_units === undefined) patch.stock_units = stock;
      if (p.price_cents === undefined) {
        const tpBag = Number(
          p.price_tp_per_bag ?? Number(p.price_tp_per_kg) * bag,
        );
        if (Number.isFinite(tpBag) && tpBag >= 0)
          patch.price_cents = Math.round(tpBag * 100);
        else
          console.warn(
            `Product ${sku || p._id} has no valid TP price; fix it before ordering.`,
          );
      }
      if (!p.created_at) patch.created_at = new Date().toISOString();
      if (Object.keys(patch).length) {
        await products.updateOne({ _id: p._id }, { $set: patch });
        normalized++;
      }
    }
    await db
      .collection('counters')
      .updateOne(
        { _id: 'products' },
        { $max: { value: nextProductId } },
        { upsert: true },
      );
    // Imported mill documents use mill_code; the dashboard expects dealer_code
    // as the common business identifier. Preserve the original mill_code too.
    const millsToMigrate = await users
      .find({ role: 'mill', dealer_code: null, mill_code: { $type: 'string' } })
      .toArray();
    for (const mill of millsToMigrate) {
      const code = mill.mill_code.trim();
      if (!/^MILL-\d+$/.test(code)) {
        console.warn(`Skipping invalid mill code: ${code}`);
        continue;
      }
      if (await users.findOne({ dealer_code: code, _id: { $ne: mill._id } })) {
        console.warn(
          `Skipping ${mill.email}: business code ${code} is already assigned`,
        );
        continue;
      }
      try {
        await users.updateOne(
          { _id: mill._id, dealer_code: null },
          { $set: { dealer_code: code } },
        );
      } catch (error) {
        if (error.code !== 11000) throw error;
        console.warn(`Duplicate business code ${code}; skipped`);
      }
    }
    for (const role of ['dealer', 'mill']) {
      const prefix = role === 'dealer' ? 'DLR' : 'MILL';
      const matches = await users
        .find(
          { role, dealer_code: { $type: 'string' } },
          { projection: { dealer_code: 1 } },
        )
        .toArray();
      const max = Math.max(
        0,
        ...matches.map((u) =>
          Number(
            new RegExp(`^${prefix}-(\\d+)$`).exec(u.dealer_code)?.[1] || 0,
          ),
        ),
      );
      await db
        .collection('counters')
        .updateOne(
          { _id: 'business_' + role },
          { $max: { value: max } },
          { upsert: true },
        );
    }
    console.log(
      `Normalized ${normalized} existing product records for the app (no new products imported).`,
    );
    // $max keeps the counter monotonic across repeated seeds.
    await db
      .collection('counters')
      .updateOne(
        { _id: 'users' },
        { $max: { value: nextUserId } },
        { upsert: true },
      );
    console.log(
      `Seed finished. Created: ${created}, already present by email: ${existing}, skipped due to conflicts: ${skipped}.`,
    );
    console.log(
      'No product rows imported. Existing accounts and passwords were not modified.',
    );
    if (warnings.length) {
      console.warn(
        'Conflicts require manual review if you need all 10 demo accounts:',
      );
      warnings.forEach((message) => console.warn(`- ${message}`));
    }
  } finally {
    await client.close();
  }
}
main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
