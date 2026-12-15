'use client';

import { ArrowLeft as ActionArrowLeft, ArrowRight as ActionArrowRight } from 'lucide-react';
import { Children, cloneElement, isValidElement } from 'react';

export function Card({ children, className = '' }) {
  return (
    <section
      className={`bg-surface rounded-card shadow-soft ${className}`}
    >
      {children}
    </section>
  );
}

export function Stat({ label, value, icon: Icon, sub, onClick }) {
  return (
    <div
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      onKeyDown={(e) => {
        if (onClick && (e.key === 'Enter' || e.key === ' ')) {
          e.preventDefault();
          onClick();
        }
      }}
      onClick={onClick}
      className={
        onClick
          ? 'cursor-pointer focus-visible:outline-2 focus-visible:outline-primary'
          : ''
      }
    >
      <Card className="p-5 sm:p-6">
        <div className="flex items-center gap-3 text-secondary dark:text-foreground/75 text-xs font-semibold">
          <span className="h-10 w-10 rounded-full bg-primary/15 dark:bg-primary/20 text-primary-text dark:text-primary-text flex items-center justify-center">
            <Icon size={19} />
          </span>
          {label}
        </div>
        <p className="font-display text-2xl sm:text-[29px] font-semibold tracking-tight mt-4">
          {value}
        </p>
        <p className="text-[11px] text-muted mt-1">{sub}</p>
      </Card>
    </div>
  );
}

export function SectionHeader({ title, subtitle, action }) {
  return (
    <div className="flex items-center justify-between gap-3 mb-5">
      <div>
        <h2 className="font-display font-semibold text-lg">{title}</h2>
        {subtitle && <p className="text-xs text-muted mt-1">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

export function DataTable({ headers, children, offset = 0 }) {
  return (
    <div className="rounded-xl border border-border overflow-x-auto max-w-full min-w-0">
      <table className="text-left text-xs w-max min-w-full table-auto whitespace-nowrap">
        <thead>
          <tr className="bg-neutral/[0.06] dark:bg-white/5">
            <th scope="col" className="px-4 py-3 font-semibold whitespace-nowrap">SL No.</th>
            {headers.map((h) => (
              <th key={h} className="px-4 py-3 font-semibold whitespace-nowrap">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-border/60 dark:divide-white/5">
          {Children.toArray(children).map((row, index) => isValidElement(row) && row.type === 'tr' ? cloneElement(row, {}, <><td className="px-4 py-3 whitespace-nowrap tabular-nums text-muted">{offset + index + 1}</td>{row.props.children}</>) : row)}
        </tbody>
      </table>
    </div>
  );
}

export function CustomerBadge({ record, onClick }) {
  return (
    <button
      type="button"
      onClick={() => onClick(record)}
      className="font-bold text-primary-text underline underline-offset-4 hover:text-primary-text"
      title="View customer details"
    >
      {record.customer_code || '—'}
    </button>
  );
}

export function Pagination({ page, total, size, onChange }) {
  const pages = Math.max(1, Math.ceil(total / size));
  if (pages <= 1) return null;

  return (
    <nav
      aria-label="Pagination"
      className="flex flex-wrap items-center justify-between gap-3 pt-5 text-xs"
    >
      <span className="text-muted">
        Showing {(page - 1) * size + 1}–{Math.min(page * size, total)} of{' '}
        {total}
      </span>
      <div className="flex items-center gap-2">
        <button
          type="button"
          disabled={page === 1}
          onClick={() => onChange(page - 1)}
          className="btn-secondary"
        ><ActionArrowLeft size={16}/>
          Previous
        </button>
        <span className="font-semibold">
          {page} / {pages}
        </span>
        <button
          type="button"
          disabled={page === pages}
          onClick={() => onChange(page + 1)}
          className="btn-secondary"
        ><ActionArrowRight size={16}/>
          Next
        </button>
      </div>
    </nav>
  );
}

export function TableControls({
  filter,
  setFilter,
  options,
  sort,
  setSort,
  sortOptions,
}) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      {!!options?.length && <select
        aria-label="Filter"
        value={filter}
        onChange={(e) => setFilter(e.target.value)}
        className="rounded-xl border border-border dark:border-white/10 bg-white dark:bg-control-dark px-3 py-2 text-xs"
      >
        {options.map((x) => (
          <option key={x} value={x}>
            {x === 'all' ? 'All' : ['unadjusted', 'Unadjusted credit'].includes(x) ? 'Credit' : x.replaceAll('_', ' ').replace(/^./, c => c.toUpperCase())}
          </option>
        ))}
      </select>}
      <select
        aria-label="Sort"
        value={sort}
        onChange={(e) => setSort(e.target.value)}
        className="rounded-xl border border-border dark:border-white/10 bg-white dark:bg-control-dark px-3 py-2 text-xs"
      >
        {sortOptions.map(([value, label]) => (
          <option key={value} value={value}>
            {label}
          </option>
        ))}
      </select>
    </div>
  );
}

export const td = 'px-4 py-3 text-xs align-middle whitespace-nowrap';
