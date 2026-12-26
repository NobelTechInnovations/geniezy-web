import { NextResponse } from 'next/server';
import { sendTo } from './app/services/signInPaths';

// Checkout and account need a signed-in buyer: sign in, then come straight back here. A signed-in buyer who opens the
// sign-in page goes on to where they were going. /order-success does its own check (see git history).
export function middleware(request) {
  const { pathname, search } = request.nextUrl;
  const to = sendTo(pathname, search, (name) => request.cookies.get(name)?.value);
  return to ? NextResponse.redirect(new URL(to, request.url)) : NextResponse.next();
}

export const config = {
  matcher: ['/login', '/checkout', '/account/:path*'],
};
