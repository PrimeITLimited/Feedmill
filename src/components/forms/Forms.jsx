'use client';
import { useState } from 'react';
import {
  changeOrderQuantity,
  createOrder,
  saveProduct,
  saveUser,
  updateProfile,
  verifyPayment,
} from '../../app/actions';
import { Field, Primary, SelectField, money } from '../ui/UI';
export function UserForm({ item, onDone }) {
  const [form, setForm] = useState({
      name: item?.name || '',
      email: item?.email || '',
      phone: item?.phone || '',
      address: item?.address || '',
      status: item?.status || 'active',
      role: item?.role || 'dealer',
      username: item?.username || '',
      password: '',
    }),
    [error, setError] = useState(''),
    [busy, setBusy] = useState(false);
  const change = (k, v) => setForm({ ...form, [k]: v });
  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    const r = await saveUser({ ...form, id: item?.id });
    setBusy(false);
    if (r.error) setError(r.error);
    else onDone();
  }
  return (
    <form onSubmit={submit} className="space-y-4">
      <div className="grid sm:grid-cols-2 gap-4">
        <Field
          label="Full name"
          required
          value={form.name}
          onChange={(e) => change('name', e.target.value)}
        />
        <Field
          label="Email address"
          type="email"
          required
          value={form.email}
          onChange={(e) => change('email', e.target.value)}
        />
        <Field
          label="Username"
          value={form.username}
          onChange={(e) => change('username', e.target.value)}
        />
        <Field
          label="Phone"
          value={form.phone}
          onChange={(e) => change('phone', e.target.value)}
        />
        <Field
          label="Address"
          value={form.address}
          onChange={(e) => change('address', e.target.value)}
        />
      </div>
      {!item && (
        <SelectField
          label="Role"
          value={form.role}
          options={['dealer', 'mill', 'moderator']}
          onChange={(e) => change('role', e.target.value)}
        />
      )}
      {!item && (
        <Field
          label="Initial password (8+ characters)"
          required
          minLength={8}
          type="password"
          value={form.password}
          onChange={(e) => change('password', e.target.value)}
        />
      )}
      {item && (
        <SelectField
          label="Account status"
          value={form.status}
          options={['active', 'inactive']}
          onChange={(e) => change('status', e.target.value)}
        />
      )}
      {error && <p className="text-xs text-red-500">{error}</p>}
      <Primary disabled={busy}>{busy ? 'Saving...' : 'Save user'}</Primary>
    </form>
  );
}
export function ProductForm({ item, onDone }) {
  const [form, setForm] = useState({
      name: item?.name || '',
      sku: item?.feed_code || item?.sku || '',
      category_group: item?.category_group || 'Poultry & Cattle',
      type_species: item?.type_species || item?.category || '',
      bag_size_kg: item?.bag_size_kg || 50,
      price_tp_per_kg: item?.price_tp_per_kg ?? '',
      price_mrp_per_kg: item?.price_mrp_per_kg ?? '',
      stock: item?.stock ?? 0,
      duration_uses: item?.duration_uses || '',
      form: item?.form || 'Pellet',
      size_mm: item?.size_mm || '',
      protein_percent: item?.protein_percent || '',
      description: item?.description || '',
      status: item?.status || 'active',
    }),
    [error, setError] = useState(''),
    [busy, setBusy] = useState(false);
  const change = (k, v) => setForm((f) => ({ ...f, [k]: v }));
  const fish = form.category_group !== 'Poultry & Cattle';
  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    const r = await saveProduct({
      ...form,
      id: item?.id,
      price_tp_per_bag:
        Math.round(
          Number(form.price_tp_per_kg) * Number(form.bag_size_kg) * 100,
        ) / 100,
      price_mrp_per_bag:
        Math.round(
          Number(form.price_mrp_per_kg) * Number(form.bag_size_kg) * 100,
        ) / 100,
    });
    setBusy(false);
    if (r.error) setError(r.error);
    else onDone();
  }
  return (
    <form onSubmit={submit} className="space-y-4">
      <div className="grid sm:grid-cols-2 gap-4">
        <Field
          label="Feed item name"
          required
          value={form.name}
          onChange={(e) => change('name', e.target.value)}
        />
        <Field
          label="Feed code (unique)"
          required
          value={form.sku}
          onChange={(e) => change('sku', e.target.value)}
        />
        <SelectField
          label="Category group"
          value={form.category_group}
          options={[
            'Poultry & Cattle',
            'Fish Feed: Floating',
            'Fish Feed: Sinking',
          ]}
          onChange={(e) => change('category_group', e.target.value)}
        />
        <Field
          label="Type / species"
          required
          value={form.type_species}
          onChange={(e) => change('type_species', e.target.value)}
        />
        <SelectField
          label="Bag size (kg)"
          value={String(form.bag_size_kg)}
          options={['10', '20', '25', '40', '50']}
          onChange={(e) => change('bag_size_kg', Number(e.target.value))}
        />
        <Field
          label="TP per kg (BDT)"
          type="number"
          min="0"
          step="0.01"
          required
          value={form.price_tp_per_kg}
          onChange={(e) => change('price_tp_per_kg', e.target.value)}
        />
        <Field
          label="MRP per kg (BDT)"
          type="number"
          min="0"
          step="0.01"
          required
          value={form.price_mrp_per_kg}
          onChange={(e) => change('price_mrp_per_kg', e.target.value)}
        />
        <div>
          <label className="block text-xs font-bold text-gray-600 dark:text-gray-300">
            Stock (bags)
          </label>
          <div className="flex items-center gap-2 mt-2">
            <button
              type="button"
              aria-label="Decrease stock"
              onClick={() =>
                change('stock', Math.max(0, Number(form.stock || 0) - 1))
              }
              className="h-11 w-11 border rounded-lg"
            >
              −
            </button>
            <input
              aria-label="Stock bags"
              className="h-11 min-w-0 flex-1 text-center border rounded-lg bg-transparent"
              type="number"
              min="0"
              step="1"
              required
              value={form.stock}
              onChange={(e) => change('stock', e.target.value)}
            />
            <button
              type="button"
              aria-label="Increase stock"
              onClick={() => change('stock', Number(form.stock || 0) + 1)}
              className="h-11 w-11 border rounded-lg"
            >
              +
            </button>
          </div>
        </div>
        {fish ? (
          <>
            <SelectField
              label="Form"
              value={form.form}
              options={['Powder', 'Pellet', 'Crumble']}
              onChange={(e) => change('form', e.target.value)}
            />
            <Field
              label="Size (mm, optional)"
              type="number"
              min="0"
              step="0.1"
              value={form.size_mm}
              onChange={(e) => change('size_mm', e.target.value)}
            />
            <Field
              label="Protein (%)"
              type="number"
              min="0"
              max="100"
              step="0.1"
              value={form.protein_percent}
              onChange={(e) => change('protein_percent', e.target.value)}
            />
          </>
        ) : (
          <Field
            label="Duration / uses"
            value={form.duration_uses}
            onChange={(e) => change('duration_uses', e.target.value)}
          />
        )}
        <SelectField
          label="Visibility"
          value={form.status}
          options={['active', 'inactive']}
          onChange={(e) => change('status', e.target.value)}
        />
      </div>
      <p className="text-xs text-gray-500">
        TP/bag:
        {money(
          Math.round(
            Number(form.price_tp_per_kg || 0) * Number(form.bag_size_kg) * 100,
          ),
        )}{' '}
        · MRP/bag:
        {money(
          Math.round(
            Number(form.price_mrp_per_kg || 0) * Number(form.bag_size_kg) * 100,
          ),
        )}{' '}
        · Commission/kg:
        {(
          Number(form.price_mrp_per_kg || 0) - Number(form.price_tp_per_kg || 0)
        ).toFixed(2)}{' '}
        BDT
      </p>
      <label className="block text-xs font-bold">
        Description
        <textarea
          rows={3}
          value={form.description}
          onChange={(e) => change('description', e.target.value)}
          className="mt-2 w-full rounded-lg border border-gray-200 dark:border-white/10 bg-transparent p-3 text-sm"
        />
      </label>
      {error && (
        <p role="alert" className="text-xs text-red-500">
          {error}
        </p>
      )}
      <Primary disabled={busy}>{busy ? 'Saving...' : 'Save product'}</Primary>
    </form>
  );
}
export function ProductDetails({ product, onDone, admin, onEdit }) {
  const [qty, setQty] = useState(1),
    [busy, setBusy] = useState(false),
    [error, setError] = useState('');
  async function order() {
    setBusy(true);
    const r = await createOrder([
      { product_id: product.id, quantity: Number(qty) },
    ]);
    setBusy(false);
    if (r.error) setError(r.error);
    else onDone();
  }
  return (
    <div className="space-y-5">
      <div className="rounded-2xl bg-[#f0f0f7] dark:bg-white/5 h-44 flex items-center justify-center">
        <span className="font-display text-7xl font-bold text-accent-500/30">
          {product.name
            .split(' ')
            .slice(0, 2)
            .map((x) => x[0])
            .join('')}
        </span>
      </div>
      <div className="flex justify-between gap-4">
        <div>
          <p className="text-xs text-accent-600 font-bold">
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
      <p className="text-sm leading-7 text-gray-500 dark:text-gray-300">
        {product.description}
      </p>
      <div className="grid grid-cols-3 gap-3">
        {[
          ['Stock', product.stock],
          ['Unit', product.unit],
          ['Packaging', product.weight || 'Standard'],
        ].map(([k, v]) => (
          <div key={k} className="rounded-xl bg-gray-50 dark:bg-white/5 p-3">
            <p className="text-[11px] text-gray-400">{k}</p>
            <p className="text-sm font-bold mt-1">{v}</p>
          </div>
        ))}
      </div>
      {admin ? (
        <Primary type="button" onClick={onEdit}>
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
            className="rounded-xl bg-accent-50 dark:bg-white/5 px-4 py-3 min-w-[135px]"
          >
            <p className="text-[11px] text-gray-500">Estimated cost</p>
            <p className="font-display font-bold text-base mt-1">
              {money(Number(product.price_cents || 0) * Number(qty || 0))}
            </p>
            <p className="text-[10px] text-gray-400 mt-1">
              {qty} × {money(product.price_cents)}
            </p>
          </div>
          <Primary
            type="button"
            disabled={
              busy ||
              product.stock < 1 ||
              Number(qty) < 1 ||
              Number(qty) > product.stock
            }
            onClick={order}
          >
            {busy ? 'Submitting...' : 'Place order'}
          </Primary>
        </div>
      )}
      {error && <p className="text-xs text-red-500">{error}</p>}
    </div>
  );
}
export function PaymentForm({ order, onDone }) {
  const [amount, setAmount] = useState(
      ((order.total_cents - (order.paid_cents || 0)) / 100).toFixed(2),
    ),
    [method, setMethod] = useState('bKash'),
    [reference, setReference] = useState(''),
    [details, setDetails] = useState(''),
    [error, setError] = useState(''),
    [busy, setBusy] = useState(false);
  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    const r = await verifyPayment(order.id, {
      amount,
      method,
      reference,
      details,
    });
    setBusy(false);
    if (r.error) setError(r.error);
    else onDone();
  }
  return (
    <form onSubmit={submit} className="space-y-5">
      <div className="rounded-xl bg-accent-50 dark:bg-white/5 p-5">
        <p className="text-xs text-gray-500">
          Order #{order.id} · Total payable
        </p>
        <p className="font-display text-3xl font-bold mt-2">
          {money(order.total_cents)}
        </p>
      </div>
      <Field
        label="Amount paid (BDT)"
        required
        type="number"
        min="0.01"
        max={(order.total_cents - (order.paid_cents || 0)) / 100}
        step="0.01"
        value={amount}
        onChange={(e) => setAmount(e.target.value)}
      />
      <SelectField
        label="Payment option (verified by staff)"
        value={method}
        onChange={(e) => setMethod(e.target.value)}
        options={['bKash', 'Nagad', 'Bank transfer', 'Cash', 'Card (demo)']}
      />
      <Field
        label="Payment reference / transaction ID (optional)"
        value={reference}
        onChange={(e) => setReference(e.target.value)}
        placeholder="Auto-generated if left blank"
      />
      <Field
        label="Additional payment information (optional)"
        value={details}
        onChange={(e) => setDetails(e.target.value)}
        placeholder="Notes or account information"
      />
      <p className="text-xs text-gray-400">
        Staff verification records a payment entry; remaining due is calculated
        automatically.
      </p>
      {error && <p className="text-xs text-red-500">{error}</p>}
      <Primary disabled={busy}>
        {busy ? 'Processing...' : 'Confirm payment'}
      </Primary>
    </form>
  );
}
export function QuantityForm({ order, item, onDone }) {
  const [qty, setQty] = useState(item.quantity),
    [error, setError] = useState(''),
    [busy, setBusy] = useState(false);
  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    const r = await changeOrderQuantity(order.id, item.product_id, Number(qty));
    setBusy(false);
    if (r.error) setError(r.error);
    else onDone();
  }
  return (
    <form onSubmit={submit} className="space-y-5">
      <p className="text-sm">
        {item.product_name} ·{money(item.unit_price_cents)} per unit
      </p>
      <Field
        label="New quantity"
        required
        type="number"
        min="1"
        value={qty}
        onChange={(e) => setQty(e.target.value)}
      />
      {error && <p className="text-xs text-red-500">{error}</p>}
      <Primary disabled={busy}>
        {busy ? 'Saving...' : 'Update quantity'}
      </Primary>
    </form>
  );
}
export function ProfileForm({ user, onDone }) {
  const [form, setForm] = useState({
      name: user.name || '',
      email: user.email || '',
      phone: user.phone || '',
      address: user.address || '',
      username: user.username || '',
      currentPassword: '',
      password: '',
    }),
    [busy, setBusy] = useState(false),
    [error, setError] = useState('');
  const change = (k, v) => setForm((f) => ({ ...f, [k]: v }));
  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    const r = await updateProfile(form);
    setBusy(false);
    if (r.error) setError(r.error);
    else onDone();
  }
  return (
    <form onSubmit={submit} className="space-y-4">
      <div className="rounded-xl bg-gray-50 dark:bg-white/5 px-4 py-3 text-sm">
        Account ID:
        <strong>
          {user.dealer_code ||
            (user.role === 'moderator' ? 'MODERATOR' : 'ADMIN')}
        </strong>
        <span className="text-gray-400 text-xs">(read only)</span>
      </div>
      <div className="grid sm:grid-cols-2 gap-4">
        <Field
          label="Name"
          required
          value={form.name}
          onChange={(e) => change('name', e.target.value)}
        />
        <Field
          label="Email"
          type="email"
          required
          value={form.email}
          onChange={(e) => change('email', e.target.value)}
        />
        <Field
          label="Username"
          value={form.username}
          onChange={(e) => change('username', e.target.value)}
        />
        <Field
          label="Phone"
          value={form.phone}
          onChange={(e) => change('phone', e.target.value)}
        />
        <Field
          label="Address"
          value={form.address}
          onChange={(e) => change('address', e.target.value)}
        />
      </div>
      <div className="border-t border-gray-100 dark:border-white/10 pt-4 space-y-4">
        <p className="text-sm font-bold">Change password (optional)</p>
        <Field
          label="Current password"
          type="password"
          value={form.currentPassword}
          onChange={(e) => change('currentPassword', e.target.value)}
        />
        <Field
          label="New password (8+ characters)"
          type="password"
          value={form.password}
          onChange={(e) => change('password', e.target.value)}
        />
      </div>
      {error && (
        <p role="alert" className="text-xs text-red-500">
          {error}
        </p>
      )}
      <Primary disabled={busy}>{busy ? 'Saving...' : 'Save profile'}</Primary>
    </form>
  );
}
