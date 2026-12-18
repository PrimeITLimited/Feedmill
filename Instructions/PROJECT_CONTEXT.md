# Project context — MongoDB v2

FeedMill is a feed mill inventory, sales, customer and accounting ERP. This fork uses MongoDB and Atlas. No SQL migration, Prisma, payment verification system or redesign is in scope without explicit approval.

## Roles

- **Admin**: manage customers, moderators, marketers, products, orders, inventory, invoices, delivery, accounts, registration approvals and reassignments.
- **Moderator**: operational staff access as guarded by each server action. Admin-only account and marketer management remains restricted.
- **Dealer / Miller** (stored roles `dealer` / `mill`): own dashboard, catalog, cart, orders, invoices, payment history, ledger and profile; no other customer records or staff actions.
- **Marketer**: register dealer/miller customers only, pending administrator review; view limited read-only assigned-customer sales, product quantities, current due and recent orders. No orders, payments, refunds, ledger or stock management. Profile read-only.

Admin can create customer accounts directly and optionally select an active marketer. Original introductions are immutable; current assignments and reassignment history are separate. Only admin can reassign an approved account or review an application. Approval creates the trading party and optional initial assignment. Rejection does not create a party.

Admin creates a marketer using the Customers page wizard (including profile photo); the separate Marketers tab is for administration, review, statistics, details and assignment. Use existing dashboard controls.

## Constraints

- Enforce authenticated roles and ownership server-side; never trust a submitted identity, price, balance or privileged state.
- Use the existing transaction, counter and accounting helpers. Preserve safe integer minor units and quantities.
- Keep customer/marketer data projections minimal and scoped.
- No page-wide navigation skeleton; use existing component skeletons, pending buttons and Sonner feedback.
- Do not introduce payment verification or customer refund-request workflows. Keep manual staff receipts and existing internal credit operations.
- Preserve current product catalog and stock workflow. The supplied default fixtures contain one admin and catalog only, with zero stock and financial balances; valid custom fixtures may differ.
- Do not destructively modify an operational database without intentional authorization via ERP_ALLOW_RESET=YES. Back up, review, and stop writers before schema or maintenance operations.
