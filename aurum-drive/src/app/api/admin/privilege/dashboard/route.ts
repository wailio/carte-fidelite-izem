import { NextRequest, NextResponse } from 'next/server'
import { requireAdminSession } from '@/lib/admin-auth'
import { getDashboardSummary } from '@/lib/privilege-repo'

export async function GET(request: NextRequest) {
  const session = await requireAdminSession(request)
  if (!session) {
    return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })
  }

  try {
    const summary = await getDashboardSummary()
    return NextResponse.json(summary, {
      headers: { 'Cache-Control': 'no-store' },
    })
  } catch (err) {
    console.error('GET /api/admin/privilege/dashboard error:', err)
    return NextResponse.json(
      { error: 'Erreur lors du chargement du tableau de bord' },
      { status: 500 }
    )
  }
}
