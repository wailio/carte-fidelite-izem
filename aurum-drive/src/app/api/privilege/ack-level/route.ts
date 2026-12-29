import { NextRequest, NextResponse } from 'next/server'
import { requirePrivilegeSession } from '@/lib/privilege-auth'
import { acknowledgeClientLevelSeen } from '@/lib/privilege-repo'

export const dynamic = 'force-dynamic'
export const revalidate = 0

export async function POST(request: NextRequest) {
  const session = await requirePrivilegeSession(request)
  if (!session) {
    return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })
  }

  try {
    await acknowledgeClientLevelSeen(session.cid)
    return NextResponse.json(
      { success: true },
      { headers: { 'Cache-Control': 'no-store, no-cache, must-revalidate, private' } }
    )
  } catch (err) {
    console.error('POST /api/privilege/ack-level error:', err)
    return NextResponse.json(
      { error: 'Erreur lors de la mise à jour' },
      { status: 500 }
    )
  }
}
