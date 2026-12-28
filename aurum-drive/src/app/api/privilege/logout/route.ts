import { NextResponse } from 'next/server'
import { PRIVILEGE_COOKIE_NAME } from '@/lib/privilege-auth'

export async function POST() {
  const response = NextResponse.json({ success: true })
  response.cookies.set(PRIVILEGE_COOKIE_NAME, '', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 0,
    path: '/',
    expires: new Date(0),
  })
  return response
}
