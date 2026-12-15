'use client';
import { ShoppingCart as ActionShoppingCart } from 'lucide-react';
import { useState } from 'react';
import { Pencil, Trash2, Package, Plus, Minus, X, ShoppingCart, ChevronLeft, ChevronRight } from 'lucide-react';
import { removeProduct } from '../../app/actions';
import { Empty, money } from '../ui/UI';
import { useCart, readCart, priceKey } from './useCart';

function ProductCard({ p, admin, selected, ready, full, add, openProduct, setModal }) {
  const [quantity, setQuantity] = useState(1);
  const available = p.status === 'active' && p.stock > 0;
  const qty = Math.max(1, Math.min(Math.floor(Number(quantity) || 1), p.stock || 1));
  return <article className="min-w-0 flex flex-col rounded-2xl overflow-hidden border border-border bg-product-surface dark:bg-white/5 shadow-sm">
    <button type="button" onClick={() => openProduct(p)} className="h-44 w-full flex items-center justify-center bg-gradient-to-br from-primary/5 to-primary/25" aria-label={`View ${p.name}`}>
      <Package size={72} strokeWidth={1.2} className="text-primary-text/60" />
    </button>
    <div className="relative -mt-3 rounded-t-2xl bg-surface p-4 flex flex-col flex-1 gap-3">
      <button type="button" onClick={() => openProduct(p)} className="text-left font-bold text-lg leading-tight break-words">{p.name}</button>
      <div className="flex flex-wrap gap-1.5 text-[10px] font-semibold uppercase"><span className="border border-border rounded px-1.5 py-0.5">{p.category}</span><span className="border border-border rounded px-1.5 py-0.5">{p.weight || `${p.bag_size_kg || '—'} kg`}</span></div>
      <p className="text-sm text-muted leading-relaxed line-clamp-3">{p.description || p.feed_code || p.sku}</p>
      <p className="text-xs text-muted">{p.stock} bags in stock</p>
      <div className="mt-auto flex flex-wrap items-end justify-between gap-2">
        <div><p className="text-[10px] uppercase font-bold text-muted">Price / bag</p><p className="text-lg font-bold">{money(p.price_cents)}</p></div>
        {admin ? <div className="flex items-center gap-3"><button onClick={() => openProduct(p)} className="text-xs font-semibold">Details</button><button aria-label="Edit product" onClick={() => setModal({ type: 'productForm', item: p })}><Pencil size={16}/></button><button aria-label="Deactivate product" className="text-danger" onClick={() => setModal({ type: 'confirm', message: `Hide ${p.name} from dealer browsing? Existing orders remain intact.`, action: () => removeProduct(p.id) })}><Trash2 size={16}/></button></div> : <div className="flex items-center gap-2 rounded-lg border border-border p-1">
          <button type="button" aria-label="Decrease quantity" disabled={selected || !available || qty <= 1} onClick={() => setQuantity(qty - 1)} className="p-1 disabled:opacity-30"><Minus size={14}/></button><input
            type="text"
            inputMode="numeric"
            aria-label="Quantity in bags"
            disabled={!!selected || !available}
            value={selected || (quantity === '' ? '' : qty)}
            onChange={e => {
              const value = e.target.value;
              if (value === '') setQuantity('');
              else if (/^\d+$/.test(value)) setQuantity(Math.max(1, Math.min(Number(value), p.stock)));
            }}
            onBlur={() => setQuantity(qty)}
            onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); e.currentTarget.blur(); } }}
            className="w-14 min-w-0 rounded bg-transparent px-1 text-center text-sm font-semibold focus:outline-none focus:ring-1 focus:ring-primary disabled:opacity-60"
          /><button type="button" aria-label="Increase quantity" disabled={selected || !available || qty >= p.stock} onClick={() => setQuantity(qty + 1)} className="p-1 disabled:opacity-30"><Plus size={14}/></button>
        </div>}
      </div>
      {!admin && <button type="button" disabled={!ready || !!selected || !available || full} onClick={() => add(p.id, qty)} className="btn-primary w-full"><ActionShoppingCart size={16}/>{selected ? 'Added to cart' : !available ? 'Unavailable' : full ? 'Cart full' : `Add to cart · ${money(qty * p.price_cents)}`}</button>}
    </div>
  </article>;
}
export function ProductPagination({ catalog, onPage, loading }) {
  const [jump, setJump] = useState('');
  const { page, pages, total, limit = 5 } = catalog;
  const numbers = [...new Set([1, 2, 3, 4, 5, page - 1, page, page + 1, pages].filter(n => n >= 1 && n <= pages))].sort((a,b) => a-b);
  const button = 'shrink-0 h-8 min-w-8 px-2 rounded-md border border-border disabled:opacity-40';
  return <nav aria-label="Product pagination" className="flex flex-col gap-2 text-xs">
    <form className="flex w-full items-center justify-between gap-2" onSubmit={e => { e.preventDefault(); const n = Number(jump); if (Number.isInteger(n) && n >= 1) { onPage(n); setJump(''); } }}><label className="flex items-center gap-2">Show <select aria-label="Items per page" value={limit} disabled={loading} onChange={e => { onPage(1, false, Number(e.target.value)); setJump(''); }} className="h-8 rounded-md border border-border bg-surface px-2">{[5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55, 60, 65, 70, 75, 80, 85, 90, 95, 100].map(n => <option key={n} value={n}>{n}</option>)}</select> per page</label><div className="flex items-center gap-1 shrink-0"><label htmlFor="catalog-page">Go to page</label><input id="catalog-page" type="number" min="1" required value={jump} onChange={e => setJump(e.target.value)} className="w-12 sm:w-16 h-8 rounded-md border border-border bg-surface px-2"/><button disabled={loading} className={button}>Go</button></div></form>
    <div className="flex items-center justify-between gap-2"><span className="text-muted shrink-0">{pages} pages · {total} total</span><div className="flex items-center gap-1 overflow-x-auto min-w-0"><button type="button" aria-label="Previous page" disabled={loading || page <= 1} onClick={() => onPage(page - 1)} className={button}><ChevronLeft size={14}/></button>{numbers.map((n,i) => <span key={n} className="flex items-center gap-1">{i > 0 && n - numbers[i-1] > 1 && <span>…</span>}<button type="button" aria-current={n === page ? 'page' : undefined} disabled={loading} onClick={() => onPage(n)} className={`${button} ${n === page ? 'bg-foreground text-surface' : ''}`}>{n}</button></span>)}<button type="button" aria-label="Next page" disabled={loading || page >= pages} onClick={() => onPage(page + 1)} className={button}><ChevronRight size={14}/></button></div></div>
  </nav>;
}
function CustomerCatalog({ catalog, loading, error, openProduct, setModal, onPage, userId }) {
  const { cart, products, ready, loading: cartLoading, error: cartError, update } = useCart(userId);
  const ids = Object.keys(cart);
  const prices = ready ? readCart(priceKey(userId)) : {};
  const total = ids.reduce((sum,id) => { const p = products.find(p => p.id === Number(id)); const manual = prices[id]; const price = manual == null || manual === '' ? p?.price_cents : /^\d+(\.\d{1,2})?$/.test(manual) && Number(manual) > 0 ? Math.round(Number(manual)*100) : NaN; return sum + cart[id] * price; },0);
  return <>
    <div className="mb-5 rounded-xl border border-border p-3 flex flex-wrap items-center gap-3 min-w-0">
      <ShoppingCart size={20} className="shrink-0"/><div className="flex-1 min-w-0"><p className="text-xs font-semibold mb-1">Cart · {ids.length} products</p><div className="flex gap-2 overflow-x-auto max-w-full">{ids.length ? ids.map(id => <span key={id} className="shrink-0 flex items-center gap-2 rounded-lg bg-neutral/5 border border-border px-2 py-1 text-xs"><span className="max-w-36 truncate">{products.find(p => p.id === Number(id))?.name || catalog.products.find(p => p.id === Number(id))?.name || 'Product reference unavailable'} × {cart[id]}</span><button type="button" aria-label={`Remove product ${id}`} onClick={() => update(Number(id),0)}><X size={14}/></button></span>) : <span className="text-xs text-muted">No products selected</span>}</div>{cartError && <p className="text-xs text-danger">{cartError}</p>}</div><div className="ml-auto flex items-center gap-3"><span className="text-sm font-bold">{cartLoading || cartError || !Number.isFinite(total) ? '—' : money(total)}</span><a href="/cart" className="btn-primary btn-compact"><ActionShoppingCart size={16}/>View cart</a></div>
    </div>
    <CatalogGrid {...{catalog, loading, error, openProduct, setModal, onPage}} admin={false} cart={cart} ready={ready} add={update}/>
  </>;
}
function CatalogGrid({ catalog, loading, error, openProduct, setModal, onPage, admin, cart = {}, ready, add }) {
  return <><div aria-busy={loading}>{error ? <p role="alert" className="text-danger text-sm">{error}</p> : loading ? <p className="text-muted py-10 text-center">Loading products…</p> : catalog.products.length ? <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-4">{catalog.products.map(p => <ProductCard key={p.id} {...{p, admin, openProduct, setModal, ready, add}} selected={cart[p.id]} full={Object.keys(cart).length >= 50}/>)}</div> : <Empty message="No matching products."/>}</div></>;
}
export default function ProductsSection(props) { return props.admin ? <CatalogGrid {...props}/> : <CustomerCatalog {...props}/>; }
