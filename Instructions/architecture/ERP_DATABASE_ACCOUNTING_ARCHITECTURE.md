# FeedMill ERP — Final Database & Accounting Architecture

<badge color="success">Business Rule Confirmed</badge>

**Milling Party, Dealer এবং Depo—তিন ধরনের Party-ই Feed Product ক্রয় করবে।** তাই তিনটির জন্য একই Sales, Invoice, Payment, Advance, Receivable এবং Payable Accounting Engine ব্যবহার করা হবে। পার্থক্য থাকবে Party Type, Unique ID, Pricing Policy এবং Access Permission-এ।

এই Architecture তোমার Existing **Next.js + MongoDB FeedMill Project**-এর জন্য তৈরি করা হচ্ছে। Working Code বা Folder Structure অপ্রয়োজনে পরিবর্তন করার দরকার নেই।

## 1. Final Business Rules

| Area | Final Rule |
|---|---|
| Party Types | Dealer, Depo, Milling |
| Party IDs | `DLR-001`, `DEP-001`, `MILL-001` |
| Order | Financial due তৈরি করবে না |
| Delivery Invoice | Posted হলেই Sales ও Receivable তৈরি হবে |
| Advance Payment | Customer Credit হিসেবে থাকবে |
| Partial Delivery | একটি Order থেকে একাধিক Invoice |
| Partial Payment | একাধিক Payment ও Allocation |
| Overpayment | Customer Advance/Credit |
| Return | Credit Note ও Stock Adjustment |
| Refund | Automated refund workflow; payment settlement tracked |
| TP Cost | Future module; এখন Calculation নয় |

## 2. System Relationship Map

<box border radius="xl" padding={3} gap={2}>
  <box background="surface-secondary" padding={3} radius="lg" align="center" gap={1}>
    <icon name="users" size="lg"/>
    **Party Master**
    <caption>Dealer • Depo • Milling</caption>
  </box>
  <box align="center"><icon name="arrow-down" color="tertiary"/></box>
  <grid columns={3} gap={2}>
    {#each [{t:"Orders",i:"shopping-cart"},{t:"Invoices",i:"receipt"},{t:"Payments",i:"wallet"}] as x}
      <grid-item>
        <box border radius="md" padding={2} align="center" gap={1}>
          <icon name={x.i} color="secondary"/>
          <text weight="medium" size="xs">{x.t}</text>
        </box>
      </grid-item>
    {/each}
  </grid>
  <box align="center"><icon name="arrow-down" color="tertiary"/></box>
  <box background="rgba(30,125,105,0.08)" radius="lg" padding={3} align="center" gap={1}>
    <icon name="scale" color="success" size="lg"/>
    **Double-Entry Accounting Engine**
    <caption>Journal Posting • Allocations • Reversals</caption>
  </box>
  <box align="center"><icon name="arrow-down" color="tertiary"/></box>
  <grid columns={2} gap={2}>
    {#each ["Party Ledger","Trade Receivable","Customer Advances","General Ledger","Trial Balance","Financial Reports"] as x}
      <grid-item><box background="surface-secondary" radius="md" padding={2} align="center"><text size="xs" weight="medium" textAlign="center">{x}</text></box></grid-item>
    {/each}
  </grid>
</box>

**Accounting Source of Truth:** Posted Journal Entries। Summary, Dashboard এবং Party Ledger সেগুলো থেকে Calculate হবে। এতে একই Transaction বিভিন্ন জায়গায় আলাদা Amount দেখানোর সমস্যা কমবে।

## 3. Source File অনুযায়ী গুরুত্বপূর্ণ Mapping

তোমার Workbook-এর প্রকৃত Structure যাচাই করে পাওয়া গেছে:

- মোট **৪৬টি Sheet** — ৪৩টি Individual Party Ledger, একটি `Summary`, একটি `Trade Receivable`, একটি `Trade Payable`।
- Individual Ledger-এ Receipt Date, Purpose, Cheque/MR Number, Work Order, Product Name, Bag Quantity, Kg, DO Rate এবং Delivery Invoice তথ্য রয়েছে।
- `Trade Receivable`-এ Party-wise পাওনা এবং `Trade Payable`-এ Party-wise Credit/Advance Amount আছে।
- Product PDF-এ Poultry/Cattle এবং Fish Feed-এর জন্য Product Code, Bag Weight, MRP ও TP Rate আছে।

এখানে একটি অতিরিক্ত বাস্তব বিষয় পাওয়া গেছে: Excel-এ `Super Depo`-ও আছে। তাই Party Type হবে `dealer`, `depo`, `super_depo`, `milling`। Super Depo-কে Depo-এর subtype হিসেবে একই Sales Accounting Engine-এ রাখা হবে।

**Migration Rule:** Excel-এর প্রতিটি Party-এর জন্য আগে একটি Master ID তৈরি হবে। এরপর তার Ledger, Receipt, Order এবং Invoice একই `partyId` দিয়ে Link করা হবে। Party Name দিয়ে Transaction Join করা যাবে না, কারণ Excel-এ বানান ও Formatting ভিন্ন হতে পারে।

## 4. Final MongoDB Collections

### A. Master Data

| Collection | Key Fields |
|---|---|
| `users` | `_id`, `username`, `email`, `passwordHash`, `role`, `partyId`, `status` |
| `parties` | `_id`, `partyCode`, `type`, `name`, `proprietor`, `phone`, `address`, `creditLimit`, `status` |
| `products` | `_id`, `productCode`, `name`, `category`, `feedType`, `bagWeightKg`, `status` |
| `price_lists` | `_id`, `name`, `effectiveFrom`, `effectiveTo`, `status` |
| `price_list_items` | `priceListId`, `productId`, `mrpPerKg`, `tpPerKg`, `sellingRate`, `currency` |
| `warehouses` | `_id`, `code`, `name`, `location` |
| `accounts` | `_id`, `accountCode`, `accountName`, `accountType`, `parentId` |
| `accounting_periods` | `startDate`, `endDate`, `status`, `lockedAt` |

### B. Sales & Dispatch

| Collection | Key Fields |
|---|---|
| `orders` | `orderNo`, `partyId`, `orderDate`, `status`, `totalAmount` |
| `order_items` | `orderId`, `productId`, `bags`, `quantityKg`, `unitPrice`, `lineAmount` |
| `dispatches` | `dispatchNo`, `partyId`, `orderId`, `warehouseId`, `status` |
| `dispatch_items` | `dispatchId`, `orderItemId`, `productId`, `bags`, `quantityKg` |
| `invoices` | `invoiceNo`, `partyId`, `orderId`, `dispatchId`, `invoiceDate`, `total`, `status` |
| `invoice_items` | `invoiceId`, `productId`, `quantityKg`, `bags`, `unitPrice`, `amount` |

### C. Accounting & Finance

| Collection | Key Fields |
|---|---|
| `payments` | `paymentNo`, `partyId`, `direction`, `amount`, `method`, `status` |
| `payment_allocations` | `paymentId`, `invoiceId`, `amount` |
| `journal_entries` | `journalNo`, `postingDate`, `sourceType`, `sourceId`, `lines`, `status` |
| `opening_balances` | `partyId`, `cutoffDate`, `debit`, `credit`, `approvedBy` |
| `credit_notes` | `creditNoteNo`, `partyId`, `invoiceId`, `amount`, `status` |
| `refunds` | `refundNo`, `partyId`, `amount`, `reason`, `status` |
| `refund_allocations` | `refundId`, `sourceCreditId`, `amount` |
| `bank_accounts` | `bankName`, `accountNo`, `glAccountId`, `status` |

### D. Inventory, Reporting & Control

| Collection | Key Fields |
|---|---|
| `inventory_movements` | `productId`, `warehouseId`, `movementType`, `quantityKg`, `sourceId` |
| `stock_balances` | `productId`, `warehouseId`, `availableKg`, `reservedKg` |
| `party_ledger_view` | `partyId`, `date`, `reference`, `debit`, `credit`, `runningBalance` |
| `import_batches` | `filename`, `cutoffDate`, `status`, `reconciliationResult` |
| `audit_logs` | `actorId`, `action`, `entity`, `entityId`, `before`, `after`, `timestamp` |
| `notifications` | `recipientId`, `partyId`, `type`, `message`, `readAt` |
| `document_sequences` | `documentType`, `prefix`, `lastNumber` |

`party_ledger_view` এবং `stock_balances` হবে Rebuildable Read Models। এগুলো Journal ও Inventory Movement-এর বিকল্প Source of Truth নয়।

## 5. Database Document Schema

নিচের JSON-গুলো Implementation Reference। Financial Amount-এ MongoDB `Decimal128` ব্যবহার হবে; এখানে `Decimal128("...")` notation দিয়ে বোঝানো হয়েছে।

### Party Document

<CodeBlock language="javascript" editable>
{
  _id: ObjectId("..."),
  partyCode: "DLR-001",
  type: "dealer", // dealer | depo | super_depo | milling
  name: "M/S Rabiul Traders",
  proprietorName: "Md. Rabiul Islam",
  contact: {
    phone: "01839-389677",
    email: null
  },
  address: {
    district: "Magura",
    fullAddress: "Mortuzapur, Gangnalia Bazar, Magura"
  },
  pricingPolicyId: ObjectId("..."),
  creditLimit: Decimal128("0.00"),
  creditDays: 0,
  status: "active",
  createdAt: ISODate("2026-11-18T00:00:00Z")
}
</CodeBlock>

### Order Document

<CodeBlock language="javascript" editable>
{
  orderNo: "ORDER-0000000001",
  partyId: ObjectId("..."),
  placedBy: ObjectId("..."),
  orderDate: ISODate("2026-11-18T00:00:00Z"),
  status: "approved",
  currency: "BDT",
  items: [
    {
      lineId: "1",
      productId: ObjectId("..."),
      productCode: "801 C",
      bagWeightKg: 50,
      orderedBags: 20,
      orderedKg: 1000,
      unitPricePerBag: Decimal128("3570.00"),
      lineAmount: Decimal128("71400.00")
    }
  ],
  totalAmount: Decimal128("71400.00")
}
</CodeBlock>

এই Example-এ Product Code `801 C` এবং প্রতি Bag ৳3,570 PDF-এর TP Price থেকে নেওয়া হয়েছে। তবে ERP-তে TP-কে সব Party-এর বাধ্যতামূলক Selling Price ধরা হবে না। Actual Selling Rate Price Policy থেকে নির্ধারিত হবে।

**Implementation Decision:** Order Items-কে Embedded রাখবে নাকি আলাদা Collection-এ রাখবে, সেটি একভাবে নির্ধারণ করতে হবে। এই ERP-তে `order_items`, `invoice_items` ও `dispatch_items` আলাদা Collection রাখার সিদ্ধান্ত নেওয়া হচ্ছে, যাতে বড় Report ও Product-wise Analysis সহজ হয়। উপরের Embedded Items কেবল Logical Document Structure বোঝানোর জন্য।

### Journal Entry Document

<CodeBlock language="javascript" editable>
{
  journalNo: "JV-000001",
  postingDate: ISODate("2026-11-18T00:00:00Z"),
  sourceType: "sales_invoice",
  sourceId: ObjectId("..."),
  partyId: ObjectId("..."),
  currency: "BDT",
  status: "posted",
  lines: [
    {
      accountCode: "1100",
      debit: Decimal128("71400.00"),
      credit: Decimal128("0.00"),
      partyId: ObjectId("...")
    },
    {
      accountCode: "4100",
      debit: Decimal128("0.00"),
      credit: Decimal128("71400.00")
    }
  ],
  postedBy: ObjectId("..."),
  postedAt: ISODate("2026-11-18T00:00:00Z")
}
</CodeBlock>

প্রতিটি Posted Journal immutable হবে। ভুল হলে সরাসরি Edit/Delete না করে Reversal Journal এবং Corrected Journal তৈরি হবে।

## 6. Final Chart of Accounts

| Code | Account Name | Type |
|---|---|---|
| 1000 | Assets | Header |
| 1100 | Trade Accounts Receivable | Asset |
| 1110 | Cash in Hand | Asset |
| 1120 | Bank Accounts | Asset |
| 1200 | Finished Goods Inventory | Asset |
| 2000 | Liabilities | Header |
| 2100 | Customer Advances | Liability |
| 2110 | Customer Refund Payable | Liability |
| 2200 | Trade Accounts Payable | Liability |
| 3000 | Owner's Equity | Equity |
| 4000 | Revenue | Header |
| 4100 | Feed Sales Revenue | Income |
| 4200 | Sales Returns & Allowances | Contra Revenue |
| 5000 | Cost of Goods Sold | Expense |
| 5100 | Feed Product COGS | Expense |
| 6000 | Operating Expenses | Header |

**TP Cost এবং COGS আলাদা।** PDF-এর TP হলো Trading/Transfer Price; এটি প্রকৃত Production Cost-এর সমান ধরে নেওয়া যাবে না। Inventory Valuation ও COGS Calculation-এর জন্য পরে Production Costing/Inventory Valuation Policy লাগবে।

## 7. Complete Journal Posting Rules

| Business Event | Debit | Credit |
|---|---|---|
| Advance received | Cash/Bank | Customer Advances |
| Invoice posted | Accounts Receivable | Feed Sales |
| Advance applied to invoice | Customer Advances | Accounts Receivable |
| Due payment received | Cash/Bank | Accounts Receivable |
| Invoice credit note | Sales Returns | Accounts Receivable or Customer Advances |
| Customer refund liability recognized | Customer Advances | Refund Payable |
| Refund actually paid | Refund Payable | Cash/Bank |
| Stock dispatched | COGS | Inventory |
| Saleable stock returned | Inventory | COGS |

Stock/COGS entries কেবল তখন পোস্ট হবে যখন নির্ভরযোগ্য Inventory Valuation চালু থাকবে। তার আগে Quantity Ledger চলবে, কিন্তু অনুমানভিত্তিক Cost Journal পোস্ট হবে না।

### Receipt Allocation Logic

একটি Receipt একাধিক Invoice-এ Apply হতে পারবে। আবার একটি Invoice একাধিক Receipt দিয়ে Settle করা যাবে।

উদাহরণ:

<box border radius="lg" padding={3} gap={2}>
  **Dealer Payment Allocation Example**

  <table>
    <table-row><table-cell>Invoice A</table-cell><table-cell align="end">৳80,000</table-cell></table-row>
    <table-row><table-cell>Invoice B</table-cell><table-cell align="end">৳50,000</table-cell></table-row>
    <table-row><table-cell>Payment Received</table-cell><table-cell align="end">৳1,00,000</table-cell></table-row>
    <table-row><table-cell>Allocated to Invoice A</table-cell><table-cell align="end">৳80,000</table-cell></table-row>
    <table-row><table-cell>Allocated to Invoice B</table-cell><table-cell align="end">৳20,000</table-cell></table-row>
    <table-row><table-cell>**Remaining Due**</table-cell><table-cell align="end">**৳30,000**</table-cell></table-row>
  </table>
</box>

Unallocated Payment থাকলে সেটি Customer Advance Liability হিসেবে থাকবে। ERP-তে Auto-Allocation Policy থাকবে, যেমন Oldest Due First, কিন্তু Manual Allocation-এর অনুমতিও থাকবে।

## 8. Due, Advance ও Balance Calculation

প্রতিটি Party-এর Ledger-এর জন্য Signed Balance ব্যবহার করা হবে।

\[
B=\text{Posted Receivable Debits}-\text{Posted Receivable Credits}-\text{Available Customer Credit}
\]

এখানে \(B\) হলো Party-এর Net Accounting Position, যেখানে Unallocated Advance ও Refundable Credit অন্তর্ভুক্ত হবে, কিন্তু Refund Liability-এর একই Amount দ্বিতীয়বার বিয়োগ করা যাবে না।

\[
\text{Net Due}=\max(B,0)
\]

\[
\text{Net Customer Credit}=\max(-B,0)
\]

তবে Financial Reports-এ Trade Receivable এবং Customer Advance Liability আলাদা Gross Balance হিসেবে দেখাতে হবে। শুধু Netting করে Balance Sheet তৈরি করা যাবে না।

### Example: Rabiul Traders

<box border radius="xl" padding={3} gap={2}>
  <row justify="between" align="center">
    <box gap={1}>
      **M/S Rabiul Traders**
      <caption>Dealer • Magura</caption>
    </box>
    <badge color="danger">Due</badge>
  </row>
  <grid columns={2} gap={2}>
    <grid-item><box background="surface-secondary" padding={3} radius="lg" gap={1}><caption>Total Invoiced</caption><title size="lg" tabularNums>৳3,77,750</title></box></grid-item>
    <grid-item><box background="surface-secondary" padding={3} radius="lg" gap={1}><caption>Total Received</caption><title size="lg" tabularNums>৳3,53,000</title></box></grid-item>
  </grid>
  <divider color="subtle"/>
  <row justify="between" align="center">
    **Net Outstanding Due**
    <title size="xl" color="danger" tabularNums>৳24,750</title>
  </row>
  <caption>Source: Uploaded Dealer & Depo Ledger, Summary Sheet.</caption>
</box>

## 9. Order, Delivery এবং Invoice Rules

<box gap={2}>
  <row gap={2} align="start">
    <icon name="shopping-cart" color="secondary"/>
    <box flex="1" gap={1}>
      **Order Stage**

      `draft → submitted → approved/rejected → partially_fulfilled → fulfilled/closed`

      Order তৈরি বা Approve হলে কোনো Revenue বা Due Journal হবে না।
    </box>
  </row>
  <row gap={2} align="start">
    <icon name="truck" color="secondary"/>
    <box flex="1" gap={1}>
      **Dispatch Stage**

      `planned → approved → dispatched → delivered`

      Dispatch-এর জন্য Product-wise Quantity, Warehouse, Vehicle, Driver, Challan ও Delivery Evidence সংরক্ষিত হবে।
    </box>
  </row>
  <row gap={2} align="start">
    <icon name="receipt" color="secondary"/>
    <box flex="1" gap={1}>
      **Invoice Stage**

      `draft → posted → partially_paid → paid`

      `cancelled/reversed` আলাদা Correction State হিসেবে থাকবে। Posted Invoice আর সরাসরি পরিবর্তন করা যাবে না।
    </box>
  </row>
</box>

একটি Order-এর সঙ্গে একাধিক Dispatch এবং একাধিক Invoice যুক্ত হতে পারবে। একাধিক Order একসঙ্গে Dispatch করার প্রয়োজন হলে `dispatch_order_links` রাখা হবে; কোনো একক `orderId`-এর ওপর নির্ভর করা হবে না।

**Order Fulfillment Calculation:**

\[
\text{Remaining Kg}=\text{Approved Ordered Kg}-\text{Net Fulfilled Kg}
\]

Product-wise এবং Order-Line-wise হিসাব হবে। শুধু Total Kg মেলালেই হবে না, কারণ বিভিন্ন Feed Product-এর Bag Size ও Rate ভিন্ন।

Excel-এ Negative Remaining Quantity থাকলে সেটি Legacy Exception হিসেবে Flag হবে; নতুন ERP Transaction-এ অনুমোদন ছাড়া Over-Dispatch হবে না।

## 10. Refund, Return ও Cancellation Mapping

তোমার আগের সিদ্ধান্ত অনুযায়ী Refund Process-এ Dealer-এর কোনো Confirmation বা Re-request প্রয়োজন হবে না।

<box border radius="lg" padding={3} gap={2}>
  <list marker="number" connector="solid" gap={2}>
    <list-item>Admin Delivery Impossible বা Return Approved হিসেবে Reason সংরক্ষণ করবে।</list-item>
    <list-item>System সংশ্লিষ্ট Advance বা Credit Balance যাচাই করে Refund Record তৈরি করবে।</list-item>
    <list-item>Dealer শুধু Refund Amount, Reason এবং Current Status দেখতে পারবে।</list-item>
    <list-item>Finance Team বা Integrated Payment Provider টাকা ফেরত দিলে Settlement Record হবে।</list-item>
    <list-item>Refund Paid হলে সংশ্লিষ্ট Payable এবং Bank/Cash Journal Update হবে।</list-item>
  </list>
</box>

**Refund Initiation স্বয়ংক্রিয় হবে, কিন্তু টাকা বাস্তবে ফেরত না দেওয়া পর্যন্ত `paid` Status দেখানো যাবে না।** Payment Gateway Integration না থাকলে Finance Team-এর Verified Disbursement প্রয়োজন।

## 11. Software Module & Role Mapping

| Module | Admin | Accountant | Moderator | Party |
|---|---|---|---|---|
| Overview | Full | Finance | Operations | Own |
| Party Management | Full | View | View | Own |
| Products | Full | View | Manage | Browse |
| Orders | Full | View | Approve | Own |
| Dispatch | Full | View | Manage | Track |
| Invoices | Full | Post | Prepare | Own |
| Payments | Full | Verify/Post | Limited | Own |
| Party Ledger | All | All | Limited | Own |
| Receivable/Payable | All | All | No | Own |
| Refunds | Full | Settle | View | Own |
| Financial Reports | Full | Full | No | Own statement |
| User Management | Full | No | No | No |

এই Permission Matrix হলো Final Implementation Proposal। Existing Moderator Role-এর Permission পরিবর্তন করার আগে পুরোনো Permissions-এর সঙ্গে মিলিয়ে নিতে হবে।

### Recommended Routes

```text
/dashboard
/dashboard/parties
/dashboard/parties/[partyId]
/dashboard/products
/dashboard/orders
/dashboard/dispatch
/dashboard/invoices
/dashboard/payments
/dashboard/accounting/ledger
/dashboard/accounting/receivables
/dashboard/accounting/payables
/dashboard/accounting/journals
/dashboard/accounting/trial-balance
/dashboard/inventory
/dashboard/refunds
/dashboard/reports
/dashboard/settings

/portal
/portal/products
/portal/orders
/portal/invoices
/portal/payments
/portal/ledger
/portal/refunds
/portal/profile
```

## 12. Required Reports

ERP থেকে নিচের Reports তৈরি করা যাবে:

1. Party-wise Statement of Account
2. Trade Receivable Statement
3. Trade Payable / Customer Advance Statement
4. Receivable Aging (0–30, 31–60, 61–90, 90+ days)
5. Order vs Delivery vs Invoice Summary
6. Daily/Monthly Sales Register
7. Payment Collection Register
8. Product-wise Sales Report
9. Party-wise Purchase History
10. Stock Movement & Closing Stock
11. Refund Register
12. General Ledger, Trial Balance এবং পরবর্তী পর্যায়ে Financial Statements

সব Report-এ Date Range, Party Type, Party ID, Product এবং Status Filter থাকবে। Excel ও PDF Export থাকবে।

## 13. Database Relationships & Indexes

| Relationship | Cardinality |
|---|---|
| Party → Users | 1:N |
| Party → Orders | 1:N |
| Order → Order Items | 1:N |
| Order → Dispatches | 1:N |
| Dispatch → Invoices | 1:N, subject to document policy |
| Party → Invoices | 1:N |
| Party → Payments | 1:N |
| Payment → Invoice | N:M through allocations |
| Party → Journal Entries | 1:N |
| Product → Inventory Movements | 1:N |

**Required Unique Indexes:** `partyCode`, `productCode` (within company/catalogue), `orderNo`, `invoiceNo`, `paymentNo`, `journalNo` এবং `(sourceType, sourceId, postingPurpose)`।

**Required Query Indexes:** `(partyId, postingDate)`, `(partyId, status, invoiceDate)`, `(productId, warehouseId)`, `(orderId, status)`।

সব Finance Documents-এ `companyId`, `createdBy`, `createdAt`, `updatedAt`, `version` এবং প্রয়োজন অনুযায়ী `postedAt` থাকবে। এতে ভবিষ্যতে Multi-Company Support এবং Audit সহজ হবে।

MongoDB Replica Set/Atlas Transaction Support ব্যবহার করে Invoice, Journal, Allocation ও Balance Update একই Atomic Transaction-এ করতে হবে। Duplicate API Request ঠেকাতে Idempotency Key ব্যবহার হবে।

## 14. Migration & Reconciliation Acceptance Criteria

Existing Excel Import করার পর ERP Live করার আগে নিচের Tests পাস করতে হবে।

<box border radius="lg" padding={3} gap={2}>
  {@body const checks = ["৪৩টি Individual Ledger-এর Party Mapping যাচাই","Duplicate Party Name ও Contact Reconciliation","Summary-এর Order/Invoice/Receipt Totals মিলানো","Trade Receivable এবং Trade Payable মিলানো","প্রতিটি Journal-এর Debit = Credit","Payment Allocation কখনো Receipt-এর বেশি নয়","Invoice Allocation কখনো Outstanding-এর বেশি নয়","এক Party অন্য Party-এর Ledger দেখতে পারবে না","Over-Dispatch ও Negative Stock Controls যাচাই","Refund ও Cancellation-এ Double Posting হবে না"]}
  {@body const [done,setDone] = DIL.useState([])}
  <row justify="between" align="center">
    **Go-Live Validation Checklist**
    <text color="secondary" size="xs" tabularNums>{done.length}/{checks.length} verified</text>
  </row>
  <box background="surface-tertiary" height="6px" radius="full" clip>
    <box background="rgba(30,140,100,0.85)" height="100%" width={`${done.length/checks.length*100}%`} radius="full"/>
  </box>
  {#each checks as c,i}
    <checkbox key={i} checked={done.includes(i)} onChange={v=>setDone(p=>v?[...p,i]:p.filter(x=>x!==i))} lineThrough={false}>{c}</checkbox>
  {/each}
  <caption>এই Checklist Implementation-এর সময় ব্যবহার করার জন্য; এখনো Test Executed হয়েছে বোঝায় না।</caption>
</box>

## 15. Implementation Phases

<box gap={3}>
  <row align="start" gap={3}>
    <box background="surface-secondary" radius="md" padding={2}><icon name="database"/></box>
    <box flex="1" gap={1}>
      **Phase 1 — Database & Master Data**

      Party Master, Product Catalogue, Price Lists, User Roles, Excel Import এবং Validation।
    </box>
  </row>
  <divider color="subtle"/>
  <row align="start" gap={3}>
    <box background="surface-secondary" radius="md" padding={2}><icon name="shopping-cart"/></box>
    <box flex="1" gap={1}>
      **Phase 2 — Sales Operations**

      Orders, Approval, Dispatch, Partial Delivery, Invoice এবং Inventory Quantity Tracking।
    </box>
  </row>
  <divider color="subtle"/>
  <row align="start" gap={3}>
    <box background="surface-secondary" radius="md" padding={2}><icon name="calculator"/></box>
    <box flex="1" gap={1}>
      **Phase 3 — Accounting Engine**

      Chart of Accounts, Journal Posting, Payment Allocation, Advance, Due, Refund এবং Party Ledger।
    </box>
  </row>
  <divider color="subtle"/>
  <row align="start" gap={3}>
    <box background="surface-secondary" radius="md" padding={2}><icon name="chart-no-axes-combined"/></box>
    <box flex="1" gap={1}>
      **Phase 4 — Dashboards & Reports**

      Role-Based Dashboard, Summary, Aging, Receivable, Payable, Statement এবং Export।
    </box>
  </row>
  <divider color="subtle"/>
  <row align="start" gap={3}>
    <box background="surface-secondary" radius="md" padding={2}><icon name="shield-check"/></box>
    <box flex="1" gap={1}>
      **Phase 5 — Testing & Deployment**

      Accounting Reconciliation, Permissions, Concurrent Transactions, Security, Backup এবং Production Readiness।
    </box>
  </row>
</box>

## Final Architecture Decision

এই ERP-তে **Dealer, Depo, Super Depo এবং Milling Party-এর জন্য চারটি আলাদা Accounting System তৈরি হবে না।** একটি Central Party Accounting Engine থাকবে।

এর ফলে:

- প্রত্যেক Party-এর নিজস্ব ID, Ledger, Order, Invoice, Payment এবং Due থাকবে।
- Admin কোম্পানির মোট Receivable, Payable, Sales এবং Outstanding দেখতে পারবে।
- Party কেবল নিজের Financial Data দেখতে পারবে।
- Excel-এর Summary ও Financial Statements ERP থেকে স্বয়ংক্রিয়ভাবে Generate হবে।
- পুরোনো Data Import এবং নতুন Live Transaction একই Accounting Rules অনুসরণ করবে।
- TP Cost-এর জন্য Future Extension থাকবে, কিন্তু এখন সেটি Calculation-এ যুক্ত হবে না।

**Mapping চূড়ান্ত।** এটি এখন Implementation Blueprint হিসেবে ব্যবহার করা যাবে। পরবর্তী বাস্তব কাজ হলো Existing FeedMill Codebase যাচাই করে এই Collections, Accounting Services এবং UI Modules যুক্ত করা—কোনো Working Feature অপ্রয়োজনে পরিবর্তন না করে।