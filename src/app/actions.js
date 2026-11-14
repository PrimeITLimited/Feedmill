'use server';
import bcrypt from 'bcryptjs';
import { revalidatePath } from 'next/cache';
import { database, nextId, audit, withTransaction } from '../lib/db';
import { requireUser, setSession, clearSession } from '../lib/auth';
import { dashboardData } from '../lib/queries';
const fail = (e) => ({
  error: e instanceof Error ? e.message : 'Something went wrong',
});
const clean = (v) => String(v ?? '').trim();
const positiveInt = (v) => {
  const n = Number(v);
  if (!Number.isSafeInteger(n) || n < 1)
    throw Error('Enter a valid positive integer');
  return n;
};
const cents = (v) => {
  const n = Number(v);
  if (
    !Number.isFinite(n) ||
    n < 0 ||
    Math.abs(Math.round(n * 100) - n * 100) > 0.000001
  )
    throw Error('Enter a valid price with up to two decimals');
  return Math.round(n * 100);
};
const success = () => {
  revalidatePath('/');
  return { ok: true };
};
const now = () => new Date().toISOString();
const manager = ['admin', 'moderator'];
export async function login(input) {
  try {
    const identifier = clean(input.identifier).toLowerCase();
    const d = await database();
    const user = await d.collection('users').findOne({
      $or: [
        { email: identifier },
        { username: identifier },
        {
          name: {
            $regex: `^${identifier.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`,
            $options: 'i',
          },
        },
      ],
    });
    if (
      !user ||
      user.status !== 'active' ||
      !(await bcrypt.compare(String(input.password || ''), user.password_hash))
    )
      throw Error('Invalid credentials');
    await setSession(user);
    return success();
  } catch (e) {
    return fail(e);
  }
}
export async function logout() {
  await clearSession();
  return success();
}
export async function refresh() {
  const user = await requireUser();
  return { data: await dashboardData(user) };
}
export async function saveUser(input) {
  try {
    const actor = await requireUser('admin');
    const d = await database();
    const name = clean(input.name),
      email = clean(input.email).toLowerCase();
    const username = clean(input.username || email.split('@')[0]).toLowerCase();
    const role = clean(input.role || 'dealer');
    if (!name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
      throw Error('Valid name and email required');
    if (!/^[a-z0-9._-]{3,40}$/.test(username))
      throw Error(
        'Username must be 3–40 characters (letters, numbers, dot, underscore, hyphen)',
      );
    if (!['dealer', 'mill', 'moderator'].includes(role))
      throw Error('Invalid role');
    let id;
    if (input.id != null && input.id !== '') {
      id = positiveInt(input.id);
      const existing = await d
        .collection('users')
        .findOne({ id, role: { $ne: 'admin' } });
      if (!existing) throw Error('User not found');
      await d.collection('users').updateOne(
        { id },
        {
          $set: {
            name,
            email,
            username,
            phone: clean(input.phone),
            address: clean(input.address),
            status: input.status === 'inactive' ? 'inactive' : 'active',
          },
        },
      );
    } else {
      if (String(input.password || '').length < 8)
        throw Error('Password must be at least 8 characters');
      const password_hash = await bcrypt.hash(String(input.password), 12);
      await withTransaction(async (session) => {
        id = await nextId('users', session);
        let dealer_code = null;
        if (role === 'dealer' || role === 'mill') {
          const prefix = role === 'dealer' ? 'DLR' : 'MILL';
          const sequence = await nextId('business_' + role, session);
          dealer_code = `${prefix}-${String(sequence).padStart(3, '0')}`;
        }
        await d.collection('users').insertOne(
          {
            id,
            name,
            email,
            username,
            role,
            dealer_code,
            password_hash,
            phone: clean(input.phone),
            address: clean(input.address),
            status: 'active',
            created_at: now(),
          },
          { session },
        );
        await audit(actor.id, 'create', 'user', id, session);
      });
      return success();
    }
    await audit(actor.id, 'update', 'user', id);
    return success();
  } catch (e) {
    return fail(e);
  }
}

export async function removeUser(id) {
  try {
    const actor = await requireUser('admin');
    const d = await database();
    const r = await d
      .collection('users')
      .updateOne(
        { id: Number(id), role: { $in: ['dealer', 'mill', 'moderator'] } },
        { $set: { status: 'inactive' } },
      );
    if (!r.matchedCount) throw Error('User not found');
    await audit(actor.id, 'deactivate', 'user', Number(id));
    return success();
  } catch (e) {
    return fail(e);
  }
}
export async function saveProduct(input) {
  try {
    const actor = await requireUser(manager),
      d = await database();
    const name = clean(input.name),
      sku = clean(input.feed_code || input.sku).toUpperCase();
    const group = clean(input.category_group);
    const species = clean(
      input.type_species || input.species || input.category,
    );
    const bag = Number(input.bag_size_kg),
      stock = Number(input.stock_units ?? input.stock);
    if (!name || !sku || !species)
      throw Error('Name, feed code and species are required');
    if (
      ![
        'Poultry & Cattle',
        'Fish Feed: Floating',
        'Fish Feed: Sinking',
      ].includes(group)
    )
      throw Error('Select a valid category group');
    if (![10, 20, 25, 40, 50].includes(bag))
      throw Error('Bag size must be 10, 20, 25, 40 or 50 kg');
    if (!Number.isSafeInteger(stock) || stock < 0)
      throw Error('Stock must be a non-negative whole number');
    const tpKg = cents(input.price_tp_per_kg),
      mrpKg = cents(input.price_mrp_per_kg);
    if (mrpKg < tpKg) throw Error('MRP cannot be lower than TP');
    const tpBag = tpKg * bag,
      mrpBag = mrpKg * bag;
    if (
      input.price_tp_per_bag != null &&
      cents(input.price_tp_per_bag) !== tpBag
    )
      throw Error('TP bag price must equal TP/kg × bag size');
    if (
      input.price_mrp_per_bag != null &&
      cents(input.price_mrp_per_bag) !== mrpBag
    )
      throw Error('MRP bag price must equal MRP/kg × bag size');
    const fish = group !== 'Poultry & Cattle';
    const form = fish ? clean(input.form) : null;
    if (fish && !['Powder', 'Pellet', 'Crumble'].includes(form))
      throw Error('Select a valid fish feed form');
    const optionalNumber = (v, max) => {
      if (v == null || v === '') return null;
      const n = Number(v);
      if (!Number.isFinite(n) || n < 0 || n > max)
        throw Error('Invalid fish feed specification');
      return n;
    };
    const values = {
      name,
      sku,
      feed_code: sku,
      category: species,
      category_group: group,
      type_species: species,
      description: clean(input.description || name),
      unit: 'bag',
      weight: `${bag} kg`,
      bag_size_kg: bag,
      price_cents: tpBag,
      price_tp_per_kg: tpKg / 100,
      price_tp_per_bag: tpBag / 100,
      price_mrp_per_kg: mrpKg / 100,
      price_mrp_per_bag: mrpBag / 100,
      base_commission_per_kg: (mrpKg - tpKg) / 100,
      duration_uses: fish ? null : clean(input.duration_uses),
      form,
      size_mm: fish ? optionalNumber(input.size_mm, 100) : null,
      protein_percent: fish ? optionalNumber(input.protein_percent, 100) : null,
      stock,
      stock_units: stock,
      status: input.status === 'inactive' ? 'inactive' : 'active',
    };
    await withTransaction(async (session) => {
      let id;
      if (input.id != null && input.id !== '') {
        id = positiveInt(input.id);
        const old = await d.collection('products').findOne({ id }, { session });
        if (!old) throw Error('Product not found');
        await d
          .collection('products')
          .updateOne({ id }, { $set: values }, { session });
        if (stock !== old.stock)
          await d.collection('stock_movements').insertOne(
            {
              product_id: id,
              change_qty: stock - (old.stock || 0),
              reason: 'manual adjustment',
              actor_id: actor.id,
              created_at: now(),
            },
            { session },
          );
      } else {
        id = await nextId('products', session);
        await d
          .collection('products')
          .insertOne({ ...values, id, created_at: now() }, { session });
        await d.collection('stock_movements').insertOne(
          {
            product_id: id,
            change_qty: stock,
            reason: 'initial stock',
            actor_id: actor.id,
            created_at: now(),
          },
          { session },
        );
      }
      await audit(actor.id, 'save', 'product', id, session);
    });
    return success();
  } catch (e) {
    return fail(e);
  }
}

export async function removeProduct(id) {
  try {
    const actor = await requireUser(manager);
    const d = await database();
    const r = await d
      .collection('products')
      .updateOne({ id: Number(id) }, { $set: { status: 'inactive' } });
    if (!r.matchedCount) throw Error('Product not found');
    await audit(actor.id, 'deactivate', 'product', Number(id));
    return success();
  } catch (e) {
    return fail(e);
  }
}
export async function createOrder(lines) {
  try {
    const actor = await requireUser(['dealer', 'mill']);
    if (!Array.isArray(lines) || !lines.length || lines.length > 50)
      throw Error('Select 1–50 products');
    const d = await database();
    let orderId;
    await withTransaction(async (session, standalone) => {
      const merged = new Map();
      for (const line of lines) {
        const id = positiveInt(line.product_id),
          qty = positiveInt(line.quantity);
        const sum = (merged.get(id) || 0) + qty;
        if (!Number.isSafeInteger(sum)) throw Error('Quantity too large');
        merged.set(id, sum);
      }
      let total = 0;
      const selected = [];
      for (const [id, qty] of merged) {
        const p = await d
          .collection('products')
          .findOne({ id, status: 'active' }, { session });
        if (!p) throw Error(`Product ${id} is unavailable`);
        const price = Number(p.price_cents),
          stock = Number(p.stock);
        if (!Number.isSafeInteger(price) || price < 0)
          throw Error(`Invalid price for ${p.name}`);
        if (!Number.isSafeInteger(stock) || stock < qty)
          throw Error(`Insufficient stock for ${p.name}`);
        total += price * qty;
        if (!Number.isSafeInteger(total)) throw Error('Order amount too large');
        selected.push({ p, qty });
      }
      orderId = await nextId('orders', session);
      const reserved = [];
      try {
        // Reserve stock first. The conditional update prevents overselling even
        // when multiple customers place orders simultaneously.
        for (const { p, qty } of selected) {
          const r = await d
            .collection('products')
            .updateOne(
              { id: p.id, stock: { $gte: qty }, status: 'active' },
              { $inc: { stock: -qty, stock_units: -qty } },
              { session },
            );
          if (r.modifiedCount !== 1)
            throw Error(`Stock changed for ${p.name}. Please retry`);
          reserved.push({ id: p.id, qty });
        }
        await d.collection('orders').insertOne(
          {
            id: orderId,
            order_code: `ORDER-${String(orderId).padStart(10, '0')}`,
            user_id: actor.id,
            status: 'pending',
            total_cents: total,
            paid_cents: 0,
            created_at: now(),
            updated_at: now(),
          },
          { session },
        );
        for (const { p, qty } of selected) {
          await d.collection('order_items').insertOne(
            {
              id: await nextId('order_items', session),
              order_id: orderId,
              product_id: p.id,
              product_name: p.name,
              feed_code: p.feed_code || p.sku,
              bag_size_kg: p.bag_size_kg,
              quantity: qty,
              unit_price_cents: p.price_cents,
              price_mrp_per_bag: p.price_mrp_per_bag,
            },
            { session },
          );
          await d.collection('stock_movements').insertOne(
            {
              product_id: p.id,
              order_id: orderId,
              change_qty: -qty,
              reason: 'order reserved',
              created_at: now(),
            },
            { session },
          );
        }
        await audit(actor.id, 'create', 'order', orderId, session);
      } catch (error) {
        if (standalone) {
          // Best-effort cleanup when a standalone multi-write workflow fails.
          await Promise.allSettled([
            d.collection('orders').deleteOne({ id: orderId }),
            d.collection('order_items').deleteMany({ order_id: orderId }),
            d
              .collection('stock_movements')
              .deleteMany({ order_id: orderId, reason: 'order reserved' }),
            ...reserved.map(({ id, qty }) =>
              d
                .collection('products')
                .updateOne({ id }, { $inc: { stock: qty, stock_units: qty } }),
            ),
          ]);
        }
        throw error;
      }
    });
    revalidatePath('/');
    return { ok: true, orderId };
  } catch (e) {
    return fail(e);
  }
}

export async function updateOrder(id, action) {
  try {
    const actor = await requireUser(manager),
      d = await database();
    id = positiveInt(id);
    await withTransaction(async (session, standalone) => {
      const o = await d.collection('orders').findOne({ id }, { session });
      if (!o) throw Error('Order not found');
      const allowed = {
        pending: {
          approve: 'approved',
          reject: 'rejected',
          cancel: 'cancelled',
        },
        approved: { deliver: 'delivered' },
      };
      const status = allowed[o.status]?.[action];
      if (!status) throw Error('This order cannot be changed to that status');
      if (['rejected', 'cancelled'].includes(status) && (o.paid_cents || 0) > 0)
        throw Error('Refund recorded payments before rejecting an order');
      const r = await d
        .collection('orders')
        .updateOne(
          { id, status: o.status },
          { $set: { status, updated_at: now() } },
          { session },
        );
      if (r.modifiedCount !== 1)
        throw Error('Order status changed; please refresh');
      const restored = [];
      try {
        if (['rejected', 'cancelled'].includes(status)) {
          const items = await d
            .collection('order_items')
            .find({ order_id: id }, { session })
            .toArray();
          for (const item of items) {
            const result = await d
              .collection('products')
              .updateOne(
                { id: item.product_id },
                { $inc: { stock: item.quantity, stock_units: item.quantity } },
                { session },
              );
            if (result.modifiedCount !== 1)
              throw Error(
                `Product ${item.product_id} is missing; stock cannot be restored`,
              );
            restored.push(item);
            await d.collection('stock_movements').insertOne(
              {
                product_id: item.product_id,
                order_id: id,
                change_qty: item.quantity,
                reason: 'order ' + status,
                created_at: now(),
              },
              { session },
            );
          }
        }
        await audit(actor.id, action, 'order', id, session);
      } catch (error) {
        if (standalone) {
          await Promise.allSettled(
            restored.map((item) =>
              d.collection('products').updateOne(
                { id: item.product_id },
                {
                  $inc: {
                    stock: -item.quantity,
                    stock_units: -item.quantity,
                  },
                },
              ),
            ),
          );
          await d
            .collection('stock_movements')
            .deleteMany({ order_id: id, reason: 'order ' + status });
          await d
            .collection('orders')
            .updateOne(
              { id, status },
              { $set: { status: o.status, updated_at: now() } },
            );
        }
        throw error;
      }
    });
    return success();
  } catch (e) {
    return fail(e);
  }
}

export async function verifyPayment(id, input) {
  try {
    const actor = await requireUser(manager),
      d = await database();
    id = positiveInt(id);
    const method = clean(input.method),
      reference = clean(input.reference),
      details = clean(input.details),
      amount = cents(input.amount);
    if (amount <= 0) throw Error('Amount must be greater than zero');
    if (
      !['bKash', 'Nagad', 'Bank transfer', 'Cash', 'Card (demo)'].includes(
        method,
      )
    )
      throw Error('Select a valid payment method');
    await withTransaction(async (session, standalone) => {
      const order = await d.collection('orders').findOne({ id }, { session });
      if (
        !order ||
        !['approved', 'delivered', 'completed'].includes(order.status)
      )
        throw Error('Order must be approved first');
      const due = order.total_cents - (order.paid_cents || 0);
      if (amount > due) throw Error('Payment exceeds remaining due');
      const paymentId = await nextId('payments', session);
      const r = await d
        .collection('orders')
        .updateOne(
          { id, paid_cents: order.paid_cents || 0 },
          { $inc: { paid_cents: amount }, $set: { updated_at: now() } },
          { session },
        );
      if (r.modifiedCount !== 1) throw Error('Payment balance changed; retry');
      try {
        await d.collection('payments').insertOne(
          {
            id: paymentId,
            order_id: order.id,
            user_id: order.user_id,
            amount_cents: amount,
            method,
            reference: reference || `PAY-${String(paymentId).padStart(8, '0')}`,
            provider_details: details,
            status: 'processed',
            created_at: now(),
            verified_by: actor.id,
          },
          { session },
        );
        await audit(actor.id, 'verify payment', 'order', id, session);
      } catch (error) {
        if (standalone) {
          await d.collection('payments').deleteOne({ id: paymentId });
          await d
            .collection('orders')
            .updateOne(
              { id, paid_cents: (order.paid_cents || 0) + amount },
              { $inc: { paid_cents: -amount } },
            );
        }
        throw error;
      }
    });
    return success();
  } catch (e) {
    return fail(e);
  }
}

export async function payOrder(id, input) {
  return verifyPayment(id, input);
}

export async function changeOrderQuantity() {
  return { error: 'Placed orders are read-only. Please contact staff.' };
}

export async function forgotPassword() {
  return { error: 'Please contact your administrator to reset your password.' };
}
export async function updateProfile(input) {
  try {
    const actor = await requireUser(),
      d = await database();
    const name = clean(input.name),
      email = clean(input.email).toLowerCase(),
      username = clean(
        input.username || actor.username || email.split('@')[0],
      ).toLowerCase();
    if (!name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
      throw Error('Valid name and email required');
    if (!/^[a-z0-9._-]{3,40}$/.test(username)) throw Error('Invalid username');
    const current = await d.collection('users').findOne({ id: actor.id });
    if (!current) throw Error('Account not found');
    const changes = {
      name,
      email,
      username,
      phone: clean(input.phone),
      address: clean(input.address),
    };
    if (input.password) {
      if (
        !(await bcrypt.compare(
          String(input.currentPassword || ''),
          current.password_hash,
        ))
      )
        throw Error('Current password is incorrect');
      if (String(input.password).length < 8)
        throw Error('New password must have at least 8 characters');
      changes.password_hash = await bcrypt.hash(String(input.password), 12);
    }
    await d
      .collection('users')
      .updateOne({ _id: current._id }, { $set: changes });
    await audit(actor.id, 'update profile', 'user', actor.id);
    return success();
  } catch (e) {
    return fail(e);
  }
}
