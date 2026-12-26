// Which pages need a sign-in, and where the sign-in page leads. Also read by the site's own server (middleware.js).

/** Pages that need a signed-in buyer: an ended sign-in goes to sign-in and back. */
const PRIVATE = ['/checkout', '/account', '/orders', '/returns', '/order-success', '/gift-card'];
export const isPrivatePath = (path) => PRIVATE.some((p) => path === p || path.startsWith(`${p}/`));

/** Only paths on this site: never //host or https://… (open redirect). */
export const safePath = (p) => (typeof p === 'string' && p.startsWith('/') && !p.startsWith('//') && !p.startsWith('/\\') ? p : '/');

/** Sign-in, then back to `path`. */
export function loginUrl(path) {
  const back = safePath(path);
  return back === '/' ? '/login' : `/login?redirect=${encodeURIComponent(back)}`;
}

/**
 * Where a visitor goes instead of the page they asked for (one of middleware.js), or null. cookie: (name) => value.
 * A first look only, the API decides. isLoggedIn is a sign-in from before December 2026: the page moves it over
 * (session.js), so it is let in, but never sent away from the sign-in page.
 */
export function sendTo(pathname, search, cookie) {
  const signedIn = cookie('oyk_in') === '1';
  if (pathname === '/login') return signedIn ? safePath(new URLSearchParams(search).get('redirect')) : null;
  return signedIn || cookie('isLoggedIn') === 'true' ? null : loginUrl(`${pathname}${search}`);
}
