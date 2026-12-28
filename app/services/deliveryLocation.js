/*
 * Where the buyer wants things delivered: found by GPS, by searching an area
 * or pincode, or picked from their saved addresses, and kept in this browser
 * for 30 days. The name shown in the header comes from the shop API
 * (/v1/shop/gz/location), which also says whether the pincode is certain.
 */
const KEY = 'user_location';
const KEEP_DAYS = 30;
const VERSION = 2; // 2: names without "Municipal Corporation", checked pincodes
const ROUGH_METRES = 1000;
const EXACT_METRES = 100;
/** Fired on window whenever the delivery location changes. */
export const LOCATION_EVENT = 'oykloom:location';

const shopApi = async () => (await import('@/app/redux/services/apiService')).default;
const post = async (path, body) => (await (await shopApi()).post(`/v1/shop/gz/location/${path}`, body)).data?.data;
const PIN = /^[1-9]\d{5}$/;

function write(location) {
  const until = new Date();
  until.setDate(until.getDate() + KEEP_DAYS);
  localStorage.setItem(KEY, JSON.stringify({ location, expiresAt: until.toISOString() }));
}

export function saveLocationToLocalStorage(location) {
  if (typeof window === 'undefined') return;
  write(location);
  // Lists on the page refetch for the new place instead of reloading the page.
  window.dispatchEvent(new CustomEvent(LOCATION_EVENT, { detail: location }));
}

export function getLocationFromLocalStorage() {
  if (typeof window === 'undefined') return null;
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (saved && new Date(saved.expiresAt) > new Date()) return saved.location;
    localStorage.removeItem(KEY);
  } catch {
    localStorage.removeItem(KEY);
  }
  return null;
}

/** Short name for the header: "Nirman Nagar, Jaipur 302019", "Jaipur 302001", "Pincode 400050"… */
export function locationLabel(location) {
  if (!location) return 'Set location';
  if (location.label) return location.label;
  const city = location.city && !/^(unknown|current location|pincode \d+)$/i.test(location.city) ? location.city : '';
  const pin = location.pincode && location.pincode !== 'Unknown' ? location.pincode : '';
  if (city && pin && !city.includes(pin)) return `${city} ${pin}`;
  return city || (pin ? `Pincode ${pin}` : 'Current location');
}

/** Place from the API → what we keep. */
const toLocation = (place, source) => ({
  city: place.city || '',
  locality: place.locality || '',
  state: place.state || '',
  pincode: place.pincode || '',
  label: place.label || '',
  address: place.address || '',
  latitude: Number(place.latitude),
  longitude: Number(place.longitude),
  source,
  v: VERSION,
});

export function saveDeliveryPlace(place, source) {
  const location = toLocation(place, source);
  saveLocationToLocalStorage(location);
  return location;
}

const ask = (options) => new Promise((resolve, reject) => navigator.geolocation.getCurrentPosition(resolve, reject, options));

/** The device's position, as exact as it can give it. Rejects with a message the buyer can act on. */
async function currentPosition() {
  if (typeof navigator === 'undefined' || !navigator.geolocation) throw new Error('This browser can’t share your location. Search for your area or pincode instead.');
  if (window.isSecureContext === false) throw new Error('Location only works on a secure (https) page. Search for your area or pincode instead.');
  let pos;
  try {
    pos = await ask({ enableHighAccuracy: true, timeout: 12000, maximumAge: 60 * 1000 });
  } catch (err) {
    if (err?.code === 1) throw new Error('Location is blocked for this site. Allow it from the icon next to the web address, or search for your area.');
    try {
      pos = await ask({ enableHighAccuracy: false, timeout: 10000, maximumAge: 5 * 60 * 1000 });
    } catch {
      throw new Error('Your device couldn’t work out where you are (location services may be off). Search for your area or pincode instead.');
    }
  }
  return { latitude: pos.coords.latitude, longitude: pos.coords.longitude, accuracy: Math.round(pos.coords.accuracy || 0) };
}

/** Sure enough of itself for a pin the driver is held to (they mark a delivery only near it). */
export const exactFix = (accuracy) => Number(accuracy) > 0 && Number(accuracy) <= EXACT_METRES;

const line = (s) => String(s || '').trim().replace(/\s+/g, ' ').toLowerCase();
/**
 * The pin to save with an address: the device's own (`point`), else the one it had. Another address line inside the
 * same pincode keeps the old pin, but only as roughly right; another pincode has none: the server finds it.
 */
export function pinToSend(point, old, form) {
  if (point) return { latitude: point.latitude, longitude: point.longitude, exact: point.exact === true };
  const was = old?.location?.coordinates;
  if (!was || String(form.pincode).trim() !== old.pincode) return {};
  return { latitude: was[1], longitude: was[0], exact: old.exact === true && line(form.address) === line(old.address) };
}

/**
 * Where the buyer is now: a place to deliver to, plus
 *   sure   false when the pincode is a guess or the device was only roughly
 *          right: show it for the buyer to check before saving
 *   rough  the device's own error in km, when it is over 1 km
 *   exact  the point is good enough for a pin the driver is held to
 */
export async function locateBuyer() {
  const point = await currentPosition();
  const place = await post('reverse', { lat: point.latitude, lng: point.longitude }).catch(() => null);
  const rough = point.accuracy > ROUGH_METRES ? Math.round(point.accuracy / 1000) : 0;
  return {
    ...(place || {}),
    latitude: point.latitude,
    longitude: point.longitude,
    rough,
    exact: exactFix(point.accuracy),
    sure: Boolean(place?.label && place.pincode && place.pincode_sure !== false && !rough),
  };
}

/** Up to 5 places for an area, street, landmark or pincode. Throws a message for the buyer. */
export async function findPlaces(text) {
  const q = String(text || '').trim();
  if (q.length < 3) throw new Error('Type your area or your 6-digit pincode.');
  try {
    const res = await (await shopApi()).get('/v1/shop/gz/location/search', { params: { q } });
    return res.data?.data?.places || [];
  } catch (err) {
    throw new Error(err.response?.data?.message || 'We couldn’t search right now. Try again in a moment.');
  }
}

/** A pincode → its place (city, state, point). Throws a message for the buyer. */
export async function placeOfPincode(pincode) {
  if (!PIN.test(String(pincode || '').trim())) throw new Error('Enter a 6-digit pincode.');
  try {
    return await post('resolve', { pincode: String(pincode).trim() });
  } catch (err) {
    throw new Error(err.response?.data?.message || 'We couldn’t check that pincode right now. Try again in a moment.');
  }
}

const km = (a, b) => {
  const rad = Math.PI / 180;
  const h = Math.sin(((b.latitude - a.latitude) * rad) / 2) ** 2
    + Math.cos(a.latitude * rad) * Math.cos(b.latitude * rad) * Math.sin(((b.longitude - a.longitude) * rad) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(h));
};

/**
 * The buyer corrected the pincode of a found place. Nearby: the point stays
 * and only the pincode changes. Far away: they mean somewhere else, so the
 * pincode's own place is used.
 */
export async function withPincode(place, pincode) {
  const pin = String(pincode || '').trim();
  if (place.pincode === pin && place.label) return place;
  const other = await placeOfPincode(pin);
  if (km(place, other) > 15) return other;
  const city = place.city || other.city;
  return {
    ...place,
    city,
    state: place.state || other.state,
    pincode: pin,
    label: [[place.locality, city].filter(Boolean).join(', '), pin].filter(Boolean).join(' '),
    address: place.address ? `${place.address.replace(/\s*\d{6}$/, '')} ${pin}` : other.address,
  };
}

/** A signed-in buyer's saved addresses that have a point on the map; [] for guests. */
export async function savedAddresses() {
  const { signedIn } = await import('./session');
  if (!signedIn()) return [];
  try {
    const res = await (await shopApi()).get('/v1/shop/cart/checkout/addressinfo');
    return (res.data?.data?.addresses || [])
      .filter((a) => a.location?.coordinates?.length === 2)
      .map((a) => ({
        id: a._id,
        type: a.addressType || 'home',
        isDefault: Boolean(a.isDefault),
        city: a.city,
        state: a.state,
        pincode: a.pincode,
        label: [a.city, a.pincode].filter(Boolean).join(' '),
        address: [a.address, a.landmark, a.city, a.pincode].filter(Boolean).join(', '),
        latitude: a.location.coordinates[1],
        longitude: a.location.coordinates[0],
      }))
      .sort((a, b) => b.isDefault - a.isDefault);
  } catch {
    return [];
  }
}

/**
 * Names saved before version 2 ("Nirman Nagar, Jaipur Municipal Corporation
 * 302024") are looked up once more. The point doesn't change, so nothing on
 * the page has to reload. Answers the fresh location, or null when current.
 */
export async function refreshSavedLocation() {
  const saved = getLocationFromLocalStorage();
  if (!saved || saved.v === VERSION || !Number.isFinite(Number(saved.latitude))) return null;
  try {
    const place = saved.source === 'pincode' && PIN.test(saved.pincode)
      ? await post('resolve', { pincode: saved.pincode })
      : await post('reverse', { lat: Number(saved.latitude), lng: Number(saved.longitude) });
    if (!place?.label) return null;
    const next = toLocation({ ...place, latitude: saved.latitude, longitude: saved.longitude }, saved.source || 'gps');
    write(next);
    return next;
  } catch {
    return null; // asked again on the next visit
  }
}
