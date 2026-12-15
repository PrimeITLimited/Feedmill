'use client';
import { td } from './DashboardPrimitives';
import { orderQuantityKg, formatKg } from '../../lib/quantity';

import { dateTime, Empty, money, Status } from '../ui/UI';

import { DataTable } from './DashboardPrimitives';

export default function HistorySection({ data, paged, setModal }) {
  return ((data.orders.filter((o) =>
                  ['completed', 'delivered'].includes(o.status),
                ).length ? (
                  <DataTable
                    headers={[
                      'Order',
                      'Items',
                      'Total Weight (kg)',
                      'Total',
                      'Date',
                      'Status',
                    ]}
                  >
                    {paged(
                      data.orders
                        .filter((o) =>
                          ['completed', 'delivered'].includes(o.status),
                        )
                        .sort(
                          (a, b) =>
                            (new Date(b.created_at) - new Date(a.created_at)) || b.id - a.id,
                        ),
                    ).map((o) => (
                      <tr key={o.id}>
                        <td className={`${td} font-bold`}>{o.order_code || 'Reference unavailable'}</td>
                        <td className={td}>
                          <button
                            onClick={() =>
                              setModal({ type: 'orderDetails', item: o })
                            }
                            className="text-primary-text"
                          >
                            View
                            {o.items.length} items
                          </button>
                        </td>
                        <td className={td}>
                          {formatKg(orderQuantityKg(o.items))}
                        </td>
                        <td className={td}>{money(o.total_cents)}</td>
                        <td className={td}>{dateTime(o.created_at)}</td>
                        <td className={td}>
                          <Status value={o.status} />
                        </td>
                      </tr>
                    ))}
                  </DataTable>
                ) : (
                  <Empty message="Your completed purchases will appear here." />
                )));
}
