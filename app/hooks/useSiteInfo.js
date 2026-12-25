'use client';

import { useEffect, useState } from 'react';
import { siteApi } from '@/app/redux/services/apiService';

// One request shared by every component; asked again when it is old, so what staff change
// (ordering closed, a notice) also reaches a page that stays open.
const KEEP_MS = 3 * 60 * 1000;
let info = null;
let askedAt = 0;
let asking = null;
const shown = new Set();

/** Asks again now, such as after an order was refused. When it fails, what was there stays. */
export function refreshSiteInfo() {
  if (!asking) {
    askedAt = Date.now();
    asking = siteApi.get()
      .then((d) => { info = d || info; shown.forEach((show) => show(info)); })
      .catch(() => { askedAt = 0; })
      .finally(() => { asking = null; });
  }
  return asking;
}
const refreshIfOld = () => { if (Date.now() - askedAt >= KEEP_MS) refreshSiteInfo(); };

/**
 * { business: { legal_name, registered_address, cin, gstin, support_email,
 * support_phone, support_hours, grievance_name, grievance_designation,
 * grievance_email, grievance_phone }, gst_state, oyklane, control } or null while loading.
 * Blank fields are ones staff have not filled in yet. control: see shared/control.js.
 */
export default function useSiteInfo() {
  const [now, setNow] = useState(null);
  useEffect(() => {
    shown.add(setNow);
    if (info) setNow(info);
    refreshIfOld();
    return () => { shown.delete(setNow); };
  }, []);
  return now;
}

/** Once, around every page: keeps the info fresh while the page is looked at. */
export function useFreshSiteInfo() {
  useEffect(() => {
    const look = () => { if (document.visibilityState === 'visible') refreshIfOld(); };
    const timer = setInterval(look, 60 * 1000);
    document.addEventListener('visibilitychange', look);
    return () => { clearInterval(timer); document.removeEventListener('visibilitychange', look); };
  }, []);
}
