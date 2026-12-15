/*
 * The sponsored products already on the page, so two spaces never show the
 * same one. Starts again on every page (path or search).
 */
let page = '';
let ids = new Set();

function current() {
  const here = `${window.location.pathname}?${new URLSearchParams(window.location.search).get('q') || ''}`;
  if (here !== page) { page = here; ids = new Set(); }
  return ids;
}

export const adsOnPage = () => [...current()];
export const noteAds = (products = []) => products.forEach((p) => current().add(p.product_id));
