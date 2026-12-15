# FeedMill ERP — Payment Workflow

**Status:** Finalized business architecture; technical integration pending  
**Scope:** Payment Integration fork of FeedMill ERP  
**Stack:** Next.js, MongoDB  
**Online payment provider:** SSLCOMMERZ (selected; API details pending verification)

## 1. Purpose

Allow dealers to independently pay online or use existing available credit, while retaining administrator-recorded payments. All payment channels must use the same accounting engine. Payment scope is determined by the entry point, not by the payment method.

Existing order, dispatch, invoice, ledger and refund rules remain in effect. Orders do not create receivables; posted invoices do. Do not unnecessarily restructure existing code or UI.

## 2. Financial balance definitions

| Balance | Meaning | Availability |
|---|---|---|
| Adjusted payment | Verified funds allocated to a posted invoice | Already consumed; cannot be spent again |
| Order-specific unadjusted | Verified advance reserved for one order | Only that order's invoices |
| Global unadjusted | Verified, unallocated party credit | Explicit allocation to an eligible order |
| Outstanding due | Unsettled amount of posted invoices | Remains outstanding until adjusted |
| Refund payable | Credit committed to a refund | Not available for payment allocation |

A receipt may be split between adjusted and unadjusted amounts. These are financial allocation states, not separate payment methods. Global credit must never automatically settle dues. Order-specific credit must never automatically become global credit.

## 3. Entry-point matrix

| Actor | Entry point | Action | Result |
|---|---|---|---|
| Dealer | Orders / Order Details | Pay Now → Record Payment | SSLCOMMERZ receipt scoped to order |
| Dealer | Orders / Order Details | Pay Now → Pay from Unadjusted | Existing global credit allocated to order |
| Dealer | Finance → Payments | Record Payment | SSLCOMMERZ receipt scoped globally |
| Admin | Orders / Order Details | Record Payment | Verified manual receipt scoped to order |
| Admin | Party Ledger | Record Payment | Verified manual receipt scoped globally |
| Admin | Finance → Payments | Record Payment | Verified manual receipt scoped globally |

Manual methods retain existing supported cash, bank transfer, cheque and other verified methods. Internal credit allocation is not a new receipt.

## 4. Dealer: payment from Orders

1. Dealer opens an eligible order with remaining payable value.
2. UI displays order value, posted invoice amount, adjusted amount, order-specific unadjusted amount, outstanding invoice due and remaining payable amount.
3. Dealer selects **Pay Now**.
4. Modal offers **Pay from Unadjusted** and **Record Payment**.
5. Dealer enters a positive amount within the remaining payable limit.
6. Backend verifies party ownership, order eligibility, amount and current balances.
7. For Record Payment, initiate SSLCOMMERZ checkout; do not post a receipt until server-side verification succeeds.
8. For Pay from Unadjusted, validate available global credit and atomically allocate existing funds without a gateway transaction.
9. Apply funds to outstanding posted invoices of this order first. Reserve any remainder exclusively for the same order.
10. Refresh order, invoice, payment history and party ledger views.

| Order condition | Allocation result |
|---|---|
| No posted invoice | Entire amount becomes order-specific unadjusted |
| Posted invoice with due | Adjust against that due up to its outstanding amount |
| Partially invoiced | Clear existing order dues first; reserve remaining funds for future invoices |
| Fully funded | Hide or disable Pay Now |
| Rejected or cancelled | Disable new order payments |

When another invoice is posted for the order, automatically apply its available order-specific credit, up to the invoice outstanding amount. Never draw from global credit automatically.

## 5. Dealer: Finance → Payments

1. Dealer opens Finance → Payments and selects Record Payment.
2. Show global unadjusted balance separately from outstanding invoice dues.
3. Dealer enters an amount and proceeds to SSLCOMMERZ.
4. Verify the transaction on the backend.
5. Record the verified receipt as global unadjusted credit with no order association.
6. Update payment history and ledger. Leave all invoice dues unchanged.

Example: existing global credit BDT 50,000; invoice due BDT 80,000; new finance payment BDT 30,000. Result: global credit BDT 80,000 and invoice due still BDT 80,000.

Suggested UI notice: “This payment will be added to your global unadjusted balance. Existing invoice dues will not be automatically adjusted.”

## 6. Pay from Unadjusted

Available only against eligible orders and limited by both the global available credit and the remaining order payable amount. Existing order-specific credit is not transferable to another order.

- Reduce global available credit by the allocated amount.
- Apply the amount to the selected order's posted invoice dues first.
- Reserve any remainder as order-specific unadjusted credit.
- Record allocation references to the original verified receipts and an audit event.
- Do not create a new cash/bank receipt, increase total collections or charge a gateway fee.
- Perform the operation atomically to prevent double spending.

Example: global credit BDT 100,000, order due BDT 60,000, allocation BDT 40,000. Result: global credit BDT 60,000; order due BDT 20,000; new money received BDT 0.

## 7. Admin payment workflow

Preserve the existing manual payment recording capability. The entry point determines scope:

- **Orders:** order is mandatory; use the same remaining payable limit and due-first allocation rules as dealer order payments.
- **Party Ledger / Finance Payments:** party is mandatory; record global unadjusted credit, even if outstanding dues exist. No automatic invoice allocation.

Store the administrator identity, payment method, amount, date, reference and verification information. Unverified receipts must not be spendable. Existing authorization rules must remain enforced on the backend.

## 8. Finalized overpayment policy — Option A

Order payments are restricted to remaining order value.

```text
Remaining Order Payable = max(0,
    Current Order Value
    - Adjusted Payments for this Order
    - Available Order-specific Unadjusted Credit)

Maximum Internal Allocation = min(
    Remaining Order Payable,
    Available Global Unadjusted Credit)
```

Global unadjusted credit does not reduce the remaining order payable until explicitly allocated. The current order value must reflect authorized changes and be consistent with posted invoices; exact treatment of amendments and credit notes must be validated against the existing code.

Example: order BDT 100,000; adjusted BDT 30,000; order-specific credit BDT 20,000. Maximum new order payment BDT 50,000. A request for BDT 60,000 is rejected; the extra BDT 10,000 may be paid separately from Finance.

Enforce the limit on the frontend and backend, including concurrent checkout attempts, manual payments and internal allocations. Pending online payment reservations should prevent competing payments from exceeding capacity (technical design pending). If a verified external payment nevertheless exceeds the revised order capacity, account for the actual receipt and reconcile or refund the excess; never discard it or silently transfer it to global credit.

## 9. End-to-end example

All amounts in BDT. Order value: 200,000.

| Event | Invoice due | Order unadjusted | Global unadjusted | Cumulative receipts |
|---|---:|---:|---:|---:|
| Order placed | 0 | 0 | 0 | 0 |
| Dealer pays 150,000 from order | 0 | 150,000 | 0 | 150,000 |
| First invoice posted: 100,000 | 0 | 50,000 | 0 | 150,000 |
| Second invoice posted: 100,000 | 50,000 | 0 | 0 | 150,000 |
| Finance payment: 70,000 | 50,000 | 0 | 70,000 | 220,000 |
| Allocate global credit: 50,000 | 0 | 0 | 20,000 | 220,000 |

The order is fully paid; remaining global credit is BDT 20,000. Internal allocation does not increase receipts.

## 10. Accounting integration

Posted journal entries remain the accounting source of truth. Maintain distinct order and global credit dimensions in the advance subledger; do not count either twice.

| Event | Debit | Credit |
|---|---|---|
| Verified advance receipt | Cash/Bank or gateway clearing | Customer Advances |
| Invoice posted | Trade Accounts Receivable | Feed Sales Revenue |
| Advance applied to invoice | Customer Advances | Trade Accounts Receivable |
| Direct due payment | Cash/Bank or gateway clearing | Trade Accounts Receivable |
| Global credit reserved for order | Internal advance reclassification | Internal advance reclassification |
| Refund liability recognized | Customer Advances | Customer Refund Payable |
| Refund actually settled | Customer Refund Payable | Cash/Bank or gateway clearing |

Internal reclassification must preserve total customer advance liability; use auditable subledger allocation or balanced dimensional postings. Gateway clearing is a proposed accounting extension, subject to settlement design. Gateway fees and net bank settlement must not silently reduce the dealer's verified gross receipt. Gross invoice due and available global credit must be displayed separately, even if a net accounting position is also shown.

Use exact monetary arithmetic (MongoDB Decimal128 or an explicitly consistent minor-unit representation), immutable posted journals, reversals for corrections and atomic database transactions.

## 11. Database mapping (proposed extensions)

Reuse existing `payments`, `payment_allocations`, `journal_entries`, `invoices`, `orders`, `refunds` and `refund_allocations`.

| Payment field | Purpose |
|---|---|
| `partyId` | Owner of receipt |
| `orderId` | Required for order scope; null for global receipt |
| `paymentScope` | `order` or `global` |
| `paymentSource` | `dealer` or `admin` |
| `paymentMethod` | `sslcommerz`, `cash`, `bank`, `cheque`, etc. |
| `amount`, `currency` | Original gross amount and currency (BDT) |
| `transactionId` | Unique transaction reference, where applicable |
| `status` | `pending`, `verified`, `failed`, `cancelled` |
| `createdBy`, `createdAt`, `verifiedAt` | Audit metadata |

Proposed supporting collections:

- `payment_transactions`: checkout attempts, expected amounts, provider references and verification state.
- `payment_events`: gateway notifications and verification history; redact sensitive data.
- `order_credit_allocations`: traceable reservations of existing funds for orders.

A global receipt retains its original scope even after part of its credit is allocated. Derive current balances from verified receipts, allocations, reversals and refunds rather than independent editable totals. Exact collection names and migration strategy require codebase inspection.

## 12. SSLCOMMERZ integration boundary

The selected provider will be used for dealer-initiated external payments. The following is a proposed lifecycle, not a verified provider API specification:

```mermaid
flowchart TD
    A[Dealer selects payment] --> B[Backend validates scope and amount]
    B --> C[Create pending checkout]
    C --> D[SSLCOMMERZ checkout]
    D --> E[Callback or IPN]
    E --> F[Server-side provider verification]
    F --> G{Verified successful payment?}
    G -->|Yes| H[Atomically post receipt and allocations]
    G -->|No| I[Keep pending or mark failed/cancelled as appropriate]
    H --> J[Update ledger and UI]
```

Never trust a browser success redirect alone. Verify provider transaction identity, amount, currency and success status against the stored checkout. Make callback/IPN processing idempotent. A pending, failed or cancelled checkout must not create spendable credit. Late or conflicting notifications require reconciliation; do not ignore a genuinely successful payment solely because the browser was closed.

Keep merchant credentials server-side. Do not store card credentials. Verify party ownership for all dealer actions. Use unique transaction identifiers, atomic MongoDB transactions and audit logs. Reconcile gateway receipts with provider settlements and bank deposits.

Provider endpoints, sandbox credentials, supported channels, transaction limits, fees, IPN authentication, validation statuses and refund API capabilities will be confirmed during the next technical design phase.

## 13. Cancellation and credit release

Cancellation atomically releases unused order-specific credit to Global Credit. Existing invoice allocations and external receipts are preserved. No refund request or new cash receipt is created. Notify the customer of cancellation and the amount transferred, if any. Historical cash refunds remain accounting records; staff may record actual external cash returns separately.

## 14. UI and access requirements

- Orders: show order value, invoice due, adjusted amount, reserved advance and remaining payable distinctly. Display Pay Now only when eligible.
- Payment modal: show global available credit, both payment options, amount limits and allocation preview.
- Finance: show global credit separately from order-specific credit and outstanding dues; explain that new finance receipts do not auto-adjust.
- History: distinguish external receipts, manual receipts, internal allocations, invoice adjustments and refunds.
- Admin: show context-aware Record Payment forms with clear party/order scope.
- Dealer: restrict all payment, order, ledger and refund data to their own party. Preserve existing admin/moderator permissions; do not expand them implicitly.
- Provide clear pending, success, failure and cancellation feedback; prevent repeated submission and support safe status refresh.

## 15. Acceptance tests

- [ ] Order payment before invoicing creates only order-specific credit.
- [ ] Order payment against a due adjusts only that order's invoices.
- [ ] Partial invoice payment reserves the remainder for the same order.
- [ ] Future posted invoice automatically consumes that order's reserved credit.
- [ ] Finance payment creates global credit without reducing existing invoice dues.
- [ ] Global allocation to an uninvoiced order reserves credit for that order.
- [ ] Global allocation to an invoiced order reduces due without increasing receipts.
- [ ] Admin order and ledger/payment entry points follow their respective scopes.
- [ ] Order overpayment is rejected for all entry points, including concurrent attempts.
- [ ] Insufficient global credit is rejected; concurrent allocations cannot double spend.
- [ ] Fully funded, cancelled and rejected orders cannot initiate new order payments.
- [ ] Failed or unverified gateway transactions create no spendable credit.
- [ ] Duplicate callbacks/IPNs cannot duplicate receipts or journals.
- [ ] Late successful payments and changed order values are reconciled without losing funds.
- [ ] Cross-party access and unauthorized payment actions are rejected.
- [ ] Cancellation releases unused Order Credit once, without a refund request.
- [ ] Refund is marked paid only after verified settlement.
- [ ] Journal debits equal credits; receipt, allocation, refund and ledger totals reconcile.

## 16. Implementation boundaries and next steps

The business workflow and Option A are finalized. This document is based on the agreed payment discussion and the FeedMill ERP Database & Accounting Architecture (sections 2, 4, 7–10 and 13). It is not a claim that the existing code already implements these rules.

Before implementation: inspect the latest repository and existing payment/ledger services; confirm invoice ordering when multiple invoices are outstanding (oldest-first is a proposed default, not a newly confirmed rule); design concurrent checkout reservations and late-payment handling; verify SSLCOMMERZ official API and merchant requirements; finalize gateway settlement and refund reconciliation; then implement and test in sandbox before production.

No repository, database, or existing application code has been changed by creating this document.
