# Daily financial reporting overlay

Base: available FeedMill.zip application source; seed fixture derived from the separately supplied latest seed-data.zip. Back up local changes and compare the two ERP action files before overlaying if newer patches modified them. Only changed/new files are included. No existing seed files are replaced.

## Install
1. Stop ERP writers (including dev server), back up database and project. Extract at project root. Confirm .env.local targets the intended replica-set database (script uses same default `feedmill` as application).
2. Run `node src/scripts/seed-daily-financials.cjs --apply`. This reconstructs from actual database records, checks closing balances and replaces only daily_financials within a transaction. It does not run the destructive demo seed. Run again after any fresh demo reset, before starting the application. Included JSON is an offline reference fixture, not blindly imported.
3. Start application. Open dashboard, test 7d/14d and historical end date, admin and customer, and post test receipts/invoices/refunds in a disposable DB.

## Semantics
One date-keyed document per active date; `_id` is MongoDB's unique indexed business date. Full closing party balances carried into each active day; no inactive day writes. Daily verified external receipts and settled refunds are flows. Due is unpaid posted sale invoices; chart Unadjusted is global available credit (consistent with existing dashboard stats), order-specific credit separately stored. Internal transfers never count as new receipts. Refund reservation reduces available credit; decline restores it. Same-day updates increment company totals by the affected party's change; current party balances are recalculated from that party's authoritative records. All hooks run inside existing transactions. First-day concurrent insert can require retry. Shared document contention and 8 MiB JSON guard require future partitioning if volume grows. Backdated/imported changes require stopping writers and rebuilding; no automatic historical repair. Transactions crossing Dhaka midnight can differ from individual posting timestamps; reconcile via rebuild if necessary. No new dependencies.

## Validation
Offline fixture replay: 16 dates, 17 parties; closing balances matched source invoices and payments. Two new pure tests pass. Baseline suite had 10 failures; patch retains those failures. No live DB or browser/build validation (dependencies not installed). Verify locally before production. Existing dashboardData still reads operational data for other dashboard metrics; this patch removes the extra full ERP snapshot on dashboard and replaces chart-specific fetching, not all broad queries.
