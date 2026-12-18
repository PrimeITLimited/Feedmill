# Current payment workflow

There is no payment-verification queue, verify/reject payment page, or customer refund-request workflow.

- Staff record external customer receipts directly using existing Payments/Ledger and order payment operations. Successful receipts are stored as `processed`.
- Global advance remains unadjusted until applied to an eligible order. The existing internal-credit operation moves global credit into order credit without doubling cash received or ledger postings.
- Order-scoped credit applies to posted invoices for that order, oldest first. Invoice preparation automatically consumes eligible reserved order credit. Excess remains unadjusted.
- Orders are not invoices; due is calculated from posted invoice totals minus allocations. Cancellation releases eligible unconsumed order credit. Staff can refund unadjusted credit through the existing refund operation; refund postings and source references preserve reconciliation.
- Customers view their own payment and ledger history and may apply their own available unadjusted credit using existing guarded actions. External test-payment simulation is development-only, not a real payment gateway.
- Marketers can see only scoped sales/due summaries; they cannot access or mutate payments, ledger, receipts, refunds or orders.

Historical schema fields such as `verified_by`, `pending_verification` and `customer_request` remain accepted for legacy compatibility, not as new workflow states. Do not generate those states during clean seeding or reintroduce a verification UI. Do not change existing accounting architecture or receipt allocation semantics without explicit approval.
