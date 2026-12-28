import { NextRequest, NextResponse } from 'next/server'
import { requireAdminSession } from '@/lib/admin-auth'
import { addClientRental, deleteClientRental } from '@/lib/privilege-repo'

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

    // Admin types points by hand every time; blank string or null means no points entry.
    const rawPts = body?.points
    const hasPoints =
      rawPts !== undefined && rawPts !== null && String(rawPts).trim() !== ''

    const result = await addClientRental({
      clientId: id,
      carName: String(body?.carName || ''),
      startDate: String(body?.startDate || ''),
      endDate: String(body?.endDate || ''),
      amount: Number(body?.amount) || 0,
      points: hasPoints ? Number(rawPts) : null,
      adminUsername: session.u,
    })

    return NextResponse.json({
      success: true,
      client: result.detail,
      autoUpgradedTo: result.autoUpgradedTo,
    })
  } catch (err: any) {
    console.error('POST /api/admin/privilege/clients/[id]/rentals error:', err)
    return NextResponse.json(
      { error: err?.message || "Erreur lors de l'ajout de la location" },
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
    const rentalId = searchParams.get('rentalId') || ''
    if (!rentalId) {
      return NextResponse.json({ error: 'rentalId requis' }, { status: 400 })
    }

    const client = await deleteClientRental({
      clientId: id,
      rentalId,
      adminUsername: session.u,
    })

    return NextResponse.json({ success: true, client })
  } catch (err: any) {
    console.error('DELETE /api/admin/privilege/clients/[id]/rentals error:', err)
    return NextResponse.json(
      { error: err?.message || 'Erreur lors de la suppression' },
      { status: 400 }
    )
  }
}
