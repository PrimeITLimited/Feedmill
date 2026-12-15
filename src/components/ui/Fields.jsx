'use client';
export function Field({ label, ...props }) {
  return (
    <label className="block text-xs font-bold text-secondary dark:text-foreground/75">
      {label}
      <input
        {...props}
        className="mt-2 w-full h-11 rounded-lg border border-border dark:border-white/10 bg-transparent px-3 text-sm font-medium outline-none focus:ring-2 focus:ring-primary"
      />
    </label>
  );
}

export function SelectField({ label, options, ...props }) {
  return (
    <label className="block text-xs font-bold text-secondary dark:text-foreground/75">
      {label}
      <select
        {...props}
        className="mt-2 w-full h-11 rounded-lg border border-border dark:border-white/10 bg-white dark:bg-dialog-dark px-3 text-sm outline-none focus:ring-2 focus:ring-primary"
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
