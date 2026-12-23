'use client';

import { Fragment, useEffect, useRef, useState } from 'react';
import ProductRow from '../common/products/ProductRow';
import SponsoredSpace from '../ads/SponsoredSpace';
import OyklaneSpace from '../ads/OyklaneSpace';
import { recommendationApi, eventApi } from '../../redux/services/apiService';
import { getAnonymousId } from '../../services/browsingHistory/anonymousId';
import { useDeliveryLocation } from '../../hooks/useDeliveryLocation';
import { useNear } from '../../hooks/useNear';
import { getCategoryRoute } from '../../shared/utils/getCategoryRoute';

/** All of what a row shows: its section sorted the same way. */
function rowLink({ sort, category }) {
  if (!sort) return null;
  if (!category) return `/search?sort=${sort}`;
  const base = getCategoryRoute(category);
  return `${base}${base.includes('?') ? '&' : '?'}sort=${sort}`;
}

/**
 * Everything under a results page, across the full width: a sponsored
 * spotlight and an ad from Oyklane Ads, then rows picked by the server for these results and this buyer
 * (recommended, also viewed, best sellers, deals, bought together, top rated,
 * trending, new, browsing history), with a sponsored row among them.
 * Loaded when the buyer gets near the end of the results.
 *   shown  ids of the products on this page: never repeated, and what
 *          "also viewed" and "bought together" start from
 *   words  the category names the page is about (for the Oyklane ad)
 */
export default function UnderResults({ categoryId, query, words, shown = [] }) {
  const marker = useRef(null);
  const near = useNear(marker, 900);
  const { ready, location } = useDeliveryLocation();
  const [rows, setRows] = useState(null);
  const key = shown.join(',');

  useEffect(() => {
    if (!near || !ready) return undefined;
    let alive = true;
    recommendationApi.getRecommendations({
      context: 'results', categoryId, searchQuery: query || undefined, shown: key, lat: location?.latitude, lng: location?.longitude, includeOutOfRange: true, anonId: getAnonymousId(),
    })
      .then((res) => {
        if (!alive) return;
        const list = res?.data?.rails || [];
        setRows(list);
        list.forEach((row) => eventApi.track({
          eventType: 'recommendation_impression',
          placement: row.placement,
          basedOn: row.based_on,
          productIds: row.products.map((p) => p.product_id),
          positions: row.products.map((_, i) => i + 1),
          anonId: getAnonymousId(),
        }));
      })
      .catch(() => { if (alive) setRows([]); });
    return () => { alive = false; };
  }, [near, ready, location, categoryId, query, key]);

  const opened = (row) => (product, position) => eventApi.track({
    eventType: 'recommendation_click',
    productId: product.product_id,
    categoryId: product.category_id?._id,
    placement: row.placement,
    basedOn: row.based_on,
    position,
    anonId: getAnonymousId(),
  });

  return (
    <div ref={marker} className="mt-6 flex w-full flex-col gap-4 sm:gap-5">
      <div className="flex flex-wrap gap-4 empty:hidden">
        <SponsoredSpace space="spotlight" categoryId={categoryId} query={query} className="w-full max-w-[540px]" />
        <OyklaneSpace space="listing" words={words} query={query} />
      </div>
      {near && rows === null && <><ProductRow title="Recommended for you" loading /><ProductRow title="Best sellers" loading /></>}
      {rows?.map((row, i) => (
        <Fragment key={row.key}>
          <ProductRow title={row.title} subtitle={row.subtitle} href={rowLink(row)} products={row.products} onCardClick={opened(row)} />
          {i === Math.min(1, rows.length - 1) && <SponsoredSpace space="row" categoryId={categoryId} query={query} title="More sponsored products" />}
        </Fragment>
      ))}
      {rows?.length === 0 && <SponsoredSpace space="row" categoryId={categoryId} query={query} />}
    </div>
  );
}
