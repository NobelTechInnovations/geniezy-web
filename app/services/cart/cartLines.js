import { cartService } from './cartService';

/** Decimal128, listing price ({ selling_price }), number or numeric string → number, else null. */
export function unitPrice(value) {
  if (value == null) return null;
  if (typeof value === 'object') {
    if (value.$numberDecimal != null) return unitPrice(value.$numberDecimal);
    if (value.selling_price != null) return unitPrice(value.selling_price);
    return null;
  }
  const n = parseFloat(value);
  return Number.isFinite(n) ? n : null;
}

/**
 * The cart (account or guest) as lines keyed "productId|sku", plus how many
 * items it holds and what they cost. Saved-for-later lines are left out.
 * Returns null when the cart can't be read.
 */
export async function readCartLines() {
  const res = await cartService.getCartItems();
  if (!res?.success) return null;
  const account = !Array.isArray(res.data);
  const raw = account ? (res.data?.items || []) : (res.data || []);
  const lines = new Map();
  let count = 0;
  let total = 0;
  for (const r of raw) {
    if (r.saveForLater) continue;
    const qty = Number(r.quantity) || 0;
    const productId = account ? r.product_id : r.gspin;
    const price = account ? (unitPrice(r.price) ?? unitPrice(r.product_details?.product_price)) : unitPrice(r.productData?.price);
    lines.set(`${productId}|${r.p_sku}`, { id: account ? (r.id ?? r._id) : r.id, qty });
    count += qty;
    total += (price || 0) * qty;
  }
  return { lines, count, total };
}
