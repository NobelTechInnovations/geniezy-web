import { useState, useEffect, useRef } from 'react';
import { ChevronDown } from 'lucide-react';

const LOCATION_KEY = 'user_location';
const LOCATION_EXPIRY_DAYS = 30;
/** Fired on window whenever the delivery location changes. */
export const LOCATION_EVENT = 'oykloom:location';

const saveLocationToLocalStorage = (location) => {
  if (typeof window === 'undefined') return; // Check if we're in browser

  const expiry = new Date();
  expiry.setDate(expiry.getDate() + LOCATION_EXPIRY_DAYS);

  const data = {
    location,
    expiresAt: expiry.toISOString()
  };

  localStorage.setItem(LOCATION_KEY, JSON.stringify(data));
  // Lists on the page refetch for the new place instead of reloading the page.
  window.dispatchEvent(new CustomEvent(LOCATION_EVENT, { detail: location }));
};

const getLocationFromLocalStorage = () => {
  if (typeof window === 'undefined') return null; // Check if we're in browser

  const data = localStorage.getItem(LOCATION_KEY);
  if (!data) return null;

  try {
    const parsed = JSON.parse(data);
    if (new Date(parsed.expiresAt) > new Date()) {
      return parsed.location;
    } else {
      localStorage.removeItem(LOCATION_KEY); // Clean expired data
    }
  } catch {
    localStorage.removeItem(LOCATION_KEY); // Malformed
  }

  return null;
};

export { getLocationFromLocalStorage, saveLocationToLocalStorage };

const shopApi = async () => (await import('@/app/redux/services/apiService')).default;

/** Browser position, with a buyer-readable reason when it can't be had. */
async function currentPosition() {
  if (typeof navigator === 'undefined' || !navigator.geolocation) {
    throw new Error('This browser can’t share your location. Enter your pincode instead.');
  }
  if (typeof window !== 'undefined' && window.isSecureContext === false) {
    throw new Error('Location only works on a secure (https) page. Enter your pincode instead.');
  }
  try {
    const status = await navigator.permissions?.query?.({ name: 'geolocation' });
    if (status?.state === 'denied') {
      throw Object.assign(new Error('Location is blocked for this site. Allow it from the lock icon next to the address bar, or enter your pincode.'), { final: true });
    }
  } catch (e) {
    if (e?.final) throw e; // permissions API missing or unsupported: just ask
  }
  const ask = (options) => new Promise((resolve, reject) => navigator.geolocation.getCurrentPosition(resolve, reject, options));
  try {
    // A recent fix is fine for a delivery area; Wi-Fi positioning answers fastest.
    return await ask({ enableHighAccuracy: false, timeout: 15000, maximumAge: 10 * 60 * 1000 });
  } catch (err) {
    if (err?.code === 3) {
      try { return await ask({ enableHighAccuracy: true, timeout: 20000, maximumAge: 0 }); } catch (again) { err = again; }
    }
    if (err?.code === 1) throw new Error('Location permission was turned down. Allow location for this site, or enter your pincode.');
    if (err?.code === 2) throw new Error('Your device couldn’t work out where you are (location services may be off). Enter your pincode instead.');
    throw new Error('Finding your location took too long. Try again, or enter your pincode.');
  }
}

/** Browser location → saved delivery location (named via the shop API). Throws a buyer-readable message. */
export async function detectAndSaveLocation() {
  const position = await currentPosition();
  const { latitude, longitude } = position.coords;
  let place = {};
  try {
    const api = await shopApi();
    const response = await api.post('/v1/shop/gz/location/reverse', { lat: latitude, lng: longitude });
    place = response.data?.data || {};
  } catch {
    // The point alone is enough to find nearby stores; the name is only for the label.
  }
  const location = {
    city: place.city || '',
    locality: place.locality || '',
    pincode: place.pincode || '',
    label: place.label || '',
    latitude,
    longitude,
    source: 'gps',
  };
  saveLocationToLocalStorage(location);
  return location;
}

/** Pincode → saved delivery location, via the shop API. Throws a buyer-readable message. */
export async function resolveAndSavePincode(raw) {
  const pincode = String(raw || '').trim();
  if (!/^\d{6}$/.test(pincode)) throw new Error('Enter a 6-digit pincode.');
  try {
    const api = await shopApi();
    const response = await api.post('/v1/shop/gz/location/resolve', { pincode });
    const d = response.data.data;
    const location = {
      city: d.city || '',
      locality: d.locality || '',
      pincode: d.pincode || pincode,
      label: d.label || '',
      latitude: d.latitude,
      longitude: d.longitude,
      source: 'pincode',
    };
    saveLocationToLocalStorage(location);
    return location;
  } catch (err) {
    throw new Error(err.response?.data?.message || 'We couldn’t check that pincode right now. Try again in a moment.');
  }
}

/** Short label for the header: "Bandra, Mumbai 400050", "Jaipur 302001", "Pincode 400050"… */
export function locationLabel(location) {
  if (!location) return 'Set location';
  if (location.label) return location.label;
  const city = location.city && !/^(unknown|current location|pincode \d+)$/i.test(location.city) ? location.city : '';
  const pin = location.pincode && location.pincode !== 'Unknown' ? location.pincode : '';
  if (city && pin && !city.includes(pin)) return `${city} ${pin}`;
  return city || (pin ? `Pincode ${pin}` : 'Current location');
}

const LocationDropdown = () => {
  const [open, setOpen] = useState(false);
  const [location, setLocation] = useState(null);
  const [pincode, setPincode] = useState('');
  const [busy, setBusy] = useState(null); // 'detect' | 'pincode' | null
  const [error, setError] = useState(null);
  const [isMounted, setIsMounted] = useState(false);
  const boxRef = useRef(null);

  useEffect(() => {
    setIsMounted(true);
    setLocation(getLocationFromLocalStorage());
  }, []);

  useEffect(() => {
    if (!open) return undefined;
    const close = (e) => { if (boxRef.current && !boxRef.current.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, [open]);

  // Every product list on the page was loaded for the old location, so reload.
  const apply = (next) => {
    setLocation(next);
    setOpen(false);
    window.location.reload();
  };

  const run = async (kind, fn) => {
    setBusy(kind);
    setError(null);
    try {
      apply(await fn());
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(null);
    }
  };

  // Don't render anything during SSR
  if (!isMounted) {
    return null;
  }

  return (
    <div className="relative text-sm" ref={boxRef}>
      <button
        type="button"
        className="flex items-center"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
      >
        <span className="text-gray-500 mr-1">Delivering to</span>
        <span className="text-gray-700 mr-1 max-w-[140px] truncate">{locationLabel(location)}</span>
        <ChevronDown className="w-4 h-4 text-gray-500" />
      </button>

      {open && (
        <div className="absolute left-0 md:left-auto md:right-0 mt-2 w-72 bg-white border border-gray-200 rounded-md shadow-lg z-50 p-4">
          <p className="text-xs text-gray-500">Products and delivery times are shown for</p>
          <p className="text-sm font-medium text-gray-800 mb-3">{locationLabel(location)}</p>

          {error && <p className="text-xs text-red-600 bg-red-50 border border-red-100 rounded-md px-2 py-1.5 mb-3">{error}</p>}

          <button
            type="button"
            onClick={() => run('detect', detectAndSaveLocation)}
            disabled={!!busy}
            className="w-full bg-[#004bad] text-white px-3 py-2 rounded-full text-sm font-semibold hover:bg-[#003a8c] disabled:opacity-60"
          >
            {busy === 'detect' ? 'Detecting…' : 'Use my current location'}
          </button>

          <form
            className="mt-3 flex gap-2"
            onSubmit={(e) => { e.preventDefault(); run('pincode', () => resolveAndSavePincode(pincode)); }}
          >
            <input
              type="text"
              inputMode="numeric"
              maxLength={6}
              placeholder="Or enter pincode"
              aria-label="Pincode"
              value={pincode}
              onChange={(e) => setPincode(e.target.value.replace(/\D/g, ''))}
              className="flex-1 min-w-0 border border-gray-300 rounded-md px-2 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#004bad]"
            />
            <button type="submit" disabled={!!busy} className="px-3 py-1.5 rounded-md border border-gray-300 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-60">
              {busy === 'pincode' ? '…' : 'Apply'}
            </button>
          </form>
        </div>
      )}
    </div>
  );
};

export default LocationDropdown;
