# Feedmill — Design Instructions (ACRU reference)

Goal: restyle the existing Next.js + Tailwind 3 project so it looks like the ACRU fintech dashboard reference: a light, airy, card-based bento UI with a lime accent, near-black actions, big rounded corners and soft shadows.

**Rules for the implementer**
- Do not change data fetching, server actions, routes or business logic. Only change markup, classNames, tokens and layout.
- Keep the token system (`globals.css` variables mapped in `tailwind.config.js`). Change values first, then components.
- Mark: **[REF]** = visible in the reference. **[EXT]** = extended from the reference for components it does not show.
- Hex values are estimated from the image. Tweak freely, but keep them in `globals.css` only.

---

## 1. Current project snapshot (what we are changing)

| Area | Today | Target |
|---|---|---|
| Fonts | Manrope (`font-sans`) + Sora (`font-display`) via `next/font` in `layout.jsx` | One clean geometric sans (Inter) for both |
| Primary | Indigo `#4447D9`, blue/indigo gradient on Login | Lime `#9AD33F` family; primary buttons are near-black |
| Sidebar | Floating 72px icon rail, `fixed top-5 left-5`, `DesktopSidebar.jsx` | Full 248px sidebar with icon + label inside a big rounded app shell |
| Header | Page title + bell + actions, inline in `Dashboard.jsx` | Top bar: search, bell, settings/theme, user chip, primary action |
| Cards | `Card` = `bg-surface rounded-[20px] shadow-soft` | `rounded-[24px]`, no border, lighter shadow, more padding |
| Stats | Icon chip + label + value (`Stat`) | Label, big number, trend line with colored arrow **[REF]** |
| Chart | CSS bars, emoji legend, violet/green (`BalanceChart.jsx`) | Ghost gray bars, active day lime with tooltip **[REF]** |
| Tables | `DataTable` with tinted header row, `min-w-[600px]` | Hairline rows, small gray header, no tint **[REF transaction list]** |
| Status | Tinted pill badges (`Status.jsx`) | Dot + colored text (Completed / Declined style) **[REF]** |
| Modal | `rounded-2xl`, centered | `rounded-[28px]`, bottom-sheet on mobile |
| Dark mode | `.dark` class with token overrides | Keep; re-tune values (section 3) |

Files that matter (all under `src/`):
`app/globals.css`, `app/layout.jsx`, `tailwind.config.js` (root), `components/ui/{Button,Fields,Modal,Status,Empty}.jsx`, `components/dashboard/{Dashboard,DesktopSidebar,MobileNavigation,DashboardPrimitives,OverviewSection,BalanceChart,DealerAccountSummary,OrdersSection,ProductsSection,UsersSection,HistorySection,ProfileSection,ActivityNotifications,DashboardModal}.jsx`, `components/operations/{OperationUI,RecordsTable,CoreFinance}.jsx`, `components/forms/*`, `components/auth/Login.jsx`.

---

## 2. Design principles

1. **Quiet surfaces.** Three light layers only: page background, app shell, cards. Separate with space and soft shadow, not borders.
2. **Big radii.** Shell 32px, cards 24px, inner blocks 16px, controls 12px, chips and buttons fully round.
3. **One accent.** Lime for data, progress, selected states and the hero card. Near-black for primary buttons and key text. Orange and yellow are data colors only.
4. **Numbers lead.** Key figures are large and semibold with a tiny gray caption. Everything else is small (11–13px) and gray.
5. **Lots of whitespace.** Card padding 20–24px, grid gap 16–20px.
6. **Black text on lime, always.** Never white text on lime (fails contrast).

---

## 3. Design tokens

### 3.1 Replace values in `globals.css`
Keep all existing variable names so nothing breaks. Change values, and add the new ones marked NEW.

```css
:root {
  /* brand */
  --color-primary: #9AD33F;          /* lime accent */
  --color-primary-text: #4D7C0F;     /* readable lime-green for text/links on white */
  --color-on-primary: #111111;       /* NEW: text on lime */
  --color-on-brand: #1A2E05;         /* text on tinted lime chips */
  --color-brand-start: #B6E35A;      /* login gradient */
  --color-brand-middle: #9AD33F;
  --color-brand-end: #7FB82A;

  /* surfaces */
  --color-body-canvas: #E6E6E6;      /* page behind the shell */
  --color-canvas: #F3F3F3;           /* inside the shell (main area) */
  --color-surface: #FFFFFF;          /* cards */
  --color-sidebar: #FAFAFA;          /* NEW: sidebar + topbar inputs */
  --color-login-canvas: #E6E6E6;
  --color-product-surface: #F3F3F3;
  --color-button-dark: #111111;      /* primary button */

  /* text */
  --color-foreground: #111111;
  --color-neutral: #111111;
  --color-secondary: #6B6B6B;
  --color-muted: #9A9A9A;

  /* lines */
  --color-border: #E8E8E8;
  --color-subtle: #F3F3F3;

  /* status / data */
  --color-success: #4D9A12;          /* completed, positive trend */
  --color-positive: #4D9A12;
  --color-warning: #E8892B;          /* pending, expenses */
  --color-danger: #E5604D;           /* declined, negative trend */
  --color-info: #5B8DEF;             /* approved (keep distinguishable) */
  --color-delivery: #2F9E8F;
  --color-notice: #5B8DEF;
  --color-highlight: #F5EF3A;        /* yellow (savings) */
  --color-chart: #F5A55A;            /* orange (second series) */

  --shadow-soft: 0 2px 14px rgba(17,17,17,.035);
  --shadow-float: 0 12px 32px rgba(17,17,17,.10); /* NEW: popovers, modal */
}

.dark {
  --color-body-canvas: #0A0A0A;
  --color-canvas: #121212;
  --color-surface: #1B1B1B;
  --color-sidebar: #161616;
  --color-foreground: #F4F4F4;
  --color-neutral: #F4F4F4;
  --color-secondary: #A3A3A3;
  --color-muted: #7A7A7A;
  --color-border: #2A2A2A;
  --color-subtle: #202020;
  --color-primary-text: #B6E35A;
  --color-on-brand: #E8F8C8;
  --color-success: #8BD64A;
  --color-positive: #8BD64A;
  --color-warning: #F5A55A;
  --color-danger: #F28B7C;
  --color-info: #9DB9F5;
  --color-delivery: #7AD6C8;
  --color-dialog-dark: #1F1F1F;
  --color-control-dark: #242424;
  --color-surface-dark: #1B1B1B;
  --color-canvas-dark: #121212;
  --color-body-canvas-dark: #0A0A0A;
  --color-foreground-dark: #F4F4F4;
  --color-login-surface-dark: #1B1B1B;
  --color-button-dark: #9AD33F;      /* primary button becomes lime in dark mode */
  --color-on-primary: #111111;
}
```

### 3.2 Add to `tailwind.config.js` colors (same `color-mix` pattern as the others)
`'on-primary'` → `--color-on-primary`, `'sidebar'` → `--color-sidebar`. Add `boxShadow.float: 'var(--shadow-float)'`. Add `borderRadius: { shell: '32px', card: '24px' }` under `extend`.

### 3.3 Reusable textures (add to bottom of `globals.css`) **[REF]**
The lime bars, progress fills and the card use a subtle diagonal stripe.

```css
.stripe-lime {
  background-color: var(--color-primary);
  background-image: repeating-linear-gradient(135deg, rgba(255,255,255,.22) 0 2px, transparent 2px 6px);
}
.stripe-orange {
  background-color: var(--color-chart);
  background-image: repeating-linear-gradient(135deg, rgba(255,255,255,.28) 0 2px, transparent 2px 6px);
}
.hero-card { /* lime card with soft highlight */
  background:
    radial-gradient(120% 90% at 100% 0%, rgba(255,255,255,.28), transparent 60%),
    repeating-linear-gradient(135deg, rgba(255,255,255,.14) 0 2px, transparent 2px 7px),
    linear-gradient(135deg, #A8DC4A, #86BF2C);
}
```

### 3.4 Typography
- Replace Manrope and Sora in `layout.jsx` with **Inter** (`next/font/google`, weights 400–700, variable `--font-sans`). The reference looks like Inter / Geist.
- In `tailwind.config.js` set both `fontFamily.sans` and `fontFamily.display` to `['var(--font-sans)', 'system-ui', 'sans-serif']`. This keeps every existing `font-display` class working with no JSX edits.
- Update `body { font-family }` in `globals.css` to match.
- Add `font-feature-settings: 'tnum' 1, 'cv11' 1;` on money and numeric cells (class `tabular-nums` already exists in places; use it for all amounts).

| Role | Class |
|---|---|
| Hero number | `text-[32px] sm:text-[40px] font-semibold tracking-tight leading-none` |
| KPI number | `text-2xl sm:text-[28px] font-semibold tracking-tight` |
| Page title | `text-[22px] sm:text-[26px] font-semibold tracking-tight` |
| Card title | `text-base sm:text-lg font-medium` (reference titles are regular/medium, not bold) |
| Caption under title | `text-xs text-muted` |
| Body / table cell | `text-[13px]` |
| Table header, labels | `text-[11px] text-muted font-medium` |
| Trend text | `text-[11px]` colored by direction |

### 3.5 Radii, spacing, elevation
- Page background wrapper padding: `p-3 sm:p-5 lg:p-6`.
- Shell: `rounded-shell` (32px) on `lg+`, `rounded-[24px]` below, `bg-canvas`, `overflow-hidden`, `shadow-soft`.
- Card: `rounded-card` (24px), `bg-surface`, `shadow-soft`, no border. Padding `p-5 sm:p-6`.
- Inner block (info tiles, product image area): `rounded-2xl`.
- Controls (inputs, selects, small buttons): `rounded-xl`, height 40px (44px on touch).
- Chips, avatars, icon buttons, primary buttons: `rounded-full`.
- Grid gaps: `gap-4 lg:gap-5`. Vertical rhythm between sections: `space-y-4 lg:space-y-5`.

---

## 4. App shell and layout

### 4.1 Structure **[REF]**
Replace the outer wrapper in `Dashboard.jsx` (`min-h-screen flex bg-canvas`) with:

```jsx
<div className="min-h-screen bg-body-canvas p-0 sm:p-4 lg:p-6">
  <div className="mx-auto max-w-[1680px] min-h-[calc(100vh-3rem)] sm:rounded-[24px] lg:rounded-shell bg-canvas shadow-soft overflow-hidden flex">
    <DesktopSidebar … />
    <div className="flex-1 min-w-0 flex flex-col">
      <TopBar … />                       {/* new, section 4.3 */}
      <main className="flex-1 px-4 sm:px-6 lg:px-8 pb-24 md:pb-8 pt-4"> … </main>
    </div>
  </div>
  <MobileNavigation … />
  {modal && <DashboardModal … />}
</div>
```
Remove the `md:ml-[112px]` offset; the sidebar is now in flow (not `fixed`).

### 4.2 Sidebar (`DesktopSidebar.jsx`) **[REF]**
- Becomes an in-flow `aside`: `hidden md:flex flex-col shrink-0 bg-sidebar`.
- Width: `md:w-[76px]` (icon rail) → `xl:w-[248px]` (full). Labels shown only at `xl:`.
- Logo row: wordmark "Millboard" (or the logo asset) at top, `px-6 pt-6 pb-8`. Rail mode shows only the `M.` mark.
- Nav item: `h-11 rounded-xl px-3 flex items-center gap-3 text-[14px] text-foreground/80`. Icon 20px, stroke 1.75.
  - **Active:** `bg-neutral/[0.05] text-foreground font-medium` plus a 3px dark vertical bar on the far left (`before:` pseudo, `absolute left-0 top-2 bottom-2 w-[3px] rounded-full bg-foreground`). **[REF]**
  - Hover: `hover:bg-neutral/[0.04]`.
- Notification count badge: small dark pill with white text (like the "19" next to History): `ml-auto h-5 min-w-[20px] rounded-full bg-button-dark text-white text-[10px] font-semibold` (dark mode: `bg-primary text-on-primary`). Replace the red `bg-danger` bubble.
- **Grouped nav [EXT]:** for the admin finance tabs (`ledger`, `deliveries`, `invoices`, `refunds`, `payments`) render one collapsible group "Finance" with a chevron. Children are indented with a thin vertical guide line, 13px text, exactly like the Transactions → History / Integration / Reports group in the reference. Auto-open the group when one of its tabs is active.
- Divider (`border-t border-border mx-6 my-4`) before secondary items (Profile, Support/Settings).
- Bottom of sidebar:
  - Promo card **[REF]**: `m-4 rounded-2xl bg-surface p-4 shadow-soft`; round dark icon, title "Need help?" / "Quick tips" (or whatever is relevant), 12px gray text, full-width black pill button. Show only at `xl:` and hide if viewport height < 760px (`hidden xl:block [@media(max-height:760px)]:hidden`).
  - "Collapse sidebar" row: `<<` icon + label. At `xl` it toggles between full and rail (store in local state in `Dashboard.jsx`).
  - Theme toggle and logout move to the top bar menu and profile (section 4.3). Remove them from the sidebar bottom.

### 4.3 Top bar (new `TopBar.jsx`, rendered in `Dashboard.jsx`) **[REF]**
Layout: `flex items-center gap-3 px-4 sm:px-6 lg:px-8 pt-5`.
- **Search** (left, `flex-1 max-w-[420px]`): `h-11 rounded-xl bg-surface shadow-soft pl-11 pr-4 text-sm placeholder:text-muted`, search icon inside at left. Placeholder "Quick search". It can drive the existing `search` state when the active tab has a table. Below `sm`, collapse to an icon button.
- Right group (`ml-auto flex items-center gap-2`):
  - Bell = existing `ActivityNotifications` (restyle, section 7.7).
  - Settings/theme icon button (opens a tiny popover with Light/Dark and Log out, reusing `theme` and `logout`).
  - **User chip:** `h-11 rounded-xl bg-surface shadow-soft pl-1.5 pr-4 flex items-center gap-3`; 32px round avatar (initials on `bg-primary text-on-primary`), name 13px medium, email 11px muted. Hide the text below `lg`; show only avatar.
  - **Primary action** button (replaces "Add user" / "Add product" placement): "Add widget" in the reference → here "Add user", "Add product" etc. Style `Primary` (section 7.1). Below `sm` becomes icon-only round button.
- Refresh button (existing) stays as a round white icon button next to the bell.

### 4.4 Page heading
Below the top bar: `mt-6 mb-5` title (page title style) with the gray subtitle underneath, exactly as the existing `h1` + `p`. Move them out of the old header row; actions now live in the top bar.

---

## 5. Page layouts (bento)

### 5.1 Overview (`OverviewSection.jsx`) **[REF]**
Desktop (≥1280px) is a two-column layout: **main (1fr) + right rail (320px)**.

```
┌──────────────────────────────────────────┬───────────────┐
│ Hero chart card (balance + legend + 7d)   │ KPI column   │ ← row 1: grid [1fr_240px]
│                                           │ (3 stats)    │
├──────────────────────┬────────────────────┤               │
│ Spending/limit card  │ Tips / due notice  │ Account card │ ← right rail
├───────┬──────────────┴──┬────────────────┤ Quick actions│
│ Cost  │ Financial health│ Goal-style     │ Quick pay     │
│ split │ gauge           │ progress list  │ Recent list   │
└───────┴─────────────────┴────────────────┴───────────────┘
```

Map the reference blocks to real Feedmill data:

| Reference block | Feedmill content | Source |
|---|---|---|
| Big balance + bar chart | Daily due vs paid, last 7 days (hero number = total paid or due) | `BalanceChart` |
| Total income / expenses / saved (3 stacked stats with trend) | Admin: Sales invoiced, Total due, Stock units. Dealer: Total paid, Total due, Unadjusted money | `data.stats` |
| Monthly spending limit (progress) | Paid vs invoiced progress bar (`received / sales`) | `data.stats` |
| Quick tips banner | "Orders with outstanding balances" call-to-action with "View all due" | existing due list |
| Cost analysis (segmented bar + legend with %) | Orders by status distribution | `data.orders` |
| Financial health gauge (75%) | Collection rate (paid ÷ invoiced) as semicircle gauge | `data.stats` |
| Goal tracker (progress rows) | Top products by stock, or top customers by due, with progress bars | `data.products` / `data.users` |
| My card (lime card) | Account summary card (`DealerAccountSummary`) shown as the lime hero card | `data.user` |
| Quick actions (Top up/Send/Request/History/More) | Admin: Add user, Add product, Orders, Payments, More. Dealer: New order (cart), Payments, History, Profile | `navigate()` |
| Quick payment avatars | Recent customers (admin) as avatar row; hide for dealers | `data.users` |
| Transaction history | Recent orders / payments list (compact rows) | `data.orders` / `data.payments` |

Do not invent data. If a block has no data for a role, omit it and let the grid reflow. Do not fabricate trend percentages; show a trend line only if you can compute it from existing data, otherwise show the plain caption (e.g. "Goods dispatched and invoiced").

Grid classes:
```jsx
<div className="grid gap-4 lg:gap-5 xl:grid-cols-[minmax(0,1fr)_320px]">
  <div className="space-y-4 lg:space-y-5 min-w-0"> … main … </div>
  <aside className="space-y-4 lg:space-y-5"> … rail … </aside>
</div>
```
Hero row: `grid gap-4 lg:grid-cols-[minmax(0,1fr)_240px]`. Lower row: `grid gap-4 md:grid-cols-2 2xl:grid-cols-3`.

### 5.2 List pages (Customers, Products, Orders, Payments, History, Finance records)
Each is one white `Card` containing: title row (title left; search + filter + sort right), then content, then pagination.
- Title row: `flex flex-col lg:flex-row lg:items-center gap-3 mb-5`. Controls group: `flex flex-wrap items-center gap-2 lg:ml-auto`.
- The inline search in `Dashboard.jsx` moves to the shared top-bar search where possible. If both are kept, the in-card one uses the pill style from 7.4.
- Products: card grid (see 7.9). Everything else: table (see 7.5).

### 5.3 Profile
Two-column on `lg`: left card (avatar, name, code, status) in the lime hero style; right card with the existing `ProfileForm`. Stack on mobile. `max-w-2xl` constraint is removed in favor of `max-w-5xl`.

### 5.4 Login (`Login.jsx`)
- Outer: `bg-login-canvas`, same big rounded shell (`rounded-shell`, `p-2`, white).
- Left panel: replace the blue gradient with `hero-card` (lime stripe gradient). Text becomes near-black (`text-[#111]`, secondary `text-black/60`). Remove the `bg-highlight/20` and `bg-info/15` glows or change them to white/20 blobs.
- Icon tile above "Welcome back": `bg-button-dark text-white rounded-2xl` (dark mode lime with black icon).
- Submit button uses `Primary` style (black pill, full width).
- Mobile: left panel collapses to a compact 160px banner above the form (already `min-h-[280px]`; reduce to `min-h-[160px]` and hide the logo image under `sm`).

---

## 6. Responsive rules

| Breakpoint | Behavior |
|---|---|
| `< 768` (mobile) | No shell padding (`p-0`), shell has no radius, full-bleed cards with `mx-4`. Bottom nav visible. Top bar: logo/menu, search icon, bell, avatar. Everything single column. |
| `768–1279` (tablet) | Icon rail sidebar (76px), no right rail: its cards flow under the main column in a 2-column grid. Stats grid 2 or 3 columns. |
| `≥ 1280` | Full 248px sidebar, right rail 320px, bento grid as in 5.1. |
| `≥ 1536` | Lower row goes to 3 columns, product grid to 4. Cap width with `max-w-[1680px]`. |

Specific rules:
- **Mobile bottom nav (`MobileNavigation.jsx`):** make it a floating pill: `fixed bottom-3 inset-x-3 rounded-[22px] bg-surface/95 backdrop-blur shadow-float px-2 py-2`, `pb-[max(8px,env(safe-area-inset-bottom))]`. Active item: `bg-button-dark text-white rounded-2xl` (dark mode: `bg-primary text-on-primary`) with the label shown; inactive items show icon only and a muted color. Keep horizontal scroll for many tabs. Notification count uses the dark mini-pill style.
- **Tables on mobile:** keep the horizontal scroll wrapper, remove forced `min-w-[600px]` on `< sm` in favor of `min-w-[560px]` plus a sticky first column (`sticky left-0 bg-surface`). Bleed the scroll area to the card edge with `-mx-5 px-5`. Optional phase 2: render rows as stacked cards below `sm` using `data-label` attributes.
- **Touch targets:** all buttons, nav items, selects at least 40px; inputs 44px on mobile.
- **Typography on mobile:** hero number 32px, KPI 24px, page title 22px.
- **Modals on mobile:** bottom sheet (section 7.8).
- Never let the page body scroll horizontally. Long text uses `min-w-0 break-words`.
- Pagination: stack vertically below `sm` (`flex-col items-start gap-3`).

---

## 7. Components

### 7.1 Buttons (`ui/Button.jsx`, `OperationUI.jsx`) **[REF]**
`Primary`: near-black pill.
```
rounded-full bg-button-dark hover:bg-button-dark/85 text-white dark:text-on-primary
h-10 px-5 text-[13px] font-semibold inline-flex items-center justify-center gap-2
disabled:opacity-50 transition-colors
```
Secondary (white, soft): `rounded-full bg-surface shadow-soft hover:bg-neutral/[0.03] h-10 px-4 text-[13px] font-medium`.
Outline: `rounded-full border border-border h-10 px-4 text-[13px] font-medium hover:bg-neutral/[0.03]`.
Icon button: `h-11 w-11 rounded-xl bg-surface shadow-soft flex items-center justify-center text-foreground/75 hover:text-foreground`.
Destructive text button: `text-danger font-medium`.
In `OperationUI.jsx` update the exported class strings: `primary` → the Primary classes; `secondary` → Outline; `field` → Input (7.3); `card` → Card (7.2).
Fix: any `bg-primary text-white` combination must become `text-on-primary` (search the project for `bg-primary` next to `text-white`; e.g. Login icon tile, `OperationUI.primary`).

### 7.2 Card (`DashboardPrimitives.jsx`)
```jsx
<section className={`bg-surface rounded-card shadow-soft ${className}`}>
```
- No borders. Remove `border border-border/60` from `OperationUI.card`.
- Header pattern (`SectionHeader`): title `text-base sm:text-lg font-medium`, subtitle `text-xs text-muted mt-0.5`, action on the right as a small pill dropdown or "View all ›" link in `text-foreground/70`.
- Nested info tile (replaces `Amount` in `OperationUI.jsx`): `rounded-2xl bg-canvas p-4`.

### 7.3 Inputs, selects **[REF search + dropdown pills]**
Input: `h-11 w-full rounded-xl bg-canvas border border-transparent px-4 text-[13px] placeholder:text-muted outline-none transition focus:bg-surface focus:border-primary focus:ring-4 focus:ring-primary/20`.
In cards, the surface is white, so the input is the light gray canvas. In the top bar it is white with shadow.
Select / filter pill (`TableControls`, `SelectField`): `h-9 rounded-full bg-surface border border-border pl-3 pr-8 text-xs font-medium`, with a chevron icon; this is the "7d ▾" / "January ▾" pill. Replace the `rounded-xl border` selects and the `SlidersHorizontal` icon with a pill row.
Label: `text-xs font-medium text-secondary mb-1.5` above the input (currently labels wrap the input with `mt-2`; keep markup, change classes only).
Error text: `text-xs text-danger mt-1`.
Checkbox/radio: `accent-[var(--color-primary)]`.

### 7.4 Segmented toggle and period pill **[REF 7d + chart/bar icon switch]**
Segmented: `inline-flex rounded-xl bg-canvas p-1`; item `h-8 px-3 rounded-lg text-xs`, active `bg-surface shadow-soft text-foreground`, inactive `text-muted`. Use for chart type or tab filters (All / Active / Inactive).

### 7.5 Tables (`DataTable`, `OperationUI.Table`, `RecordsTable`) **[REF transaction list, EXT full table]**
- Wrapper: `overflow-x-auto -mx-5 px-5 sm:mx-0 sm:px-0`.
- `table`: `w-full text-left text-[13px]`.
- `thead tr`: **no background tint**. `th`: `px-3 py-3 text-[11px] font-medium text-muted whitespace-nowrap`; first `pl-0`, last `pr-0`. Sortable headers get a small up/down icon, like "Name" in the reference.
- `tbody`: `divide-y divide-border`. Row `hover:bg-neutral/[0.02] transition-colors`.
- `td` (the shared `td` and `cell` constants): `px-3 py-3.5` (row height ~56px). Primary identifier cell is `font-medium text-foreground`; secondary cell is `text-secondary`.
- Amounts: right-aligned, `tabular-nums font-medium`. Positive receipts `text-success` with `+`, deductions `text-foreground` with `−`.
- Dates under an identifier use the tiny gray style from the reference: `text-[11px] text-muted`.
- Links (order codes, customer codes): `font-medium text-foreground underline decoration-border underline-offset-4 hover:decoration-primary`. Do not use lime text on white for links.
- Row actions: ghost icon buttons (`h-8 w-8 rounded-full hover:bg-neutral/[0.05]`).
- Empty state: `Empty` uses a centered muted message with a soft circular icon above it (`h-12 w-12 rounded-full bg-canvas`).
- Pagination: replace boxy buttons with round icon buttons and text "Showing 1–10 of 54": `h-9 w-9 rounded-full bg-canvas hover:bg-neutral/[0.06] disabled:opacity-40`, current page text `text-xs font-medium`.

### 7.6 Status (`ui/Status.jsx`) **[REF Completed / Declined]**
Replace pills with a dot + colored label:
```jsx
<span className="inline-flex items-center gap-1.5 text-[12px] font-medium capitalize">
  <span className={`h-1.5 w-1.5 rounded-full ${dot}`} />
  <span className={text}>{value}</span>
</span>
```
Mapping (keep the existing keys):

| Status | Color token |
|---|---|
| paid, completed, active, delivered | `success` (delivered may use `delivery`) |
| partial, pending | `warning` |
| unpaid, cancelled, inactive-neutral | `secondary` |
| approved | `info` |
| rejected, inactive, declined | `danger` |

`DualStatus` shows two statuses: stack them in a column on mobile (`flex flex-col sm:flex-row gap-x-3 gap-y-0.5`).
`Badge` in `OperationUI.jsx`: `rounded-full bg-primary/20 text-on-brand px-2.5 py-1 text-[11px] font-semibold` (lime tint).
Count badge (like "19"): `rounded-full bg-button-dark text-white text-[10px] h-5 min-w-5 px-1.5`.

### 7.7 KPI stat (`Stat`) **[REF Total income block]**
Plain block inside the stats column or a small card. Structure:
```
caption (text-xs text-secondary)
value   (KPI number style, mt-1)
trend   (text-[11px] muted, arrow icon in success/danger)
```
- Remove the 40px round icon chip, or shrink it to a 32px `bg-canvas rounded-full` chip at top right (optional).
- Clickable stats keep `role="button"` and add `hover:shadow-float transition-shadow`.
- On mobile, stats sit in a 2-column grid; the third odd one spans 2 columns.

### 7.8 Chart (`BalanceChart.jsx`) **[REF]**
- Header: hero number left (e.g. paid total), caption under it ("Balance overview"); right side legend + period pill. Legend items are small colored squares (8px, rounded-[3px]) + 11px label. Remove the emoji legend (🟣🟢).
- Plot: horizontal grid lines `border-t border-border` with y-axis labels `text-[11px] text-muted`.
- Bars: **ghost gray by default** `bg-neutral/[0.06] rounded-xl`, width ~44px on desktop, `flex-1 max-w-[56px]` fluid. The **active/hovered day** (default: today) renders stacked colored segments: paid `stripe-lime`, due `stripe-orange`, rounded 8px. Others remain ghost. **[REF Wed column]**
- Tooltip on active bar: small white card, `rounded-xl shadow-float p-2 text-[11px]`, with a color dot + label + amount rows. Use `onMouseEnter` / `onFocus`, and show on tap for mobile.
- X labels `text-[11px] text-muted`. Height `h-56` desktop, `h-44` mobile.
- Keep the existing data computation; only restyle the output and track an `active` index in local state.

### 7.9 Progress bar **[REF Monthly spending limit]**
Track `h-3 rounded-full bg-neutral/[0.06]`; fill `stripe-lime rounded-full` (orange for warning, `bg-danger` over limit). Left value `text-xs`, right "of total" `text-xs text-muted`.
Segmented bar (cost analysis): row of 6–8px-gapped rounded segments in lime / yellow / orange tints, followed by a legend list with a colored square, label and right-aligned percentage.

### 7.10 Gauge (optional, collection rate) **[REF Financial health]**
SVG semicircle: track `stroke-neutral/[0.06]`, value arc as a lime gradient with rounded caps, big percentage centered at the baseline (`text-3xl font-semibold`), caption "of invoiced amount collected" below in `text-xs text-muted`.

### 7.11 Lime account card **[REF My card]**
Use `DealerAccountSummary` data inside a `hero-card rounded-[20px] p-5 text-[#111]` block: label top-left ("Account"), customer ID large with letter-spacing, name bottom-left, status bottom-right, a faint chip/icon top-right. The detailed `dl` grid (phone, address, etc.) moves below it as a normal white card.

### 7.12 Quick actions **[REF]**
Row of 4–5 items: `h-12 w-12 rounded-xl bg-surface shadow-soft border border-border` icon button with a 11px label beneath, `grid grid-cols-5 gap-2 text-center`.

### 7.13 Avatars / quick pay **[REF]**
Row of 40px rounded-xl images or initials tiles (`bg-canvas text-foreground`) with a 11px name below; horizontally scrollable on mobile.

### 7.14 Compact transaction list **[REF]**
Row: 40px rounded-xl icon/avatar, title (13px, medium) with date (11px, muted) beneath, amount right (13px, medium, `+` green / `−` dark) with a status word (11px, success/danger) beneath. Hairline separators. Use it for "Recent orders" in the right rail.

### 7.15 Notifications (`ActivityNotifications.jsx`)
- Bell button: `h-11 w-11 rounded-xl bg-surface shadow-soft`.
- Unread count: small dark pill (7.6), positioned `-top-1 -right-1`.
- Popover: `rounded-2xl bg-surface shadow-float border-0 p-2`, width `min(360px, calc(100vw - 24px))`. Unread items `bg-primary/10`; unread dot is `bg-primary` (not red).

### 7.16 Modal (`ui/Modal.jsx`) **[EXT]**
- Backdrop `bg-black/40 backdrop-blur-sm`.
- Panel desktop: `rounded-[28px] bg-surface shadow-float p-6 sm:p-8 max-w-lg` (`max-w-2xl` for wide).
- Panel mobile: bottom sheet. Wrapper `items-end sm:items-center p-0 sm:p-5`; panel `rounded-b-none sm:rounded-b-[28px] rounded-t-[28px] max-h-[92vh]`, with a 36×4px grab handle (`bg-border rounded-full mx-auto mb-4`) shown only below `sm`.
- Close button: `h-9 w-9 rounded-full bg-canvas hover:bg-neutral/[0.06]`.
- Title `text-lg font-semibold`. Footer actions right-aligned: Outline + Primary; stack full-width on mobile.
- Dark: `bg-dialog-dark`.

### 7.17 Products grid (`ProductsSection.jsx`)
- Card: `rounded-card bg-surface shadow-soft overflow-hidden hover:shadow-float transition-shadow`, no border.
- Image area: `h-36 m-2 rounded-2xl bg-canvas`; initials in `text-primary/60` → use `text-foreground/20` for contrast.
- Category label: small chip `rounded-full bg-primary/20 text-on-brand text-[11px] px-2.5 py-0.5`.
- Name 14px medium (`line-clamp-1`); meta 11px muted; price 16px semibold.
- Stock: thin progress bar (7.9) or a status dot (`In stock` green, `Out of stock` red).
- Actions: "Details" as Outline small pill; edit/delete as ghost icon buttons.
- Grid: `grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-4`. On phones use 2 columns with compact paddings if the catalog is large.

### 7.17b Forms (`forms/*`, `Field`, `SelectField`)
Use 7.3 for all inputs. Layout `grid gap-4 sm:grid-cols-2`, with long fields `sm:col-span-2`. Section titles inside forms: `text-sm font-medium` with a hairline divider. Sticky footer inside modal on mobile: `sticky bottom-0 bg-surface pt-3`.

### 7.18 Tabs / filter chips [EXT]
Pill chips: `h-9 px-4 rounded-full text-[13px]`; active `bg-button-dark text-white` (dark: `bg-primary text-on-primary`); inactive `bg-surface border border-border text-secondary`. Horizontal scroll on mobile with hidden scrollbar.

### 7.19 Alerts / toasts [EXT]
`rounded-2xl p-4 text-sm`; success `bg-success/10 text-success`, warning `bg-warning/10 text-warning`, error `bg-danger/10 text-danger`, each with a 16px leading icon. Inline `role="alert"` error in `Dashboard.jsx` should use the error style.

---

## 8. Motion and states
- Transitions: `transition-colors duration-150` for hovers, `transition-shadow` for cards, 200ms ease-out for modal and popover (fade + 8px translate).
- Focus: visible ring on every interactive element `focus-visible:ring-2 focus-visible:ring-primary/60 focus-visible:ring-offset-2 ring-offset-canvas`. Never remove outlines without replacement.
- Loading: skeletons with `animate-pulse bg-neutral/[0.06] rounded-xl`, no spinners inside cards.
- Disabled: `opacity-50 cursor-not-allowed`.
- Respect `prefers-reduced-motion` (disable `glow-motion` and hover transforms).

## 9. Accessibility
- Keep text contrast AA: black on lime, `text-muted` (#9A9A9A) only for non-essential captions, never for values.
- Status is never color-only (dot + word).
- Keep existing `aria-label`s, `role="dialog"`, and keyboard handlers on clickable stats.
- Minimum touch target 40px.

---

## 10. Implementation order (do it in this sequence)

1. **Tokens + fonts**: `globals.css`, `tailwind.config.js`, `layout.jsx` (sections 3.1–3.4). The app will already look different.
2. **Primitives**: `Button.jsx`, `Fields.jsx`, `Status.jsx`, `Empty.jsx`, `Modal.jsx`, `DashboardPrimitives.jsx` (`Card`, `Stat`, `SectionHeader`, `DataTable`, `Pagination`, `TableControls`, `td`), `OperationUI.jsx` constants. Everything inherits from these.
3. **Shell**: new wrapper in `Dashboard.jsx`, `DesktopSidebar.jsx` rewrite, new `TopBar.jsx`, `MobileNavigation.jsx` restyle.
4. **Overview page**: bento grid, `BalanceChart`, lime account card, right rail, progress/gauge components.
5. **List pages**: Users, Products, Orders, Payments, History, Finance (`RecordsTable`, `CoreFinance`).
6. **Forms and modals** content, `ActivityNotifications`, Profile.
7. **Login**.
8. **Dark mode pass**: check every screen with `.dark`.
9. **Responsive pass** at 375, 768, 1024, 1280, 1536 widths.
10. Run `npm test` and `npm run build`. Some tests in `src/tests` read source files for specific strings or classes (`source.test.cjs`, `final-ui-updates.test.cjs`, `dashboard-regression.test.cjs`). If a test fails because a class or text changed, update the assertion, not the behavior.

## 11. Cleanup checklist (search and fix)
- [ ] Any `bg-primary` + `text-white` → `text-on-primary`
- [ ] Any `text-primary` used for body links on white → `text-foreground underline` (use `text-primary-text` only for small accents)
- [ ] Emoji legend in `BalanceChart.jsx`
- [ ] `bg-gradient-to-br from-brand-*` in `Login.jsx` → `hero-card`
- [ ] `border border-border/60` on cards → remove
- [ ] `rounded-lg` on fields → `rounded-xl`
- [ ] `bg-neutral/[0.025]` table header tint → none
- [ ] Red unread badges → dark pill
- [ ] `min-w-[600px]` on `DataTable` → responsive rule (section 6)
- [ ] `md:ml-[112px]` offset in `Dashboard.jsx` → removed

## 12. Acceptance criteria (looks like the reference when…)
- Page sits inside one large rounded white-gray shell on a light gray backdrop.
- Cards are white, borderless, 24px radius, with barely-visible shadow.
- Sidebar is full-width with labels, a dark vertical active marker, and a collapse control; nested group for finance.
- Only one chromatic accent (lime) plus orange/yellow in charts; primary buttons are black.
- Big dark numbers with tiny gray captions; trend arrows in green or orange.
- Bar chart shows gray ghost bars with one highlighted lime/orange day and a tooltip.
- Tables have no zebra, no tinted header, hairline dividers, dot-status text.
- Layout reflows cleanly: right rail → below main on tablet → single column with floating bottom nav on mobile, no horizontal page scroll at 375px.
- Dark mode keeps the same structure with lime preserved as the accent.
