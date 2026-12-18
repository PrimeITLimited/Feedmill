# FeedMill ERP — MongoDB v2

This is the MongoDB/Atlas edition of FeedMill, independent of the MariaDB/Prisma edition. The application uses Next.js 15, React 19, Tailwind CSS, the MongoDB Node.js driver, bcryptjs, jose and Sonner.

## Start with a fresh database

1. Install the Node.js version specified by `package.json` (22.13 or newer), then run `npm ci`.
2. Create a local `.env.local` (never commit it). Use an empty database name, preferably a new one if an existing deployment has records.

   ```dotenv
   MONGODB_URI=mongodb+srv://YOUR_USER:YOUR_ENCODED_PASSWORD@YOUR_CLUSTER/
   MONGODB_DB=FeedMill_fresh
   SESSION_SECRET=REPLACE_WITH_A_RANDOM_SECRET_AT_LEAST_32_CHARACTERS
   COOKIE_SECURE=false
   ERP_SEED_PASSWORD=REPLACE_WITH_A_UNIQUE_STRONG_PASSWORD
   ```

   Use your own Atlas connection string and configure the Atlas database user's permissions and network access. Atlas already provides replica set/sharded transaction support; do not append a guessed replica set name. A local MongoDB instance must also support transactions.

3. Run:

   ```bash
   npm run check:seed
   npm run seed:fresh
   npm run check:erp
   npm run dev
   ```

4. Sign in as **admin** using your own `ERP_SEED_PASSWORD`. The supplied default fixtures contain one admin, 20 existing catalog products, zero stock and no business transactions. You can edit the JSON fixtures to seed different valid values and records.

For Vercel, configure the same MongoDB URI/name and a strong session secret in project environment variables, set `COOKIE_SECURE=true`, and deploy with `npx vercel --prod`. Never include your seed password in the deployed app's environment unless explicitly needed by a separately authorized seed operation. Seed once from a trusted terminal before pointing the app at the new database. The application must not seed or reset databases during builds.

## Maintenance commands

| Command | Purpose |
|---|---|
| `npm run seed:fresh` / `npm run seed` | Initialize an empty application database without deleting records. |
| `ERP_ALLOW_RESET=YES npm run seed:erp` | Repeatedly replace all records in the canonical ERP collections of MONGODB_DB from seed-data/. Back up and stop writers first. |
| `npm run check:seed` | Offline fixture schema and unique-index validation; reports actual fixture counts. |
| `npm run check:erp` / `npm run check:db` | Read-only database reconciliation. |
| `npm test`, `npm run test:v2` | Automated tests. |
| `npm run build` | Production build. |
| `ERP_SCHEMA_CONFIRM_DB=<exact-name> npm run schema:prepare -- --apply` | Additive schema/index/counter preparation for existing DBs only; stop writers, back up first. |

See [setup](Instructions/setup/ERP_SETUP.md), [project instructions](Instructions/README.md), [collection index](schema/COLLECTIONS.md), [schema and workflow](schema-v2/SCHEMA-AND-WORKFLOW.md) and [default fixture counts (reference only)](schema-v2/EXPECTED-RESULTS.json). The authoritative machine-readable schema is `schema-v2/mongodb-schema.json`. Do not replace it with older archives or demo-generation tools.
