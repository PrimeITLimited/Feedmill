'use client';
export function Status({ value }) {
  const colors = {
    paid: 'bg-positive/15 text-positive',
    partial: 'bg-warning/15 text-warning',
    unpaid: 'bg-neutral/5 text-secondary',
    delivered: 'bg-delivery/15 text-delivery',
    active:
      'bg-success/15 text-success dark:bg-success/15 dark:text-success',
    completed:
      'bg-success/15 text-success dark:bg-success/15 dark:text-success',
    approved:
      'bg-info/15 text-info dark:bg-info/15 dark:text-info',
    pending:
      'bg-warning/15 text-warning dark:bg-warning/15 dark:text-warning',
    inactive: 'bg-danger/15 text-danger dark:bg-danger/15 dark:text-danger',
    rejected: 'bg-danger/15 text-danger dark:bg-danger/15 dark:text-danger',
    cancelled: 'bg-neutral/5 text-secondary dark:bg-white/10 dark:text-foreground/75',
  };
  return (
    <span
      className={`inline-flex rounded-full px-3 py-1 text-[11px] font-bold capitalize ${colors[value] || colors.pending}`}
    >
      {String(value||'').replaceAll('_',' ')}
    </span>
  );
}
