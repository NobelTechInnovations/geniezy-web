import { NextResponse } from 'next/server';

// When the sign-in token ends (ms), read from the JWT in the `token` cookie;
// null when there is no readable token.
function tokenEnds(token) {
  try {
    const part = String(token || '').split('.')[1];
    if (!part) return null;
    const json = JSON.parse(atob(part.replace(/-/g, '+').replace(/_/g, '/')));
    return Number.isFinite(json.exp) ? json.exp * 1000 : null;
  } catch {
    return null;
  }
}

// Only paths on this site: never //host or https://… (open redirect).
const safePath = (p) => (typeof p === 'string' && p.startsWith('/') && !p.startsWith('//') && !p.startsWith('/\\') ? p : '/');

export function middleware(request) {
  const { pathname, search } = request.nextUrl;
  const flagged = request.cookies.get('isLoggedIn')?.value === 'true';
  const ends = tokenEnds(request.cookies.get('token')?.value);
  // An ended token (30 days) is not a sign-in, even with the flag still set.
  const signedIn = flagged && (ends === null || ends > Date.now());

  // Checkout and account need a signed-in buyer: sign in, then come straight
  // back here. /order-success does its own check (see git history).
  const isProtected = ['/checkout', '/account'].some((path) => pathname.startsWith(path));
  if (!signedIn && isProtected) {
    const url = new URL('/login', request.url);
    url.searchParams.set('redirect', `${pathname}${search}`);
    const res = NextResponse.redirect(url);
    if (flagged) {
      res.cookies.delete('isLoggedIn');
      res.cookies.delete('token');
    }
    return res;
  }

  // Already signed in: the sign-in page goes on to where the buyer was going.
  if (signedIn && pathname === '/login') {
    return NextResponse.redirect(new URL(safePath(request.nextUrl.searchParams.get('redirect')), request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/login', '/checkout', '/account/:path*'],
};
