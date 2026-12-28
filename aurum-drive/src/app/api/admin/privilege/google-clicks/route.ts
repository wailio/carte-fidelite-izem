import { NextRequest, NextResponse } from 'next/server'
import { requireAdminSession } from '@/lib/admin-auth'
import { getGoogleReviewClicksData } from '@/lib/privilege-repo'

export async function GET(request: NextRequest) {
  const session = await requireAdminSession(request)
  if (!session) {
    return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })
  }

  try {
    const data = await getGoogleReviewClicksData()
    return NextResponse.json(data, {
      headers: { 'Cache-Control': 'no-store' },
    })
  } catch (err) {
    console.error('GET /api/admin/privilege/google-clicks error:', err)
    return NextResponse.json(
      { error: 'Erreur lors du chargement des clics Avis Google' },
      { status: 500 }
    )
  }
}
