import { NextRequest, NextResponse } from 'next/server'
import { checkRateLimit } from '@/lib/rate-limit'
import {
  PRIVILEGE_COOKIE_NAME,
  createPrivilegeSessionToken,
  getPrivilegeCookieOptions,
  verifyPrivilegePassword,
} from '@/lib/privilege-auth'
import {
  findPrivilegeClientByUsername,
  getClientSafeProfile,
} from '@/lib/privilege-repo'

export async function POST(request: NextRequest) {
  try {
    const rl = checkRateLimit(request, {
      endpointName: 'privilege-login',
      maxRequests: 5,
      windowMs: 15 * 60 * 1000,
    })

    if (!rl.allowed) {
      return NextResponse.json(
        { error: 'Trop de tentatives. Réessayez dans 15 minutes.' },
        { status: 429 }
      )
    }

    const body = await request.json()
    const username = String(body?.username || '').trim().toLowerCase()
    const password = String(body?.password || '')

    if (!username || !password) {
      return NextResponse.json(
        { error: "Nom d'utilisateur et mot de passe requis." },
        { status: 400 }
      )
    }

    const record = await findPrivilegeClientByUsername(username)
    if (!record) {
      await delay(250)
      return NextResponse.json(
        { error: 'Identifiants incorrects.' },
        { status: 401 }
      )
    }

    const valid = await verifyPrivilegePassword(password, record.passwordHash)
    if (!valid) {
      await delay(250)
      return NextResponse.json(
        { error: 'Identifiants incorrects.' },
        { status: 401 }
      )
    }

    const profile = await getClientSafeProfile(record.id)
    if (!profile) {
      return NextResponse.json(
        { error: 'Profil introuvable.' },
        { status: 404 }
      )
    }

    const token = await createPrivilegeSessionToken({
      id: record.id,
      username: record.username,
    })

    const response = NextResponse.json(
      {
        success: true,
        profile,
      },
      { headers: { 'Cache-Control': 'no-store, no-cache, must-revalidate, private' } }
    )

    response.cookies.set(
      PRIVILEGE_COOKIE_NAME,
      token,
      getPrivilegeCookieOptions(request)
    )

    return response
  } catch (err) {
    console.error('POST /api/privilege/login error:', err)
    return NextResponse.json(
      { error: 'Erreur lors de la connexion.' },
      { status: 500 }
    )
  }
}

function delay(ms: number) {
  return new Promise((r) => setTimeout(r, ms))
}
