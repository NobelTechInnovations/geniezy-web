// The visitor's cookie choice (cookie banner, Cookie policy page).
//
// Essential storage is always on: sign-in, the cart, the delivery location and
// this choice itself. "Personalisation" is off until the visitor allows it: a
// random visitor ID kept between visits, the events that feed "Recently viewed"
// and recommendations, and the on-device viewing history. Sponsored products
// are chosen from the page (search, category, cart), not from the visitor, so
// they show either way.

const KEY = 'oykloom_consent';
const VERSION = 1;
const CHANGED = 'oykloom:consent';
const OPEN = 'oykloom:cookie-settings';

const PERSONALISATION_KEYS = ['browsing_history_anon_id'];

/** { v, personalisation, at } once the visitor has chosen, else null. */
export function readConsent() {
  if (typeof window === 'undefined') return null;
  try {
    const c = JSON.parse(localStorage.getItem(KEY) || 'null');
    return c && c.v === VERSION ? c : null;
  } catch {
    return null;
  }
}

/** True only after the visitor allowed personalisation. */
export const personalisationAllowed = () => Boolean(readConsent()?.personalisation);

/** Stores the choice. Turning personalisation off deletes what it kept on this device. */
export function saveConsent({ personalisation }) {
  const c = { v: VERSION, personalisation: Boolean(personalisation), at: new Date().toISOString() };
  try {
    localStorage.setItem(KEY, JSON.stringify(c));
  } catch {
    // storage full or blocked: the banner asks again next visit
  }
  if (!c.personalisation) forgetPersonalisation();
  window.dispatchEvent(new CustomEvent(CHANGED, { detail: c }));
  return c;
}

// Deletes what personalisation kept: on this device, and on our servers the
// events tied to the visitor ID (and to the account, when signed in).
function forgetPersonalisation() {
  let anonId = null;
  try {
    anonId = localStorage.getItem('browsing_history_anon_id');
    for (const k of PERSONALISATION_KEYS) localStorage.removeItem(k);
  } catch {
    // nothing stored
  }
  import('../redux/services/apiService')
    .then((m) => m.eventApi.forget(anonId))
    .catch(() => {});
  import('./browsingHistory/indexedDB')
    .then((m) => m.clearBrowsingHistory())
    .catch(() => {});
}

/** Calls fn(choice) whenever the visitor changes it; returns the unsubscribe. */
export function onConsentChange(fn) {
  const h = (e) => fn(e.detail);
  window.addEventListener(CHANGED, h);
  return () => window.removeEventListener(CHANGED, h);
}

/** Opens the cookie banner on its choices (footer link, Cookie policy page). */
export const openCookieSettings = () => window.dispatchEvent(new Event(OPEN));

export function onOpenCookieSettings(fn) {
  window.addEventListener(OPEN, fn);
  return () => window.removeEventListener(OPEN, fn);
}
