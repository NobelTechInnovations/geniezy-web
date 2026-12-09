'use client';

import { useEffect, useState } from 'react';
import { categoryApi } from '../redux/services/apiService';

// One /menu request shared by the header, mega menu, mobile drawer and
// footer (the server caches it for 5 minutes too).
const EMPTY = { departments: [], popular_searches: [], top_brands: [] };
const TTL_MS = 5 * 60 * 1000;
let cache = null;
let inflight = null;

export function loadMenu() {
  if (cache && Date.now() - cache.at < TTL_MS) return Promise.resolve(cache.data);
  if (!inflight) {
    inflight = categoryApi.getMenu()
      .then((res) => {
        const data = res?.success ? { ...EMPTY, ...res.data } : (cache?.data || EMPTY);
        cache = { at: Date.now(), data };
        return data;
      })
      .catch(() => cache?.data || EMPTY)
      .finally(() => { inflight = null; });
  }
  return inflight;
}

export function useMenu() {
  const [menu, setMenu] = useState(cache?.data || null);
  useEffect(() => {
    let alive = true;
    loadMenu().then((data) => { if (alive) setMenu(data); });
    return () => { alive = false; };
  }, []);
  return { menu: menu || EMPTY, loading: !menu };
}
