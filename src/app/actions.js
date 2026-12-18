'use server';
import { releaseOrderCredit } from '../lib/cancellation-credit';
import bcrypt from 'bcryptjs';
import { validateModeratorPhoto } from '../lib/moderator-photo';
import { validateDealerProfile } from '../lib/dealer-profile';
import { revalidatePath } from 'next/cache';
import { database, nextId, audit, withTransaction, plain } from '../lib/db';
import { requireUser, setSession, clearSession } from '../lib/auth';
import { dashboardData } from '../lib/queries';
import { assertActiveMarketer, assignInitial, snapshotAttribution } from '../lib/marketer-domain';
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
    if (!identifier) throw Error('Invalid credentials');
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
      user.status !== 'active' || !['admin','moderator','dealer','mill','marketer'].includes(user.role) ||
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
  const user = await requireUser(['admin','moderator','dealer','mill']);
  return { data: await dashboardData(user) };
}
export async function saveUser(input) {
  try {
    const actor=await requireUser(['admin','marketer']), d=await database(), users=d.collection('users');
    const marketing=actor.role==='marketer';
    if(marketing&&input.id!=null)throw Error('Marketers can only register new customers');
    const existing=input.id!=null&&input.id!==''?await users.findOne({id:positiveInt(input.id),role:{$in:['dealer','mill','moderator']},status:{$in:['active','inactive']}}):null;
    if(input.id!=null&&input.id!==''&&!existing)throw Error('Account is not editable; review registrations separately');
    const role=existing?.role||clean(input.role||'dealer');
    if(!['dealer','mill','moderator'].includes(role)||(marketing&&!['dealer','mill'].includes(role)))throw Error('Invalid role');
    const customer=['dealer','mill'].includes(role);
    const source=marketing?{organization:{name:input.dealer_profile?.organization?.name,address:input.dealer_profile?.organization?.address},owner:{name:input.dealer_profile?.owner?.name,mobile:input.dealer_profile?.owner?.mobile,email:input.dealer_profile?.owner?.email},nominee:{}}:input.dealer_profile;
    if(marketing && ![source.organization.name,source.organization.address,source.owner.name,source.owner.mobile].every(v=>typeof v==='string'&&v.trim()))throw Error('Organization name/address and owner name/mobile are required');
    const profile=customer?validateDealerProfile(source,{editing:!!existing}):null;
    const name=profile?profile.organization.name:clean(input.name),email=(profile?profile.owner.email:clean(input.email)).toLowerCase(),username=clean(input.username).toLowerCase();
    if((marketing&&!name)||name.length>500)throw Error('Enter a valid name');
    if(email&&(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||email.length>254))throw Error('Invalid email');
    if(!/^[a-z0-9._-]{3,40}$/.test(username))throw Error('Username must be 3–40 characters (letters, numbers, dot, underscore, hyphen)');
    const phone=profile?profile.owner.mobile:clean(input.phone),address=profile?profile.organization.address:clean(input.address);
    const contact={name,email:email||null,username,phone,address,...(profile?{dealer_profile:profile}:{employee_id:clean(input.employee_id??existing?.employee_id)||null,designation:clean(input.designation??existing?.designation),...(input.photo!==undefined?{photo:validateModeratorPhoto(input.photo)}:{})})};
    if([phone,address,contact.employee_id,contact.designation].some(v=>v&&v.length>500))throw Error('Contact information is too long');
    const password=String(input.password||''),confirmPassword=String(input.confirmPassword||'');
    if(!existing||password||confirmPassword){
      if(password.length<8||Buffer.byteLength(password)>72)throw Error('Password must be at least 8 characters and at most 72 bytes');
      if(password!==confirmPassword)throw Error('Passwords do not match');
    }
    const hash=password?await bcrypt.hash(password,12):null;
    const partyContact={business_name:name,phone,address,...(profile?{bin:profile.organization.bin,tin:profile.organization.tin}:{})};
    let id;
    await withTransaction(async session=>{
      const t=new Date();
      if(existing){
        id=existing.id;
        const status=input.status==='inactive'?'inactive':'active';
        const result=await users.updateOne({id,role:existing.role,status:{$in:['active','inactive']}},{$set:{...contact,...(hash?{password_hash:hash}:{}),status,updated_at:t.toISOString()}},{session});
        if(result.matchedCount!==1)throw Error('Account changed');
        if(customer)await d.collection('parties').updateOne({user_id:id},{$set:{...partyContact,status}},{session});
        await audit(actor.id,'update','user',id,session);
      }else{
        const mid=customer?(marketing?actor.id:input.marketer_id==null||input.marketer_id===''?null:positiveInt(input.marketer_id)):null;
        if(mid!==null)await assertActiveMarketer(d,mid,session);
        id=await nextId('users',session);
        let dealer_code=null;
        if(customer){const sequence=await nextId('business_'+role,session);dealer_code=(role==='dealer'?'DLR':'MILL')+'-'+String(sequence).padStart(3,'0');}
        await users.insertOne({id,...contact,role,dealer_code,password_hash:hash,status:marketing?'pending_approval':'active',created_at:t.toISOString(),created_by:actor.id,...(customer?{introduced_by:mid,introduced_at:mid===null?null:t,reviewed_by:marketing?null:actor.id,reviewed_at:marketing?null:t,review_reason:null,assignment_revision:0}:{})},{session});
        if(customer&&!marketing){
          await d.collection('parties').insertOne({id,user_id:id,code:dealer_code,...partyContact,classification:role,location_codes:['FACTORY-001'],status:'active',created_at:t.toISOString()},{session});
          await assignInitial(d,session,id,mid,actor.id,t);
        }
        await audit(actor.id,marketing?'register':'create','user',id,session,{new_marketer_id:mid});
      }
    });
    return {...success(),id};
  }catch(e){if(e?.code===11000)return {error:'Username, email or account code already exists'};return fail(e);}
}
export async function removeUser(id) {
  try{
    const actor=await requireUser('admin'),d=await database(),userId=positiveInt(id);
    await withTransaction(async session=>{
      const r=await d.collection('users').updateOne({id:userId,role:{$in:['dealer','mill','moderator']},status:'active'},{$set:{status:'inactive',updated_at:now()}},{session});
      if(!r.matchedCount)throw Error('Active account not found');
      await d.collection('parties').updateOne({user_id:userId},{$set:{status:'inactive'}},{session});
      await audit(actor.id,'deactivate','user',userId,session);
    });
    return success();
  }catch(e){return fail(e);}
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
        if (stock !== old.stock) {
          const oldBalance = await d.collection('stock_balances').findOne({ location_code: 'FACTORY-001', product_id: id }, { session });
          if (!oldBalance || stock < oldBalance.reserved_bags) throw Error('New stock cannot be below reserved stock');
          await d.collection('stock_balances').updateOne({ _id: oldBalance._id }, { $set: { on_hand_bags: stock } }, { session });
        }
        if (stock !== old.stock)
          await d.collection('stock_movements').insertOne(
            {
              product_id: id, location_code:'FACTORY-001',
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
        await d.collection('stock_balances').insertOne({ location_code: 'FACTORY-001', product_id: id, on_hand_bags: stock, reserved_bags: 0 }, { session });
        await d.collection('stock_movements').insertOne(
          {
            product_id: id, location_code:'FACTORY-001',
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
  try{
    const actor=await requireUser(manager),d=await database(),pid=positiveInt(id);
    await withTransaction(async session=>{
      const r=await d.collection('products').updateOne({id:pid,status:'active'},{$set:{status:'inactive'}},{session});
      if(!r.matchedCount)throw Error('Product not found');
      await audit(actor.id,'deactivate','product',pid,session);
    });
    return success();
  }catch(e){return fail(e);}
}
export async function createOrder(lines, destination) {
  try {
    const actor = await requireUser(['dealer', 'mill']);
    if (typeof destination !== 'string' || !destination.trim() || destination.trim().length > 500) throw Error('Enter a delivery destination (maximum 500 characters)');
    if (!Array.isArray(lines) || !lines.length || lines.length > 50)
      throw Error('Select 1–50 products');
    const d = await database();
    let orderId;
    await withTransaction(async (session, standalone) => {
      const merged = new Map();
      for (const line of lines) {
        const id = positiveInt(line.product_id),
          qty = positiveInt(line.quantity);
        const manualPrice = line.unit_price_cents;
        if (manualPrice !== undefined && (!Number.isSafeInteger(manualPrice) || manualPrice <= 0))
          throw Error('Enter a valid positive manual price');
        const previous = merged.get(id);
        if (previous && previous.manualPrice !== manualPrice)
          throw Error('Conflicting prices for the same product');
        const sum = (previous?.qty || 0) + qty;
        if (!Number.isSafeInteger(sum)) throw Error('Quantity too large');
        merged.set(id, { qty: sum, manualPrice });
      }
      let total = 0;
      const selected = [];
      for (const [id, { qty, manualPrice }] of merged) {
        const p = await d
          .collection('products')
          .findOne({ id, status: 'active' }, { session });
        if (!p) throw Error(`Product ${id} is unavailable`);
        const price = manualPrice ?? Number(p.price_cents),
          stock = Number(p.stock);
        if (!Number.isSafeInteger(price) || price < 0)
          throw Error(`Invalid price for ${p.name}`);
        const balance = await d.collection('stock_balances').findOne({ location_code: 'FACTORY-001', product_id: id }, { session });
        if (!Number.isSafeInteger(stock) || !balance || balance.on_hand_bags - balance.reserved_bags < qty)
          throw Error(`Insufficient available stock for ${p.name}`);
        total += price * qty;
        if (!Number.isSafeInteger(total)) throw Error('Order amount too large');
        selected.push({ p, qty, price });
      }
      const attribution=await snapshotAttribution(d,session,actor.id);
      orderId = await nextId('orders', session);
      try {
        await d.collection('orders').insertOne(
          {
            id: orderId,
            order_code: `ORDER-${String(orderId).padStart(10, '0')}`,
            delivery_destination: destination.trim(),
            user_id: actor.id,
            status: 'pending',
            total_cents: total,
            paid_cents: 0, ...attribution.fields,
            created_at: attribution.at.toISOString(),
            updated_at: attribution.at.toISOString(),
          },
          { session },
        );
        for (const { p, qty, price } of selected) {
          await d.collection('order_items').insertOne(
            {
              id: await nextId('order_items', session),
              order_id: orderId,
              product_id: p.id,
              product_name: p.name,
              feed_code: p.feed_code || p.sku,
              bag_size_kg: p.bag_size_kg,
              quantity: qty, fulfilled_qty:0,
              unit_price_cents: price,
              original_price_cents: Number.isSafeInteger(Number(p.price_cents)) && p.price_cents != null ? Number(p.price_cents) : null,
              price_mrp_per_bag: p.price_mrp_per_bag,
            },
            { session },
          );
        }
        await audit(actor.id, 'create', 'order', orderId, session);
      } catch (error) {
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
        approved: {},
        partially_fulfilled: {},
      };
      const status = allowed[o.status]?.[action];
      if (!status) throw Error('This order cannot be changed to that status');
      const r = await d
        .collection('orders')
        .updateOne(
          { id, status: o.status },
          { $set: { status, updated_at: now() } },
          { session },
        );
      if (r.modifiedCount !== 1)
        throw Error('Order status changed; please refresh');
      if (status === 'approved') {
        const items = await d.collection('order_items').find({ order_id: id }, { session }).toArray();
        for (const item of items) {
          const balance = await d.collection('stock_balances').findOne({ location_code: 'FACTORY-001', product_id: item.product_id }, { session });
          if (!balance || balance.on_hand_bags - balance.reserved_bags < item.quantity) throw Error(`Insufficient available stock for ${item.product_name}`);
          const r = await d.collection('stock_balances').updateOne({ _id: balance._id, reserved_bags: balance.reserved_bags }, { $inc: { reserved_bags: item.quantity } }, { session });
          if (r.modifiedCount !== 1) throw Error('Stock reservation conflict; retry');
        }
      }
      if (['rejected','cancelled'].includes(status)) await releaseOrderCredit(d,session,o,actor.id,action);
      else await audit(actor.id, action, 'order', id, session);
    });
    return success();
  } catch (e) {
    return fail(e);
  }
}

export async function verifyPayment(id, input) {
  return { error: 'ERP payments are recorded from ERP > Ledger as customer receipts, then manually allocated to posted invoices.' };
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
    const actor = await requireUser(manager),
      d = await database();
    const name = clean(input.name),
      email = clean(input.email).toLowerCase(),
      username = clean(
        input.username || actor.username || email.split('@')[0],
      ).toLowerCase();
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
      throw Error('Invalid email');
    if (!/^[a-z0-9._-]{3,40}$/.test(username)) throw Error('Invalid username');
    const current = await d.collection('users').findOne({ id: actor.id });
    if (!current) throw Error('Account not found');
    const changes = {
      name,
      email: email || null,
      username,
      phone: clean(input.phone),
      address: clean(input.address),
    };
    if (actor.role === 'moderator' && input.photo !== undefined) changes.photo = validateModeratorPhoto(input.photo);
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
    await withTransaction(async session=>{
      const r=await d.collection('users').updateOne({_id:current._id,status:'active'},{$set:changes},{session});
      if(!r.matchedCount)throw Error('Account changed');
      await audit(actor.id,'update profile','user',actor.id,session);
    });
    return success();
  } catch (e) {
    return fail(e);
  }
}

export async function browseProducts(input = {}) {
  const user = await requireUser(['admin','moderator','dealer','mill']);
  const collection = (await database()).collection('products');
  const scope = manager.includes(user.role) ? {} : { status: 'active' };
  const query = { ...scope };
  const search = clean(input.search).slice(0, 120);
  if (search) {
    const escaped = search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    query.$or = ['name', 'sku', 'feed_code', 'category', 'category_group', 'type_species'].map(field => ({ [field]: { $regex: escaped, $options: 'i' } }));
  }
  if (input.filter === 'In stock') query.stock = { $gt: 0 };
  else if (input.filter === 'Out of stock') query.stock = { $eq: 0 };
  else if (typeof input.filter === 'string' && input.filter !== 'all' && input.filter) query.category = input.filter;
  const sorts = { newest: { created_at: -1, id: -1 }, name: { name: 1, id: -1 }, priceAsc: { price_cents: 1, id: -1 }, priceDesc: { price_cents: -1, id: -1 }, stockAsc: { stock: 1, id: -1 }, stockDesc: { stock: -1, id: -1 } };
  const [total, categories] = await Promise.all([collection.countDocuments(query), collection.distinct('category', scope)]);
  const limit = [5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55, 60, 65, 70, 75, 80, 85, 90, 95, 100].includes(Number(input.limit)) ? Number(input.limit) : 5;
  const pages = Math.max(1, Math.ceil(total / limit));
  const requestedPage = Number(input.page);
  const page = Number.isSafeInteger(requestedPage) && requestedPage >= 1 && requestedPage <= pages ? requestedPage : 1;
  const products = await collection.find(query).sort(Object.hasOwn(sorts, input.sort) ? sorts[input.sort] : sorts.newest).skip((page - 1) * limit).limit(limit).toArray();
  return plain({ products, total, pages, page, limit, categories: categories.filter(x => typeof x === 'string').sort() });
}

export async function cartProducts(ids) {
  await requireUser(['dealer', 'mill']);
  const valid = [...new Set((Array.isArray(ids) ? ids : []).map(Number).filter(x => Number.isSafeInteger(x) && x > 0))].slice(0, 50);
  return plain(await (await database()).collection('products').find({ id: { $in: valid }, status: 'active' }).limit(50).toArray());
}

export async function browseCustomers(input = {}) {
  const actor = await requireUser(manager);
  const collection = (await database()).collection('users');
  const query = { role: { $in: actor.role === 'admin' ? ['dealer', 'mill', 'moderator'] : ['dealer', 'mill'] },status:{$in:['active','inactive']} };
  const search = clean(input.search).slice(0, 120);
  if (search) {
    const escaped = search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    query.$or = ['name', 'email', 'phone', 'address', 'dealer_code', 'mill_code', 'role', 'dealer_profile.owner.name'].map(field => ({ [field]: { $regex: escaped, $options: 'i' } }));
  }
  if (['active', 'inactive'].includes(input.filter)) query.status = input.filter;
  const sorts = { newest: { created_at: -1, id: -1 }, oldest: { created_at: 1, id: 1 }, name: { name: 1, id: -1 }, email: { email: 1, id: -1 } };
  const total = await collection.countDocuments(query);
  const limit = [5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55, 60, 65, 70, 75, 80, 85, 90, 95, 100].includes(Number(input.limit)) ? Number(input.limit) : 5;
  const pages = Math.max(1, Math.ceil(total / limit));
  const requested = Number(input.page);
  const page = Number.isSafeInteger(requested) && requested >= 1 && requested <= pages ? requested : 1;
  const users = await collection.find(query, { projection: { password_hash: 0, ...(actor.role==='admin'?{}:{dealer_profile:0,photo:0}) } }).sort(Object.hasOwn(sorts, input.sort) ? sorts[input.sort] : sorts.newest).skip((page - 1) * limit).limit(limit).toArray();
  return plain({ users, total, pages, page, limit });
}

export async function getDealerProfileForEdit(id) {
  await requireUser('admin');
  const user=await (await database()).collection('users').findOne({id:positiveInt(id),role:{$in:['dealer','mill']}},{projection:{dealer_profile:1}});
  if(!user) throw Error('Customer not found');
  return plain(user.dealer_profile || {});
}

export async function getModeratorProfile(id) {
  await requireUser('admin');
  const user = await (await database()).collection('users').findOne({id:positiveInt(id),role:'moderator'}, {projection:{_id:0,id:1,name:1,email:1,phone:1,address:1,username:1,employee_id:1,designation:1,status:1,created_at:1,photo:1}});
  if (!user) throw Error('Moderator not found');
  return plain(user);
}
