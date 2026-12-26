'use client';

import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { SlidersHorizontal, ArrowUpDown, X, Zap, MapPin } from 'lucide-react';
import ProductCard from '../common/products/ProductCard';
import ProductCardSkeleton from '../common/products/ProductCardSkeleton';
import SponsoredSpace, { AdStrip } from '../ads/SponsoredSpace';
import UnderResults from './UnderResults';
import EarnStrip from '../common/EarnStrip';
import LocationPrompt from '../common/LocationPrompt';
import { locationLabel } from '../../services/deliveryLocation';
import FilterPanel from './FilterPanel';
import GroceryView, { menuPathOf } from './GroceryView';
import ScrollArea from '../ui/ScrollArea';
import Pagination from './Pagination';
import { categoryApi, searchApi, eventApi } from '../../redux/services/apiService';
import { getAnonymousId } from '../../services/browsingHistory/anonymousId';
import { noteAds } from '../../services/pageAds';
import { useDeliveryLocation } from '../../hooks/useDeliveryLocation';
import { useMenu } from '../../hooks/useMenu';
import { getCategoryRoute } from '../../shared/utils/getCategoryRoute';
import { categoryWords } from '../../shared/oyklaneAds';
import { createLatest } from '../../shared/latest';
import {
  FILTER_KEYS, SORT_OPTIONS, PAGE_SIZE, AD_SLOTS, splitList, parseAttrPairs, serializeAttrs, priceRangeLabel, countApplied, placeAds, withAds,
} from './listingQuery';

const noSubscribe = () => () => {};
const BROWSE_TITLES = { discount: 'Top deals', newest: 'New arrivals', trending: 'Trending now', popular: 'Popular right now', rating: 'Top rated', bestselling: 'Best sellers' };

/** "/search?sort=discount&maxPrice=999" → "Top deals under ₹999" (home page cards link here). */
function browseTitle(sort, params) {
  const base = BROWSE_TITLES[sort];
  const cap = Number(params.maxPrice);
  if (cap > 0 && !params.minPrice) {
    const under = `under ₹${cap.toLocaleString('en-IN')}`;
    return base && sort !== 'popular' ? `${base} ${under}` : `Great finds ${under}`;
  }
  return base || 'All products';
}
const GRID = 'grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-4 lg:grid-cols-3 xl:grid-cols-5 min-[112rem]:grid-cols-6';

/**
 * Shared results page for a category, a search and "browse all" (deals,
 * new arrivals…). Filters, sort and page live in the URL; the API does the
 * filtering, counting and ranking (no client-side guessing).
 *
 * Products from farther stores are included with "Standard delivery";
 * same-day-only categories (grocery) only ever list stores near the buyer,
 * and get their own quick-commerce page (GroceryView).
 */
export default function ListingView({ mode, categoryId = null, query = '', onCategoryLoaded }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const spKey = searchParams.toString();
  const { ready, location } = useDeliveryLocation();
  const { menu } = useMenu();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [retry, setRetry] = useState(0);
  const [latest] = useState(createLatest);
  const [sheet, setSheet] = useState(null); // 'filters' | 'sort' | null
  const resultsTop = useRef(null);
  const tracked = useRef(null);

  const params = useMemo(() => Object.fromEntries(new URLSearchParams(spKey)), [spKey]);
  // Grocery pages are told apart from the cached menu before their products load, so the
  // page doesn't switch layouts once they arrive. Not while hydrating: the server has no menu.
  const onClient = useSyncExternalStore(noSubscribe, () => true, () => false);
  const menuPath = useMemo(() => (mode === 'category' && onClient ? menuPathOf(menu.departments, categoryId) : null), [mode, menu, categoryId, onClient]);
  const grocery = mode === 'category' && (data?.category ? data.category.same_day_only === true : Boolean(menuPath?.some((c) => c.same_day_only)));
  const sort = params.sort || 'relevance';
  const page = Math.max(parseInt(params.page, 10) || 1, 1);

  const navigate = useCallback((patch, { keepPage = false } = {}) => {
    const next = new URLSearchParams(spKey);
    for (const [k, v] of Object.entries(patch)) {
      if (v === null || v === undefined || v === '' || v === false) next.delete(k);
      else next.set(k, String(v));
    }
    if (!keepPage) next.delete('page');
    const qs = next.toString();
    router.push(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  }, [router, pathname, spKey]);

  useEffect(() => {
    if (!ready || (mode === 'category' && !categoryId)) return undefined;
    const url = Object.fromEntries(new URLSearchParams(spKey));
    const request = {
      ...Object.fromEntries(['sort', 'page', ...FILTER_KEYS].filter((k) => url[k]).map((k) => [k, url[k]])),
      limit: PAGE_SIZE,
      adSlots: AD_SLOTS,
      lat: location?.latitude,
      lng: location?.longitude,
      includeOutOfRange: true,
      anonId: getAnonymousId(),
    };
    setLoading(true);
    setError(null);
    const show = (res, problem) => {
      if (res?.success) {
        noteAds(res.data.sponsored);
        setData(res.data);
      } else setError(problem || res?.message || 'We couldn’t load these products.');
      setLoading(false);
    };
    latest((signal) => (mode === 'category'
      ? categoryApi.getCategoryProducts(categoryId, { ...request, signal })
      : query ? searchApi.search({ q: query, ...request, signal }) : categoryApi.browse({ ...request, signal })))
      .then(
        (res) => res !== undefined && show(res), // undefined: another filter was picked meanwhile
        (err) => show(null, err?.response?.status === 404 ? 'notfound' : (err?.response?.data?.message || 'We couldn’t load these products. Check your connection and try again.')),
      );
    return latest.stop;
  }, [ready, mode, categoryId, query, spKey, location, retry, latest]);

  // One category view per category (not per filter change).
  useEffect(() => {
    const cat = data?.category;
    if (mode !== 'category' || !cat || tracked.current === String(cat._id)) return;
    tracked.current = String(cat._id);
    onCategoryLoaded?.(data);
    eventApi.track({ eventType: 'view_category', categoryId: cat._id, anonId: getAnonymousId() });
  }, [mode, data, onCategoryLoaded]);

  // Bottom sheet: Escape closes it, the page behind doesn't scroll.
  useEffect(() => {
    if (!sheet) return undefined;
    const onKey = (e) => { if (e.key === 'Escape') setSheet(null); };
    document.addEventListener('keydown', onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = overflow; };
  }, [sheet]);

  const goToPage = (p) => {
    navigate({ page: p > 1 ? p : null }, { keepPage: true });
    resultsTop.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const trackClick = (product, position, placement) => eventApi.track({
    eventType: 'product_click',
    productId: product.product_id,
    categoryId: mode === 'category' ? categoryId : product.category_id?._id,
    source: mode === 'category' ? 'category' : 'search',
    searchQuery: query || undefined,
    position,
    placement,
    anonId: getAnonymousId(),
  });

  // ── applied filter chips ───────────────────────────────────────────
  const facets = data?.facets;
  const chips = [];
  const brands = splitList(params.brand);
  brands.forEach((key) => chips.push({
    id: `brand:${key}`, label: facets?.brands?.find((b) => b.key === key)?.value || key,
    remove: () => navigate({ brand: brands.filter((k) => k !== key).join(',') }),
  }));
  if (params.minPrice || params.maxPrice) chips.push({ id: 'price', label: priceRangeLabel(params.minPrice, params.maxPrice), remove: () => navigate({ minPrice: null, maxPrice: null }) });
  if (params.discount) chips.push({ id: 'discount', label: `${params.discount}% off or more`, remove: () => navigate({ discount: null }) });
  if (params.inStock) chips.push({ id: 'stock', label: 'In stock only', remove: () => navigate({ inStock: null }) });
  if (params.delivery) chips.push({ id: 'delivery', label: params.delivery === 'same_day' ? 'Delivery today' : 'Standard delivery', remove: () => navigate({ delivery: null }) });
  const subs = splitList(params.sub);
  subs.forEach((id) => chips.push({
    id: `sub:${id}`, label: facets?.categories?.find((c) => String(c._id) === id)?.name || 'Category',
    remove: () => navigate({ sub: subs.filter((x) => x !== id).join(',') }),
  }));
  const pairs = parseAttrPairs(params.attrs);
  pairs.forEach(({ k, v }) => chips.push({
    id: `attr:${k}:${v}`, label: `${k}: ${v}`,
    remove: () => navigate({ attrs: serializeAttrs(pairs.filter((p) => !(p.k === k && p.v === v))) }),
  }));
  const clearAll = () => navigate(Object.fromEntries(FILTER_KEYS.map((k) => [k, null])));
  const applied = countApplied(params);

  // ── headings ───────────────────────────────────────────────────────
  const total = data?.total ?? 0;
  const title = mode === 'category'
    ? (data?.category?.name || menuPath?.[menuPath.length - 1]?.name || '')
    : query ? `Results for “${query}”` : browseTitle(sort, params);
  const from = total ? (page - 1) * PAGE_SIZE + 1 : 0;
  const to = Math.min(page * PAGE_SIZE, total);
  const sameDayOnly = Boolean(data?.category?.same_day_only);
  const ads = placeAds(data?.sponsored);
  const firstLoad = loading && !data;
  const crumbs = data?.breadcrumb?.length ? data.breadcrumb : (menuPath || []);

  if (error === 'notfound') {
    return (
      <div className="w-full px-3 py-16 text-center sm:px-4 lg:px-6">
        <h1 className="text-xl font-semibold text-gray-900">This category isn’t available</h1>
        <p className="mt-2 text-sm text-gray-600">It may have been renamed or removed.</p>
        <Link href="/categories" className="btn mt-5 h-10 px-5 text-sm">Browse all categories</Link>
      </div>
    );
  }

  if (grocery) {
    return (
      <GroceryView
        data={data} loading={loading} error={error} onRetry={() => setRetry((n) => n + 1)}
        params={params} sort={sort} page={page} navigate={navigate} goToPage={goToPage}
        chips={chips} applied={applied} clearAll={clearAll}
        location={location} categoryId={categoryId} menuPath={menuPath}
        trackClick={trackClick} resultsTop={resultsTop}
      />
    );
  }

  const sortSelect = (
    <label className="flex items-center gap-2 text-sm text-gray-600">
      <span className="whitespace-nowrap">Sort by</span>
      <select
        value={sort}
        onChange={(e) => navigate({ sort: e.target.value === 'relevance' ? null : e.target.value })}
        className="field h-9 px-2 text-sm font-medium"
      >
        {SORT_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </label>
  );

  return (
    <div className="w-full bg-canvas">
      <div className="w-full px-3 pb-8 pt-3 sm:px-4 lg:px-6">
        {/* Breadcrumb */}
        {mode === 'category' && (
          <nav aria-label="Breadcrumb" className="mb-3 min-h-4 overflow-x-auto whitespace-nowrap text-xs text-gray-600 [scrollbar-width:none]">
            <Link href="/" className="hover:text-brand">Home</Link>
            {crumbs.map((c, i) => (
              <span key={c._id}>
                <span className="mx-1.5 text-gray-400" aria-hidden="true">›</span>
                {i === crumbs.length - 1
                  ? <span className="font-medium text-gray-800" aria-current="page">{c.name}</span>
                  : <Link href={getCategoryRoute(c)} className="hover:text-brand">{c.name}</Link>}
              </span>
            ))}
          </nav>
        )}

        <div className="flex gap-5">
          {/* Desktop filters */}
          <aside className="hidden w-64 shrink-0 lg:block xl:w-72" aria-label="Filters">
            <div className="sticky top-[calc(var(--header-h)+12px)] flex max-h-[calc(100vh-var(--header-h)-24px)] flex-col gap-3">
              <div className="card flex min-h-0 flex-col overflow-hidden">
                <div className="flex items-center justify-between gap-2 border-b border-gray-200 px-4 py-3">
                  <h2 className="flex items-center gap-2 text-[15px] font-semibold text-gray-900">
                    <SlidersHorizontal className="h-4 w-4 text-brand" aria-hidden="true" /> Filters
                    {applied > 0 && <span className="rounded-full bg-brand px-1.5 text-[11px] font-semibold leading-[18px] text-white">{applied}</span>}
                  </h2>
                  {applied > 0 && (
                    <button type="button" onClick={clearAll} className="rounded-md px-2 py-1 text-xs font-semibold text-brand hover:bg-brand-faint">Clear all</button>
                  )}
                </div>
                <ScrollArea className="min-h-0 flex-1 px-3">
                  <FilterPanel mode={mode} data={data} params={params} navigate={navigate} />
                </ScrollArea>
              </div>
              {data && (
                <SponsoredSpace
                  space="sidebar"
                  categoryId={mode === 'category' ? categoryId : undefined}
                  query={query || undefined}
                  className="shrink-0 [@media(max-height:820px)]:[&_li+li]:hidden"
                />
              )}
            </div>
          </aside>

          <section className="min-w-0 flex-1" aria-busy={loading}>
            {/* Heading + sort */}
            <div ref={resultsTop} className="scroll-mt-[calc(var(--header-h)+14px)]">
              <div className="flex flex-wrap items-end justify-between gap-2">
                <div className="min-w-0">
                  {firstLoad && !title
                    ? <div className="h-6 w-48 animate-pulse rounded bg-gray-100" />
                    : <h1 className="truncate text-lg font-semibold text-gray-900 sm:text-xl">{title}</h1>}
                  <p className="mt-0.5 text-xs text-gray-600 sm:text-[13px]">
                    {firstLoad ? 'Loading products…' : total > 0
                      ? `Showing ${from}–${to} of ${total.toLocaleString('en-IN')} ${total === 1 ? 'product' : 'products'}`
                      : 'No products to show'}
                    {location && !firstLoad && <> · <MapPin className="inline h-3 w-3 align-[-1px]" aria-hidden="true" /> {locationLabel(location)}</>}
                  </p>
                </div>
                <div className="hidden lg:block">{sortSelect}</div>
              </div>

              <EarnStrip categoryId={crumbs[0]?._id} className="mt-3" />

              {/* Mobile: sort + filters open bottom sheets */}
              <div className="mt-3 grid grid-cols-2 gap-2 lg:hidden">
                <button type="button" onClick={() => setSheet('sort')} className="btn-plain h-10 text-sm">
                  <ArrowUpDown className="h-4 w-4" aria-hidden="true" /> {SORT_OPTIONS.find((o) => o.value === sort)?.label || 'Sort'}
                </button>
                <button type="button" onClick={() => setSheet('filters')} className="btn-plain h-10 text-sm">
                  <SlidersHorizontal className="h-4 w-4" aria-hidden="true" /> Filters{applied > 0 ? ` (${applied})` : ''}
                </button>
              </div>

              {/* Applied filters */}
              {chips.length > 0 && (
                <div className="mt-3 flex flex-wrap items-center gap-1.5">
                  {chips.map((c) => (
                    <button key={c.id} type="button" onClick={c.remove} aria-label={`Remove filter ${c.label}`} className="inline-flex h-8 items-center gap-1 rounded-full border border-brand/25 bg-brand-soft px-3 text-xs font-medium text-brand hover:border-brand/50">
                      {c.label} <X className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  ))}
                  <button type="button" onClick={clearAll} className="h-8 rounded px-2 text-xs font-semibold text-gray-600 hover:text-brand">Clear all</button>
                </div>
              )}
            </div>

            {/* Same-day only departments (grocery) */}
            {sameDayOnly && (location ? (
              <p className="mt-3 flex items-start gap-2 rounded-lg border border-brand/20 bg-brand-soft px-3 py-2.5 text-[13px] text-brand-dark">
                <Zap className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                {data.category.name} is delivered the same day by stores near {locationLabel(location)}. Standard delivery isn’t offered here.
              </p>
            ) : (
              <LocationPrompt className="mt-3" message={`${data.category.name} is delivered the same day by stores near you. Set your location to see what’s available.`} />
            ))}

            {error && error !== 'notfound' && (
              <div role="alert" className="mt-3 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
                {error}{' '}
                <button type="button" onClick={() => setRetry((n) => n + 1)} className="font-semibold underline">Try again</button>
              </div>
            )}

            {/* Sponsored: a strip above the results and a few labelled cards among them */}
            <AdStrip products={ads.top} className="mt-3" />

            {/* Results */}
            <div className={`mt-3 transition-opacity duration-200 ${loading && data ? 'pointer-events-none opacity-60' : ''}`}>
              {firstLoad ? (
                <div className={GRID}>{Array.from({ length: 12 }).map((_, i) => <ProductCardSkeleton key={i} />)}</div>
              ) : total > 0 ? (
                <div className={GRID}>
                  {withAds(data.products, ads.inGrid).map(({ product, position }, i) => (
                    <ProductCard
                      key={`${position ? '' : 'ad-'}${product._id}-${product.sku || ''}`}
                      product={product}
                      first={i < 4}
                      onCardClick={(p) => (position ? trackClick(p, (page - 1) * PAGE_SIZE + position) : trackClick(p, null, 'sponsored'))}
                    />
                  ))}
                </div>
              ) : !error && data && (
                <div className="card px-4 py-12 text-center">
                  {applied > 0 ? (
                    <>
                      <p className="text-base font-semibold text-gray-900">No products match these filters</p>
                      <p className="mt-1 text-sm text-gray-600">Remove a filter or two to see more.</p>
                      <button type="button" onClick={clearAll} className="btn mt-4 h-10 px-5 text-sm">Clear all filters</button>
                    </>
                  ) : sameDayOnly && location ? (
                    <>
                      <p className="text-base font-semibold text-gray-900">No store near {locationLabel(location)} sells this yet</p>
                      <p className="mt-1 text-sm text-gray-600">Try a different delivery location, or browse other departments.</p>
                    </>
                  ) : query ? (
                    <>
                      <p className="text-base font-semibold text-gray-900">No products found for “{query}”</p>
                      <p className="mt-1 text-sm text-gray-600">Check the spelling, or try a more general word.</p>
                    </>
                  ) : (
                    <>
                      <p className="text-base font-semibold text-gray-900">No products here yet</p>
                      <p className="mt-1 text-sm text-gray-600">Sellers haven’t listed anything in this section so far.</p>
                    </>
                  )}
                  <Link href="/categories" className="mt-4 block text-sm font-semibold text-brand hover:underline">Browse all categories</Link>
                </div>
              )}
              {!firstLoad && <Pagination page={data?.page || page} pages={data?.pages || 0} onChange={goToPage} />}
            </div>

          </section>
        </div>

        {!firstLoad && (
          <UnderResults
            categoryId={mode === 'category' ? categoryId : undefined}
            query={query || undefined}
            words={crumbs.length ? categoryWords(crumbs) : facets?.categories?.[0]?.name}
            shown={(data?.products || []).map((p) => p.product_id)}
          />
        )}
      </div>

      {/* Mobile bottom sheet: sort or filters */}
      {sheet && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label={sheet === 'sort' ? 'Sort products' : 'Filter products'}>
          <button type="button" aria-label="Close" className="absolute inset-0 h-full w-full bg-black/40" onClick={() => setSheet(null)} />
          <div className="absolute inset-x-0 bottom-0 flex max-h-[85vh] flex-col rounded-t-2xl bg-white">
            <div className="flex items-center justify-between border-b border-gray-200 px-4 py-3">
              <h2 className="text-base font-semibold text-gray-900">{sheet === 'sort' ? 'Sort by' : 'Filters'}</h2>
              <button type="button" onClick={() => setSheet(null)} aria-label="Close" className="flex h-10 w-10 items-center justify-center rounded-full text-gray-600 hover:bg-gray-100">
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
            <ScrollArea className="min-h-0 flex-1 px-4 pb-4">
              {sheet === 'sort' ? (
                <div className="py-2">
                  {SORT_OPTIONS.map((o) => (
                    <label key={o.value} className="flex min-h-12 cursor-pointer items-center gap-3 border-b border-gray-100 text-sm text-gray-800 last:border-b-0">
                      <input
                        type="radio"
                        name="sheet-sort"
                        className="radio-premium"
                        checked={sort === o.value}
                        onChange={() => { navigate({ sort: o.value === 'relevance' ? null : o.value }); setSheet(null); }}
                      />
                      {o.label}
                    </label>
                  ))}
                </div>
              ) : (
                <FilterPanel mode={mode} data={data} params={params} navigate={navigate} />
              )}
            </ScrollArea>
            {sheet === 'filters' && (
              <div className="flex gap-2 border-t border-gray-200 p-3">
                <button type="button" onClick={clearAll} disabled={applied === 0} className="btn-plain h-11 px-4 text-sm">Clear all</button>
                <button type="button" onClick={() => setSheet(null)} className="btn h-11 flex-1 text-sm">
                  {loading ? 'Updating…' : `Show ${total.toLocaleString('en-IN')} ${total === 1 ? 'product' : 'products'}`}
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
