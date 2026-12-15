'use client';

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
export function dateTime(value) {
  if (value == null || value === '') return '—';
  const parsed = value instanceof Date ? value : new Date(typeof value === 'string' && /^\d{4}-\d{2}-\d{2} \d/.test(value) ? value.replace(' ', 'T') + 'Z' : value);
  if (Number.isNaN(parsed.getTime())) return '—';
  return new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric', hour: 'numeric', minute: '2-digit', hour12: true, timeZone: 'Asia/Dhaka' }).format(parsed);
}
export function date(value) { return dateTime(value); }

export { Modal } from './Modal';
export { Field, SelectField } from './Fields';
export { Primary, btnOutline, btnGhostIcon, btnIconSoft } from './Button';
export { Status } from './Status';
export { Empty } from './Empty';
