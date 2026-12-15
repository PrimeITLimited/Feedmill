# FeedMill — Project Instructions Pack

This folder is an organized handover bundle for continuing FeedMill ERP work in a new ChatGPT conversation.

## Start here

1. Read [`PROJECT_CONTEXT.md`](PROJECT_CONTEXT.md) first. It summarizes the current project direction, agreed requirements, recent payment workflow decisions, and implementation cautions.
2. Read [`design/design.md`](design/design.md) for the ongoing visual design direction.
3. Read [`design/design-pages.md`](design/design-pages.md) and [`design/design-components.md`](design/design-components.md) for page and component-level design specifications.
4. Read [`architecture/ERP_DATABASE_ACCOUNTING_ARCHITECTURE.md`](architecture/ERP_DATABASE_ACCOUNTING_ARCHITECTURE.md) for the original ERP data/accounting model.
5. Read [`payment/payment_workflow.md`](payment/payment_workflow.md) for the finalized payment business workflow and SSLCOMMERZ integration boundary.
6. Read [`architecture/UI_ARCHITECTURE.md`](architecture/UI_ARCHITECTURE.md) and [`setup/ERP_SETUP.md`](setup/ERP_SETUP.md) before modifying application structure or setup.

## Document map

| Document | Purpose |
|---|---|
| `PROJECT_CONTEXT.md` | New-chat handover, latest decisions, implementation status caveats |
| `design/design.md` | Ongoing ACRU-inspired design system and implementation direction |
| `design/design-pages.md` | Page-by-page layout requirements |
| `design/design-components.md` | Reusable UI component recipes |
| `architecture/UI_ARCHITECTURE.md` | Existing component ownership and UI architecture |
| `architecture/ERP_DATABASE_ACCOUNTING_ARCHITECTURE.md` | Original database and accounting architecture source, converted from the supplied TXT file |
| `payment/payment_workflow.md` | Payment scope, allocation, SSLCOMMERZ, refund and acceptance-test requirements |
| `setup/ERP_SETUP.md` | Local setup and database safety notes |
| `reference/ORIGINAL_README.md` | Original README preserved for reference |

## Important precedence rules

- `payment/payment_workflow.md` is the detailed payment business specification.
- `PROJECT_CONTEXT.md` records later decisions made during the follow-up implementation conversation. Where a later decision explicitly refines an earlier UI/testing detail, follow the later decision while preserving the payment document's accounting invariants.
- The original README is preserved unchanged as a source reference. Its statement that customers cannot submit payments is outdated relative to the later customer-payment requirements recorded in `PROJECT_CONTEXT.md`.
- The design documents describe the ongoing target design. They are not proof that every design item has already shipped.
- Do not assume every patch previously generated in chat is present in the supplied application ZIP. Inspect the current working tree before editing, and treat the user's actual latest project files as the source of truth.

## Safe continuation

Before coding in a new chat:
- Ask the user to attach the current project ZIP or provide the current repository files if they are not already available.
- Inspect the actual current payment services, server actions, schema/indexes, UI routes and role checks.
- Do not overwrite working code based only on this handover.
- Preserve existing accounting, auth, role permissions and route structure unless the requested change requires a targeted update.
- Do not run destructive seed/reset commands against a database containing real data.
