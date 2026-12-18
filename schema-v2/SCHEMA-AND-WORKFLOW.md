# FeedMill MongoDB v2 — current schema and workflow

The latest MongoDB edition has 20 collections. The authoritative machine-readable definitions are in [mongodb-schema.json](mongodb-schema.json); field reference and indexes are in [schema/COLLECTIONS.md](../schema/COLLECTIONS.md). The separate MariaDB version is outside this project. The cleanup changes initial data and documentation, not fields or runtime index definitions.

## Collection groups

| Group | Collections |
|---|---|
| Identity | users, parties, marketer_assignments |
| Inventory | products, locations, stock_balances, stock_movements |
| Sales | orders, order_items, invoices |
| Finance | payments, refunds, ledger_entries, daily_financials |
| Activity | audit_logs, activity_events, notifications, notification_read_states |
| Maintenance | import_batches, counters |

The field reference documents the full manifest including legacy compatibility values. All seeding uses the existing additive schema-preparation policy (strict notification and marketer-assignment validators when newly created; other validators documented, not imposed globally). Do not apply strict production validators across existing collections without reviewing runtime writes and stored records. Service-level rules remain enforced by server actions; MongoDB document shape alone cannot enforce ownership, attribution periods or accounting reconciliation.

## Workflow

1. Admin creates staff and marketer accounts. Marketer registration creates a pending dealer/mill user with immutable introducer, no party and no trading rights. Admin review activates or rejects; approval creates party and optional assignment. Admin-created customers can be active with or without marketer.
2. Admin-only reassignment preserves previous period and original introduction. Orders and invoices snapshot current assignment independently at placement/posting. Posted-sale revenue is attributed at invoice posting. Marketer views only current assigned customer details/due/orders, plus historical attributed totals; admin can view assignment history.
3. Whole-bag order lines reserve stock upon approval; fulfillment/invoicing reduces physical and reserved stock with movement history. Posted invoice creates debit and consumes eligible order credit. Processed receipts are credits; internal transfers are not cash. Refunds debit settled refunds; no new payment verification or customer refund-request workflow.
4. Daily projection tracks due, unadjusted funds and received/refunded flows in Dhaka business dates. Notifications are scoped by recipient; legacy cursor/import collections remain available but unseeded.

## Fresh starting state

The distributed default fixtures contain one active admin (password hashed at seed time), 20 existing products with zero physical/reserved stock, one FACTORY-001 location, 20 zero stock balances, 12 counters and one zero daily projection. All other collections are empty. See [default counts](EXPECTED-RESULTS.json) for reference only. The seed loader preserves edited schema-valid fixture values and record counts, replacing only seed password markers. No synthetic stock movements, accounts or transactions. The first subsequent account gets user ID 2 and new product IDs begin at 21.

Use [setup](../Instructions/setup/ERP_SETUP.md) to initialize safely. Offline fixture checks do not substitute for Atlas connectivity and live transaction testing.
