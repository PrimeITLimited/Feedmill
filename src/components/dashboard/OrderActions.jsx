'use client';
import { Check, X, Truck, Wallet, FileText, MoreHorizontal, Eye } from 'lucide-react';
import { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { updateOrder } from '../../app/actions';

export default function OrderActions({ order, admin, busy, perform, setModal, overview = false, invoices = [] }) {
  const pending = admin && order.status === 'pending';
  const prepare = admin && ['approved', 'partially_fulfilled'].includes(order.status);
  const delivery = admin && (['ready_to_deliver', 'dispatched'].includes(order.status) || Number(order.deliveryPending || 0) > 0 || invoices.some(i => ['ready_to_deliver', 'dispatched'].includes(i.delivery_status)));
  const payment = ['approved', 'partially_fulfilled', 'ready_to_deliver', 'dispatched', 'delivered'].includes(order.status) && Number(order.total_cents||0)>Number(order.paid_cents||0);
  const [open, setOpen] = useState(false);
  const trigger = useRef(null), menu = useRef(null);
  const [position, setPosition] = useState({});
  useEffect(() => {
    if (!open) return;
    const dismiss = () => setOpen(false);
    const outside = e => { if (!trigger.current?.contains(e.target) && !menu.current?.contains(e.target)) dismiss(); };
    const escape = e => { if (e.key === 'Escape') { dismiss(); trigger.current?.focus(); } };
    document.addEventListener('pointerdown', outside);
    document.addEventListener('keydown', escape);
    window.addEventListener('resize', dismiss);
    window.addEventListener('scroll', dismiss, true);
    return () => { document.removeEventListener('pointerdown', outside); document.removeEventListener('keydown', escape); window.removeEventListener('resize', dismiss); window.removeEventListener('scroll', dismiss, true); };
  }, [open]);
  const act = fn => () => { setOpen(false); fn(); };
  const actions = [
    ...(!overview ? [{label:'View details', Icon:Eye, action:()=>setModal({type:'orderDetails',item:order}), view:true}] : []),
    ...(pending ? [{label:'Approve order',Icon:Check,action:()=>perform(()=>updateOrder(order.id,'approve')),primary:true},{label:'Reject order',Icon:X,action:()=>setModal({type:'confirm',message:'Reject this order?',action:()=>updateOrder(order.id,'reject'),back:overview?{type:'orderDetails',item:order}:null})}] : []),
    ...(prepare ? [{label:'Dispatch',Icon:Truck,href:`/deliveries?order=${encodeURIComponent(order.id)}`,primary:true}] : []),
    ...(delivery ? [{label:'Manage delivery',Icon:FileText,href:`/invoices?search=${encodeURIComponent(order.id)}`}] : []),
    ...(payment ? [{label:'Record payment',Icon:Wallet,action:()=>setModal({type:'orderPayment',item:order,back:overview?{type:'orderDetails',item:order}:null})}] : []),
  ];
  const items = actions.map(({label,Icon,href,action,primary,view}) => {
    const style = overview ? (primary?'btn-primary':'btn-secondary') : 'flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left hover:bg-subtle focus-visible:outline focus-visible:outline-primary disabled:opacity-50';
    const content = <><Icon size={16}/>{label}</>;
    return href && !busy ? <a key={label} href={href} className={style} onClick={()=>setOpen(false)}>{content}</a> : <button key={label} type="button" disabled={busy&&!view} className={style} onClick={action?act(action):undefined}>{content}</button>;
  });
  if (overview) return actions.length ? <div className="flex flex-nowrap items-center gap-2 overflow-x-auto min-w-0 max-w-full [&>*:first-child]:ml-auto">{items}</div> : null;
  return <div className="flex justify-end">
    <button ref={trigger} type="button" aria-label={`Actions for order ${order.order_code || 'reference unavailable'}`} aria-expanded={open} className="rounded-md p-2 hover:bg-subtle focus-visible:outline focus-visible:outline-primary" onClick={e=>{const r=e.currentTarget.getBoundingClientRect();setPosition({right:Math.max(8,window.innerWidth-r.right),...(window.innerHeight-r.bottom<actions.length*36+16?{bottom:window.innerHeight-r.top}:{top:r.bottom})});setOpen(v=>!v);}}><MoreHorizontal size={18}/></button>
    {open && createPortal(<div ref={menu} style={position} className="fixed z-[70] w-48 max-h-[70vh] overflow-auto rounded-lg border border-border bg-surface shadow-float p-1 text-sm">{items}</div>,document.body)}
  </div>;
}
