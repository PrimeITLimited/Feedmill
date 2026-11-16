'use client';
import {
  ChartNoAxesCombined,
  ChevronRight,
  CreditCard,
  LayoutDashboard,
  LogOut,
  Moon,
  Package,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  ShoppingBag,
  SlidersHorizontal,
  Sun,
  Trash2,
  UserRound,
  Users,
  Wallet,
} from 'lucide-react';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState, useTransition } from 'react';
import {
  logout,
  refresh,
  removeProduct,
  removeUser,
  updateOrder,
} from '../../app/actions';
import {
  PaymentForm,
  ProductDetails,
  ProductForm,
  ProfileForm,
  QuantityForm,
  UserForm,
} from '../forms/Forms';
import { date, Empty, Modal, money, Primary, Status } from '../ui/UI';
import ActivityNotifications from './ActivityNotifications';
const adminTabs = [
  ['overview', 'Overview', LayoutDashboard],
  ['users', 'Users', Users],
  ['products', 'Products', Package],
  ['orders', 'Orders', ShoppingBag],
  ['payments', 'Payments', CreditCard],
  ['stats', 'Statistics', ChartNoAxesCombined],
  ['profile', 'Profile', UserRound],
];
const dealerTabs = [
  ['overview', 'Overview', LayoutDashboard],
  ['products', 'Browse', Package],
  ['orders', 'My orders', ShoppingBag],
  ['payments', 'Payments', CreditCard],
  ['history', 'History', Wallet],
  ['profile', 'Profile', UserRound],
];
function Card({ children, className = '' }) {
  return (
    <section
      className={`bg-white dark:bg-[#222329] rounded-[20px] shadow-soft ${className}`}
    >
      {children}
    </section>
  );
}
function Stat({ label, value, icon: Icon, sub, onClick }) {
  return (
    <div
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      onKeyDown={(e) => {
        if (onClick && (e.key === 'Enter' || e.key === ' ')) {
          e.preventDefault();
          onClick();
        }
      }}
      onClick={onClick}
      className={
        onClick
          ? 'cursor-pointer focus-visible:outline-2 focus-visible:outline-accent-500'
          : ''
      }
    >
      <Card className="p-5 sm:p-6">
        <div className="flex items-center gap-3 text-gray-500 dark:text-gray-300 text-xs font-semibold">
          <span className="h-10 w-10 rounded-full bg-accent-100 dark:bg-accent-500/20 text-accent-600 dark:text-accent-100 flex items-center justify-center">
            <Icon size={19} />
          </span>
          {label}
        </div>
        <p className="font-display text-2xl sm:text-[29px] font-semibold tracking-tight mt-4">
          {value}
        </p>
        <p className="text-[11px] text-gray-400 mt-1">{sub}</p>
      </Card>
    </div>
  );
}
function SectionHeader({ title, subtitle, action }) {
  return (
    <div className="flex items-center justify-between gap-3 mb-5">
      <div>
        <h2 className="font-display font-semibold text-lg">{title}</h2>
        {subtitle && <p className="text-xs text-gray-400 mt-1">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}
function DataTable({ headers, children }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-xs min-w-[600px]">
        <thead>
          <tr className="bg-gray-50 dark:bg-white/5 text-gray-400">
            {headers.map((h) => (
              <th key={h} className="px-4 py-3.5 font-semibold">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-100 dark:divide-white/5">
          {children}
        </tbody>
      </table>
    </div>
  );
}
const td = 'px-4 py-4 text-xs';
function CustomerBadge({ record, onClick }) {
  return (
    <button
      type="button"
      onClick={() => onClick(record)}
      className="font-bold text-accent-600 underline underline-offset-4 hover:text-accent-700"
      title="View customer details"
    >
      {record.customer_code || '—'}
    </button>
  );
}

function Pagination({ page, total, size, onChange }) {
  const pages = Math.max(1, Math.ceil(total / size));
  if (pages <= 1) return null;

  return (
    <nav
      aria-label="Pagination"
      className="flex flex-wrap items-center justify-between gap-3 pt-5 text-xs"
    >
      <span className="text-gray-400">
        Showing {(page - 1) * size + 1}–{Math.min(page * size, total)} of{' '}
        {total}
      </span>
      <div className="flex items-center gap-2">
        <button
          type="button"
          disabled={page === 1}
          onClick={() => onChange(page - 1)}
          className="rounded-lg border px-3 py-2 disabled:opacity-40"
        >
          Previous
        </button>
        <span className="font-semibold">
          {page} / {pages}
        </span>
        <button
          type="button"
          disabled={page === pages}
          onClick={() => onChange(page + 1)}
          className="rounded-lg border px-3 py-2 disabled:opacity-40"
        >
          Next
        </button>
      </div>
    </nav>
  );
}

function paymentDue(order) {
  return Math.max(
    0,
    Number(order.total_cents || 0) - Number(order.paid_cents || 0),
  );
}

function orderPriority(order) {
  if (['rejected', 'cancelled'].includes(order.status)) return 2;
  return paymentDue(order) === 0 ? 1 : 0;
}

function paymentPriority(payment, orders) {
  const order = orders.find((o) => o.id === payment.order_id);
  return order ? orderPriority(order) : 0;
}

function TableControls({
  filter,
  setFilter,
  options,
  sort,
  setSort,
  sortOptions,
}) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <SlidersHorizontal size={15} className="text-gray-400" />
      <select
        aria-label="Filter"
        value={filter}
        onChange={(e) => setFilter(e.target.value)}
        className="rounded-xl border border-gray-200 dark:border-white/10 bg-white dark:bg-[#292a31] px-3 py-2 text-xs"
      >
        {options.map((x) => (
          <option key={x} value={x}>
            {x === 'all' ? 'All' : x}
          </option>
        ))}
      </select>
      <select
        aria-label="Sort"
        value={sort}
        onChange={(e) => setSort(e.target.value)}
        className="rounded-xl border border-gray-200 dark:border-white/10 bg-white dark:bg-[#292a31] px-3 py-2 text-xs"
      >
        {sortOptions.map(([value, label]) => (
          <option key={value} value={value}>
            {label}
          </option>
        ))}
      </select>
    </div>
  );
}
function PaymentBadge({ order }) {
  const due = Math.max(0, order.total_cents - (order.paid_cents || 0));
  return (
    <Status
      value={
        due === 0 ? 'paid' : (order.paid_cents || 0) > 0 ? 'partial' : 'unpaid'
      }
    />
  );
}
function DualStatus({ order }) {
  return (
    <div className="flex flex-wrap gap-1">
      <Status value={order.status} />
      {!['rejected', 'cancelled'].includes(order.status) && (
        <PaymentBadge order={order} />
      )}
    </div>
  );
}
function BalanceChart({ orders, paid }) {
  const rows = Array.from({ length: 7 }, (_, n) => {
    const day = new Date();
    day.setDate(day.getDate() - 6 + n);
    const key = day.toISOString().slice(0, 10);
    const list = orders.filter(
      (o) =>
        String(o.created_at || '').slice(0, 10) === key &&
        !['rejected', 'cancelled'].includes(o.status),
    );
    return {
      key,
      label: day.toLocaleDateString('en', { month: 'short', day: 'numeric' }),
      due: list.reduce(
        (s, o) => s + Math.max(0, o.total_cents - (o.paid_cents || 0)),
        0,
      ),
      paid: paid
        .filter((p) => String(p.created_at || '').slice(0, 10) === key)
        .reduce((s, p) => s + p.amount_cents, 0),
    };
  });
  const max = Math.max(1, ...rows.flatMap((x) => [x.due, x.paid]));
  return (
    <div className="space-y-4">
      <div className="flex gap-4 text-xs text-gray-500">
        <span>🟣 Due</span>
        <span>🟢 Paid</span>
      </div>
      <div className="flex items-end gap-3 h-44">
        {rows.map((r) => (
          <div
            key={r.key}
            className="flex-1 min-w-0 h-full flex flex-col justify-end items-center gap-1"
            title={`${r.label}: Due ${money(r.due)}, Paid ${money(r.paid)}`}
          >
            <div className="w-full flex items-end justify-center gap-1 h-[135px]">
              <div
                className="bg-violet-400 rounded-t w-1/3 min-h-[2px]"
                style={{ height: `${(r.due / max) * 100}%` }}
              />
              <div
                className="bg-emerald-400 rounded-t w-1/3 min-h-[2px]"
                style={{ height: `${(r.paid / max) * 100}%` }}
              />
            </div>
            <span className="text-[9px] text-gray-400 whitespace-nowrap">
              {r.label}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
export default function Dashboard({ initial, initialTab = 'overview' }) {
  const router = useRouter();
  const pathname = usePathname();
  const [notificationCounts, setNotificationCounts] = useState({}),
    [data, setData] = useState(initial),
    [tab, setTab] = useState(initialTab),
    [modal, setModal] = useState(null),
    [search, setSearch] = useState(''),
    [filter, setFilter] = useState('all'),
    [sort, setSort] = useState('newest'),
    [dark, setDark] = useState(false),
    [busy, start] = useTransition(),
    [error, setError] = useState(''),
    [page, setPage] = useState(1);
  const admin = ['admin', 'moderator'].includes(data.user.role),
    superAdmin = data.user.role === 'admin',
    tabs = admin ? adminTabs : dealerTabs;
  function navigate(nextTab, nextFilter = 'all') {
    if (notificationCounts[nextTab]) {
      fetch('/api/activity-notifications', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ section: nextTab }) })
        .then((response) => { if (response.ok) setNotificationCounts((previous) => ({ ...previous, [nextTab]: 0 })); })
        .catch(() => {});
    }
    setTab(nextTab);
    setSearch('');
    setFilter(nextFilter);
    setSort('newest');
    setPage(1);
    router.push(nextTab === 'overview' ? '/dashboard' : `/${nextTab}`);
  }

  useEffect(() => {
    const next =
      pathname === '/dashboard' || pathname === '/'
        ? 'overview'
        : pathname?.split('/')[1];
    if (next !== tab && tabs.some(([id]) => id === next)) {
      setTab(next);
      setSearch('');
      setFilter('all');
      setSort('newest');
      setPage(1);
    }
  }, [pathname]);

  useEffect(() => {
    const saved = localStorage.getItem('millboard-theme') === 'dark';
    setDark(saved);
    document.documentElement.classList.toggle('dark', saved);
  }, []);
  function theme() {
    const next = !dark;
    setDark(next);
    document.documentElement.classList.toggle('dark', next);
    localStorage.setItem('millboard-theme', next);
  }
  async function reload() {
    const r = await refresh();
    if (r.data) setData(r.data);
  }
  async function done() {
    setModal(null);
    setError('');
    await reload();
  }
  function perform(fn) {
    setError('');
    start(async () => {
      const r = await fn();
      if (r?.error) setError(r.error);
      else await done();
    });
  }
  useEffect(() => {
    setPage(1);
  }, [search, filter, sort, tab]);
  const filteredProducts = data.products
    .filter(
      (p) =>
        [
          p.name,
          p.sku,
          p.feed_code,
          p.category,
          p.category_group,
          p.type_species,
        ].some((x) =>
          String(x || '')
            .toLowerCase()
            .replace(/\s+/g, '')
            .includes(search.toLowerCase().replace(/\s+/g, '')),
        ) &&
        (filter === 'all' ||
          p.category === filter ||
          (filter === 'In stock' && p.stock > 0) ||
          (filter === 'Out of stock' && p.stock === 0)),
    )
    .sort((a, b) =>
      sort === 'name'
        ? a.name.localeCompare(b.name)
        : sort === 'priceAsc'
          ? a.price_cents - b.price_cents
          : sort === 'priceDesc'
            ? b.price_cents - a.price_cents
            : sort === 'stockAsc'
              ? a.stock - b.stock
              : sort === 'stockDesc'
                ? b.stock - a.stock
                : b.id - a.id,
    );
  const filteredUsers = data.users
    .filter(
      (u) =>
        [
          u.name,
          u.email,
          u.phone,
          u.address,
          u.dealer_code,
          u.mill_code,
          u.role,
        ].some((x) =>
          String(x ?? '')
            .toLowerCase()
            .includes(search.toLowerCase()),
        ) &&
        (filter === 'all' || u.status === filter),
    )
    .sort((a, b) =>
      sort === 'name'
        ? a.name.localeCompare(b.name)
        : sort === 'oldest'
          ? a.id - b.id
          : sort === 'email'
            ? a.email.localeCompare(b.email)
            : b.id - a.id,
    );
  const filteredOrders = data.orders
    .filter(
      (o) =>
        [
          String(o.id),
          o.order_code,
          o.customer,
          o.customer_code,
          o.status,
        ].some((x) =>
          String(x || '')
            .toLowerCase()
            .includes(search.toLowerCase()),
        ) &&
        (filter === 'all' || o.status === filter),
    )
    .sort(
      (a, b) =>
        orderPriority(a) - orderPriority(b) ||
        (sort === 'oldest'
          ? a.id - b.id
          : sort === 'amountAsc'
            ? a.total_cents - b.total_cents
            : sort === 'amountDesc'
              ? b.total_cents - a.total_cents
              : b.id - a.id),
    );
  const filteredPayments = data.payments
    .filter(
      (p) =>
        [p.reference, p.order_code, p.customer_code, p.customer, p.method].some(
          (x) =>
            String(x || '')
              .toLowerCase()
              .includes(search.toLowerCase()),
        ) &&
        (filter === 'all' || p.method === filter),
    )
    .sort(
      (a, b) =>
        paymentPriority(a, data.orders) - paymentPriority(b, data.orders) ||
        (sort === 'oldest'
          ? a.id - b.id
          : sort === 'amountAsc'
            ? a.amount_cents - b.amount_cents
            : sort === 'amountDesc'
              ? b.amount_cents - a.amount_cents
              : b.id - a.id),
    );
  const pageSize = tab === 'products' ? 8 : 10;
  const paged = (records) =>
    records.slice((page - 1) * pageSize, page * pageSize);
  const dueOrders = data.orders
    .filter(
      (o) => !['rejected', 'cancelled'].includes(o.status) && paymentDue(o) > 0,
    )
    .sort((a, b) => paymentDue(b) - paymentDue(a));
  const openCustomer = (record) => {
    const customer = data.users.find(
      (u) =>
        u.id === record.user_id ||
        (u.dealer_code || u.mill_code) === record.customer_code,
    );
    setModal(
      customer
        ? { type: 'userDetails', item: customer }
        : { type: 'customerInfo', item: record },
    );
  };
  const totalAvailable = data.products.reduce((n, p) => n + p.stock, 0);
  const openProduct = (p) => setModal({ type: 'productDetails', item: p });
  return (
    <div className="min-h-screen flex bg-[#f4f4f6] dark:bg-[#15161b]">

      <aside className="hidden md:flex w-[72px] fixed top-5 bottom-5 left-5 bg-white/95 dark:bg-[#222329]/95 backdrop-blur-xl border border-gray-100 dark:border-white/10 shadow-xl rounded-[12px] flex-col items-center py-6 z-30">
        <div className="font-display font-black text-2xl text-accent-600 mb-12 tracking-tighter">
          M<span className="text-gray-800 dark:text-white">.</span>
        </div>
        <div className="flex flex-col gap-4 w-full px-3">
          {tabs.map(([id, label, Icon]) => (
            <button
              key={id}
              title={label}
              aria-label={label}
              onClick={() => {
                navigate(id);
              }}
              className={`relative w-full h-12 rounded-xl flex items-center justify-center transition-colors ${tab === id ? 'bg-accent-100 text-accent-600 dark:bg-accent-500/20' : 'text-gray-400 hover:bg-gray-100 dark:hover:bg-white/10'}`}
            >
              <Icon size={20} />
              {!!notificationCounts[id] && <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-red-600 text-white text-[10px] font-bold flex items-center justify-center">{notificationCounts[id] > 20 ? '20+' : notificationCounts[id]}</span>}
            </button>
          ))}
        </div>
        <div className="mt-auto flex flex-col items-center gap-5 text-gray-400">
          <button title="Change theme" onClick={theme}>
            {dark ? <Sun size={20} /> : <Moon size={20} />}
          </button>
          <button
            title="Log out"
            onClick={async () => {
              await logout();
              window.location.reload();
            }}
          >
            <LogOut size={20} />
          </button>
        </div>
      </aside>
      <div className="flex-1 min-w-0 md:ml-[112px] pb-24 md:pb-0 pt-7">
        <main className="px-4 sm:px-8 lg:px-10 pb-10 max-w-[1600px] mx-auto">
          <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 mb-6">
            <div>
              <h1 className="font-display text-[26px] sm:text-[32px] font-semibold tracking-tight">
                {tab === 'overview'
                  ? `Welcome back, ${String(data.user.name || 'User').split(' ')[0]}`
                  : tabs.find((t) => t[0] === tab)?.[1]}
              </h1>
              <p className="text-xs sm:text-sm text-gray-400 mt-2">
                {tab === 'overview'
                  ? 'Here’s a clear overview of your business performance and activity.'
                  : {
                      users: 'Manage your dealer accounts and access.',
                      products:
                        'Browse, inspect and manage your product catalog.',
                      orders: 'Review and manage orders from one place.',
                      payments: 'All recorded payment transactions.',
                      stats: 'Business insights and performance metrics.',
                      history: 'Your completed purchase history.',
                      profile: 'Manage your account details and password.',
                    }[tab]}
              </p>
            </div>
            <div className="flex gap-2 items-center">
              <ActivityNotifications onNavigate={navigate} onCountsChange={setNotificationCounts} />
              {superAdmin && ['overview', 'users'].includes(tab) && (
                <Primary
                  type="button"
                  onClick={() => setModal({ type: 'userForm' })}
                >
                  <Plus size={15} /> Add user
                </Primary>
              )}
              {admin && tab === 'products' && (
                <Primary
                  type="button"
                  onClick={() => setModal({ type: 'productForm' })}
                >
                  <Plus size={15} /> Add product
                </Primary>
              )}
              <button
                onClick={() => perform(reload)}
                title="Refresh"
                className="rounded-full bg-white dark:bg-[#222329] p-3 text-gray-500"
              >
                <RefreshCw size={16} />
              </button>
            </div>
          </div>
          {tab === 'overview' && (
            <>
              <div className="grid grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6 gap-3 sm:gap-4 mb-5">
                <Stat
                  label={admin ? 'Total customers' : 'My orders'}
                  value={
                    admin
                      ? (data.stats.customers ??
                        data.users.filter((u) =>
                          ['dealer', 'mill'].includes(u.role),
                        ).length)
                      : data.stats.orders
                  }
                  icon={Users}
                  sub={admin ? 'Dealers and mills' : 'All my orders'}
                />
                <Stat
                  label={admin ? 'Sales revenue' : 'Total purchases'}
                  value={money(
                    admin
                      ? data.stats.revenue
                      : data.payments.reduce(
                          (s, p) => s + Number(p.amount_cents || 0),
                          0,
                        ),
                  )}
                  icon={Wallet}
                  sub={admin ? 'Verified payments' : 'Payments actually made'}
                />
                <Stat
                  label="Total due"
                  value={money(data.stats.due)}
                  icon={CreditCard}
                  sub="Click to view balances"
                  onClick={() => setModal({ type: 'dueList' })}
                />
                {admin && (
                  <>
                    <Stat
                      label="Stock units"
                      value={totalAvailable}
                      icon={Package}
                      sub="Bags available"
                    />
                    <Stat
                      label="Stock categories"
                      value={data.stats.categories}
                      icon={Package}
                      sub="Distinct feed types"
                    />
                  </>
                )}
                <Stat
                  label="Pending orders"
                  value={data.stats.pending}
                  icon={ShoppingBag}
                  sub="Click to review"
                  onClick={() => {
                    navigate('orders', 'pending');
                  }}
                />
              </div>
              <div className="grid xl:grid-cols-[1.7fr_1fr] gap-4">
                <Card className="p-5 sm:p-6">
                  <SectionHeader
                    title={admin ? 'Recent orders' : 'Recent completed orders'}
                    subtitle="Latest order activity"
                    action={
                      <button
                        onClick={() => navigate('orders')}
                        className="text-xs text-accent-600 font-bold flex items-center"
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
                    <DataTable
                      headers={[
                        'Order',
                        'Customer',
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
                              {o.order_code || `#${o.id}`}
                            </td>
                            <td className={td}>
                              {o.customer_code || o.customer}
                            </td>
                            <td className={td}>{money(o.total_cents)}</td>
                            <td className={td}>{money(o.paid_cents || 0)}</td>
                            <td className={td}>
                              {money(
                                Math.max(
                                  0,
                                  o.total_cents - (o.paid_cents || 0),
                                ),
                              )}
                            </td>
                            <td className={td}>
                              <DualStatus order={o} />
                            </td>
                          </tr>
                        ))}
                    </DataTable>
                  ) : (
                    <Empty message="No matching orders yet." />
                  )}
                </Card>
                <Card className="p-5 sm:p-6">
                  <SectionHeader
                    title={
                      admin
                        ? 'Daily due vs paid'
                        : 'My daily purchases vs payments'
                    }
                    subtitle="Last seven days"
                  />
                  <BalanceChart orders={data.orders} paid={data.payments} />
                </Card>
              </div>
              {!admin && (
                <Card className="p-5 sm:p-6 mt-5">
                  <SectionHeader
                    title="Orders with outstanding balances"
                    action={
                      <button
                        onClick={() => setModal({ type: 'dueList' })}
                        className="text-xs text-accent-600 font-bold"
                      >
                        View all due
                      </button>
                    }
                  />
                  {data.orders.some(
                    (o) =>
                      !['rejected', 'cancelled'].includes(o.status) &&
                      o.total_cents > (o.paid_cents || 0),
                  ) ? (
                    <DataTable
                      headers={[
                        'Order',
                        'Placed',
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
                            o.total_cents > (o.paid_cents || 0),
                        )
                        .slice(0, 5)
                        .map((o) => (
                          <tr key={o.id}>
                            <td className={td}>{o.order_code || o.id}</td>
                            <td className={td}>{date(o.created_at)}</td>
                            <td className={td}>{money(o.total_cents)}</td>
                            <td className={td}>{money(o.paid_cents || 0)}</td>
                            <td className={td}>
                              {money(o.total_cents - (o.paid_cents || 0))}
                            </td>
                            <td className={td}>
                              <DualStatus order={o} />
                            </td>
                          </tr>
                        ))}
                    </DataTable>
                  ) : (
                    <Empty message="No outstanding balances." />
                  )}
                </Card>
              )}
            </>
          )}
          {['users', 'products', 'orders', 'payments', 'history'].includes(
            tab,
          ) && (
            <Card className="p-4 sm:p-6">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-5">
                <h2 className="font-display font-semibold text-lg">
                  {
                    {
                      users: 'Customer list',
                      products: 'Product catalog',
                      orders: 'Order management',
                      payments: 'Payment records',
                      history: 'Purchase history',
                    }[tab]
                  }
                </h2>
                {['users', 'products', 'orders', 'payments'].includes(tab) && (
                  <div className="relative">
                    <Search
                      size={16}
                      className="absolute top-3 left-3 text-gray-400"
                    />
                    <input
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      placeholder="Search records..."
                      className="h-10 w-full sm:w-64 rounded-xl bg-gray-50 dark:bg-white/5 pl-10 pr-4 text-xs outline-none focus:ring-2 focus:ring-accent-500"
                    />
                  </div>
                )}
                {['users', 'products', 'orders', 'payments'].includes(tab) && (
                  <TableControls
                    filter={filter}
                    setFilter={setFilter}
                    options={
                      tab === 'users'
                        ? ['all', 'active', 'inactive']
                        : tab === 'products'
                          ? [
                              'all',
                              ...new Set(data.products.map((p) => p.category)),
                              'In stock',
                              'Out of stock',
                            ]
                          : tab === 'orders'
                            ? [
                                'all',
                                'pending',
                                'approved',
                                'delivered',
                                'rejected',
                                'cancelled',
                                'completed',
                              ]
                            : [
                                'all',
                                ...new Set(data.payments.map((p) => p.method)),
                              ]
                    }
                    sort={sort}
                    setSort={setSort}
                    sortOptions={
                      tab === 'users'
                        ? [
                            ['newest', 'Newest'],
                            ['oldest', 'Oldest'],
                            ['name', 'Name A–Z'],
                            ['email', 'Email A–Z'],
                          ]
                        : tab === 'products'
                          ? [
                              ['newest', 'Newest'],
                              ['name', 'Name A–Z'],
                              ['priceAsc', 'Price low–high'],
                              ['priceDesc', 'Price high–low'],
                              ['stockAsc', 'Stock low–high'],
                              ['stockDesc', 'Stock high–low'],
                            ]
                          : [
                              ['newest', 'Newest'],
                              ['oldest', 'Oldest'],
                              ['amountAsc', 'Amount low–high'],
                              ['amountDesc', 'Amount high–low'],
                            ]
                    }
                  />
                )}
              </div>
              {tab === 'users' &&
                (filteredUsers.length ? (
                  <DataTable
                    headers={[
                      'Customer ID',
                      'Name',
                      'Email',
                      'Phone',
                      'Address',
                      'Joined',
                      'Status',
                      'Actions',
                    ]}
                  >
                    {paged(filteredUsers).map((u) => (
                      <tr key={u.id}>
                        <td className={`${td} font-bold text-accent-600`}>
                          <button
                            onClick={() =>
                              setModal({ type: 'userDetails', item: u })
                            }
                            className="underline underline-offset-2"
                          >
                            {u.dealer_code || u.mill_code || '—'}
                          </button>
                        </td>
                        <td className={`${td} font-bold`}>{u.name}</td>
                        <td className={td}>{u.email}</td>
                        <td className={td}>{u.phone || '—'}</td>
                        <td className={td}>{u.address || '—'}</td>
                        <td className={td}>{date(u.created_at)}</td>
                        <td className={td}>
                          <Status value={u.status} />
                        </td>
                        <td className={td}>
                          <div className="flex gap-3">
                            {superAdmin && (
                              <button
                                title="Edit user"
                                onClick={() =>
                                  setModal({ type: 'userForm', item: u })
                                }
                              >
                                <Pencil size={16} />
                              </button>
                            )}
                            {superAdmin && (
                              <button
                                title="Deactivate user"
                                className="text-red-500"
                                onClick={() =>
                                  setModal({
                                    type: 'confirm',
                                    message: `Deactivate ${u.name}? Their transaction history will be retained.`,
                                    action: () => removeUser(u.id),
                                  })
                                }
                              >
                                <Trash2 size={16} />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </DataTable>
                ) : (
                  <Empty />
                ))}
              {tab === 'products' &&
                (filteredProducts.length ? (
                  <div className="grid sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-4">
                    {paged(filteredProducts).map((p) => (
                      <div
                        key={p.id}
                        className="border border-gray-100 dark:border-white/10 rounded-2xl overflow-hidden"
                      >
                        <button
                          onClick={() => openProduct(p)}
                          className="w-full h-36 bg-[#f0f0f7] dark:bg-white/5 flex items-center justify-center"
                        >
                          <span className="font-display text-5xl font-bold text-accent-500/30">
                            {p.name
                              .split(' ')
                              .slice(0, 2)
                              .map((x) => x[0])
                              .join('')}
                          </span>
                        </button>
                        <div className="p-4">
                          <p className="text-[11px] font-bold text-accent-600">
                            {p.category}
                          </p>
                          <button
                            onClick={() => openProduct(p)}
                            className="text-left font-bold text-sm mt-1 line-clamp-1"
                          >
                            {p.name} ({p.feed_code || p.sku},
                            {p.bag_size_kg || p.weight})
                          </button>
                          <p className="text-[11px] text-gray-400 mt-1">
                            {p.weight || p.unit} ·{p.stock} in stock
                          </p>
                          <div className="flex items-center justify-between mt-4">
                            <span className="font-display font-bold">
                              {money(p.price_cents)}
                            </span>
                            <div className="flex items-center gap-3">
                              <button
                                onClick={() => openProduct(p)}
                                className="text-xs font-bold text-accent-600"
                              >
                                Details
                              </button>
                              {admin && (
                                <>
                                  <button
                                    title="Edit"
                                    onClick={() =>
                                      setModal({ type: 'productForm', item: p })
                                    }
                                  >
                                    <Pencil size={15} />
                                  </button>
                                  <button
                                    title="Deactivate"
                                    onClick={() =>
                                      setModal({
                                        type: 'confirm',
                                        message: `Hide ${p.name} from dealer browsing? Existing orders remain intact.`,
                                        action: () => removeProduct(p.id),
                                      })
                                    }
                                    className="text-red-500"
                                  >
                                    <Trash2 size={15} />
                                  </button>
                                </>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <Empty message="No matching products." />
                ))}
              {tab === 'orders' &&
                (filteredOrders.length ? (
                  <DataTable
                    headers={[
                      'Order ID',
                      'Customer ID',
                      'Items',
                      'Total',
                      'Paid',
                      'Due',
                      'Status',
                      'Actions',
                    ]}
                  >
                    {paged(filteredOrders).map((o) => (
                      <tr key={o.id}>
                        <td className={`${td} font-bold`}>
                          {o.order_code ||
                            `ORDER-${String(o.id).padStart(10, '0')}`}
                          <div className="text-gray-400 font-normal mt-1">
                            {date(o.created_at)}
                          </div>
                        </td>
                        <td className={td}>
                          <CustomerBadge record={o} onClick={openCustomer} />
                        </td>
                        <td className={td}>
                          <button
                            onClick={() =>
                              setModal({ type: 'orderDetails', item: o })
                            }
                            className="text-accent-600 font-bold"
                          >
                            {o.items.length} items · View
                          </button>
                        </td>
                        <td className={`${td} font-semibold`}>
                          {money(o.total_cents)}
                        </td>
                        <td className={td}>{money(o.paid_cents || 0)}</td>
                        <td className={td}>
                          {money(
                            Math.max(0, o.total_cents - (o.paid_cents || 0)),
                          )}
                        </td>
                        <td className={td}>
                          <DualStatus order={o} />
                        </td>
                        <td className={td}>
                          <div className="flex flex-wrap gap-2">
                            {admin && o.status === 'pending' && (
                              <>
                                <button
                                  className="text-green-600 font-bold"
                                  disabled={busy}
                                  onClick={() =>
                                    perform(() => updateOrder(o.id, 'approve'))
                                  }
                                >
                                  Approve
                                </button>
                                <button
                                  className="text-red-500 font-bold"
                                  disabled={busy}
                                  onClick={() =>
                                    setModal({
                                      type: 'confirm',
                                      message:
                                        'Reject this order and restore reserved stock?',
                                      action: () => updateOrder(o.id, 'reject'),
                                    })
                                  }
                                >
                                  Reject
                                </button>
                              </>
                            )}
                            {false && !admin && o.status === 'pending' && (
                              <button
                                className="text-red-500 font-bold"
                                onClick={() =>
                                  setModal({
                                    type: 'confirm',
                                    message:
                                      'Cancel this order and restore stock?',
                                    action: () => updateOrder(o.id, 'cancel'),
                                  })
                                }
                              >
                                Cancel
                              </button>
                            )}
                            {admin && o.status === 'approved' && (
                              <button
                                className="text-green-600 font-bold"
                                disabled={busy}
                                onClick={() =>
                                  perform(() => updateOrder(o.id, 'deliver'))
                                }
                              >
                                Mark delivered
                              </button>
                            )}
                            {admin &&
                              ['approved', 'delivered'].includes(o.status) &&
                              o.total_cents > (o.paid_cents || 0) && (
                                <button
                                  className="text-accent-600 font-bold"
                                  onClick={() =>
                                    setModal({ type: 'payment', item: o })
                                  }
                                >
                                  Verify payment
                                </button>
                              )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </DataTable>
                ) : (
                  <Empty message="No orders yet." />
                ))}
              {tab === 'payments' &&
                (filteredPayments.length ? (
                  <DataTable
                    headers={[
                      'Reference',
                      'Order ID',
                      'Customer ID',
                      'Method',
                      'Order total',
                      'Paid',
                      'Due',
                      'Date',
                      'Status',
                    ]}
                  >
                    {paged(filteredPayments).map((p) => (
                      <tr key={p.id}>
                        <td className={`${td} font-bold`}>{p.reference}</td>
                        <td className={td}>
                          {p.order_code ||
                            `ORDER-${String(p.order_id).padStart(10, '0')}`}
                        </td>
                        <td className={td}>
                          <CustomerBadge record={p} onClick={openCustomer} />
                        </td>
                        <td className={td}>{p.method}</td>
                        <td className={td}>
                          {money(
                            data.orders.find((o) => o.id === p.order_id)
                              ?.total_cents || 0,
                          )}
                        </td>
                        <td className={`${td} font-bold`}>
                          {money(p.amount_cents)}
                        </td>
                        <td className={td}>
                          {money(
                            Math.max(
                              0,
                              (data.orders.find((o) => o.id === p.order_id)
                                ?.total_cents || 0) -
                                (data.orders.find((o) => o.id === p.order_id)
                                  ?.paid_cents || 0),
                            ),
                          )}
                        </td>
                        <td className={td}>{date(p.created_at)}</td>
                        <td className={td}>
                          <Status
                            value={
                              (data.orders.find((o) => o.id === p.order_id)
                                ?.total_cents || 0) <=
                              (data.orders.find((o) => o.id === p.order_id)
                                ?.paid_cents || 0)
                                ? 'paid'
                                : 'partial'
                            }
                          />
                        </td>
                      </tr>
                    ))}
                  </DataTable>
                ) : (
                  <Empty message="No payments have been recorded." />
                ))}
              {tab === 'history' &&
                (data.orders.filter((o) =>
                  ['completed', 'delivered'].includes(o.status),
                ).length ? (
                  <DataTable
                    headers={['Order', 'Items', 'Total', 'Date', 'Status']}
                  >
                    {paged(
                      data.orders
                        .filter((o) =>
                          ['completed', 'delivered'].includes(o.status),
                        )
                        .sort(
                          (a, b) =>
                            orderPriority(a) - orderPriority(b) || b.id - a.id,
                        ),
                    ).map((o) => (
                      <tr key={o.id}>
                        <td className={`${td} font-bold`}>#{o.id}</td>
                        <td className={td}>
                          <button
                            onClick={() =>
                              setModal({ type: 'orderDetails', item: o })
                            }
                            className="text-accent-600"
                          >
                            View
                            {o.items.length} items
                          </button>
                        </td>
                        <td className={td}>{money(o.total_cents)}</td>
                        <td className={td}>{date(o.created_at)}</td>
                        <td className={td}>
                          <Status value={o.status} />
                        </td>
                      </tr>
                    ))}
                  </DataTable>
                ) : (
                  <Empty message="Your completed purchases will appear here." />
                ))}
              <Pagination
                page={page}
                size={pageSize}
                total={
                  {
                    users: filteredUsers.length,
                    products: filteredProducts.length,
                    orders: filteredOrders.length,
                    payments: filteredPayments.length,
                    history: data.orders.filter((o) =>
                      ['completed', 'delivered'].includes(o.status),
                    ).length,
                  }[tab] || 0
                }
                onChange={setPage}
              />
            </Card>
          )}
          {tab === 'profile' && (
            <Card className="p-5 sm:p-8 max-w-2xl">
              <SectionHeader
                title="Edit profile"
                subtitle="Update your contact information and password. Your account ID cannot be changed."
              />
              <button
                type="button"
                onClick={theme}
                className="mb-5 flex items-center gap-2 text-xs font-semibold text-accent-600"
              >
                {dark ? <Sun size={16} /> : <Moon size={16} />} Switch to
                {dark ? 'light' : 'dark'} mode
              </button>
              <ProfileForm user={data.user} onDone={done} />
            </Card>
          )}
          {tab === 'stats' && (
            <>
              <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-5">
                <Stat
                  label="Total orders"
                  value={data.stats.orders}
                  icon={ShoppingBag}
                  sub="All order records"
                />
                <Stat
                  label="Collected payments"
                  value={money(data.stats.revenue)}
                  icon={CreditCard}
                  sub="Processed payments"
                />
                <Stat
                  label="Completed sales"
                  value={money(data.stats.sales)}
                  icon={Wallet}
                  sub="Completed orders"
                />
                <Stat
                  label="Awaiting approval"
                  value={data.stats.pending}
                  icon={Package}
                  sub="Pending orders"
                />
              </div>
              <div className="grid lg:grid-cols-2 gap-4">
                <Card className="p-6">
                  <SectionHeader
                    title="Order breakdown"
                    subtitle="Status distribution"
                  />
                  {[
                    'pending',
                    'approved',
                    'delivered',
                    'rejected',
                    'cancelled',
                  ].map((status) => {
                    const count = data.orders.filter(
                      (o) => o.status === status,
                    ).length;
                    return (
                      <div key={status} className="mb-5">
                        <div className="flex justify-between text-xs mb-2">
                          <span className="capitalize">{status}</span>
                          <span className="font-bold">{count}</span>
                        </div>
                        <div className="h-2 bg-gray-100 dark:bg-white/10 rounded-full">
                          <div
                            className="h-2 rounded-full bg-accent-500"
                            style={{
                              width: `${data.orders.length ? (count / data.orders.length) * 100 : 0}%`,
                            }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </Card>
                <Card className="p-6">
                  <SectionHeader
                    title="Inventory overview"
                    subtitle="Products needing attention"
                  />
                  {data.products
                    .filter((p) => p.stock < 25)
                    .slice(0, 7)
                    .map((p) => (
                      <div
                        key={p.id}
                        className="flex justify-between border-b border-gray-100 dark:border-white/5 py-3 text-xs"
                      >
                        <span>{p.name}</span>
                        <span className="font-bold">{p.stock} left</span>
                      </div>
                    ))}
                  {!data.products.some((p) => p.stock < 25) && (
                    <Empty message="All products have healthy stock." />
                  )}
                </Card>
              </div>
            </>
          )}
          {error && (
            <p role="alert" className="mt-4 text-red-500 text-sm">
              {error}
            </p>
          )}
        </main>
      </div>
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 dark:bg-[#222329]/95 backdrop-blur-md border-t border-gray-100 dark:border-white/10 px-2 pb-[max(8px,env(safe-area-inset-bottom))] pt-2 flex justify-around">
        {tabs.map(([id, label, Icon]) => (
          <button
            key={id}
            onClick={() => {
              navigate(id);
              window.scrollTo(0, 0);
            }}
            className={`relative min-w-0 flex-1 flex flex-col items-center gap-1 p-1 rounded-xl ${tab === id ? 'text-accent-600' : 'text-gray-400'}`}
          >
            <Icon size={19} />
            {!!notificationCounts[id] && <span className="absolute top-0 right-1 min-w-[16px] h-[16px] px-1 rounded-full bg-red-600 text-white text-[9px] font-bold flex items-center justify-center">{notificationCounts[id] > 20 ? '20+' : notificationCounts[id]}</span>}
            <span className="text-[9px] font-bold truncate max-w-full">
              {label}
            </span>
          </button>
        ))}
      </nav>
      {modal && (
        <Modal
          title={
            {
              userForm: modal.item ? 'Edit user' : 'Add new user',
              productForm: modal.item ? 'Edit product' : 'Add new product',
              productDetails: 'Product details',
              payment: 'Verify payment',
              orderDetails: `Order #${modal.item?.id}`,
              quantity: 'Edit order quantity',
              confirm: 'Confirm action',
              dueList: 'Outstanding balances',
              userDetails: `Customer ${modal.item?.dealer_code || modal.item?.mill_code || ''}`,
              customerInfo: 'Customer details',
            }[modal.type]
          }
          onClose={() => setModal(null)}
          wide={['productForm', 'orderDetails'].includes(modal.type)}
        >
          {modal.type === 'dueList' && (
            <div className="space-y-3">
              {dueOrders.length ? (
                <DataTable
                  headers={['Order', 'Customer', 'Total', 'Paid', 'Due']}
                >
                  {dueOrders.map((o) => (
                    <tr key={o.id}>
                      <td className={td}>
                        <button
                          type="button"
                          onClick={() =>
                            setModal({ type: 'orderDetails', item: o })
                          }
                          className="text-accent-600 font-semibold underline underline-offset-2"
                        >
                          {o.order_code || o.id}
                        </button>
                      </td>
                      <td className={td}>{o.customer_code || o.customer}</td>
                      <td className={td}>{money(o.total_cents)}</td>
                      <td className={td}>{money(o.paid_cents || 0)}</td>
                      <td className={`${td} font-bold`}>
                        {money(o.total_cents - (o.paid_cents || 0))}
                      </td>
                    </tr>
                  ))}
                </DataTable>
              ) : (
                <Empty message="No outstanding balances." />
              )}
            </div>
          )}
          {modal.type === 'customerInfo' && (
            <div className="space-y-3 text-sm">
              <p>
                <strong>Name:</strong> {modal.item.customer || '—'}
              </p>
              <p>
                <strong>Customer ID:</strong> {modal.item.customer_code || '—'}
              </p>
              <p>
                <strong>Email:</strong> {modal.item.customer_email || '—'}
              </p>
              <p>
                <strong>Phone:</strong> {modal.item.customer_phone || '—'}
              </p>
              <p>
                <strong>Address:</strong> {modal.item.customer_address || '—'}
              </p>
              <p>
                <strong>Status:</strong> {modal.item.customer_status || '—'}
              </p>
            </div>
          )}
          {modal.type === 'userDetails' &&
            (() => {
              const u = modal.item;
              const orders = data.orders.filter((o) => o.user_id === u.id);
              const payments = data.payments.filter((p) => p.user_id === u.id);
              return (
                <div className="space-y-4">
                  <p className="text-sm">
                    {u.name} ·{u.email} ·{u.phone || 'No phone'}
                  </p>
                  <div className="grid grid-cols-3 gap-3">
                    {[
                      ['Orders', orders.length],
                      [
                        'Paid',
                        money(payments.reduce((s, p) => s + p.amount_cents, 0)),
                      ],
                      [
                        'Due',
                        money(
                          orders
                            .filter(
                              (o) =>
                                !['rejected', 'cancelled'].includes(o.status),
                            )
                            .reduce(
                              (s, o) =>
                                s +
                                Math.max(
                                  0,
                                  o.total_cents - (o.paid_cents || 0),
                                ),
                              0,
                            ),
                        ),
                      ],
                    ].map(([k, v]) => (
                      <div
                        key={k}
                        className="rounded-xl bg-gray-50 dark:bg-white/5 p-3"
                      >
                        <p className="text-xs text-gray-400">{k}</p>
                        <p className="font-bold mt-2">{v}</p>
                      </div>
                    ))}
                  </div>
                  <h3 className="font-semibold text-sm">Recent purchases</h3>
                  {orders.length ? (
                    <DataTable
                      headers={['Order', 'Items', 'Total', 'Paid', 'Due']}
                    >
                      {orders.slice(0, 5).map((o) => (
                        <tr key={o.id}>
                          <td className={td}>{o.order_code || o.id}</td>
                          <td className={td}>
                            {o.items
                              .map((i) => `${i.product_name} × ${i.quantity}`)
                              .join(', ')}
                          </td>
                          <td className={td}>{money(o.total_cents)}</td>
                          <td className={td}>{money(o.paid_cents || 0)}</td>
                          <td className={td}>
                            {money(
                              Math.max(0, o.total_cents - (o.paid_cents || 0)),
                            )}
                          </td>
                        </tr>
                      ))}
                    </DataTable>
                  ) : (
                    <Empty message="No purchases yet." />
                  )}
                </div>
              );
            })()}
          {modal.type === 'userForm' && (
            <UserForm item={modal.item} onDone={done} />
          )}
          {modal.type === 'productForm' && (
            <ProductForm item={modal.item} onDone={done} />
          )}
          {modal.type === 'productDetails' && (
            <ProductDetails
              product={modal.item}
              admin={admin}
              onDone={done}
              onEdit={() => setModal({ type: 'productForm', item: modal.item })}
            />
          )}
          {modal.type === 'payment' && (
            <PaymentForm order={modal.item} onDone={done} />
          )}
          {modal.type === 'quantity' && (
            <QuantityForm order={modal.order} item={modal.item} onDone={done} />
          )}
          {modal.type === 'orderDetails' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <p className="text-sm text-gray-500">
                  Placed
                  {date(modal.item.created_at)}
                </p>
                <Status value={modal.item.status} />
              </div>
              {modal.item.items.map((i) => (
                <div
                  key={i.id}
                  className="flex items-center justify-between gap-4 border-b border-gray-100 dark:border-white/10 py-3"
                >
                  <div>
                    <p className="text-sm font-bold">
                      {i.product_name} ({i.feed_code || '—'},
                      {i.bag_size_kg || '—'} kg)
                    </p>
                    <p className="text-xs text-gray-400">
                      {i.quantity} ×{money(i.unit_price_cents)}
                    </p>
                  </div>
                  <div className="flex items-center gap-4">
                    <span className="text-sm font-bold">
                      {money(i.quantity * i.unit_price_cents)}
                    </span>
                    {false && !admin && modal.item.status === 'pending' && (
                      <button
                        className="text-accent-600 text-xs font-bold"
                        onClick={() =>
                          setModal({
                            type: 'quantity',
                            order: modal.item,
                            item: i,
                          })
                        }
                      >
                        Edit qty
                      </button>
                    )}
                  </div>
                </div>
              ))}
              <p className="text-right font-display text-lg font-bold">
                Total:
                {money(modal.item.total_cents)}
              </p>
            </div>
          )}
          {modal.type === 'confirm' && (
            <div className="space-y-5">
              <p className="text-sm text-gray-500 dark:text-gray-300">
                {modal.message}
              </p>
              <div className="flex gap-3">
                <Primary
                  type="button"
                  disabled={busy}
                  onClick={() => perform(modal.action)}
                >
                  {busy ? 'Working...' : 'Confirm'}
                </Primary>
                <button
                  onClick={() => setModal(null)}
                  className="text-xs font-bold"
                >
                  Go back
                </button>
              </div>
            </div>
          )}
          {error && (
            <p role="alert" className="text-xs text-red-500 mt-3">
              {error}
            </p>
          )}
        </Modal>
      )}
    </div>
  );
}
