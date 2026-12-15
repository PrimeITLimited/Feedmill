# FeedMill counter repair patch

Baseline: latest FeedMill.zip supplied for the duplicate payment ID investigation.

Stop all app instances and seed/import jobs; back up the database. Overlay these files into the project root. Use the existing .env.local; confirm the printed database name is FeedMill (or your intended target).

1. `node src/scripts/sync-counters.cjs` — read-only preview.
2. `node src/scripts/sync-counters.cjs --apply` — transactional, monotonic repair of nine counters only. Requires replica set or mongos, as does ERP posting.
3. Run the preview again to confirm targets match counters. Restart `npm run dev` and test recording a payment. With maximum payment ID 114 and no higher counter, next ID is 115.

Do not run seed:erp or seed-qa to repair an existing database. Existing seed reset/empty-target restrictions are unchanged. Stop application writes during any seed/import/repair operation. Direct imports that bypass the allocator must not run concurrently with application writes.

Runtime allocation uses an indexed highest numeric ID lookup and an atomic counter update pipeline; business codes scan matching projected code fields, including legacy mill and party codes. User IDs also account for party IDs. Existing transaction sessions are preserved. Invalid or exhausted counters fail closed; investigate malformed data rather than resetting it. Concurrent missing-counter upserts can fail with a duplicate-key/write conflict depending on server version; the unique index protects records, and the repair precreates all counters. No guarantee of gapless IDs. No changes to financial posting or UI.

Validation: five focused in-memory tests passed; full suite 28 pass / 10 fail, same ten pre-existing failures as baseline (23 pass / 10 fail). Syntax checked. No live MongoDB server or installed project dependencies available, so no real transaction/concurrency test or Next.js build performed. In-memory tests are not proof of database behavior.
