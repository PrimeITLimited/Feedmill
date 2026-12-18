# ERP database and accounting architecture

MongoDB driver and existing transactions remain the basis of this edition. The canonical schema and full collection map are [here](../../schema-v2/SCHEMA-AND-WORKFLOW.md). Numeric business IDs are allocated by `src/lib/id-counters.cjs`; MongoDB also maintains document `_id`. Parties share the user ID namespace. Do not substitute MariaDB UUID/table designs.

## Inventory and orders

Products are measured in whole bags; weight and price snapshots are captured on order lines. `stock_balances` stores physical and reserved quantities at FACTORY-001. Product stock fields mirror physical on-hand bags. Availability equals on-hand minus reserved. Staff approval reserves quantities; invoice preparation/fulfillment deducts physical and reserved quantities and writes stock movements. Cancellation releases remaining reservations and associated credit according to the existing workflow. An order is not itself a sale.

## Billing and finance

Posted sale invoices recognize sales and create positive ledger postings. Processed external receipts create negative ledger postings. Internal credit transfers move available balances between global and order scope without recording new cash. Posted refunds create positive ledger postings. Store BDT as safe integer minor units (100 paisa = 1 taka), not floating-point ledger totals. Use actual invoice allocations when calculating due. Preserve issue-time invoice paid/due snapshots and actual delivery states.

Daily financials are a derived projection by Asia/Dhaka business date. Update it in the same transaction as posting. Fresh initialization supplies a single zero row, not a simulated ledger event. Rebuild from authoritative transactions only when maintenance requires it.

## Identity and attribution

Approved dealer/mill account maps to one party (same numeric ID). Pending or rejected registrations and staff have no party. An active marketer assignment has no end date. Reassignment closes the previous period and opens a new period, retaining original introduction. Order placement and invoice posting snapshot attribution independently at their own timestamps. Posted invoice revenue belongs to the captured marketer period; reassignment does not rewrite history. Current-customer due and per-customer sales use current ownership scope; marketer detail includes attributed revenue separately.

## Activity
Audit records and activity events feed scoped notifications; each notification includes recipient and read state. Keep historical compatibility collections even where fresh fixtures are empty. Financial events, stock changes and notification-related mutations must retain the current service-level transaction checks.
