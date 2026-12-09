'use client';

import { useEffect, useState } from 'react';
import { orderApi } from '@/app/redux/services/apiService';

let cached = null; // one request per page load, shared by every component

/**
 * Return and refund windows from /v1/shop/orders/options:
 * { return_window_days, same_day_only_return_hours, refund_days, ... } or null while loading.
 */
export default function useOrderPolicy() {
  const [policy, setPolicy] = useState(null);
  useEffect(() => {
    let alive = true;
    if (!cached) {
      cached = orderApi.getOptions()
        .then((r) => (r?.success ? r.data : null))
        .catch(() => { cached = null; return null; });
    }
    cached.then((p) => alive && setPolicy(p));
    return () => { alive = false; };
  }, []);
  return policy;
}

/** "7-day returns" / "Returns within 24 h if damaged" for a product. */
export function returnLabel(policy, sameDayOnly) {
  if (!policy) return null;
  return sameDayOnly
    ? `Return within ${policy.same_day_only_return_hours} h if damaged, wrong or expired`
    : `${policy.return_window_days}-day returns`;
}
