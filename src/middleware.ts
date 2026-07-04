import { type NextRequest, NextResponse } from 'next/server';
import { updateSession } from '~/lib/supabase/middleware';

const PROTECTED_PATHS = ['/dashboard', '/documents', '/settings'];
const AUTH_PATHS = [
  '/auth/login',
  '/auth/signup',
  '/auth/forgot-password',
  '/auth/reset-password',
  '/auth/verify-email',
];

export async function middleware(request: NextRequest) {
  const { supabaseResponse, user } = await updateSession(request);
  const { pathname } = request.nextUrl;

  const isProtected = PROTECTED_PATHS.some((p) => pathname.startsWith(p));
  const isAuthPage = AUTH_PATHS.some((p) => pathname.startsWith(p));

  // Redirect to login if user is not authenticated and trying to access protected paths
  if (isProtected && !user) {
    const url = new URL('/auth/login', request.url);
    // Keep track of redirect URL
    url.searchParams.set('redirectedFrom', pathname);
    return NextResponse.redirect(url);
  }

  // Redirect to dashboard if user is authenticated and trying to access login/signup paths
  if (isAuthPage && user) {
    return NextResponse.redirect(new URL('/dashboard', request.url));
  }

  // Redirect root '/' directly to dashboard or login
  if (pathname === '/') {
    if (user) {
      return NextResponse.redirect(new URL('/dashboard', request.url));
    } else {
      return NextResponse.redirect(new URL('/auth/login', request.url));
    }
  }

  return supabaseResponse;
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - api/trpc (trpc api routes, handled inside procedures)
     */
    '/((?!_next/static|_next/image|favicon.ico|api/trpc).*)',
  ],
};
