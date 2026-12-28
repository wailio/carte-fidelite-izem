import { NextRequest, NextResponse } from 'next/server'
import { requirePrivilegeSession } from '@/lib/privilege-auth'
import {
  GoogleReviewStatus,
  recordClientGoogleReview,
} from '@/lib/privilege-repo'

const ALLOWED_STATUSES: ReadonlyArray<Exclude<GoogleReviewStatus, 'none'>> = [
  'clicked',
  'declared_published',
  'private_feedback',
]

export async function POST(request: NextRequest) {
  const session = await requirePrivilegeSession(request)
  if (!session) {
    return NextResponse.json({ error: 'Non autorisé.' }, { status: 401 })
  }

  try {
    const body = await request.json()
    const rawStatus = String(body?.status || '')
    if (
      !ALLOWED_STATUSES.includes(
        rawStatus as Exclude<GoogleReviewStatus, 'none'>
      )
    ) {
      return NextResponse.json(
        { error: "Statut d'avis invalide." },
        { status: 400 }
      )
    }

    const rating = Number(body?.rating) || 5
    const comment = typeof body?.comment === 'string' ? body.comment : ''

    const profile = await recordClientGoogleReview(session.cid, {
      status: rawStatus as Exclude<GoogleReviewStatus, 'none'>,
      rating,
      comment,
    })

    return NextResponse.json({ success: true, profile })
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Impossible d'enregistrer l'avis."
    return NextResponse.json({ error: message }, { status: 400 })
  }
}
