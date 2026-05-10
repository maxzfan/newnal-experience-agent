import { NextRequest, NextResponse } from 'next/server';

export function middleware(request: NextRequest) {
  const pathname = request.nextUrl.pathname;
  const didCookie = request.cookies.get('lifescore_did')?.value;

  const isSignInPath = pathname.startsWith('/sign-in');
  const isPublicPath = pathname === '/' || pathname === '/api';

  if (!didCookie && !isSignInPath && !isPublicPath) {
    return NextResponse.redirect(new URL('/sign-in', request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!api|_next|public|favicon).*)'],
};
