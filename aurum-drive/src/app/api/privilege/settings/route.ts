import { NextResponse } from 'next/server'
import { getPrivilegeProgramSettings } from '@/lib/privilege-repo'

export const dynamic = 'force-dynamic'
export const revalidate = 0

export async function GET() {
  try {
    const settings = await getPrivilegeProgramSettings()
    return NextResponse.json(
      {
        levels: settings.current,
        updatedAt: settings.updatedAt,
      },
      { headers: { 'Cache-Control': 'no-store, no-cache, must-revalidate' } }
    )
  } catch (err) {
    console.error('GET /api/privilege/settings error:', err)
    return NextResponse.json(
      { error: 'Erreur lors du chargement de la configuration' },
      { status: 500 }
    )
  }
}
