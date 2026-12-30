import { NextRequest, NextResponse } from 'next/server'
import { requireAdminSession } from '@/lib/admin-auth'
import {
  PrivilegeLevelsSnapshot,
  normalizePrivilegeSnapshot,
} from '@/lib/privilege-config'
import {
  getPrivilegeProgramSettings,
  savePrivilegeProgramSettings,
} from '@/lib/privilege-repo'

export const dynamic = 'force-dynamic'
export const revalidate = 0

export async function GET(request: NextRequest) {
  const session = await requireAdminSession(request)
  if (!session) {
    return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })
  }

  try {
    const settings = await getPrivilegeProgramSettings()
    return NextResponse.json(
      { settings },
      { headers: { 'Cache-Control': 'no-store, no-cache, must-revalidate, private' } }
    )
  } catch (err) {
    console.error('GET /api/admin/privilege/settings error:', err)
    return NextResponse.json(
      { error: 'Erreur lors du chargement des paramètres' },
      { status: 500 }
    )
  }
}

export async function PUT(request: NextRequest) {
  const session = await requireAdminSession(request)
  if (!session) {
    return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })
  }

  try {
    const body = await request.json()
    const rawLevels = body?.levels as Partial<PrivilegeLevelsSnapshot> | undefined
    if (!rawLevels || !rawLevels.silver || !rawLevels.gold || !rawLevels.platinum) {
      return NextResponse.json({ error: 'Configuration des niveaux invalide.' }, { status: 400 })
    }

    const sPts = Number(rawLevels.silver.threshold)
    const gPts = Number(rawLevels.gold.threshold)
    const pPts = Number(rawLevels.platinum.threshold)

    if (!Number.isFinite(sPts) || !Number.isFinite(gPts) || !Number.isFinite(pPts)) {
      return NextResponse.json({ error: 'Les seuils de points doivent être des nombres valides.' }, { status: 400 })
    }
    if (sPts < 0) {
      return NextResponse.json({ error: 'Le seuil Silver doit être supérieur ou égal à 0.' }, { status: 400 })
    }
    if (gPts <= sPts) {
      return NextResponse.json({ error: 'Le seuil Gold doit être strictement supérieur au seuil Silver.' }, { status: 400 })
    }
    if (pPts <= gPts) {
      return NextResponse.json({ error: 'Le seuil Platinum doit être strictement supérieur au seuil Gold.' }, { status: 400 })
    }

    const nextSnapshot = normalizePrivilegeSnapshot(rawLevels)
    const settings = await savePrivilegeProgramSettings({
      nextSnapshot,
      adminUsername: session.u,
    })

    return NextResponse.json(
      { success: true, settings },
      { headers: { 'Cache-Control': 'no-store, no-cache, must-revalidate, private' } }
    )
  } catch (err: any) {
    console.error('PUT /api/admin/privilege/settings error:', err)
    return NextResponse.json(
      { error: err?.message || 'Erreur lors de la sauvegarde' },
      { status: 400 }
    )
  }
}
