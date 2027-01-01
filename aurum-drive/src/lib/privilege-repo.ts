import {
  PRIVILEGE_LEVEL_RANK,
  PRIVILEGE_LEVELS,
  PrivilegeLevel,
  PrivilegeLevelsSnapshot,
  PrivilegeProgramSettings,
  getDefaultPrivilegeSnapshot,
  getLevelProgress,
  isPrivilegeLevel,
  normalizePrivilegeSnapshot,
  resolveLevelAfterPointsChange,
  resolvePrivilegeLevels,
  thresholdLevelForPoints,
} from './privilege-config'
import {
  hashPrivilegePassword,
  verifyPrivilegePassword,
} from './privilege-auth'
import { getSupabaseConfig, supabaseHeaders } from './supabase-config'

export type GoogleReviewStatus =
  | 'none'
  | 'clicked'
  | 'declared_published'
  | 'private_feedback'

export interface PrivilegeClientRecord {
  id: string
  memberNumber: string
  firstName: string
  lastName: string
  phone: string
  username: string
  passwordHash: string
  level: PrivilegeLevel
  lastSeenLevel: PrivilegeLevel
  manualLevel: boolean
  pastRentals: number
  pastSpending: number
  googleReviewStatus?: GoogleReviewStatus
  googleReviewRating?: number | null
  googleReviewComment?: string | null
  googleReviewUpdatedAt?: string | null
  createdAt: string
  updatedAt: string
}

export interface PrivilegeRentalRecord {
  id: string
  clientId: string
  carName: string
  startDate: string
  endDate: string
  amount: number
  createdAt: string
}

export type PointsEntryKind = 'initial' | 'rental' | 'adjustment'

export interface PrivilegePointsEntryRecord {
  id: string
  clientId: string
  rentalId: string | null
  delta: number
  note: string
  kind: PointsEntryKind
  createdBy: string
  createdAt: string
}

export type ActivityActionType =
  | 'client_created'
  | 'client_updated'
  | 'client_account_updated'
  | 'google_review'
  | 'rental_added'
  | 'points_adjusted'
  | 'points_edited'
  | 'points_deleted'
  | 'level_upgraded_auto'
  | 'level_changed_manual'
  | 'password_reset'
  | 'client_deleted'

export interface PrivilegeActivityRecord {
  id: string
  clientId: string | null
  clientName: string
  memberNumber: string
  level: PrivilegeLevel
  actionType: ActivityActionType
  summary: string
  detail: string
  pointsDelta: number | null
  oldBalance: number | null
  newBalance: number | null
  adminUsername: string
  createdAt: string
}

export interface PrivilegeDatabase {
  clients: PrivilegeClientRecord[]
  rentals: PrivilegeRentalRecord[]
  pointsEntries: PrivilegePointsEntryRecord[]
  activityLog: PrivilegeActivityRecord[]
  settings?: PrivilegeProgramSettings
}

export interface AdminRentalView extends PrivilegeRentalRecord {
  pointsDelta: number | null
}

export interface AdminClientSummary {
  id: string
  memberNumber: string
  firstName: string
  lastName: string
  fullName: string
  phone: string
  username: string
  level: PrivilegeLevel
  lastSeenLevel: PrivilegeLevel
  manualLevel: boolean
  pastRentals: number
  pastSpending: number
  rentalsCount: number
  totalSpent: number
  pointsBalance: number
  nextLevel: PrivilegeLevel | null
  nextThreshold: number | null
  pointsToNext: number
  progressPercent: number
  nearUpgrade: boolean
  googleReviewStatus: GoogleReviewStatus
  googleReviewRating: number | null
  googleReviewComment: string | null
  googleReviewUpdatedAt: string | null
  createdAt: string
  updatedAt: string
}

export interface AdminClientDetail extends AdminClientSummary {
  rentals: AdminRentalView[]
  pointsEntries: PrivilegePointsEntryRecord[]
  activity: PrivilegeActivityRecord[]
}

export interface ClientSafeRentalView {
  id: string
  carName: string
  startDate: string
  endDate: string
  pointsEarned: number | null
  createdAt: string
}

export interface ClientSafeProfile {
  id: string
  firstName: string
  lastName: string
  fullName: string
  initials: string
  phone: string
  username: string
  level: PrivilegeLevel
  lastSeenLevel: PrivilegeLevel
  levelUpPending: boolean
  levelUpFrom: PrivilegeLevel | null
  pointsBalance: number
  rentalsCount: number
  nextLevel: PrivilegeLevel | null
  nextThreshold: number | null
  pointsToNext: number
  progressPercent: number
  headlineStatus: string
  googleReviewStatus: GoogleReviewStatus
  googleReviewRating: number | null
  googleReviewComment: string | null
  googleReviewUpdatedAt: string | null
  rentals: ClientSafeRentalView[]
  programLevels?: PrivilegeLevelsSnapshot
}

export interface DashboardSummary {
  totalMembers: number
  newMembersThisMonth: number
  monthlySpending: number
  monthlyRentalsCount: number
  monthlyPointsAdded: number
  monthlyUpgradesCount: number
  nearUpgradeCount: number
  levelCounts: Record<PrivilegeLevel, number>
  levelPercentages: Record<PrivilegeLevel, number>
  recentActivity: PrivilegeActivityRecord[]
}

// -----------------------------------------------------------------------------
// Storage Helpers (Supabase when configured, local JSON file + memory in dev)
// -----------------------------------------------------------------------------

function hasLiveSupabase(): boolean {
  const { url, key } = getSupabaseConfig()
  return Boolean(url && key)
}

const PRIVILEGE_BLOB_PATH = 'privilege/privilege-db.json'
const BLOB_CACHE_TTL_MS = 15_000
const BLOB_COOLDOWN_MS = 60_000

function hasVercelBlob(): boolean {
  if (!process.env.BLOB_READ_WRITE_TOKEN) return false
  const pausedUntil = globalThis.__IZEM_BLOB_PAUSED_UNTIL__ || 0
  return Date.now() >= pausedUntil
}

function generateId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID()}`
  }
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`
}

declare global {
  // eslint-disable-next-line no-var
  var __IZEM_PRIVILEGE_DB__: PrivilegeDatabase | undefined
  // eslint-disable-next-line no-var
  var __IZEM_PRIVILEGE_DB_TS__: number | undefined
  // eslint-disable-next-line no-var
  var __IZEM_BLOB_PAUSED_UNTIL__: number | undefined
  // eslint-disable-next-line no-var
  var __IZEM_PRIVILEGE_QUEUE__: Promise<unknown> | undefined
}

async function getFsModule() {
  if (typeof process === 'undefined' || !process.versions?.node) return null
  try {
    return await import('node:fs/promises')
  } catch {
    return null
  }
}

async function getLocalDbPath(): Promise<string | null> {
  if (typeof process === 'undefined' || !process.versions?.node) return null
  try {
    const path = await import('node:path')
    if (process.env.VERCEL || process.env.NOW_REGION) {
      const os = await import('node:os')
      return path.join(os.tmpdir(), 'izem-privilege-db.json')
    }
    return path.join(process.cwd(), '.data', 'privilege-db.json')
  } catch {
    return null
  }
}

async function buildSeedDatabase(): Promise<PrivilegeDatabase> {
  const defaultHash = await hashPrivilegePassword('Izem2026!')
  const now = Date.now()
  const day = 24 * 60 * 60 * 1000
  const hour = 60 * 60 * 1000
  const iso = (msAgo: number) => new Date(now - msAgo).toISOString()

  const clients: PrivilegeClientRecord[] = [
    {
      id: 'cli-001',
      memberNumber: 'IZM-001',
      firstName: 'Karim',
      lastName: 'Benali',
      phone: '0550 12 34 56',
      username: 'karim.benali',
      passwordHash: defaultHash,
      level: 'gold',
      lastSeenLevel: 'gold',
      manualLevel: false,
      pastRentals: 2,
      pastSpending: 198000,
      createdAt: iso(110 * day),
      updatedAt: iso(3 * hour),
    },
    {
      id: 'cli-002',
      memberNumber: 'IZM-002',
      firstName: 'Amina',
      lastName: 'Dahmani',
      phone: '0771 99 88 77',
      username: 'amina.dahmani',
      passwordHash: defaultHash,
      level: 'platinum',
      lastSeenLevel: 'platinum',
      manualLevel: false,
      pastRentals: 3,
      pastSpending: 310000,
      createdAt: iso(150 * day),
      updatedAt: iso(9 * hour),
    },
    {
      id: 'cli-003',
      memberNumber: 'IZM-003',
      firstName: 'Yacine',
      lastName: 'Mansouri',
      phone: '0661 88 92 14',
      username: 'yacine.mansouri',
      passwordHash: defaultHash,
      level: 'silver',
      lastSeenLevel: 'silver',
      manualLevel: false,
      pastRentals: 1,
      pastSpending: 85000,
      createdAt: iso(62 * day),
      updatedAt: iso(18 * hour),
    },
    {
      id: 'cli-004',
      memberNumber: 'IZM-004',
      firstName: 'Sofia',
      lastName: 'Amrani',
      phone: '0661 72 39 40',
      username: 'sofia.amrani',
      passwordHash: defaultHash,
      level: 'gold',
      lastSeenLevel: 'gold',
      manualLevel: false,
      pastRentals: 2,
      pastSpending: 190000,
      createdAt: iso(84 * day),
      updatedAt: iso(1 * day),
    },
    {
      id: 'cli-005',
      memberNumber: 'IZM-005',
      firstName: 'Nassim',
      lastName: 'Kaci',
      phone: '0555 88 12 04',
      username: 'nassim.kaci',
      passwordHash: defaultHash,
      level: 'silver',
      lastSeenLevel: 'silver',
      manualLevel: false,
      pastRentals: 1,
      pastSpending: 60000,
      createdAt: iso(14 * day),
      updatedAt: iso(2 * day),
    },
    {
      id: 'cli-006',
      memberNumber: 'IZM-006',
      firstName: 'Mehdi',
      lastName: 'Belhadj',
      phone: '0770 19 88 34',
      username: 'mehdi.belhadj',
      passwordHash: defaultHash,
      level: 'gold',
      // Deliberately left at 'silver' so signing in as mehdi.belhadj previews the live upgrade animation!
      lastSeenLevel: 'silver',
      manualLevel: false,
      pastRentals: 1,
      pastSpending: 102000,
      createdAt: iso(54 * day),
      updatedAt: iso(1 * hour),
    },
    {
      id: 'cli-007',
      memberNumber: 'IZM-007',
      firstName: 'Farid',
      lastName: 'Khelifi',
      phone: '0770 45 67 89',
      username: 'farid.khelifi',
      passwordHash: defaultHash,
      level: 'silver',
      lastSeenLevel: 'silver',
      manualLevel: false,
      pastRentals: 0,
      pastSpending: 0,
      createdAt: iso(4 * day),
      updatedAt: iso(3 * day),
    },
  ]

  const rentals: PrivilegeRentalRecord[] = [
    {
      id: 'ren-001',
      clientId: 'cli-001',
      carName: 'Audi A3 Sportback',
      startDate: '2026-10-18',
      endDate: '2026-10-24',
      amount: 132000,
      createdAt: iso(65 * day),
    },
    {
      id: 'ren-002',
      clientId: 'cli-001',
      carName: 'Volkswagen T-Cross',
      startDate: '2026-12-08',
      endDate: '2026-12-13',
      amount: 85000,
      createdAt: iso(3 * hour),
    },
    {
      id: 'ren-003',
      clientId: 'cli-002',
      carName: 'MG 7 Fastback',
      startDate: '2026-11-12',
      endDate: '2026-11-19',
      amount: 182000,
      createdAt: iso(40 * day),
    },
    {
      id: 'ren-004',
      clientId: 'cli-002',
      carName: 'Audi A3 Sportback',
      startDate: '2026-12-15',
      endDate: '2026-12-20',
      amount: 110000,
      createdAt: iso(9 * hour),
    },
    {
      id: 'ren-005',
      clientId: 'cli-003',
      carName: 'Geely Coolray Sport',
      startDate: '2026-12-03',
      endDate: '2026-12-08',
      amount: 75000,
      createdAt: iso(18 * hour),
    },
    {
      id: 'ren-006',
      clientId: 'cli-004',
      carName: 'MG 7 Fastback',
      startDate: '2026-12-10',
      endDate: '2026-12-15',
      amount: 130000,
      createdAt: iso(2 * day),
    },
    {
      id: 'ren-007',
      clientId: 'cli-005',
      carName: 'Kia Sonet Crossover',
      startDate: '2026-12-19',
      endDate: '2026-12-23',
      amount: 48000,
      createdAt: iso(2 * day),
    },
    {
      id: 'ren-008',
      clientId: 'cli-006',
      carName: 'Volkswagen T-Cross',
      startDate: '2026-12-22',
      endDate: '2026-12-27',
      amount: 85000,
      createdAt: iso(1 * hour),
    },
    {
      id: 'ren-009',
      clientId: 'cli-007',
      carName: 'MG 5 Berline',
      startDate: '2026-12-24',
      endDate: '2026-12-27',
      amount: 31500,
      createdAt: iso(3 * day),
    },
  ]

  const pointsEntries: PrivilegePointsEntryRecord[] = [
    // Karim -> 180 + 85 + 120 = 385
    {
      id: 'pts-001',
      clientId: 'cli-001',
      rentalId: null,
      delta: 180,
      note: "Points d'historique à la création de la carte",
      kind: 'initial',
      createdBy: 'wailio',
      createdAt: iso(110 * day),
    },
    {
      id: 'pts-002',
      clientId: 'cli-001',
      rentalId: 'ren-001',
      delta: 85,
      note: 'Location Audi A3 Sportback',
      kind: 'rental',
      createdBy: 'wailio',
      createdAt: iso(65 * day),
    },
    {
      id: 'pts-003',
      clientId: 'cli-001',
      rentalId: 'ren-002',
      delta: 120,
      note: 'Location Volkswagen T-Cross · Aéroport T4',
      kind: 'rental',
      createdBy: 'wailio',
      createdAt: iso(3 * hour),
    },
    // Amina -> 320 + 160 + 140 = 620
    {
      id: 'pts-004',
      clientId: 'cli-002',
      rentalId: null,
      delta: 320,
      note: 'Points initiaux · cliente régulière Gold',
      kind: 'initial',
      createdBy: 'wailio',
      createdAt: iso(150 * day),
    },
    {
      id: 'pts-005',
      clientId: 'cli-002',
      rentalId: 'ren-003',
      delta: 160,
      note: 'Location MG 7 Fastback (7 jours)',
      kind: 'rental',
      createdBy: 'wailio',
      createdAt: iso(40 * day),
    },
    {
      id: 'pts-006',
      clientId: 'cli-002',
      rentalId: 'ren-004',
      delta: 140,
      note: 'Location Audi A3 Sportback · passage Platinum',
      kind: 'rental',
      createdBy: 'wailio',
      createdAt: iso(9 * hour),
    },
    // Yacine -> 150 + 125 = 275
    {
      id: 'pts-007',
      clientId: 'cli-003',
      rentalId: null,
      delta: 150,
      note: 'Solde initial Silver',
      kind: 'initial',
      createdBy: 'wailio',
      createdAt: iso(62 * day),
    },
    {
      id: 'pts-008',
      clientId: 'cli-003',
      rentalId: 'ren-005',
      delta: 125,
      note: 'Location Geely Coolray Sport',
      kind: 'rental',
      createdBy: 'wailio',
      createdAt: iso(18 * hour),
    },
    // Sofia -> 310 + 135 + 20 = 465
    {
      id: 'pts-009',
      clientId: 'cli-004',
      rentalId: null,
      delta: 310,
      note: "Points de départ à l'ouverture Gold",
      kind: 'initial',
      createdBy: 'wailio',
      createdAt: iso(84 * day),
    },
    {
      id: 'pts-010',
      clientId: 'cli-004',
      rentalId: 'ren-006',
      delta: 135,
      note: 'Location MG 7 Fastback',
      kind: 'rental',
      createdBy: 'wailio',
      createdAt: iso(2 * day),
    },
    {
      id: 'pts-011',
      clientId: 'cli-004',
      rentalId: null,
      delta: 20,
      note: 'Geste fidélité remise aéroport ponctuelle',
      kind: 'adjustment',
      createdBy: 'wailio',
      createdAt: iso(1 * day),
    },
    // Nassim -> 60 + 60 = 120
    {
      id: 'pts-012',
      clientId: 'cli-005',
      rentalId: null,
      delta: 60,
      note: 'Points initiaux Silver',
      kind: 'initial',
      createdBy: 'wailio',
      createdAt: iso(14 * day),
    },
    {
      id: 'pts-013',
      clientId: 'cli-005',
      rentalId: 'ren-007',
      delta: 60,
      note: 'Location Kia Sonet Crossover',
      kind: 'rental',
      createdBy: 'wailio',
      createdAt: iso(2 * day),
    },
    // Mehdi -> 210 + 110 = 320
    {
      id: 'pts-014',
      clientId: 'cli-006',
      rentalId: null,
      delta: 210,
      note: 'Solde initial Silver',
      kind: 'initial',
      createdBy: 'wailio',
      createdAt: iso(54 * day),
    },
    {
      id: 'pts-015',
      clientId: 'cli-006',
      rentalId: 'ren-008',
      delta: 110,
      note: 'Location Volkswagen T-Cross · palier 300 atteint',
      kind: 'rental',
      createdBy: 'wailio',
      createdAt: iso(1 * hour),
    },
    // Farid -> 20 + 45 = 65
    {
      id: 'pts-016',
      clientId: 'cli-007',
      rentalId: null,
      delta: 20,
      note: 'Points de bienvenue à la création',
      kind: 'initial',
      createdBy: 'wailio',
      createdAt: iso(4 * day),
    },
    {
      id: 'pts-017',
      clientId: 'cli-007',
      rentalId: 'ren-009',
      delta: 45,
      note: 'Location MG 5 Berline',
      kind: 'rental',
      createdBy: 'wailio',
      createdAt: iso(3 * day),
    },
  ]

  const activityLog: PrivilegeActivityRecord[] = [
    {
      id: 'act-001',
      clientId: 'cli-006',
      clientName: 'Mehdi Belhadj',
      memberNumber: 'IZM-006',
      level: 'gold',
      actionType: 'level_upgraded_auto',
      summary: 'a atteint Gold (+110 pts)',
      detail: 'Volkswagen T-Cross (85 000 DA) · Solde passé de 210 à 320 pts · Passage automatique en Gold',
      pointsDelta: 110,
      oldBalance: 210,
      newBalance: 320,
      adminUsername: 'wailio',
      createdAt: iso(1 * hour),
    },
    {
      id: 'act-002',
      clientId: 'cli-001',
      clientName: 'Karim Benali',
      memberNumber: 'IZM-001',
      level: 'gold',
      actionType: 'rental_added',
      summary: '+120 pts',
      detail: 'Location ajoutée : Volkswagen T-Cross (85 000 DA) · Aéroport Houari Boumediene T4',
      pointsDelta: 120,
      oldBalance: 265,
      newBalance: 385,
      adminUsername: 'wailio',
      createdAt: iso(3 * hour),
    },
    {
      id: 'act-003',
      clientId: 'cli-002',
      clientName: 'Amina Dahmani',
      memberNumber: 'IZM-002',
      level: 'platinum',
      actionType: 'level_upgraded_auto',
      summary: 'a atteint Platinum (+140 pts)',
      detail: 'Audi A3 Sportback (110 000 DA) · Solde passé de 480 à 620 pts · Passage automatique en Platinum',
      pointsDelta: 140,
      oldBalance: 480,
      newBalance: 620,
      adminUsername: 'wailio',
      createdAt: iso(9 * hour),
    },
    {
      id: 'act-004',
      clientId: 'cli-003',
      clientName: 'Yacine Mansouri',
      memberNumber: 'IZM-003',
      level: 'silver',
      actionType: 'rental_added',
      summary: '+125 pts',
      detail: 'Location ajoutée : Geely Coolray Sport (75 000 DA) · Plus que 25 pts avant Gold',
      pointsDelta: 125,
      oldBalance: 150,
      newBalance: 275,
      adminUsername: 'wailio',
      createdAt: iso(18 * hour),
    },
    {
      id: 'act-005',
      clientId: 'cli-004',
      clientName: 'Sofia Amrani',
      memberNumber: 'IZM-004',
      level: 'gold',
      actionType: 'points_adjusted',
      summary: '+20 pts',
      detail: 'Ajustement manuel : Geste fidélité remise aéroport ponctuelle',
      pointsDelta: 20,
      oldBalance: 445,
      newBalance: 465,
      adminUsername: 'wailio',
      createdAt: iso(1 * day),
    },
    {
      id: 'act-006',
      clientId: 'cli-005',
      clientName: 'Nassim Kaci',
      memberNumber: 'IZM-005',
      level: 'silver',
      actionType: 'rental_added',
      summary: '+60 pts',
      detail: 'Location ajoutée : Kia Sonet Crossover (48 000 DA)',
      pointsDelta: 60,
      oldBalance: 60,
      newBalance: 120,
      adminUsername: 'wailio',
      createdAt: iso(2 * day),
    },
    {
      id: 'act-007',
      clientId: 'cli-007',
      clientName: 'Farid Khelifi',
      memberNumber: 'IZM-007',
      level: 'silver',
      actionType: 'rental_added',
      summary: '+45 pts',
      detail: 'Location ajoutée : MG 5 Berline (31 500 DA)',
      pointsDelta: 45,
      oldBalance: 20,
      newBalance: 65,
      adminUsername: 'wailio',
      createdAt: iso(3 * day),
    },
    {
      id: 'act-008',
      clientId: 'cli-007',
      clientName: 'Farid Khelifi',
      memberNumber: 'IZM-007',
      level: 'silver',
      actionType: 'client_created',
      summary: 'Nouveau',
      detail: 'Compte Privilège créé (IZM-007) · 20 pts de départ',
      pointsDelta: 20,
      oldBalance: 0,
      newBalance: 20,
      adminUsername: 'wailio',
      createdAt: iso(4 * day),
    },
  ]

  return { clients, rentals, pointsEntries, activityLog }
}

async function readLocalDatabase(): Promise<PrivilegeDatabase> {
  if (
    globalThis.__IZEM_PRIVILEGE_DB__ &&
    Date.now() - (globalThis.__IZEM_PRIVILEGE_DB_TS__ || 0) < BLOB_CACHE_TTL_MS
  ) {
    return globalThis.__IZEM_PRIVILEGE_DB__
  }

  if (hasVercelBlob()) {
    let notFound = false
    try {
      const { get } = await import('@vercel/blob')
      const res = await get(PRIVILEGE_BLOB_PATH, {
        access: 'private',
        useCache: false,
      })
      if (!res) {
        notFound = true
      } else if (res.statusCode === 200 && res.stream) {
        const raw = await new Response(res.stream).text()
        const parsed = JSON.parse(raw) as PrivilegeDatabase
        if (parsed && Array.isArray(parsed.clients)) {
          globalThis.__IZEM_PRIVILEGE_DB__ = parsed
          globalThis.__IZEM_PRIVILEGE_DB_TS__ = Date.now()
          return parsed
        }
      }
    } catch (err: any) {
      if (err?.name === 'BlobNotFoundError') {
        notFound = true
      } else {
        // Vercel Blob store paused/quota-exceeded or unavailable: trip temporary cooldown
        // and fall back cleanly to memory/tmp/seed instead of crashing SSR with HTTP 500.
        globalThis.__IZEM_BLOB_PAUSED_UNTIL__ = Date.now() + BLOB_COOLDOWN_MS
        console.warn('Vercel Blob unavailable, falling back to local cache:', err?.message || err)
      }
    }

    if (!notFound && globalThis.__IZEM_PRIVILEGE_DB__) {
      globalThis.__IZEM_PRIVILEGE_DB_TS__ = Date.now()
      return globalThis.__IZEM_PRIVILEGE_DB__
    }

    if (notFound) {
      const seeded = await buildSeedDatabase()
      globalThis.__IZEM_PRIVILEGE_DB__ = seeded
      globalThis.__IZEM_PRIVILEGE_DB_TS__ = Date.now()
      await writeLocalDatabase(seeded)
      return seeded
    }
  }

  if (globalThis.__IZEM_PRIVILEGE_DB__) {
    return globalThis.__IZEM_PRIVILEGE_DB__
  }

  const fs = await getFsModule()
  const dbPath = await getLocalDbPath()

  if (fs && dbPath) {
    try {
      const raw = await fs.readFile(dbPath, 'utf-8')
      const parsed = JSON.parse(raw) as PrivilegeDatabase
      if (parsed && Array.isArray(parsed.clients)) {
        globalThis.__IZEM_PRIVILEGE_DB__ = parsed
        globalThis.__IZEM_PRIVILEGE_DB_TS__ = Date.now()
        return parsed
      }
    } catch {
      // Seed file does not exist yet
    }
  }

  const seeded = await buildSeedDatabase()
  globalThis.__IZEM_PRIVILEGE_DB__ = seeded
  globalThis.__IZEM_PRIVILEGE_DB_TS__ = Date.now()
  await writeLocalDatabase(seeded)
  return seeded
}

async function writeLocalDatabase(db: PrivilegeDatabase): Promise<void> {
  globalThis.__IZEM_PRIVILEGE_DB__ = db
  globalThis.__IZEM_PRIVILEGE_DB_TS__ = Date.now()

  if (hasVercelBlob()) {
    try {
      const { put } = await import('@vercel/blob')
      await put(PRIVILEGE_BLOB_PATH, JSON.stringify(db), {
        access: 'private',
        addRandomSuffix: false,
        allowOverwrite: true,
        contentType: 'application/json',
      })
    } catch (err: any) {
      globalThis.__IZEM_BLOB_PAUSED_UNTIL__ = Date.now() + BLOB_COOLDOWN_MS
      console.warn('Vercel Blob write skipped (falling back to local tmp):', err?.message || err)
    }
  }

  const fs = await getFsModule()
  const dbPath = await getLocalDbPath()
  if (fs && dbPath) {
    try {
      const path = await import('node:path')
      await fs.mkdir(path.dirname(dbPath), { recursive: true })
      await fs.writeFile(dbPath, JSON.stringify(db, null, 2), 'utf-8')
    } catch (err) {
      console.error('Failed to persist privilege local JSON DB:', err)
    }
  }
}

async function runExclusive<T>(fn: () => Promise<T>): Promise<T> {
  const prev = (globalThis.__IZEM_PRIVILEGE_QUEUE__ || Promise.resolve()) as Promise<unknown>
  const run = prev.catch(() => undefined).then(fn)
  globalThis.__IZEM_PRIVILEGE_QUEUE__ = run.catch(() => undefined)
  return run
}

// -----------------------------------------------------------------------------
// Supabase PostgREST Mappers & Loaders
// -----------------------------------------------------------------------------

function mapClientFromRow(r: any): PrivilegeClientRecord {
  return {
    id: String(r.id),
    memberNumber: String(r.member_number),
    firstName: String(r.first_name),
    lastName: String(r.last_name),
    phone: String(r.phone),
    username: String(r.username),
    passwordHash: String(r.password_hash),
    level: isPrivilegeLevel(r.level) ? r.level : 'silver',
    lastSeenLevel: isPrivilegeLevel(r.last_seen_level) ? r.last_seen_level : 'silver',
    manualLevel: Boolean(r.manual_level),
    pastRentals: Number(r.past_rentals) || 0,
    pastSpending: Number(r.past_spending) || 0,
    googleReviewStatus:
      r.google_review_status === 'clicked' ||
      r.google_review_status === 'declared_published' ||
      r.google_review_status === 'private_feedback'
        ? r.google_review_status
        : 'none',
    googleReviewRating:
      r.google_review_rating !== null && r.google_review_rating !== undefined
        ? Number(r.google_review_rating)
        : null,
    googleReviewComment: r.google_review_comment ? String(r.google_review_comment) : null,
    googleReviewUpdatedAt: r.google_review_updated_at
      ? String(r.google_review_updated_at)
      : null,
    createdAt: String(r.created_at),
    updatedAt: String(r.updated_at || r.created_at),
  }
}

function mapRentalFromRow(r: any): PrivilegeRentalRecord {
  return {
    id: String(r.id),
    clientId: String(r.client_id),
    carName: String(r.car_name),
    startDate: String(r.start_date),
    endDate: String(r.end_date),
    amount: Number(r.amount) || 0,
    createdAt: String(r.created_at),
  }
}

function mapPointsFromRow(r: any): PrivilegePointsEntryRecord {
  return {
    id: String(r.id),
    clientId: String(r.client_id),
    rentalId: r.rental_id ? String(r.rental_id) : null,
    delta: Number(r.delta) || 0,
    note: String(r.note || ''),
    kind: r.kind === 'initial' || r.kind === 'rental' ? r.kind : 'adjustment',
    createdBy: String(r.created_by || 'admin'),
    createdAt: String(r.created_at),
  }
}

function mapActivityFromRow(r: any): PrivilegeActivityRecord {
  return {
    id: String(r.id),
    clientId: r.client_id ? String(r.client_id) : null,
    clientName: String(r.client_name || ''),
    memberNumber: String(r.member_number || ''),
    level: isPrivilegeLevel(r.level) ? r.level : 'silver',
    actionType: r.action_type as ActivityActionType,
    summary: String(r.summary || ''),
    detail: String(r.detail || ''),
    pointsDelta: r.points_delta !== null && r.points_delta !== undefined ? Number(r.points_delta) : null,
    oldBalance: r.old_balance !== null && r.old_balance !== undefined ? Number(r.old_balance) : null,
    newBalance: r.new_balance !== null && r.new_balance !== undefined ? Number(r.new_balance) : null,
    adminUsername: String(r.admin_username || 'admin'),
    createdAt: String(r.created_at),
  }
}

async function supabaseFetchJson(path: string, init?: RequestInit) {
  const { url, key } = getSupabaseConfig()
  const res = await fetch(`${url}/rest/v1/${path}`, {
    ...init,
    headers: {
      ...supabaseHeaders(key),
      ...(init?.headers || {}),
    },
    cache: 'no-store',
  })
  if (!res.ok) {
    const errText = await res.text()
    throw new Error(`Supabase REST error (${res.status}): ${errText}`)
  }
  const text = await res.text()
  return text ? JSON.parse(text) : null
}

async function loadAllData(): Promise<PrivilegeDatabase> {
  if (hasLiveSupabase()) {
    const [clientsRows, rentalsRows, pointsRows, activityRows] = await Promise.all([
      supabaseFetchJson('privilege_clients?select=*&order=created_at.desc'),
      supabaseFetchJson('privilege_rentals?select=*&order=created_at.desc'),
      supabaseFetchJson('privilege_points_entries?select=*&order=created_at.desc'),
      supabaseFetchJson('privilege_activity_log?select=*&order=created_at.desc&limit=500'),
    ])
    return {
      clients: Array.isArray(clientsRows) ? clientsRows.map(mapClientFromRow) : [],
      rentals: Array.isArray(rentalsRows) ? rentalsRows.map(mapRentalFromRow) : [],
      pointsEntries: Array.isArray(pointsRows) ? pointsRows.map(mapPointsFromRow) : [],
      activityLog: Array.isArray(activityRows) ? activityRows.map(mapActivityFromRow) : [],
    }
  }
  return await readLocalDatabase()
}

// -----------------------------------------------------------------------------
// Pure Domain Calculators
// -----------------------------------------------------------------------------

function computeClientSummary(
  client: PrivilegeClientRecord,
  rentals: PrivilegeRentalRecord[],
  pointsEntries: PrivilegePointsEntryRecord[],
  snapshot?: PrivilegeLevelsSnapshot | null
): AdminClientSummary {
  const clientRentals = rentals.filter((r) => r.clientId === client.id)
  const clientPoints = pointsEntries.filter((e) => e.clientId === client.id)

  const pointsBalance = clientPoints.reduce((acc, e) => acc + e.delta, 0)
  const rentalsCount = client.pastRentals + clientRentals.length
  const totalSpent =
    client.pastSpending + clientRentals.reduce((acc, r) => acc + (Number(r.amount) || 0), 0)

  const progress = getLevelProgress(client.level, pointsBalance, snapshot)

  return {
    id: client.id,
    memberNumber: client.memberNumber,
    firstName: client.firstName,
    lastName: client.lastName,
    fullName: `${client.firstName} ${client.lastName}`.trim(),
    phone: client.phone,
    username: client.username,
    level: client.level,
    lastSeenLevel: client.lastSeenLevel,
    manualLevel: client.manualLevel,
    pastRentals: client.pastRentals,
    pastSpending: client.pastSpending,
    rentalsCount,
    totalSpent,
    pointsBalance,
    nextLevel: progress.nextLevel,
    nextThreshold: progress.nextThreshold,
    pointsToNext: progress.pointsToNext,
    progressPercent: progress.progressPercent,
    nearUpgrade: progress.nearUpgrade,
    googleReviewStatus: client.googleReviewStatus || 'none',
    googleReviewRating: client.googleReviewRating ?? null,
    googleReviewComment: client.googleReviewComment ?? null,
    googleReviewUpdatedAt: client.googleReviewUpdatedAt ?? null,
    createdAt: client.createdAt,
    updatedAt: client.updatedAt,
  }
}

function nextMemberNumber(clients: PrivilegeClientRecord[]): string {
  let maxNum = 0
  for (const c of clients) {
    const match = c.memberNumber.match(/IZM-(\d+)/i)
    if (match) {
      const n = parseInt(match[1], 10)
      if (!isNaN(n) && n > maxNum) maxNum = n
    }
  }
  return `IZM-${String(maxNum + 1).padStart(3, '0')}`
}

function isSameMonth(isoStr: string, ref: Date): boolean {
  const d = new Date(isoStr)
  if (isNaN(d.getTime())) return false
  return d.getUTCFullYear() === ref.getUTCFullYear() && d.getUTCMonth() === ref.getUTCMonth()
}

// -----------------------------------------------------------------------------
// Admin Queries & Commands
// -----------------------------------------------------------------------------

export async function listAdminClients(): Promise<AdminClientSummary[]> {
  const db = await loadAllData()
  return db.clients
    .map((c) => computeClientSummary(c, db.rentals, db.pointsEntries, db.settings?.current))
    .sort((a, b) => a.memberNumber.localeCompare(b.memberNumber))
}

export async function getAdminClientDetail(clientId: string): Promise<AdminClientDetail | null> {
  const db = await loadAllData()
  const client = db.clients.find((c) => c.id === clientId)
  if (!client) return null

  const summary = computeClientSummary(client, db.rentals, db.pointsEntries, db.settings?.current)
  const pointsByRental = new Map<string, number>()
  for (const entry of db.pointsEntries) {
    if (entry.clientId === client.id && entry.rentalId) {
      pointsByRental.set(
        entry.rentalId,
        (pointsByRental.get(entry.rentalId) || 0) + entry.delta
      )
    }
  }

  const rentals: AdminRentalView[] = db.rentals
    .filter((r) => r.clientId === client.id)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .map((r) => ({
      ...r,
      pointsDelta: pointsByRental.has(r.id) ? (pointsByRental.get(r.id) ?? null) : null,
    }))

  const pointsEntries = db.pointsEntries
    .filter((e) => e.clientId === client.id)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())

  const activity = db.activityLog
    .filter((a) => a.clientId === client.id)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())

  return {
    ...summary,
    rentals,
    pointsEntries,
    activity,
  }
}

export async function getDashboardSummary(): Promise<DashboardSummary> {
  const db = await loadAllData()
  const now = new Date()

  const summaries = db.clients.map((c) =>
    computeClientSummary(c, db.rentals, db.pointsEntries, db.settings?.current)
  )

  const totalMembers = summaries.length
  const newMembersThisMonth = summaries.filter((c) => isSameMonth(c.createdAt, now)).length
  const nearUpgradeCount = summaries.filter((c) => c.nearUpgrade).length

  const monthlyRentals = db.rentals.filter((r) => isSameMonth(r.createdAt, now))
  const monthlySpending = monthlyRentals.reduce((sum, r) => sum + (Number(r.amount) || 0), 0)
  const monthlyRentalsCount = monthlyRentals.length

  const monthlyPointsAdded = db.pointsEntries
    .filter((e) => isSameMonth(e.createdAt, now) && e.delta > 0)
    .reduce((sum, e) => sum + e.delta, 0)

  const monthlyUpgradesCount = db.activityLog.filter(
    (a) =>
      isSameMonth(a.createdAt, now) &&
      (a.actionType === 'level_upgraded_auto' || a.actionType === 'level_changed_manual')
  ).length

  const levelCounts: Record<PrivilegeLevel, number> = {
    silver: 0,
    gold: 0,
    platinum: 0,
  }
  for (const s of summaries) {
    levelCounts[s.level] += 1
  }

  const levelPercentages: Record<PrivilegeLevel, number> = {
    silver: totalMembers > 0 ? Math.round((levelCounts.silver / totalMembers) * 100) : 0,
    gold: totalMembers > 0 ? Math.round((levelCounts.gold / totalMembers) * 100) : 0,
    platinum: totalMembers > 0 ? Math.round((levelCounts.platinum / totalMembers) * 100) : 0,
  }

  const recentActivity = db.activityLog
    .filter(isPointsOrLevelJournalEntry)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 8)

  return {
    totalMembers,
    newMembersThisMonth,
    monthlySpending,
    monthlyRentalsCount,
    monthlyPointsAdded,
    monthlyUpgradesCount,
    nearUpgradeCount,
    levelCounts,
    levelPercentages,
    recentActivity,
  }
}

function isPointsOrLevelJournalEntry(entry: PrivilegeActivityRecord): boolean {
  if (entry.actionType === 'level_upgraded_auto') return true
  if (
    entry.actionType === 'rental_added' ||
    entry.actionType === 'points_adjusted' ||
    entry.actionType === 'points_edited'
  ) {
    return typeof entry.pointsDelta === 'number' && entry.pointsDelta > 0
  }
  return false
}

export async function listActivityJournal(limit = 500): Promise<PrivilegeActivityRecord[]> {
  const db = await loadAllData()
  return db.activityLog
    .filter(isPointsOrLevelJournalEntry)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, limit)
}

export interface GoogleReviewClickItem {
  id: string
  clientId: string | null
  clientName: string
  memberNumber: string
  level: PrivilegeLevel
  status: 'clicked' | 'declared_published' | 'private_feedback'
  summary: string
  detail: string
  createdAt: string
}

export interface GoogleReviewClickClientSummary {
  id: string
  fullName: string
  memberNumber: string
  level: PrivilegeLevel
  username: string
  clickCount: number
  lastClickAt: string | null
  googleReviewStatus: GoogleReviewStatus
}

export interface GoogleReviewClicksResponse {
  clicks: GoogleReviewClickItem[]
  clients: GoogleReviewClickClientSummary[]
}

export async function getGoogleReviewClicksData(): Promise<GoogleReviewClicksResponse> {
  const db = await loadAllData()

  const clicks: GoogleReviewClickItem[] = db.activityLog
    .filter((a) => a.actionType === 'google_review')
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .map((a) => {
      const status: GoogleReviewClickItem['status'] = a.summary.includes('déclaré publié')
        ? 'declared_published'
        : a.summary.includes('Retour client')
          ? 'private_feedback'
          : 'clicked'
      return {
        id: a.id,
        clientId: a.clientId,
        clientName: a.clientName,
        memberNumber: a.memberNumber,
        level: a.level,
        status,
        summary: a.summary,
        detail: a.detail,
        createdAt: a.createdAt,
      }
    })

  const countsByClient = new Map<string, { count: number; lastAt: string | null }>()
  for (const c of clicks) {
    if (!c.clientId) continue
    const prev = countsByClient.get(c.clientId)
    if (!prev) {
      countsByClient.set(c.clientId, { count: 1, lastAt: c.createdAt })
    } else {
      prev.count += 1
    }
  }

  const clients: GoogleReviewClickClientSummary[] = db.clients
    .map((c) => {
      const stats = countsByClient.get(c.id)
      return {
        id: c.id,
        fullName: `${c.firstName} ${c.lastName}`.trim(),
        memberNumber: c.memberNumber,
        level: c.level,
        username: c.username,
        clickCount: stats?.count ?? 0,
        lastClickAt: stats?.lastAt ?? null,
        googleReviewStatus: c.googleReviewStatus || 'none',
      }
    })
    .sort((a, b) => {
      if (a.lastClickAt && b.lastClickAt) {
        return new Date(b.lastClickAt).getTime() - new Date(a.lastClickAt).getTime()
      }
      if (a.lastClickAt) return -1
      if (b.lastClickAt) return 1
      return a.fullName.localeCompare(b.fullName, 'fr')
    })

  return { clicks, clients }
}

export interface CreatePrivilegeClientInput {
  firstName: string
  lastName: string
  phone: string
  username: string
  password: string
  pastRentals: number
  pastSpending: number
  initialPoints: number
  level: PrivilegeLevel
  adminUsername: string
}

export async function createPrivilegeClient(
  input: CreatePrivilegeClientInput
): Promise<AdminClientDetail> {
  return runExclusive(async () => {
    const cleanUsername = input.username.toLowerCase().trim()
    if (!/^[a-z0-9._-]{3,32}$/.test(cleanUsername)) {
      throw new Error(
        "L'identifiant doit contenir 3 à 32 caractères (a-z, 0-9, ., _, -)."
      )
    }
    if (!input.firstName.trim() || !input.lastName.trim()) {
      throw new Error('Prénom et nom sont obligatoires.')
    }
    if (!input.phone.trim()) {
      throw new Error('Numéro de téléphone obligatoire.')
    }
    if (input.password.length < 4) {
      throw new Error('Le mot de passe doit contenir au moins 4 caractères.')
    }

    const passwordHash = await hashPrivilegePassword(input.password)
    const nowIso = new Date().toISOString()

    const dbSnapshot = await readLocalDatabase().catch(() => null)
    const activeSnapshot = dbSnapshot?.settings?.current
    const activeLevels = resolvePrivilegeLevels(activeSnapshot)

    // Ensure starting points never fall below the chosen level's threshold,
    // and starting level reflects points if they exceed the chosen threshold
    const minPtsForChosen = activeLevels[input.level].threshold
    const initialPts = Math.max(minPtsForChosen, Math.trunc(Number(input.initialPoints) || 0))
    const earnedByPts = thresholdLevelForPoints(initialPts, activeSnapshot)
    const chosenRank = PRIVILEGE_LEVEL_RANK[input.level]
    const earnedRank = PRIVILEGE_LEVEL_RANK[earnedByPts]
    const finalLevel = earnedRank > chosenRank ? earnedByPts : input.level
    const manualLevel = chosenRank > earnedRank

    if (hasLiveSupabase()) {
      const existing = await supabaseFetchJson(
        `privilege_clients?username=eq.${encodeURIComponent(cleanUsername)}&select=id`
      )
      if (Array.isArray(existing) && existing.length > 0) {
        throw new Error(`L'identifiant "${cleanUsername}" est déjà utilisé.`)
      }

      const allClients = await supabaseFetchJson('privilege_clients?select=member_number')
      const memberNumber = nextMemberNumber(
        Array.isArray(allClients) ? allClients.map((c: any) => ({ memberNumber: c.member_number } as any)) : []
      )

      const insertedClients = await supabaseFetchJson('privilege_clients', {
        method: 'POST',
        body: JSON.stringify({
          member_number: memberNumber,
          first_name: input.firstName.trim(),
          last_name: input.lastName.trim(),
          phone: input.phone.trim(),
          username: cleanUsername,
          password_hash: passwordHash,
          level: finalLevel,
          last_seen_level: finalLevel,
          manual_level: manualLevel,
          past_rentals: Math.max(0, Math.trunc(Number(input.pastRentals) || 0)),
          past_spending: Math.max(0, Math.trunc(Number(input.pastSpending) || 0)),
          created_at: nowIso,
          updated_at: nowIso,
        }),
      })
      const created = mapClientFromRow(insertedClients[0])

      await supabaseFetchJson('privilege_points_entries', {
        method: 'POST',
        body: JSON.stringify({
          client_id: created.id,
          rental_id: null,
          delta: initialPts,
          note: "Points de départ à l'ouverture",
          kind: 'initial',
          created_by: input.adminUsername,
          created_at: nowIso,
        }),
      })

      await supabaseFetchJson('privilege_activity_log', {
        method: 'POST',
        body: JSON.stringify({
          client_id: created.id,
          client_name: `${created.firstName} ${created.lastName}`,
          member_number: created.memberNumber,
          level: created.level,
          action_type: 'client_created',
          summary: initialPts > 0 ? `Nouveau (+${initialPts} pts)` : 'Nouveau',
          detail: `Compte Privilège créé (${created.memberNumber}) · Niveau ${PRIVILEGE_LEVELS[created.level].name} · ${initialPts} pts initiaux`,
          points_delta: initialPts,
          old_balance: 0,
          new_balance: initialPts,
          admin_username: input.adminUsername,
          created_at: nowIso,
        }),
      })

      const detail = await getAdminClientDetail(created.id)
      if (!detail) throw new Error('Client introuvable après création')
      return detail
    }

    const db = await readLocalDatabase()
    if (db.clients.some((c) => c.username.toLowerCase() === cleanUsername)) {
      throw new Error(`L'identifiant "${cleanUsername}" est déjà utilisé.`)
    }

    const client: PrivilegeClientRecord = {
      id: generateId('cli'),
      memberNumber: nextMemberNumber(db.clients),
      firstName: input.firstName.trim(),
      lastName: input.lastName.trim(),
      phone: input.phone.trim(),
      username: cleanUsername,
      passwordHash,
      level: finalLevel,
      lastSeenLevel: finalLevel,
      manualLevel,
      pastRentals: Math.max(0, Math.trunc(Number(input.pastRentals) || 0)),
      pastSpending: Math.max(0, Math.trunc(Number(input.pastSpending) || 0)),
      createdAt: nowIso,
      updatedAt: nowIso,
    }

    const initialEntry: PrivilegePointsEntryRecord = {
      id: generateId('pts'),
      clientId: client.id,
      rentalId: null,
      delta: initialPts,
      note: "Points de départ à l'ouverture",
      kind: 'initial',
      createdBy: input.adminUsername,
      createdAt: nowIso,
    }

    const activity: PrivilegeActivityRecord = {
      id: generateId('act'),
      clientId: client.id,
      clientName: `${client.firstName} ${client.lastName}`,
      memberNumber: client.memberNumber,
      level: client.level,
      actionType: 'client_created',
      summary: initialPts > 0 ? `Nouveau (+${initialPts} pts)` : 'Nouveau',
      detail: `Compte Privilège créé (${client.memberNumber}) · Niveau ${PRIVILEGE_LEVELS[client.level].name} · ${initialPts} pts initiaux`,
      pointsDelta: initialPts,
      oldBalance: 0,
      newBalance: initialPts,
      adminUsername: input.adminUsername,
      createdAt: nowIso,
    }

    db.clients.unshift(client)
    db.pointsEntries.unshift(initialEntry)
    db.activityLog.unshift(activity)
    await writeLocalDatabase(db)

    const detail = await getAdminClientDetail(client.id)
    if (!detail) throw new Error('Client introuvable après création')
    return detail
  })
}

export interface UpdatePrivilegeClientInput {
  firstName?: string
  lastName?: string
  phone?: string
  username?: string
  pastRentals?: number
  pastSpending?: number
  adminUsername: string
}

export async function updatePrivilegeClient(
  clientId: string,
  input: UpdatePrivilegeClientInput
): Promise<AdminClientDetail> {
  return runExclusive(async () => {
    const db = await loadAllData()
    const idx = db.clients.findIndex((c) => c.id === clientId)
    if (idx === -1) throw new Error('Client introuvable.')

    const target = db.clients[idx]
    const cleanUsername = input.username !== undefined ? input.username.toLowerCase().trim() : target.username
    if (!/^[a-z0-9._-]{3,32}$/.test(cleanUsername)) {
      throw new Error("L'identifiant doit contenir 3 à 32 caractères valides.")
    }
    if (db.clients.some((c) => c.id !== clientId && c.username.toLowerCase() === cleanUsername)) {
      throw new Error(`L'identifiant "${cleanUsername}" est déjà pris.`)
    }

    const nowIso = new Date().toISOString()
    const updated: PrivilegeClientRecord = {
      ...target,
      firstName: input.firstName !== undefined ? input.firstName.trim() : target.firstName,
      lastName: input.lastName !== undefined ? input.lastName.trim() : target.lastName,
      phone: input.phone !== undefined ? input.phone.trim() : target.phone,
      username: cleanUsername,
      pastRentals:
        input.pastRentals !== undefined
          ? Math.max(0, Math.trunc(Number(input.pastRentals) || 0))
          : target.pastRentals,
      pastSpending:
        input.pastSpending !== undefined
          ? Math.max(0, Math.trunc(Number(input.pastSpending) || 0))
          : target.pastSpending,
      updatedAt: nowIso,
    }

    const activity: PrivilegeActivityRecord = {
      id: generateId('act'),
      clientId: updated.id,
      clientName: `${updated.firstName} ${updated.lastName}`,
      memberNumber: updated.memberNumber,
      level: updated.level,
      actionType: 'client_updated',
      summary: 'Fiche modifiée',
      detail: `Informations du profil mises à jour (${updated.memberNumber})`,
      pointsDelta: null,
      oldBalance: null,
      newBalance: null,
      adminUsername: input.adminUsername,
      createdAt: nowIso,
    }

    if (hasLiveSupabase()) {
      await supabaseFetchJson(`privilege_clients?id=eq.${encodeURIComponent(clientId)}`, {
        method: 'PATCH',
        body: JSON.stringify({
          first_name: updated.firstName,
          last_name: updated.lastName,
          phone: updated.phone,
          username: updated.username,
          past_rentals: updated.pastRentals,
          past_spending: updated.pastSpending,
          updated_at: nowIso,
        }),
      })
      await supabaseFetchJson('privilege_activity_log', {
        method: 'POST',
        body: JSON.stringify({
          client_id: activity.clientId,
          client_name: activity.clientName,
          member_number: activity.memberNumber,
          level: activity.level,
          action_type: activity.actionType,
          summary: activity.summary,
          detail: activity.detail,
          admin_username: activity.adminUsername,
          created_at: nowIso,
        }),
      })
    } else {
      db.clients[idx] = updated
      db.activityLog.unshift(activity)
      await writeLocalDatabase(db)
    }

    const detail = await getAdminClientDetail(clientId)
    if (!detail) throw new Error('Client introuvable')
    return detail
  })
}

export async function addClientRental(params: {
  clientId: string
  carName: string
  startDate: string
  endDate: string
  amount: number
  points?: number | null
  adminUsername: string
}): Promise<{ detail: AdminClientDetail; autoUpgradedTo: PrivilegeLevel | null }> {
  return runExclusive(async () => {
    const { clientId, carName, startDate, endDate, amount, points, adminUsername } = params
    if (!carName.trim() || !startDate.trim() || !endDate.trim()) {
      throw new Error('Véhicule et dates de location sont obligatoires.')
    }

    const db = await loadAllData()
    const idx = db.clients.findIndex((c) => c.id === clientId)
    if (idx === -1) throw new Error('Client introuvable.')

    const client = db.clients[idx]
    const oldBalance = db.pointsEntries
      .filter((e) => e.clientId === clientId)
      .reduce((acc, e) => acc + e.delta, 0)

    const ptsDelta =
      points !== null && points !== undefined && String(points).trim() !== ''
        ? Math.trunc(Number(points))
        : null

    if (ptsDelta !== null && isNaN(ptsDelta)) {
      throw new Error('Nombre de points invalide.')
    }

    const nowIso = new Date().toISOString()
    const rentalAmount = Math.max(0, Math.trunc(Number(amount) || 0))
    const newBalance = ptsDelta !== null ? oldBalance + ptsDelta : oldBalance

    const { nextLevel, autoChanged, direction } = resolveLevelAfterPointsChange({
      currentLevel: client.level,
      newBalance,
      manualLevel: client.manualLevel,
      snapshot: db.settings?.current,
    })

    const nextLastSeenLevel =
      PRIVILEGE_LEVEL_RANK[client.lastSeenLevel] > PRIVILEGE_LEVEL_RANK[nextLevel]
        ? nextLevel
        : client.lastSeenLevel

    const autoUpgradedTo = autoChanged && direction === 'up' ? nextLevel : null

    const rental: PrivilegeRentalRecord = {
      id: generateId('ren'),
      clientId,
      carName: carName.trim(),
      startDate: startDate.trim(),
      endDate: endDate.trim(),
      amount: rentalAmount,
      createdAt: nowIso,
    }

    const pointsEntry: PrivilegePointsEntryRecord | null =
      ptsDelta !== null
        ? {
            id: generateId('pts'),
            clientId,
            rentalId: rental.id,
            delta: ptsDelta,
            note: `Location ${rental.carName} (${rental.startDate} → ${rental.endDate})`,
            kind: 'rental',
            createdBy: adminUsername,
            createdAt: nowIso,
          }
        : null

    const actionType: ActivityActionType = autoUpgradedTo
      ? 'level_upgraded_auto'
      : 'rental_added'

    const ptsLabel =
      ptsDelta !== null ? `${ptsDelta >= 0 ? '+' : ''}${ptsDelta} pts` : 'sans pts'
    const summary = autoUpgradedTo
      ? `a atteint ${PRIVILEGE_LEVELS[autoUpgradedTo].name} (${ptsLabel})`
      : ptsDelta !== null
      ? ptsLabel
      : 'Nouvelle location'

    const detailText = [
      `Location ajoutée : ${rental.carName} (${rentalAmount.toLocaleString('fr-FR')} DA)`,
      `${rental.startDate} → ${rental.endDate}`,
      ptsDelta !== null ? `Solde : ${oldBalance} → ${newBalance} pts` : null,
      autoUpgradedTo
        ? `Passage automatique en ${PRIVILEGE_LEVELS[autoUpgradedTo].name}`
        : null,
    ]
      .filter(Boolean)
      .join(' · ')

    const activity: PrivilegeActivityRecord = {
      id: generateId('act'),
      clientId,
      clientName: `${client.firstName} ${client.lastName}`,
      memberNumber: client.memberNumber,
      level: nextLevel,
      actionType,
      summary,
      detail: detailText,
      pointsDelta: ptsDelta,
      oldBalance,
      newBalance,
      adminUsername,
      createdAt: nowIso,
    }

    if (hasLiveSupabase()) {
      const insertedRental = await supabaseFetchJson('privilege_rentals', {
        method: 'POST',
        body: JSON.stringify({
          client_id: clientId,
          car_name: rental.carName,
          start_date: rental.startDate,
          end_date: rental.endDate,
          amount: rental.amount,
          created_at: nowIso,
        }),
      })
      const createdRentalId = insertedRental[0]?.id

      if (pointsEntry) {
        await supabaseFetchJson('privilege_points_entries', {
          method: 'POST',
          body: JSON.stringify({
            client_id: clientId,
            rental_id: createdRentalId || null,
            delta: pointsEntry.delta,
            note: pointsEntry.note,
            kind: 'rental',
            created_by: adminUsername,
            created_at: nowIso,
          }),
        })
      }

      await supabaseFetchJson(`privilege_clients?id=eq.${encodeURIComponent(clientId)}`, {
        method: 'PATCH',
        body: JSON.stringify({
          level: nextLevel,
          updated_at: nowIso,
        }),
      })

      await supabaseFetchJson('privilege_activity_log', {
        method: 'POST',
        body: JSON.stringify({
          client_id: clientId,
          client_name: activity.clientName,
          member_number: activity.memberNumber,
          level: nextLevel,
          action_type: activity.actionType,
          summary: activity.summary,
          detail: activity.detail,
          points_delta: activity.pointsDelta,
          old_balance: activity.oldBalance,
          new_balance: activity.newBalance,
          admin_username: adminUsername,
          created_at: nowIso,
        }),
      })
    } else {
      db.clients[idx] = {
        ...client,
        level: nextLevel,
        updatedAt: nowIso,
      }
      db.rentals.unshift(rental)
      if (pointsEntry) db.pointsEntries.unshift(pointsEntry)
      db.activityLog.unshift(activity)
      await writeLocalDatabase(db)
    }

    const detail = await getAdminClientDetail(clientId)
    if (!detail) throw new Error('Client introuvable')
    return { detail, autoUpgradedTo }
  })
}

export async function adjustClientPoints(params: {
  clientId: string
  delta: number
  note: string
  adminUsername: string
}): Promise<{ detail: AdminClientDetail; autoUpgradedTo: PrivilegeLevel | null }> {
  return runExclusive(async () => {
    const { clientId, delta, note, adminUsername } = params
    const signedDelta = Math.trunc(Number(delta))
    if (isNaN(signedDelta) || signedDelta === 0) {
      throw new Error('Veuillez saisir un nombre de points non nul.')
    }

    const db = await loadAllData()
    const idx = db.clients.findIndex((c) => c.id === clientId)
    if (idx === -1) throw new Error('Client introuvable.')

    const client = db.clients[idx]
    const oldBalance = db.pointsEntries
      .filter((e) => e.clientId === clientId)
      .reduce((acc, e) => acc + e.delta, 0)
    const newBalance = oldBalance + signedDelta

    const { nextLevel, autoChanged, direction } = resolveLevelAfterPointsChange({
      currentLevel: client.level,
      newBalance,
      manualLevel: client.manualLevel,
      snapshot: db.settings?.current,
    })

    const nextLastSeenLevel =
      PRIVILEGE_LEVEL_RANK[client.lastSeenLevel] > PRIVILEGE_LEVEL_RANK[nextLevel]
        ? nextLevel
        : client.lastSeenLevel

    const autoUpgradedTo = autoChanged && direction === 'up' ? nextLevel : null
    const nowIso = new Date().toISOString()

    const entry: PrivilegePointsEntryRecord = {
      id: generateId('pts'),
      clientId,
      rentalId: null,
      delta: signedDelta,
      note: note.trim() || (signedDelta >= 0 ? 'Ajout manuel de points' : 'Retrait manuel de points'),
      kind: 'adjustment',
      createdBy: adminUsername,
      createdAt: nowIso,
    }

    const ptsLabel = `${signedDelta >= 0 ? '+' : ''}${signedDelta} pts`
    const activity: PrivilegeActivityRecord = {
      id: generateId('act'),
      clientId,
      clientName: `${client.firstName} ${client.lastName}`,
      memberNumber: client.memberNumber,
      level: nextLevel,
      actionType: autoUpgradedTo ? 'level_upgraded_auto' : 'points_adjusted',
      summary: autoUpgradedTo
        ? `a atteint ${PRIVILEGE_LEVELS[autoUpgradedTo].name} (${ptsLabel})`
        : ptsLabel,
      detail: `${entry.note} · Solde : ${oldBalance} → ${newBalance} pts${
        autoUpgradedTo ? ` · Passage automatique en ${PRIVILEGE_LEVELS[autoUpgradedTo].name}` : ''
      }`,
      pointsDelta: signedDelta,
      oldBalance,
      newBalance,
      adminUsername,
      createdAt: nowIso,
    }

    if (hasLiveSupabase()) {
      await supabaseFetchJson('privilege_points_entries', {
        method: 'POST',
        body: JSON.stringify({
          client_id: clientId,
          rental_id: null,
          delta: entry.delta,
          note: entry.note,
          kind: 'adjustment',
          created_by: adminUsername,
          created_at: nowIso,
        }),
      })
      await supabaseFetchJson(`privilege_clients?id=eq.${encodeURIComponent(clientId)}`, {
        method: 'PATCH',
        body: JSON.stringify({
          level: nextLevel,
          last_seen_level: nextLastSeenLevel,
          updated_at: nowIso,
        }),
      })
      await supabaseFetchJson('privilege_activity_log', {
        method: 'POST',
        body: JSON.stringify({
          client_id: clientId,
          client_name: activity.clientName,
          member_number: activity.memberNumber,
          level: nextLevel,
          action_type: activity.actionType,
          summary: activity.summary,
          detail: activity.detail,
          points_delta: activity.pointsDelta,
          old_balance: activity.oldBalance,
          new_balance: activity.newBalance,
          admin_username: adminUsername,
          created_at: nowIso,
        }),
      })
    } else {
      db.clients[idx] = {
        ...client,
        level: nextLevel,
        lastSeenLevel: nextLastSeenLevel,
        updatedAt: nowIso,
      }
      db.pointsEntries.unshift(entry)
      db.activityLog.unshift(activity)
      await writeLocalDatabase(db)
    }

    const detail = await getAdminClientDetail(clientId)
    if (!detail) throw new Error('Client introuvable')
    return { detail, autoUpgradedTo }
  })
}

export async function updatePointsEntry(params: {
  clientId: string
  entryId: string
  delta: number
  note: string
  adminUsername: string
}): Promise<AdminClientDetail> {
  return runExclusive(async () => {
    const { clientId, entryId, delta, note, adminUsername } = params
    const signedDelta = Math.trunc(Number(delta))
    if (isNaN(signedDelta)) throw new Error('Montant de points invalide.')

    const db = await loadAllData()
    const cIdx = db.clients.findIndex((c) => c.id === clientId)
    if (cIdx === -1) throw new Error('Client introuvable.')
    const eIdx = db.pointsEntries.findIndex((e) => e.id === entryId && e.clientId === clientId)
    if (eIdx === -1) throw new Error('Entrée de points introuvable.')

    const client = db.clients[cIdx]
    const oldEntry = db.pointsEntries[eIdx]
    const oldBalance = db.pointsEntries
      .filter((e) => e.clientId === clientId)
      .reduce((acc, e) => acc + e.delta, 0)

    const updatedEntries = db.pointsEntries.map((e) =>
      e.id === entryId ? { ...e, delta: signedDelta, note: note.trim() || e.note } : e
    )
    const newBalance = updatedEntries
      .filter((e) => e.clientId === clientId)
      .reduce((acc, e) => acc + e.delta, 0)

    const { nextLevel } = resolveLevelAfterPointsChange({
      currentLevel: client.level,
      newBalance,
      manualLevel: client.manualLevel,
      snapshot: db.settings?.current,
    })

    const nextLastSeenLevel =
      PRIVILEGE_LEVEL_RANK[client.lastSeenLevel] > PRIVILEGE_LEVEL_RANK[nextLevel]
        ? nextLevel
        : client.lastSeenLevel

    const nowIso = new Date().toISOString()
    const diffDelta = signedDelta - oldEntry.delta

    const activity: PrivilegeActivityRecord = {
      id: generateId('act'),
      clientId,
      clientName: `${client.firstName} ${client.lastName}`,
      memberNumber: client.memberNumber,
      level: nextLevel,
      actionType: 'points_edited',
      summary: `Entrée modifiée (${oldEntry.delta >= 0 ? '+' : ''}${oldEntry.delta} → ${signedDelta >= 0 ? '+' : ''}${signedDelta})`,
      detail: `Entrée de points modifiée : "${note.trim() || oldEntry.note}" · Solde : ${oldBalance} → ${newBalance} pts`,
      pointsDelta: diffDelta,
      oldBalance,
      newBalance,
      adminUsername,
      createdAt: nowIso,
    }

    if (hasLiveSupabase()) {
      await supabaseFetchJson(`privilege_points_entries?id=eq.${encodeURIComponent(entryId)}`, {
        method: 'PATCH',
        body: JSON.stringify({
          delta: signedDelta,
          note: note.trim() || oldEntry.note,
        }),
      })
      await supabaseFetchJson(`privilege_clients?id=eq.${encodeURIComponent(clientId)}`, {
        method: 'PATCH',
        body: JSON.stringify({
          level: nextLevel,
          last_seen_level: nextLastSeenLevel,
          updated_at: nowIso,
        }),
      })
      await supabaseFetchJson('privilege_activity_log', {
        method: 'POST',
        body: JSON.stringify({
          client_id: clientId,
          client_name: activity.clientName,
          member_number: activity.memberNumber,
          level: nextLevel,
          action_type: activity.actionType,
          summary: activity.summary,
          detail: activity.detail,
          points_delta: activity.pointsDelta,
          old_balance: activity.oldBalance,
          new_balance: activity.newBalance,
          admin_username: adminUsername,
          created_at: nowIso,
        }),
      })
    } else {
      db.clients[cIdx] = {
        ...client,
        level: nextLevel,
        lastSeenLevel: nextLastSeenLevel,
        updatedAt: nowIso,
      }
      db.pointsEntries = updatedEntries
      db.activityLog.unshift(activity)
      await writeLocalDatabase(db)
    }

    const detail = await getAdminClientDetail(clientId)
    if (!detail) throw new Error('Client introuvable')
    return detail
  })
}

export async function deletePointsEntry(params: {
  clientId: string
  entryId: string
  adminUsername: string
}): Promise<AdminClientDetail> {
  return runExclusive(async () => {
    const { clientId, entryId, adminUsername } = params

    const db = await loadAllData()
    const cIdx = db.clients.findIndex((c) => c.id === clientId)
    if (cIdx === -1) throw new Error('Client introuvable.')
    const entry = db.pointsEntries.find((e) => e.id === entryId && e.clientId === clientId)
    if (!entry) throw new Error('Entrée de points introuvable.')

    const client = db.clients[cIdx]
    const oldBalance = db.pointsEntries
      .filter((e) => e.clientId === clientId)
      .reduce((acc, e) => acc + e.delta, 0)

    const remaining = db.pointsEntries.filter((e) => e.id !== entryId)
    const newBalance = remaining
      .filter((e) => e.clientId === clientId)
      .reduce((acc, e) => acc + e.delta, 0)

    const { nextLevel } = resolveLevelAfterPointsChange({
      currentLevel: client.level,
      newBalance,
      manualLevel: client.manualLevel,
      snapshot: db.settings?.current,
    })

    const nextLastSeenLevel =
      PRIVILEGE_LEVEL_RANK[client.lastSeenLevel] > PRIVILEGE_LEVEL_RANK[nextLevel]
        ? nextLevel
        : client.lastSeenLevel

    const nowIso = new Date().toISOString()
    const activity: PrivilegeActivityRecord = {
      id: generateId('act'),
      clientId,
      clientName: `${client.firstName} ${client.lastName}`,
      memberNumber: client.memberNumber,
      level: nextLevel,
      actionType: 'points_deleted',
      summary: `Entrée supprimée (${entry.delta >= 0 ? '+' : ''}${entry.delta} pts)`,
      detail: `Suppression d'écriture : "${entry.note}" · Solde : ${oldBalance} → ${newBalance} pts`,
      pointsDelta: -entry.delta,
      oldBalance,
      newBalance,
      adminUsername,
      createdAt: nowIso,
    }

    if (hasLiveSupabase()) {
      await supabaseFetchJson(`privilege_points_entries?id=eq.${encodeURIComponent(entryId)}`, {
        method: 'DELETE',
      })
      await supabaseFetchJson(`privilege_clients?id=eq.${encodeURIComponent(clientId)}`, {
        method: 'PATCH',
        body: JSON.stringify({
          level: nextLevel,
          last_seen_level: nextLastSeenLevel,
          updated_at: nowIso,
        }),
      })
      await supabaseFetchJson('privilege_activity_log', {
        method: 'POST',
        body: JSON.stringify({
          client_id: clientId,
          client_name: activity.clientName,
          member_number: activity.memberNumber,
          level: nextLevel,
          action_type: activity.actionType,
          summary: activity.summary,
          detail: activity.detail,
          points_delta: activity.pointsDelta,
          old_balance: activity.oldBalance,
          new_balance: activity.newBalance,
          admin_username: adminUsername,
          created_at: nowIso,
        }),
      })
    } else {
      db.clients[cIdx] = {
        ...client,
        level: nextLevel,
        lastSeenLevel: nextLastSeenLevel,
        updatedAt: nowIso,
      }
      db.pointsEntries = remaining
      db.activityLog.unshift(activity)
      await writeLocalDatabase(db)
    }

    const detail = await getAdminClientDetail(clientId)
    if (!detail) throw new Error('Client introuvable')
    return detail
  })
}

export async function deleteClientRental(params: {
  clientId: string
  rentalId: string
  adminUsername: string
}): Promise<AdminClientDetail> {
  return runExclusive(async () => {
    const { clientId, rentalId, adminUsername } = params
    const db = await loadAllData()
    const cIdx = db.clients.findIndex((c) => c.id === clientId)
    if (cIdx === -1) throw new Error('Client introuvable.')

    const rental = db.rentals.find((r) => r.id === rentalId && r.clientId === clientId)
    if (!rental) throw new Error('Location introuvable.')

    const client = db.clients[cIdx]
    const linkedEntries = db.pointsEntries.filter(
      (e) => e.clientId === clientId && e.rentalId === rentalId
    )
    const oldBalance = db.pointsEntries
      .filter((e) => e.clientId === clientId)
      .reduce((acc, e) => acc + e.delta, 0)
    const removedPts = linkedEntries.reduce((acc, e) => acc + e.delta, 0)

    const remainingEntries = db.pointsEntries.filter(
      (e) => !(e.clientId === clientId && e.rentalId === rentalId)
    )
    const newBalance = oldBalance - removedPts

    const { nextLevel } = resolveLevelAfterPointsChange({
      currentLevel: client.level,
      newBalance,
      manualLevel: client.manualLevel,
      snapshot: db.settings?.current,
    })

    const nextLastSeenLevel =
      PRIVILEGE_LEVEL_RANK[client.lastSeenLevel] > PRIVILEGE_LEVEL_RANK[nextLevel]
        ? nextLevel
        : client.lastSeenLevel

    const nowIso = new Date().toISOString()
    const activity: PrivilegeActivityRecord = {
      id: generateId('act'),
      clientId,
      clientName: `${client.firstName} ${client.lastName}`,
      memberNumber: client.memberNumber,
      level: nextLevel,
      actionType: 'points_deleted',
      summary: removedPts !== 0 ? `Location retirée (-${removedPts} pts)` : 'Location retirée',
      detail: `Location supprimée : ${rental.carName} (${rental.startDate} → ${rental.endDate})${
        removedPts !== 0 ? ` · Solde : ${oldBalance} → ${newBalance} pts` : ''
      }`,
      pointsDelta: removedPts !== 0 ? -removedPts : null,
      oldBalance: removedPts !== 0 ? oldBalance : null,
      newBalance: removedPts !== 0 ? newBalance : null,
      adminUsername,
      createdAt: nowIso,
    }

    if (hasLiveSupabase()) {
      await supabaseFetchJson(`privilege_points_entries?rental_id=eq.${encodeURIComponent(rentalId)}`, {
        method: 'DELETE',
      })
      await supabaseFetchJson(`privilege_rentals?id=eq.${encodeURIComponent(rentalId)}`, {
        method: 'DELETE',
      })
      await supabaseFetchJson(`privilege_clients?id=eq.${encodeURIComponent(clientId)}`, {
        method: 'PATCH',
        body: JSON.stringify({
          level: nextLevel,
          last_seen_level: nextLastSeenLevel,
          updated_at: nowIso,
        }),
      })
      await supabaseFetchJson('privilege_activity_log', {
        method: 'POST',
        body: JSON.stringify({
          client_id: clientId,
          client_name: activity.clientName,
          member_number: activity.memberNumber,
          level: nextLevel,
          action_type: activity.actionType,
          summary: activity.summary,
          detail: activity.detail,
          points_delta: activity.pointsDelta,
          old_balance: activity.oldBalance,
          new_balance: activity.newBalance,
          admin_username: adminUsername,
          created_at: nowIso,
        }),
      })
    } else {
      db.clients[cIdx] = {
        ...client,
        level: nextLevel,
        lastSeenLevel: nextLastSeenLevel,
        updatedAt: nowIso,
      }
      db.rentals = db.rentals.filter((r) => r.id !== rentalId)
      db.pointsEntries = remainingEntries
      db.activityLog.unshift(activity)
      await writeLocalDatabase(db)
    }

    const detail = await getAdminClientDetail(clientId)
    if (!detail) throw new Error('Client introuvable')
    return detail
  })
}

export async function changeClientLevel(params: {
  clientId: string
  level: PrivilegeLevel
  adminUsername: string
}): Promise<AdminClientDetail> {
  return runExclusive(async () => {
    const { clientId, level, adminUsername } = params
    const db = await loadAllData()
    const idx = db.clients.findIndex((c) => c.id === clientId)
    if (idx === -1) throw new Error('Client introuvable.')

    const client = db.clients[idx]
    const balance = db.pointsEntries
      .filter((e) => e.clientId === clientId)
      .reduce((acc, e) => acc + e.delta, 0)
    const earned = thresholdLevelForPoints(balance, db.settings?.current)
    const manualLevel = PRIVILEGE_LEVEL_RANK[level] > PRIVILEGE_LEVEL_RANK[earned]
    const nextLastSeenLevel =
      PRIVILEGE_LEVEL_RANK[client.lastSeenLevel] > PRIVILEGE_LEVEL_RANK[level]
        ? level
        : client.lastSeenLevel
    const nowIso = new Date().toISOString()

    const activity: PrivilegeActivityRecord = {
      id: generateId('act'),
      clientId,
      clientName: `${client.firstName} ${client.lastName}`,
      memberNumber: client.memberNumber,
      level,
      actionType: 'level_changed_manual',
      summary: `a atteint ${PRIVILEGE_LEVELS[level].name}`,
      detail: `Changement manuel de carte : ${PRIVILEGE_LEVELS[client.level].name} → ${PRIVILEGE_LEVELS[level].name}`,
      pointsDelta: null,
      oldBalance: balance,
      newBalance: balance,
      adminUsername,
      createdAt: nowIso,
    }

    if (hasLiveSupabase()) {
      await supabaseFetchJson(`privilege_clients?id=eq.${encodeURIComponent(clientId)}`, {
        method: 'PATCH',
        body: JSON.stringify({
          level,
          last_seen_level: nextLastSeenLevel,
          manual_level: manualLevel,
          updated_at: nowIso,
        }),
      })
      await supabaseFetchJson('privilege_activity_log', {
        method: 'POST',
        body: JSON.stringify({
          client_id: clientId,
          client_name: activity.clientName,
          member_number: activity.memberNumber,
          level,
          action_type: activity.actionType,
          summary: activity.summary,
          detail: activity.detail,
          points_delta: null,
          old_balance: balance,
          new_balance: balance,
          admin_username: adminUsername,
          created_at: nowIso,
        }),
      })
    } else {
      db.clients[idx] = {
        ...client,
        level,
        lastSeenLevel: nextLastSeenLevel,
        manualLevel,
        updatedAt: nowIso,
      }
      db.activityLog.unshift(activity)
      await writeLocalDatabase(db)
    }

    const detail = await getAdminClientDetail(clientId)
    if (!detail) throw new Error('Client introuvable')
    return detail
  })
}

export async function resetClientPassword(params: {
  clientId: string
  newPassword: string
  adminUsername: string
}): Promise<void> {
  return runExclusive(async () => {
    const { clientId, newPassword, adminUsername } = params
    if (newPassword.length < 4) {
      throw new Error('Le nouveau mot de passe doit contenir au moins 4 caractères.')
    }

    const db = await loadAllData()
    const idx = db.clients.findIndex((c) => c.id === clientId)
    if (idx === -1) throw new Error('Client introuvable.')

    const client = db.clients[idx]
    const passwordHash = await hashPrivilegePassword(newPassword)
    const nowIso = new Date().toISOString()

    const activity: PrivilegeActivityRecord = {
      id: generateId('act'),
      clientId,
      clientName: `${client.firstName} ${client.lastName}`,
      memberNumber: client.memberNumber,
      level: client.level,
      actionType: 'password_reset',
      summary: 'Mot de passe modifié',
      detail: `Nouveau mot de passe généré pour ${client.memberNumber} (@${client.username})`,
      pointsDelta: null,
      oldBalance: null,
      newBalance: null,
      adminUsername,
      createdAt: nowIso,
    }

    if (hasLiveSupabase()) {
      await supabaseFetchJson(`privilege_clients?id=eq.${encodeURIComponent(clientId)}`, {
        method: 'PATCH',
        body: JSON.stringify({ password_hash: passwordHash, updated_at: nowIso }),
      })
      await supabaseFetchJson('privilege_activity_log', {
        method: 'POST',
        body: JSON.stringify({
          client_id: clientId,
          client_name: activity.clientName,
          member_number: activity.memberNumber,
          level: client.level,
          action_type: activity.actionType,
          summary: activity.summary,
          detail: activity.detail,
          admin_username: adminUsername,
          created_at: nowIso,
        }),
      })
    } else {
      db.clients[idx] = { ...client, passwordHash, updatedAt: nowIso }
      db.activityLog.unshift(activity)
      await writeLocalDatabase(db)
    }
  })
}

export async function deletePrivilegeClient(params: {
  clientId: string
  adminUsername: string
}): Promise<void> {
  return runExclusive(async () => {
    const { clientId, adminUsername } = params
    const db = await loadAllData()
    const client = db.clients.find((c) => c.id === clientId)
    if (!client) throw new Error('Client introuvable.')

    const nowIso = new Date().toISOString()
    const activity: PrivilegeActivityRecord = {
      id: generateId('act'),
      clientId: null,
      clientName: `${client.firstName} ${client.lastName}`,
      memberNumber: client.memberNumber,
      level: client.level,
      actionType: 'client_deleted',
      summary: 'Membre supprimé',
      detail: `Dossier membre ${client.memberNumber} (@${client.username}) supprimé`,
      pointsDelta: null,
      oldBalance: null,
      newBalance: null,
      adminUsername,
      createdAt: nowIso,
    }

    if (hasLiveSupabase()) {
      await supabaseFetchJson(`privilege_clients?id=eq.${encodeURIComponent(clientId)}`, {
        method: 'DELETE',
      })
      await supabaseFetchJson('privilege_activity_log', {
        method: 'POST',
        body: JSON.stringify({
          client_id: null,
          client_name: activity.clientName,
          member_number: activity.memberNumber,
          level: client.level,
          action_type: activity.actionType,
          summary: activity.summary,
          detail: activity.detail,
          admin_username: adminUsername,
          created_at: nowIso,
        }),
      })
    } else {
      db.clients = db.clients.filter((c) => c.id !== clientId)
      db.rentals = db.rentals.filter((r) => r.clientId !== clientId)
      db.pointsEntries = db.pointsEntries.filter((e) => e.clientId !== clientId)
      db.activityLog.unshift(activity)
      await writeLocalDatabase(db)
    }
  })
}

// -----------------------------------------------------------------------------
// Client Auth & Self-Scoped Reads (NEVER returns money / DA / others' data)
// -----------------------------------------------------------------------------

export async function findPrivilegeClientByUsername(
  username: string
): Promise<PrivilegeClientRecord | null> {
  const clean = username.toLowerCase().trim()
  if (hasLiveSupabase()) {
    const rows = await supabaseFetchJson(
      `privilege_clients?username=eq.${encodeURIComponent(clean)}&select=*&limit=1`
    )
    if (Array.isArray(rows) && rows.length > 0) {
      return mapClientFromRow(rows[0])
    }
    return null
  }
  const db = await readLocalDatabase()
  return db.clients.find((c) => c.username.toLowerCase() === clean) || null
}

export async function getClientSafeProfile(clientId: string): Promise<ClientSafeProfile | null> {
  const db = await loadAllData()
  const client = db.clients.find((c) => c.id === clientId)
  if (!client) return null

  const pointsEntries = db.pointsEntries.filter((e) => e.clientId === client.id)
  const pointsBalance = pointsEntries.reduce((acc, e) => acc + e.delta, 0)
  const activeSnapshot = normalizePrivilegeSnapshot(db.settings?.current)
  const progress = getLevelProgress(client.level, pointsBalance, activeSnapshot)

  const pointsByRental = new Map<string, number>()
  for (const e of pointsEntries) {
    if (e.rentalId) {
      pointsByRental.set(e.rentalId, (pointsByRental.get(e.rentalId) || 0) + e.delta)
    }
  }

  // IMPORTANT: Zero monetary fields (amount, totalSpent, pastSpending) included!
  const safeRentals: ClientSafeRentalView[] = db.rentals
    .filter((r) => r.clientId === client.id)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .map((r) => ({
      id: r.id,
      carName: r.carName,
      startDate: r.startDate,
      endDate: r.endDate,
      pointsEarned: pointsByRental.has(r.id) ? (pointsByRental.get(r.id) ?? null) : null,
      createdAt: r.createdAt,
    }))

  const levelUpPending =
    PRIVILEGE_LEVEL_RANK[client.level] > PRIVILEGE_LEVEL_RANK[client.lastSeenLevel]

  const initials =
    `${client.firstName.charAt(0)}${client.lastName.charAt(0)}`.toUpperCase() || 'IZ'

  return {
    id: client.id,
    firstName: client.firstName,
    lastName: client.lastName,
    fullName: `${client.firstName} ${client.lastName}`.trim(),
    initials,
    phone: client.phone,
    username: client.username,
    level: client.level,
    lastSeenLevel: client.lastSeenLevel,
    levelUpPending,
    levelUpFrom: levelUpPending ? client.lastSeenLevel : null,
    pointsBalance,
    rentalsCount: client.pastRentals + safeRentals.length,
    nextLevel: progress.nextLevel,
    nextThreshold: progress.nextThreshold,
    pointsToNext: progress.pointsToNext,
    progressPercent: progress.progressPercent,
    headlineStatus: progress.headlineStatus,
    googleReviewStatus: client.googleReviewStatus || 'none',
    googleReviewRating: client.googleReviewRating ?? null,
    googleReviewComment: client.googleReviewComment ?? null,
    googleReviewUpdatedAt: client.googleReviewUpdatedAt ?? null,
    rentals: safeRentals,
    programLevels: activeSnapshot,
  }
}

export async function acknowledgeClientLevelSeen(clientId: string): Promise<void> {
  return runExclusive(async () => {
    const db = await loadAllData()
    const idx = db.clients.findIndex((c) => c.id === clientId)
    if (idx === -1) return

    const client = db.clients[idx]
    if (client.lastSeenLevel === client.level) return

    if (hasLiveSupabase()) {
      await supabaseFetchJson(`privilege_clients?id=eq.${encodeURIComponent(clientId)}`, {
        method: 'PATCH',
        body: JSON.stringify({ last_seen_level: client.level }),
      })
    } else {
      db.clients[idx] = { ...client, lastSeenLevel: client.level }
      await writeLocalDatabase(db)
    }
  })
}

export async function updateClientSelfAccount(
  clientId: string,
  input: {
    username?: string
    currentPassword?: string
    newPassword?: string
  }
): Promise<{ profile: ClientSafeProfile; username: string }> {
  return runExclusive(async () => {
    const db = await loadAllData()
    const idx = db.clients.findIndex((c) => c.id === clientId)
    if (idx === -1) throw new Error('Compte introuvable.')

    const target = db.clients[idx]
    const wantsUsername = input.username !== undefined && input.username.trim().toLowerCase() !== target.username
    const wantsPassword = Boolean(input.newPassword && input.newPassword.length > 0)

    if (!wantsUsername && !wantsPassword) {
      throw new Error('Aucune modification détectée.')
    }

    let nextUsername = target.username
    if (wantsUsername) {
      const clean = input.username!.trim().toLowerCase()
      if (!/^[a-z0-9._-]{3,32}$/.test(clean)) {
        throw new Error(
          "L'identifiant doit contenir 3 à 32 caractères (lettres, chiffres, point, tiret)."
        )
      }
      if (db.clients.some((c) => c.id !== clientId && c.username.toLowerCase() === clean)) {
        throw new Error(`L'identifiant « ${clean} » est déjà utilisé.`)
      }
      nextUsername = clean
    }

    let nextPasswordHash = target.passwordHash
    if (wantsPassword) {
      if (!input.currentPassword) {
        throw new Error('Saisissez votre mot de passe actuel pour le modifier.')
      }
      const validCurrent = await verifyPrivilegePassword(
        input.currentPassword,
        target.passwordHash
      )
      if (!validCurrent) {
        throw new Error('Le mot de passe actuel est incorrect.')
      }
      if (input.newPassword!.length < 6) {
        throw new Error('Le nouveau mot de passe doit contenir au moins 6 caractères.')
      }
      nextPasswordHash = await hashPrivilegePassword(input.newPassword!)
    }

    const nowIso = new Date().toISOString()
    const summaryParts: string[] = []
    const detailParts: string[] = []
    if (wantsUsername) {
      summaryParts.push('Identifiant modifié')
      detailParts.push(`@${target.username} → @${nextUsername}`)
    }
    if (wantsPassword) {
      summaryParts.push('Mot de passe modifié')
      detailParts.push('Mot de passe mis à jour depuis l’espace client')
    }

    const updated: PrivilegeClientRecord = {
      ...target,
      username: nextUsername,
      passwordHash: nextPasswordHash,
      updatedAt: nowIso,
    }

    const activity: PrivilegeActivityRecord = {
      id: generateId('act'),
      clientId: updated.id,
      clientName: `${updated.firstName} ${updated.lastName}`.trim(),
      memberNumber: updated.memberNumber,
      level: updated.level,
      actionType: 'client_account_updated',
      summary: summaryParts.join(' · '),
      detail: `${detailParts.join(' · ')} (${updated.memberNumber})`,
      pointsDelta: null,
      oldBalance: null,
      newBalance: null,
      adminUsername: 'Client',
      createdAt: nowIso,
    }

    if (hasLiveSupabase()) {
      await supabaseFetchJson(`privilege_clients?id=eq.${encodeURIComponent(clientId)}`, {
        method: 'PATCH',
        body: JSON.stringify({
          username: updated.username,
          password_hash: updated.passwordHash,
          updated_at: nowIso,
        }),
      })
      await supabaseFetchJson('privilege_activity_log', {
        method: 'POST',
        body: JSON.stringify({
          client_id: activity.clientId,
          client_name: activity.clientName,
          member_number: activity.memberNumber,
          level: activity.level,
          action_type: activity.actionType,
          summary: activity.summary,
          detail: activity.detail,
          admin_username: activity.adminUsername,
          created_at: nowIso,
        }),
      })
    } else {
      db.clients[idx] = updated
      db.activityLog.unshift(activity)
      await writeLocalDatabase(db)
    }

    const profile = await getClientSafeProfile(clientId)
    if (!profile) throw new Error('Profil introuvable.')
    return { profile, username: nextUsername }
  })
}

export async function recordClientGoogleReview(
  clientId: string,
  input: {
    status: Exclude<GoogleReviewStatus, 'none'>
    rating: number
    comment?: string
  }
): Promise<ClientSafeProfile> {
  return runExclusive(async () => {
    const db = await loadAllData()
    const idx = db.clients.findIndex((c) => c.id === clientId)
    if (idx === -1) throw new Error('Compte introuvable.')

    const target = db.clients[idx]
    const safeRating = Math.max(1, Math.min(5, Math.round(Number(input.rating) || 5)))
    const safeComment = String(input.comment || '').trim().slice(0, 1000)
    const nowIso = new Date().toISOString()

    const updated: PrivilegeClientRecord = {
      ...target,
      googleReviewStatus: input.status,
      googleReviewRating: safeRating,
      googleReviewComment: safeComment || target.googleReviewComment || null,
      googleReviewUpdatedAt: nowIso,
      updatedAt: nowIso,
    }

    const summary =
      input.status === 'declared_published'
        ? `Avis Google déclaré publié (${safeRating}★)`
        : input.status === 'clicked'
          ? `Lien Avis Google ouvert (${safeRating}★)`
          : `Retour client envoyé (${safeRating}★)`

    const detail = safeComment
      ? `« ${safeComment.slice(0, 140)}${safeComment.length > 140 ? '…' : ''} » (${target.memberNumber})`
      : `Note ${safeRating}/5 sans commentaire (${target.memberNumber})`

    const activity: PrivilegeActivityRecord = {
      id: generateId('act'),
      clientId: updated.id,
      clientName: `${updated.firstName} ${updated.lastName}`.trim(),
      memberNumber: updated.memberNumber,
      level: updated.level,
      actionType: 'google_review',
      summary,
      detail,
      pointsDelta: null,
      oldBalance: null,
      newBalance: null,
      adminUsername: 'Client',
      createdAt: nowIso,
    }

    if (hasLiveSupabase()) {
      await supabaseFetchJson(`privilege_clients?id=eq.${encodeURIComponent(clientId)}`, {
        method: 'PATCH',
        body: JSON.stringify({
          google_review_status: updated.googleReviewStatus,
          google_review_rating: updated.googleReviewRating,
          google_review_comment: updated.googleReviewComment,
          google_review_updated_at: nowIso,
          updated_at: nowIso,
        }),
      })
      await supabaseFetchJson('privilege_activity_log', {
        method: 'POST',
        body: JSON.stringify({
          client_id: activity.clientId,
          client_name: activity.clientName,
          member_number: activity.memberNumber,
          level: activity.level,
          action_type: activity.actionType,
          summary: activity.summary,
          detail: activity.detail,
          admin_username: activity.adminUsername,
          created_at: nowIso,
        }),
      })
    } else {
      db.clients[idx] = updated
      db.activityLog.unshift(activity)
      await writeLocalDatabase(db)
    }

    const profile = await getClientSafeProfile(clientId)
    if (!profile) throw new Error('Profil introuvable.')
    return profile
  })
}

export async function getPrivilegeProgramSettings(): Promise<PrivilegeProgramSettings> {
  const db = await readLocalDatabase()
  const existing = db.settings
  if (existing && existing.current) {
    return {
      current: normalizePrivilegeSnapshot(existing.current),
      previous: existing.previous ? normalizePrivilegeSnapshot(existing.previous) : null,
      updatedAt: existing.updatedAt ?? null,
      updatedBy: existing.updatedBy ?? null,
    }
  }
  return {
    current: getDefaultPrivilegeSnapshot(),
    previous: null,
    updatedAt: null,
    updatedBy: null,
  }
}

export async function savePrivilegeProgramSettings(params: {
  nextSnapshot: PrivilegeLevelsSnapshot
  adminUsername: string
}): Promise<PrivilegeProgramSettings> {
  return runExclusive(async () => {
    const db = await readLocalDatabase()
    const prevCurrent = db.settings?.current
      ? normalizePrivilegeSnapshot(db.settings.current)
      : getDefaultPrivilegeSnapshot()
    const nextCurrent = normalizePrivilegeSnapshot(params.nextSnapshot)
    const nowIso = new Date().toISOString()

    const changed = JSON.stringify(prevCurrent) !== JSON.stringify(nextCurrent)
    const updated: PrivilegeProgramSettings = {
      current: nextCurrent,
      previous: changed ? prevCurrent : (db.settings?.previous ?? null),
      updatedAt: nowIso,
      updatedBy: params.adminUsername,
    }

    db.settings = updated
    await writeLocalDatabase(db)
    return updated
  })
}
