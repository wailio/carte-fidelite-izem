import { NextRequest, NextResponse } from 'next/server'
import { SESSION_COOKIE_NAME } from '@/lib/admin-auth'
import { isHttpsRequest } from '@/lib/privilege-auth'

export const runtime = 'edge'

export async function POST(request: NextRequest) {
  const response = NextResponse.json({ success: true })
  response.cookies.set(SESSION_COOKIE_NAME, '', {
    httpOnly: true,
    secure: isHttpsRequest(request),
    sameSite: 'lax',
    maxAge: 0,
    path: '/',
    expires: new Date(0),
  })
  return response
}
