'use client';

import { useEffect, useState } from 'react';
import { getLocationFromLocalStorage, LOCATION_EVENT } from '../components/common/LocationDropdown';

/**
 * The buyer's saved delivery location, kept current when it changes
 * anywhere on the page. `ready` is false until localStorage has been read
 * (first client render), so lists don't fetch twice on load.
 */
export function useDeliveryLocation() {
  const [state, setState] = useState({ ready: false, location: null });
  useEffect(() => {
    setState({ ready: true, location: getLocationFromLocalStorage() });
    const onChange = () => setState({ ready: true, location: getLocationFromLocalStorage() });
    window.addEventListener(LOCATION_EVENT, onChange);
    return () => window.removeEventListener(LOCATION_EVENT, onChange);
  }, []);
  return state;
}
