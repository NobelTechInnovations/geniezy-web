// Ads from Oyklane Ads (Ads Manager, the owner's own ad network) on the website.
//
// We ask for the ads and draw the cards ourselves instead of running Oyklane's
// slot.js: that script keeps a cookie for 395 days and can add boxes to any
// page, checkout too. This way nothing from outside runs on our pages and no
// cookie is set, as the Cookie policy says. Advertisers pay per view and click,
// so a view counts only when the card is really on screen, and only once.

const API = 'https://ads-api.oyklane.com';
const SERVE = `${API}/v1/network/sites/serve`;
const VISITOR_KEY = 'oyklane_ads_id'; // sessionStorage: gone when the tab closes
const MAX_ADS = 4;
const VIEW_MS = 1000;

const text = (v, max) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, max);
const https = (v) => (/^https:\/\//i.test(String(v ?? '')) ? String(v) : '');
const ownLink = (v) => (String(v ?? '').startsWith(`${API}/`) ? String(v) : '');

function pageAddress(url) {
  try {
    const u = new URL(url);
    return u.origin + u.pathname;
  } catch {
    return '';
  }
}

/**
 * What Oyklane gets: the ad unit, a visitor number, what the page is about, its
 * address (without what follows the ?) and the screen width. `query` is what the
 * visitor typed: sent only when they allowed personalisation (`personal`), else
 * the category (`words`) has to do.
 */
export const adRequest = ({ unit, visitor, words = '', query = '', personal = false, url, width }) => ({
  u: unit,
  v: visitor,
  kw: text((personal && query) || words, 120),
  url: pageAddress(url),
  vw: Math.round(Number(width) || 0),
});

/** What a category or product page is about: its own category, then its department. */
export const categoryWords = (path = []) => [...new Set([path[path.length - 1]?.name, path[0]?.name].filter(Boolean))].join(', ');

/** An ad from an outside buyer: it brings its own code ("markup") or reports to others ("trackers"). Never shown. */
const fromOutside = (ad) => Boolean(ad.markup) || [].concat(ad.trackers ?? []).length > 0;

/** The ads of an answer that we can draw as a card. */
export function readAds(answer) {
  const list = Array.isArray(answer?.ads) ? answer.ads : [];
  return list
    .filter((ad) => ad && typeof ad === 'object' && !fromOutside(ad) && https(ad.clickUrl) && text(ad.headline, 1))
    .slice(0, MAX_ADS)
    .map((ad) => ({
      id: text(ad.id, 64),
      headline: text(ad.headline, 120),
      text: text(ad.text, 200),
      advertiser: text(ad.advertiser, 60),
      site: text(ad.displayUrl, 60),
      cta: text(ad.cta, 24),
      image: https(ad.images?.square) || https(ad.image),
      clickUrl: https(ad.clickUrl),
      impressionUrl: ownLink(ad.impressionUrl),
      viewableUrl: ownLink(ad.viewableUrl),
    }));
}

/**
 * Counts one ad's views: give it the share of the card on screen whenever that
 * changes. `hit` gets impressionUrl once half of it shows, and viewableUrl once
 * it stayed that way for a second.
 */
export function viewCounter(ad, hit) {
  let timer = null;
  let seen = false;
  let viewed = false;
  const stop = () => {
    clearTimeout(timer);
    timer = null;
  };
  return {
    shown(share) {
      if (share < 0.5) return stop();
      if (!seen) {
        seen = true;
        if (ad.impressionUrl) hit(ad.impressionUrl);
      }
      if (!viewed && !timer) {
        timer = setTimeout(() => {
          viewed = true;
          timer = null;
          if (ad.viewableUrl) hit(ad.viewableUrl);
        }, VIEW_MS);
      }
      return undefined;
    },
    stop,
  };
}

const FRESH_MS = 30 * 60_000;

/** True for ads asked for a while ago: their view links work for an hour and their click links for a day. */
export const outOfDate = (askedAt, now = Date.now()) => now - askedAt > FRESH_MS;

const PHONE_MENU = 56; // px; layout/MobileBottomNav.js, on windows narrower than 768

/** The window without the bars over it, for IntersectionObserver: a card behind the header or the phone menu isn't seen. */
export const clearOfBars = (headerHeight, width) => {
  const [top, bottom] = [parseInt(headerHeight, 10) || 0, width < 768 ? PHONE_MENU : 0];
  return `${-top}px 0px ${-bottom}px`.replace(/-0px/g, '0px');
};

const randomId = () => (globalThis.crypto?.randomUUID?.() || `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`);

/** A random number for this tab, so Oyklane can limit how often one visitor sees an ad. Not our own visitor ID. */
export function visitorId(storage) {
  try {
    const kept = storage.getItem(VISITOR_KEY);
    if (kept) return kept;
    const id = randomId();
    storage.setItem(VISITOR_KEY, id);
    return id;
  } catch {
    return randomId();
  }
}

/** Asks Oyklane for the ads of one unit; an empty list when there are none or it can't be reached. */
export async function fetchAds(request) {
  try {
    const res = await fetch(SERVE, {
      method: 'POST',
      headers: { 'content-type': 'text/plain' },
      body: JSON.stringify(request),
      credentials: 'omit',
      signal: AbortSignal.timeout(6000),
    });
    return res.ok ? readAds(await res.json()) : [];
  } catch {
    return [];
  }
}

/** Reports one view; the answer doesn't matter. */
export const reportView = (url) => { fetch(url, { mode: 'no-cors', credentials: 'omit', keepalive: true }).catch(() => {}); };
