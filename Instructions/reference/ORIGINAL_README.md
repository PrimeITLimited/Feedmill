# Feedmill — Dealer Management & Simplified Sales ERP

Next.js 15 / React 19 / MongoDB application for a feedmill with Admin, Moderator, Dealer and Mill roles.

**Customer flow:** Browse products → place an order → track approval, dispatch, invoices, verified payments and any refund. Customers cannot submit payments or refund requests.

**Staff flow:** Approve orders → record cash/bank payments received externally → dispatch goods (invoice generated automatically) → monitor dues → cancel undeliverable goods (automatic private refund record) → confirm refunds after repayment.

One customer party has exactly one login account. Admin manages accounts; Moderator handles operational actions but cannot create/edit/delete users. Financial writes require MongoDB replica-set transactions.

For installation, environment configuration, seed/reset instructions, routes, data model and important limitations, see **[ERP_SETUP.md](ERP_SETUP.md)**. For validation results, see **[TEST_RESULTS.md](TEST_RESULTS.md)**.

The bundled seed products and accounts are demo records. Do not use them as verified company financial data.
