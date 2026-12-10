'use client';

import { useEffect, useState } from 'react';
import { siteApi } from '@/app/redux/services/apiService';

let cached = null; // one request per page load, shared by every component

/**
 * { business: { legal_name, registered_address, cin, gstin, support_email,
 * support_phone, support_hours, grievance_name, grievance_designation,
 * grievance_email, grievance_phone }, gst_state } or null while loading.
 * Blank fields are ones staff have not filled in yet.
 */
export default function useSiteInfo() {
  const [info, setInfo] = useState(null);
  useEffect(() => {
    let alive = true;
    if (!cached) {
      cached = siteApi.get().catch(() => { cached = null; return null; });
    }
    cached.then((d) => alive && setInfo(d));
    return () => { alive = false; };
  }, []);
  return info;
}
