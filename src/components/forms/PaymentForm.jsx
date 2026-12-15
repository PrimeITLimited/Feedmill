'use client';
import { Wallet as ActionWallet } from 'lucide-react';
import { FormActions, modalPrimary, useModalFormId } from '../ui/ModalForm';
import { useState } from 'react';
import { verifyPayment } from '../../app/actions';
import { Field, Primary, SelectField, money } from '../ui/UI';
export function PaymentForm({ order, onDone }) {
  const [amount, setAmount] = useState(
      ((order.total_cents - (order.paid_cents || 0)) / 100).toFixed(2),
    ),
    [method, setMethod] = useState('bKash'),
    [reference, setReference] = useState(''),
    [details, setDetails] = useState(''),
    [error, setError] = useState(''),
    [busy, setBusy] = useState(false);
  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    const r = await verifyPayment(order.id, {
      amount,
      method,
      reference,
      details,
    });
    setBusy(false);
    if (r.error) setError(r.error);
    else onDone();
  }
  const formId = useModalFormId();
  return (
    <form id={formId} onSubmit={submit} className="space-y-5">
      <div className="rounded-xl bg-primary/10 dark:bg-white/5 p-5">
        <p className="text-xs text-secondary">
          {order.order_code || 'Order reference unavailable'} · Total payable
        </p>
        <p className="font-display text-3xl font-bold mt-2">
          {money(order.total_cents)}
        </p>
      </div>
      <Field
        label="Amount paid (BDT)"
        required
        type="number"
        min="0.01"
        max={(order.total_cents - (order.paid_cents || 0)) / 100}
        step="0.01"
        value={amount}
        onChange={(e) => setAmount(e.target.value)}
      />
      <SelectField
        label="Payment option (verified by staff)"
        value={method}
        onChange={(e) => setMethod(e.target.value)}
        options={['bKash', 'Nagad', 'Bank transfer', 'Cash', 'Card (demo)']}
      />
      <Field
        label="Payment reference / transaction ID (optional)"
        value={reference}
        onChange={(e) => setReference(e.target.value)}
        placeholder="Auto-generated if left blank"
      />
      <Field
        label="Additional payment information (optional)"
        value={details}
        onChange={(e) => setDetails(e.target.value)}
        placeholder="Notes or account information"
      />
      <p className="text-xs text-muted">
        Staff verification records a payment entry; remaining due is calculated
        automatically.
      </p>
      {error && <p className="text-xs text-danger">{error}</p>}
      <FormActions formId={formId}><button className={modalPrimary} disabled={busy}><ActionWallet size={16}/>
        {busy ? 'Processing...' : 'Confirm payment'}
      </button></FormActions>
    </form>
  );
}
