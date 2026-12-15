'use client';
import { useState, useEffect, useRef, useId } from 'react';
import { createPortal } from 'react-dom';
import { ChevronLeft, ChevronRight, MoreHorizontal, Pencil, UserRoundX, Eye } from 'lucide-react';
import { removeUser } from '../../app/actions';
import { date, Empty } from '../ui/UI';

function CustomerActions({ user, superAdmin, setModal }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const menuRef = useRef(null);
  const [position, setPosition] = useState({});
  useEffect(() => {
    if (!open) return;
    const close = e => { if (!ref.current?.contains(e.target) && !menuRef.current?.contains(e.target)) setOpen(false); };
    const escape = e => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('pointerdown', close);
    document.addEventListener('keydown', escape);
    const dismiss = () => setOpen(false);
    window.addEventListener('resize', dismiss);
    window.addEventListener('scroll', dismiss, true);
    return () => { document.removeEventListener('pointerdown', close); document.removeEventListener('keydown', escape); window.removeEventListener('resize', dismiss); window.removeEventListener('scroll', dismiss, true); };
  }, [open]);
  const act = modal => { setOpen(false); setModal(modal); };
  return <div ref={ref} className="relative flex justify-end">
    <button type="button" aria-label={`Actions for ${user.name}`} aria-expanded={open} onClick={e => { const r = e.currentTarget.getBoundingClientRect(); setPosition({ right: window.innerWidth - r.right, ...(window.innerHeight - r.bottom < 140 ? { bottom: window.innerHeight - r.top } : { top: r.bottom }) }); setOpen(v => !v); }} className="rounded-md p-2 hover:bg-neutral/10"><MoreHorizontal size={18}/></button>
    {open && createPortal(<div ref={menuRef} style={position} className="fixed z-[70] w-40 rounded-lg border border-border bg-surface shadow-float p-1 text-xs">
      <button className="flex w-full items-center gap-2 rounded p-2 hover:bg-neutral/5" onClick={() => act({ type: user.role==='moderator'?'moderatorDetails':'userDetails', item: user })}><Eye size={15}/> View details</button>
      {superAdmin && <><button className="flex w-full items-center gap-2 rounded p-2 hover:bg-neutral/5" onClick={() => act({ type: 'userForm', item: user })}><Pencil size={15}/> Edit user</button><button className="flex w-full items-center gap-2 rounded p-2 text-danger hover:bg-neutral/5" onClick={() => act({ type: 'confirm', message: `Deactivate ${user.name}? Their transaction history will be retained.`, action: () => removeUser(user.id) })}><UserRoundX size={15}/> Deactivate</button></>}
    </div>, document.body)}
  </div>;
}
export function CustomerPagination({ catalog, onPage, loading }) {
  const [jump, setJump] = useState('');
  const jumpId = useId();
  const { page, pages, total, limit = 5 } = catalog;
  const numbers = [...new Set([1,2,3,4,5,page-1,page,page+1,pages].filter(n => n >= 1 && n <= pages))].sort((a,b) => a-b);
  const button = 'shrink-0 h-8 min-w-8 px-2 rounded-md border border-border disabled:opacity-40';
  return <nav aria-label="Customer pagination" className="flex flex-col gap-2 text-xs">
    <form className="flex w-full items-center justify-between gap-2" onSubmit={e => { e.preventDefault(); const n = Number(jump); if (Number.isSafeInteger(n) && n >= 1) { onPage(n); setJump(''); } }}><label className="flex items-center gap-2">Show <select aria-label="Items per page" value={limit} disabled={loading} onChange={e => { onPage(1, false, Number(e.target.value)); setJump(''); }} className="h-8 rounded-md border border-border bg-surface px-2">{[5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55, 60, 65, 70, 75, 80, 85, 90, 95, 100].map(n => <option key={n} value={n}>{n}</option>)}</select> per page</label><div className="flex items-center gap-1 shrink-0"><label htmlFor={jumpId}>Go to page</label><input id={jumpId} type="number" min="1" required value={jump} onChange={e => setJump(e.target.value)} className="w-12 sm:w-16 h-8 rounded-md border border-border bg-surface px-2"/><button disabled={loading} className={button}>Go</button></div></form>
    <div className="flex items-center justify-between gap-2"><span className="text-muted shrink-0">{pages} pages · {total} total</span><div className="flex items-center gap-1 overflow-x-auto min-w-0"><button type="button" aria-label="Previous page" disabled={loading || page <= 1} onClick={() => onPage(page-1)} className={button}><ChevronLeft size={14}/></button>{numbers.map((n,i) => <span key={n} className="flex items-center gap-1">{i > 0 && n-numbers[i-1] > 1 && <span>…</span>}<button type="button" aria-current={n === page ? 'page' : undefined} disabled={loading} onClick={() => onPage(n)} className={`${button} ${n === page ? 'bg-foreground text-surface' : ''}`}>{n}</button></span>)}<button type="button" aria-label="Next page" disabled={loading || page >= pages} onClick={() => onPage(page+1)} className={button}><ChevronRight size={14}/></button></div></div>
  </nav>;
}
export default function UsersSection({ catalog, loading, error, onPage, setModal, superAdmin }) {
  const cell = 'px-4 py-3 align-middle';
  return <div className="min-w-0 max-w-full" aria-busy={loading}>
    {error ? <p role="alert" className="text-sm text-danger">{error}</p> : loading ? <p className="py-10 text-center text-muted text-sm">Loading customers…</p> : catalog.users.length ? <div className="rounded-xl border border-border overflow-x-auto max-w-full">
      <table className="text-left text-xs w-max min-w-full table-auto whitespace-nowrap">
        <thead className="bg-neutral/[0.06] dark:bg-white/5"><tr>{['SL No.','Customer ID','Customer name','Contact','Joined','Status','Action'].map(h => <th key={h} scope="col" className={`px-4 py-3 font-semibold whitespace-nowrap ${h === 'Action' ? 'text-right' : ''}`}>{h}</th>)}</tr></thead>
        <tbody className="divide-y divide-border/60">{catalog.users.map((u, index) => <tr key={u.id} className="hover:bg-neutral/[0.02]">
          <td className="px-4 py-3 whitespace-nowrap tabular-nums text-muted">{(catalog.page - 1) * catalog.limit + index + 1}</td><td className={`${cell} whitespace-nowrap`}><button className="font-semibold hover:underline" onClick={() => setModal({ type: u.role==='moderator'?'moderatorDetails':'userDetails', item: u })}>{u.role==='moderator'?(u.employee_id||'Moderator'):u.dealer_code || u.mill_code || '—'}</button></td>
          <td className={cell}><div className="flex items-center gap-3"><span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary/15 font-semibold text-primary-text">{u.role==='moderator'&&u.photo?<img src={u.photo} alt="" className="h-9 w-9 rounded-full object-cover"/>:String(u.name || '?').trim().split(/\s+/).slice(0,2).map(n => n[0]).join('').toUpperCase()}</span><div className="min-w-0"><p className="font-semibold whitespace-nowrap">{u.name}</p><p className="mt-1 text-muted whitespace-nowrap">{u.email || '—'}</p></div></div></td>
          <td className={cell}><p className="font-medium">{u.phone || '—'}</p><p className="mt-1 text-muted whitespace-nowrap">{u.address || '—'}</p></td>
          <td className={`${cell} whitespace-nowrap`}>{date(u.created_at)}</td>
          <td className={cell}><span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 font-semibold capitalize ${u.status === 'active' ? 'bg-success/15 text-success' : 'bg-danger/10 text-danger'}`}><span className="h-1.5 w-1.5 rounded-full bg-current"/>{u.status || 'Unknown'}</span></td>
          <td className={cell}><CustomerActions user={u} superAdmin={superAdmin} setModal={setModal}/></td>
        </tr>)}</tbody>
      </table>
    </div> : <Empty message="No matching customers."/>}
    
  </div>;
}
