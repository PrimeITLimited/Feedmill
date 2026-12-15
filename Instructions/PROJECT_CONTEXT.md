# FeedMill — Current Project Context & New-Chat Handover

**Purpose:** Give the next assistant a concise, reliable brief of the FeedMill ERP project and the decisions made during the current implementation conversation.

**Project stack recorded in source docs:** Next.js 15, React 19, MongoDB, Tailwind CSS. Confirm exact installed versions from `package.json` before making changes.

**Organization context:** The project is being developed for PrimeIT Limited. The application is a feedmill ERP with staff and customer-facing workflows.

---

## 1. Working rules for future changes

- Make targeted changes; avoid unnecessary refactors or dependencies.
- Preserve existing business logic, MongoDB data, authentication, role permissions, routes and accounting behavior.
- For patch delivery, include only changed/new files in a ZIP that overlays the project root, unless the user explicitly asks for a full project ZIP.
- Preserve the existing folder structure.
- Do not claim a feature is implemented or tested unless the source has actually been changed and the relevant checks were run.
- Report validation accurately: distinguish syntax checks, build checks, browser tests and live MongoDB/transaction tests.
- Never reseed/reset a real database as a routine installation step.
- Inspect the latest working source before implementing; prior generated patches may not all be present in a user's current checkout.

## 2. Main user roles and account model

The application has staff and customer roles. The source README lists Admin, Moderator, Dealer and Mill roles (the UI commonly calls the mill role “Miller”).

Agreed account/profile requirements from the project conversation:

### Customer registration

Customer type selection includes Dealer and Miller. A customer account must be creatable with only the essential fields; incomplete optional profile details must not block account creation.

**Required at creation:**
- Customer type
- Organization name
- Organization address
- Owner name
- Owner mobile number
- Username
- Password
- Confirm password

**Optional / can be completed later:**
- Organization BIN and company TIN
- Owner address, NID, TIN and email
- Nominee name, address, NID, TIN, mobile, email and relationship
- Separate owner and nominee banking details
- Owner and nominee photos

The profile completion indicator should reflect missing profile information without blocking account creation.

### Registration navigation and password

- New account creation uses sequential navigation; optional sections can be skipped.
- Direct clicking/jumping between sections is for account editing only, not new account creation.
- Admin can create/set a password.
- On existing-account editing, leaving both password fields empty retains the existing password.
- When changing a password, require password confirmation and validate server-side.
- Never display or return stored password hashes.

### Customer profile access

- Dealer/Miller users can view their own profile, not edit it.
- Admin controls customer profile creation and editing.
- Moderator access to sensitive profile fields must follow the existing explicit permission rules; do not broaden permissions.
- Enforce all ownership and sensitive-field rules on the server, not only in UI.

### Demo seed data

A demo-user seed patch was prepared with 20 total accounts:
- 1 administrator
- 2 moderators
- 9 dealers (`DLR-001`–`DLR-009`)
- 8 millers (`MILL-001`–`MILL-008`)

These records are fictional test data. Photos were omitted. The patch is named `FeedMill-20-demo-users-seed-patch.zip`. Confirm the actual seed files and ID sequence in the user's current project before relying on the counts or applying it again.

---

## 3. Payment workflow — later agreed decisions

Read [`payment/payment_workflow.md`](payment/payment_workflow.md) for the full accounting specification and acceptance tests. The following records the later UI/testing decisions from the implementation conversation.

### Core accounting invariants

Keep these balances distinct:
- Adjusted payment: verified funds already allocated to a posted invoice.
- Order-specific unadjusted: verified advance reserved for one order only.
- Global unadjusted: verified party credit not yet allocated to an order.
- Outstanding due: unpaid amount on posted invoices.
- Refund payable: credit committed to refund and no longer spendable.

**Global unadjusted credit must never be automatically deducted from invoice dues.** It is used only when a user/admin explicitly chooses “Pay from Unadjusted” for an eligible order.

Order-specific credit can only fund invoices belonging to that same order. When a new invoice is posted, available credit reserved for that order may be applied to that order's invoice, subject to the payment workflow specification.

Orders themselves do not create receivables; posted invoices do.

### Payment entry points

| Actor | Entry point | Intended result |
|---|---|---|
| Dealer/Miller | Payments page → Record Payment | Global unadjusted credit; dues remain unchanged |
| Dealer/Miller | Orders page → Record New Payment | Payment scoped to that order |
| Dealer/Miller | Orders page → Pay from Unadjusted | Explicitly allocate global credit to that order |
| Admin/Moderator (within permissions) | Orders / Order Details → Record Payment | Manual receipt scoped to selected order |
| Admin/Moderator (within permissions) | Payments / Party Ledger → Record Payment | Manual global receipt |

The Orders page's Record Payment action should open a modal on the Orders page. It must not redirect to the Payments page.

Order payment must be capped by the remaining payable amount for that order. A global payment entered from the Payments page must not be silently applied to existing invoice dues.

### Customer payment methods and testing mode

Later decisions made in chat:
- Customers must not see or use Cash. Cash is controlled by admin/staff.
- For testing, show payment method choices in the customer flow (e.g. Bank Transfer, bKash, Nagad, Rocket, Card Payment as supported by the current UI/code).
- In the eventual SSLCOMMERZ production flow, the app should not ask customers to choose a payment method in its own form; SSLCOMMERZ checkout handles available channels.
- For the current testing flow, customer payments should be automatically recorded for testing, without a manual admin verification step.
- Test/simulated payment behavior must not permit fake credit in production. Keep a clear development/testing boundary.
- The last generated patch was `FeedMill-payment-test-modal-fix.zip`, following `FeedMill-customer-test-payment-patch.zip`. The user reported a previous “online payment not configured” block and requested its removal for testing. A later patch was generated to remove the environment flag requirement for local development and improve payment statistic boxes.
- Do not assume SSLCOMMERZ is integrated. It is selected as the intended provider, but actual checkout initiation, server-side transaction validation, IPN/callback idempotency, settlement reconciliation and refund API capability still need real implementation/verification.

### Payment UI

- Customer Payments page: Record Payment button at the top.
- Customer Orders page: Record Payment opens an in-place modal.
- Order modal has two options: “Record New Payment” and “Pay from Unadjusted”.
- Show distinct statistic boxes for global unadjusted, outstanding/order due, order-specific reserved credit and remaining payable where applicable.
- Payment amounts and maximum limits must be visible and enforced server-side.
- Payment history should distinguish receipts, allocations, invoice adjustments and refunds.

### Security and integrity

- Customers may only access their own party, orders, payments, balances and refunds.
- Customers cannot create arbitrary confirmed credits or verify transactions in production.
- Prevent duplicate payment references/callbacks and double-spending.
- Use MongoDB transactions for financial writes; the database must support replica-set transactions.
- Never trust a browser success redirect alone for real gateway payments.
- Keep gateway secrets server-side and never store card credentials.

---

## 4. Other established product and UI requirements

These are accumulated project decisions from the implementation conversation. Check the current source before assuming a given detail is already implemented.

### Dashboard and navigation
- Full-height application shell; sidebar/topbar remain fixed while the main content area scrolls.
- Responsive mobile sidebar/navigation.
- Preserve the established dark/light theme tokens and existing visual direction.
- User profile popup contains profile/settings/theme/logout actions as already implemented in source.

### Tables and data pages
- Consistent table patterns across Customers, Orders, Deliveries, Invoices, Payments and Ledger.
- Search, filters, sorting and pagination should be database-driven where the existing architecture supports it.
- Serial numbers should remain continuous across pagination.
- Use natural column widths and horizontal scrolling rather than compressing all columns.
- Keep actions contextual and consistent.

### Modals
- Follow the existing bottom-sheet/modal design system.
- Fixed header/footer with scrollable content.
- Support close button and Escape key.
- Draggable dismissal on touch/mouse where implemented.
- Reuse shared modal primitives; do not create inconsistent one-off dialogs.
- Summary statistics should use the same boxed/card treatment as other modals.

### Orders, deliveries and invoices
- Order overview should distinguish ordered, fulfilled, remaining and cancelled quantities.
- Delivery workflow and invoice generation must preserve stock and ledger correctness.
- Invoice payment state and delivery state are separate.
- Mushak 6.3 output follows the supplied Bangla and English reference DOCX files; inspect those source documents before altering the print template.
- Sensitive TP cost information must remain staff-only and must not leak into dealer invoice/PDF output.

### Cart and product ordering
- Cart destination is required server-side.
- Registered customer address may be used as default destination; customer can supply destination where allowed.
- Preserve original product price snapshots for staff audit where already implemented.
- Customer-facing prices must follow the existing pricing/permission rules.

---

## 5. Important source documents and precedence

- `design/design.md`: ongoing ACRU-inspired design direction.
- `design/design-pages.md`: page-by-page target layouts.
- `design/design-components.md`: component recipes.
- `architecture/UI_ARCHITECTURE.md`: component ownership and UI architecture.
- `architecture/ERP_DATABASE_ACCOUNTING_ARCHITECTURE.md`: original supplied database/accounting architecture (converted from `ERP ডাটাবেস ম্যাপিং.txt`; source wording preserved).
- `payment/payment_workflow.md`: detailed payment business workflow, scope matrix, accounting, proposed data model, SSLCOMMERZ boundary, refund rules and acceptance tests.
- `setup/ERP_SETUP.md`: setup and database safety instructions.
- `reference/ORIGINAL_README.md`: original project README. It contains older payment-flow wording and is preserved for provenance, not as the latest customer payment requirement.

Where these documents differ, preserve the accounting invariants in `payment_workflow.md` and apply later explicit UI/testing decisions in this handover. If an apparent conflict affects accounting or permissions, inspect the current code and ask the user rather than guessing.

---

## 6. Current implementation status — do not overstate

The following patch files were generated during the prior conversation and may have been applied by the user:
- `FeedMill-part1-seed-data-patch.zip`
- `FeedMill-part2-customer-profile-patch.zip`
- `FeedMill-20-demo-users-seed-patch.zip`
- `FeedMill-flexible-registration-password-patch.zip`
- `FeedMill-payment-scope-part1-patch.zip`
- `FeedMill-payment-workflow-correction.zip`
- `FeedMill-order-payment-modal-patch.zip`
- `FeedMill-customer-payment-patch.zip`
- `FeedMill-customer-test-payment-patch.zip`
- `FeedMill-payment-test-modal-fix.zip`

The user confirmed the Orders-page payment modal worked after applying its patch. They also confirmed the payment workflow correction was “good” before asking for the customer-side workflow. The user later reported the customer payment flow was blocked by an “online payment not configured” message and requested test mode to work without that block. A modal/statistics patch was then generated.

**This handover does not certify that every patch is present in the current working tree, compiles, or works against the user's live database.** The latest full project ZIP available in the previous context was `FeedMill UI(2).zip`, but it predates some of the later patch files. The next assistant must inspect the actual current source/project upload before making further changes.

Known validation limitations from prior patch handoffs:
- Several patches had ZIP integrity and backend JavaScript syntax checks.
- JSX compilation, production build, browser testing and live MongoDB transaction testing were not consistently completed.
- No verified end-to-end SSLCOMMERZ integration is established by this handover.

---

## 7. Immediate next steps for a new chat

1. Ask for or inspect the user's current project ZIP/repository snapshot.
2. Inspect `package.json`, current git/source tree, payment actions/services, collections/indexes and role authorization.
3. Compare the current payment implementation against `payment/payment_workflow.md` and the later customer-testing decisions above.
4. Identify exactly which payment patches have already been applied; do not blindly overlay old patches.
5. Fix any regression around customer test payments and modal statistics with focused source changes.
6. For real SSLCOMMERZ integration, verify the provider's current official API documentation and merchant requirements before coding.
7. Run the strongest available checks and clearly state what was and was not tested.

