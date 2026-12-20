// The buyer's sign-in on this device, in one place: the token (30 days),
// when it ends, and signing out when the server no longer accepts it.
import { clearAuthDB } from './authDB';

export const TOKEN_KEY = 'geniezy_token';
export const USER_KEY = 'geniezy_user';
export const EXPIRY_KEY = 'geniezy_token_expiry';

/** When a JWT ends (ms since 1970), read from its payload; null if it can't be read. */
export function tokenExpiry(token) {
  try {
    const part = String(token || '').split('.')[1];
    if (!part) return null;
    const json = JSON.parse(atob(part.replace(/-/g, '+').replace(/_/g, '/')));
    return Number.isFinite(json.exp) ? json.exp * 1000 : null;
  } catch {
    return null;
  }
}

export const tokenLive = (token) => {
  if (!token) return false;
  const exp = tokenExpiry(token);
  return exp === null || exp > Date.now() + 10_000;
};

export const currentToken = () => (typeof window !== 'undefined' ? localStorage.getItem(TOKEN_KEY) : null);

/** Pages that need a signed-in buyer: an ended sign-in goes to sign-in and back. */
const PRIVATE = ['/checkout', '/account', '/orders', '/returns', '/order-success', '/gift-card'];
export const isPrivatePath = (path) => PRIVATE.some((p) => path === p || path.startsWith(`${p}/`));

/** Sign-in, then back to `path` (only paths on this site). */
export function loginUrl(path) {
  const back = typeof path === 'string' && path.startsWith('/') && !path.startsWith('//') ? path : '/';
  return back === '/' ? '/login' : `/login?redirect=${encodeURIComponent(back)}`;
}

/**
 * End the sign-in on this device. The guest cart is left alone: it is only
 * cleared when the buyer signs out themselves.
 */
export async function endSession() {
  if (typeof window === 'undefined') return;
  [TOKEN_KEY, USER_KEY, EXPIRY_KEY].forEach((k) => localStorage.removeItem(k));
  document.cookie = 'isLoggedIn=; path=/; max-age=0';
  document.cookie = 'token=; path=/; max-age=0';
  try {
    await clearAuthDB();
  } catch {
    /* nothing stored */
  }
  window.dispatchEvent(new Event('authEnded'));
}
