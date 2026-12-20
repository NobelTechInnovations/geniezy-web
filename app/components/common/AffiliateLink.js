'use client';

import { useEffect } from 'react';
import { siteApi } from '@/app/redux/services/apiService';
import { deviceStorage, noteRef } from '@/app/shared/referral';

/** Any page opened from an affiliate's link (?ref=CODE): keeps the code for an order, and counts the click. */
export default function AffiliateLink() {
  useEffect(() => {
    const code = noteRef(window.location.search, deviceStorage());
    if (code) siteApi.affiliateClick(code);
  }, []);
  return null;
}
