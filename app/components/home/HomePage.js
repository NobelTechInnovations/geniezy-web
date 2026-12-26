'use client';

import { Fragment, useEffect, useState } from 'react';
import Link from 'next/link';
import ProductRow from '../common/products/ProductRow';
import LocationPrompt from '../common/LocationPrompt';
import Skeleton from '../ui/Skeleton';
import SponsoredSpace from '../ads/SponsoredSpace';
import OyklaneSpace from '../ads/OyklaneSpace';
import HeroCarousel from './HeroCarousel';
import { GridRow } from './HomeGrid';
import HomeMosaic from './HomeMosaic';
import { homeFeedApi, eventApi } from '../../redux/services/apiService';
import { getAnonymousId } from '../../services/browsingHistory/anonymousId';
import { noteAds } from '../../services/pageAds';
import { useDeliveryLocation } from '../../hooks/useDeliveryLocation';
import { getCategoryRoute } from '../../shared/utils/getCategoryRoute';
import { categoryIcon } from '../../shared/utils/categoryIcon';
import { webSections } from '../../shared/control';
import useSiteInfo from '../../hooks/useSiteInfo';

// Rows without their own "See all" target get one here.
const ROW_LINKS = { trending: '/search?sort=trending', popular: '/search?sort=popular' };
const MAX_BEST_ROWS = 4;
const EMPTY = { hero: [], grid: [], mosaic: null, rows: [], sponsored: [], departments: [] };

function rowLink(row) {
  if (row.link) return row.link;
  if (row.type === 'best' && row.category_id) return `${getCategoryRoute({ _id: row.category_id, slug: row.category_slug })}&sort=popular`;
  return ROW_LINKS[row.key] || null;
}

const inFours = (list) => list.reduce((out, item, i) => {
  if (i % 4 === 0) out.push([]);
  out[out.length - 1].push(item);
  return out;
}, []);

/** Phones: departments as a swipeable strip (the header menu covers larger screens). Grey until they are known, so what is below stays where it is. */
function Departments({ departments, loading }) {
  if (!loading && !departments?.length) return null;
  return (
    <nav aria-label="Departments" className="border-b border-gray-200 bg-white md:hidden">
      <ul className="flex gap-1 overflow-x-auto px-2 py-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {loading && [1, 2, 3, 4, 5, 6].map((i) => (
          <li key={i} aria-hidden="true" className="flex w-[72px] shrink-0 flex-col items-center gap-1 px-1 py-1">
            <Skeleton className="h-11 w-11" rounded="rounded-full" />
            <span className="flex h-[27.5px] items-center"><Skeleton className="h-2.5 w-12" /></span>
          </li>
        ))}
        {departments?.map((d) => {
          const Icon = categoryIcon(d);
          return (
            <li key={d._id} className="shrink-0">
              <Link href={getCategoryRoute(d)} className="group flex w-[72px] flex-col items-center gap-1 rounded-lg px-1 py-1 text-center">
                <span className="flex h-11 w-11 items-center justify-center rounded-full bg-brand-soft text-brand group-hover:bg-brand group-hover:text-white">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <span className="line-clamp-2 min-h-[27.5px] text-[11px] font-medium leading-tight text-gray-800">{d.name}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

/**
 * Home, all computed by the server from the catalogue and buyer behaviour:
 * offer slides, rows of four-tile cards (budget picks, top deals, one card
 * per department), the offer mosaic after the first row of cards and,
 * between the card rows, product rows (recommended, trending, deals, best in
 * each department, new arrivals). Sponsored products keep their own
 * labelled spaces: a strip after the mosaic, a row, and one wide card
 * further down (plus the header's and the footer's). An ad from Oyklane Ads
 * comes after the second row of cards. Staff can switch the slides, the cards
 * and the mosaic off (Admin ▸ App & website); the product rows come arranged.
 */
export default function HomePage() {
  const { ready, location } = useDeliveryLocation();
  const [feed, setFeed] = useState(null);
  const [error, setError] = useState(false);
  const [tries, setTries] = useState(0);

  useEffect(() => {
    if (!ready) return undefined;
    let alive = true;
    setError(false);
    homeFeedApi.getFeed({ lat: location?.latitude, lng: location?.longitude, anonId: getAnonymousId(), includeOutOfRange: true })
      .then((res) => {
        if (!alive) return;
        noteAds(res?.data?.sponsored);
        setFeed(res?.success ? { ...EMPTY, ...res.data } : EMPTY);
      })
      .catch(() => { if (alive) { setError(true); setFeed((f) => f || EMPTY); } });
    return () => { alive = false; };
  }, [ready, location, tries]);
  const again = () => { setFeed(null); setTries((n) => n + 1); };

  const loading = !feed;
  const on = webSections(useSiteInfo()?.control);
  const grid = (on.cards && feed?.grid) || [];
  const sponsored = feed?.sponsored || [];
  const hasRecentCard = grid.some((c) => c.key === 'recent');

  const track = (type, product, position, placement = 'homepage') => eventApi.track({
    eventType: type === 'personalized' ? 'recommendation_click' : 'product_click',
    productId: product.product_id,
    categoryId: product.category_id?._id,
    source: 'homepage',
    placement,
    basedOn: type,
    position,
    anonId: getAnonymousId(),
  });

  // Product rows, in the server's order, with sponsored second; best-in rows capped
  // because every department already has its own card.
  let bestRows = 0;
  const rows = (feed?.rows || []).filter((row) => {
    if (row.key === 'recent' && hasRecentCard) return false;
    if (row.type === 'best') return ++bestRows <= MAX_BEST_ROWS;
    return true;
  });
  const queue = rows.map((row) => (
    <ProductRow
      key={row.key}
      title={row.title}
      subtitle={row.subtitle}
      href={rowLink(row)}
      products={row.products}
      onCardClick={(p, position) => track(row.type, p, position)}
    />
  ));
  if (sponsored.length) {
    queue.splice(Math.min(1, queue.length), 0, (
      <ProductRow
        key="sponsored"
        title="Sponsored products"
        sponsored
        products={sponsored}
        onCardClick={(p, position) => track('sponsored', p, position, 'sponsored')}
      />
    ));
  }

  const gridRows = inFours(grid);
  const locationPrompt = ready && !location && (
    <LocationPrompt message="Set your delivery location to see what can reach you today, and groceries from stores near you." />
  );
  const mosaic = on.mosaic && <HomeMosaic mosaic={feed?.mosaic} />;
  // Large screens: the first cards ride up over the hero's lower part (see BAND in HeroCarousel).
  const overlap = on.slides && on.cards && (loading || gridRows.length > 0);

  return (
    <div className="w-full bg-canvas">
      <Departments departments={feed?.departments} loading={loading} />
      {on.slides && <HeroCarousel slides={feed?.hero || []} loading={loading} alone={!overlap} />}

      <div className={`relative z-10 flex w-full flex-col gap-4 px-3 pb-8 sm:gap-5 sm:px-4 lg:px-6 ${overlap ? 'mt-3 lg:-mt-40' : 'mt-3'}`}>
        {loading && (
          <>
            {on.cards && <GridRow loading />}
            <ProductRow title="Loading" loading />
          </>
        )}

        {gridRows.map((cards, i) => (
          <Fragment key={cards[0].key}>
            <GridRow cards={cards} onProductOpen={(card, product, position) => track(card.type, product, position, 'home_grid')} />
            {i === 0 && locationPrompt}
            {i === 0 && mosaic}
            {i === 0 && <SponsoredSpace space="strip" />}
            {queue[i]}
            {i === Math.min(1, gridRows.length - 1) && <OyklaneSpace space="home" />}
            {i === Math.min(2, gridRows.length - 1) && <SponsoredSpace space="spotlight" />}
          </Fragment>
        ))}
        {gridRows.length === 0 && locationPrompt}
        {gridRows.length === 0 && mosaic}
        {!loading && gridRows.length === 0 && <OyklaneSpace space="home" />}
        {queue.slice(gridRows.length)}

        {!loading && rows.length === 0 && gridRows.length === 0 && (
          <div className="card px-4 py-12 text-center">
            <p className="text-base font-semibold text-gray-900">
              {error ? 'We couldn’t load products right now' : 'No products are listed near you yet'}
            </p>
            <p className="mt-1 text-sm text-gray-600">
              {error ? 'Please try again in a moment.' : 'Try another delivery location, or browse every department.'}
            </p>
            {error
              ? <button type="button" onClick={again} className="btn mt-4 h-10 px-5 text-sm">Try again</button>
              : <Link href="/categories" className="btn mt-4 h-10 px-5 text-sm">Browse all categories</Link>}
          </div>
        )}
      </div>
    </div>
  );
}
