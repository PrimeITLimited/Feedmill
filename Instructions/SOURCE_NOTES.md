# Source notes

Reviewed baseline: the supplied final MongoDB Archive(9).zip, including the marketer, notification, loading and search-width updates. This cleanup replaces demo fixtures and duplicate proposal documentation. No new runtime data model or UI design is introduced.

| Path | Responsibility |
|---|---|
| `src/app/[section]/page.jsx` | Role-gated dashboard routes |
| `src/app/actions.js` | Auth, users, products, order creation/state, profile and catalog |
| `src/app/marketer-actions.js` | Marketer administration, registration review, scoped details |
| `src/app/erp/` | Invoicing, deliveries, receipts, refunds, credit, search and daily reporting |
| `src/app/api/activity-notifications/` | Recipient-scoped notifications and read state |
| `src/lib/` | MongoDB sessions, auth, IDs, financial helpers, marketer and notification domain logic |
| `src/components/dashboard/`, `src/components/marketer/`, `src/components/operations/` | Existing dashboard interfaces |
| `src/components/forms/`, `src/components/ui/` | Shared forms, buttons, status, loading and feedback |
| `src/scripts/` | Database initialization, read-only verification and maintenance |
| `src/tests/` | Automated regression and source-contract tests |
| `schema-v2/mongodb-schema.json` | Canonical validators, collection/index definitions |
| `seed-data/` | Minimal fresh fixtures for all 20 collections |

Before changing code, inspect the current source rather than following old patch notes. Run the relevant tests and `npm run build`; run `npm run check:seed` after fixture changes. A local build/offline check does not prove Atlas permissions or business transaction behavior.
