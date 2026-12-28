import { NextRequest, NextResponse } from 'next/server'
import { PRIVILEGE_COOKIE_NAME, isHttpsRequest } from '@/lib/privilege-auth'

export async function POST(request: NextRequest) {
  const response = NextResponse.json({ success: true })
  response.cookies.set(PRIVILEGE_COOKIE_NAME, '', {
    httpOnly: true,
    secure: isHttpsRequest(request),
    sameSite: 'lax',
    maxAge: 0,
    path: '/',
    expires: new Date(0),
  })
  return response
}
