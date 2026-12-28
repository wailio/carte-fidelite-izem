import { NextRequest, NextResponse } from 'next/server'
import { requireAdminSession } from '@/lib/admin-auth'
import { listActivityJournal } from '@/lib/privilege-repo'

export async function GET(request: NextRequest) {
  const session = await requireAdminSession(request)
  if (!session) {
    return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })
  }

  try {
    const { searchParams } = new URL(request.url)
    const limitParam = parseInt(searchParams.get('limit') || '500', 10)
    const limit = isNaN(limitParam) ? 500 : Math.min(Math.max(limitParam, 1), 1000)

    const entries = await listActivityJournal(limit)
    return NextResponse.json(
      { entries },
      { headers: { 'Cache-Control': 'no-store' } }
    )
  } catch (err) {
    console.error('GET /api/admin/privilege/activity error:', err)
    return NextResponse.json(
      { error: 'Erreur lors du chargement du journal' },
      { status: 500 }
    )
  }
}
