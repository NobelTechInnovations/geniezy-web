// URL ⇄ listing filters. Everything a buyer picks lives in the query string,
// so a filtered page can be shared, bookmarked and restored with Back.

/** Query keys that narrow the results (page and sort are kept apart). */
export const FILTER_KEYS = ['brand', 'minPrice', 'maxPrice', 'discount', 'inStock', 'delivery', 'sub', 'attrs'];

export const SORT_OPTIONS = [
  { value: 'relevance', label: 'Relevance' },
  { value: 'popular', label: 'Popularity' },
  { value: 'rating', label: 'Customer rating' },
  { value: 'price_asc', label: 'Price: low to high' },
  { value: 'price_desc', label: 'Price: high to low' },
  { value: 'discount', label: 'Discount' },
  { value: 'newest', label: 'Newest first' },
  { value: 'trending', label: 'Trending' },
  { value: 'bestselling', label: 'Best sellers' },
];

export const PAGE_SIZE = 24;

/** Sponsored products asked for with a page of results. */
export const AD_SLOTS = 7;
const STRIP = 3;
const CELLS = [3, 8, 15, 22]; // places in the grid, counted from 0

/**
 * Splits a page's sponsored products between the strip above the results and
 * places in the grid. The grid comes first; the strip only when it is full.
 */
export function placeAds(sponsored = []) {
  const top = sponsored.length >= STRIP + 2 ? sponsored.slice(0, STRIP) : [];
  return { top, inGrid: sponsored.slice(top.length, top.length + CELLS.length) };
}

/** Results with the sponsored ones at their places: [{ product, position }] (position null for an ad). */
export function withAds(products, ads) {
  const out = products.map((product, i) => ({ product, position: i + 1 }));
  ads.forEach((product, i) => { if (CELLS[i] <= out.length) out.splice(CELLS[i], 0, { product, position: null }); });
  return out;
}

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
