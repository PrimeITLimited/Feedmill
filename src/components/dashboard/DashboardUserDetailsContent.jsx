'use client';
import { Check as ActionCheck } from 'lucide-react';
import DealerProfileView from '../forms/DealerProfileView';
import Link from 'next/link';
import { ArrowUpRight, ContactRound, Clock3 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { getCustomerOverview } from '../../app/erp/customer-overview';
import { date, money, Status } from '../ui/UI';
import { DataTable, td } from './DashboardPrimitives';

const number = v => Number(v||0).toLocaleString('en-BD');
export function Metrics({items,href=()=>null,onNavigate,actions={}}) {
  return <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 lg:gap-5">{items.map(([label,value])=>{
    const destination=href(label), action=actions[label];
    const content=<><p className="flex items-start justify-between gap-2 text-xs text-secondary">{label}{(destination||action)&&<ArrowUpRight size={16} className="shrink-0 text-secondary"/>}</p><p className="mt-2 text-xl sm:text-[28px] font-semibold tracking-tight break-words tabular-nums">{value}</p></>;
    const classes='block min-w-0 bg-canvas rounded-2xl p-4 sm:p-5';
    if(action)return <button key={label} type="button" onClick={action} className={`${classes} text-left w-full transition-colors hover:bg-primary/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary`}><ActionCheck size={16}/>{content}</button>;
    return destination?<Link key={label} href={destination} onClick={onNavigate} className={`${classes} transition-colors hover:bg-primary/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary`}><ActionCheck size={16}/>{content}</Link>:<div key={label} className={classes}>{content}</div>;
  })}</div>;
}
export function Section({title,children,viewAll,onNavigate}) {
  return <section className="min-w-0 space-y-4"><div className="flex items-center justify-between gap-3"><h4 className="font-display font-medium text-base sm:text-lg">{title}</h4>{viewAll&&<Link href={viewAll} onClick={onNavigate} className="btn-primary shrink-0 btn-compact">View all <ArrowUpRight size={14}/></Link>}</div>{children}</section>;
}
export default function DashboardUserDetailsContent({modal,onNavigate}) {
  const id=modal.item.id;
  const [detail,setDetail]=useState(null),[error,setError]=useState('');
  useEffect(()=>{let active=true;setDetail(null);setError('');getCustomerOverview(id).then(d=>{if(active)setDetail(d);}).catch(e=>{if(active)setError(e.message||'Could not load customer');});return()=>{active=false;};},[id]);
  if(error)return <p role="alert" className="text-danger py-8">{error}</p>;
  if(!detail||detail.customer.id!==id)return <p role="status" className="text-secondary text-center py-12">Loading customer overview…</p>;
  const {customer:u,financial:f,counts:c,totals:t,products,recentOrders,recentTransactions,activity,hasParty}=detail;
  const route=(section,filter='all')=>`/${section}?${new URLSearchParams({customer:String(id),page:'1',filter,sort:'newest'})}`;
  const targets={'Total paid':['payments','processed'],'Total invoiced':['invoices','sale'],'Credit balance':hasParty?['ledger','unadjusted']:null,'Total outstanding due':hasParty?['ledger','due']:null,'Pending orders':['orders','overview_open']};
  const href=label=>targets[label]?route(...targets[label]):null;
  const percent=t.ordered?Math.round(t.dispatched/t.ordered*100):0;
  return <div className="space-y-5 lg:space-y-6 min-w-0">
    <section className="rounded-card border border-border bg-surface p-5 sm:p-7 space-y-7">
      <div className="flex items-center gap-4 flex-wrap"><div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-primary text-on-primary flex items-center justify-center font-semibold text-xl shrink-0">{(u.name||'?').split(/\s+/).slice(0,2).map(s=>s[0]).join('').toUpperCase()}</div><div className="min-w-0 flex-1"><h4 className="text-2xl sm:text-3xl font-semibold tracking-tight break-words">{u.name}</h4><p className="text-sm text-secondary">{u.dealer_code||u.mill_code} · {u.role}</p></div><Status value={u.status}/></div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 border-t border-border pt-6">{[[ContactRound,'Contact information',[['Email',u.email],['Phone',u.phone],['Address',u.address]]],[Clock3,'Account activity',[['Joined',date(u.created_at)],['Last order',date(activity.order)],['Last payment',date(activity.payment)],['Last posted invoice',date(activity.dispatch)]]]].map(([Icon,title,fields])=><div key={title} className="min-w-0 rounded-2xl bg-canvas p-5 space-y-5"><h5 className="flex items-center gap-2 font-semibold"><Icon size={18}/>{title}</h5><dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-5">{fields.map(([k,v])=><div key={k} className="min-w-0"><dt className="text-xs text-secondary">{k}</dt><dd className="text-sm font-medium break-words mt-1">{v||'—'}</dd></div>)}</dl></div>)}</div>
    </section>
    {u.marketer_reference&&<Section title="Marketer reference"><div className="rounded-xl border border-border p-4 space-y-2"><p>Original introducer: {u.marketer_reference.marketers.find(m=>m.id===u.marketer_reference.original?.introduced_by)?.name||'Direct / unassigned'}</p>{u.marketer_reference.assignment.map(a=><p key={a.id} className="text-sm">{u.marketer_reference.marketers.find(m=>m.id===a.marketer_id)?.name||'Marketer'} · {date(a.assigned_at)} — {a.ended_at?date(a.ended_at):'Current'} · {a.reason}</p>)}</div></Section>}
    {u.dealer_profile&&<DealerProfileView profile={u.dealer_profile}/>}
    {!hasParty&&<p className="text-sm text-secondary">No linked ledger account found. Account balance is unavailable.</p>}
    <Section title="Financial overview"><Metrics onNavigate={onNavigate} href={href} items={[[ 'Total paid',money(f.paid)],['Total invoiced',money(f.invoiced)],['Credit balance',hasParty?money(f.unadjusted):'—'],['Total outstanding due',hasParty?money(f.due):'—'],['Allocated payments',money(f.allocated)],['Outstanding invoice balance',money(f.invoiceDue)],['Total order value',money(f.orderValue)],['Remaining goods value',money(t.remainingValue)]]}/><p className="text-xs text-secondary">Paid is gross recorded receipts. Account due and global credit are calculated independently; remaining goods value is not a payment obligation.</p></Section>
    <Section title="Orders and fulfillment"><Metrics onNavigate={onNavigate} href={href} items={[[ 'Total orders',number(c.total)],['Pending orders',number(c.pending)],['Completed orders',number(c.completed)],['Closed / cancelled orders',number(c.cancelled)]]}/><div className="rounded-card bg-canvas p-5 sm:p-6 space-y-4"><div className="flex justify-between items-center"><h5 className="font-medium">Dispatch progress</h5><span className="text-2xl font-semibold">{percent}%</span></div><div className="h-3 rounded-full bg-border flex overflow-hidden" role="progressbar" aria-label="Dispatch progress" aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100}><div className="stripe-lime" style={{width:`${t.ordered?t.dispatched/t.ordered*100:0}%`}}/><div className="stripe-orange" style={{width:`${t.ordered?t.remaining/t.ordered*100:0}%`}}/><div className="bg-muted" style={{width:`${t.ordered?t.cancelled/t.ordered*100:0}%`}}/></div><div className="grid grid-cols-2 sm:grid-cols-4 gap-4">{[['Ordered',t.ordered],['Dispatched',t.dispatched],['Remaining',t.remaining],['Cancelled',t.cancelled]].map(([k,v])=><div key={k} className="min-w-0"><p className="text-xs text-secondary">{k}</p><p className="font-semibold text-lg tracking-tight tabular-nums break-words">{number(v)} bags</p></div>)}</div><p className="text-xs text-secondary">Dispatches are recorded fulfillment, not confirmed physical receipt.</p></div></Section>
    <Section title="Payments, invoices and refunds"><Metrics onNavigate={onNavigate} href={href} items={[[ 'Recorded receipts',number(f.verifiedCount)],['Posted invoices',number(f.invoiceCount)],['Settled invoices',number(f.settledCount)],['Outstanding invoices',number(f.invoiceCount-f.settledCount)],['Refunded amount',money(f.refunded)],['Completed refunds',number(f.refundCount)]]}/></Section>
    <Section title="Product breakdown">{products.length?<DataTable headers={['Product','Ordered (bags)','Dispatched','Remaining','Cancelled','Remaining value','Cancelled value']}>{products.map((p,i)=><tr key={i}>{[p.name,number(p.ordered),number(p.dispatched),number(p.remaining),number(p.cancelled),money(p.remainingValue),money(p.cancelledValue)].map((v,j)=><td key={j} className={td}>{v}</td>)}</tr>)}</DataTable>:<p className="text-sm text-secondary">No products ordered.</p>}</Section>
    <Section title="Recent orders (latest 10)" onNavigate={onNavigate} viewAll={route('orders')}>{recentOrders.length?<DataTable headers={['Order ID','Date','Status','Order value','Invoiced','Allocated','Invoice due','Remaining bags']}>{recentOrders.map(o=><tr key={o.id}><td className={td}>{o.code||o.id}</td><td className={td}>{date(o.date)}</td><td className={td}><Status value={o.status}/></td>{[o.total,o.invoiced,o.paid,o.due].map((v,i)=><td key={i} className={td}>{money(v)}</td>)}<td className={td}>{number(o.remaining)}</td></tr>)}</DataTable>:<p className="text-sm text-secondary">No orders yet.</p>}</Section>
    <Section title="Recent ledger activity (latest 10)" onNavigate={onNavigate} viewAll={route('ledger')}>{recentTransactions.length?<DataTable headers={['Type','Reference ID','Date','Ledger amount']}>{recentTransactions.map((r,i)=><tr key={i}><td className={td}>{r.kind}</td><td className={td}>{r.source||'—'}</td><td className={td}>{date(r.date)}</td><td className={td}>{money(r.amount)}</td></tr>)}</DataTable>:<p className="text-sm text-secondary">No ledger activity yet.</p>}</Section>
  </div>;
}
