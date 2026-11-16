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
    const orders = orderIds.length ? await db.collection('orders').find({ id: { $in: orderIds } }, { projection: { id: 1, user_id: 1 } }).toArray() : [];
    const owners = new Map(orders.map((order) => [order.id, order.user_id]));
    const staff = ['admin', 'moderator'].includes(user.role);
    const notifications = logs.filter((log) => {
      if (log.actor_id === user.id || !sectionOf(log)) return false;
      if (staff) return true;
      if (log.entity === 'order') return owners.get(Number(log.entity_id)) === user.id;
      return log.entity === 'product';
    }).map((log) => {
      const section = sectionOf(log);
      const id = log._id.toString();
      const message = section === 'payments' ? `Payment verified for order #${log.entity_id}` :
        section === 'orders' ? `Order #${log.entity_id} — ${log.action}` :
        section === 'products' ? `Product #${log.entity_id} — ${log.action}` : `User #${log.entity_id} — ${log.action}`;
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
