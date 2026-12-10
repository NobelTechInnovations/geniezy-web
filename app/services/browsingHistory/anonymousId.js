import { personalisationAllowed } from '../consent';

const ANONYMOUS_ID_KEY = 'browsing_history_anon_id';
const TAB_ID_KEY = 'tab_anon_id';

/**
 * The visitor's random ID, sent with recommendation and feed requests.
 * Kept between visits only after the visitor allows personalisation in the
 * cookie banner; until then it is a fresh ID for this tab (sessionStorage),
 * so nothing links one visit to the next.
 */
export const getAnonymousId = () => {
  if (typeof window === 'undefined') return null;
  if (!personalisationAllowed()) {
    let tabId = sessionStorage.getItem(TAB_ID_KEY);
    if (!tabId) {
      tabId = generateAnonymousId();
      sessionStorage.setItem(TAB_ID_KEY, tabId);
    }
    return tabId;
  }
  let anonId = localStorage.getItem(ANONYMOUS_ID_KEY);
  if (!anonId) {
    anonId = generateAnonymousId();
    localStorage.setItem(ANONYMOUS_ID_KEY, anonId);
  }
  return anonId;
};

const generateAnonymousId = () => {
  return 'anon_' + Math.random().toString(36).substring(2, 15) + 
         Math.random().toString(36).substring(2, 15);
};

export const clearAnonymousId = () => {
  localStorage.removeItem(ANONYMOUS_ID_KEY);
};
