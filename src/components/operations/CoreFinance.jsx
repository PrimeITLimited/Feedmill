'use client';
import { actionFeedback } from '../ui/action-feedback';
import { Undo2 as ActionUndo2, Check as ActionCheck } from 'lucide-react';
import { Panel, List, buttonStyle, cell } from './FinancePrimitives';

import { useEffect, useState, useTransition } from 'react';

import { getOperationalOrder, getPaymentContextForOrder } from '../../app/erp/search';
import RecordsTable from './RecordsTable';
import CustomerPaymentTable from './CustomerPaymentTable';
import { money } from '../ui/UI';
import FinanceModal from './FinanceModal';

export default function CoreFinance({ data, section, search, filter = 'all' }) {
  const staff=['admin','moderator'].includes(data.actor.role);
  const parties=data.parties||[], invoices=data.invoices||[], payments=(data.payments||[]).filter(x=>x.erp&&x.status==='processed');
  const refunds=data.refunds||[];
  const [modal,setModal]=useState(null),[refundMode,setRefundMode]=useState(false),[localQuery,setQuery]=useState(''),[page,setPage]=useState(1),[amount,setAmount]=useState(''),[method,setMethod]=useState('Cash'),[reference,setReference]=useState(''),[reason,setReason]=useState(''),[busy,start]=useTransition(),[error,setError]=useState(''),[detail,setDetail]=useState(null),[quantities,setQuantities]=useState({});
  const query = search ?? localQuery;
  useEffect(()=>{setPage(1);},[query]);
  useEffect(()=>{setPage(1);setQuery(new URLSearchParams(window.location.search).get('search')||'');},[section]);
  useEffect(()=>{
    if(section!=='payments'||!staff)return;
    const id=Number(new URLSearchParams(window.location.search).get('order'));
    if(!Number.isSafeInteger(id)||id<1)return;
    let active=true;
    getPaymentContextForOrder(id).then(p=>{if(active)open({type:'payment',party:p});}).catch(e=>{if(active)setError(e.message);});
    return()=>{active=false;};
  },[section]);
  useEffect(()=>{if(section!=='deliveries')return;const id=Number(new URLSearchParams(window.location.search).get('order'));if(Number.isSafeInteger(id)&&id>0)getOrder(id);},[section]);
  const balances=Object.fromEntries(parties.map(p=>[p.id,-payments.filter(r=>r.party_id===p.id&&r.order_id==null).reduce((n,r)=>n+(r.unallocated_minor||0),0)]));
  const partyName=id=>{const p=parties.find(x=>x.id===id);return p?`${p.code} · ${p.business_name||p.name||'Customer'}`:'Customer reference unavailable';};
  const open = m => {setRefundMode(false);setModal(m);setError('');setAmount('');setReference('');setReason('');setDetail(null);setQuantities({});};
  const run = fn => start(async()=>{try {const result=await actionFeedback(fn,{loading:'Processing transaction…',success:'Transaction completed',reload:true});if(result?.error)throw Error(result.error);window.location.reload();}catch(e){setError(e.message||'Could not save');}});
  const getOrder = async (id) => {open({type:'dispatch',id});try{setDetail(await getOperationalOrder(id));}catch(e){setError(e.message);}};
  const ownRefunds = refunds;
  const totalPaid=payments.reduce((s,p)=>s+(p.amount_minor||p.amount_cents||0),0);
  const totalInvoice=invoices.reduce((s,i)=>s+i.total_minor,0);
  const due=invoices.filter(i=>i.status==='posted'&&i.type==='sale').reduce((s,i)=>s+Math.max(0,i.total_minor-(i.allocated_minor||0)),0);
  const advance=payments.filter(p=>p.order_id==null).reduce((s,p)=>s+(p.unallocated_minor||0),0);
  return <div className="space-y-5">
    {section==='payments'&&<>
      {error&&!modal&&<p role="alert" className="text-danger text-sm">{error}</p>}
      <RecordsTable showSearch={staff} actorRole={data.actor.role} section="payments" initialStatus={filter} title={staff?'Payment receipts':'My payment history'} description="Recorded payment receipts." />
      {staff&&<CustomerPaymentTable title="Record customer payment" description="Select a customer to record a receipt or advance payment." onSelect={p=>open({type:'payment',party:p})}/>}
    </>}
    {section==='invoices'&&<RecordsTable showSearch={false} actorRole={data.actor.role} section="invoices" initialStatus={filter} title="Invoice register" description="Sales documents for dispatched goods. To generate an invoice, open Deliveries; to record money, open Payments (staff) or My balance (customers)."/>}
    {section==='ledger'&&<><div className="grid grid-cols-2 lg:grid-cols-4 gap-3">{[[staff?'Received':'Total paid',totalPaid],['Invoiced',totalInvoice],['Total due',due],['Credit',advance]].map(([label,value])=><div key={label} className="bg-surface rounded-2xl p-4"><p className="text-xs text-secondary">{label}</p><p className="text-xl font-bold mt-2">{money(value)}</p></div>)}</div><RecordsTable showSearch={staff} section="ledger" title={staff?'Customer ledgers':'My account ledger'} description="Positive ledger amounts are invoices; negative amounts are receipts. Your credit balance carries forward."/>{staff&&<CustomerPaymentTable title="Customer balances" balanceOnly/>}</>}
    {section==='deliveries'&&staff&&<RecordsTable showSearch={false} section="deliveries" title="Approved orders awaiting dispatch" description="Select Dispatch from a row. Each partial dispatch creates an invoice." onSelect={getOrder} onRefund={id=>open({type:'cancel',id})}/>}
    {modal&&<FinanceModal amount={amount} balances={balances} busy={busy} detail={detail} error={error} method={method} modal={modal} parties={parties} partyName={partyName} quantities={quantities} reason={reason} reference={reference} refundMode={refundMode} run={run} setAmount={setAmount} setMethod={setMethod} setModal={setModal} setQuantities={setQuantities} setReason={setReason} setReference={setReference} setRefundMode={setRefundMode} />}
  </div>;
}
