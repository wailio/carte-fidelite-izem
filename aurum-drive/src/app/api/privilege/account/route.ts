import { NextRequest, NextResponse } from 'next/server'
import {
  PRIVILEGE_COOKIE_NAME,
  createPrivilegeSessionToken,
  getPrivilegeCookieOptions,
  requirePrivilegeSession,
} from '@/lib/privilege-auth'
import { updateClientSelfAccount } from '@/lib/privilege-repo'

export const dynamic = 'force-dynamic'
export const revalidate = 0

export async function PATCH(request: NextRequest) {
  const session = await requirePrivilegeSession(request)
  if (!session) {
    return NextResponse.json({ error: 'Non autorisé.' }, { status: 401 })
  }

  try {
    const body = await request.json()
    const username =
      typeof body?.username === 'string' ? body.username : undefined
    const currentPassword =
      typeof body?.currentPassword === 'string' ? body.currentPassword : undefined
    const newPassword =
      typeof body?.newPassword === 'string' ? body.newPassword : undefined

    const { profile, username: nextUsername } = await updateClientSelfAccount(
      session.cid,
      { username, currentPassword, newPassword }
    )

    const token = await createPrivilegeSessionToken({
      id: profile.id,
      username: nextUsername,
    })

    const res = NextResponse.json(
      { success: true, profile },
      { headers: { 'Cache-Control': 'no-store, no-cache, must-revalidate, private' } }
    )
    res.cookies.set(
      PRIVILEGE_COOKIE_NAME,
      token,
      getPrivilegeCookieOptions(request)
    )
    return res
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'Erreur lors de la mise à jour.'
    const status = message.includes('déjà utilisé') ? 409 : 400
    return NextResponse.json({ error: message }, { status })
  }
}
