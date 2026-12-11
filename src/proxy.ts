import { NextResponse, type NextRequest } from 'next/server';

const SESSION_COOKIE = 'dt_session';

/**
 * Edge route guard. Visitors without a session marker never receive a protected
 * page; they are sent to /login with a `next` param. This is a UX/perf guard –
 * real authorization is enforced by the Express API on every request.
 */
export function proxy(request: NextRequest) {
  const hasSession = request.cookies.get(SESSION_COOKIE)?.value === '1';
  if (hasSession) return NextResponse.next();

  const loginUrl = new URL('/login', request.url);
  const next = request.nextUrl.pathname + request.nextUrl.search;
  if (next !== '/') loginUrl.searchParams.set('next', next);
  return NextResponse.redirect(loginUrl);
}

export const config = {
  matcher: ['/', '/dashboard/:path*', '/doctors/:path*', '/patients/:path*'],
};
