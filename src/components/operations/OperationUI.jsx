
import { Children, cloneElement, isValidElement } from 'react';
export const money = (v) =>
  `৳${((v || 0) / 100).toLocaleString('en-BD', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
export const field =
  'w-full min-w-0 rounded-xl border border-border dark:border-white/15 bg-white dark:bg-dialog-dark px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-primary';
export const primary =
  'btn-primary';
export const secondary =
  'btn-secondary';
export const card =
  'rounded-[18px] border border-border/60 dark:border-white/10 bg-surface p-4 sm:p-6 shadow-sm';
export { dateTime as date } from '../ui/UI';
export function Amount({ label, value, accent = false }) {
  return (
    <div className="rounded-xl bg-neutral/[0.025] dark:bg-white/5 p-3">
      <div className="text-xs text-secondary dark:text-muted">{label}</div>
      <div
        className={`text-lg font-bold mt-1 ${accent ? 'text-primary-text' : ''}`}
      >
        {money(value)}
      </div>
    </div>
  );
}
export function Empty({ children }) {
  return (
    <div className="rounded-xl border border-dashed border-border dark:border-white/15 p-8 text-center text-sm text-secondary">
      {children}
    </div>
  );
}
export function Badge({ children }) {
  return (
    <span className="inline-flex rounded-full bg-primary/15 dark:bg-primary/15 text-primary-text dark:text-primary-text px-2.5 py-1 text-xs font-semibold capitalize">
      {children}
    </span>
  );
}
export function Panel({ title, description, children }) {
  return (
    <section className={card}>
      <div className="mb-4">
        <h2 className="text-base font-bold">{title}</h2>
        {description && (
          <p className="text-xs text-secondary mt-1">{description}</p>
        )}
      </div>
      {children}
    </section>
  );
}
export function Table({ headings, rows, empty }) {
  return rows.length ? (
    <div className="overflow-x-auto min-w-0 max-w-full">
      <table className="text-sm text-left w-max min-w-full table-auto whitespace-nowrap">
        <thead>
          <tr className="border-b border-border/60 dark:border-white/10 text-xs text-secondary">
            <th scope="col" className="px-4 py-3 font-semibold whitespace-nowrap">SL No.</th>{headings.map((h) => (
              <th className="py-3 pr-4 whitespace-nowrap" key={h}>
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>{Children.toArray(rows).map((row,index)=>isValidElement(row)&&row.type==='tr'?cloneElement(row,{},<><td className="px-4 py-3 whitespace-nowrap tabular-nums text-muted">{index + 1}</td>{row.props.children}</>):row)}</tbody>
      </table>
    </div>
  ) : (
    <Empty>{empty || 'No records yet.'}</Empty>
  );
}
export const cell =
  'px-4 py-3 border-b border-border/60 dark:border-white/10 whitespace-nowrap';
