'use client';
import { td } from './DashboardPrimitives';
import { DualStatus } from './OrderStatus';
import { orderQuantityKg, formatKg } from '../../lib/quantity';

import OrderActions from './OrderActions';

import { Empty, money } from '../ui/UI';

import { DataTable } from './DashboardPrimitives';

export default function OrdersSection({ admin, busy, filteredOrders, paged, perform, setModal, offset = 0 }) {
  return ((filteredOrders.length ? (
                  <DataTable offset={offset}
                    headers={[
                      'Order ID',
                      ...(admin ? ['Customer ID'] : []),
                      'Time & Date',
                      'Items',
                      'Total Weight (kg)',
                      'Total',
                      'Paid',
                      'Order Credit',
                      'Due',
                      'Status',
                      'Actions',
                    ]}
                  >
                    {paged(filteredOrders).map((o) => (
                      <tr key={o.id}>
                        <td className={`${td} font-bold`}>
                          <button
                            type="button"
                            className="text-primary-text hover:underline"
                            onClick={() => setModal({ type: 'orderDetails', item: o })}
                          >
                            {o.order_code ||
                              'Reference unavailable'}
                          </button>
                        </td>
                        {admin && (
                          <td className={td}>
                            <a
                              className="text-primary-text font-semibold hover:underline"
                              href={`/ledger?search=${encodeURIComponent(o.customer_code || o.customer)}`}
                            >
                              {o.customer_code || o.customer}
                            </a>
                          </td>
                        )}
                        <td className={td}>
                          {new Date(o.created_at).toLocaleDateString('en-GB', {
                            timeZone: 'Asia/Dhaka',
                            day: 'numeric',
                            month: 'long',
                            year: 'numeric',
                          })}
                          <div className="text-xs text-secondary">
                          {new Date(o.created_at).toLocaleTimeString('en-US', {
                            timeZone: 'Asia/Dhaka',
                            hour: 'numeric',
                            minute: '2-digit',
                            hour12: true,
                          })}
                          </div>
                        </td>
                        <td className={td}>
                          <button
                            onClick={() =>
                              setModal({ type: 'orderDetails', item: o })
                            }
                            className="text-primary-text font-bold"
                          >
                            <span className="flex flex-col items-start gap-1 text-left">
                              {o.items.slice(0, 2).map((i, index) => (
                                <span
                                  key={i.id || index}
                                  className="block whitespace-nowrap text-xs text-foreground/80 dark:text-foreground/90"
                                >
                                  {i.product_name || i.name || 'Product'} ·{' '}
                                  {i.quantity} bags
                                </span>
                              ))}
                              <span className="text-xs text-primary-text hover:underline">
                                {o.items.length > 2
                                  ? `+${o.items.length - 2} more · View all`
                                  : 'View all'}
                              </span>
                            </span>
                          </button>
                        </td>
                        <td className={td}>
                          {formatKg(orderQuantityKg(o.items))}
                        </td>
                        <td className={`${td} font-semibold`}>
                          {money(o.total_cents)}
                        </td>
                        <td className={td}>{money(o.applied_cents || 0)}</td>
                        <td className={td}>{money(o.order_credit_cents || 0)}</td>
                        <td className={td}>
                          {money(
                            Math.max(
                              0,
                              o.invoice_due_cents ?? (o.invoice_due_cents || 0),
                            ),
                          )}
                        </td>
                        <td className={td}>
                          <DualStatus order={o} />
                        </td>
                        <td className={td}>
                          <OrderActions order={o} admin={admin} busy={busy} perform={perform} setModal={setModal} />
                        </td>
                      </tr>
                    ))}
                  </DataTable>
                ) : (
                  <Empty message="No orders yet." />
                )));
}
