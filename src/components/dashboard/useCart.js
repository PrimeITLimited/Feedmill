'use client';
import { useEffect, useState } from 'react';
import { cartProducts } from '../../app/actions';

export const cartKey = id => `feedmill-cart-v2-${id}`;
export const priceKey = id => `feedmill-cart-prices-v1-${id}`;
export function readCart(key) {
  try { return JSON.parse(localStorage.getItem(key) || '{}') || {}; } catch { return {}; }
}
export function useCart(userId) {
  const key = cartKey(userId);
  const [cart, setCart] = useState({});
  const [products, setProducts] = useState([]);
  const [ready, setReady] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  useEffect(() => {
    const sync = () => { setCart(readCart(key)); setReady(true); };
    sync();
    window.addEventListener('feedmill-cart-updated', sync);
    window.addEventListener('storage', sync);
    return () => { window.removeEventListener('feedmill-cart-updated', sync); window.removeEventListener('storage', sync); };
  }, [key]);
  const productIds = Object.keys(cart).sort().join(",");
  useEffect(() => {
    if (!ready) return;
    let active = true;
    setLoading(true); setError('');
    const ids = productIds ? productIds.split(",") : [];
    (ids.length ? cartProducts(ids) : Promise.resolve([])).then(rows => { if (active) setProducts(rows); })
      .catch(() => { if (active) setError('Unable to load cart products. Refresh to retry.'); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [productIds, ready]);
  function update(id, quantity) {
    const next = readCart(key);
    if (quantity > 0) {
      if (!next[id] && Object.keys(next).length >= 50) return;
      next[id] = quantity;
    } else {
      delete next[id];
      const prices = readCart(priceKey(userId)); delete prices[id];
      localStorage.setItem(priceKey(userId), JSON.stringify(prices));
    }
    localStorage.setItem(key, JSON.stringify(next));
    window.dispatchEvent(new Event('feedmill-cart-updated'));
  }
  return { cart, products, ready, loading, error, update };
}
