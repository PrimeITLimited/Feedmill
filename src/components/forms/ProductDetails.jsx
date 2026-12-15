'use client';
import { Pencil as ActionPencil, ShoppingCart as ActionShoppingCart } from 'lucide-react';
import { useState } from 'react';
import { useCart } from '../dashboard/useCart';
import { Primary, money } from '../ui/UI';
export function ProductDetails({ product, onDone, admin, onEdit, userId }) {
  const [qty, setQty] = useState(1),
    [busy, setBusy] = useState(false),
    [error, setError] = useState('');
  const {update,ready,cart}=useCart(userId);
  function order(){ if(!ready)return; if(!cart[product.id] && Object.keys(cart).length>=50){setError("Cart is full");return;} update(product.id,Number(qty)); window.location.href="/cart"; }
  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(220px,1fr)_2fr]">
      <div className="rounded-2xl bg-product-surface dark:bg-white/5 h-44 lg:h-full lg:min-h-[260px] flex items-center justify-center">
        <span className="font-display text-7xl font-bold text-primary/30">
          {product.name
            .split(' ')
            .slice(0, 2)
            .map((x) => x[0])
            .join('')}
        </span>
      </div>
      <div className="min-w-0 space-y-5">
      <div className="flex flex-wrap justify-between gap-4">
        <div>
          <p className="text-xs text-primary-text font-bold">
            {product.category} ·{product.sku}
          </p>
          <h3 className="font-display text-xl font-semibold mt-1">
            {product.name}
          </h3>
        </div>
        <div className="font-display text-xl font-bold whitespace-nowrap">
          {money(product.price_cents)}
        </div>
      </div>
      <p className="text-sm leading-7 text-secondary dark:text-foreground/75">
        {product.description}
      </p>
      <div className="grid grid-cols-3 gap-3">
        {[
          ['Stock', product.stock],
          ['Unit', product.unit],
          ['Packaging', product.weight || 'Standard'],
        ].map(([k, v]) => (
          <div key={k} className="rounded-xl bg-neutral/[0.025] dark:bg-white/5 p-3">
            <p className="text-[11px] text-muted">{k}</p>
            <p className="text-sm font-bold mt-1">{v}</p>
          </div>
        ))}
      </div>
      {admin ? (
        <Primary type="button" onClick={onEdit}><ActionPencil size={16}/>
          Edit product
        </Primary>
      ) : (
        <div className="flex flex-wrap items-end gap-3">
          <div className="w-28">
            <label className="block text-xs font-bold mb-2">Quantity</label>
            <div className="flex items-center gap-1">
              <button
                type="button"
                disabled={Number(qty) <= 1}
                onClick={() => setQty(Math.max(1, Number(qty) - 1))}
                className="px-2 py-2 border rounded-lg disabled:opacity-30"
              >
                −
              </button>
              <input
                aria-label="Quantity"
                className="w-12 text-center border rounded-lg bg-transparent py-2"
                type="number"
                min="1"
                max={product.stock}
                value={qty}
                onChange={(e) =>
                  setQty(
                    Math.min(
                      product.stock,
                      Math.max(1, Math.trunc(Number(e.target.value) || 1)),
                    ),
                  )
                }
              />
              <button
                type="button"
                disabled={Number(qty) >= product.stock}
                onClick={() => setQty(Math.min(product.stock, Number(qty) + 1))}
                className="px-2 py-2 border rounded-lg disabled:opacity-30"
              >
                +
              </button>
            </div>
          </div>
          <div
            aria-live="polite"
            className="rounded-xl bg-primary/10 dark:bg-white/5 px-4 py-3 min-w-[135px]"
          >
            <p className="text-[11px] text-secondary">Estimated cost</p>
            <p className="font-display font-bold text-base mt-1">
              {money(Number(product.price_cents || 0) * Number(qty || 0))}
            </p>
            <p className="text-[10px] text-muted mt-1">
              {qty} × {money(product.price_cents)}
            </p>
          </div>
          <Primary
            type="button"
            disabled={
              busy || !ready ||
              product.stock < 1 ||
              Number(qty) < 1 ||
              Number(qty) > product.stock
            }
            onClick={order}
          ><ActionShoppingCart size={16}/>
            {busy ? 'Submitting...' : 'Add to cart'}
          </Primary>
        </div>
      )}
      {error && <p className="text-xs text-danger">{error}</p>}
      </div>
    </div>
  );
}
