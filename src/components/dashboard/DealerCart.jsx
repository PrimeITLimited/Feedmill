'use client';
import { ListSkeleton } from '../ui/Loading';
import { actionFeedback } from '../ui/action-feedback';

import { ShoppingCart as ActionShoppingCart } from 'lucide-react';
import { useEffect, useState, useTransition } from 'react';
import { ShoppingCart, Plus, Minus, Trash2 } from 'lucide-react';
import { useCart, cartKey, priceKey, readCart } from './useCart';
import { createOrder } from '../../app/actions';
import { itemQuantityKg, orderQuantityKg, formatKg } from '../../lib/quantity';
import { money } from '../ui/UI';
import { Card, DataTable } from './DashboardPrimitives';

const control = 'rounded-lg border border-border p-2 disabled:opacity-40';
const cell = 'px-4 py-3 whitespace-nowrap';

function effectivePrice(product, manual) {
  if (manual == null || manual === '') return product.price_cents;
  if (!/^\d+(\.\d{1,2})?$/.test(manual)) return null;
  const price = Math.round(Number(manual) * 100);
  return Number.isSafeInteger(price) && price > 0 ? price : null;
}

function BagControl({ product, quantity, update, disabled }) {
  const [draft,setDraft]=useState(String(quantity));
  useEffect(()=>setDraft(String(quantity)),[quantity]);
  function commit(){const n=Number(draft);const next=Number.isSafeInteger(n)&&n>0?Math.min(product.stock,n):quantity;setDraft(String(next));if(next!==quantity)update(product.id,next); }
  return (
    <div className="flex items-center gap-2">
      <button type="button" className={control} disabled={disabled || quantity <= 0}
        onClick={() => update(product.id, quantity - 1)} aria-label={`Remove one ${product.name}`}>
        <Minus size={14} />
      </button>
      <input aria-label={`Quantity for ${product.name}`} inputMode="numeric" type="text" className="w-16 rounded-lg border border-border bg-surface py-2 text-center font-semibold" disabled={disabled} value={draft} onChange={e=>{if(/^\d*$/.test(e.target.value)){setDraft(e.target.value);const n=Number(e.target.value);if(Number.isSafeInteger(n)&&n>0&&n<=product.stock&&n!==quantity)update(product.id,n);}}} onBlur={commit} onKeyDown={e=>{if(e.key==='Enter'){e.preventDefault();e.currentTarget.blur();}}}/>
      <button type="button" className={control} disabled={disabled || quantity >= product.stock}
        onClick={() => update(product.id, quantity + 1)} aria-label={`Add one ${product.name}`}>
        <Plus size={14} />
      </button>
    </div>
  );
}

export default function DealerCart({ userId, onDone, address }) {
  const KEY = cartKey(userId), PRICE_KEY = priceKey(userId);
  const { cart, products, ready, loading, error: loadError, update: updateCart } = useCart(userId);
  const [prices, setPrices] = useState({});
  const [busy, start] = useTransition();
  const [error, setError] = useState('');
  const [customDestination, setCustomDestination] = useState('');
  const [useRegisteredAddress, setUseRegisteredAddress] = useState(false);
  const registeredAddress = typeof address === 'string' ? address.trim() : '';
  const hasRegisteredAddress = Boolean(registeredAddress) && registeredAddress.length <= 500;
  const registeredSelected = useRegisteredAddress && hasRegisteredAddress;
  const destination = registeredSelected ? registeredAddress : customDestination;
  useEffect(() => { setPrices(readCart(PRICE_KEY)); }, [PRICE_KEY]);
  function savePrices(next) {
    setPrices(next);
    localStorage.setItem(PRICE_KEY, JSON.stringify(next));
  }
  function update(id, quantity) {
    if (busy) return;
    const product = products.find(p => p.id === id);
    if (quantity > 0 && !product) return;
    updateCart(id, quantity > 0 ? Math.min(product.stock, quantity) : 0);
    if (quantity <= 0) setPrices(readCart(PRICE_KEY));
  }
  const entries = Object.entries(cart)
    .map(([id, quantity]) => ({ product: products.find(p => p.id === Number(id)), quantity }))
    .filter(x => x.product)
    .map(x => ({ ...x, price: effectivePrice(x.product, prices[x.product.id]) }));
  const invalid = entries.some(x => x.quantity > x.product.stock || x.quantity < 1 || !Number.isSafeInteger(x.quantity) || x.price === null || !Number.isSafeInteger(x.price * x.quantity));
  const total = entries.reduce((sum, x) => sum + x.quantity * (x.price ?? 0), 0);
  const missing = Object.keys(cart).filter(id => !products.some(p => p.id === Number(id)));
  const validTotal = !loading && !loadError && !missing.length && !invalid && Number.isSafeInteger(total);
  const weight = orderQuantityKg(entries.map(x => ({ ...x.product, quantity: x.quantity })));
  const count = entries.reduce((sum, x) => sum + x.quantity, 0);

  function place() {
    if (busy || !validTotal || !entries.length || !destination.trim() || destination.length > 500) return;
    start(async () => {
      setError('');
      try {
        const result = await actionFeedback(()=>createOrder(entries.map(x => ({
          product_id: x.product.id,
          quantity: x.quantity,
          ...(prices[x.product.id] != null && prices[x.product.id] !== ''
            ? { unit_price_cents: x.price } : {}),
        })), destination),{loading:'Placing order…',success:'Order placed successfully',failure:'Unable to confirm checkout. Check your orders before retrying.',reload:true});
        if (result.error) { setError(result.error); return; }
        localStorage.removeItem(KEY);
        localStorage.removeItem(PRICE_KEY);
        setPrices({});
        window.dispatchEvent(new Event('feedmill-cart-updated'));
        onDone?.();
        window.location.href = '/orders';
      } catch {
        setError('Unable to confirm checkout. Check your orders before retrying.');
      }
    });
  }

  if (!ready || loading) return <Card className="p-5"><ListSkeleton label="Loading cart…"/></Card>;
  return (
    <Card className="p-5 sm:p-7">
      <div className="flex justify-between items-center mb-5">
        <h2 className="text-xl font-bold">Your cart</h2>
        <span className="text-sm text-muted">{count} bags · {formatKg(weight)}</span>
      </div>
      {loadError && <p role="alert" className="text-danger">{loadError}</p>}
      {loading && <p className="text-muted text-sm">Updating cart…</p>}
      {!loading && !loadError && missing.map(id => <div key={id} className="flex justify-between py-2 text-sm">A product in your cart is unavailable.<button onClick={() => update(Number(id), 0)} className="text-danger">Remove</button></div>)}
      {entries.length ? (
        <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_340px] items-start">
          <div className="min-w-0 space-y-4"><DataTable headers={['Product', 'Price / bag', 'Total Weight (kg)', 'Quantity (bags)', 'Manual price / bag', 'Total', 'Remove']}>
            {entries.map(({ product: p, quantity, price }) => (
              <tr key={p.id}>
                <td className="px-4 py-3 min-w-36">
                  <p className="font-semibold">{p.name}</p>
                  <p className="text-muted mt-1">{p.bag_size_kg || '—'} kg / bag</p>
                  <p className={`mt-1 font-semibold ${p.stock <= 0 || quantity > p.stock ? 'text-danger' : 'text-secondary'}`}>Available stock: {p.stock} bags</p>
                </td>
                <td className={cell}>{money(p.price_cents)}</td>
                <td className={cell}>{formatKg(itemQuantityKg(p, quantity))}</td>
                <td className={cell}><BagControl product={p} quantity={quantity} update={update} disabled={busy} /></td>
                <td className={cell}>
                  <input type="number" min="0.01" step="0.01" inputMode="decimal"
                    aria-label={`Manual price per bag for ${p.name}`}
                    aria-invalid={price === null} disabled={busy}
                    className={`w-28 rounded-lg border bg-surface px-3 py-2 ${price === null ? 'border-danger' : 'border-border'}`}
                    placeholder={String(p.price_cents / 100)} value={prices[p.id] ?? ''}
                    onChange={e => savePrices({ ...prices, [p.id]: e.target.value })} />
                </td>
                <td className={`${cell} font-semibold`}>{price === null ? '—' : money(quantity * price)}</td>
                <td className={cell}>
                  <button type="button" disabled={busy} className="text-danger" aria-label={`Remove ${p.name}`} onClick={() => update(p.id, 0)}><Trash2 size={16} /></button>
                </td>
              </tr>
            ))}
          </DataTable>
          <p className="text-xs text-muted">Leave manual price blank to use the listed price. Enter a positive price in taka, with up to two decimal places.</p>
          </div><aside className="rounded-card bg-canvas p-5 space-y-5"><h3 className="text-lg font-semibold">Order summary</h3><div className="flex justify-between text-sm text-secondary"><span>Quantity</span><span>{count} bags</span></div><div className="flex justify-between text-sm text-secondary"><span>Total weight</span><span>{formatKg(weight)}</span></div><div className="flex flex-wrap justify-between gap-3 border-t border-border pt-4 text-lg font-bold">
            <span>Total order value</span><span>{validTotal ? money(total) : '—'}</span>
          </div>
          {!validTotal && <p role="alert" className="text-danger text-sm">Enter valid prices and quantities before placing the order.</p>}
          {error && <p role="alert" className="text-danger">{error}</p>}
          <div className="space-y-2 border-t border-border pt-4">
            <label htmlFor="delivery-destination" className="block font-semibold text-sm">Delivery destination *</label>
            <textarea id="delivery-destination" required maxLength={500} rows={3} value={destination}
              onChange={e => setCustomDestination(e.target.value)} disabled={busy} readOnly={registeredSelected}
              className="w-full rounded-lg border border-border bg-surface p-3 text-sm read-only:opacity-75"
              placeholder="Enter delivery address" />
            <label className="flex items-center gap-2 text-sm font-semibold">
              <input type="checkbox" checked={registeredSelected} disabled={busy || !hasRegisteredAddress}
                onChange={e => setUseRegisteredAddress(e.target.checked)}
                className="h-4 w-4 accent-[#92fd60] disabled:opacity-40" />
              Delivery to registered address
            </label>
            {!hasRegisteredAddress && <p className="text-xs text-muted">No valid registered delivery address available. Enter a custom address.</p>}
          </div><button type="button" disabled={busy || !validTotal || !destination.trim() || destination.length > 500} className="btn-primary w-full" onClick={place}><ActionShoppingCart size={16}/>
            {busy ? 'Placing order…' : 'Place order now'}
          </button></aside>
        </div>
      ) : <p className="text-sm text-muted">No items yet. <a className="text-primary-text" href="/products">Browse products</a> to add some.</p>}
    </Card>
  );
}
