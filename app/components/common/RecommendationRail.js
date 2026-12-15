'use client';

import { useEffect, useRef, useState } from 'react';
import ProductRow from './products/ProductRow';
import { recommendationApi, eventApi } from '../../redux/services/apiService';
import { getLocationFromLocalStorage } from '../../services/deliveryLocation';
import { getAnonymousId } from '../../services/browsingHistory/anonymousId';

/**
 * Context-aware recommendation rails (Phase 4, M3) — one component reused
 * on every placement (home/category/pdp/cart/search). Fetches from the
 * unified /gz/recommendations endpoint, renders each returned rail with the
 * same ProductCard used everywhere else (visual consistency), and tracks
 * recommendation_impression (batch, on render) + recommendation_click
 * (on click) so seller/admin analytics can measure recommendation
 * performance per placement.
 *
 * Props:
 *  - context: 'home'|'category'|'pdp'|'cart'|'search' (required)
 *  - categoryId / productId / searchQuery / cartProductIds: context-specific
 *  - placements: only show these rails (e.g. ['pdp_similar']); two rails on
 *    one page with the same request share one fetch
 *  - titles: { placement: 'Title' } to rename rails
 *  - className: optional wrapper className override
 */
const inflight = new Map(); // same request from several rails on a page → one fetch

function fetchRails(params) {
  const key = JSON.stringify(params);
  if (!inflight.has(key)) {
    const p = recommendationApi.getRecommendations(params)
      .then((r) => (r?.success ? r.data.rails || [] : []))
      .catch((error) => { console.error('Error fetching recommendations:', error); return []; });
    inflight.set(key, p);
    p.finally(() => setTimeout(() => inflight.delete(key), 5000));
  }
  return inflight.get(key);
}

export default function RecommendationRail({ context, categoryId, productId, searchQuery, cartProductIds, placements, titles, loadingTitle = 'Recommended for you', className = '' }) {
  const [rails, setRails] = useState([]);
  const [loading, setLoading] = useState(true);
  const trackedImpressions = useRef(new Set());

  useEffect(() => {
    let cancelled = false;

    const fetchRecs = async () => {
      setLoading(true);
      const location = getLocationFromLocalStorage();
      const all = await fetchRails({
        context,
        categoryId,
        productId,
        searchQuery,
        cartProductIds,
        lat: location?.latitude,
        lng: location?.longitude,
        // like listings: sellers beyond the same-day zone still ship by standard delivery
        includeOutOfRange: true,
        anonId: getAnonymousId(),
      });
      if (cancelled) return;
      setRails(all.filter((r) => r.products?.length && (!placements || placements.includes(r.placement))));
      setLoading(false);
    };

    fetchRecs();
    return () => { cancelled = true; };
    // cartProductIds is an array — stringify so the effect doesn't refire
    // every render on a new-but-equal array reference from the caller.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [context, categoryId, productId, searchQuery, JSON.stringify(cartProductIds), JSON.stringify(placements)]);

  // Fire one batch recommendation_impression per rail, once per render
  // (guarded so re-renders from unrelated state changes don't double-track).
  useEffect(() => {
    rails.forEach((rail) => {
      const key = `${rail.placement}:${rail.title}:${rail.products.map((p) => p._id).join(',')}`;
      if (trackedImpressions.current.has(key) || rail.products.length === 0) return;
      trackedImpressions.current.add(key);
      eventApi.track({
        eventType: 'recommendation_impression',
        placement: rail.placement,
        basedOn: rail.based_on,
        productIds: rail.products.map((p) => p.product_id),
        positions: rail.products.map((_, i) => i + 1),
        anonId: getAnonymousId(),
      });
    });
  }, [rails]);

  const handleCardClick = (rail, position, product) => {
    eventApi.track({
      eventType: 'recommendation_click',
      productId: product.product_id,
      categoryId: product.category_id?._id,
      placement: rail.placement,
      basedOn: rail.based_on,
      position,
      anonId: getAnonymousId(),
    });
  };

  if (loading) {
    return <ProductRow title={loadingTitle} loading className={className} />;
  }

  if (rails.length === 0) return null;

  return (
    <div className={`flex w-full flex-col gap-3 ${className}`}>
      {rails.map((rail) => (
        <ProductRow
          key={rail.placement + rail.title}
          title={titles?.[rail.placement] || rail.title}
          products={rail.products}
          onCardClick={(p, position) => handleCardClick(rail, position, p)}
        />
      ))}
    </div>
  );
}
