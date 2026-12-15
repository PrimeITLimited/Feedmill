# Overview and seed follow-up
Apply over the Daily Financials & Overview patch. No JSON data included.

- Desktop/tablet landscape: financial summary stays beside graph from md breakpoint; wider proportional column and padding. Quick stats move below the hero until 2xl to preserve width. Narrow phones stack naturally.
- Empty reporting collection returns a controlled chart message; other errors remain errors.
- Existing `seed:erp` calls the shared rebuild helper after source imports and counters. This is still a destructive demo reset command; do not run on existing data. Existing `seed` initializes reporting only if empty. Both use the same database fallback as the app. Stop all writers before any seed/rebuild.
- For existing data, run `node src/scripts/seed-daily-financials.cjs --apply` with the server stopped. This replaces reporting documents only, transactionally. Replica set required.
- The seed.cjs and seed-erp.cjs replacements are based on the available original source ZIP. If you have modified them locally, merge the import and helper call instead of overwriting. If you use a separate seed-qa.cjs, its source was not supplied: add `const { rebuildDailyFinancials } = require('./seed-daily-financials.cjs');` and `await rebuildDailyFinancials(client, db);` after all financial imports and before closing the client (outside any transaction).
- No live DB or browser testing performed.
