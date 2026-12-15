'use client';

import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { AdChip } from './AdCard';
import { adApi } from '@/app/redux/services/apiService';
import { getAnonymousId } from '@/app/services/browsingHistory/anonymousId';
import { useDeliveryLocation } from '@/app/hooks/useDeliveryLocation';

const KEY = 'oykloom_header_ad';
const KEEP_MS = 15 * 60 * 1000; // a click token lasts 30 minutes

function saved(place) {
  try {
    const hit = JSON.parse(sessionStorage.getItem(KEY));
    return hit?.place === place && Date.now() - hit.at < KEEP_MS ? hit : null;
  } catch {
    return null;
  }
}

/**
 * The header's sponsored space, at the end of the department row on large
 * screens: one product from a running campaign. It stays the same for 15
 * minutes while the buyer moves around; empty when no campaign fits.
 */
export default function HeaderAd() {
  const { ready, location } = useDeliveryLocation();
  const pathname = usePathname();
  const [product, setProduct] = useState(null);

  useEffect(() => {
    if (!ready || !window.matchMedia('(min-width: 64rem)').matches) return undefined;
    const place = `${location?.latitude ?? ''},${location?.longitude ?? ''}`;
    const hit = saved(place);
    if (hit) {
      setProduct((p) => (p?._id === hit.product?._id ? p : hit.product));
      return undefined;
    }
    let alive = true;
    adApi.space({ space: 'header', lat: location?.latitude, lng: location?.longitude, anonId: getAnonymousId() }).then(([first = null]) => {
      if (!alive) return;
      try { sessionStorage.setItem(KEY, JSON.stringify({ at: Date.now(), place, product: first })); } catch { /* private window: asked again next page */ }
      setProduct(first);
    });
    return () => { alive = false; };
  }, [ready, location, pathname]);

  if (!product || pathname.includes(product.product_id)) return null;
  return <div className="hidden shrink-0 pl-2 lg:block"><AdChip product={product} /></div>;
}
