export function itemQuantityKg(item, bags = item?.quantity) {
  if (bags == null || item?.bag_size_kg == null) return null;
  const count = Number(bags), weight = Number(item.bag_size_kg);
  return Number.isFinite(count) && Number.isFinite(weight) && count >= 0 && weight > 0 ? count * weight : null;
}
export function orderQuantityKg(items = []) {
  if (!items.length) return null;
  const values = items.map(item => itemQuantityKg(item));
  return values.some(v => v === null) ? null : values.reduce((a,b) => a+b,0);
}
export function invoiceQuantityKg(items = []) {
  if (!items.length || items.some(i => i.quantity_grams == null || !Number.isFinite(Number(i.quantity_grams)) || Number(i.quantity_grams)<0)) return null;
  return items.reduce((s,i)=>s+Number(i.quantity_grams),0)/1000;
}
export function formatKg(value) {
  return value == null || !Number.isFinite(Number(value)) ? '—' : `${Number(value).toLocaleString('en-BD',{maximumFractionDigits:3})} kg`;
}
