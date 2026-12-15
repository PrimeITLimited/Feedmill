const test = require('node:test');
const assert = require('node:assert/strict');
// Core is pure ES module. Import dynamically from CJS tests.
test('ERP net position and invoice allocation rules', async () => {
  const { ledgerPosition, financialStatus, allocationCheck, invoiceRemaining } = await import('../lib/erp-core.js');
  assert.equal(ledgerPosition([{amount_minor:-35000000},{amount_minor:18000000}]),-17000000);
  assert.equal(financialStatus(-17000000),'customer_credit');
  assert.equal(financialStatus(2500),'receivable');
  assert.equal(invoiceRemaining({total_minor:10000},[{amount_minor:3000}]),7000);
  assert.equal(allocationCheck({unallocated_minor:9000},[{invoice_id:1,amount_minor:5000}],new Map([[1,8000]])),5000);
  assert.throws(()=>allocationCheck({unallocated_minor:2000},[{invoice_id:1,amount_minor:5000}],new Map([[1,8000]])),/Insufficient/);
  assert.throws(()=>allocationCheck({unallocated_minor:9000},[{invoice_id:1,amount_minor:9000}],new Map([[1,8000]])),/exceeds/);
});
