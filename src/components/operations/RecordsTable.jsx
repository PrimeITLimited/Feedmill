'use client';
import { Wallet as ActionWallet, Truck as ActionTruck, Undo2 as ActionUndo2, Check as ActionCheck } from 'lucide-react';
import { formatKg } from '../../lib/quantity';
import { useEffect, useState, useTransition } from 'react';
import SectionSearch from './SectionSearch';
import InvoiceOverview from './InvoiceOverview';
import useTableRoute from './useTableRoute';
import { CustomerPagination } from '../dashboard/UsersSection';
import { Card, DataTable, TableControls, td } from '../dashboard/DashboardPrimitives';
import { reviewCustomerPayment } from '../../app/erp/operations';
import { searchErpRecords } from '../../app/erp/search';
import { money, date, Badge } from './OperationUI';

const cell = td;

export function RecordLink({ section, id, children }) {
  if (!id && id !== 0) return <span>—</span>;
  return <a className="font-semibold text-primary-text hover:underline underline-offset-2" href={`/${section}?search=${encodeURIComponent(String(id))}`}>{children || id}</a>;
}

/** All searches are executed in MongoDB, including later pages. */
export default function RecordsTable({ section, title, description, onSelect, selectedId, actionLabel = 'Prepare invoice', onRefund, onPayment, search, initialStatus = 'all', customRender, actorRole, routePrefix, showSearch = true }) {
  const {page,limit,status,sortBy,change,rawPage,rawLimit,customer,query: urlQuery,search: setQuery}=useTableRoute(routePrefix ?? (section==='pending-payments'?'pending':''));
  const query=search ?? urlQuery;
  const staff=['admin','moderator'].includes(actorRole);
  const [revision,setRevision]=useState(0);
  const [invoiceId,setInvoiceId]=useState(null);
  const [result, setResult] = useState({ rows: [], total: 0, page: 1, pages: 1, partyMap: {}, partyBalanceMap: {}, userPartyMap: {}, productMap: {} });
  const [busy, start] = useTransition();
  const [error, setError] = useState('');
  useEffect(() => {
    let active = true;
    const timer = setTimeout(() => {
      start(async () => {
        try {
          const next = await searchErpRecords({ section, query, page, status, limit, sortBy, customer });
          if (active) { setResult(next); setError(''); if(next.page!==page || (rawPage!==null&&rawPage!==String(page)) || (rawLimit!==null&&rawLimit!==String(limit))) change(next.page,true); }
        } catch(e) { if (active) setError(e.message || 'Could not load records'); }
      });
    }, query ? 350 : 0);
    return () => { active = false; clearTimeout(timer); };
  }, [section, query, page, status, limit, sortBy, rawPage, rawLimit, customer, revision]);
  const party = row => result.partyMap[row.party_id];
  const partyCell = row => party(row) ? <RecordLink section="users" id={party(row).code}>{party(row).code} — {party(row).business_name}</RecordLink> : '—';
  const amount = row => row.amount_minor ?? row.amount_cents ?? 0;
  const headings = {
    'pending-payments': ['Order','Customer','Total Weight (kg)','Order amount','Received','Remaining','Status','Action'],
    deliveries: ['Order','Customer','Total Weight (kg)','Ordered','Received','Credit','Due','Status','Action'],
    invoices: ['Invoice','Customer ID','Order','Total Weight (kg)','Invoiced','Paid',...(staff?['Credit']:[]),'Due','Status','Delivery status',...(staff?['TP Cost']:[]),'Date'],
    payments: ['Receipt','Customer','Order','Amount','Method','Date','Status',...(staff?['Action']:[])],
    refunds: ['Refund','Customer','Order','Amount','Reason','Status','Action'],
    inventory: ['Product','On hand','Reserved','Available'],
    ledger: ['Date','Customer','Transaction','Reference','Amount'],
    reports: ['Date','Customer','Transaction','Reference','Amount'],
    orders: ['Order','Total Weight (kg)','Ordered','Received','Status'],
    users: ['Customer','Name','Email','Status']
  };
  const th = headings[section] || [];
  const render = row => {
    switch(section) {
      case 'pending-payments': return <><td className={cell}><RecordLink section="orders" id={row.order_code}>{row.order_code}</RecordLink></td><td className={cell}>{result.userPartyMap[row.user_id] ? <RecordLink section="users" id={result.userPartyMap[row.user_id].code}>{result.userPartyMap[row.user_id].code} — {result.userPartyMap[row.user_id].business_name}</RecordLink> : 'Reference unavailable'}</td><td className={cell}>{formatKg(row.quantity_kg)}</td><td className={cell}>{money(row.total_cents)}</td><td className={cell}>{money(row.paid_cents||0)}</td><td className={`${cell} font-semibold`}>{money(Math.max(0,row.total_cents-(row.paid_cents||0)))}</td><td className={cell}><Badge>{row.status}</Badge></td><td className={cell}><button className="btn-primary btn-compact" onClick={()=>onPayment?.(row.id)}><ActionWallet size={16}/>Record payment</button></td></>;
      case 'deliveries': return <><td className={cell}><RecordLink section="orders" id={row.order_code}>{row.order_code}</RecordLink></td><td className={cell}>{result.userPartyMap[row.user_id] ? <RecordLink section="users" id={result.userPartyMap[row.user_id].code}>{result.userPartyMap[row.user_id].code} — {result.userPartyMap[row.user_id].business_name}</RecordLink> : 'Reference unavailable'}</td><td className={cell}>{formatKg(row.quantity_kg)}</td><td className={cell}>{money(row.total_cents)}</td><td className={cell}>{money(row.paid_cents)}</td><td className={cell}>{money((result.partyBalanceMap?.[result.userPartyMap?.[row.user_id]?.id]?.unadjusted||0))}</td><td className={cell}>{money((result.partyBalanceMap?.[result.userPartyMap?.[row.user_id]?.id]?.due||0))}</td><td className={cell}><Badge>{row.status}</Badge></td><td className={cell}><div className="flex flex-nowrap items-center gap-2"><button className="btn-primary btn-compact" onClick={()=>onSelect?.(row.id)}><ActionTruck size={16}/>Dispatch</button><button className="btn-secondary btn-compact" onClick={()=>onRefund?.(row.id)}><ActionUndo2 size={16}/>Refund / cancel</button></div></td></>;
      case 'invoices': return <><td className={cell}><button type="button" className="font-semibold text-primary-text hover:underline underline-offset-2" onClick={()=>setInvoiceId(row.id)}>{row.code}</button></td><td className={cell}>{party(row)?.code ? (actorRole === 'admin' ? <RecordLink section="users" id={party(row).code}/> : <span>{party(row).code}</span>) : '—'}</td><td className={cell}>{row.order_reference?<RecordLink section="orders" id={row.order_reference}/>:row.order_id==null?'—':'Reference unavailable'}</td><td className={cell}>{formatKg(row.quantity_kg)}</td><td className={cell}>{money(row.total_minor)}</td><td className={cell}>{money(row.allocated_minor)}</td>{staff&&<td className={cell}>{money((result.partyBalanceMap?.[row.party_id]?.unadjusted||0))}</td>}<td className={`${cell} font-semibold`}>{money(Math.max(0,row.total_minor-(row.allocated_minor||0)))}</td><td className={cell}>{row.total_minor <= (row.allocated_minor || 0) ? <Badge>paid</Badge> : <span className="inline-flex rounded-full bg-red-100 text-red-700 dark:bg-red-500/15 dark:text-red-400 px-2.5 py-1 text-xs font-semibold capitalize">due</span>}</td><td className={cell}><Badge>{(row.delivery_status||'delivered').replaceAll('_',' ')}</Badge></td>{staff&&<td className={cell}>{row.tp_cost_minor==null?'—':money(row.tp_cost_minor)}</td>}<td className={cell}>{date(row.posted_at)}</td></>;
      case 'payments': return <><td className={cell}><RecordLink section="payments" id={row.code}>{row.code}</RecordLink></td><td className={cell}>{partyCell(row)}</td><td className={cell}>{row.order_reference?<RecordLink section="orders" id={row.order_reference}/>:row.order_id==null?'—':'Reference unavailable'}</td><td className={cell}>{money(amount(row))}</td><td className={cell}>{row.method === 'Unadjusted credit' ? 'Credit' : row.method}<p className="text-xs text-secondary">{row.reference}</p></td><td className={cell}>{date(row.created_at)}</td><td className={cell}><Badge>{row.status==='pending_verification'?'Pending verification':row.status}</Badge></td>{staff&&<td className={cell}>{row.status==='pending_verification'&&<div className="flex gap-2">{[true,false].map(approve=><button key={String(approve)} disabled={busy} className="btn-secondary btn-compact" onClick={()=>{if(!window.confirm(approve?'Confirm money was actually received?':'Reject this payment request?'))return;start(async()=>{try{const r=await reviewCustomerPayment({payment_id:row.id,approve});if(r.error)throw Error(r.error);window.location.reload();}catch(e){setError(e.message);}});}}><ActionCheck size={16}/>{approve?'Verify':'Reject'}</button>)}</div>}</td>}</>;
      case 'refunds': return <><td className={cell}><RecordLink section="refunds" id={row.code}>{row.code}</RecordLink></td><td className={cell}>{partyCell(row)}</td><td className={cell}>{row.order_reference?<RecordLink section="orders" id={row.order_reference}/>:row.order_id==null?'—':'Reference unavailable'}</td><td className={cell}>{money(row.amount_minor)}</td><td className={`${cell} whitespace-nowrap`}>{row.reason}</td><td className={cell}><Badge>{row.status === 'pending'?'Processing refund':row.status}</Badge></td><td className={cell}>{row.status==='pending'&&onSelect?<button className="btn-primary btn-compact" onClick={()=>onSelect(row.id)}><ActionCheck size={16}/>Confirm returned</button>:date(row.refunded_at||row.created_at)}</td></>;
      case 'inventory': { const p = result.productMap[row.product_id]; return <><td className={`${cell} font-semibold`}>{p?.name||p?.product_name||'Product reference unavailable'}
      <span className="text-xs text-secondary">{p?.product_code||p?.code||''}</span></td><td className={cell}>{row.on_hand_bags} bags</td><td className={cell}>{row.reserved_bags} bags</td><td className={`${cell} font-semibold`}>{row.on_hand_bags-row.reserved_bags} bags</td></>; }
      case 'ledger': case 'reports': return <><td className={cell}>{date(row.effective_at)}</td><td className={cell}>{partyCell(row)}</td><td className={cell}>{row.kind}</td><td className={cell}>{row.source_reference?(row.source_section?<RecordLink section={row.source_section} id={row.source_reference}/>:<span>{row.source_reference}</span>):'Reference unavailable'}</td><td className={cell}>{money(row.amount_minor)}</td></>;
      case 'orders': return <><td className={cell}><RecordLink section="orders" id={row.order_code}>{row.order_code}</RecordLink></td><td className={cell}>{formatKg(row.quantity_kg)}</td><td className={cell}>{money(row.total_cents)}</td><td className={cell}>{money(row.paid_cents)}</td><td className={cell}>{row.status}</td></>;
      case 'users': return <><td className={cell}><RecordLink section="users" id={row.dealer_code||row.mill_code}>{row.dealer_code||row.mill_code||'Reference unavailable'}</RecordLink></td><td className={cell}>{row.name}</td><td className={cell}>{row.email}</td><td className={cell}>{row.status}</td></>;
    }
  };
  const options = section==='refunds' ? ['all','processing','pending','accepted','declined','refunded'] : section==='payments' ? ['all','processed','pending_verification','rejected'] : section==='invoices' ? ['all','posted','sale','settled','outstanding','ready_to_deliver','dispatched','delivered'] : [];
  return <Card className="p-4 sm:p-6 min-w-0">
    {invoiceId!==null && <InvoiceOverview id={invoiceId} onClose={()=>setInvoiceId(null)} onUpdated={()=>setRevision(v=>v+1)}/>}
    <div className={`${showSearch?'grid grid-cols-1 lg:grid-cols-3 lg:items-center':'flex flex-col lg:flex-row lg:items-center lg:justify-between'} gap-4 mb-5`}>
      <div className="min-w-0"><h2 className="font-display font-semibold text-lg">{title}</h2>{description&&<p className="text-xs text-muted mt-1">{description}</p>}</div>
      {showSearch&&<SectionSearch title={title} query={query} onSearch={setQuery}/>}<div className="min-w-0 lg:justify-self-end"><TableControls filter={status} setFilter={value=>change(1,false,limit,value)} options={options} sort={sortBy} setSort={value=>change(1,false,limit,status,value)} sortOptions={ [['newest','Newest'],['oldest','Oldest']] }/></div>
    </div>
    
    {error&&<p role="alert" className="text-danger text-sm mb-3">{error}</p>}
    <DataTable offset={(result.page - 1) * (result.limit || 5)} headers={customRender ? ['Refund','Customer','Amount','Reason','Status','Action'] : th}>{result.rows.map(row=>customRender ? customRender(row) : <tr key={row._id||row.id}>{render(row)}</tr>)}</DataTable>
    {!result.rows.length&&!busy&&<p className="py-7 text-sm text-secondary text-center">No matching records.</p>}
    <div className="mt-5"><CustomerPagination catalog={{...result,limit}} onPage={change} loading={busy}/></div>
  </Card>;
}
