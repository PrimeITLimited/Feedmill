'use client';
import { td } from './DashboardPrimitives';
import { orderQuantityKg, formatKg } from '../../lib/quantity';

import { Empty, money } from '../ui/UI';
import { DataTable } from './DashboardPrimitives';
export default function DashboardDueListContent({ dueOrders, setModal }) {
  return ((
            <div className="space-y-3">
              {dueOrders.length ? (
                <DataTable
                  headers={[
                    'Order',
                    'Customer',
                    'Total Weight (kg)',
                    'Total',
                    'Paid',
                    'Due',
                  ]}
                >
                  {dueOrders.map((o) => (
                    <tr key={o.id}>
                      <td className={td}>
                        <button
                          type="button"
                          onClick={() =>
                            setModal({ type: 'orderDetails', item: o })
                          }
                          className="text-primary-text font-semibold underline underline-offset-2"
                        >
                          {o.order_code || o.id}
                        </button>
                      </td>
                      <td className={td}>{o.customer_code || o.customer}</td>
                      <td className={td}>
                        {formatKg(orderQuantityKg(o.items))}
                      </td>
                      <td className={td}>{money(o.total_cents)}</td>
                      <td className={td}>{money(o.applied_cents || 0)}</td>
                      <td className={`${td} font-bold`}>
                        {money(
                          o.invoice_due_cents ?? (o.invoice_due_cents || 0),
                        )}
                      </td>
                    </tr>
                  ))}
                </DataTable>
              ) : (
                <Empty message="No outstanding balances." />
              )}
            </div>
          ));
}
