'use client';

import { useRef } from 'react';
import { adApi } from '@/app/redux/services/apiService';
import { getAnonymousId } from '@/app/services/browsingHistory/anonymousId';

/** Reports the opening of a sponsored listing, once per shown ad (the server bills it). */
export function useAdClick(product) {
  const sent = useRef(null);
  return () => {
    const token = product?.sponsored ? product.ad?.token : null;
    if (!token || sent.current === token) return;
    sent.current = token;
    adApi.click(token, getAnonymousId());
  };
}
