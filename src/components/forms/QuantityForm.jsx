'use client';
import { actionFeedback } from '../ui/action-feedback';
import { Save as ActionSave } from 'lucide-react';
import { FormActions, modalPrimary, useModalFormId } from '../ui/ModalForm';
import { useState } from 'react';
import { changeOrderQuantity } from '../../app/actions';
import { Field, Primary, money } from '../ui/UI';
export function QuantityForm({ order, item, onDone }) {
  const [qty, setQty] = useState(item.quantity),
    [error, setError] = useState(''),
    [busy, setBusy] = useState(false);
  async function submit(e) {
    e.preventDefault();
    if(busy)return;
    setBusy(true);
    const r = await actionFeedback(()=>changeOrderQuantity(order.id, item.product_id, Number(qty)),{success:'Quantity updated'});
    setBusy(false);
    if (r.error) setError(r.error);
    else onDone();
  }
  const formId = useModalFormId();
  return (
    <form id={formId} onSubmit={submit} className="space-y-5">
      <p className="text-sm">
        {item.product_name} ·{money(item.unit_price_cents)} per unit
      </p>
      <Field
        label="New quantity"
        required
        type="number"
        min="1"
        value={qty}
        onChange={(e) => setQty(e.target.value)}
      />
      {error && <p className="text-xs text-danger">{error}</p>}
      <FormActions formId={formId}><button className={modalPrimary} disabled={busy}><ActionSave size={16}/>
        {busy ? 'Saving...' : 'Update quantity'}
      </button></FormActions>
    </form>
  );
}
