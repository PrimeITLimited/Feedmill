import { NextResponse } from 'next/server';
import { ObjectId } from 'mongodb';
import { currentUser } from '../../../lib/auth';
import { database } from '../../../lib/db';

export const dynamic = 'force-dynamic';
const sections = ['users', 'products', 'orders', 'payments', 'profile'];
const zero = '000000000000000000000000';
const isId = (value) => typeof value === 'string' && /^[a-f0-9]{24}$/i.test(value);
const sectionOf = (log) => log.entity === 'order' ? (log.action === 'verify payment' ? 'payments' : 'orders') : log.entity === 'product' ? 'products' : log.entity === 'user' ? 'users' : null;

async function getState(db, user) {
  const collection = db.collection('notification_read_states');
  let state = await collection.findOne({ user_id: user.id });
  if (!state) {
    const latest = await db.collection('audit_logs').findOne({}, { sort: { _id: -1 }, projection: { _id: 1 } });
    const baseline = latest?._id.toString() || zero;
    await collection.updateOne({ user_id: user.id }, { $setOnInsert: { user_id: user.id, baseline, read: {} } }, { upsert: true });
    state = await collection.findOne({ user_id: user.id });
  }
  return state;
}

export async function GET() {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  try {
    const db = await database();
    const state = await getState(db, user);
    const baseline = isId(state.baseline) ? state.baseline : zero;
    const logs = await db.collection('audit_logs').find({ _id: { $gt: new ObjectId(baseline) } }).sort({ _id: -1 }).limit(300).toArray();
    const orderIds = [...new Set(logs.filter((log) => log.entity === 'order').map((log) => Number(log.entity_id)))];
    const orders = orderIds.length ? await db.collection('orders').find({ id: { $in: orderIds } }, { projection: { id: 1, user_id: 1, order_code: 1 } }).toArray() : [];
    const owners = new Map(orders.map((order) => [order.id, order.user_id]));
    const staff = ['admin', 'moderator'].includes(user.role);
    const orderCodes = new Map(orders.map(o=>[o.id,o.order_code]));
    const productIds = logs.filter(l=>l.entity==='product').map(l=>Number(l.entity_id));
    const userIds = staff ? logs.filter(l=>l.entity==='user').map(l=>Number(l.entity_id)) : [];
    const [products,users] = await Promise.all([
      db.collection('products').find({id:{$in:productIds}},{projection:{id:1,product_code:1,code:1}}).toArray(),
      db.collection('users').find({id:{$in:userIds}},{projection:{id:1,dealer_code:1,mill_code:1,employee_id:1,username:1}}).toArray()
    ]);
    const productCodes = new Map(products.map(p=>[p.id,p.product_code||p.code]));
    const userCodes = new Map(users.map(u=>[u.id,u.dealer_code||u.mill_code||u.employee_id||u.username]));
    const notifications = logs.filter((log) => {
      if (log.actor_id === user.id || !sectionOf(log)) return false;
      if (staff) return true;
      if (log.entity === 'order') return owners.get(Number(log.entity_id)) === user.id;
      return log.entity === 'product';
    }).map((log) => {
      const section = sectionOf(log);
      const id = log._id.toString();
      const cancellation = ['cancel','reject','cancel_remaining'].includes(log.action) && log.entity === 'order';
      const credit = log.credit_transferred_minor || 0;
      const orderRef = orderCodes.get(Number(log.entity_id)) || 'Order reference unavailable';
      const cancellationMessage = `${orderRef} — ${log.action === 'cancel_remaining' ? 'remaining goods cancelled' : log.action === 'reject' ? 'rejected' : 'cancelled'}${credit > 0 ? `. BDT ${(credit/100).toFixed(2)} transferred to Credit Balance.` : '.'}`;
      const message = cancellation ? cancellationMessage : section === 'payments' ? `Payment verified for ${orderRef}` :
        section === 'orders' ? `${orderRef} — ${log.action}` :
        section === 'products' ? `${productCodes.get(Number(log.entity_id)) || 'Product reference unavailable'} — ${log.action}` : `${userCodes.get(Number(log.entity_id)) || 'User reference unavailable'} — ${log.action}`;
      return { id, section, message, createdAt: log.created_at, unread: id > (state.read?.[section] || baseline) };
    });
    const counts = Object.fromEntries(sections.map((section) => [section, notifications.filter((n) => n.section === section && n.unread).length]));
    return NextResponse.json({ notifications: notifications.slice(0, 80), counts });
  } catch {
    return NextResponse.json({ error: 'Unable to check notifications' }, { status: 500 });
  }
}

export async function POST(request) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  try {
    const { section } = await request.json();
    if (!sections.includes(section)) return NextResponse.json({ error: 'Invalid section' }, { status: 400 });
    const db = await database();
    await getState(db, user);
    const latest = await db.collection('audit_logs').findOne({}, { sort: { _id: -1 }, projection: { _id: 1 } });
    await db.collection('notification_read_states').updateOne({ user_id: user.id }, { $set: { [`read.${section}`]: latest?._id.toString() || zero } });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: 'Unable to mark notifications read' }, { status: 500 });
  }
}
