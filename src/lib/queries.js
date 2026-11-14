import 'server-only';
import { database, plain } from './db';
export async function dashboardData(user) {
  const d = await database();
  const admin = ['admin', 'moderator'].includes(user.role);
  const [products, usersAll, ordersAll, paymentsAll, itemsAll] =
    await Promise.all([
      d.collection('products').find().sort({ id: -1 }).toArray(),
      d
        .collection('users')
        .find(
          { role: { $in: ['dealer', 'mill', 'moderator'] } },
          { projection: { password_hash: 0 } },
        )
        .sort({ id: 1 })
        .toArray(),
      d
        .collection('orders')
        .find(admin ? {} : { user_id: user.id })
        .sort({ id: -1 })
        .toArray(),
      d
        .collection('payments')
        .find(admin ? {} : { user_id: user.id })
        .sort({ id: -1 })
        .toArray(),
      d.collection('order_items').find().toArray(),
    ]);
  const usersById = new Map(usersAll.map((u) => [u.id, u]));
  const orders = ordersAll.map((o) => {
    const u = usersById.get(o.user_id) || {};
    return {
      ...o,
      customer: u.name || 'Unknown',
      customer_code: u.dealer_code || u.mill_code || '',
      customer_email: u.email || '',
      customer_phone: u.phone || '',
      customer_address: u.address || '',
      customer_status: u.status || '',
      items: itemsAll.filter((i) => i.order_id === o.id),
    };
  });
  const orderById = new Map(ordersAll.map((o) => [o.id, o]));
  const payments = paymentsAll.map((p) => {
    const u = usersById.get(p.user_id) || {};
    return {
      ...p,
      order_code: orderById.get(p.order_id)?.order_code || '',
      customer: u.name || 'Unknown',
      customer_code: u.dealer_code || u.mill_code || '',
      customer_email: u.email || '',
      customer_phone: u.phone || '',
      customer_address: u.address || '',
      customer_status: u.status || '',
    };
  });
  const totalSales = orders
    .filter((o) => ['completed', 'delivered'].includes(o.status))
    .reduce((s, o) => s + o.total_cents, 0);
  const revenue = payments.reduce((s, p) => s + p.amount_cents, 0);
  const due = orders
    .filter((o) => !['cancelled', 'rejected'].includes(o.status))
    .reduce((s, o) => s + Math.max(0, o.total_cents - (o.paid_cents || 0)), 0);
  return plain({
    user,
    products: admin ? products : products.filter((p) => p.status === 'active'),
    users: admin
      ? user.role === 'moderator'
        ? usersAll.filter((u) => ['dealer', 'mill'].includes(u.role))
        : usersAll
      : [],
    orders,
    payments,
    stats: {
      products: products.length,
      customers: usersAll.filter((u) => ['dealer', 'mill'].includes(u.role))
        .length,
      dealers: usersAll.filter((u) => u.role === 'dealer').length,
      orders: orders.length,
      pending: orders.filter((o) => o.status === 'pending').length,
      approved: orders.filter((o) => o.status === 'approved').length,
      completed: orders.filter((o) =>
        ['completed', 'delivered'].includes(o.status),
      ).length,
      sales: totalSales,
      revenue,
      due,
      stock: products.reduce((s, p) => s + (p.stock || 0), 0),
      categories: new Set(
        products.map((p) =>
          [
            p.category_group || p.category || 'Other',
            p.type_species || p.species || '',
          ].join(' / '),
        ),
      ).size,
    },
  });
}
