// URL ⇄ listing filters. Everything a buyer picks lives in the query string,
// so a filtered page can be shared, bookmarked and restored with Back.

/** Query keys that narrow the results (page and sort are kept apart). */
export const FILTER_KEYS = ['brand', 'minPrice', 'maxPrice', 'discount', 'inStock', 'delivery', 'sub', 'attrs'];

export const SORT_OPTIONS = [
  { value: 'relevance', label: 'Relevance' },
  { value: 'popular', label: 'Popularity' },
  { value: 'price_asc', label: 'Price: low to high' },
  { value: 'price_desc', label: 'Price: high to low' },
  { value: 'discount', label: 'Discount' },
  { value: 'newest', label: 'Newest first' },
  { value: 'trending', label: 'Trending' },
];

export const PAGE_SIZE = 24;

export const splitList = (value) => String(value || '').split(',').map((s) => s.trim()).filter(Boolean);

/** "Colour~Black|RAM~8 GB" → [{ k: 'Colour', v: 'Black' }, { k: 'RAM', v: '8 GB' }] */
export function parseAttrPairs(raw) {
  return String(raw || '').split('|').map((pair) => {
    const i = pair.indexOf('~');
    return i > 0 ? { k: pair.slice(0, i), v: pair.slice(i + 1) } : null;
  }).filter((p) => p && p.k && p.v);
}

export const serializeAttrs = (pairs) => pairs.map(({ k, v }) => `${k}~${v}`).join('|');

export function priceRangeLabel(min, max) {
  const lo = Number(min) || 0;
  const hi = max === undefined || max === null || max === '' ? null : Number(max);
  const rs = (n) => `₹${Number(n).toLocaleString('en-IN')}`;
  if (lo > 0 && hi != null) return `${rs(lo)} – ${rs(hi)}`;
  if (lo > 0) return `Over ${rs(lo)}`;
  if (hi != null) return `Under ${rs(hi)}`;
  return 'Any price';
}

/** How many filter values are applied (for the mobile "Filters (n)" button). */
export function countApplied(params) {
  let n = splitList(params.brand).length + splitList(params.sub).length + parseAttrPairs(params.attrs).length;
  if (params.minPrice || params.maxPrice) n += 1;
  if (params.discount) n += 1;
  if (params.inStock) n += 1;
  if (params.delivery) n += 1;
  return n;
}
