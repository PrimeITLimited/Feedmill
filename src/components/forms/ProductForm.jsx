'use client';
import { actionFeedback } from '../ui/action-feedback';
import { Save as ActionSave } from 'lucide-react';
import { FormActions, modalPrimary, useModalFormId } from '../ui/ModalForm';
import { useState } from 'react';
import { saveProduct } from '../../app/actions';
import { Field, Primary, SelectField, money } from '../ui/UI';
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
    if(busy)return;
    setBusy(true);
    setError('');
    const r = await actionFeedback(()=>saveProduct({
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
    }),{loading:'Saving product…',success:'Product saved'});
    setBusy(false);
    if (r.error) setError(r.error);
    else onDone();
  }
  const formId = useModalFormId();
  return (
    <form id={formId} onSubmit={submit} className="space-y-4">
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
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
          <label className="block text-xs font-bold text-secondary dark:text-foreground/75">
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
      <p className="text-xs text-secondary">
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
          className="mt-2 w-full rounded-lg border border-border dark:border-white/10 bg-transparent p-3 text-sm"
        />
      </label>
      {error && (
        <p role="alert" className="text-xs text-danger">
          {error}
        </p>
      )}
      <FormActions formId={formId}><button className={modalPrimary} disabled={busy}><ActionSave size={16}/>{busy ? 'Saving...' : 'Save product'}</button></FormActions>
    </form>
  );
}
