'use client';
export function Empty({ message = 'Nothing to show yet.' }) {
  return (
    <div className="py-14 text-center text-sm text-muted">{message}</div>
  );
}
