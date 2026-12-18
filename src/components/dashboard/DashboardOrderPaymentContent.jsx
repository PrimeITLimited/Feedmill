'use client';
import { ListSkeleton } from '../ui/Loading';
import { actionFeedback } from '../ui/action-feedback';
import { useEffect, useState, useTransition } from 'react';
import { getPaymentContextForOrder, getOwnPaymentContext } from '../../app/erp/search';
import FinancePaymentContent from '../operations/FinancePaymentContent';

export default function DashboardOrderPaymentContent({ orderId, onDone, customer=false }) {
  const [party,setParty]=useState(null);
  const [error,setError]=useState('');
  const [amount,setAmount]=useState('');
  const [method,setMethod]=useState(customer?'Bank transfer':'Cash');
  const [reference,setReference]=useState('');
  const [reason,setReason]=useState('');
  const [refundMode,setRefundMode]=useState(false);
  const [busy,start]=useTransition();
  const [attempt,setAttempt]=useState(0);
  useEffect(()=>{
    let active=true;
    setParty(null);setError('');
    (orderId?getPaymentContextForOrder(orderId):getOwnPaymentContext()).then(result=>{if(active)setParty(result);}).catch(e=>{if(active)setError(e.message||'Unable to load payment details');});
    return()=>{active=false;};
  },[orderId,attempt]);
  const run=fn=>start(async()=>{
    setError('');
    try {
      const result=await actionFeedback(fn,{loading:'Processing payment…',success:'Payment action completed'});
      if(result?.error)throw Error(result.error);
    } catch(e){setError(e.message||'Could not record payment');return;}
    await onDone();
  });
  return <>
    {error&&<p role="alert" className="text-sm text-danger mb-3">{error}</p>}
    {!party?(error?<button type="button" className="text-primary-text font-semibold" onClick={()=>setAttempt(n=>n+1)}>Retry</button>:<ListSkeleton rows={3} label="Loading payment details…"/>):
      <FinancePaymentContent customer={customer} amount={amount} balances={{}} busy={busy} method={method} modal={{type:'payment',party}} partyName={()=>`${party.code} · ${party.business_name||party.name||'Customer'}`} reason={reason} reference={reference} refundMode={refundMode} run={run} setAmount={setAmount} setMethod={setMethod} setReason={setReason} setReference={setReference} setRefundMode={setRefundMode}/>}
  </>;
}
