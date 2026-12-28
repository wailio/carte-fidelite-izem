import { NextRequest, NextResponse } from 'next/server'
import { SESSION_COOKIE_NAME, verifySessionToken } from '@/lib/admin-auth'

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl

  const isPublicAdminPage = pathname === '/admin' || pathname === '/admin/login'
  const isPublicAdminApi =
    pathname === '/api/admin/login' ||
    pathname === '/api/admin/logout' ||
    pathname === '/api/admin/me'

  if (isPublicAdminPage || isPublicAdminApi) {
    return NextResponse.next()
  }

  const token = request.cookies.get(SESSION_COOKIE_NAME)?.value
  const payload = token ? await verifySessionToken(token) : null

  if (!payload) {
    if (pathname.startsWith('/api/admin')) {
      return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })
    }
    const loginUrl = new URL('/admin/login', request.url)
    return NextResponse.redirect(loginUrl)
  }

  return NextResponse.next()
}

export const config = {
  matcher: ['/admin/:path*', '/api/admin/:path*'],
}
