# MongoDB ERP setup

## Prerequisites

Use Node.js >= 22.13, the lockfile and `npm ci`. Use MongoDB Atlas or a local replica set; standalone MongoDB does not support the transactions required by ERP mutations. Atlas URI should be exactly the provider's URI with credentials substituted and URI-encoded as needed. No manually guessed replica set parameter.

## Configuration

Set `MONGODB_URI`, explicit `MONGODB_DB`, `SESSION_SECRET` (32+ characters), and `COOKIE_SECURE=false` only for local HTTP. For users with the seed password marker define a strong `ERP_SEED_PASSWORD` (nonempty, at most 72 bytes). See the [root setup](../../README.md) for the environment template. Keep secrets out of tracked files and logs; rotate previously shared credentials.

## Clean initialization

Stop all application writers. Prefer a new database, e.g. `FeedMill_fresh`, to preserve the old database. Set that exact name in `.env.local`, then:

```bash
npm ci
npm run check:seed
npm run seed:fresh
npm run check:erp
npm run dev
```

The fresh mode refuses populated canonical collections; it creates the canonical collections and indexes using the existing production preparation policy. Inserts are transactional. No existing business records are deleted. A failed schema preparation may leave empty collections/indexes; correct the issue and retry only if all remain empty.

The default fixtures contain one admin named `admin` and 20 catalog products, zero inventory and no business transactions. Edit files in `seed-data/` freely within the canonical schema. Every supplied ID, stock quantity, date, balance, financial record and count is preserved. Only the `__GENERATED_BY_SEED__` password markers are replaced with a bcrypt hash from ERP_SEED_PASSWORD; existing valid hashes are preserved.

## Repeatable database reset

Verify MONGODB_URI and MONGODB_DB, back up if necessary and stop application writers. Run this command whenever you need to replace the existing ERP records:

```bash
ERP_ALLOW_RESET=YES npm run seed:erp
```

No database-name naming convention, additional database confirmation, NODE_ENV restriction or fixed seed values/counts apply. The target is exactly the configured MONGODB_DB. The script creates missing canonical collections/indexes with the existing additive preparation policy, then replaces all records in the canonical collections in one transaction. Other collections and databases are not deleted. MongoDB system databases are not application targets.

`npm run check:seed` is an optional offline schema/unique-index check. It reports actual fixture counts; EXPECTED-RESULTS.json is only a reference for the distributed default fixtures. To verify relationships and balances after import, run `npm run check:erp`; that separate diagnostic may flag inconsistent customized stock movements/balances, customer relationships or financial histories. Supply mutually consistent fixture values when you want those reconciliation checks to pass. The seed script itself does not impose sample business values or counts.

## Deployment

For Vercel, set the same validated database name and URI, distinct secret, and `COOKIE_SECURE=true` in the deployment environment. Restrict Atlas network access and grant only necessary database permissions. Seed from a trusted terminal, not as a build step. Run `npm run build` locally and deploy using the already linked project with `npx vercel --prod`. Exclude `.env.local`, `node_modules`, `.next` and local `.vercel` metadata from source control.
