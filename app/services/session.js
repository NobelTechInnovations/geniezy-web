// Who is signed in on this device. The key is a cookie that only the server reads: buyer-service sets it, and with it
// the sign oyk_in for the page. The page itself keeps the name and the number, to greet the buyer at once.
export { isPrivatePath, loginUrl, safePath } from './signInPaths.js';

const SESSION = '/v1/shop/auth/session';
const PERSON = 'oyk_person';
// Until December 2026 the key and the buyer's details lay in this browser's storage.
const OLD_KEY = 'geniezy_token';
const OLD = [OLD_KEY, 'geniezy_user', 'geniezy_token_expiry'];
const oldKey = () => localStorage.getItem(OLD_KEY);

const endCookie = (name) => { document.cookie = `${name}=; path=/; max-age=0`; };

/** Also true for somebody whose old key has not moved over yet: their next call does that (apiService). */
export const signedIn = () => typeof window !== 'undefined' && (/(^|; )oyk_in=1/.test(document.cookie) || Boolean(oldKey()));

/** { name, phone }; null for a guest, or when this device doesn't know. */
export function person() {
  try {
    return (signedIn() && JSON.parse(localStorage.getItem(PERSON))) || null;
  } catch {
    return null;
  }
}

/** Signed in: the cookie came with the server's answer, `customer` is who it is for. */
export function startSession({ name, phone }) {
  localStorage.setItem(PERSON, JSON.stringify({ name, phone }));
  dropOld();
}

function dropOld() {
  if (!OLD.some((k) => localStorage.getItem(k))) return;
  OLD.forEach((k) => localStorage.removeItem(k));
  ['isLoggedIn', 'token'].forEach(endCookie);
  import('./indexedDB')
    .then(({ openDB }) => openDB())
    .then((db) => db.transaction('auth', 'readwrite').objectStore('auth').clear())
    .catch(() => {}); // nothing stored
}

function forget() {
  localStorage.removeItem(PERSON);
  endCookie('oyk_in');
  dropOld();
  window.dispatchEvent(new Event('authEnded'));
}

/** Once per device: the old key is traded for the cookie. No answer, and it waits for the next call. */
let moving = null;
export function moveOldSession(ask = fetch) {
  if (typeof window === 'undefined' || !oldKey()) return Promise.resolve();
  moving ??= (async () => {
    const res = await ask(SESSION, { method: 'POST', headers: { Authorization: `Bearer ${oldKey()}` } });
    if (res.ok) startSession((await res.json()).data);
    else if (res.status === 401) forget();
  })().catch(() => {}).finally(() => { moving = null; });
  return moving;
}

/** From the server: { name, phone, email }, or null when nobody is signed in. Throws without an answer. */
export async function whoIsSignedIn(ask = fetch) {
  await moveOldSession(ask);
  const res = await ask(SESSION);
  if (!res.ok || oldKey()) throw new Error('No answer');
  const { data } = await res.json();
  if (!data.signed_in) {
    forget();
    return null;
  }
  startSession(data);
  return data;
}

/** When a page opens: who is signed in ({} when the name isn't known now), or null. */
export async function restoreSession(ask = fetch) {
  await moveOldSession(ask);
  if (signedIn()) return person() || whoIsSignedIn(ask).catch(() => ({}));
  localStorage.removeItem(PERSON); // it ended by itself
  return null;
}

/** The buyer signs out. Only the server can end the cookie: without its answer they are still signed in, and this throws. */
export async function signOut(ask = fetch) {
  const res = await ask(SESSION, { method: 'DELETE' });
  if (!res.ok) throw new Error('Still signed in');
  forget();
}

/** The server no longer takes this sign-in, or the account is gone. The cart on this device stays. */
export async function endSession(ask = fetch) {
  await ask(SESSION, { method: 'DELETE' }).catch(() => {});
  forget();
}

/** Did the sign-in end? Yes when a call that went out signed in (apiService marks it) comes back with 401; a guest's 401 means nothing. */
export const sessionOver = (error) => error.response?.status === 401 && Boolean(error.config?.signedIn) && signedIn() && !oldKey();
