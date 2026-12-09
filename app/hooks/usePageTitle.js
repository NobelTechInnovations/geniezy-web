'use client';

import { useEffect } from 'react';
import { SITE_NAME } from '../shared/site';

/** Browser-tab title for pages whose title comes from loaded data (product, category…). */
export default function usePageTitle(title) {
  useEffect(() => {
    if (title) document.title = `${title} | ${SITE_NAME}`;
  }, [title]);
}
