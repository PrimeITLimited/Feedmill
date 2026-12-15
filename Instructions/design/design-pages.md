# design-pages.md — Page-by-page layout specs

Companion to `design.md` and `design-components.md`. This file says exactly how every real screen in Feedmill should be composed, using the actual tab ids, components and data fields found in the project.

## 0. Facts about the project's screens

Tabs (from `Dashboard.jsx`):

| Role | Tab ids (in order) |
|---|---|
| Admin / moderator | `overview`, `users` (Customers), `products`, `orders`, `deliveries`, `invoices`, `payments`, `ledger` (Customer ledger), `profile` |
| Dealer / mill | `overview`, `products` (Browse), `cart`, `orders` (My orders), `invoices`, `payments`, `ledger` (My balance), `refunds`, `profile` |

- Each tab is also a route (`app/[section]/page.jsx`); `navigate()` pushes the URL. Do not change routing.
- Finance tabs (`deliveries`, `invoices`, `payments`, `ledger`, `refunds`) render `CoreFinance.jsx` → `RecordsTable.jsx`, `Panel`, `List`. Orders, users, products, history render through `Dashboard.jsx` sections inside one `Card`.
- `data.stats` keys in use: `customers`, `orders`, `pending`, `delivered`, `sales`, `due`, `advance`, `received`. Other data: `data.orders`, `data.payments`, `data.products`, `data.users`, `data.user`.
- Money is stored in cents and formatted by `money()` (৳, `en-BD`). Keep it.

Sidebar grouping (corrects the draft in `design.md` §4.2): group **Finance** = `deliveries`, `invoices`, `payments`, `ledger`, `refunds` (only the ones present for that role). Everything else is a top-level item; `profile` sits below a divider.

Do not invent numbers. Trend lines (↗ 5.1% from last month) only appear if computed from real data; otherwise show the existing `sub` caption.

---

## 1. Common page frame

```
TopBar (search · refresh · bell · settings · user chip · primary action)
Page heading (title 22/26px + gray subtitle)
Content
```
- Page heading: `mt-5 mb-5`. Title `text-[22px] sm:text-[26px] font-semibold tracking-tight`; subtitle `text-xs sm:text-sm text-muted mt-1.5`.
- Content width: `max-w-[1600px] mx-auto`, horizontal padding `px-4 sm:px-6 lg:px-8`, bottom `pb-28 md:pb-10`.
- Section gap: `space-y-4 lg:space-y-5`.
- The `Add user` / `Add product` action lives in `TopBar` (`action` prop). Show it only for the same conditions as today (`superAdmin` on `overview`/`users`; `admin` on `products`).
- The top-bar search is bound to the existing `search` state and shown only on tabs that already have the in-card search (`users`, `products`, `orders`, `payments`). On other tabs `showSearch={false}`. Remove the duplicate in-card search input once the top bar one works.

---

## 2. Overview

### 2.1 Admin overview
Desktop ≥1280 (`xl:grid-cols-[minmax(0,1fr)_320px]`):

**Main column**
1. **Hero row** `grid lg:grid-cols-[minmax(0,1fr)_240px] gap-5`:
   - Chart card (`Card p-5 sm:p-6`): top-left hero number = total paid in last 7 days (sum of `paid` in the chart rows; compute in `OverviewSection` from `data.payments`), caption "Balance overview"; top-right segmented/period pill ("7d" static label is fine). Body = `BalanceChart`.
   - KPI stack (`Card p-5 sm:p-6 divide-y divide-border`, 3 blocks): *Sales invoiced* (`stats.sales`), *Total due* (`stats.due`, clickable → `navigate('orders','due')`), *Stock units* (`totalAvailable`). Use `Stat` content without its own card (add `bare` styling: pass `className` or render inner markup) so the three share one card like the reference "Total income / expenses / saved" column.
2. **Second row** `grid md:grid-cols-2 gap-5`:
   - *Collection progress* card: title "Collection progress", sub "Recipient accounts" style caption → "Paid vs invoiced". `ProgressBar value={stats.received ?? stats.sales - stats.due} max={stats.sales}`, left label = paid amount, right label = invoiced amount (muted). If `sales` is 0 show `Empty`.
   - *Outstanding balances* tip card (reference "Optimize your budget"): title "Follow up on outstanding balances", one-line text with count of orders with due > 0 (computed via `paymentDue`), "View all due ›" link → `navigate('orders','due')`. Decorative element: small cluster of 6 rounded squares in lime/orange tints, `hidden sm:grid` (pure CSS, no image).
3. **Third row** `grid md:grid-cols-2 2xl:grid-cols-3 gap-5`:
   - *Orders by status*: `SegmentBar` of order counts by status; header pill shows "All time".
   - *Collection rate*: `Gauge percent={sales ? (received/sales)*100 : 0}` with caption "of invoiced amount collected", footnote "Based on aggregated transaction metrics".
   - *Top customers by due* (or *Low stock products* if more useful): 3–4 rows with name, `ProgressBar`, amount right. Source: `data.users` + `data.orders` due, or `data.products` sorted by `stock` ascending. Pick one and keep it.
4. **Recent orders** card (existing table, restyled): full width, `DataTable` columns unchanged (Order, Customer, Total Weight, Total, Paid, Due, Status), "View all ›" link top-right. On `2xl` this may sit beside *Top customers*; otherwise full width.

**Right rail (`aside`, 320px, `space-y-5`)**
1. *Account* card: `AccountCard` (admin's own code/name/status) + `QuickActions`: Add user (superAdmin), Add product, Orders, Payments (4 items, `navigate`/`setModal`).
2. *Recent customers* (`Card`): avatar row of up to 6 newest `data.users` (initials tiles) with first name beneath; click opens `userDetails` modal. Header "Quick view".
3. *Recent payments* (`Card`): `TxRow` list, 6 newest of `data.payments` (title = customer code, sub = date, amount with `+`, status "Completed").

Tablet 768–1279: no rail. Order: hero row → KPI (becomes a 3-column card row beneath chart) → second row → third row → rail cards in a `md:grid-cols-2` grid → recent orders.
Mobile: all single column. KPI stack becomes three separate compact cards in `grid-cols-2` (third spans 2).

### 2.2 Dealer / mill overview
Same frame with these replacements:
- Hero number = *Total paid* (`stats.received`); KPI stack = *Total paid*, *Total due*, *Unadjusted money* (`stats.advance`).
- Chart title "My daily purchases vs payments".
- `DealerAccountSummary`: the lime `AccountCard` goes in the right rail; the detail `dl` (customer ID, username, email, phone, address, member since, status) renders as a normal white `Card` below the hero row on desktop and as the first card on mobile. Keep the "Edit profile" link.
- Quick actions: New order (→ `navigate('cart')`), Payments, Invoices, Profile.
- "Orders with outstanding balances" stays as a full-width table card with "View all due".
- Hide *Recent customers*.
- Stats currently shown as six tiles (My orders, Orders delivered, Pending orders, Unadjusted money, Total paid, Total due): keep those that are not in the KPI stack as a compact `grid grid-cols-2 xl:grid-cols-3 gap-4` of `Stat` cards (with `Icon` retained) under the hero row.

---

## 3. Customers (`users`, admin only)
- One `Card p-4 sm:p-6`: heading row "Customer list" + `TableControls` (filter: all / active / inactive; sort) on the right.
- Filter as pill chips *instead of* a select when ≤4 options: `All · Active · Inactive` using the chip style in `design.md` §7.18 (still bound to `filter`).
- Table (`UsersSection`): columns unchanged. Customer ID = underlined text button (not lime). Name `font-medium`. Email/phone/address `text-secondary`; address `max-w-[220px] truncate`. Joined date `text-[11px] text-muted` under nothing (single line). Status = dot status. Actions = `btnGhostIcon` pencil / `btnGhostIcon text-danger` trash.
- Mobile: horizontal scroll, sticky first column (Customer ID). Hide Address column below `lg` if desired using `hidden lg:table-cell` on both `th` and `td`.

## 4. Products (`products`)
- **Admin:** one `Card` with heading "Product catalog", pill filters (category chips scroll horizontally on mobile, plus `In stock` / `Out of stock`), sort pill, then the product grid from `design-components.md` §14.
- **Dealer (Browse):** the existing `DealerCart mode="browse"` card at the top ("Quick add to cart", link with cart count and total), restyled tiles; below it the same product grid. On mobile the cart summary becomes a sticky pill above the bottom nav (`fixed bottom-24 inset-x-4`, black, white text: "Cart (3) · ৳12,500 ›").
- Pagination page size stays 8; grid `grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4`.

## 5. Cart (`cart`, dealer)
- Left (`lg:grid-cols-[minmax(0,1fr)_340px]`): cart lines card. Right: *Order summary* card (sticky `lg:sticky lg:top-6`): item count, total weight (`formatKg`), manual price note, total in `text-2xl font-semibold`, black full-width `Primary` "Place order", validation error text below.
- Below `lg`: summary card follows the lines; place-order button is full width.
- Lines (see `design-components.md` §15). On mobile prefer stacked line items: product name + price, then `BagControl` and manual price, then line total right-aligned.

## 6. Orders (`orders`)
- One card, heading "Order management" (admin) / "My orders" (dealer), filter chips: `All · Due · Pending · Approved · Delivered · Rejected · Cancelled · Completed` (scrollable row, active chip black), sort pill, optional search from the top bar.
- Table columns unchanged (Order ID, Customer ID for admin, Date, Time, Items, Total Weight, Total, Paid, Due, Status, Actions). Order ID is an underlined link. Money columns right-aligned `tabular-nums`; **Due** `text-warning font-medium` when > 0, otherwise `text-muted`. `DualStatus` for the status cell.
- Actions column (approve/reject/etc. buttons from `OrdersSection`): small pills `h-8 px-3 text-xs rounded-full` — positive action black (`bg-button-dark text-white`), negative action outline with `text-danger`. Keep the same handlers and labels.
- Row click behavior stays as is (items button opens `orderDetails`).
- Mobile: scroll + sticky Order ID column.

## 7. Deliveries / Invoices / Payments / Ledger / Refunds (finance routes)
All use `RecordsTable` or `CoreFinance` / `Operations` panels.

**Panel** (`OperationUI.Panel`, `FinancePrimitives.Panel`): `Card`-styled (`rounded-card bg-surface shadow-soft p-5 sm:p-6`), title `text-base sm:text-lg font-medium`, description `text-xs text-muted mt-1 mb-4`. Remove borders.

**`RecordsTable`**: header row = title + description left; on the right a search input (pill/`field` style) and a status filter pill. Table per `design.md` §7.5. Row action buttons (Dispatch, Prepare invoice, Record payment, Refund): `primary` small variant `h-8 px-3 text-xs`; destructive/secondary use `secondary` small variant.

**Ledger tiles** (the `grid grid-cols-2 lg:grid-cols-4` of `bg-surface rounded-2xl p-4` in `CoreFinance.jsx` and `Amount` in `Operations.jsx`): turn into `Stat`-like blocks — caption `text-xs text-secondary`, value `text-xl sm:text-2xl font-semibold tabular-nums`, `rounded-card` on `bg-surface`, `p-5`. Accent value (Invoice due) uses `text-warning`. On mobile keep 2 columns.

**Payments (admin)**: two stacked cards — *Record customer payment* (`CustomerPaymentTable`) then *Payment receipts*. Receipts list rows follow the compact transaction pattern when narrow: customer code + date left, `+৳amount` right in `text-success`, method as `text-[11px] text-muted`.

**Refunds**: `Status`-style dots for refund status (`pending` warning, `accepted` info, `declined` danger, `settled/processed` success). Inline actions ("Accept", "Keep as advance", "Confirm returned") use small pills; on mobile they wrap onto their own line (`flex flex-wrap gap-2`).

**Reports/inventory** (`Operations.jsx`): the two-column report layout (`2xl:grid-cols-2`) keeps its structure; report selectors become pill selects.

**Modals** (payment, dispatch, cancel, refund, settle, propose): use the shared `Modal` (bottom sheet on mobile). Inside: `Amount` tiles become `rounded-2xl bg-canvas p-3.5` blocks in a `grid-cols-2 gap-3`; labels `text-xs font-medium text-secondary`; the submit button `primary` full width (`w-full`) on mobile, auto width on `sm:`; secondary/cancel sits left of it on `sm:` and below on mobile. Dispatch line rows: `rounded-2xl bg-canvas p-3.5` (no border) with quantity stepper (round ± buttons).

## 8. Purchase history (`HistorySection`, if reachable)
Same as Orders table: Order (`#id`), Items (underlined button), Total Weight, Total, Date, Status. No filters other than pagination.

## 9. Profile
- `lg:grid-cols-[320px_minmax(0,1fr)] gap-5 max-w-5xl`.
- Left card: `AccountCard` + a name/email/phone summary and the theme switch row (`Light` / `Dark` as a segmented toggle bound to `theme`).
- Right card: `SectionHeader` "Edit profile" + `ProfileForm` in `grid sm:grid-cols-2 gap-4`; password fields `sm:col-span-2`; save button `Primary`.
- Mobile: stacked, account card first.

## 10. Forms inside modals (`UserForm`, `ProductForm`, `PaymentForm`, `QuantityForm`)
- `grid gap-4 sm:grid-cols-2`; long fields (address, description, notes) `sm:col-span-2`.
- Group related inputs with a small title (`text-sm font-medium`) and a hairline top divider.
- Footer: `flex flex-col-reverse sm:flex-row sm:justify-end gap-2 pt-4`; on mobile make it `sticky bottom-0 bg-surface pb-1` so the submit is always reachable.
- Inline validation / API errors: `rounded-2xl bg-danger/10 text-danger text-xs p-3` above the footer.
- `ProductDetails` modal: image placeholder block on top (`rounded-2xl bg-canvas h-40`), details as a 2-column `dl`, price large, stock as `ProgressBar`.

## 11. Login
- Card shell `rounded-shell`, `p-2`; left panel `hero-card rounded-[24px]`, text `#111`, secondary `text-black/60`; tagline unchanged. Logo image stays but cap to `w-40 sm:w-56` and remove the odd `pl-45` / `w-32 sm:w-80` classes (they are not valid Tailwind utilities for padding; use `mt-6`).
- Right: icon tile `h-11 w-11 rounded-2xl bg-button-dark text-white`; inputs per `Field` style (white page, gray fields); submit = black full-width pill with arrow icon; "Forgot password" link `text-foreground underline underline-offset-4`.
- Mobile: left panel `min-h-[140px] p-6`, hide the logo and the bottom tag row; form padding `px-6 py-8`.

## 12. Notifications popover
See `design-components.md` §13. On mobile it becomes a full-width sheet under the top bar: `fixed inset-x-3 top-[72px]` with the same styling.

---

## 13. Responsive summary per page

| Page | Mobile (<768) | Tablet (768–1279) | Desktop (≥1280) |
|---|---|---|---|
| Overview | 1 column, KPI 2-up, chart h-44 | 1–2 columns, no rail | main + 320px rail |
| Customers / Orders / finance tables | card + horizontal scroll, sticky first col, chips scroll | same, wider | full table |
| Products | 1–2 col grid, sticky cart pill | 2–3 col | 3–4 col |
| Cart | stacked, sticky total | stacked | lines + sticky summary |
| Profile | stacked | stacked | 320px + form |
| Modals | bottom sheet | centered | centered |
| Login | banner + form | split | split |

No page may produce horizontal body scroll at 360px width. Test with Chrome devtools at 360, 390, 768, 1024, 1280, 1536.
