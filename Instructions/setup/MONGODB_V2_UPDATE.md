# MongoDB v2 operations and maintenance

This edition includes marketer registration/review and attribution, recipient-scoped notifications, action toasts, component loading states and the established dashboard theme. No payment-verification UI is part of the current workflow.

## Fresh database
Use [ERP_SETUP.md](ERP_SETUP.md) and the fresh initialization command. New databases do not require an existing-data migration. Default fixture counts are in [EXPECTED-RESULTS.json](../../schema-v2/EXPECTED-RESULTS.json) for reference only.

## Existing database
To intentionally start over in the existing database, follow the repeatable reset procedure in [ERP_SETUP.md](ERP_SETUP.md). It permanently replaces the known collections’ records; take a verified backup and stop writers first. To retain existing records, follow the additive preparation process below.

The cleanup is not a production data migration. Do not apply old demo JSON to a live database. Stop writers, take a verified backup, review existing records/index conflicts and use additive preparation only:

```bash
ERP_SCHEMA_CONFIRM_DB=YOUR_EXACT_DB npm run schema:prepare -- --apply
npm run check:erp
```

Schema preparation creates missing collections/indexes, establishes the notification/assignment validators for new collections and synchronizes counter floors. It intentionally leaves existing validators unchanged and refuses conflicting production indexes. The complete manifest is a reference, not a guarantee that every legacy document satisfies its strict validators. Existing legacy payment/refund histories must be reconciled separately; do not manufacture attribution or edit financial postings to fit a schema.

Maintenance (only after backup and stopping writers for writes):
- `node src/scripts/sync-counters.cjs`: read-only counter plan; append `--apply` to raise sequence floors.
- `node src/scripts/seed-daily-financials.cjs --apply`: rebuild only daily financial projections from authoritative transactions. Not needed after fresh initialization.
- `npm run check:erp`: read-only reconciliation. Use the configured database explicitly.
