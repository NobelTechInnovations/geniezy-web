'use client';

import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { AdChip } from './AdCard';
import { adApi } from '@/app/redux/services/apiService';
import { getAnonymousId } from '@/app/services/browsingHistory/anonymousId';
import { useDeliveryLocation } from '@/app/hooks/useDeliveryLocation';

const KEY = 'oykloom_header_ads';
const KEEP_MS = 15 * 60 * 1000; // a click token lasts 30 minutes

function saved(place, count) {
  try {
    const hit = JSON.parse(sessionStorage.getItem(KEY));
    return hit?.place === place && hit?.count === count && Date.now() - hit.at < KEEP_MS ? hit : null;
  } catch {
    return null;
  }
}

/**
 * The header's ad strip, right after "All categories" in the department row
 * (tablets and up): products from running seller campaigns, one on tablets
 * and two on large screens, each labelled Sponsored. They stay the same for
 * 15 minutes while the buyer moves around; the strip takes no room when no
 * campaign fits. Nothing in it is made up.
 */
export default function HeaderAd() {
  const { ready, location } = useDeliveryLocation();
  const pathname = usePathname();
  const [products, setProducts] = useState([]);

  useEffect(() => {
    if (!ready || !window.matchMedia('(min-width: 48rem)').matches) return undefined;
    const count = window.matchMedia('(min-width: 80rem)').matches ? 2 : 1;
    const place = `${location?.latitude ?? ''},${location?.longitude ?? ''}`;
    const hit = saved(place, count);
    if (hit) {
      setProducts((list) => (list.map((p) => p._id).join() === (hit.products || []).map((p) => p._id).join() ? list : hit.products || []));
      return undefined;
    }
    let alive = true;
    adApi.space({ space: 'header', limit: count, lat: location?.latitude, lng: location?.longitude, anonId: getAnonymousId() }).then((list) => {
      if (!alive) return;
      const top = list.slice(0, count);
      try { sessionStorage.setItem(KEY, JSON.stringify({ at: Date.now(), place, count, products: top })); } catch { /* private window: asked again next page */ }
      setProducts(top);
    });
    return () => { alive = false; };
  }, [ready, location, pathname]);

  // Not on the page of the product it advertises.
  const shown = products.filter((p) => !pathname.includes(p.product_id));
  if (!shown.length) return null;
  return (
    <ul aria-label="Sponsored products" className="ml-1 mr-2 hidden shrink-0 items-center gap-2 border-l border-gray-200 pl-3 md:flex">
      {shown.map((p) => <li key={p._id}><AdChip product={p} /></li>)}
    </ul>
  );
}
