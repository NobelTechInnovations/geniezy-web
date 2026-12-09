'use client';

import { useEffect, useState } from 'react';
import ProductRow from '../common/products/ProductRow';
import { homeFeedApi, eventApi } from '../../redux/services/apiService';
import { getAnonymousId } from '../../services/browsingHistory/anonymousId';
import { useDeliveryLocation } from '../../hooks/useDeliveryLocation';

/** "Recently viewed" row from the buyer's own view history (server-side), with live prices. */
export default function RecentViewProducts({ exclude = null, className = '' }) {
  const { ready, location } = useDeliveryLocation();
  const [products, setProducts] = useState([]);

  useEffect(() => {
    if (!ready) return undefined;
    let alive = true;
    homeFeedApi.getRecent({ lat: location?.latitude, lng: location?.longitude, anonId: getAnonymousId(), exclude })
      .then((res) => { if (alive) setProducts(res?.success ? res.data.products || [] : []); })
      .catch(() => { if (alive) setProducts([]); });
    return () => { alive = false; };
  }, [ready, location, exclude]);

  return (
    <ProductRow
      className={className}
      title="Recently viewed"
      subtitle="Pick up where you left off"
      products={products}
      onCardClick={(p, position) => eventApi.track({
        eventType: 'product_click', productId: p.product_id, source: 'recent', position, anonId: getAnonymousId(),
      })}
    />
  );
}
