'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import HorizontalCategoryList from '../components/delivery/HorizontalCategoryList';
import ProductRow from '../components/common/products/ProductRow';
import UnderResults from '../components/listing/UnderResults';
import { noteAds } from '../services/pageAds';
import ProductCard from '../components/common/products/ProductCard';
import ProductCardSkeleton from '../components/common/products/ProductCardSkeleton';
import { categoryApi, eventApi } from '../redux/services/apiService';
import { getLocationFromLocalStorage, locationLabel } from '../services/deliveryLocation';
import { getAnonymousId } from '../services/browsingHistory/anonymousId';
import usePageTitle from '../hooks/usePageTitle';

const isActive = (c) => !c.status || c.status === 'active';
const same = (a, b) => a != null && b != null && String(a) === String(b);

/** Categories from `node` down to the one with this id, or null if it isn't under `node`. */
function pathTo(node, id) {
  if (same(node._id, id)) return [node];
  for (const child of node.children || []) {
    const rest = pathTo(child, id);
    if (rest) return [node, ...rest];
  }
  return null;
}

function Shell({ children }) {
  return (
    <main className="bg-canvas min-h-screen">
      <div className="w-full px-3 py-5 sm:px-4 lg:px-6">{children}</div>
    </main>
  );
}

function Notice({ title, body, children }) {
  return (
    <div className="card px-6 py-12 text-center">
      <h2 className="text-lg font-semibold text-gray-900">{title}</h2>
      <p className="mx-auto mt-1 max-w-md text-sm text-gray-600">{body}</p>
      <div className="mt-5 flex flex-wrap justify-center gap-3">{children}</div>
    </div>
  );
}

const primaryBtn = 'btn min-h-11 px-6 text-sm';
const secondaryBtn = 'btn-plain min-h-11 px-6 text-sm';

/**
 * Quick-commerce aisle (Fresh groceries, Food…): the top-level category with
 * this slug, its sub-categories as round tiles, and its products in rows by
 * sub-category, filtered by the buyer's saved location. Products and
 * sponsored listings come from the same catalog API as the category pages.
 * The category is found by slug, so the page works on any database.
 */
export default function DeliveryCategoryClient({ slug, title }) {
  const searchParams = useSearchParams();
  const gcId = searchParams.get('gc_id');

  const [root, setRoot] = useState(undefined); // undefined while loading, null if there's no such aisle
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null); // null | 'notfound' | message
  const [showAll, setShowAll] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [place, setPlace] = useState(undefined); // undefined until read from the browser
  const tracked = useRef(null);

  useEffect(() => {
    const loc = getLocationFromLocalStorage();
    setPlace(loc ? locationLabel(loc) : null);
  }, []);

  // 1. The aisle's own category (and its sub-categories) by slug.
  useEffect(() => {
    let cancelled = false;
    setError(null);
    categoryApi
      .getCategoryTree()
      .then((res) => {
        if (cancelled) return;
        const found = (res?.data || []).find((c) => c.slug === slug && isActive(c));
        setRoot(found || null);
        if (!found) setLoading(false);
      })
      .catch((err) => {
        if (cancelled) return;
        setError(err.response?.data?.message || 'We couldn’t load this page. Check your connection and try again.');
        setLoading(false);
      });
    return () => { cancelled = true; };
  }, [slug, attempt]);

  // 2. Products for the aisle, or for the sub-category picked (?gc_id=).
  const currentId = gcId || root?._id;
  useEffect(() => {
    if (!currentId) return;
    let cancelled = false;
    setLoading(true);
    setError(null);
    const loc = getLocationFromLocalStorage();
    categoryApi
      .getCategoryProducts(currentId, {
        lat: loc?.latitude,
        lng: loc?.longitude,
        includeOutOfRange: showAll,
        anonId: getAnonymousId(),
      })
      .then((res) => {
        if (cancelled) return;
        setResult(res?.data || null);
        noteAds(res?.data?.sponsored);
        const cat = res?.data?.category;
        if (cat && tracked.current !== String(cat._id)) {
          tracked.current = String(cat._id);
          eventApi.track({ eventType: 'view_category', categoryId: cat._id, anonId: getAnonymousId() });
        }
      })
      .catch((err) => {
        if (cancelled) return;
        setError(err.response?.status === 404 || err.response?.status === 400
          ? 'notfound'
          : err.response?.data?.message || 'We couldn’t load these products. Check your connection and try again.');
      })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [currentId, showAll, attempt]);

  const children = useMemo(() => (root?.children || []).filter(isActive), [root]);
  const onRoot = !gcId || same(gcId, root?._id);
  const path = root && currentId ? pathTo(root, currentId) : null; // aisle → current category
  const current = result?.category || path?.[path.length - 1] || root;
  const activeTile = onRoot ? root?._id : path?.[1]?._id || gcId;
  usePageTitle(onRoot ? title : current?.name);

  const sponsored = useMemo(() => result?.sponsored || [], [result]);
  const products = useMemo(() => {
    const ads = new Set(sponsored.map((p) => p.product_id));
    return (result?.products || []).filter((p) => !ads.has(p.product_id));
  }, [result, sponsored]);

  // On the aisle itself, one row per sub-category, in the aisle's own order.
  const groups = useMemo(() => {
    if (!onRoot) return [];
    const topOf = new Map();
    const mark = (node, top) => {
      topOf.set(String(node._id), top);
      (node.children || []).forEach((n) => mark(n, top));
    };
    children.forEach((c) => mark(c, c));
    const byTop = new Map();
    for (const p of products) {
      const top = topOf.get(String(p.category_id?._id)) || null;
      const key = top ? String(top._id) : 'other';
      if (!byTop.has(key)) byTop.set(key, { key, category: top, items: [] });
      byTop.get(key).items.push(p);
    }
    const order = children.map((c) => String(c._id));
    const rank = (key) => (order.indexOf(key) + 1) || order.length + 1;
    return [...byTop.values()].sort((a, b) => rank(a.key) - rank(b.key));
  }, [onRoot, children, products]);

  const aisleHref = `/delivery-now/${slug}`;
  const tileHref = (cat) => (same(cat._id, root?._id) ? aisleHref : `${aisleHref}?gc_id=${cat._id}`);
  const trackSponsored = (product, i) =>
    eventApi.track({
      eventType: 'product_click',
      productId: product.product_id,
      categoryId: current?._id,
      source: 'category',
      placement: 'sponsored',
      position: i + 1,
      anonId: getAnonymousId(),
    });

  // ── States that replace the page ──────────────────────────────────────
  if (error && error !== 'notfound') {
    return (
      <Shell>
        <Notice title="Something went wrong" body={error}>
          <button type="button" onClick={() => setAttempt((a) => a + 1)} className={primaryBtn}>Try again</button>
        </Notice>
      </Shell>
    );
  }
  if (root === null) {
    return (
      <Shell>
        <Notice
          title={`${title} isn’t available yet`}
          body={`There are no ${title.toLowerCase()} sellers on Oykloom yet. Have a look at what’s available near you instead.`}
        >
          {slug !== 'grocery-fresh' && <Link href="/delivery-now/grocery-fresh" className={primaryBtn}>Fresh groceries</Link>}
          <Link href="/categories" className={slug !== 'grocery-fresh' ? secondaryBtn : primaryBtn}>All categories</Link>
        </Notice>
      </Shell>
    );
  }
  if (error === 'notfound') {
    return (
      <Shell>
        <Notice title="This category isn’t available" body="It may have been removed or renamed.">
          <Link href={aisleHref} className={primaryBtn}>Back to {root?.name || title}</Link>
        </Notice>
      </Shell>
    );
  }

  const ready = root !== undefined && !loading;
  const nothing = ready && products.length === 0 && sponsored.length === 0;
  const tiles = root ? [{ ...root, name: 'All' }, ...children] : [];

  return (
    <Shell>
      {root && (
        <nav aria-label="Breadcrumb" className="text-xs text-gray-500 mb-2">
          <Link href="/" className="hover:text-brand">Home</Link>
          <span className="mx-1.5">/</span>
          {onRoot ? (
            <span className="text-gray-700">{root.name}</span>
          ) : (
            <>
              <Link href={aisleHref} className="hover:text-brand">{root.name}</Link>
              <span className="mx-1.5">/</span>
              <span className="text-gray-700">{current?.name}</span>
            </>
          )}
        </nav>
      )}

      <h1 className="text-xl font-semibold text-gray-900 sm:text-2xl">{(onRoot ? root?.name : current?.name) || title}</h1>
      <p className="mb-4 min-h-5 text-sm text-gray-600">
        {place === undefined
          ? null
          : place
            ? `Same-day delivery from shops near ${place}${showAll ? ', standard delivery for the rest' : ''}.`
            : 'Set your delivery location (top of the page, or the menu on a phone) to see what shops near you can deliver today.'}
      </p>

      <HorizontalCategoryList categories={tiles} loading={root === undefined} activeId={activeTile} hrefFor={tileHref} />

      {ready && result && (result.has_out_of_range_products || showAll) && (
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          <span>
            {showAll
              ? 'Showing standard-delivery products too. They come from shops farther away and take longer to arrive.'
              : nothing
                ? 'No shop near you delivers these today. You can still order them with standard delivery.'
                : 'More products are available with standard delivery.'}
          </span>
          <button type="button" onClick={() => setShowAll((v) => !v)} className="font-semibold underline whitespace-nowrap">
            {showAll ? 'Same-day only' : 'Show standard delivery'}
          </button>
        </div>
      )}

      {!ready ? (
        onRoot ? (
          <div className="flex flex-col gap-4">
            <ProductRow title={title} loading />
            <ProductRow title={title} loading />
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-5 2xl:grid-cols-6">
            {Array.from({ length: 6 }).map((_, i) => <ProductCardSkeleton key={i} />)}
          </div>
        )
      ) : nothing ? (
        !result?.has_out_of_range_products && (
          <Notice
            title="Nothing here yet"
            body={`Sellers haven’t listed anything in ${current?.name || title} yet. Check back soon.`}
          >
            {!onRoot && <Link href={aisleHref} className={primaryBtn}>All of {root.name}</Link>}
            <Link href="/categories" className={onRoot ? primaryBtn : secondaryBtn}>All categories</Link>
          </Notice>
        )
      ) : onRoot ? (
        <div className="flex flex-col gap-4">
          <ProductRow title={`Popular in ${root.name}`} sponsored products={sponsored} onCardClick={(p, position) => trackSponsored(p, position - 1)} />
          {groups.map((g) => (
            <ProductRow
              key={g.key}
              title={g.category ? g.category.name : `More in ${root.name}`}
              href={g.category ? tileHref(g.category) : null}
              products={g.items}
            />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-5 2xl:grid-cols-6">
          {sponsored.map((product, i) => (
            <ProductCard key={`ad-${product._id}-${product.sku || ''}`} product={product} first={i < 4} onCardClick={() => trackSponsored(product, i)} />
          ))}
          {products.map((product, i) => (
            <ProductCard key={`${product._id}-${product.sku || ''}`} product={product} first={sponsored.length + i < 4} />
          ))}
        </div>
      )}

      {ready && !nothing && (
        <UnderResults categoryId={currentId} shown={products.slice(0, 48).map((p) => p.product_id)} />
      )}
    </Shell>
  );
}
