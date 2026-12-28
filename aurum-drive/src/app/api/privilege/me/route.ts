import { NextRequest, NextResponse } from 'next/server'
import { PRIVILEGE_COOKIE_NAME, requirePrivilegeSession } from '@/lib/privilege-auth'
import { getClientSafeProfile } from '@/lib/privilege-repo'

export async function GET(request: NextRequest) {
  const session = await requirePrivilegeSession(request)
  if (!session) {
    return NextResponse.json({ authenticated: false }, { status: 401 })
  }

  try {
    const profile = await getClientSafeProfile(session.cid)
    if (!profile) {
      const res = NextResponse.json({ authenticated: false }, { status: 401 })
      res.cookies.set(PRIVILEGE_COOKIE_NAME, '', {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        maxAge: 0,
        path: '/',
        expires: new Date(0),
      })
      return res
    }

    return NextResponse.json(
      { authenticated: true, profile },
      { headers: { 'Cache-Control': 'no-store' } }
    )
  } catch (err) {
    console.error('GET /api/privilege/me error:', err)
    return NextResponse.json({ authenticated: false }, { status: 500 })
  }
}
