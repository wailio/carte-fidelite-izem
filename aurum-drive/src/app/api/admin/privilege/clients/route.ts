import { NextRequest, NextResponse } from 'next/server'
import { requireAdminSession } from '@/lib/admin-auth'
import { isPrivilegeLevel } from '@/lib/privilege-config'
import { createPrivilegeClient, listAdminClients } from '@/lib/privilege-repo'

export async function GET(request: NextRequest) {
  const session = await requireAdminSession(request)
  if (!session) {
    return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })
  }

  try {
    const clients = await listAdminClients()
    return NextResponse.json(
      { clients },
      { headers: { 'Cache-Control': 'no-store' } }
    )
  } catch (err) {
    console.error('GET /api/admin/privilege/clients error:', err)
    return NextResponse.json(
      { error: 'Erreur lors du chargement des clients fidèles' },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  const session = await requireAdminSession(request)
  if (!session) {
    return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })
  }

  try {
    const body = await request.json()
    const level = isPrivilegeLevel(body?.level) ? body.level : 'silver'

    const detail = await createPrivilegeClient({
      firstName: String(body?.firstName || ''),
      lastName: String(body?.lastName || ''),
      phone: String(body?.phone || ''),
      username: String(body?.username || ''),
      password: String(body?.password || ''),
      pastRentals: Number(body?.pastRentals) || 0,
      pastSpending: Number(body?.pastSpending) || 0,
      initialPoints: Number(body?.initialPoints) || 0,
      level,
      adminUsername: session.u,
    })

    return NextResponse.json({ success: true, client: detail }, { status: 201 })
  } catch (err: any) {
    console.error('POST /api/admin/privilege/clients error:', err)
    return NextResponse.json(
      { error: err?.message || 'Erreur lors de la création du client' },
      { status: 400 }
    )
  }
}
