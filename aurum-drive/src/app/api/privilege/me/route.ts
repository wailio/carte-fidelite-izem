import { NextRequest, NextResponse } from 'next/server'
import {
  PRIVILEGE_COOKIE_NAME,
  createPrivilegeSessionToken,
  getPrivilegeCookieOptions,
  isHttpsRequest,
  requirePrivilegeSession,
} from '@/lib/privilege-auth'
import { getClientSafeProfile } from '@/lib/privilege-repo'

export const dynamic = 'force-dynamic'
export const revalidate = 0

export async function GET(request: NextRequest) {
  const session = await requirePrivilegeSession(request)
  if (!session) {
    return NextResponse.json({ authenticated: false }, { status: 401 })
  }

  const secureCookie = isHttpsRequest(request)

  try {
    const profile = await getClientSafeProfile(session.cid)
    if (!profile) {
      const res = NextResponse.json({ authenticated: false }, { status: 401 })
      res.cookies.set(PRIVILEGE_COOKIE_NAME, '', {
        httpOnly: true,
        secure: secureCookie,
        sameSite: 'lax',
        maxAge: 0,
        path: '/',
        expires: new Date(0),
      })
      return res
    }

    const res = NextResponse.json(
      { authenticated: true, profile },
      { headers: { 'Cache-Control': 'no-store, no-cache, must-revalidate, private' } }
    )

    // Sliding refresh when token is older than 7 days so active clients stay logged in
    if (Date.now() - session.iat > 7 * 24 * 60 * 60 * 1000) {
      const refreshed = await createPrivilegeSessionToken({
        id: profile.id,
        username: session.u,
      })
      res.cookies.set(
        PRIVILEGE_COOKIE_NAME,
        refreshed,
        getPrivilegeCookieOptions(request)
      )
    }

    return res
  } catch (err) {
    console.error('GET /api/privilege/me error:', err)
    return NextResponse.json({ authenticated: false }, { status: 500 })
  }
}
