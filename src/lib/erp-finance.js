/** Pure, integer-minor-unit rules shared by ERP posting and tests. */
export function cents(value) {
  const n = Number(value);
  if (!Number.isFinite(n) || n <= 0 || Math.abs(n * 100 - Math.round(n * 100)) > 0.000001) throw Error('Enter a positive amount with at most two decimal places');
  const result = Math.round(n * 100);
  if (!Number.isSafeInteger(result)) throw Error('Amount is too large');
  return result;
}
export function paymentRemaining(order) {
  return Math.max(0, order.total_cents - (order.paid_cents || 0));
}
export function refundableAmount(order, invoicedMinor, alreadyRefundedMinor = 0) {
  return Math.max(0, (order.paid_cents || 0) - invoicedMinor - alreadyRefundedMinor);
}
export function invoiceDue(invoice) {
  return Math.max(0, invoice.total_minor - (invoice.allocated_minor || 0));
}
export function allocateAmounts(available, invoices) {
  let left = available;
  const allocations = [];
  for (const invoice of invoices) {
    const amount = Math.min(left, invoiceDue(invoice));
    if (amount > 0) allocations.push({ invoice_id: invoice.id, amount_minor: amount });
    left -= amount;
    if (!left) break;
  }
  return { allocations, remaining: left };
}

/** Customer balance is independent of orders and dispatch quantities.
 * Invoices create receivables; receipts create credit; settled refunds reverse credit.
 * Pending/declined refund proposals do not affect the ledger.
 */
export function partyPosition({ receipts = [], invoices = [], settledRefunds = [] }) {
  const sum = list => list.reduce((total, amount) => {
    if (!Number.isSafeInteger(amount) || amount < 0) throw Error('Invalid minor-unit amount');
    const next = total + amount;
    if (!Number.isSafeInteger(next)) throw Error('Amount overflow');
    return next;
  }, 0);
  const received = sum(receipts), invoiced = sum(invoices), refunded = sum(settledRefunds);
  const net = invoiced + refunded - received;
  if (!Number.isSafeInteger(net)) throw Error('Amount overflow');
  return { received, invoiced, refunded, due: Math.max(0, net), unadjusted: Math.max(0, -net) };
}
