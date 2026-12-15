'use client';
export const btnPrimary = 'btn-primary';
export const btnSecondary = 'btn-secondary';
export const btnOutline = 'btn-secondary';
export function Primary({ children, className = '', ...props }) {
  return <button {...props} className={`${btnPrimary} ${className}`}>{children}</button>;
}
export function Secondary({ children, className = '', ...props }) {
  return <button {...props} className={`${btnOutline} ${className}`}>{children}</button>;
}
export const btnGhostIcon = 'h-8 w-8 rounded-full inline-flex items-center justify-center text-secondary hover:bg-neutral/[0.06] hover:text-foreground transition-colors';
export const btnIconSoft = 'h-11 w-11 rounded-xl bg-surface shadow-soft inline-flex items-center justify-center text-foreground hover:bg-subtle transition-colors';
