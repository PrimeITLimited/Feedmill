'use client';
import Image from 'next/image';
import logo from '../assets/logoT.png';
import { td } from './DashboardPrimitives';
import { paymentDue, orderPriority, paymentPriority } from './OrderStatus';

import { CreditCard, LayoutDashboard, Package, Plus, ShoppingBag, UserRound, Users, Wallet, Truck, FileText, RotateCcw, BookOpen, ShoppingCart } from 'lucide-react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useRef, useState, useTransition } from 'react';
import { refresh, browseProducts, browseCustomers } from '../../app/actions';

import { date, Empty, money, Primary, Status } from '../ui/UI';
import { searchErpRecords } from '../../app/erp/search';
import TopBar from './TopBar';
import CoreFinance from '../operations/CoreFinance';
import DealerCart from './DealerCart';
import { Card, DataTable, CustomerBadge, Pagination, TableControls } from './DashboardPrimitives';

import DesktopSidebar from './DesktopSidebar';
import OverviewSection from './OverviewSection';
import UsersSection, { CustomerPagination } from './UsersSection';
import ProductsSection, { ProductPagination } from './ProductsSection';
import OrdersSection from './OrdersSection';
import HistorySection from './HistorySection';
import ProfileSection from './ProfileSection';
import DashboardModal from './DashboardModal';

const adminTabs = [
  ['overview', 'Overview', LayoutDashboard],
  ['users', 'Customers', Users],
  ['products', 'Products', Package],
  ['orders', 'Orders', ShoppingBag],
  ['deliveries', 'Deliveries', Truck],
  ['invoices', 'Invoices', FileText],
  ['payments', 'Payments', CreditCard],
  ['ledger', 'Customer ledger', BookOpen],
  ['profile', 'Profile', UserRound],
];
const dealerTabs = [
  ['overview', 'Overview', LayoutDashboard],
  ['products', 'Order Now', Package],
  ['cart', 'Cart', ShoppingCart],
  ['orders', 'My orders', ShoppingBag],
  ['invoices', 'My invoices', FileText],
  ['payments', 'Payment history', Wallet],
  ['ledger', 'My balance', BookOpen],
  ['profile', 'Profile', UserRound],
];

export default function Dashboard({
  initial,
  operations = null,
  initialTab = 'overview',
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const rawCatalogPage = searchParams.get('page');
  const parsedCatalogPage = Number(rawCatalogPage);
  const catalogPage = rawCatalogPage && /^[1-9]\d*$/.test(rawCatalogPage) && Number.isSafeInteger(parsedCatalogPage) ? parsedCatalogPage : 1;
  const rawLimit = searchParams.get('limit');
  const catalogLimit = [5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55, 60, 65, 70, 75, 80, 85, 90, 95, 100].includes(Number(rawLimit)) ? Number(rawLimit) : 5;
  function navigateCatalogPage(next, replace = false, limit = catalogLimit) {
    const params = new URLSearchParams(searchParams.toString());
    params.set('page', String(next));
    params.set('limit', String(limit));
    const url = `${pathname}?${params.toString()}`;
    if (replace) router.replace(url, { scroll: false });
    else router.push(url, { scroll: false });
  }
  const [notificationCounts, setNotificationCounts] = useState({}),
    [data, setData] = useState(initial),
    [tab, setTab] = useState(initialTab),
    [modal, setModal] = useState(null),
    [dark, setDark] = useState(false),
    [busy, start] = useTransition(),
    [error, setError] = useState(''),
    [page, setPage] = useState(1);
  const [collapsed, setCollapsed] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const contentRef = useRef(null);
  useEffect(() => {
    const root = document.documentElement;
    const body = document.body;
    const previous = [root.style.overflow, body.style.overflow, root.style.overscrollBehavior, body.style.overscrollBehavior];
    root.style.overflow = body.style.overflow = 'hidden';
    root.style.overscrollBehavior = body.style.overscrollBehavior = 'none';
    return () => {
      [root.style.overflow, body.style.overflow, root.style.overscrollBehavior, body.style.overscrollBehavior] = previous;
    };
  }, []);
  useEffect(() => {
    contentRef.current?.scrollTo({ top: 0, left: 0 });
  }, [pathname, tab]);
  const filter = searchParams.get('filter') || 'all';
  const sort = searchParams.get('sort') || 'newest';
  function updateCriteria(key, value) {
    const params = new URLSearchParams(window.location.search);
    params.set(key, value); params.set('page', '1'); if(key==='search'){params.set('customers_page','1');params.set('pending_page','1');}
    router.replace(`${pathname}?${params}`, { scroll: false });
  }
  const setFilter = value => updateCriteria('filter', value);
  const setSort = value => updateCriteria('sort', value);
  const search = searchParams.get('search') || '';
  const setSearch = value => updateCriteria('search', value);
  const admin = ['admin', 'moderator'].includes(data.user.role),
    superAdmin = data.user.role === 'admin',
    tabs = admin ? adminTabs : dealerTabs;
  function navigate(nextTab, nextFilter = 'all') {
    setMobileSidebarOpen(false);
    if (notificationCounts[nextTab]) {
      fetch('/api/activity-notifications', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ section: nextTab }),
      })
        .then((response) => {
          if (response.ok)
            setNotificationCounts((previous) => ({
              ...previous,
              [nextTab]: 0,
            }));
        })
        .catch(() => {});
    }
    setTab(nextTab);
        setPage(1);
    router.push(
      nextTab === 'overview'
        ? '/dashboard'
        : `/${nextTab}${nextFilter !== 'all' ? `?filter=${encodeURIComponent(nextFilter)}` : ''}`,
    );
  }

  useEffect(() => {
    const next =
      pathname === '/dashboard' || pathname === '/'
        ? 'overview'
        : pathname?.split('/')[1];
    if (next !== tab && tabs.some(([id]) => id === next)) {
      setTab(next);
            setPage(1);
    }
  }, [pathname]);

  useEffect(() => {
    const saved = localStorage.getItem('millboard-theme');
    const isDark = saved === 'dark' || saved === 'true';

    setDark(isDark);
    document.documentElement.classList.toggle('dark', isDark);
  }, []);

  function theme() {
    const next = !document.documentElement.classList.contains('dark');

    setDark(next);
    document.documentElement.classList.toggle('dark', next);
    localStorage.setItem('millboard-theme', next ? 'dark' : 'light');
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
  const [catalog, setCatalog] = useState({ products: [], categories: [], total: 0, pages: 1, page: 1, limit: 5 });
  const [catalogBusy, setCatalogBusy] = useState(true);
  const [catalogError, setCatalogError] = useState('');
  useEffect(() => {
    if (tab !== 'products' || pathname !== '/products') return;
    let active = true;
    setCatalogBusy(true);
    setCatalogError('');
    const timer = setTimeout(() => {
      browseProducts({ search: searchParams.get('search') || '', filter, sort, page: catalogPage, limit: catalogLimit }).then(result => {
        if (active) {
          setCatalog(result);
          if ((rawLimit !== null && rawLimit !== String(catalogLimit)) || result.page !== catalogPage || (rawCatalogPage !== null && rawCatalogPage !== String(catalogPage))) navigateCatalogPage(result.page, true);
        }
      }).catch(() => { if (active) setCatalogError('Unable to load products. Try refreshing.'); })
        .finally(() => { if (active) setCatalogBusy(false); });
    }, 180);
    return () => { active = false; clearTimeout(timer); };
  }, [tab, pathname, searchParams.get('search'), filter, sort, catalogPage, rawCatalogPage, catalogLimit, rawLimit, data]);
  const [customers, setCustomers] = useState({ users: [], total: 0, pages: 1, page: 1, limit: 5 });
  const [customersBusy, setCustomersBusy] = useState(true);
  const [customersError, setCustomersError] = useState('');
  useEffect(() => {
    if (tab !== 'users' || pathname !== '/users') return;
    let active = true;
    setCustomersBusy(true);
    setCustomersError('');
    const timer = setTimeout(() => {
      browseCustomers({ search: searchParams.get('search') || '', filter, sort, page: catalogPage, limit: catalogLimit }).then(result => {
        if (!active) return;
        setCustomers(result);
        if ((rawLimit !== null && rawLimit !== String(catalogLimit)) || result.page !== catalogPage || (rawCatalogPage !== null && rawCatalogPage !== String(catalogPage))) navigateCatalogPage(result.page, true);
      }).catch(() => { if (active) setCustomersError('Unable to load customers. Try refreshing.'); })
        .finally(() => { if (active) setCustomersBusy(false); });
    }, 180);
    return () => { active = false; clearTimeout(timer); };
  }, [tab, pathname, searchParams.get('search'), filter, sort, catalogPage, rawCatalogPage, catalogLimit, rawLimit, data]);
  const [orderCatalog, setOrderCatalog] = useState({ rows: [], page: 1, pages: 1, total: 0, limit: 5 });
  const [orderBusy, setOrderBusy] = useState(false);
  const [orderError, setOrderError] = useState('');
  useEffect(() => {
    if (tab !== 'orders' || pathname !== '/orders') return;
    let active = true;
    setOrderBusy(true); setOrderError('');
    const timer = setTimeout(async () => {
      try {
        const result = await searchErpRecords({ section: 'orders', customer: searchParams.get('customer') || '', query: searchParams.get('search') || '', status: filter, sortBy: sort, page: catalogPage, limit: catalogLimit });
        if (!active) return;
        setOrderCatalog(result);
        if (result.page !== catalogPage || (rawCatalogPage !== null && rawCatalogPage !== String(catalogPage)) || (rawLimit !== null && rawLimit !== String(catalogLimit))) navigateCatalogPage(result.page, true);
      } catch (e) { if (active) setOrderError(e.message); }
      finally { if (active) setOrderBusy(false); }
    }, 180);
    return () => { active = false; clearTimeout(timer); };
  }, [tab, pathname, searchParams.get('search'), searchParams.get('customer'), filter, sort, catalogPage, catalogLimit, rawCatalogPage, rawLimit, data]);
  const filteredOrders = orderCatalog.rows;
  const paged = rows => rows;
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
  const totalAvailable = data.stats.stock;
  const openProduct = (p) => setModal({ type: 'productDetails', item: p });
  return (
    <div className="fixed inset-x-0 top-0 h-[100vh] supports-[height:100dvh]:h-[100dvh] w-full overflow-hidden overscroll-none bg-canvas flex">
        <DesktopSidebar navigate={navigate} notificationCounts={notificationCounts} tab={tab} tabs={tabs} collapsed={collapsed} setCollapsed={setCollapsed} />
        <div className="flex-1 min-w-0 min-h-0 flex flex-col">
          <TopBar key={tab} pageName={tabs.find(t => t[0] === tab)?.[1]} user={data.user} dark={dark} theme={theme} search={search} setSearch={setSearch} showSearch={['users', 'products', 'orders', 'invoices', 'deliveries'].includes(tab) || (!admin && ['payments', 'ledger'].includes(tab))} onNavigate={navigate} onCountsChange={setNotificationCounts} onRefresh={() => perform(reload)} sidebarOpen={mobileSidebarOpen} onToggleSidebar={() => setMobileSidebarOpen(v => !v)} action={
            admin && tab === 'products' ? (
              <Primary type="button" aria-label="Add product" className="max-sm:w-10 max-sm:px-0" onClick={() => setModal({ type: 'productForm' })}><Plus size={15} /><span className="hidden sm:inline">Add product</span></Primary>
            ) : superAdmin && tab === 'users' ? (
              <Primary type="button" aria-label="Add user" className="max-sm:w-10 max-sm:px-0" onClick={() => setModal({ type: 'userForm' })}><Plus size={15} /><span className="hidden sm:inline">Add user</span></Primary>
            ) : !admin && tab === 'ledger' ? (
              <Primary type="button" onClick={()=>setModal({type:'customerPayment'})}><Plus size={15}/>Record payment</Primary>
            ) : null
          } />
          <main ref={contentRef} className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden overscroll-y-contain w-full min-w-0 px-4 sm:px-5 lg:px-5 pb-8 pt-5">
          {operations &&
            [
              'ledger',
              'deliveries',
              'invoices',
              'payments',
            ].includes(tab) && <CoreFinance key={tab} data={operations} section={tab} filter={filter} />}
          {!admin && tab === 'cart' && (
            <DealerCart onDone={reload} userId={data.user.id} address={data.user.address} />
          )}
          {admin && searchParams.get('customer') && <div className="flex items-center justify-between gap-2 rounded-xl border border-border px-3 py-2 text-sm"><span>Customer {(() => { const u = (data.users || []).find(u => String(u.id) === searchParams.get('customer')); return u?.dealer_code || u?.mill_code || 'reference unavailable'; })()}</span><button type="button" className="text-primary-text font-semibold" onClick={()=>{const p=new URLSearchParams(window.location.search);p.delete('customer');p.set('page','1');p.set('customers_page','1');router.push(`${pathname}?${p}`,{scroll:false});}}>Clear customer filter</button></div>}
          {tab === 'overview' && <OverviewSection admin={admin} data={data} navigate={navigate} setModal={setModal} totalAvailable={totalAvailable} operations={operations} />}
          {['users', 'products', 'orders'].includes(tab) && (
            <Card className="p-4 sm:p-6">
              <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 mb-5">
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
                  <TableControls
                    filter={filter}
                    setFilter={setFilter}
                    options={
                      tab === 'users'
                        ? ['all', 'active', 'inactive']
                        : tab === 'products'
                          ? [
                              'all',
                              ...catalog.categories,
                              'In stock',
                              'Out of stock',
                            ]
                          : tab === 'orders'
                            ? [
                                'all',
                                'due',
                                'open',
                                'overview_open','overview_completed','overview_closed','remaining','dispatched','cancelled_goods',
                                'pending',
                                'approved',
                                'delivered',
                                'rejected',
                                'cancelled',
                                'partially_fulfilled',
                                'partially_cancelled',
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
                <UsersSection catalog={customers} loading={customersBusy} error={customersError} onPage={navigateCatalogPage} setModal={setModal} superAdmin={superAdmin} />}
              {tab === 'products' &&
                <ProductsSection admin={admin} catalog={catalog} loading={catalogBusy} error={catalogError} openProduct={openProduct} setModal={setModal} onPage={navigateCatalogPage} userId={data.user.id} />}
              {tab === 'orders' && (orderError ? <p role="alert">{orderError}</p> : orderBusy ? <p>Loading orders…</p> :
                <OrdersSection offset={(orderCatalog.page - 1) * orderCatalog.limit} admin={admin} busy={busy} filteredOrders={filteredOrders} paged={paged} perform={perform} setModal={setModal} />)}
            </Card>
          )}
          {tab === 'profile' && <ProfileSection dark={dark} data={data} done={done} theme={theme} />}
          {error && (
            <p role="alert" className="mt-4 text-danger text-sm">
              {error}
            </p>
          )}
        </main>
        {['products', 'users', 'orders'].includes(tab) && (
          <footer className="shrink-0 min-w-0 border-t border-border bg-surface px-4 sm:px-5 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))]">
            {tab === 'products' ? <ProductPagination key="products" catalog={catalog} onPage={navigateCatalogPage} loading={catalogBusy}/> : <CustomerPagination key="users" catalog={tab === 'orders' ? orderCatalog : customers} onPage={navigateCatalogPage} loading={tab === 'orders' ? orderBusy : customersBusy}/>}
          </footer>
        )}
      </div>
      <div aria-hidden={!mobileSidebarOpen} className={`md:hidden fixed inset-0 z-[60] flex transition-[visibility] duration-[250ms] motion-reduce:transition-none ${mobileSidebarOpen ? 'visible' : 'invisible pointer-events-none'}`} onKeyDown={e => { if (e.key === 'Escape') setMobileSidebarOpen(false); }}>
        <button type="button" aria-label="Close sidebar" className={`absolute inset-0 bg-black/30 transition-opacity duration-[250ms] ease-in-out motion-reduce:transition-none ${mobileSidebarOpen ? 'opacity-100' : 'opacity-0'}`} tabIndex={mobileSidebarOpen ? 0 : -1} onClick={() => setMobileSidebarOpen(false)} />
        <div className={`relative h-full w-[min(280px,85vw)] bg-sidebar border-r border-border shadow-float flex flex-col transition-transform duration-[250ms] ease-in-out motion-reduce:transition-none ${mobileSidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}>
          <div className="flex items-center justify-between px-4 py-4"><div className="flex min-w-0 items-center gap-3"><Image src={logo} alt="Khulna Feed Mills Limited logo" className="h-12 w-12 shrink-0 object-contain" /><span className="min-w-0 text-base font-semibold leading-tight text-foreground">Khulna Feed Mills Limited</span></div><button tabIndex={mobileSidebarOpen ? 0 : -1} type="button" aria-label="Close sidebar" className="p-2 rounded-lg hover:bg-neutral/10" onClick={() => setMobileSidebarOpen(false)}>✕</button></div>
          <nav aria-label="Mobile sidebar" className="overflow-y-auto p-3 space-y-1">
            {tabs.map(([id, label, Icon]) => <button key={id} tabIndex={mobileSidebarOpen ? 0 : -1} type="button" aria-current={tab === id ? 'page' : undefined} onClick={() => navigate(id)} className={`w-full flex items-center gap-3 px-3 py-3 rounded-xl text-sm ${tab === id ? 'bg-neutral/10 font-semibold' : 'hover:bg-neutral/5'}`}><Icon size={20} />{label}{!!notificationCounts[id] && <span className="ml-auto text-xs">{notificationCounts[id]}</span>}</button>)}
          </nav>
        </div>
      </div>
      {modal && (
        <DashboardModal admin={admin} busy={busy} data={data} done={done} dueOrders={dueOrders} error={error} modal={modal} perform={perform} setModal={setModal} />
      )}
    </div>
  );
}
