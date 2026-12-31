import { NextRequest, NextResponse } from 'next/server'
import { requireAdminSession } from '@/lib/admin-auth'
import { getSupabaseConfig, supabaseHeaders } from '@/lib/supabase-config'
import { deleteSupabaseStorageFiles } from '@/lib/supabase-storage'

export const runtime = 'nodejs'

export const MAX_CLIENT_DOCUMENTS = 5
const MAX_FILE_BYTES = 10 * 1024 * 1024 // 10 MB per photo

export interface ClientDocumentItem {
  id: string
  url: string
  storageKey: string
  fileName: string
  docType: 'Passeport' | 'Permis' | 'Identité' | 'Autre'
  mimeType: string
  sizeBytes: number
  uploadedAt: string
  uploadedBy: string
}

function hasLiveSupabase(): boolean {
  const { url, key } = getSupabaseConfig()
  return Boolean(url && key)
}

function sanitizeClientId(raw: string): string {
  return raw.replace(/[^a-zA-Z0-9_-]/g, '')
}

function manifestObjectKey(clientId: string): string {
  return `privilege/client-docs-${sanitizeClientId(clientId)}.json`
}

async function getLocalManifestPath(clientId: string): Promise<string> {
  const path = await import('node:path')
  if (process.env.VERCEL || process.env.NOW_REGION) {
    const os = await import('node:os')
    return path.join(os.tmpdir(), `izem-client-docs-${sanitizeClientId(clientId)}.json`)
  }
  return path.join(process.cwd(), '.data', `client-docs-${sanitizeClientId(clientId)}.json`)
}

async function readClientDocuments(clientId: string): Promise<ClientDocumentItem[]> {
  if (hasLiveSupabase()) {
    const { url, key } = getSupabaseConfig()
    const keyPath = manifestObjectKey(clientId)
    try {
      const res = await fetch(`${url}/storage/v1/object/authenticated/products/${keyPath}?t=${Date.now()}`, {
        headers: supabaseHeaders(key),
        cache: 'no-store',
      })
      if (res.status === 404 || res.status === 400) return []
      if (!res.ok) return []
      const parsed = await res.json()
      return Array.isArray(parsed) ? parsed : []
    } catch {
      return []
    }
  }

  try {
    const fs = await import('node:fs/promises')
    const filePath = await getLocalManifestPath(clientId)
    const raw = await fs.readFile(filePath, 'utf8')
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

async function writeClientDocuments(clientId: string, docs: ClientDocumentItem[]): Promise<void> {
  if (hasLiveSupabase()) {
    const { url, key } = getSupabaseConfig()
    const keyPath = manifestObjectKey(clientId)
    const res = await fetch(`${url}/storage/v1/object/products/${keyPath}`, {
      method: 'POST',
      headers: {
        ...supabaseHeaders(key),
        'Content-Type': 'application/json',
        'x-upsert': 'true',
      },
      body: JSON.stringify(docs),
    })
    if (!res.ok) {
      const text = await res.text()
      throw new Error(`Erreur sauvegarde dossier documents (${res.status}): ${text}`)
    }
    return
  }

  const fs = await import('node:fs/promises')
  const path = await import('node:path')
  const filePath = await getLocalManifestPath(clientId)
  await fs.mkdir(path.dirname(filePath), { recursive: true })
  await fs.writeFile(filePath, JSON.stringify(docs, null, 2), 'utf8')
}

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await requireAdminSession(request)
  if (!session) {
    return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })
  }

  const { id } = await context.params
  const docs = await readClientDocuments(id)
  const totalBytes = docs.reduce((acc, d) => acc + (Number(d.sizeBytes) || 0), 0)

  return NextResponse.json(
    {
      documents: docs,
      maxAllowed: MAX_CLIENT_DOCUMENTS,
      totalBytes,
    },
    { headers: { 'Cache-Control': 'no-store' } }
  )
}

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
    const existing = await readClientDocuments(id)

    if (existing.length >= MAX_CLIENT_DOCUMENTS) {
      return NextResponse.json(
        { error: `Limite atteinte : maximum ${MAX_CLIENT_DOCUMENTS} photos par client.` },
        { status: 400 }
      )
    }

    const formData = await request.formData()
    const file = formData.get('file') as File | null
    const rawDocType = String(formData.get('docType') || 'Passeport')
    const docType: ClientDocumentItem['docType'] =
      rawDocType === 'Permis' || rawDocType === 'Identité' || rawDocType === 'Autre'
        ? rawDocType
        : 'Passeport'

    if (!file) {
      return NextResponse.json({ error: 'Aucun fichier fourni.' }, { status: 400 })
    }
    if (!file.type.startsWith('image/')) {
      return NextResponse.json({ error: 'Seules les images sont autorisées.' }, { status: 400 })
    }
    if (file.size > MAX_FILE_BYTES) {
      return NextResponse.json(
        { error: 'Photo trop volumineuse (maximum 10 Mo par image).' },
        { status: 400 }
      )
    }

    const timestamp = Date.now()
    const random = Math.random().toString(36).slice(2, 8)
    const cleanName = file.name
      .toLowerCase()
      .replace(/[^a-z0-9.]+/g, '-')
      .replace(/(^-|-$)/g, '') || 'document.jpg'
    const safeClientId = sanitizeClientId(id)
    const storageKey = `client-docs/${safeClientId}/${timestamp}-${random}-${cleanName}`
    const arrayBuffer = await file.arrayBuffer()
    const sizeBytes = arrayBuffer.byteLength

    let publicUrl = ''
    if (hasLiveSupabase()) {
      const { url, key } = getSupabaseConfig()
      const uploadRes = await fetch(`${url}/storage/v1/object/products/${storageKey}`, {
        method: 'POST',
        headers: {
          ...supabaseHeaders(key),
          'Content-Type': file.type || 'image/jpeg',
        },
        body: arrayBuffer,
      })

      if (!uploadRes.ok) {
        const errText = await uploadRes.text()
        throw new Error(`Erreur téléversement Supabase (${uploadRes.status}): ${errText}`)
      }

      publicUrl = `${url}/storage/v1/object/public/products/${storageKey}`
    } else {
      // Dev fallback without Supabase: base64 data URL persisted in local manifest
      const b64 = Buffer.from(arrayBuffer).toString('base64')
      publicUrl = `data:${file.type || 'image/jpeg'};base64,${b64}`
    }

    const newItem: ClientDocumentItem = {
      id: `doc-${timestamp.toString(36)}-${random}`,
      url: publicUrl,
      storageKey,
      fileName: file.name || cleanName,
      docType,
      mimeType: file.type || 'image/jpeg',
      sizeBytes,
      uploadedAt: new Date().toISOString(),
      uploadedBy: session.u || 'admin',
    }

    const nextDocs = [newItem, ...existing].slice(0, MAX_CLIENT_DOCUMENTS)
    await writeClientDocuments(id, nextDocs)

    const totalBytes = nextDocs.reduce((acc, d) => acc + (Number(d.sizeBytes) || 0), 0)
    return NextResponse.json({
      success: true,
      document: newItem,
      documents: nextDocs,
      totalBytes,
    })
  } catch (err: any) {
    console.error('POST /api/admin/privilege/clients/[id]/documents error:', err)
    return NextResponse.json(
      { error: err?.message || 'Erreur lors du téléversement' },
      { status: 500 }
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
    const docId = searchParams.get('docId')
    if (!docId) {
      return NextResponse.json({ error: 'docId requis.' }, { status: 400 })
    }

    const existing = await readClientDocuments(id)
    const target = existing.find((d) => d.id === docId)
    if (!target) {
      return NextResponse.json({ error: 'Document introuvable.' }, { status: 404 })
    }

    if (hasLiveSupabase() && target.storageKey) {
      await deleteSupabaseStorageFiles([target.storageKey], 'products')
    }

    const nextDocs = existing.filter((d) => d.id !== docId)
    await writeClientDocuments(id, nextDocs)

    const totalBytes = nextDocs.reduce((acc, d) => acc + (Number(d.sizeBytes) || 0), 0)
    return NextResponse.json({
      success: true,
      documents: nextDocs,
      totalBytes,
    })
  } catch (err: any) {
    console.error('DELETE /api/admin/privilege/clients/[id]/documents error:', err)
    return NextResponse.json(
      { error: err?.message || 'Erreur lors de la suppression' },
      { status: 500 }
    )
  }
}
