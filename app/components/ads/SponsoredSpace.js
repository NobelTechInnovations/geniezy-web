'use client';

import { useEffect, useRef, useState } from 'react';
import ProductRow from '@/app/components/common/products/ProductRow';
import { AdCard, AdSpotlight } from './AdCard';
import { adApi } from '@/app/redux/services/apiService';
import { adsOnPage, noteAds } from '@/app/services/pageAds';
import { getAnonymousId } from '@/app/services/browsingHistory/anonymousId';
import { useDeliveryLocation } from '@/app/hooks/useDeliveryLocation';
import { useNear } from '@/app/hooks/useNear';

/** Sponsored cards side by side; they swipe on phones. A single one takes the wide card. */
export function AdStrip({ products, columns = 3, className = '' }) {
  if (!products?.length) return null;
  if (products.length === 1) return <div className={className}><AdSpotlight product={products[0]} /></div>;
  const cols = { 2: 'md:grid-cols-2', 3: 'md:grid-cols-3', 4: 'md:grid-cols-2 xl:grid-cols-4' }[Math.min(columns, products.length)];
  return (
    <section aria-label="Sponsored products" className={className}>
      <p className="mb-1.5 text-[12px] text-gray-500">Sponsored</p>
      <ul className={`-mx-3 flex snap-x snap-mandatory scroll-px-3 gap-3 overflow-x-auto px-3 [scrollbar-width:none] sm:-mx-4 sm:scroll-px-4 sm:px-4 md:mx-0 md:grid md:overflow-visible md:px-0 ${cols}`}>
        {products.map((p) => (
          <li key={`${p._id}-${p.sku || ''}`} className="w-[84%] shrink-0 snap-start md:w-auto"><AdCard product={p} /></li>
        ))}
      </ul>
    </section>
  );
}

/**
 * A sponsored space of the website: seller campaigns that fit this page
 * (category, search or product; nothing = the buyer's favourite departments).
 * Asked for when it comes near the screen, never repeats an ad the page
 * already shows, and takes no room when no campaign fits.
 *   space    strip (3 cards), row (up to 12), spotlight (1 wide), sidebar (2), footer (4);
 *            menu (2) is the phone menu, which lies over the page and may repeat its ads
 *   exclude  products the page lists itself as sponsored
 */
export default function SponsoredSpace({ space, categoryId, query, productId, exclude = [], title = 'Sponsored products', className = '' }) {
  const ref = useRef(null);
  const near = useNear(ref, 800);
  const { ready, location } = useDeliveryLocation();
  const [products, setProducts] = useState([]);
  const overPage = space === 'menu';
  const skip = useRef(exclude);
  skip.current = exclude;

  useEffect(() => {
    if (!near || !ready) return undefined;
    let alive = true;
    setProducts([]);
    adApi.space({
      space, category: categoryId, q: query, product: productId,
      exclude: overPage ? [] : [...new Set([...skip.current, ...adsOnPage()])],
      lat: location?.latitude, lng: location?.longitude, anonId: getAnonymousId(),
    }).then((list) => {
      if (!alive) return;
      // Two spaces can load at the same moment: the later one drops what is already up.
      const up = new Set(overPage ? [] : adsOnPage());
      const fresh = list.filter((p) => !up.has(p.product_id));
      if (!overPage) noteAds(fresh);
      setProducts(fresh);
    });
    return () => { alive = false; };
  }, [near, ready, location, space, overPage, categoryId, query, productId]);

  let body = null;
  if (products.length > 0) {
    if (space === 'row') body = <ProductRow title={title} sponsored products={products} className={className} />;
    else if (space === 'spotlight') body = <div className={className}><AdSpotlight product={products[0]} /></div>;
    else if (space === 'sidebar' || space === 'menu') {
      body = (
        <section aria-label="Sponsored products" className={className}>
          <p className="mb-1.5 text-[12px] text-gray-500">Sponsored</p>
          <ul className="space-y-2">{products.map((p) => <li key={p._id}><AdCard product={p} small /></li>)}</ul>
        </section>
      );
    } else body = <AdStrip products={products} columns={space === 'footer' ? 4 : 3} className={className} />;
  }
  // The marker is only there to notice when the space comes near; it has no size.
  return <>{!near && <span ref={ref} aria-hidden="true" className="block h-0" />}{body}</>;
}
