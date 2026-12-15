// Pure ERP rules, shared by server posting and unit tests.
export const assertMinor = (value, label = 'Amount') => {
  if (!Number.isSafeInteger(value) || value < 0) throw Error(`${label} must be a non-negative integer in paisa`);
  return value;
};
export const assertQuantity = (value) => {
  if (!Number.isSafeInteger(value) || value <= 0) throw Error('Quantity must be a positive whole number of bags');
  return value;
};
export function ledgerPosition(entries) {
  return entries.reduce((sum, entry) => sum + entry.amount_minor, 0);
}
export function financialStatus(balance) {
  return balance > 0 ? 'receivable' : balance < 0 ? 'customer_credit' : 'settled';
}
export function invoiceRemaining(invoice, allocations = []) {
  const paid = allocations.reduce((sum, a) => sum + a.amount_minor, 0);
  return Math.max(0, invoice.total_minor - paid);
}
export function allocationCheck(payment, allocations, invoiceBalances) {
  const total = allocations.reduce((s, a) => s + assertMinor(a.amount_minor), 0);
  if (total > payment.unallocated_minor) throw Error('Insufficient unallocated payment credit');
  const used = new Set();
  for (const allocation of allocations) {
    if (used.has(allocation.invoice_id)) throw Error('Invoice repeated in allocation');
    used.add(allocation.invoice_id);
    if (!invoiceBalances.has(allocation.invoice_id)) throw Error('Invoice is not posted or belongs to another customer');
    if (allocation.amount_minor <= 0 || allocation.amount_minor > invoiceBalances.get(allocation.invoice_id)) throw Error('Allocation exceeds invoice due');
  }
  return total;
}
