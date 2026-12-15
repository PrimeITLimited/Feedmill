'use client';

import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import OrderActions from './OrderActions';
import { getOrderOverview } from '../../app/erp/search';
import { itemQuantityKg, formatKg } from '../../lib/quantity';
import { date, money, Status } from '../ui/UI';

export default function DashboardOrderDetailsContent({ modal, setModal, admin, busy, perform, footer }) {
  const id = modal.item.id;
  const [detail, setDetail] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => {
    let active = true;
    setDetail(null); setError('');
    getOrderOverview(id).then(value => { if (active) setDetail(value); })
      .catch(e => { if (active) setError(e.message || 'Could not load order'); });
    return () => { active = false; };
  }, [id]);
  if (error) return <p role="alert" className="text-danger py-8">{error}</p>;
  if (!detail || detail.order.id !== id) return <p role="status" className="text-secondary py-12 text-center">Loading order details…</p>;
  const { order, items, invoices } = detail;
  const closed = ['cancelled', 'partially_cancelled', 'rejected'].includes(order.status);
  const lines = items.map(item => {
    const ordered = Math.max(0, Number(item.quantity) || 0);
    const invoicedQty = Math.min(ordered, Math.max(0, Number(item.fulfilled_qty) || 0));
    const qty = statuses => invoices.filter(i=>statuses.includes(i.delivery_status||'delivered')).flatMap(i=>i.items||[]).filter(i=>i.order_item_id===item.id).reduce((s,i)=>s+Number(i.bags||0),0);
    const received = Math.min(invoicedQty,qty(['delivered']));
    const dispatched=qty(['dispatched','delivered']);
    const cancelled = closed ? ordered - invoicedQty : 0;
    return { ...item, ordered, received, dispatched, invoicedQty, cancelled, remaining: ordered - received - cancelled };
  });
  const sum = key => lines.reduce((total, line) => total + line[key], 0);
  const ordered = sum('ordered'), received = sum('received'), remaining = sum('remaining'), cancelled = sum('cancelled');
  const percent = ordered ? Math.round(received / ordered * 100) : 0;
  const value = key => lines.reduce((total, line) => total + line[key] * Number(line.unit_price_cents || 0), 0);
  const invoiced = invoices.reduce((total, invoice) => total + Number(invoice.total_minor || 0), 0);
  const paid = invoices.reduce((total, invoice) => total + Number(invoice.allocated_minor || 0), 0);
  const cell = 'px-3 py-3 text-sm whitespace-nowrap';
  return <div className="space-y-6">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <p className="text-sm text-secondary">Placed {date(order.created_at)}</p><Status value={order.status} />
    </div>
    <section className="border-b border-border pb-5"><p className="text-xs text-secondary">Delivery destination</p><p className="mt-2 font-medium whitespace-pre-wrap break-words">{order.delivery_destination||'Not recorded'}</p></section><div className="grid grid-cols-2 lg:grid-cols-5 gap-3 sm:gap-4">
      {[[ 'Order value', order.total_cents ], ['Paid against invoices', paid], ['Order Credit', order.order_credit_cents ?? 0], ['Remaining goods value', value('remaining')], ['Cancelled goods value', value('cancelled')]].map(([label, amount]) => <div key={label} className="min-w-0 rounded-2xl bg-canvas p-4 sm:p-5"><p className="text-xs text-secondary">{label}</p><p className="mt-2 text-xl sm:text-2xl font-semibold break-words tabular-nums">{money(amount)}</p></div>)}
    </div>
    <section className="rounded-card bg-canvas p-5 space-y-4">
      <div className="flex items-center justify-between gap-3"><h4 className="font-semibold">Delivery progress</h4><span className="text-2xl font-semibold tabular-nums">{percent}%</span></div>
      <div role="progressbar" aria-label="Delivered bags" aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100} className="h-3 rounded-full bg-border overflow-hidden flex"><div className="bg-primary" style={{width: `${percent}%`}} /><div className="bg-muted/50" style={{width: `${ordered ? cancelled / ordered * 100 : 0}%`}} /></div>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">{[['Ordered',ordered],['Delivered',received],['Remaining',remaining],['Cancelled',cancelled]].map(([label,n])=><div key={label}><p className="text-xs text-secondary">{label}</p><p className="text-lg font-semibold">{n.toLocaleString()} <span className="text-xs font-normal">bags</span></p></div>)}</div>
      <p className="text-xs text-secondary">Delivery progress reflects staff-confirmed delivery.</p>
    </section>
    <section className="space-y-3 min-w-0">
      <h4 className="font-semibold">Product breakdown</h4>
      <div className="overflow-x-auto min-w-0 max-w-full rounded-2xl border border-border"><table className="text-left w-max min-w-full table-auto whitespace-nowrap"><thead className="text-xs text-secondary bg-canvas"><tr>{['SL No.','Product','Applied price','Ordered','Invoiced','Dispatched','Delivered','Remaining','Cancelled','Remaining value'].map(label=><th key={label} scope="col" className="px-3 py-3 font-medium">{label}</th>)}</tr></thead><tbody>{lines.map((line,index)=><tr key={line.id ?? index} className="border-t border-border"><td className="px-4 py-3 whitespace-nowrap tabular-nums text-muted">{index + 1}</td><td className={cell}><p className="font-medium">{line.product_name || line.name || 'Product reference unavailable'}</p><p className="text-xs text-secondary">{line.feed_code || '—'}</p>{admin && <p className="mt-1 text-xs text-secondary">{line.original_price_cents != null ? <>Original: <span className="font-semibold text-current">{money(line.original_price_cents)} / bag</span></> : line.current_catalog_price_cents != null ? <>Current catalog: {money(line.current_catalog_price_cents)} / bag <span className="text-muted">(original unavailable)</span></> : 'Original price unavailable'}</p>}</td><td className={cell}><p className="font-medium tabular-nums">{money(line.unit_price_cents)}</p><p className="text-xs text-secondary">/ bag</p></td>{['ordered','invoicedQty','dispatched','received','remaining','cancelled'].map(key=><td key={key} className={cell}><p className="font-medium">{line[key]} bags</p><p className="text-xs text-secondary">{formatKg(itemQuantityKg(line,line[key]))}</p></td>)}<td className={cell}>{money(line.remaining * Number(line.unit_price_cents || 0))}</td></tr>)}</tbody></table>{!lines.length && <p className="p-4 text-sm text-secondary">No product lines found.</p>}</div>
    </section>
    <section className="rounded-2xl bg-canvas p-5 space-y-3"><h4 className="font-semibold">Invoice and payment summary</h4><div className="grid grid-cols-1 sm:grid-cols-3 gap-4">{[['Posted invoices',invoiced],['Allocated payments',paid],['Outstanding invoice balance',Math.max(0,invoiced-paid)]].map(([label,n])=><div key={label}><p className="text-xs text-secondary">{label}</p><p className="font-semibold text-lg">{money(n)}</p></div>)}</div><p className="text-xs text-secondary">Order Credit is the remaining verified credit reserved for this order. It is applied to its posted invoices; global credit is separate.</p></section>
    {order.refund_reason && <div className="rounded-2xl bg-canvas p-4"><h4 className="font-medium text-sm">Cancellation reason</h4><p className="text-sm text-secondary mt-1 break-words">{order.refund_reason}</p></div>}
    {footer && createPortal(<OrderActions order={{...order, invoice_due_cents:Math.max(0,invoiced-paid)}} invoices={invoices} admin={admin} busy={busy} perform={perform} setModal={setModal} overview />, footer)}
  </div>;
}
