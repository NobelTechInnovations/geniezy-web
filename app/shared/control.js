// What staff set on Admin ▸ App & website, as the site info brings it (hooks/useSiteInfo): is ordering open,
// notices, and what the home shows. The buyer app reads the same in src/home/control.ts.

/** Why nobody can order here now ({ text, opens_at }), or null. area: 'all', 'shop' or 'same_day'. It opens by itself when its time comes. */
export function closedIn(control, area, now = Date.now()) {
  const closed = control?.closed?.[area];
  return closed?.text && !(closed.opens_at && Date.parse(closed.opens_at) <= now) ? closed : null;
}

/** Why this cart can't be ordered now, or null. waits: the products that have to wait; partly: the others can go. */
export function cartStop(control, productIds, quote, now = Date.now()) {
  const shop = closedIn(control, 'shop', now);
  if (shop) return { text: shop.text, waits: productIds, partly: false };
  const today = closedIn(control, 'same_day', now);
  if (!today) return null;
  const nearby = new Set((Array.isArray(quote) ? quote : []).filter((q) => q.delivery_type === 'same_day').flatMap((q) => q.product_ids || []));
  const waits = productIds.filter((id) => nearby.has(id));
  return waits.length ? { text: today.text, waits, partly: waits.length < productIds.length } : null;
}

export const noticeKey = (n) => `${n.id}:${n.text}`;
/** hidden: the keys this visitor closed. New words make a notice a new one. */
export const noticesToShow = (control, hidden) => (control?.notices || []).filter((n) => !hidden.includes(noticeKey(n)));

/** The page a notice opens, or null; the Offers page and the cafés are in the app only. */
export function noticeHref(link) {
  if (link?.kind === 'search' && link.value) return `/search?q=${encodeURIComponent(link.value)}`;
  if (link?.kind === 'category' && link.value) return `/gc/category?gc_id=${encodeURIComponent(link.value)}`;
  if (link?.kind === 'url' && /^https:\/\//.test(link.value)) return link.value;
  return null;
}

/** Pages that stay while the whole shop is closed: orders on their way, help, the account and the policies. */
export const staysOpen = (path) => /^\/(orders|order-success|returns|complaints|account|delete-account|help|policies|login|auth)(\/|$)/.test(path);

/** Which parts of the home are on. */
export const webSections = (control) => Object.fromEntries(['slides', 'cards', 'mosaic'].map((id) => [id, !Array.isArray(control?.sections) || control.sections.includes(id)]));
