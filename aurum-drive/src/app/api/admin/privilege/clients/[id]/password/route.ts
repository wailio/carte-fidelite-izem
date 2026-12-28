import { NextRequest, NextResponse } from 'next/server'
import { requireAdminSession } from '@/lib/admin-auth'
import { resetClientPassword } from '@/lib/privilege-repo'

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await requireAdminSession(request)
  if (!session) {
    return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })
  }

  try {
    const { id } = await context.params
    const body = await request.json()
    const newPassword = String(body?.password || '')

    await resetClientPassword({
      clientId: id,
      newPassword,
      adminUsername: session.u,
    })

    return NextResponse.json({ success: true })
  } catch (err: any) {
    console.error('POST /api/admin/privilege/clients/[id]/password error:', err)
    return NextResponse.json(
      { error: err?.message || 'Erreur lors de la réinitialisation du mot de passe' },
      { status: 400 }
    )
  }
}
