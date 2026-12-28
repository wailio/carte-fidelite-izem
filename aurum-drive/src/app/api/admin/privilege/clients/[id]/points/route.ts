import { NextRequest, NextResponse } from 'next/server'
import { requireAdminSession } from '@/lib/admin-auth'
import {
  adjustClientPoints,
  deletePointsEntry,
  updatePointsEntry,
} from '@/lib/privilege-repo'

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
    const result = await adjustClientPoints({
      clientId: id,
      delta: Number(body?.delta),
      note: String(body?.note || ''),
      adminUsername: session.u,
    })

    return NextResponse.json({
      success: true,
      client: result.detail,
      autoUpgradedTo: result.autoUpgradedTo,
    })
  } catch (err: any) {
    console.error('POST /api/admin/privilege/clients/[id]/points error:', err)
    return NextResponse.json(
      { error: err?.message || "Erreur lors de l'ajustement des points" },
      { status: 400 }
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
    if (!body?.entryId) {
      return NextResponse.json({ error: 'entryId requis' }, { status: 400 })
    }

    const client = await updatePointsEntry({
      clientId: id,
      entryId: String(body.entryId),
      delta: Number(body?.delta),
      note: String(body?.note || ''),
      adminUsername: session.u,
    })

    return NextResponse.json({ success: true, client })
  } catch (err: any) {
    console.error('PATCH /api/admin/privilege/clients/[id]/points error:', err)
    return NextResponse.json(
      { error: err?.message || "Erreur lors de la modification de l'écriture" },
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
    const { searchParams } = new URL(request.url)
    const entryId = searchParams.get('entryId') || ''
    if (!entryId) {
      return NextResponse.json({ error: 'entryId requis' }, { status: 400 })
    }

    const client = await deletePointsEntry({
      clientId: id,
      entryId,
      adminUsername: session.u,
    })

    return NextResponse.json({ success: true, client })
  } catch (err: any) {
    console.error('DELETE /api/admin/privilege/clients/[id]/points error:', err)
    return NextResponse.json(
      { error: err?.message || "Erreur lors de la suppression de l'écriture" },
      { status: 400 }
    )
  }
}
