# Current dashboard pages

| Role | Routes |
|---|---|
| Admin | /dashboard, /users, /marketers, /products, /orders, /payments, /ledger, /deliveries, /invoices, /profile |
| Moderator | Same operational routes except /marketers, with restricted mutations |
| Dealer / Miller | /dashboard, /products, /cart, /orders, /invoices, /payments, /ledger, /profile |
| Marketer | /dashboard, /users, /customer-sales, /profile |

- **Customers (/users):** existing customer/staff wizard, including admin Add Marketer steps and profile photo. Admin can optionally choose an active marketer when creating a dealer/miller.
- **Admin Marketers:** separately searchable marketer list and registration review list. Admin may review pending registrations, open marketer details, edit marketer information and assign/reassign approved customers. Detail metrics use customer-detail cards; show assigned customers before other details, then registrations/orders/history.
- **Marketer Overview:** existing theme/bar chart of attributed revenue, assigned customer counts, total quantities, current-customer due, recent orders and customer details. Customer Sales lists assigned customers, opens individual sales/due/quantity details. Registration requests are read-only after submission.
- **Products / Orders / Delivery / Invoices / Payments / Ledger:** retain existing UI and staff/customer access; no payment verification or new refund-request screens. Customer account and order rows open current detail modals.
- **Profile:** preserve role-specific existing controls; marketer profile read-only.

Respect per-component loading, existing action feedback and compact search sizes. No global page-change skeleton.
