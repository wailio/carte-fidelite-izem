import { NextRequest, NextResponse } from 'next/server'
import { requireAdminSession } from '@/lib/admin-auth'
import {
  deletePrivilegeClient,
  getAdminClientDetail,
  updatePrivilegeClient,
} from '@/lib/privilege-repo'

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await requireAdminSession(request)
  if (!session) {
    return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })
  }

  try {
    const { id } = await context.params
    const client = await getAdminClientDetail(id)
    if (!client) {
      return NextResponse.json({ error: 'Client introuvable' }, { status: 404 })
    }
    return NextResponse.json(
      { client },
      { headers: { 'Cache-Control': 'no-store' } }
    )
  } catch (err) {
    console.error('GET /api/admin/privilege/clients/[id] error:', err)
    return NextResponse.json(
      { error: 'Erreur lors du chargement du dossier' },
      { status: 500 }
    )
  }
}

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
    const client = await updatePrivilegeClient(id, {
      firstName: body?.firstName !== undefined ? String(body.firstName) : undefined,
      lastName: body?.lastName !== undefined ? String(body.lastName) : undefined,
      phone: body?.phone !== undefined ? String(body.phone) : undefined,
      username: body?.username !== undefined ? String(body.username) : undefined,
      pastRentals:
        body?.pastRentals !== undefined ? Number(body.pastRentals) : undefined,
      pastSpending:
        body?.pastSpending !== undefined ? Number(body.pastSpending) : undefined,
      adminUsername: session.u,
    })

    return NextResponse.json({ success: true, client })
  } catch (err: any) {
    console.error('PATCH /api/admin/privilege/clients/[id] error:', err)
    return NextResponse.json(
      { error: err?.message || 'Erreur lors de la modification' },
      { status: 400 }
    )
  }
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await requireAdminSession(request)
  if (!session) {
    return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })
  }

  try {
    const { id } = await context.params
    await deletePrivilegeClient({ clientId: id, adminUsername: session.u })
    return NextResponse.json({ success: true })
  } catch (err: any) {
    console.error('DELETE /api/admin/privilege/clients/[id] error:', err)
    return NextResponse.json(
      { error: err?.message || 'Erreur lors de la suppression' },
      { status: 400 }
    )
  }
}
