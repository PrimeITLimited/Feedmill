'use client';
import { Wallet as ActionWallet, Truck as ActionTruck, Check as ActionCheck } from 'lucide-react';
import { useState, useTransition } from 'react';
import { recordOrderPayment, cancelRemainingOrder } from '../../app/erp/operations';
import { getOperationalOrder } from '../../app/erp/search';
import { field, primary, Amount } from './OperationUI';
import RecordsTable from './RecordsTable';

import { FormActions, modalPrimary, useModalFormId } from '../ui/ModalForm';
import { Modal } from '../ui/Modal';
import FinanceDispatchContent from './FinanceDispatchContent';

export default function Operations({ initial, section }) {
  const formId = useModalFormId();
  const data = initial;
  const staff = ['admin','moderator'].includes(data.actor.role);
  const [modal,setModal] = useState(null);
  const [details,setDetails] = useState(null);
  const [loading,setLoading] = useState(false);
  const [paymentAmount,setPaymentAmount] = useState('');
  const [method,setMethod] = useState('Cash');
  const [reference,setReference] = useState('');
  const [dispatch,setDispatch] = useState({});
  const [reason,setReason] = useState('');
  const [refundMethod,setRefundMethod] = useState('Cash');
  const [refundReference,setRefundReference] = useState('');
  const [reportA,setReportA] = useState('invoices');
  const [reportB,setReportB] = useState('payments');
  const [message,setMessage] = useState('');
  const [error,setError] = useState(false);
  const [busy,start] = useTransition();
  const orders = data.orders || [];
  const invoices = data.invoices || [];
  const payments = data.payments || [];
  const refunds = data.refunds || [];
  const invoiceTotal = invoices.reduce((s,i)=>s+(i.total_minor||0),0);
  const paidTotal = payments.filter(p=>p.status==='processed').reduce((s,p)=>s+(p.amount_minor??p.amount_cents??0),0);
  const outstanding = invoices.reduce((s,i)=>s+Math.max(0,i.total_minor-(i.allocated_minor||0)),0);
  const refundPending = refunds.filter(r=>r.status==='pending').reduce((s,r)=>s+r.amount_minor,0);
  const close = () => {setModal(null);setDetails(null);setDispatch({});setReason('');setPaymentAmount('');setReference('');};
  const openOrder = async (type,id) => {
    setLoading(true);setMessage('');setError(false);
    try {const result=await getOperationalOrder(id);setDetails(result);setDispatch({});setPaymentAmount('');setModal({type,id});}
    catch(e){setError(true);setMessage(e.message||'Could not load order');}
    finally {setLoading(false);}
  };
  const run = fn => start(async () => { setMessage(''); const result=await fn(); if(result.error){setError(true);setMessage(result.error);}else{setError(false);setMessage('Saved successfully. Updating records…');close();window.location.reload();} });
  const order = details?.order;
  const remainingPayment = Math.max(0,(order?.total_cents||0)-(order?.paid_cents||0));
  const reports = [{id:'invoices',name:'Sales and invoice register',desc:'Invoices, received amounts and outstanding dues'},{id:'payments',name:'Payment collection register',desc:'Verified receipts and transaction references'},{id:'refunds',name:'Refund register',desc:'Refund amounts, reasons and status'},{id:'inventory',name:'Inventory balance report',desc:'Stock on hand, reserved and available'},{id:'ledger',name:'Transaction ledger',desc:'All customer ledger movements'}];
  const report = (value, other, setter, label) => <div className="space-y-3"><label className="block text-sm font-semibold">{label}<select aria-label={label} className={`${field} mt-2`} value={value} onChange={e=>setter(e.target.value)}>{reports.map(r=><option key={r.id} value={r.id} disabled={r.id===other}>{r.name}</option>)}</select></label><RecordsTable key={value} routePrefix={label==='Report section one'?`report_a_${value}`:`report_b_${value}`} section={value} title={reports.find(r=>r.id===value)?.name} description={reports.find(r=>r.id===value)?.desc}/></div>;
  return <div className="space-y-5">
    {message&&<div role="status" className={`rounded-xl p-3 text-sm ${error?'bg-danger/5 text-danger dark:bg-danger/15':'bg-success/5 text-success dark:bg-success/15'}`}>{message}</div>}
    {section==='ledger'&&<><div className="grid grid-cols-2 xl:grid-cols-4 gap-3"><Amount label="Goods invoiced" value={invoiceTotal}/><Amount label="Money received" value={paidTotal}/><Amount label="Invoice due" value={outstanding} accent/><Amount label="Refund processing" value={refundPending}/></div><RecordsTable section="ledger" title={staff?'Customer transaction ledger':'My transaction ledger'} description="Verified receipts, invoices and refunds. Search all ledger entries directly in the database."/></>}
    {section==='deliveries'&&staff&&<RecordsTable section="deliveries" title="Orders ready for dispatch" description="Approved orders with remaining goods. Dispatch or cancel remaining goods from the action column." onSelect={id=>openOrder('dispatch',id)} onRefund={id=>openOrder('cancel',id)}/>}
    {section==='invoices'&&<RecordsTable section="invoices" title="Dispatch invoices" description="Automatically created from actual dispatched goods. Due = invoice amount minus allocated verified payments."/>}
    {section==='payments'&&staff&&<><RecordsTable section="pending-payments" title="Pending payments" description="Orders with money remaining to collect. Fully paid orders disappear from this table automatically." onPayment={id=>openOrder('payment',id)}/><RecordsTable section="payments" title="Payment records" description="Verified receipts. Search and filter all payment records in the database."/></>}
    {section==='inventory'&&staff&&<RecordsTable section="inventory" title="Factory inventory" description="Structured stock balances with direct database search and 10 rows per page."/>}
    {section==='reports'&&staff&&<><div className="grid grid-cols-2 lg:grid-cols-4 gap-3"><Amount label="Invoiced sales" value={invoiceTotal}/><Amount label="Money collected" value={paidTotal}/><Amount label="Unpaid invoices" value={outstanding}/><Amount label="Refund processing" value={refundPending}/></div><div className="grid grid-cols-1 2xl:grid-cols-2 gap-5 items-start">{report(reportA,reportB,setReportA,'Report section one')}{report(reportB,reportA,setReportB,'Report section two')}</div></>}
    {loading&&<div role="status" className="text-sm text-secondary">Loading complete order details…</div>}
    {modal?.type==='payment'&&order&&<Modal title={`Record payment · ${order.order_code}`} onClose={close}><form id={formId} className="space-y-6" onSubmit={e=>{e.preventDefault();run(()=>recordOrderPayment({order_id:order.id,amount:paymentAmount,method,reference}));}}><div className="grid grid-cols-2 gap-3"><Amount label="Order amount" value={order.total_cents}/><Amount label="Already received" value={order.paid_cents||0}/><Amount label="Remaining to collect" value={remainingPayment}/><Amount label="Goods invoiced" value={details.invoiced}/></div><label className="block text-sm font-semibold">Amount received (BDT)<input required className={`${field} mt-1`} type="number" min="0.01" step="0.01" max={remainingPayment/100} value={paymentAmount} onChange={e=>setPaymentAmount(e.target.value)}/></label><label className="block text-sm font-semibold">Payment method<select className={`${field} mt-1`} value={method} onChange={e=>setMethod(e.target.value)}>{['Cash','Bank transfer','bKash','Nagad','Cheque','Other'].map(x=><option key={x}>{x}</option>)}</select></label><label className="block text-sm font-semibold">Reference (optional)<input className={`${field} mt-1`} value={reference} onChange={e=>setReference(e.target.value)}/></label><Amount label="Remaining after payment" value={Math.max(0,remainingPayment-Math.round(Number(paymentAmount||0)*100))}/><FormActions formId={formId}><button className={modalPrimary} disabled={busy||!paymentAmount}><ActionWallet size={16}/>Verify and record payment</button></FormActions></form></Modal>}
    {modal?.type==='dispatch'&&order&&<Modal title={`Create dispatch invoice · ${order.order_code}`} onClose={close} wide><FinanceDispatchContent busy={busy} detail={details} modal={modal} quantities={dispatch} run={run} setQuantities={setDispatch}/>{error&&message&&<p role="alert" className="mt-3 text-sm text-danger">{message}</p>}</Modal>}
    {modal?.type==='cancel'&&order&&<Modal title={`Cancel remaining goods · ${order.order_code}`} onClose={close}><form id={formId} className="space-y-6" onSubmit={e=>{e.preventDefault();run(()=>cancelRemainingOrder({order_id:order.id,reason}));}}><p className="text-sm text-secondary">This cancels only undelivered goods. Unused Order Credit automatically transfers to the customer Credit Balance.</p><div className="grid grid-cols-2 gap-3"><Amount label="Money received" value={order.paid_cents||0}/><Amount label="Goods already invoiced" value={details.invoiced}/></div><label className="block text-sm font-semibold">Reason for cancellation<textarea className={`${field} mt-1`} required minLength={8} maxLength={500} rows={3} value={reason} onChange={e=>setReason(e.target.value)} placeholder="Why can the remaining goods not be dispatched?"/></label><FormActions formId={formId}><button disabled={busy} className={modalPrimary}><ActionTruck size={16}/>Cancel undelivered goods</button></FormActions></form></Modal>}
  </div>;
}
