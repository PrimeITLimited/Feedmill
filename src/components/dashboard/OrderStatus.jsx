'use client';
import { Status } from '../ui/UI';
export function paymentDue(order) {
  return Math.max(
    0,
    Number(
      order.invoice_due_cents ??
        Math.max(
          0,
          Number(order.total_cents || 0) - Number(order.paid_cents || 0),
        ),
    ),
  );
}

export function orderPriority(order) {
  if (['rejected', 'cancelled'].includes(order.status)) return 2;
  return paymentDue(order) === 0 ? 1 : 0;
}

export function paymentPriority(payment, orders) {
  const order = orders.find((o) => o.id === payment.order_id);
  return order ? orderPriority(order) : 0;
}

export function PaymentBadge({ order }) {
  const due = paymentDue(order);
  return (
    <Status
      value={
        (order.invoiced_cents || 0) === 0
          ? 'not invoiced'
          : due === 0
            ? 'paid'
            : (order.invoice_paid_cents || 0) > 0
              ? 'partial'
              : 'unpaid'
      }
    />
  );
}

export function DualStatus({ order }) {
  return (
    <div className="flex flex-wrap gap-1">
      <Status value={order.status} />
      {!['rejected', 'cancelled'].includes(order.status) && (
        <PaymentBadge order={order} />
      )}
    </div>
  );
}
