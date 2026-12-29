import { safeEqual, sha256, hmacSign } from './admin-auth'

export const PRIVILEGE_AUTH_SALT =
  process.env.PRIVILEGE_AUTH_SALT || 'izem_privilege_salt_2026'
export const PRIVILEGE_SESSION_SECRET =
  process.env.PRIVILEGE_SESSION_SECRET || 'izem_privilege_hmac_secret_key_2026'
export const PRIVILEGE_COOKIE_NAME = 'privilege_session'

function encodeBase64Url(input: string): string {
  const bytes = new TextEncoder().encode(input)
  let binary = ''
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i])
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

function decodeBase64Url(input: string): string {
  const padded = input.replace(/-/g, '+').replace(/_/g, '/') +
    '==='.slice((input.length + 3) % 4)
  const binary = atob(padded)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i)
  }
  return new TextDecoder().decode(bytes)
}

export async function hashPrivilegePassword(password: string): Promise<string> {
  return await sha256(password + PRIVILEGE_AUTH_SALT)
}

export async function verifyPrivilegePassword(
  password: string,
  expectedHash: string
): Promise<boolean> {
  const incoming = await hashPrivilegePassword(password)
  return safeEqual(incoming, expectedHash)
}

export interface PrivilegeSessionPayload {
  kind: 'privilege_client'
  cid: string
  u: string
  iat: number
}

export async function createPrivilegeSessionToken(client: {
  id: string
  username: string
}): Promise<string> {
  const payload: PrivilegeSessionPayload = {
    kind: 'privilege_client',
    cid: client.id,
    u: client.username,
    iat: Date.now(),
  }
  const encoded = encodeBase64Url(JSON.stringify(payload))
  const sigRaw = await hmacSign(encoded, PRIVILEGE_SESSION_SECRET)
  const sig = sigRaw.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
  return `${encoded}.${sig}`
}

export async function verifyPrivilegeSessionToken(
  token: string
): Promise<PrivilegeSessionPayload | null> {
  try {
    const raw = token.includes('%') ? decodeURIComponent(token) : token
    const parts = raw.split('.')
    if (parts.length !== 2) return null
    const [encoded, sig] = parts

    const expectedRaw = await hmacSign(encoded, PRIVILEGE_SESSION_SECRET)
    const expected = expectedRaw.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
    if (!safeEqual(sig, expected)) return null

    const parsed = JSON.parse(decodeBase64Url(encoded)) as PrivilegeSessionPayload
    if (parsed.kind !== 'privilege_client' || !parsed.cid || !parsed.u) {
      return null
    }

    // Persistent 365-day session so clients stay signed in across card scans
    const MAX_AGE = 365 * 24 * 60 * 60 * 1000
    if (Date.now() - parsed.iat > MAX_AGE) return null

    return parsed
  } catch {
    return null
  }
}

export async function requirePrivilegeSession(request: {
  cookies: { get: (name: string) => { value?: string } | undefined }
}): Promise<PrivilegeSessionPayload | null> {
  const token = request.cookies.get(PRIVILEGE_COOKIE_NAME)?.value
  if (!token) return null
  return await verifyPrivilegeSessionToken(token)
}

/**
 * Only mark cookies Secure when the request actually arrived over HTTPS
 * (works on Cloudflare/production HTTPS while allowing LAN HTTP testing with next start).
 */
export function isHttpsRequest(request: {
  headers: { get: (name: string) => string | null }
  nextUrl?: { protocol?: string }
  url?: string
}): boolean {
  const protoHeader = request.headers.get('x-forwarded-proto')?.split(',')[0]?.trim().toLowerCase()
  if (protoHeader === 'https') return true
  if (request.nextUrl?.protocol === 'https:') return true
  if (request.url?.startsWith('https://')) return true
  return false
}

export function getPrivilegeCookieOptions(request: {
  headers: { get: (name: string) => string | null }
  nextUrl?: { protocol?: string }
  url?: string
}) {
  const maxAge = 365 * 24 * 60 * 60
  return {
    httpOnly: true,
    secure: isHttpsRequest(request),
    sameSite: 'lax' as const,
    maxAge,
    expires: new Date(Date.now() + maxAge * 1000),
    path: '/',
  }
}
