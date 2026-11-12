# Millboard — Dealer Management System

Next.js App Router + JSX + Tailwind CSS + SQLite. One login screen and one role-aware dashboard; dialogs handle details and edits.

## Setup

1. Use **Node.js 22.13+** (including Node.js 26). SQLite uses built-in `node:sqlite`; no native addon compilation or extra system packages needed.
2. Run `npm install`.
3. Edit the included `.env.local` and replace `SESSION_SECRET` with a secure random value before production use.
4. Run `npm run seed` (creates SQLite database, 20 demo products, 7 accounts).
5. Run `npm run dev`, then visit `http://localhost:3000`.

Admin: `admin@gmail.com` / `12345678`.
Dealers: `one@mail.com`, `two@mail.com`, `three@mail.com`, `four@mail.com`, `five@mail.com`, `six@mail.com` — all password `12345678`.

**Important:** Demo credentials are insecure and should be replaced before real deployment. SQLite requires a persistent writable filesystem; do not deploy the database file to an ephemeral serverless environment. Back up `data/millboard.sqlite` using SQLite's backup mechanism. The database is not included in this ZIP: `npm run seed` generates it.

## Workflow

- Dealer places order → stock is reserved immediately in a SQLite transaction; order is pending.
- Admin approves → dealer can pay. Admin rejects → reserved stock is returned.
- Dealer can edit quantity or cancel while pending → stock reconciles atomically.
- Dealer chooses payment method and enters reference → demo payment is recorded and order becomes completed.
- Payment is a **simulation**, not a gateway; no actual funds are moved or verified.
- Product removal and user removal deactivate records, preserving historical transactions.
- Stock adjustments, reservations and releases are recorded in `stock_movements`.

## Architecture

- `app/page.jsx`: server-rendered login/dashboard switch.
- `app/actions.js`: authenticated server actions and transactional business logic.
- `lib/db.js`: SQLite schema and singleton connection.
- `lib/auth.js`: signed HTTP-only session cookies and authorization.
- `lib/queries.js`: scoped dashboard queries.
- `components/Dashboard.jsx`: role-aware dashboard, tables, tabs and modal orchestration.
- `components/Forms.jsx`: reusable user/product/order/payment forms.
- `components/UI.jsx`: shared dialog and form primitives.
- `scripts/seed.cjs`: idempotent starter records.

## Notes

The UI uses Manrope and Sora through `next/font/google`, requiring font access during the first build. A production launch needs a password-reset process, session-secret rotation policy, backups, deployment hardening and a real payment provider. There are no separate signup, product-detail or checkout pages.

## SQLite compatibility fix

Uses Node.js built-in `node:sqlite` instead of `better-sqlite3`. This avoids missing native addon binaries on Node.js 26. When replacing an existing project, remove the old `node_modules` and lockfile before running `npm install`. No Node version change or C++ build tools are needed.


## Fix for Next.js Server/Client serialization errors

The `lib/sqlite.js` adapter converts SQLite query rows into plain JavaScript objects. This resolves the Next.js error `Only plain objects ... can be passed to Client Components from Server Components` for dashboard data, products, and user rows. No database reset is required.


## Update: IDs, profile, filters and floating navigation

- Existing dealer accounts receive stable `DLR-001`-style IDs, and orders receive `ORDER-0000000001`-style IDs. The database automatically migrates when opened; existing records remain intact.
- Admin login is now `admin@mail.com` (password remains `12345678` for demo). Existing admin emails are migrated automatically.
- User management includes ID, name, email, phone, address, joined date and status, with ID search, filters and sorting.
- Product browsing, orders and payments support filtering and sorting; order/payment customer IDs show customer details on hover or tap.
- Admin and dealers can edit their own profile and password from the Profile tab. Password changes require the current password.
- The top navigation bar has been removed. Desktop navigation is a floating island-style sidebar; mobile uses bottom navigation.
- Demo stock reservations, cancellations and payments remain unchanged.


### Login troubleshooting

After importing users from MongoDB Compass, run `npm run seed` to assign missing internal numeric IDs without replacing existing passwords. Use the password associated with the imported account (the seed does not reset it). For local HTTP development, set `COOKIE_SECURE=false` in `.env.local` and restart `npm run dev`. The session uses the MongoDB document `_id` to identify accounts reliably. Check that `MONGODB_DB` matches the database you imported into (database names are case-sensitive).


## User-management crash fix

The date formatter now accepts missing/invalid `created_at` values, MongoDB Date
objects, ISO timestamps and legacy SQL-style timestamps. Missing join dates
display `—` rather than crashing the entire dashboard. Existing imported
accounts are not modified just to populate a join date.

The desktop sidebar now has a 12px corner radius. The supplied `.env.local`
uses the requested local standalone MongoDB URI. **Order and payment writes
still require a replica set**, because they use multi-document transactions.


## Standalone MongoDB support

With the provided `.env.local` (`mongodb://127.0.0.1:27017`), the app runs without requiring a replica set. Orders reserve stock with conditional updates; failed order creation attempts compensating cleanup. Payment verification conditionally updates the balance and records a separate payment document, with compensating cleanup on failure. **These compensations are not equivalent to MongoDB multi-document atomic transactions**, especially if the server crashes mid-operation. For production, use a replica set and run `npm run check:db` regularly.


## Dashboard counting rules

- **Total customers** counts users with roles `dealer` or `mill` only.
- **Stock categories** counts distinct pairs of `category_group` and `type_species` (falling back to `category` and `species`), so Poultry & Cattle with several species is not incorrectly counted as one type.
- Dealer and mill overviews do not show stock-unit or category summary cards. Staff can view stock totals in their overview.
- `components/Dashboard.jsx`, `Forms.jsx`, `UI.jsx`, and `Login.jsx` are formatted with readable JSX line breaks.

## Dashboard navigation and list behavior

- Authenticated users land on `/dashboard`. Other sections use `/users`, `/products`, `/orders`, `/payments`, `/profile`, and role-specific `/stats` or `/history`.
- Staff can access customer management; dealers and mills cannot access staff-only routes.
- Customer **Total purchases** displays actual recorded payments, not unpaid order value.
- Due-list order codes open their order details. Order/payment customer codes open a customer details modal.
- Product browse shows 8 records per page; other lists show 10 per page. Unpaid orders and payments associated with unpaid orders are shown first.
- The order modal displays a live estimated price based on selected bag quantity.

The local standalone MongoDB configuration in `.env.local` remains unchanged. Existing application behavior outside the requested changes was retained.


Paste these on .env.local
MONGODB_URI=mongodb://127.0.0.1:27017
MONGODB_DB=FeedMill
SESSION_SECRET=replace-with-at-least-32-random-characters

# For local HTTP testing, use false. Production HTTPS should use true.
COOKIE_SECURE=false

