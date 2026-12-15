# design-components.md — Copy-ready component recipes

Companion to `design.md`. Read `design.md` first (tokens, layout, principles). This file gives drop-in code for the shared components so the whole app inherits the new look.

**Ground rules**
- Keep every existing export name and prop so no call site breaks. New props are optional.
- Tailwind classes must be written as full literal strings (no string-building like `` `bg-${x}` ``), otherwise Tailwind will not generate them.
- All colors come from tokens (`bg-surface`, `text-muted`, `bg-primary`…). Never hardcode hex in JSX.
- Add the tokens `on-primary` and `sidebar` and the `shadow-float` / `rounded-card` / `rounded-shell` extensions to `tailwind.config.js` as described in `design.md` §3.2 before using these snippets.

---

## 1. `ui/Button.jsx`

```jsx
'use client';
export function Primary({ children, className = '', ...props }) {
  return (
    <button
      {...props}
      className={`rounded-full bg-button-dark hover:bg-button-dark/85 text-white dark:text-on-primary h-10 px-5 text-[13px] font-semibold inline-flex items-center justify-center gap-2 whitespace-nowrap disabled:opacity-50 disabled:cursor-not-allowed transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60 focus-visible:ring-offset-2 ring-offset-canvas ${className}`}
    >
      {children}
    </button>
  );
}

export const btnOutline =
  'rounded-full border border-border bg-surface hover:bg-neutral/[0.03] h-10 px-4 text-[13px] font-medium inline-flex items-center justify-center gap-2 whitespace-nowrap disabled:opacity-50 transition-colors';
export const btnGhostIcon =
  'h-8 w-8 rounded-full inline-flex items-center justify-center text-secondary hover:bg-neutral/[0.06] hover:text-foreground transition-colors';
export const btnIconSoft =
  'h-11 w-11 rounded-xl bg-surface shadow-soft inline-flex items-center justify-center text-foreground/75 hover:text-foreground transition-colors';
```
Re-export `btnOutline`, `btnGhostIcon`, `btnIconSoft` from `ui/UI.jsx` so other files can import them from one place.

---

## 2. `ui/Fields.jsx`

```jsx
'use client';
const input =
  'mt-1.5 w-full h-11 rounded-xl bg-canvas border border-transparent px-4 text-[13px] font-medium placeholder:text-muted outline-none transition focus:bg-surface focus:border-primary focus:ring-4 focus:ring-primary/20';

export function Field({ label, ...props }) {
  return (
    <label className="block text-xs font-medium text-secondary">
      {label}
      <input {...props} className={input} />
    </label>
  );
}

export function SelectField({ label, options, ...props }) {
  return (
    <label className="block text-xs font-medium text-secondary">
      {label}
      <select {...props} className={`${input} appearance-none bg-no-repeat pr-10`}>
        {options.map((o) => (
          <option key={o.value ?? o} value={o.value ?? o}>{o.label ?? o}</option>
        ))}
      </select>
    </label>
  );
}
```
Add a chevron to selects with a background SVG in `globals.css`:
```css
select { background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' fill='none' stroke='%239A9A9A' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m4 6 4 4 4-4'/%3E%3C/svg%3E"); background-position: right 14px center; }
```
Shared strings for the operations area (`OperationUI.jsx` and `FinancePrimitives.jsx` both define their own — update both):
```js
export const field = 'w-full min-w-0 h-11 rounded-xl bg-canvas border border-transparent px-4 text-[13px] outline-none transition focus:bg-surface focus:border-primary focus:ring-4 focus:ring-primary/20';
export const primary = 'rounded-full bg-button-dark hover:bg-button-dark/85 text-white dark:text-on-primary h-10 px-5 text-[13px] font-semibold disabled:opacity-40 transition-colors';
export const secondary = 'rounded-full border border-border bg-surface hover:bg-neutral/[0.03] h-10 px-4 text-[13px] font-medium transition-colors';
export const card = 'rounded-card bg-surface shadow-soft p-5 sm:p-6';
// FinancePrimitives.jsx
export const inputStyle = field;  export const buttonStyle = primary;
```
Textareas in `Operations.jsx` reuse `field`; for them add `h-auto py-3`.

---

## 3. `ui/Status.jsx` (dot + colored text)

```jsx
'use client';
const tone = {
  success: ['bg-success', 'text-success'],
  warning: ['bg-warning', 'text-warning'],
  danger: ['bg-danger', 'text-danger'],
  info: ['bg-info', 'text-info'],
  delivery: ['bg-delivery', 'text-delivery'],
  neutral: ['bg-muted', 'text-secondary'],
};
const map = {
  paid: 'success', completed: 'success', active: 'success',
  delivered: 'delivery', approved: 'info',
  partial: 'warning', pending: 'warning',
  unpaid: 'neutral', cancelled: 'neutral', 'not invoiced': 'neutral',
  inactive: 'danger', rejected: 'danger', declined: 'danger',
};
export function Status({ value }) {
  const [dot, text] = tone[map[value] || 'warning'];
  return (
    <span className="inline-flex items-center gap-1.5 text-[12px] font-medium capitalize whitespace-nowrap">
      <span className={`h-1.5 w-1.5 rounded-full ${dot}`} />
      <span className={text}>{value}</span>
    </span>
  );
}
```
`OrderStatus.jsx → DualStatus`: change wrapper to `className="flex flex-col sm:flex-row sm:flex-wrap gap-x-3 gap-y-0.5"`.

---

## 4. `ui/Modal.jsx` (bottom sheet on mobile, Esc to close)

```jsx
'use client';
import { useEffect } from 'react';
import { X } from 'lucide-react';

export function Modal({ title, onClose, children, wide = false }) {
  useEffect(() => {
    const key = (e) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [onClose]);
  return (
    <div
      onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}
      className="fixed inset-0 z-[100] bg-black/40 backdrop-blur-sm flex items-end sm:items-center justify-center sm:p-5"
    >
      <section
        role="dialog" aria-modal="true" aria-label={title}
        className={`w-full ${wide ? 'sm:max-w-2xl' : 'sm:max-w-lg'} max-h-[92vh] overflow-y-auto bg-surface dark:bg-dialog-dark shadow-float rounded-t-[28px] sm:rounded-[28px] px-5 pt-3 pb-[max(20px,env(safe-area-inset-bottom))] sm:p-8`}
      >
        <div className="sm:hidden mx-auto mb-4 h-1 w-9 rounded-full bg-border" />
        <div className="flex justify-between items-center mb-6 gap-4">
          <h3 className="text-lg font-semibold tracking-tight">{title}</h3>
          <button aria-label="Close dialog" onClick={onClose}
            className="h-9 w-9 shrink-0 rounded-full bg-canvas hover:bg-neutral/[0.06] flex items-center justify-center">
            <X size={16} />
          </button>
        </div>
        {children}
      </section>
    </div>
  );
}
```
`operations/Operations.jsx` has its own private `Modal` (z-[100], Esc handler, "Close" text button). Delete it and import this shared one so every dialog looks identical: `import { Modal } from '../ui/UI'`. The behavior (Esc, backdrop click) is preserved by the version above. `FinanceModal.jsx` should also use it.

---

## 5. `ui/Empty.jsx`

```jsx
'use client';
import { Inbox } from 'lucide-react';
export function Empty({ message = 'Nothing to show yet.' }) {
  return (
    <div className="py-14 flex flex-col items-center gap-3 text-center">
      <span className="h-12 w-12 rounded-full bg-canvas flex items-center justify-center text-muted"><Inbox size={20} /></span>
      <p className="text-sm text-muted">{message}</p>
    </div>
  );
}
```
In `OperationUI.jsx` the `Empty` takes `children`; give it the same look (`flex flex-col items-center py-12 text-sm text-muted`, no dashed border).

---

## 6. `dashboard/DashboardPrimitives.jsx`

```jsx
'use client';
import { ChevronLeft, ChevronRight, ChevronDown } from 'lucide-react';

export function Card({ children, className = '' }) {
  return <section className={`bg-surface rounded-card shadow-soft ${className}`}>{children}</section>;
}

/** icon is now optional. trend: { dir: 'up' | 'down', text } */
export function Stat({ label, value, icon: Icon, sub, trend, onClick }) {
  const Wrap = onClick ? 'button' : 'div';
  return (
    <Wrap
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      className={`block w-full text-left bg-surface rounded-card shadow-soft p-5 sm:p-6 ${onClick ? 'hover:shadow-float transition-shadow focus-visible:outline-2 focus-visible:outline-primary' : ''}`}
    >
      <div className="flex items-center justify-between gap-3">
        <p className="text-xs text-secondary">{label}</p>
        {Icon && <span className="h-8 w-8 rounded-full bg-canvas flex items-center justify-center text-foreground/70"><Icon size={16} /></span>}
      </div>
      <p className="mt-2 text-2xl sm:text-[28px] leading-none font-semibold tracking-tight tabular-nums break-words">{value}</p>
      {trend ? (
        <p className={`mt-2 text-[11px] ${trend.dir === 'down' ? 'text-warning' : 'text-success'}`}>
          {trend.dir === 'down' ? '↘' : '↗'} {trend.text}
        </p>
      ) : (
        sub && <p className="mt-2 text-[11px] text-muted">{sub}</p>
      )}
    </Wrap>
  );
}

export function SectionHeader({ title, subtitle, action }) {
  return (
    <div className="flex items-start justify-between gap-3 mb-5">
      <div className="min-w-0">
        <h2 className="text-base sm:text-lg font-medium tracking-tight">{title}</h2>
        {subtitle && <p className="text-xs text-muted mt-0.5">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

export function DataTable({ headers, children, minWidth = 'min-w-[640px]' }) {
  return (
    <div className="overflow-x-auto -mx-5 px-5 sm:mx-0 sm:px-0">
      <table className={`w-full text-left text-[13px] ${minWidth}`}>
        <thead>
          <tr className="text-muted">
            {headers.map((h) => (
              <th key={h} className="px-3 py-3 first:pl-0 last:pr-0 text-[11px] font-medium whitespace-nowrap">{h}</th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-border">{children}</tbody>
      </table>
    </div>
  );
}
export const td = 'px-3 py-3.5 first:pl-0 last:pr-0 align-middle';
// numeric cell: `${td} text-right tabular-nums font-medium`

export function CustomerBadge({ record, onClick }) {
  return (
    <button type="button" onClick={() => onClick(record)} title="View customer details"
      className="font-medium text-foreground underline decoration-border underline-offset-4 hover:decoration-primary">
      {record.customer_code || '—'}
    </button>
  );
}

export function Pagination({ page, total, size, onChange }) {
  const pages = Math.max(1, Math.ceil(total / size));
  if (pages <= 1) return null;
  const round = 'h-9 w-9 rounded-full bg-canvas hover:bg-neutral/[0.06] disabled:opacity-40 flex items-center justify-center';
  return (
    <nav aria-label="Pagination" className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pt-5 text-xs">
      <span className="text-muted">Showing {(page - 1) * size + 1}–{Math.min(page * size, total)} of {total}</span>
      <div className="flex items-center gap-2">
        <button type="button" aria-label="Previous page" disabled={page === 1} onClick={() => onChange(page - 1)} className={round}><ChevronLeft size={16} /></button>
        <span className="px-2 font-medium tabular-nums">{page} / {pages}</span>
        <button type="button" aria-label="Next page" disabled={page === pages} onClick={() => onChange(page + 1)} className={round}><ChevronRight size={16} /></button>
      </div>
    </nav>
  );
}

const pill = 'h-9 rounded-full bg-surface border border-border pl-3.5 pr-9 text-xs font-medium appearance-none outline-none focus:border-primary focus:ring-4 focus:ring-primary/20';
export function TableControls({ filter, setFilter, options, sort, setSort, sortOptions }) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <select aria-label="Filter" value={filter} onChange={(e) => setFilter(e.target.value)} className={pill}>
        {options.map((x) => <option key={x} value={x}>{x === 'all' ? 'All' : x}</option>)}
      </select>
      <select aria-label="Sort" value={sort} onChange={(e) => setSort(e.target.value)} className={pill}>
        {sortOptions.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
      </select>
    </div>
  );
}
```
(Remove the unused `ChevronDown` import if you don't use it; the select chevron comes from the CSS in §2.)

Also update `operations/OperationUI.jsx → Table` and `FinancePrimitives.jsx → List` with the same header/row treatment:
- `thead tr`: remove `border-b`, use `text-muted`; `th`: `py-3 pr-4 text-[11px] font-medium`.
- `cell`: `py-3.5 pr-4 whitespace-nowrap border-b border-border`.
- Pagination buttons in `List`: replace `border rounded-lg p-2` with the round button class above.

---

## 7. `dashboard/BalanceChart.jsx` (restyled output, same data logic)

Keep the existing `rows` computation exactly. Replace the returned JSX:

```jsx
'use client';
import { useState } from 'react';
import { money } from '../ui/UI';

export function BalanceChart({ orders, paid }) {
  /* ...rows + max computed exactly as today... */
  const [active, setActive] = useState(6); // today
  const ticks = [1, 0.75, 0.5, 0.25, 0].map((t) => Math.round(max * t));
  return (
    <div>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-secondary mb-4">
        <span className="inline-flex items-center gap-1.5"><i className="h-2 w-2 rounded-[3px] bg-primary" /> Paid</span>
        <span className="inline-flex items-center gap-1.5"><i className="h-2 w-2 rounded-[3px] bg-chart" /> Due</span>
      </div>
      <div className="relative flex gap-3">
        <div className="hidden sm:flex flex-col justify-between h-56 pb-6 text-[11px] text-muted tabular-nums w-12 shrink-0">
          {ticks.map((t, i) => <span key={i}>{money(t).replace('.00', '')}</span>)}
        </div>
        <div className="relative flex-1 min-w-0">
          <div className="absolute inset-x-0 top-0 h-[208px] flex flex-col justify-between pointer-events-none">
            {ticks.map((_, i) => <div key={i} className="border-t border-border" />)}
          </div>
          <div className="relative flex items-end justify-between gap-2 sm:gap-3 h-56">
            {rows.map((r, i) => {
              const on = i === active;
              const dueH = (r.due / max) * 100, paidH = (r.paid / max) * 100;
              return (
                <button key={r.key} type="button" onMouseEnter={() => setActive(i)} onFocus={() => setActive(i)} onClick={() => setActive(i)}
                  aria-label={`${r.label}: due ${money(r.due)}, paid ${money(r.paid)}`}
                  className="relative flex-1 max-w-[56px] h-full flex flex-col justify-end items-center gap-2 outline-none">
                  <div className="w-full h-[208px] flex flex-col justify-end gap-1">
                    {on ? (
                      <>
                        <div className="stripe-orange rounded-xl min-h-[6px]" style={{ height: `${dueH}%` }} />
                        <div className="stripe-lime rounded-xl min-h-[6px]" style={{ height: `${paidH}%` }} />
                      </>
                    ) : (
                      <div className="bg-neutral/[0.06] rounded-xl min-h-[6px]" style={{ height: `${Math.max(dueH + paidH, 3)}%` }} />
                    )}
                  </div>
                  <span className={`text-[11px] whitespace-nowrap ${on ? 'text-foreground font-medium' : 'text-muted'}`}>{r.label}</span>
                  {on && (
                    <div className="absolute -top-2 left-1/2 -translate-x-1/2 -translate-y-full z-10 w-40 rounded-xl bg-surface shadow-float p-2.5 text-left text-[11px]">
                      <p className="text-muted mb-1.5">{r.label}</p>
                      <p className="flex justify-between"><span className="inline-flex items-center gap-1.5"><i className="h-1.5 w-1.5 rounded-full bg-primary" />Paid</span><b className="tabular-nums">{money(r.paid)}</b></p>
                      <p className="flex justify-between"><span className="inline-flex items-center gap-1.5"><i className="h-1.5 w-1.5 rounded-full bg-chart" />Due</span><b className="tabular-nums">{money(r.due)}</b></p>
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
```
Mobile: height becomes `h-44` (`h-44 sm:h-56` on the wrappers) and the tooltip is `w-36`. If the tooltip would clip at the first/last bars, shift with `left-0 translate-x-0` / `right-0` for `i === 0` / `i === 6`.

---

## 8. Progress bar, segmented bar, gauge (new, `dashboard/Widgets.jsx`)

```jsx
'use client';
export function ProgressBar({ value, max, tone = 'lime' }) {
  const pct = Math.min(100, max > 0 ? (value / max) * 100 : 0);
  const fill = tone === 'orange' ? 'stripe-orange' : tone === 'danger' ? 'bg-danger' : 'stripe-lime';
  return (
    <div className="h-3 rounded-full bg-neutral/[0.06] overflow-hidden" role="progressbar" aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100}>
      <div className={`h-full rounded-full ${fill}`} style={{ width: `${pct}%` }} />
    </div>
  );
}

/** items: [{ label, value, className }] -> className is a literal bg class, e.g. 'bg-primary' */
export function SegmentBar({ items }) {
  const total = items.reduce((s, i) => s + i.value, 0) || 1;
  return (
    <>
      <div className="flex gap-1 h-8">
        {items.filter((i) => i.value > 0).map((i) => (
          <div key={i.label} className={`${i.className} rounded-lg first:rounded-l-xl last:rounded-r-xl`} style={{ width: `${(i.value / total) * 100}%` }} />
        ))}
      </div>
      <ul className="mt-5 space-y-2.5">
        {items.map((i) => (
          <li key={i.label} className="flex items-center gap-2.5 text-xs">
            <span className={`h-2.5 w-2.5 rounded-[3px] ${i.className}`} />
            <span className="text-secondary">{i.label}</span>
            <span className="ml-auto font-medium tabular-nums">{Math.round((i.value / total) * 100)}%</span>
          </li>
        ))}
      </ul>
    </>
  );
}

export function Gauge({ percent, caption }) {
  const p = Math.max(0, Math.min(100, percent));
  const len = Math.PI * 80; // radius 80
  return (
    <div className="relative mx-auto w-full max-w-[240px]">
      <svg viewBox="0 0 200 110" className="w-full">
        <defs>
          <linearGradient id="gaugeLime" x1="0" x2="1">
            <stop offset="0" stopColor="#E3F26B" /><stop offset="1" stopColor="#7FB82A" />
          </linearGradient>
        </defs>
        <path d="M20 100 A80 80 0 0 1 180 100" fill="none" strokeWidth="22" strokeLinecap="round" className="stroke-neutral/[0.06]" style={{ stroke: 'var(--color-subtle)' }} />
        <path d="M20 100 A80 80 0 0 1 180 100" fill="none" stroke="url(#gaugeLime)" strokeWidth="22" strokeLinecap="round" strokeDasharray={`${(p / 100) * len} ${len}`} />
      </svg>
      <div className="absolute inset-x-0 bottom-0 text-center">
        <p className="text-3xl font-semibold tracking-tight tabular-nums">{Math.round(p)}%</p>
        <p className="text-[11px] text-muted mt-0.5">{caption}</p>
      </div>
    </div>
  );
}
```
Status distribution colors for `SegmentBar` (literal classes): pending `bg-warning`, approved `bg-info`, delivered `bg-delivery`, completed `bg-primary`, rejected `bg-danger`, cancelled `bg-muted`.

---

## 9. Account hero card & quick actions (new)

```jsx
'use client';
export function AccountCard({ code, name, status, role }) {
  return (
    <div className="hero-card rounded-[20px] p-5 text-[#111] h-44 flex flex-col justify-between">
      <div className="flex items-start justify-between text-[11px] font-medium">
        <span>{role === 'mill' ? 'Mill account' : 'Dealer account'}</span>
        <span className="rounded-full bg-black/10 px-2.5 py-1 capitalize">{status}</span>
      </div>
      <p className="text-lg tracking-[0.18em] font-medium tabular-nums">{code || '—'}</p>
      <p className="text-xs font-medium">{name}</p>
    </div>
  );
}

export function QuickActions({ items }) { // items: [{ label, icon: Icon, onClick }]
  return (
    <div className="grid grid-cols-4 gap-2 text-center">
      {items.map(({ label, icon: Icon, onClick }) => (
        <button key={label} type="button" onClick={onClick} className="group flex flex-col items-center gap-1.5">
          <span className="h-12 w-12 rounded-xl bg-surface border border-border shadow-soft flex items-center justify-center group-hover:border-primary transition-colors"><Icon size={18} /></span>
          <span className="text-[11px] text-secondary">{label}</span>
        </button>
      ))}
    </div>
  );
}

export function TxRow({ icon, title, sub, amount, sign, status, statusTone = 'text-success' }) {
  return (
    <li className="flex items-center gap-3 py-3">
      <span className="h-10 w-10 shrink-0 rounded-xl bg-canvas flex items-center justify-center text-foreground/70">{icon}</span>
      <div className="min-w-0 flex-1">
        <p className="text-[13px] font-medium truncate">{title}</p>
        <p className="text-[11px] text-muted truncate">{sub}</p>
      </div>
      <div className="text-right">
        <p className={`text-[13px] font-medium tabular-nums ${sign === '+' ? 'text-success' : ''}`}>{sign}{amount}</p>
        <p className={`text-[11px] ${statusTone}`}>{status}</p>
      </div>
    </li>
  );
}
```
Wrap `TxRow`s in `<ul className="divide-y divide-border">`.

---

## 10. `dashboard/DesktopSidebar.jsx` (in-flow, grouped, collapsible)

New props added (all optional): `collapsed`, `setCollapsed`. Existing props unchanged.

```jsx
'use client';
import { useState } from 'react';
import { ChevronDown, PanelLeftClose, PanelLeftOpen, Wallet } from 'lucide-react';

const FINANCE = ['deliveries', 'invoices', 'payments', 'ledger', 'refunds'];

export default function DesktopSidebar({ navigate, notificationCounts, tab, tabs, collapsed = false, setCollapsed }) {
  const wide = !collapsed;
  const [open, setOpen] = useState(true);
  const main = tabs.filter(([id]) => !FINANCE.includes(id) && id !== 'profile');
  const finance = tabs.filter(([id]) => FINANCE.includes(id));
  const profile = tabs.filter(([id]) => id === 'profile');
  const label = `hidden ${wide ? 'xl:inline' : ''}`;

  const Item = ([id, name, Icon]) => {
    const active = tab === id;
    return (
      <button key={id} title={name} aria-label={name} onClick={() => navigate(id)}
        className={`relative w-full h-11 rounded-xl px-3 flex items-center justify-center ${wide ? 'xl:justify-start' : ''} gap-3 text-[14px] transition-colors ${active ? 'bg-neutral/[0.05] text-foreground font-medium' : 'text-foreground/70 hover:bg-neutral/[0.04]'}`}>
        {active && <span className="absolute left-0 top-2.5 bottom-2.5 w-[3px] rounded-full bg-foreground" />}
        <Icon size={20} strokeWidth={1.75} className="shrink-0" />
        <span className={`${label} truncate`}>{name}</span>
        {!!notificationCounts[id] && (
          <span className={`${wide ? 'xl:static xl:ml-auto' : ''} absolute -top-0.5 -right-0.5 min-w-5 h-5 px-1.5 rounded-full bg-button-dark text-white dark:text-on-primary text-[10px] font-semibold flex items-center justify-center`}>
            {notificationCounts[id] > 20 ? '20+' : notificationCounts[id]}
          </span>
        )}
      </button>
    );
  };

  return (
    <aside className={`hidden md:flex shrink-0 flex-col bg-sidebar md:w-[76px] ${wide ? 'xl:w-[248px]' : ''} transition-[width] duration-200`}>
      <div className={`h-20 flex items-center justify-center ${wide ? 'xl:justify-start xl:px-6' : ''}`}>
        <span className="text-xl font-semibold tracking-tight">M<span className="text-primary">.</span></span>
        <span className={`${label} ml-1 text-xl font-semibold tracking-tight`}>illboard</span>
      </div>
      <nav className="flex-1 min-h-0 overflow-y-auto px-3 space-y-1">
        {main.map(Item)}
        {!!finance.length && (
          <div>
            <button type="button" onClick={() => setOpen(!open)}
              className={`hidden ${wide ? 'xl:flex' : ''} w-full h-11 rounded-xl px-3 items-center gap-3 text-[14px] text-foreground/70 hover:bg-neutral/[0.04]`}>
              <Wallet size={20} strokeWidth={1.75} />
              <span>Finance</span>
              <ChevronDown size={16} className={`ml-auto transition-transform ${open ? '' : '-rotate-90'}`} />
            </button>
            <div className={`space-y-1 ${wide ? 'xl:ml-5 xl:pl-3 xl:border-l xl:border-border' : ''} ${open ? '' : wide ? 'xl:hidden' : ''}`}>
              {finance.map(Item)}
            </div>
          </div>
        )}
        {!!profile.length && <div className="pt-3 mt-3 border-t border-border">{profile.map(Item)}</div>}
      </nav>
      <div className="p-3">
        <button type="button" onClick={() => setCollapsed?.(!collapsed)}
          className={`hidden xl:flex w-full h-11 rounded-xl px-3 items-center gap-3 text-[14px] text-foreground/70 hover:bg-neutral/[0.04]`}>
          {wide ? <PanelLeftClose size={20} strokeWidth={1.75} /> : <PanelLeftOpen size={20} strokeWidth={1.75} />}
          {wide && <span>Collapse sidebar</span>}
        </button>
      </div>
    </aside>
  );
}
```
The `theme` / `dark` / `logout` props are no longer used here; they move to `TopBar`. Keep `Dashboard.jsx` passing them or remove the props, both are fine. If you want the promo card from the reference, add it above the collapse row inside a `hidden xl:block` wrapper (only when `wide`).

---

## 11. `dashboard/TopBar.jsx` (new)

```jsx
'use client';
import { useEffect, useRef, useState } from 'react';
import { Search, Settings, Moon, Sun, LogOut, RefreshCw } from 'lucide-react';
import { logout } from '../../app/actions';
import ActivityNotifications from './ActivityNotifications';
import { btnIconSoft } from '../ui/Button';

export default function TopBar({ user, dark, theme, search, setSearch, showSearch, onNavigate, onCountsChange, onRefresh, action }) {
  const [menu, setMenu] = useState(false);
  const ref = useRef(null);
  useEffect(() => {
    if (!menu) return;
    const close = (e) => { if (!ref.current?.contains(e.target)) setMenu(false); };
    document.addEventListener('pointerdown', close);
    return () => document.removeEventListener('pointerdown', close);
  }, [menu]);
  const initials = String(user.name || 'U').split(' ').slice(0, 2).map((x) => x[0]).join('').toUpperCase();
  return (
    <header className="flex items-center gap-2 sm:gap-3 px-4 sm:px-6 lg:px-8 pt-4 sm:pt-5">
      <div className="relative flex-1 max-w-[420px]">
        {showSearch && (
          <>
            <Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-muted" />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Quick search"
              className="h-11 w-full rounded-xl bg-surface shadow-soft pl-11 pr-4 text-[13px] placeholder:text-muted outline-none focus:ring-4 focus:ring-primary/20" />
          </>
        )}
      </div>
      <div className="ml-auto flex items-center gap-2">
        <button type="button" title="Refresh" onClick={onRefresh} className={btnIconSoft}><RefreshCw size={16} /></button>
        <ActivityNotifications onNavigate={onNavigate} onCountsChange={onCountsChange} />
        <div ref={ref} className="relative">
          <button type="button" aria-label="Settings" onClick={() => setMenu(!menu)} className={btnIconSoft}><Settings size={17} /></button>
          {menu && (
            <div className="absolute right-0 top-full mt-2 w-48 rounded-2xl bg-surface shadow-float p-1.5 z-50">
              <button type="button" onClick={theme} className="w-full h-10 rounded-xl px-3 flex items-center gap-3 text-[13px] hover:bg-neutral/[0.05]">
                {dark ? <Sun size={16} /> : <Moon size={16} />} {dark ? 'Light mode' : 'Dark mode'}
              </button>
              <button type="button" onClick={async () => { await logout(); window.location.reload(); }} className="w-full h-10 rounded-xl px-3 flex items-center gap-3 text-[13px] text-danger hover:bg-neutral/[0.05]">
                <LogOut size={16} /> Log out
              </button>
            </div>
          )}
        </div>
        <div className="h-11 rounded-xl bg-surface shadow-soft pl-1.5 pr-1.5 lg:pr-4 flex items-center gap-3">
          <span className="h-8 w-8 rounded-full bg-primary text-on-primary text-[11px] font-semibold flex items-center justify-center">{initials}</span>
          <span className="hidden lg:block leading-tight">
            <span className="block text-[13px] font-medium">{user.name}</span>
            <span className="block text-[11px] text-muted">{user.email}</span>
          </span>
        </div>
        {action && <div className="hidden sm:block">{action}</div>}
      </div>
    </header>
  );
}
```
Mobile (< `sm`): search collapses to an icon (render the input only at `sm:` and show a `Search` icon button that focuses it, or simply put the search in the page card). Show the primary action as a fixed round button above the bottom nav: `fixed right-4 bottom-24 z-40 h-12 w-12 rounded-full bg-button-dark text-white shadow-float`.

---

## 12. `dashboard/MobileNavigation.jsx` (floating pill)

```jsx
'use client';
export default function MobileNavigation({ navigate, notificationCounts, tab, tabs }) {
  return (
    <nav className="md:hidden fixed bottom-3 inset-x-3 z-40 rounded-[22px] bg-surface/95 backdrop-blur shadow-float px-2 py-2 pb-[max(8px,env(safe-area-inset-bottom))] flex gap-1 overflow-x-auto [scrollbar-width:none]">
      {tabs.map(([id, label, Icon]) => {
        const active = tab === id;
        return (
          <button key={id} onClick={() => { navigate(id); window.scrollTo(0, 0); }}
            className={`relative shrink-0 h-11 rounded-2xl px-3 flex items-center gap-2 text-[12px] font-medium transition-colors ${active ? 'bg-button-dark text-white dark:text-on-primary' : 'text-muted'}`}>
            <Icon size={19} strokeWidth={1.75} />
            {active && <span className="whitespace-nowrap">{label}</span>}
            {!!notificationCounts[id] && (
              <span className="absolute -top-1 -right-0.5 min-w-4 h-4 px-1 rounded-full bg-primary text-on-primary text-[9px] font-bold flex items-center justify-center">
                {notificationCounts[id] > 20 ? '20+' : notificationCounts[id]}
              </span>
            )}
          </button>
        );
      })}
    </nav>
  );
}
```
Keep `main` bottom padding at `pb-28` on mobile so content is never hidden behind the pill.

---

## 13. `ActivityNotifications.jsx` class swaps (logic untouched)

| Element | Replace with |
|---|---|
| Bell button | `relative h-11 w-11 rounded-xl bg-surface shadow-soft flex items-center justify-center text-foreground/75` |
| Unread count | `absolute -top-1 -right-1 min-w-5 h-5 px-1.5 rounded-full bg-button-dark text-white dark:text-on-primary text-[10px] font-semibold flex items-center justify-center` |
| Popover | `absolute right-0 top-14 w-[min(360px,calc(100vw-24px))] max-h-[420px] overflow-y-auto rounded-2xl bg-surface shadow-float p-2` |
| Item | `w-full text-left rounded-xl p-3 mb-1 flex items-start gap-2 hover:bg-neutral/[0.05]` + unread: `bg-primary/10` |
| Unread dot | `mt-2 h-2.5 w-2.5 rounded-full bg-primary shrink-0` |

---

## 14. Products card (`ProductsSection.jsx`) class swaps

- Card: `rounded-card bg-surface shadow-soft overflow-hidden hover:shadow-float transition-shadow` (drop the border).
- Image button: `block w-[calc(100%-16px)] h-36 m-2 rounded-2xl bg-canvas flex items-center justify-center`; initials `text-4xl font-semibold text-foreground/15`.
- Category: `inline-flex rounded-full bg-primary/20 text-on-brand px-2.5 py-0.5 text-[11px] font-semibold`.
- Name: `text-left font-medium text-sm mt-2 line-clamp-1`; meta `text-[11px] text-muted mt-1`.
- Price: `text-base font-semibold tabular-nums`.
- "Details": `btnOutline` with `h-8 px-3 text-xs`; edit/delete: `btnGhostIcon` (delete adds `text-danger`).
- Stock indicator: render `<ProgressBar value={p.stock} max={maxStock} />` under the meta line, or a `Status`-style dot (`In stock` / `Out of stock`).

## 15. Cart (`DealerCart.jsx`) class swaps

- `control` (± buttons): `h-8 w-8 rounded-full bg-canvas hover:bg-neutral/[0.06] flex items-center justify-center disabled:opacity-40`.
- Quick-add tiles: `rounded-2xl bg-canvas p-4` (no border).
- Manual price input: `w-28 h-10 rounded-xl bg-canvas border px-3` with `border-transparent` normally and `border-danger` when invalid.
- Total row: `flex flex-wrap justify-between gap-3 border-t border-border pt-4 text-lg font-semibold`.
- "Place order" uses `Primary`; remove-item icon uses `btnGhostIcon text-danger`.
- Mobile (< `md`): render each cart line as a stacked block instead of a wide table row (name + price on top, controls below) or keep the horizontal scroll with a sticky first column.
