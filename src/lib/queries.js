import { paymentBalances } from './payment-balances';
import 'server-only';
import { database, plain } from './db';
export async function dashboardData(user) {
  if(!['admin','moderator','dealer','mill'].includes(user.role))throw Error('Not authorized');
  const d = await database();
  const admin = ['admin', 'moderator'].includes(user.role);
  const [productStats, usersAll, ordersAll, paymentsAll, itemsAll] =
    await Promise.all([
      d.collection('products').aggregate([
        { $group: { _id: null, count: { $sum: 1 }, stock: { $sum: '$stock' }, categories: { $addToSet: { group: { $ifNull: ['$category_group', { $ifNull: ['$category', 'Other'] }] }, species: { $ifNull: ['$type_species', { $ifNull: ['$species', ''] }] } } } } },
      ]).toArray(),
      d
        .collection('users')
        .find(
          { role: { $in: ['dealer', 'mill', 'moderator'] },status:{$in:['active','inactive']} },
          { projection: { password_hash: 0, dealer_profile: 0, photo: 0 } },
        )
        .sort({ id: 1 })
        .toArray(),
      d
        .collection('orders')
        .find(admin ? {} : { user_id: user.id })
        .sort({ created_at: -1, id: -1 })
        .toArray(),
      d
        .collection('payments')
        .find({status:{$nin:['pending_verification','rejected']},...(admin?{}:{user_id:user.id})})
        .sort({ created_at: -1, id: -1 })
        .toArray(),
      admin ? d.collection('order_items').find({}).toArray() : d.collection('order_items').aggregate([{$lookup:{from:'orders',localField:'order_id',foreignField:'id',as:'own_order'}},{$match:{'own_order.user_id':user.id}},{$unset:['own_order','original_price_cents']}]).toArray(),
    ]);
  const invoiceByOrder = new Map();
  const invoiceDocs = await d.collection('invoices').find(admin ? { status: 'posted' } : { status: 'posted', user_id: user.id }).toArray();
  for (const invoice of invoiceDocs) {
    const prior = invoiceByOrder.get(invoice.order_id) || { total: 0, paid: 0, deliveryPending: 0 };
    if(['ready_to_deliver','dispatched'].includes(invoice.delivery_status)) prior.deliveryPending++;
    prior.total += invoice.total_minor;
    prior.paid += invoice.allocated_minor || 0;
    invoiceByOrder.set(invoice.order_id, prior);
  }
  const usersById = new Map(usersAll.map((u) => [u.id, u]));
  const orders = ordersAll.map((o) => {
    const u = usersById.get(o.user_id) || {};
    return {
      ...o,
      invoiced_cents: invoiceByOrder.get(o.id)?.total || 0,
      invoice_paid_cents: invoiceByOrder.get(o.id)?.paid || 0,
      applied_cents: invoiceByOrder.get(o.id)?.paid || 0,
      invoice_due_cents: (invoiceByOrder.get(o.id)?.total || 0) - (invoiceByOrder.get(o.id)?.paid || 0),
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
  // ERP totals are derived from posted invoices and party ledger, not order commitments.
  const [erpInvoices, erpReceipts, partyBalances] = await Promise.all([
    d.collection('invoices').aggregate([
      { $match: { status: 'posted', type: 'sale', ...(admin ? {} : { user_id: user.id }) } },
      { $group: { _id: null, total: { $sum: '$total_minor' } } },
    ]).toArray(),
    d.collection('payments').aggregate([
      { $match: { erp: true, status: 'processed', ...(admin ? {} : { user_id: user.id }) } },
      { $group: { _id: null, total: { $sum: '$amount_minor' } } },
    ]).toArray(),
    d.collection('ledger_entries').aggregate([
      ...(admin ? [] : [{ $lookup: { from: 'parties', localField: 'party_id', foreignField: 'id', as: 'party' } }, { $match: { 'party.user_id': user.id } }]),
      { $group: { _id: '$party_id', balance: { $sum: '$amount_minor' } } },
    ]).toArray(),
  ]);
  const {due:erpDue,unadjusted:erpAdvance} = await paymentBalances(d,admin?{}:{user_id:user.id});

  return plain({
    user,
    products: [],
    users: admin
      ? user.role === 'moderator'
        ? usersAll.filter((u) => ['dealer', 'mill'].includes(u.role))
        : usersAll
      : [],
    orders,
    payments,
    stats: {
      products: productStats[0]?.count || 0,
      customers: usersAll.filter((u) => ['dealer', 'mill'].includes(u.role))
        .length,
      dealers: usersAll.filter((u) => u.role === 'dealer').length,
      orders: orders.length,
      pending: orders.filter(o => invoiceByOrder.get(o.id)?.deliveryPending > 0 || o.invoice_due_cents > 0 || (!['rejected','cancelled','partially_cancelled','delivered','completed'].includes(o.status) && (o.status === 'pending' || o.items.some(i => Number(i.quantity) > Number(i.fulfilled_qty || 0))))).length,
      approved: orders.filter((o) => o.status === 'approved').length,
      completed: orders.filter((o) =>
        ['completed', 'delivered'].includes(o.status),
      ).length,
      sales: erpInvoices[0]?.total || 0,
      revenue: erpReceipts[0]?.total || 0,
      due: erpDue,
      advance: erpAdvance,
      received: erpReceipts[0]?.total || 0,
      delivered: orders.filter(o => o.status === 'delivered').length,
      stock: productStats[0]?.stock || 0,
      categories: productStats[0]?.categories.length || 0,
    },
  });
}
