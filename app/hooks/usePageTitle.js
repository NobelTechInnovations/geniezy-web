'use client';

import { useEffect } from 'react';
import { SITE_NAME } from '../shared/site';

/** Browser-tab title for pages whose title comes from loaded data (product, category…). */
export default function usePageTitle(title) {
  useEffect(() => {
    if (!title) return undefined;
    const full = `${title} | ${SITE_NAME}`;
    const set = () => { if (document.title !== full) document.title = full; };
    set();
    // When our data is quick, the page's default title can still stream in after it.
    const timers = [250, 1000, 3000].map((ms) => setTimeout(set, ms));
    return () => timers.forEach(clearTimeout);
  }, [title]);
}
