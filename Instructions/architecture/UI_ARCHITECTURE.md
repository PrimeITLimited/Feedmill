# UI architecture

The refactor keeps the existing Next.js routes, MongoDB models, server actions and accounting logic. Dashboard.jsx remains the controller for shared state, filters, navigation and actions. Section components receive data and callbacks through props; they do not fetch or mutate data independently unless that was already part of their original behavior.

## Where to edit

- `src/app/globals.css`: color tokens, dark-mode overrides and shared shadow.
- `tailwind.config.js`: maps tokens to Tailwind utilities with opacity support.
- `src/components/ui/`: shared modal, fields, primary button, status and empty state. `UI.jsx` retains existing imports and formatting helpers.
- `src/components/dashboard/`: navigation, overview, customer summary, customer/product/order/history/profile sections, modal contents, chart and shared dashboard primitives.
- `src/components/forms/`: individual user, product, payment, quantity and profile forms; `Forms.jsx` remains the compatibility export.
- `src/components/operations/`: finance controller, finance modal and payment/refund/dispatch content, record tables and operational primitives.

## Theme examples

`bg-primary`, `text-primary`, `bg-primary/20`, `bg-surface`, `bg-canvas`, `text-foreground`, `text-secondary`, `text-muted`, `text-danger`, `bg-success/15`.

The surface, canvas and foreground tokens change automatically under `.dark`. Other dark-specific utility variants preserve the existing visual appearance. All palette values use hex CSS variables without numbered shades. Opacity utilities use CSS color-mix through Tailwind 3; modern browsers are required. The palette is centralized in CSS; Tailwind's configuration contains mappings, not duplicated color values. Layout dimensions and component-specific spacing remain in the JSX to preserve existing design.

## Verification

Run `npm ci`, `npm test`, `npm run build` and `npm run dev`. Test staff and dealer workflows with your existing MongoDB replica set. The refactor does not require a database reset. The original `.env.local` is included as requested; keep it private.
