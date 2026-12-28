import { NextRequest, NextResponse } from 'next/server'
import { requireAdminSession } from '@/lib/admin-auth'
import { isPrivilegeLevel } from '@/lib/privilege-config'
import { changeClientLevel } from '@/lib/privilege-repo'

export async function PATCH(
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
    if (!isPrivilegeLevel(body?.level)) {
      return NextResponse.json({ error: 'Niveau invalide' }, { status: 400 })
    }

    const client = await changeClientLevel({
      clientId: id,
      level: body.level,
      adminUsername: session.u,
    })

    return NextResponse.json({ success: true, client })
  } catch (err: any) {
    console.error('PATCH /api/admin/privilege/clients/[id]/level error:', err)
    return NextResponse.json(
      { error: err?.message || 'Erreur lors du changement de niveau' },
      { status: 400 }
    )
  }
}
