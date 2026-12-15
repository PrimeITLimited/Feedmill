'use client';
import { ArrowLeft as ActionArrowLeft } from 'lucide-react';
import { modalInput as inputStyle, modalPrimary as buttonStyle, FormSection, FormActions, useModalFormId } from '../ui/ModalForm';

export default function FinanceCancelContent({ busy, modal, reason, run, setReason }) {
  const formId = useModalFormId();
  return (<form id={formId} className="space-y-6" onSubmit={e=>{e.preventDefault();import('../../app/erp/operations').then(m=>run(()=>m.cancelRemainingOrder({order_id:modal.id,reason})));}}><FormSection title="Cancellation details"><p className="text-sm text-secondary">Unused Order Credit automatically transfers to the customer Credit Balance.</p><textarea className={`${inputStyle} mt-1`} required minLength={8} placeholder="Reason for undelivered goods" value={reason} onChange={e=>setReason(e.target.value)}/></FormSection><FormActions formId={formId}><button disabled={busy} className={buttonStyle}><ActionArrowLeft size={16}/>Cancel remaining goods</button></FormActions></form>);
}
