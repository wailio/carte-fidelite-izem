export type PrivilegeLevel = 'silver' | 'gold' | 'platinum'

export interface LevelHighlight {
  id: string
  label: string
  icon: 'coffee' | 'parking' | 'plane' | 'percent' | 'gauge' | 'sparkles' | 'fuel'
}

export interface ExclusiveNewBenefit {
  id: string
  label: string
  icon: 'percent' | 'gauge' | 'sparkles' | 'award' | 'fuel' | 'mapPin' | 'calendar' | 'shield' | 'coffee' | 'parking' | 'plane'
}

export interface LevelDefinition {
  id: PrivilegeLevel
  name: string
  upperName: string
  threshold: number
  nextLevel: PrivilegeLevel | null
  nextThreshold: number | null
  highlights: LevelHighlight[]
  benefits: string[]
  /** Full configured list (including hidden items) for admin settings UI */
  benefitItems?: PrivilegeBenefitItem[]
  /** Exclusively newly unlocked privileges when entering this level (excludes lower-tier basics) */
  exclusiveNewBenefits: ExclusiveNewBenefit[]
  // Visual palette derived from reference mockups
  colors: {
    donutHex: string
    badgeBg: string
    badgeText: string
    badgeBorder: string
    accentText: string
    haloRgba: string
    metallicGradient: string
    bannerGradient: string
    bannerFacet: string
    bannerBorder: string
    cardBackAccent: string
    clientFrameBg: string
    clientFrameBorder: string
    clientProgressBar: string
    rowWashGradient: string
  }
}

export const PRIVILEGE_LEVEL_ORDER: PrivilegeLevel[] = ['silver', 'gold', 'platinum']

export const PRIVILEGE_LEVEL_RANK: Record<PrivilegeLevel, number> = {
  silver: 0,
  gold: 1,
  platinum: 2,
}

export const PRIVILEGE_THRESHOLDS: Record<PrivilegeLevel, number> = {
  silver: 0,
  gold: 300,
  platinum: 500,
}

export interface PrivilegeBenefitItem {
  label: string
  visible: boolean
}

export interface PrivilegeLevelOverride {
  threshold: number
  /** Client-facing list of visible benefits (auto-derived from benefitItems where visible === true) */
  benefits: string[]
  /** Canonical admin list including visibility toggle state for each benefit */
  benefitItems?: PrivilegeBenefitItem[]
}

export type PrivilegeLevelsSnapshot = Record<PrivilegeLevel, PrivilegeLevelOverride>

export interface PrivilegeProgramSettings {
  current: PrivilegeLevelsSnapshot
  previous: PrivilegeLevelsSnapshot | null
  updatedAt: string | null
  updatedBy: string | null
}

export const PRIVILEGE_COMMON_BENEFITS: string[] = [
  'Boisson offerte',
  'Parking aéroport offert',
  'Siège bébé/enfant gratuit',
  "Livraison gratuite à l'aéroport d'Alger",
]

export const PRIVILEGE_CONTACT_NUMBERS: string[] = [
  '0549 78 29 99',
  '0774 03 09 43',
  '0782 89 09 93',
]

export const PRIVILEGE_GOOGLE_REVIEWS = {
  rating: '4,9',
  ratingNumeric: 4.9,
  verifiedCount: 89,
  reviewUrl: 'https://g.page/r/CW-bKP327GKPEBM/review',
}

export const PRIVILEGE_LEVELS: Record<PrivilegeLevel, LevelDefinition> = {
  silver: {
    id: 'silver',
    name: 'Silver',
    upperName: 'SILVER',
    threshold: 0,
    nextLevel: 'gold',
    nextThreshold: 300,
    highlights: [
      { id: 'mileage', label: '250 km/jour', icon: 'gauge' },
      { id: 'parking', label: 'Parking aéroport', icon: 'parking' },
      { id: 'delivery', label: 'Livraison aéroport', icon: 'plane' },
    ],
    benefits: [
      ...PRIVILEGE_COMMON_BENEFITS,
      'Assistance 24h/24',
      '250 km/jour',
      'Location minimum 3 jours',
    ],
    exclusiveNewBenefits: [
      { id: 's-mileage', label: '250 km/jour inclus', icon: 'gauge' },
      { id: 's-drink', label: 'Boisson offerte à l’accueil', icon: 'coffee' },
      { id: 's-parking', label: 'Parking aéroport offert', icon: 'parking' },
      { id: 's-delivery', label: "Livraison gratuite à l'aéroport d'Alger", icon: 'plane' },
    ],
    colors: {
      donutHex: '#8E98A6',
      badgeBg: '#F1F5F9',
      badgeText: '#334155',
      badgeBorder: '#CBD5E1',
      accentText: '#64748B',
      haloRgba: 'rgba(203, 213, 225, 0.34)',
      metallicGradient:
        'linear-gradient(135deg, #FFFFFF 0%, #D8DEE8 34%, #8892A0 70%, #EEF2F6 100%)',
      bannerGradient:
        'linear-gradient(125deg, #F6F7F9 0%, #E8EBEF 46%, #D2D8E0 100%)',
      bannerFacet: 'rgba(255, 255, 255, 0.55)',
      bannerBorder: 'rgba(148, 163, 184, 0.38)',
      cardBackAccent: '#CBD5E1',
      clientFrameBg:
        'linear-gradient(155deg, rgba(36, 40, 48, 0.98) 0%, rgba(19, 22, 27, 0.99) 100%)',
      clientFrameBorder: 'rgba(255, 255, 255, 0.08)',
      clientProgressBar:
        'linear-gradient(90deg, #94A3B8 0%, #E2E8F0 70%, #FFFFFF 100%)',
      rowWashGradient:
        'linear-gradient(90deg, rgba(142, 152, 166, 0.18) 0%, rgba(142, 152, 166, 0.06) 11%, rgba(255, 255, 255, 0) 24%)',
    },
  },
  gold: {
    id: 'gold',
    name: 'Gold',
    upperName: 'GOLD',
    threshold: 300,
    nextLevel: 'platinum',
    nextThreshold: 500,
    highlights: [
      { id: 'discount', label: '−5 %', icon: 'percent' },
      { id: 'mileage', label: '275 km/jour', icon: 'gauge' },
      { id: 'wash', label: 'Lavage offert', icon: 'sparkles' },
    ],
    benefits: [
      ...PRIVILEGE_COMMON_BENEFITS,
      'Assistance 24h/24',
      '−5 % sur les locations',
      '275 km/jour',
      'Lavage offert au retour (partenaire)',
      'Accès privilégié quand possible',
      'Location minimum 3 jours',
    ],
    exclusiveNewBenefits: [
      { id: 'g-discount', label: '−5 % sur toutes vos locations', icon: 'percent' },
      { id: 'g-mileage', label: '275 km/jour inclus', icon: 'gauge' },
      { id: 'g-wash', label: 'Lavage offert au retour', icon: 'sparkles' },
      { id: 'g-access', label: 'Accès privilégié selon disponibilité', icon: 'award' },
    ],
    colors: {
      donutHex: '#D1A654',
      badgeBg: '#FEF7E6',
      badgeText: '#926717',
      badgeBorder: '#EBD39D',
      accentText: '#B7882E',
      haloRgba: 'rgba(218, 179, 98, 0.38)',
      metallicGradient:
        'linear-gradient(135deg, #FBF0D3 0%, #DFBE7E 32%, #A67E39 68%, #F0D69A 100%)',
      bannerGradient:
        'linear-gradient(125deg, #FAF4E6 0%, #EFE1C1 48%, #DEC38A 100%)',
      bannerFacet: 'rgba(255, 251, 240, 0.56)',
      bannerBorder: 'rgba(209, 166, 84, 0.42)',
      cardBackAccent: '#DFBE7E',
      clientFrameBg:
        'linear-gradient(155deg, rgba(50, 40, 24, 0.98) 0%, rgba(25, 20, 12, 0.99) 100%)',
      clientFrameBorder: 'rgba(255, 255, 255, 0.08)',
      clientProgressBar:
        'linear-gradient(90deg, #B98E3F 0%, #E7C986 72%, #FFF3CE 100%)',
      rowWashGradient:
        'linear-gradient(90deg, rgba(209, 166, 84, 0.20) 0%, rgba(209, 166, 84, 0.07) 11%, rgba(255, 255, 255, 0) 24%)',
    },
  },
  platinum: {
    id: 'platinum',
    name: 'Platinum',
    upperName: 'PLATINUM',
    threshold: 500,
    nextLevel: null,
    nextThreshold: null,
    highlights: [
      { id: 'discount', label: '−7 %', icon: 'percent' },
      { id: 'mileage', label: '300 km/jour', icon: 'gauge' },
      { id: 'fuel', label: 'Plein offert', icon: 'fuel' },
    ],
    benefits: [
      ...PRIVILEGE_COMMON_BENEFITS,
      'Assistance VIP',
      '−7 % sur les locations',
      '300 km/jour',
      'Lavage à chaque retour',
      'Plein offert au retour',
      'Livraison et récupération partout dans Alger',
      'Location de 1 ou 2 jours autorisée',
      'Aucune pénalité de retard',
      'Traitement prioritaire',
    ],
    exclusiveNewBenefits: [
      { id: 'p-discount', label: '−7 % sur toutes vos locations', icon: 'percent' },
      { id: 'p-mileage', label: '300 km/jour inclus', icon: 'gauge' },
      { id: 'p-fuel', label: 'Plein et lavage offerts au retour', icon: 'fuel' },
      { id: 'p-algiers', label: 'Livraison & reprise dans tout Alger', icon: 'mapPin' },
      { id: 'p-short', label: 'Location courte 1 ou 2 jours autorisée', icon: 'calendar' },
      { id: 'p-vip', label: 'Zéro pénalité de retard · Traitement prioritaire', icon: 'shield' },
    ],
    colors: {
      donutHex: '#43A3B8',
      badgeBg: '#EBF8FB',
      badgeText: '#0A5E6C',
      badgeBorder: '#B3DFE8',
      accentText: '#0B7584',
      haloRgba: 'rgba(116, 218, 240, 0.44)',
      metallicGradient:
        'linear-gradient(135deg, #F5FDFF 0%, #AAE6F5 32%, #399CB2 68%, #DCF6FC 100%)',
      bannerGradient:
        'linear-gradient(125deg, #F0F9FB 0%, #D5EEF3 48%, #B2DDE7 100%)',
      bannerFacet: 'rgba(255, 255, 255, 0.58)',
      bannerBorder: 'rgba(67, 163, 184, 0.4)',
      cardBackAccent: '#A5D9E6',
      clientFrameBg:
        'linear-gradient(155deg, rgba(20, 44, 52, 0.98) 0%, rgba(12, 23, 28, 0.99) 100%)',
      clientFrameBorder: 'rgba(255, 255, 255, 0.08)',
      clientProgressBar:
        'linear-gradient(90deg, #2D8CA1 0%, #8FD6E6 74%, #E8FAFF 100%)',
      rowWashGradient:
        'linear-gradient(90deg, rgba(67, 163, 184, 0.19) 0%, rgba(67, 163, 184, 0.065) 11%, rgba(255, 255, 255, 0) 24%)',
    },
  },
}

export function getLevelBenefitItems(override?: Partial<PrivilegeLevelOverride> | null): PrivilegeBenefitItem[] {
  if (override?.benefitItems && Array.isArray(override.benefitItems)) {
    return override.benefitItems
      .map((item) => ({
        label: String(item?.label ?? '').trim(),
        visible: item?.visible !== false,
      }))
      .filter((item) => item.label.length > 0)
  }
  if (override?.benefits && Array.isArray(override.benefits)) {
    return override.benefits
      .map((label) => ({
        label: String(label ?? '').trim(),
        visible: true,
      }))
      .filter((item) => item.label.length > 0)
  }
  return []
}

function inferHighlightIcon(label: string): LevelHighlight['icon'] {
  const lower = label.toLowerCase()
  if (lower.includes('%') || lower.includes('remise') || lower.includes('réduction') || lower.includes('reduction')) return 'percent'
  if (lower.includes('km')) return 'gauge'
  if (lower.includes('lavage') || lower.includes('nettoyage') || lower.includes('vip')) return 'sparkles'
  if (lower.includes('plein') || lower.includes('carburant') || lower.includes('essence')) return 'fuel'
  if (lower.includes('parking')) return 'parking'
  if (lower.includes('aéroport') || lower.includes('aeroport') || lower.includes('livraison')) return 'plane'
  if (lower.includes('boisson') || lower.includes('café') || lower.includes('cafe')) return 'coffee'
  return 'sparkles'
}

function toCompactHighlightLabel(label: string): string {
  const lower = label.toLowerCase()
  const pctMatch = label.match(/[-−]?\s*\d+\s*%/)
  if (pctMatch) return pctMatch[0].replace('-', '−').replace(/\s+/g, ' ').trim()
  const kmMatch = label.match(/\d+\s*km\s*\/\s*jour/i)
  if (kmMatch) return kmMatch[0].replace(/\s*\/\s*/, '/').trim()
  if (lower.includes('lavage offert')) return 'Lavage offert'
  if (lower.includes('plein offert')) return 'Plein offert'
  if (lower.includes('parking aéroport') || lower.includes('parking aeroport')) return 'Parking aéroport'
  if (lower.includes('livraison') && (lower.includes('aéroport') || lower.includes('aeroport'))) return 'Livraison aéroport'
  if (lower.includes('boisson offerte')) return 'Boisson offerte'
  if (lower.includes('siège bébé') || lower.includes('siege bebe')) return 'Siège bébé gratuit'
  if (label.length <= 22) return label
  return label.slice(0, 20).trimEnd() + '…'
}

function matchesDefaultHighlight(highlight: LevelHighlight, benefitLabel: string): boolean {
  const lower = benefitLabel.toLowerCase()
  if (highlight.id === 'mileage') return lower.includes('km')
  if (highlight.id === 'parking') return lower.includes('parking')
  if (highlight.id === 'delivery') return lower.includes('livraison') && (lower.includes('aéroport') || lower.includes('aeroport'))
  if (highlight.id === 'discount') return lower.includes('%') || lower.includes('remise') || lower.includes('réduction')
  if (highlight.id === 'wash') return lower.includes('lavage')
  if (highlight.id === 'fuel') return lower.includes('plein') || lower.includes('carburant')
  return false
}

export function deriveLevelHighlights(
  level: PrivilegeLevel,
  visibleBenefits: string[]
): LevelHighlight[] {
  if (visibleBenefits.length === 0) return []
  const defaults = PRIVILEGE_LEVELS[level].highlights
  const usedBenefitIndexes = new Set<number>()
  const result: LevelHighlight[] = []

  // First pass: keep preferred default tile order whenever a matching visible benefit exists
  for (const h of defaults) {
    const matchIdx = visibleBenefits.findIndex(
      (b, idx) => !usedBenefitIndexes.has(idx) && matchesDefaultHighlight(h, b)
    )
    if (matchIdx !== -1) {
      usedBenefitIndexes.add(matchIdx)
      const matched = visibleBenefits[matchIdx]
      result.push({
        id: h.id,
        label: toCompactHighlightLabel(matched),
        icon: h.icon,
      })
    }
  }

  // Second pass: if fewer than 3 tiles matched (e.g. a default was turned OFF), fill from remaining visible benefits
  if (result.length < 3) {
    for (let i = 0; i < visibleBenefits.length && result.length < 3; i++) {
      if (usedBenefitIndexes.has(i)) continue
      const label = visibleBenefits[i]
      usedBenefitIndexes.add(i)
      result.push({
        id: `custom-${i}-${label.slice(0, 12).toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
        label: toCompactHighlightLabel(label),
        icon: inferHighlightIcon(label),
      })
    }
  }

  return result.slice(0, 3)
}

export function getDefaultPrivilegeSnapshot(): PrivilegeLevelsSnapshot {
  const build = (lvl: PrivilegeLevel): PrivilegeLevelOverride => {
    const benefits = [...PRIVILEGE_LEVELS[lvl].benefits]
    return {
      threshold: PRIVILEGE_LEVELS[lvl].threshold,
      benefits,
      benefitItems: benefits.map((label) => ({ label, visible: true })),
    }
  }
  return {
    silver: build('silver'),
    gold: build('gold'),
    platinum: build('platinum'),
  }
}

export function normalizePrivilegeSnapshot(
  raw?: Partial<Record<PrivilegeLevel, Partial<PrivilegeLevelOverride>>> | null
): PrivilegeLevelsSnapshot {
  const defaults = getDefaultPrivilegeSnapshot()
  if (!raw) return defaults

  const parseOverride = (
    rawTier: Partial<PrivilegeLevelOverride> | undefined,
    fallback: PrivilegeLevelOverride,
    threshold: number
  ): PrivilegeLevelOverride => {
    let benefitItems: PrivilegeBenefitItem[]

    if (rawTier?.benefitItems && Array.isArray(rawTier.benefitItems)) {
      const cleaned = rawTier.benefitItems
        .map((item) => ({
          label: String(item?.label ?? '').trim(),
          visible: item?.visible !== false,
        }))
        .filter((item) => item.label.length > 0)
      benefitItems = cleaned.length > 0 ? cleaned : fallback.benefitItems ?? fallback.benefits.map((label) => ({ label, visible: true }))
    } else if (rawTier?.benefits && Array.isArray(rawTier.benefits)) {
      const cleaned = rawTier.benefits
        .map((item) => String(item ?? '').trim())
        .filter((item) => item.length > 0)
      const list = cleaned.length > 0 ? cleaned : fallback.benefits
      benefitItems = list.map((label) => ({ label, visible: true }))
    } else {
      benefitItems = (fallback.benefitItems ?? fallback.benefits.map((label) => ({ label, visible: true }))).map(
        (item) => ({ ...item })
      )
    }

    const visibleBenefits = benefitItems.filter((i) => i.visible).map((i) => i.label)
    return {
      threshold,
      benefits: visibleBenefits,
      benefitItems,
    }
  }

  const silverThreshold = Math.max(
    0,
    Math.round(Number(raw.silver?.threshold ?? defaults.silver.threshold) || 0)
  )
  const goldThreshold = Math.max(
    silverThreshold + 1,
    Math.round(Number(raw.gold?.threshold ?? defaults.gold.threshold) || defaults.gold.threshold)
  )
  const platinumThreshold = Math.max(
    goldThreshold + 1,
    Math.round(Number(raw.platinum?.threshold ?? defaults.platinum.threshold) || defaults.platinum.threshold)
  )

  return {
    silver: parseOverride(raw.silver, defaults.silver, silverThreshold),
    gold: parseOverride(raw.gold, defaults.gold, goldThreshold),
    platinum: parseOverride(raw.platinum, defaults.platinum, platinumThreshold),
  }
}

export function resolvePrivilegeLevels(
  snapshot?: PrivilegeLevelsSnapshot | null
): Record<PrivilegeLevel, LevelDefinition> {
  if (!snapshot) return PRIVILEGE_LEVELS
  const norm = normalizePrivilegeSnapshot(snapshot)
  return {
    silver: {
      ...PRIVILEGE_LEVELS.silver,
      threshold: norm.silver.threshold,
      nextThreshold: norm.gold.threshold,
      benefits: norm.silver.benefits,
      benefitItems: norm.silver.benefitItems,
      highlights: deriveLevelHighlights('silver', norm.silver.benefits),
    },
    gold: {
      ...PRIVILEGE_LEVELS.gold,
      threshold: norm.gold.threshold,
      nextThreshold: norm.platinum.threshold,
      benefits: norm.gold.benefits,
      benefitItems: norm.gold.benefitItems,
      highlights: deriveLevelHighlights('gold', norm.gold.benefits),
    },
    platinum: {
      ...PRIVILEGE_LEVELS.platinum,
      threshold: norm.platinum.threshold,
      nextThreshold: null,
      benefits: norm.platinum.benefits,
      benefitItems: norm.platinum.benefitItems,
      highlights: deriveLevelHighlights('platinum', norm.platinum.benefits),
    },
  }
}

export function isPrivilegeLevel(value: unknown): value is PrivilegeLevel {
  return value === 'silver' || value === 'gold' || value === 'platinum'
}

export function thresholdLevelForPoints(
  pointsBalance: number,
  snapshot?: PrivilegeLevelsSnapshot | null
): PrivilegeLevel {
  const levels = resolvePrivilegeLevels(snapshot)
  if (pointsBalance >= levels.platinum.threshold) return 'platinum'
  if (pointsBalance >= levels.gold.threshold) return 'gold'
  return 'silver'
}

export function resolveLevelAfterPointsChange(params: {
  currentLevel: PrivilegeLevel
  newBalance: number
  manualLevel?: boolean
  snapshot?: PrivilegeLevelsSnapshot | null
}): { nextLevel: PrivilegeLevel; autoChanged: boolean; direction: 'up' | 'down' | 'none' } {
  const { currentLevel, newBalance, manualLevel = false, snapshot } = params
  const earned = thresholdLevelForPoints(newBalance, snapshot)
  const currentRank = PRIVILEGE_LEVEL_RANK[currentLevel]
  const earnedRank = PRIVILEGE_LEVEL_RANK[earned]

  // Automatic upgrade whenever threshold is reached
  if (earnedRank > currentRank) {
    return { nextLevel: earned, autoChanged: true, direction: 'up' }
  }

  // Only adjust down automatically if client was not manually assigned a higher tier
  if (!manualLevel && earnedRank < currentRank) {
    return { nextLevel: earned, autoChanged: true, direction: 'down' }
  }

  return { nextLevel: currentLevel, autoChanged: false, direction: 'none' }
}

export function getLevelProgress(
  level: PrivilegeLevel,
  pointsBalance: number,
  snapshot?: PrivilegeLevelsSnapshot | null
): {
  nextLevel: PrivilegeLevel | null
  nextThreshold: number | null
  pointsToNext: number
  progressPercent: number
  nearUpgrade: boolean
  readyForNext: boolean
  headlineStatus: string
} {
  const safePts = Math.max(0, pointsBalance)
  const levels = resolvePrivilegeLevels(snapshot)
  if (level === 'platinum') {
    return {
      nextLevel: null,
      nextThreshold: null,
      pointsToNext: 0,
      progressPercent: 100,
      nearUpgrade: false,
      readyForNext: false,
      headlineStatus: 'Niveau maximum · Cumul illimité',
    }
  }

  const nextLevel = level === 'silver' ? 'gold' : 'platinum'
  const nextThreshold = level === 'silver' ? levels.gold.threshold : levels.platinum.threshold
  const remaining = Math.max(0, nextThreshold - safePts)
  const pct = Math.max(0, Math.min(100, Math.round((safePts / nextThreshold) * 100)))
  const readyForNext = safePts >= nextThreshold
  const nearUpgrade = !readyForNext && remaining > 0 && remaining <= 50

  return {
    nextLevel,
    nextThreshold,
    pointsToNext: remaining,
    progressPercent: pct,
    nearUpgrade,
    readyForNext,
    headlineStatus: readyForNext
      ? `${safePts} points atteints`
      : `Plus que ${remaining} points avant ${levels[nextLevel].name}`,
  }
}

export function formatPhoneWhatsApp(phone: string): string {
  let clean = (phone || '').replace(/[^0-9]/g, '')
  if (clean.startsWith('0')) clean = '213' + clean.slice(1)
  else if (!clean.startsWith('213') && clean.length === 9) clean = '213' + clean
  return clean
}

export function formatPhoneTel(phone: string): string {
  return `tel:${formatPhoneWhatsApp(phone).replace(/^213/, '+213')}`
}
