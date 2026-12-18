# FeedMill project instructions

Applicable only to the MongoDB v2 edition in this project directory. Preserve the existing ERP architecture, green dashboard theme, UI components and established business workflows. Do not mix the separate MariaDB/Prisma migration into this version.

Read in this order:

1. [Project context](PROJECT_CONTEXT.md) — role permissions and change boundaries.
2. [Setup](setup/ERP_SETUP.md) and [MongoDB v2 operations](setup/MONGODB_V2_UPDATE.md) — environment, fresh seed, deployment and maintenance.
3. [ERP database/accounting](architecture/ERP_DATABASE_ACCOUNTING_ARCHITECTURE.md), [payment workflow](payment/payment_workflow.md), [collection reference](../schema/COLLECTIONS.md) — actual runtime concepts.
4. [UI architecture](architecture/UI_ARCHITECTURE.md), [design](design/design.md), [components](design/design-components.md), [pages](design/design-pages.md).
5. [Source notes](SOURCE_NOTES.md) — source locations and verification.

The current code and canonical schema are authoritative. Instructions describe the established behavior and constraints, not permission to introduce new features. Use small reviewable patches, retain all existing access controls, and report validation limitations.
