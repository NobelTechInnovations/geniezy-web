'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import ProductRow from '@/app/components/common/products/ProductRow';
import ProductCard from '@/app/components/common/products/ProductCard';
import ProductCardSkeleton from '@/app/components/common/products/ProductCardSkeleton';
import { categoryApi, eventApi } from '@/app/redux/services/apiService';
import { getLocationFromLocalStorage } from '@/app/components/common/LocationDropdown';
import { getAnonymousId } from '@/app/services/browsingHistory/anonymousId';
import { getCategoryRoute } from '@/app/shared/utils/getCategoryRoute';

/*
 * Product page rows that come from the product's categories: more from the
 * parent category, its sponsored listings (real seller campaigns, the same
 * ones a category page shows) and a grid of the product's own category.
 * Two sections asking for the same category share one request.
 */

const cache = new Map(); // `${categoryId}|${limit}|${lat},${lng}` → Promise<{ products, sponsored }>

function loadCategory(categoryId, limit) {
  const loc = getLocationFromLocalStorage();
  const key = `${categoryId}|${limit}|${loc?.latitude ?? ''},${loc?.longitude ?? ''}`;
  if (!cache.has(key)) {
    const p = categoryApi.getCategoryProducts(categoryId, {
      lat: loc?.latitude, lng: loc?.longitude, includeOutOfRange: true, anonId: getAnonymousId(), limit,
    })
      .then((r) => ({ products: r?.data?.products || [], sponsored: r?.data?.sponsored || [] }))
      .catch(() => ({ products: [], sponsored: [] }));
    cache.set(key, p);
    p.finally(() => setTimeout(() => cache.delete(key), 60000));
  }
  return cache.get(key);
}

/** { products, sponsored, loading } for a category; nothing is fetched without an id. */
export function useCategoryListing(categoryId, limit = 24) {
  const [state, setState] = useState({ products: [], sponsored: [], loading: Boolean(categoryId) });
  useEffect(() => {
    if (!categoryId) { setState({ products: [], sponsored: [], loading: false }); return undefined; }
    let live = true;
    setState((s) => ({ ...s, loading: true }));
    loadCategory(categoryId, limit).then((r) => { if (live) setState({ ...r, loading: false }); });
    return () => { live = false; };
  }, [categoryId, limit]);
  return state;
}

const notThis = (productId) => (p) => p.product_id !== productId && p.parent_product_id !== productId;

/** "More in Kitchen & Dining": the parent category, without this product's own category (the grid shows those). */
export function MoreInCategory({ category, leafId, productId }) {
  const { products, loading } = useCategoryListing(category?._id);
  const rest = products.filter(notThis(productId)).filter((p) => String(p.category_id?._id || '') !== String(leafId || ''));
  if (!category || (!loading && rest.length === 0)) return null;
  return (
    <ProductRow
      title={`More in ${category.name}`}
      href={getCategoryRoute(category)}
      products={rest.slice(0, 16)}
      loading={loading}
    />
  );
}

/** Sponsored listings of the parent category (seller-paid; clicks are billed by ProductCard). */
export function SponsoredInCategory({ category, productId }) {
  const { sponsored, loading } = useCategoryListing(category?._id);
  const ads = sponsored.filter(notThis(productId));
  if (!category || loading || ads.length === 0) return null;
  const track = (product) => eventApi.track({
    eventType: 'product_click',
    productId: product.product_id,
    categoryId: category._id,
    source: 'pdp',
    placement: 'sponsored',
    anonId: getAnonymousId(),
  });
  return (
    <ProductRow
      title={`Sponsored in ${category.name}`}
      subtitle="Paid placements from sellers"
      products={ads}
      sponsored
      onCardClick={track}
    />
  );
}

/** A grid of the product's own category, with a link to all of it. */
export function SameCategoryGrid({ category, productId }) {
  const { products, loading } = useCategoryListing(category?._id);
  const items = products.filter(notThis(productId)).slice(0, 12);
  if (!category || (!loading && items.length === 0)) return null;
  return (
    <section aria-labelledby="pdp-same-category" className="bg-white p-3 sm:p-4">
      <div className="mb-3 flex items-end justify-between gap-3">
        <h2 id="pdp-same-category" className="truncate text-base font-bold text-gray-900 sm:text-lg">
          More {category.name}
        </h2>
        <Link href={getCategoryRoute(category)} className="shrink-0 text-sm font-semibold text-brand hover:underline">
          See all
        </Link>
      </div>
      <div className="grid grid-cols-2 gap-x-3 gap-y-6 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
        {loading
          ? Array.from({ length: 6 }).map((_, i) => <ProductCardSkeleton key={i} />)
          : items.map((p) => <ProductCard key={`${p._id}-${p.sku || ''}`} product={p} />)}
      </div>
    </section>
  );
}
