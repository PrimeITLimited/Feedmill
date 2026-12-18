'use client';
import { td } from './DashboardPrimitives';
import { paymentDue, DualStatus } from './OrderStatus';
import { orderQuantityKg, formatKg } from '../../lib/quantity';
import { ChevronRight, Package, ShoppingBag, Users, Truck } from 'lucide-react';

import { dateTime, Empty, money } from '../ui/UI';

import { Card, SectionHeader, DataTable } from './DashboardPrimitives';
import { BalanceChart } from './BalanceChart';

// Shared overview shell: existing chart card, figures and quick-stat rows.
export function OverviewSummary({ chart, metrics, quickStats, quickSubtitle, navigate }) {
  return (
    <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-4 xl:grid-cols-[minmax(0,1fr)_280px] items-start mb-5">
      <Card className="grid min-w-0 grid-cols-[minmax(0,1fr)] lg:grid-cols-[minmax(0,1fr)_244px]">
        <div className="min-w-0 p-5 sm:p-6 rounded-2xl bg-surface relative z-10 shadow-none lg:shadow-[12px_0_14px_-12px_rgba(0,0,0,0.22)]">{chart}</div>
        <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-1 gap-3 p-3 sm:p-4 lg:content-center">
          {metrics.map(([label, value, route, filter, description]) => {
            const content = <><p className="text-xs font-medium">{label}</p><p className="mt-2 text-2xl font-semibold tracking-tight tabular-nums break-words">{value}</p><p className="mt-1.5 text-xs text-muted leading-relaxed">{description}</p></>;
            return route && navigate ? <button key={label} type="button" onClick={() => navigate(route, filter)} className="min-w-0 text-left rounded-xl p-3 hover:bg-subtle transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary">{content}</button> : <div key={label} className="min-w-0 p-3">{content}</div>;
          })}
        </div>
      </Card>
      <Card className="p-3 flex flex-col gap-2">
        <div className="px-2 pt-1">
          <h2 className="text-sm font-semibold">Quick stats</h2>
          <p className="mt-0.5 text-[11px] text-muted">{quickSubtitle}</p>
        </div>
        <div className="grid grid-cols-1 gap-2">
          {quickStats.map(([label, value, Icon, route, filter, description]) => {
            const clickable = Boolean(route && navigate);
            const Item = clickable ? 'button' : 'div';
            return <Item key={label} {...(clickable ? {type:'button',onClick:()=>navigate(route,filter)} : {})} className={`group flex items-start gap-2.5 text-left rounded-xl bg-subtle/40 p-2.5 min-w-0 ${clickable ? 'hover:bg-subtle transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary' : ''}`}>
              <span className="shrink-0 rounded-lg p-2" style={{backgroundColor: label === 'Pending orders' || label === 'Pending registrations' ? 'rgba(255,182,92,.22)' : label === 'Delivered orders' ? 'rgba(150,200,78,.24)' : 'rgba(150,200,78,.12)'}}><Icon size={17} /></span>
              <span className="min-w-0 flex-1"><span className="flex items-center justify-between gap-1 text-xs font-medium">{label}{clickable&&<ChevronRight size={14} className="shrink-0 text-muted transition-transform group-hover:translate-x-0.5" />}</span><span className="block mt-1 text-xl font-semibold tracking-tight tabular-nums break-words">{value}</span><span className="block mt-1 text-[11px] text-muted leading-snug">{description}</span></span>
            </Item>;
          })}
        </div>
      </Card>
    </div>
  );
}

export default function OverviewSection({ admin, data, navigate, setModal, totalAvailable, operations }) {
  return ((
            <>
              <OverviewSummary
                chart={<BalanceChart revision={data.stats} admin={admin} headline={admin ? data.stats.sales : data.stats.advance} />}
                metrics={[
                  [admin ? 'Invoiced' : 'Total paid', money(admin ? data.stats.sales : data.stats.received), admin ? 'invoices' : 'payments', admin ? 'posted' : 'processed', admin ? 'Posted sales invoices' : 'Recorded payment receipts'],
                  ['Total due', money(data.stats.due), 'orders', 'due', 'Outstanding invoice balance'],
                  [admin ? 'Total credit' : 'Credit', money(data.stats.advance), admin ? 'ledger' : null, 'unadjusted', 'Available customer credit'],
                ]}
                quickSubtitle={admin ? 'Business activity' : 'Your order activity'}
                quickStats={[
                  [admin ? 'Total customers' : 'My orders', admin ? data.stats.customers : data.stats.orders, Users, admin ? 'users' : 'orders', undefined, admin ? 'Registered customers' : 'All placed orders'],
                  ['Pending orders', data.stats.pending, ShoppingBag, 'orders', 'open', 'Awaiting fulfillment or payment'],
                  ['Delivered orders', data.stats.delivered, Truck, 'orders', 'delivered', 'Successfully delivered'],
                  ...(admin ? [['Stock units', totalAvailable, Package, 'products', undefined, 'Available inventory']] : []),
                ]}
                navigate={navigate}
              />
              <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-4">
                <Card className="min-w-0 w-full max-w-full p-5 sm:p-6">
                  <SectionHeader
                    title={admin ? 'Recent orders' : 'Recent completed orders'}
                    subtitle="Latest order activity"
                    action={
                      <button
                        onClick={() => navigate('orders')}
                        className="text-xs text-primary-text font-bold flex items-center"
                      >
                        View all
                        <ChevronRight size={16} />
                      </button>
                    }
                  />
                  {(admin
                    ? data.orders
                    : data.orders.filter((o) =>
                        ['delivered', 'completed'].includes(o.status),
                      )
                  ).length ? (
                    <div className="min-w-0 w-full max-w-full overflow-x-auto">
                    <DataTable
                      headers={[
                        'Order',
                        'Customer',
                        'Total Weight (kg)',
                        'Total',
                        'Paid',
                        'Due',
                        'Status',
                      ]}
                    >
                      {(admin
                        ? data.orders
                        : data.orders.filter((o) =>
                            ['delivered', 'completed'].includes(o.status),
                          )
                      )
                        .slice(0, 6)
                        .map((o) => (
                          <tr key={o.id}>
                            <td className={`${td} font-bold`}>
                              {o.order_code || 'Reference unavailable'}
                            </td>
                            <td className={td}>
                              {o.customer_code || o.customer}
                            </td>
                            <td className={td}>
                              {formatKg(orderQuantityKg(o.items))}
                            </td>
                            <td className={td}>{money(o.total_cents)}</td>
                            <td className={td}>
                              {money(o.applied_cents || 0)}
                            </td>
                            <td className={td}>
                              {money(Math.max(0, o.invoice_due_cents || 0))}
                            </td>
                            <td className={td}>
                              <DualStatus order={o} />
                            </td>
                          </tr>
                        ))}
                    </DataTable>
                    </div>
                  ) : (
                    <Empty message="No matching orders yet." />
                  )}
                </Card>
              </div>
              {!admin && (
                <Card className="min-w-0 w-full max-w-full p-5 sm:p-6 mt-5">
                  <SectionHeader
                    title="Orders with outstanding balances"
                    action={
                      <button
                        onClick={() => setModal({ type: 'dueList' })}
                        className="text-xs text-primary-text font-bold"
                      >
                        View all due
                      </button>
                    }
                  />
                  {data.orders.some(
                    (o) =>
                      !['rejected', 'cancelled'].includes(o.status) &&
                      paymentDue(o) > 0,
                  ) ? (
                    <div className="min-w-0 w-full max-w-full overflow-x-auto">
                    <DataTable
                      headers={[
                        'Order',
                        'Placed',
                        'Total Weight (kg)',
                        'Total',
                        'Paid',
                        'Due',
                        'Status',
                      ]}
                    >
                      {data.orders
                        .filter(
                          (o) =>
                            !['rejected', 'cancelled'].includes(o.status) &&
                            paymentDue(o) > 0,
                        )
                        .slice(0, 5)
                        .map((o) => (
                          <tr key={o.id}>
                            <td className={td}>{o.order_code || o.id}</td>
                            <td className={td}>{dateTime(o.created_at)}</td>
                            <td className={td}>
                              {formatKg(orderQuantityKg(o.items))}
                            </td>
                            <td className={td}>{money(o.total_cents)}</td>
                            <td className={td}>
                              {money(o.applied_cents || 0)}
                            </td>
                            <td className={td}>
                              {money(
                                o.invoice_due_cents ??
                                  (o.invoice_due_cents || 0),
                              )}
                            </td>
                            <td className={td}>
                              <DualStatus order={o} />
                            </td>
                          </tr>
                        ))}
                    </DataTable>
                    </div>
                  ) : (
                    <Empty message="No outstanding balances." />
                  )}
                </Card>
              )}
            </>
          ));
}
