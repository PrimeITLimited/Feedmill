'use client';
import { X } from 'lucide-react';
export const money = (cents) =>
  '৳' +
  ((cents || 0) / 100).toLocaleString('en-BD', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
/**
 * Format a MongoDB/legacy date safely. Imported users may not have created_at.
 * Supports ISO strings, SQLite-style timestamps, Date objects and epoch values.
 */
export function date(value) {
  if (value == null || value === '') return '—';
  let parsed;
  if (value instanceof Date || typeof value === 'number') {
    parsed = new Date(value);
  } else if (typeof value === 'string') {
    const normalized = value.trim();
    if (!normalized) return '—';
    const iso = normalized.replace(' ', 'T');
    const hasTimezone = /(?:Z|[+-]\d{2}:?\d{2})$/i.test(iso);
    parsed = new Date(hasTimezone ? iso : `${iso}Z`);
  } else {
    return '—';
  }
  if (Number.isNaN(parsed.getTime())) return '—';
  return parsed.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });
}
export function Modal({ title, onClose, children, wide = false }) {
  return (
    <div
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] flex items-center justify-center p-3 sm:p-5"
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={`w-full ${wide ? 'max-w-2xl' : 'max-w-lg'} max-h-[90vh] overflow-y-auto bg-white dark:bg-[#25262d] rounded-2xl shadow-2xl p-5 sm:p-7`}
      >
        <div className="flex justify-between items-center mb-6">
          <h3 className="font-display font-semibold text-xl">{title}</h3>
          <button
            aria-label="Close dialog"
            onClick={onClose}
            className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-white/10"
          >
            <X size={18} />
          </button>
        </div>
        {children}
      </section>
    </div>
  );
}
export function Field({ label, ...props }) {
  return (
    <label className="block text-xs font-bold text-gray-600 dark:text-gray-300">
      {label}
      <input
        {...props}
        className="mt-2 w-full h-11 rounded-lg border border-gray-200 dark:border-white/10 bg-transparent px-3 text-sm font-medium outline-none focus:ring-2 focus:ring-accent-500"
      />
    </label>
  );
}
export function SelectField({ label, options, ...props }) {
  return (
    <label className="block text-xs font-bold text-gray-600 dark:text-gray-300">
      {label}
      <select
        {...props}
        className="mt-2 w-full h-11 rounded-lg border border-gray-200 dark:border-white/10 bg-white dark:bg-[#25262d] px-3 text-sm outline-none focus:ring-2 focus:ring-accent-500"
      >
        {options.map((o) => (
          <option key={o.value ?? o} value={o.value ?? o}>
            {o.label ?? o}
          </option>
        ))}
      </select>
    </label>
  );
}
export function Primary({ children, ...props }) {
  return (
    <button
      {...props}
      className="rounded-full bg-[#242529] hover:bg-accent-600 dark:bg-accent-600 dark:hover:bg-accent-700 text-white px-5 py-2.5 text-xs font-bold disabled:opacity-50 transition-colors flex items-center justify-center gap-2"
    >
      {children}
    </button>
  );
}
export function Status({ value }) {
  const colors = {
    paid: 'bg-emerald-100 text-emerald-700',
    partial: 'bg-amber-100 text-amber-700',
    unpaid: 'bg-gray-100 text-gray-600',
    delivered: 'bg-teal-100 text-teal-700',
    active:
      'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300',
    completed:
      'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300',
    approved:
      'bg-indigo-100 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-300',
    pending:
      'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300',
    inactive: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300',
    rejected: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300',
    cancelled: 'bg-gray-100 text-gray-600 dark:bg-white/10 dark:text-gray-300',
  };
  return (
    <span
      className={`inline-flex rounded-full px-3 py-1 text-[11px] font-bold capitalize ${colors[value] || colors.pending}`}
    >
      {value}
    </span>
  );
}
export function Empty({ message = 'Nothing to show yet.' }) {
  return (
    <div className="py-14 text-center text-sm text-gray-400">{message}</div>
  );
}
