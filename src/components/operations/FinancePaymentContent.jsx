'use client';
import { Wallet as ActionWallet } from 'lucide-react';
import { modalInput as inputStyle, modalPrimary as buttonStyle, FormSection, FormActions, useModalFormId } from '../ui/ModalForm';

import { useState, useEffect } from 'react';
import { payOrderFromUnadjusted, recordPartyPayment, recordOrderPayment, refundUnadjustedPayment, submitCustomerPayment } from '../../app/erp/operations';

import { money } from '../ui/UI';
export default function FinancePaymentContent({ customer=false, amount, balances, busy, method, modal, partyName, reason, reference, refundMode, run, setAmount, setMethod, setReason, setReference, setRefundMode }) {
  const formId = useModalFormId();
  const [internal,setInternal]=useState(false);
  const methods=customer?['Bank transfer','bKash','Nagad','Rocket','Card Payment']:['Cash','Bank transfer','bKash','Nagad','Cheque','Other'];
  useEffect(()=>{if(customer&&!methods.includes(method))setMethod(methods[0]);},[customer,method,setMethod]);
  const order=Boolean(modal.party.order_id);
  const max=order?Math.min(modal.party.order_remaining,internal?modal.party.unadjusted:Infinity)/100:undefined;
  return (<form id={formId} className="space-y-6" onSubmit={e=>{e.preventDefault();run(()=>customer&&!internal?submitCustomerPayment({order_id:modal.party.order_id??null,amount,method,reference}):refundMode?refundUnadjustedPayment({party_id:modal.party.id,amount,method,reference,reason}):modal.party.order_id?(internal?payOrderFromUnadjusted:recordOrderPayment)({order_id:modal.party.order_id,amount,method,reference}):recordPartyPayment({party_id:modal.party.id,amount,method,reference}));}}>
        <div className="flex items-center justify-between gap-3 flex-wrap"><p className="font-semibold">{partyName(modal.party.id)}</p>{modal.party.order_code&&<p className="text-xs text-secondary">From {modal.party.order_code}</p>}</div>
        <p className="text-sm text-secondary">{modal.party.order_id?'Payment settles this order’s invoices first. Remaining funds are reserved for this order.':'This payment adds global credit. Existing invoice dues will not be automatically adjusted.'}</p>
        <div className="flex flex-nowrap overflow-x-auto gap-2 border-b pb-3 dark:border-white/10"><button type="button" onClick={()=>{setInternal(false);setRefundMode(false);setAmount('');setReason('');}} className={!refundMode&&!internal?buttonStyle:'btn-secondary'}><ActionWallet size={16}/>Record new payment</button>{order&&<button type="button" className={internal?buttonStyle:"btn-secondary"} onClick={()=>{setInternal(true);setAmount('');}}><ActionWallet size={16}/>Pay from Credit</button>}{!customer&&!modal.party.order_id&&<button type="button" onClick={()=>{setRefundMode(true);setAmount('');setReason('');}} className={refundMode?buttonStyle:'btn-secondary'}><ActionWallet size={16}/>Refund credit</button>}</div>
        <div className="grid grid-cols-2 gap-3 sm:gap-4">
          {(order ? [
            ['Global credit', modal.party.unadjusted, 'text-emerald-600 dark:text-emerald-400'],
            ['Order due', modal.party.order_due, 'text-red-600 dark:text-red-400'],
            ['Order reserved', modal.party.order_reserved, 'text-amber-600 dark:text-amber-400'],
            ['Remaining payable', modal.party.order_remaining, ''],
          ] : [
            ['Global credit', modal.party.unadjusted, 'text-emerald-600 dark:text-emerald-400'],
            ['Outstanding due', modal.party.due, 'text-red-600 dark:text-red-400'],
          ]).map(([label, value, color]) => <div key={label} className="min-w-0 rounded-xl border border-gray-200 bg-gray-50 p-3 sm:p-4 dark:border-white/10 dark:bg-white/5">
            <p className="text-xs sm:text-sm text-secondary">{label}</p>
            <p className={`mt-2 break-words text-lg sm:text-xl font-semibold tabular-nums ${color}`}>{value == null ? '—' : money(value)}</p>
          </div>)}
        </div>
        {order&&<p className="text-xs text-secondary">Maximum payment: {money(Math.round(max*100))}</p>}
        {customer&&!internal&&<p className="text-sm text-secondary">Development test payment only. No real money is collected. Successful simulations are recorded immediately.</p>}<FormSection title={refundMode?"Refund details":"Payment details"}><div className="grid grid-cols-1 sm:grid-cols-2 gap-4"><label className="block text-sm font-medium">{refundMode?'Amount already returned (৳)':'Payment amount (৳)'}<input required className={`${inputStyle} mt-1`} type="number" min="0.01" max={max} step="0.01" value={amount} onChange={e=>setAmount(e.target.value)}/></label>
        {!internal&&<><label className="block text-sm">Method<select className={`${inputStyle} mt-1`} value={method} onChange={e=>setMethod(e.target.value)}>{methods.map(m=><option key={m}>{m}</option>)}</select></label>
        <label className="block text-sm">Reference<input required={customer} maxLength={150} className={`${inputStyle} mt-1`} value={reference} onChange={e=>setReference(e.target.value)}/></label></>}
        {refundMode&&<label className="block text-sm">Reason<textarea required minLength={8} className={`${inputStyle} mt-1`} value={reason} onChange={e=>setReason(e.target.value)}/></label>}
        </div>{refundMode&&<p className="text-xs text-secondary">Confirm only after the money has actually been returned to the customer.</p>}
        </FormSection><FormActions formId={formId}><button disabled={busy||!Number(amount)||(order&&Number(amount)>max)} className={buttonStyle}><ActionWallet size={16}/>{refundMode?'Confirm refund returned':internal?'Apply credit':customer?'Record test payment':'Record payment'}</button></FormActions>
      </form>);
}
