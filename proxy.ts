import { NextResponse, type NextRequest } from 'next/server'
import { getSessionCookie } from 'better-auth/cookies'

const PROTECTED_PREFIXES = ['/farmer', '/buyer', '/admin']

/**
 * Optimistic navigation guard only. Real authorization happens in every
 * protected layout, server component and server action via `getSessionUser`.
 */
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl
  const hasSessionCookie = Boolean(getSessionCookie(request))

  const isProtected = PROTECTED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  )

  if (isProtected && !hasSessionCookie) {
    const url = request.nextUrl.clone()
    url.pathname = '/login'
    url.search = `next=${encodeURIComponent(pathname)}`
    return NextResponse.redirect(url)
  }

  return NextResponse.next()
}

export const config = {
  matcher: ['/farmer/:path*', '/buyer/:path*', '/admin/:path*'],
}
