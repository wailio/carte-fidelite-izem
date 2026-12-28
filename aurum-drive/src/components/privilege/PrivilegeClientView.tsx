'use client'

import React, { useCallback, useEffect, useState } from 'react'
import dynamic from 'next/dynamic'
import {
  Award,
  BadgePercent,
  Calendar,
  Car,
  Check,
  ChevronRight,
  Coffee,
  Eye,
  EyeOff,
  Fuel,
  Gauge,
  Lock,
  LogOut,
  MessageCircle,
  Pencil,
  Phone,
  Plane,
  Sparkles,
  SquareParking,
  Star,
  User,
  X,
} from 'lucide-react'
import {
  LevelHighlight,
  PRIVILEGE_CONTACT_NUMBERS,
  PRIVILEGE_GOOGLE_REVIEWS,
  PRIVILEGE_LEVELS,
  PrivilegeLevel,
  formatPhoneTel,
  formatPhoneWhatsApp,
} from '@/lib/privilege-config'
import type { ClientSafeProfile } from '@/lib/privilege-repo'
import { MetallicLionEmblem, PrivilegeCard } from '@/components/privilege/PrivilegeCard'

const PrivilegeCardIntro = dynamic(
  () => import('@/components/privilege/PrivilegeCardIntro').then((m) => m.PrivilegeCardIntro),
  { ssr: false }
)

const MOCKUP_PROFILES: Record<PrivilegeLevel, ClientSafeProfile> = {
  silver: {
    id: 'demo-silver',
    memberNumber: 'IZM-005',
    firstName: 'Nassim',
    lastName: 'Kaci',
    fullName: 'Nassim Kaci',
    initials: 'NK',
    level: 'silver',
    lastSeenLevel: 'silver',
    levelUpPending: false,
    levelUpFrom: null,
    pointsBalance: 120,
    nextLevel: 'gold',
    nextThreshold: 300,
    pointsToNext: 180,
    progressPercent: 40,
    headlineStatus: 'Plus que 180 points avant Gold',
    rentals: [
      {
        id: 'demo-r1',
        carName: 'Kia Sonet Crossover',
        startDate: '2026-11-12',
        endDate: '2026-11-16',
        pointsEarned: 60,
        createdAt: '2026-11-16T18:00:00Z',
      },
      {
        id: 'demo-r2',
        carName: 'MG 5 Berline',
        startDate: '2026-09-02',
        endDate: '2026-09-05',
        pointsEarned: 45,
        createdAt: '2026-09-05T14:00:00Z',
      },
    ],
  },
  gold: {
    id: 'demo-gold',
    memberNumber: 'IZM-001',
    firstName: 'Karim',
    lastName: 'Benali',
    fullName: 'Karim Benali',
    initials: 'KB',
    level: 'gold',
    lastSeenLevel: 'gold',
    levelUpPending: false,
    levelUpFrom: null,
    pointsBalance: 385,
    nextLevel: 'platinum',
    nextThreshold: 500,
    pointsToNext: 115,
    progressPercent: 77,
    headlineStatus: 'Plus que 115 points avant Platinum',
    rentals: [
      {
        id: 'demo-r3',
        carName: 'Volkswagen T-Cross',
        startDate: '2026-12-08',
        endDate: '2026-12-13',
        pointsEarned: 120,
        createdAt: '2026-12-13T18:00:00Z',
      },
      {
        id: 'demo-r4',
        carName: 'Audi A3 Sportback',
        startDate: '2026-10-18',
        endDate: '2026-10-24',
        pointsEarned: 85,
        createdAt: '2026-10-24T18:00:00Z',
      },
    ],
  },
  platinum: {
    id: 'demo-platinum',
    memberNumber: 'IZM-002',
    firstName: 'Amina',
    lastName: 'Dahmani',
    fullName: 'Amina Dahmani',
    initials: 'AD',
    level: 'platinum',
    lastSeenLevel: 'platinum',
    levelUpPending: false,
    levelUpFrom: null,
    pointsBalance: 620,
    nextLevel: null,
    nextThreshold: null,
    pointsToNext: 0,
    progressPercent: 100,
    headlineStatus: 'Niveau maximum',
    rentals: [
      {
        id: 'demo-r5',
        carName: 'Audi A3 Sportback',
        startDate: '2026-12-02',
        endDate: '2026-12-09',
        pointsEarned: 140,
        createdAt: '2026-12-09T18:00:00Z',
      },
      {
        id: 'demo-r6',
        carName: 'Geely Coolray Sport',
        startDate: '2026-09-14',
        endDate: '2026-09-19',
        pointsEarned: 100,
        createdAt: '2026-09-19T18:00:00Z',
      },
    ],
  },
}

function formatRentalDateRangeFr(start: string, end: string): string {
  const fmt = (iso: string) => {
    const d = new Date(iso + 'T12:00:00')
    if (Number.isNaN(d.getTime())) return iso
    return d.toLocaleDateString('fr-FR', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    })
  }
  return `${fmt(start)} — ${fmt(end)}`
}

function HighlightTileIcon({
  icon,
  color,
}: {
  icon: LevelHighlight['icon']
  color: string
}) {
  const props = { className: 'w-5 h-5', strokeWidth: 1.75, style: { color } }
  switch (icon) {
    case 'coffee':
      return <Coffee {...props} />
    case 'parking':
      return <SquareParking {...props} />
    case 'plane':
      return <Plane {...props} />
    case 'percent':
      return <BadgePercent {...props} />
    case 'gauge':
      return <Gauge {...props} />
    case 'sparkles':
      return <Sparkles {...props} />
    case 'fuel':
      return <Fuel {...props} />
  }
}

function GoogleLogoSvg() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
      />
    </svg>
  )
}

function IosSheetWrapper({
  open,
  onClose,
  title,
  contained = false,
  children,
}: {
  open: boolean
  onClose: () => void
  title: string
  contained?: boolean
  children: React.ReactNode
}) {
  useEffect(() => {
    if (!open || contained) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, contained, onClose])

  if (!open) return null

  return (
    <div
      className={`${
        contained ? 'absolute' : 'fixed'
      } inset-0 z-40 flex items-end justify-center bg-black/45 backdrop-blur-[2px]`}
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={onClose}
    >
      <div
        className="w-full max-w-[430px] bg-white rounded-t-[26px] shadow-2xl border-t border-black/[0.06] overflow-hidden max-h-[82%] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="pt-2.5 pb-1 flex justify-center">
          <span className="w-10 h-1 rounded-full bg-black/15" />
        </div>
        <div className="px-5 py-2.5 flex items-center justify-between border-b border-black/[0.06]">
          <h3 className="text-[16px] font-bold text-[#111827] tracking-tight">
            {title}
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer"
            className="w-8 h-8 rounded-full bg-[#F3F4F6] hover:bg-[#E5E7EB] flex items-center justify-center text-[#111827] cursor-pointer transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-5 overflow-y-auto">{children}</div>
      </div>
    </div>
  )
}

function BlendedCardsHero({ reducedMotion }: { reducedMotion: boolean }) {
  const [entered, setEntered] = useState(reducedMotion)
  const [hoveredLevel, setHoveredLevel] = useState<PrivilegeLevel | null>(null)
  const [fanPointer, setFanPointer] = useState({ nx: 0, ny: 0, sx: 50, sy: 50, active: false })

  useEffect(() => {
    if (reducedMotion) {
      setEntered(true)
      return
    }
    const raf = requestAnimationFrame(() => {
      requestAnimationFrame(() => setEntered(true))
    })
    return () => cancelAnimationFrame(raf)
  }, [reducedMotion])

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (reducedMotion || e.pointerType === 'touch') return
    const rect = e.currentTarget.getBoundingClientRect()
    const px = ((e.clientX - rect.left) / rect.width) * 100
    const py = ((e.clientY - rect.top) / rect.height) * 100
    setFanPointer({
      nx: Math.max(-1, Math.min(1, (px - 50) / 50)),
      ny: Math.max(-1, Math.min(1, (py - 50) / 50)),
      sx: Math.round(px),
      sy: Math.round(py),
      active: true,
    })
  }

  const resetPointer = () => {
    setHoveredLevel(null)
    setFanPointer({ nx: 0, ny: 0, sx: 50, sy: 50, active: false })
  }

  const cards: Array<{
    level: PrivilegeLevel
    baseX: number
    baseY: number
    baseRot: number
    depth: number
    zBase: number
    sizeClass: string
    delayMs: number
    overlapClass: string
  }> = [
    {
      level: 'silver',
      baseX: 0,
      baseY: 7,
      baseRot: -11,
      depth: 0.85,
      zBase: 10,
      sizeClass: 'w-[94px] sm:w-[106px]',
      delayMs: 0,
      overlapClass: '-mr-5 sm:-mr-6',
    },
    {
      level: 'gold',
      baseX: 0,
      baseY: -6,
      baseRot: -2,
      depth: 1.15,
      zBase: 30,
      sizeClass: 'w-[108px] sm:w-[120px]',
      delayMs: 75,
      overlapClass: '',
    },
    {
      level: 'platinum',
      baseX: 0,
      baseY: 10,
      baseRot: 9,
      depth: 0.92,
      zBase: 20,
      sizeClass: 'w-[94px] sm:w-[106px]',
      delayMs: 150,
      overlapClass: '-ml-5 sm:-ml-6',
    },
  ]

  return (
    <div
      onPointerMove={handlePointerMove}
      onPointerLeave={resetPointer}
      className="relative flex items-center justify-center pt-3 pb-7 px-4 select-none"
      style={{ perspective: 1000 }}
      aria-label="Cartes IZEM MOTORS Silver, Gold et Platinum"
    >
      {/* Ambient studio surface reflections & grounded contact shadow (matching reference) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-4 bottom-2 h-12"
        style={{
          background:
            'radial-gradient(ellipse 36% 65% at 50% 48%, rgba(212, 168, 83, 0.24) 0%, transparent 74%), radial-gradient(ellipse 26% 52% at 22% 58%, rgba(100, 116, 139, 0.14) 0%, transparent 74%), radial-gradient(ellipse 28% 54% at 78% 60%, rgba(56, 189, 248, 0.16) 0%, transparent 74%)',
          filter: 'blur(9px)',
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 -translate-x-1/2 bottom-3.5 w-[238px] sm:w-[270px] h-5 rounded-full"
        style={{
          background:
            'radial-gradient(ellipse at center, rgba(15, 23, 42, 0.24) 0%, rgba(15, 23, 42, 0.08) 54%, transparent 78%)',
          filter: 'blur(6px)',
        }}
      />

      <div className="relative z-10 flex items-center justify-center">
        {cards.map((c) => {
          const isHovered = hoveredLevel === c.level
          const rx = fanPointer.active ? -fanPointer.ny * 8.5 * c.depth : 0
          const ry = fanPointer.active ? fanPointer.nx * 10.5 * c.depth : 0
          const spreadX =
            fanPointer.active && c.level === 'silver'
              ? -5
              : fanPointer.active && c.level === 'platinum'
                ? 5
                : 0
          const liftY = isHovered ? -7 : 0
          const scale = isHovered ? 1.045 : 1

          const restingTransform = `translate3d(${c.baseX + spreadX}px, ${c.baseY + liftY}px, 0) rotateX(${rx}deg) rotateY(${ry}deg) rotate(${
            c.baseRot + (fanPointer.active ? fanPointer.nx * 1.8 : 0)
          }deg) scale(${scale})`
          const enterTransform = `translate3d(56px, ${c.baseY}px, 0) rotate(${c.baseRot + 6}deg) scale(0.95)`

          return (
            <div
              key={c.level}
              onPointerEnter={(e) => {
                if (!reducedMotion && e.pointerType !== 'touch') {
                  setHoveredLevel(c.level)
                }
              }}
              className={`relative ${c.sizeClass} ${c.overlapClass} shrink-0`}
              style={{
                zIndex: isHovered ? 40 : c.zBase,
                opacity: entered ? 1 : 0,
                transform: entered ? restingTransform : enterTransform,
                transition: reducedMotion
                  ? 'none'
                  : fanPointer.active
                    ? 'transform 180ms cubic-bezier(0.22, 1, 0.36, 1), opacity 320ms ease-out'
                    : 'transform 560ms cubic-bezier(0.22, 1, 0.36, 1), opacity 420ms ease-out',
                transitionDelay:
                  !fanPointer.active && entered && !reducedMotion
                    ? `${c.delayMs}ms`
                    : '0ms',
                willChange: 'transform, opacity',
                filter: isHovered
                  ? 'drop-shadow(0 18px 20px rgba(10, 14, 22, 0.24))'
                  : 'drop-shadow(0 12px 14px rgba(10, 14, 22, 0.14))',
              }}
            >
              <PrivilegeCard
                level={c.level}
                variant="showcase"
                sheenX={fanPointer.sx}
                sheenY={fanPointer.sy}
              />
            </div>
          )
        })}
      </div>
    </div>
  )
}

function PrivilegeLoginScreen({
  isMockup = false,
  reducedMotion = false,
  onMockupContinue,
  onLoginSuccess,
}: {
  isMockup?: boolean
  reducedMotion?: boolean
  onMockupContinue?: () => void
  onLoginSuccess?: (profile: ClientSafeProfile) => void
}) {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [showPass, setShowPass] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (isMockup) {
      onMockupContinue?.()
      return
    }
    if (!username.trim() || !password) {
      setErrorMsg('Saisissez votre identifiant et votre mot de passe.')
      return
    }

    setSubmitting(true)
    setErrorMsg('')
    try {
      const res = await fetch('/api/privilege/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: username.trim(),
          password,
        }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        setErrorMsg(data.error || 'Identifiants incorrects.')
        return
      }
      if (data.profile) {
        onLoginSuccess?.(data.profile as ClientSafeProfile)
      }
    } catch {
      setErrorMsg('Connexion impossible. Vérifiez votre réseau et réessayez.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div
      className={`bg-[#F5F5F7] flex flex-col justify-center px-4 overflow-x-hidden ${
        isMockup ? 'min-h-full py-5' : 'min-h-[100dvh] py-10'
      }`}
    >
      <div className="w-full max-w-[390px] mx-auto my-auto">
        {/* Blended Silver · Gold · Platinum Cards sliding smoothly from right */}
        <div className="flex flex-col items-center text-center mb-5">
          <BlendedCardsHero reducedMotion={reducedMotion} />
          <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#6B7280] mt-1">
            IZEM MOTORS · Aéroport d&apos;Alger
          </p>
          <h1 className="text-[23px] font-extrabold text-[#1D1D1F] tracking-tight mt-1">
            Espace Privilège
          </h1>
          <p className="text-[12px] font-medium text-[#6B7280] mt-1">
            Silver · Gold · Platinum
          </p>
        </div>

        {/* Apple / iOS Login Card matching /admin/login */}
        <form
          onSubmit={handleSubmit}
          className="bg-white rounded-[24px] p-5 sm:p-6 shadow-[0_8px_32px_rgba(0,0,0,0.06)] border border-black/[0.05] space-y-4"
        >
          <div>
            <label
              htmlFor="priv-username"
              className="block text-[12px] font-semibold text-[#374151] mb-1.5"
            >
              Identifiant client
            </label>
            <div className="relative">
              <User className="w-4 h-4 text-[#9CA3AF] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="priv-username"
                name="username"
                type="text"
                autoComplete="username"
                autoCapitalize="none"
                autoCorrect="off"
                placeholder="Ex : nassim.kaci"
                value={isMockup ? 'nassim.kaci' : username}
                readOnly={isMockup}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full h-11 pl-10 pr-3.5 rounded-[12px] bg-[#F5F5F7] border border-transparent focus:border-[#0B7584] focus:bg-white text-[14px] text-[#111827] placeholder:text-[#9CA3AF] outline-none transition-colors"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="priv-password"
              className="block text-[12px] font-semibold text-[#374151] mb-1.5"
            >
              Mot de passe
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-[#9CA3AF] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="priv-password"
                name="password"
                type={showPass ? 'text' : 'password'}
                autoComplete="current-password"
                placeholder="Votre mot de passe"
                value={isMockup ? '••••••••' : password}
                readOnly={isMockup}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full h-11 pl-10 pr-10 rounded-[12px] bg-[#F5F5F7] border border-transparent focus:border-[#0B7584] focus:bg-white text-[14px] text-[#111827] placeholder:text-[#9CA3AF] outline-none transition-colors"
              />
              <button
                type="button"
                onClick={() => setShowPass((v) => !v)}
                aria-label={showPass ? 'Masquer' : 'Afficher'}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 w-7 h-7 rounded-lg flex items-center justify-center text-[#6B7280] hover:text-[#111827] cursor-pointer"
              >
                {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {errorMsg && (
            <div
              role="alert"
              className="rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-[12.5px] font-medium text-red-700"
            >
              {errorMsg}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full h-11 rounded-[12px] bg-[#111827] hover:bg-[#1F2937] text-white text-[14px] font-semibold tracking-tight flex items-center justify-center gap-2 cursor-pointer active:scale-[0.98] transition-transform disabled:opacity-60"
          >
            {submitting ? 'Connexion…' : isMockup ? 'Accéder à l’aperçu' : 'Accéder à ma carte'}
          </button>
        </form>

        <p className="text-center text-[11.5px] text-[#6B7280] mt-5 leading-relaxed px-4">
          Connexion mémorisée automatiquement · Tout nouveau membre démarre en Silver.
        </p>
      </div>
    </div>
  )
}

export interface PrivilegeClientViewProps {
  /** Initial level from ?niveau= used ONLY for theming login / preview */
  initialThemeLevel?: PrivilegeLevel
  /** When true, renders non-network interactive demo inside iPhone chassis */
  isMockup?: boolean
  /** Mockup screen override ('home' | 'login') */
  mockupScreen?: 'home' | 'login'
  /** Callback when mockup switches internal screen */
  onMockupScreenChange?: (screen: 'home' | 'login') => void
  /** Optional trigger called when authenticated client lands on home or clicks to replay 3D card */
  onReplayCardIntro?: (profile: ClientSafeProfile) => void
  /** Preloaded profile override (used in Step 5 level-up & intro wrapper) */
  externalProfile?: ClientSafeProfile | null
  onExternalLogout?: () => void
  /** Server-resolved initial session so /privilege opens with zero loading spinner */
  initialProfile?: ClientSafeProfile | null
  initialChecked?: boolean
}

export function PrivilegeClientView({
  initialThemeLevel = 'gold',
  isMockup = false,
  mockupScreen = 'home',
  onMockupScreenChange,
  onReplayCardIntro,
  externalProfile,
  onExternalLogout,
  initialProfile = null,
  initialChecked = false,
}: PrivilegeClientViewProps) {
  const [liveProfile, setLiveProfile] = useState<ClientSafeProfile | null>(initialProfile)
  const [checkingAuth, setCheckingAuth] = useState(
    !isMockup && externalProfile === undefined && !initialChecked
  )
  const [introMode, setIntroMode] = useState<'intro' | 'replay' | 'level-up' | null>(null)
  const [reducedMotion, setReducedMotion] = useState(false)

  useEffect(() => {
    if (typeof window === 'undefined') return
    setReducedMotion(window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  }, [])

  // Bottom sheets state
  const [sheetBenefits, setSheetBenefits] = useState(false)
  const [sheetRentals, setSheetRentals] = useState(false)
  const [sheetReview, setSheetReview] = useState(false)
  const [sheetAssistance, setSheetAssistance] = useState(false)

  // Review flow state (matching CustomerAppView.tsx)
  const [selectedStar, setSelectedStar] = useState<number>(0)
  const [reviewComment, setReviewComment] = useState('')
  const [reviewSubmitted, setReviewSubmitted] = useState(false)

  const checkSession = useCallback(async () => {
    if (isMockup || externalProfile !== undefined || initialChecked) return
    setCheckingAuth(true)
    try {
      const res = await fetch('/api/privilege/me', { cache: 'no-store' })
      if (res.ok) {
        const data = await res.json()
        setLiveProfile((data.profile as ClientSafeProfile) ?? null)
      } else {
        setLiveProfile(null)
      }
    } catch {
      setLiveProfile(null)
    } finally {
      setCheckingAuth(false)
    }
  }, [isMockup, externalProfile, initialChecked])

  useEffect(() => {
    checkSession()
  }, [checkSession])

  const activeProfile: ClientSafeProfile | null = isMockup
    ? mockupScreen === 'login'
      ? null
      : MOCKUP_PROFILES[initialThemeLevel]
    : externalProfile !== undefined
      ? externalProfile
      : liveProfile

  // Launch Level-Up sequence or Once-Per-Session 3D Card Intro automatically in live mode
  useEffect(() => {
    if (isMockup || !activeProfile || typeof window === 'undefined') return

    const seenKey = `izem_priv_intro_seen_${activeProfile.id}_${activeProfile.level}`
    if (activeProfile.levelUpPending && activeProfile.levelUpFrom) {
      sessionStorage.setItem(seenKey, '1')
      setIntroMode('level-up')
      return
    }

    if (sessionStorage.getItem(seenKey) !== '1') {
      sessionStorage.setItem(seenKey, '1')
      setIntroMode('intro')
    }
  }, [isMockup, activeProfile?.id, activeProfile?.level, activeProfile?.levelUpPending])

  const handleAcknowledgeLevel = useCallback(async () => {
    try {
      await fetch('/api/privilege/ack-level', { method: 'POST' })
    } catch {
      // keep silent; retried on next reload if failed
    }
  }, [])

  const handleIntroFinish = useCallback(() => {
    if (introMode === 'level-up') {
      setLiveProfile((prev) =>
        prev
          ? {
              ...prev,
              lastSeenLevel: prev.level,
              levelUpPending: false,
              levelUpFrom: null,
            }
          : prev
      )
    }
    setIntroMode(null)
  }, [introMode])

  const handleLogout = async () => {
    if (isMockup) {
      onMockupScreenChange?.('login')
      return
    }
    if (onExternalLogout) {
      onExternalLogout()
      return
    }
    try {
      await fetch('/api/privilege/logout', { method: 'POST' })
    } catch {
      // ignore network issue during sign-out
    }
    setIntroMode(null)
    setLiveProfile(null)
  }

  if (checkingAuth) {
    return (
      <div className="min-h-[100dvh] bg-[#F7F6F2] flex flex-col items-center justify-center px-6">
        <div className="w-[78px] mb-4 animate-pulse">
          <PrivilegeCard level={initialThemeLevel} variant="medium" tilt={-6} />
        </div>
        <p className="text-[13px] font-medium text-[#6B7280]">
          Chargement de votre espace Privilège…
        </p>
      </div>
    )
  }

  if (!activeProfile) {
    return (
      <PrivilegeLoginScreen
        isMockup={isMockup}
        reducedMotion={reducedMotion}
        onMockupContinue={() => onMockupScreenChange?.('home')}
        onLoginSuccess={(prof) => setLiveProfile(prof)}
      />
    )
  }

  const def = PRIVILEGE_LEVELS[activeProfile.level]
  const nextDef = activeProfile.nextLevel ? PRIVILEGE_LEVELS[activeProfile.nextLevel] : null
  const recentRentals = activeProfile.rentals.slice(0, 3)

  return (
    <div
      className={`relative bg-[#F7F6F2] text-[#111827] ${
        isMockup ? 'min-h-full pb-6' : 'min-h-[100dvh] pb-8'
      }`}
    >
      <div className="w-full max-w-[430px] mx-auto px-4 pt-3.5 space-y-3.5">
        {/* Top App Bar (no "Véhicule prêt" pill) */}
        <header className="flex items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <div
              className="w-10 h-10 rounded-full flex items-center justify-center shrink-0 shadow-xs"
              style={{
                background: 'linear-gradient(145deg, #0D8191 0%, #095863 100%)',
              }}
            >
              <MetallicLionEmblem
                level={activeProfile.level}
                width={26}
                height={18}
              />
            </div>
            <div className="min-w-0">
              <p className="text-[13px] font-extrabold tracking-wide text-[#0F172A] leading-tight truncate">
                IZEM MOTORS
              </p>
              <p className="text-[11px] font-medium text-[#6B7280] leading-tight truncate">
                Aéroport d&apos;Alger
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <div
              title={`Membre ${activeProfile.memberNumber}`}
              className="w-9 h-9 rounded-full bg-[#0F172A] text-white text-[12px] font-bold flex items-center justify-center shadow-xs select-none"
            >
              {activeProfile.initials}
            </div>
            <button
              type="button"
              onClick={handleLogout}
              title="Se déconnecter"
              aria-label="Se déconnecter"
              className="w-9 h-9 rounded-full bg-white border border-black/[0.06] text-[#4B5563] hover:text-[#111827] flex items-center justify-center shadow-2xs cursor-pointer active:scale-[0.95] transition-transform"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* Greeting */}
        <section className="pt-0.5">
          <p className="text-[13.5px] font-medium text-[#6B7280]">
            Bonjour, {activeProfile.firstName}
          </p>
          <h1 className="text-[24px] font-bold tracking-tight text-[#111827] leading-[1.15] mt-0.5">
            Votre niveau est{' '}
            <span style={{ color: def.colors.accentText }}>{def.name}</span>
          </h1>
        </section>

        {/* Blurred Metallic Card Backdrop Hero Container */}
        <section
          aria-label="Ma carte Privilège"
          className="relative rounded-[24px] overflow-hidden p-4 shadow-[0_14px_34px_-12px_rgba(15,23,42,0.38)]"
          style={{
            backgroundImage: def.colors.clientFrameBg,
            border: `1px solid ${def.colors.clientFrameBorder}`,
          }}
        >
          {/* Ambient Blurred Tilted Card Layer (static CSS blur, smooth & faithful to reference) */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 overflow-hidden opacity-40"
            style={{ filter: 'blur(3px)' }}
          >
            <div className="absolute -left-5 -top-5 w-[132px] -rotate-12">
              <PrivilegeCard level={activeProfile.level} variant="medium" />
            </div>
            <div className="absolute -right-4 top-2 w-[142px] rotate-[16deg] opacity-75">
              <PrivilegeCard level={activeProfile.level} variant="medium" />
            </div>
          </div>

          {/* Dark Ambient Veil for Crisp Foreground Contrast */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                'radial-gradient(circle at 22% 18%, rgba(255,255,255,0.06), rgba(10,12,16,0.58) 72%)',
            }}
          />

          <div className="relative z-10 space-y-3.5">
            {/* Emblem | Name + Tier Badge */}
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-3 min-w-0">
                <MetallicLionEmblem
                  level={activeProfile.level}
                  width={48}
                  height={32}
                />
                <span
                  aria-hidden="true"
                  className="w-px h-8 bg-white/20 shrink-0"
                />
                <div className="min-w-0">
                  <p className="text-[16.5px] font-bold text-white leading-tight truncate">
                    {activeProfile.fullName}
                  </p>
                  <div className="flex items-center gap-1.5 mt-1">
                    <span
                      className="inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-extrabold tracking-wider"
                      style={{
                        backgroundImage: def.colors.metallicGradient,
                        color: '#111827',
                      }}
                    >
                      {def.upperName}
                    </span>
                    <span className="text-[10.5px] font-mono text-white/60">
                      {activeProfile.memberNumber}
                    </span>
                  </div>
                </div>
              </div>

              {!isMockup && (
                <button
                  type="button"
                  onClick={() => {
                    if (onReplayCardIntro) {
                      onReplayCardIntro(activeProfile)
                    } else {
                      setIntroMode('replay')
                    }
                  }}
                  className="px-2.5 py-1.5 rounded-xl bg-white/12 hover:bg-white/20 border border-white/15 text-[10.5px] font-semibold text-white/95 shrink-0 cursor-pointer active:scale-[0.95] transition-[transform,background-color] duration-150 ease-out"
                >
                  Carte 3D
                </button>
              )}
            </div>

            {/* Frosted Inner Points + Progression Panel */}
            <div className="rounded-[16px] px-3.5 py-3 bg-white/[0.08] border border-white/[0.12] backdrop-blur-md flex items-center gap-3">
              <div className="pr-3 border-r border-white/15 shrink-0">
                <p
                  className="text-[30px] font-extrabold leading-none tnum"
                  style={{ color: def.colors.cardBackAccent }}
                >
                  {activeProfile.pointsBalance}
                </p>
                <p className="text-[11px] font-medium text-white/75 mt-1">
                  points
                </p>
              </div>

              <div className="flex-1 min-w-0">
                {nextDef ? (
                  <>
                    <p className="text-[11.5px] font-medium text-white/90 truncate mb-2">
                      Progression vers {nextDef.upperName}
                    </p>
                    <div className="w-full h-2.5 rounded-full bg-white/15 overflow-hidden">
                      <div
                        className="h-full rounded-full transition-[width] duration-700 ease-out"
                        style={{
                          width: `${activeProfile.progressPercent}%`,
                          backgroundImage: def.colors.clientProgressBar,
                        }}
                      />
                    </div>
                    <p className="text-[11px] font-medium text-white/65 mt-1.5 tnum">
                      {activeProfile.pointsBalance} / {activeProfile.nextThreshold}
                    </p>
                  </>
                ) : (
                  <>
                    <p className="text-[11.5px] font-semibold text-white/95 mb-2">
                      Statut maximal · PLATINUM
                    </p>
                    <div className="w-full h-2.5 rounded-full bg-white/15 overflow-hidden">
                      <div
                        className="h-full rounded-full w-full"
                        style={{
                          backgroundImage: def.colors.clientProgressBar,
                        }}
                      />
                    </div>
                    <p className="text-[11px] font-medium text-white/75 mt-1.5 tnum">
                      {activeProfile.pointsBalance} pts · Avantages Platinum actifs
                    </p>
                  </>
                )}
              </div>
            </div>

            {/* Bottom Headline Line */}
            <p className="text-[12px] font-medium text-white/85 leading-snug">
              {nextDef && activeProfile.pointsToNext > 0 ? (
                <>
                  Plus que{' '}
                  <strong
                    className="font-bold tnum"
                    style={{ color: def.colors.cardBackAccent }}
                  >
                    {activeProfile.pointsToNext}
                  </strong>{' '}
                  points avant {nextDef.name}
                </>
              ) : nextDef ? (
                <>Niveau supérieur débloqué</>
              ) : (
                <>Tous les privilèges Platinum sont activés sur votre carte</>
              )}
            </p>
          </div>
        </section>

        {/* 3 Tappable Tier Highlight Shortcuts */}
        <section
          aria-label="Aperçu de vos avantages"
          className="grid grid-cols-3 gap-2.5"
        >
          {def.highlights.map((h) => (
            <button
              key={h.id}
              type="button"
              onClick={() => setSheetBenefits(true)}
              className="bg-white rounded-[16px] px-2 py-3 border border-black/[0.06] shadow-[0_4px_14px_rgba(0,0,0,0.03)] flex flex-col items-center justify-center text-center gap-1.5 min-h-[82px] hover:bg-black/[0.015] active:scale-[0.97] transition-transform cursor-pointer"
            >
              <HighlightTileIcon icon={h.icon} color={def.colors.accentText} />
              <span className="text-[11.5px] font-semibold text-[#111827] leading-[1.2] break-words">
                {h.label}
              </span>
            </button>
          ))}
        </section>

        {/* Historique de locations (NO thumbnails, NO DA amounts) */}
        <section
          aria-label="Historique de locations"
          className="bg-white rounded-[20px] p-4 border border-black/[0.06] shadow-[0_4px_16px_rgba(0,0,0,0.03)]"
        >
          <div className="flex items-center justify-between gap-2 mb-3">
            <h2 className="text-[14.5px] font-bold text-[#111827] tracking-tight">
              Historique de locations
            </h2>
            {activeProfile.rentals.length > 0 && (
              <button
                type="button"
                onClick={() => setSheetRentals(true)}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#EBF8FB] text-[#0B7584] text-[11.5px] font-semibold hover:bg-[#DCF1F6] active:scale-[0.97] transition-transform cursor-pointer shrink-0"
              >
                Voir tout ({activeProfile.rentals.length})
              </button>
            )}
          </div>

          {recentRentals.length === 0 ? (
            <div className="py-5 text-center rounded-2xl bg-[#F9FAFB] border border-dashed border-black/10">
              <p className="text-[12.5px] font-medium text-[#6B7280]">
                Aucune location enregistrée pour le moment.
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {recentRentals.map((r) => (
                <div
                  key={r.id}
                  className="flex items-center gap-3 p-2.5 rounded-2xl bg-[#F9FAFB] border border-black/[0.04]"
                >
                  <div className="w-9 h-9 rounded-xl bg-white border border-black/[0.06] flex items-center justify-center text-[#0B7584] shrink-0">
                    <Car className="w-4 h-4" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-[13px] font-bold text-[#111827] truncate">
                      {r.carName}
                    </p>
                    <p className="text-[11px] text-[#6B7280] flex items-center gap-1 mt-0.5 truncate">
                      <Calendar className="w-3 h-3 shrink-0" />
                      <span className="truncate">
                        {formatRentalDateRangeFr(r.startDate, r.endDate)}
                      </span>
                    </p>
                  </div>
                  <span className="px-2.5 py-1 rounded-full bg-[#E6F7F4] text-[#0B7584] text-[11.5px] font-bold shrink-0 tnum">
                    {r.pointsEarned !== null ? `+${r.pointsEarned} pts` : 'Validée'}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Niveau Summary Trigger Row */}
        <button
          type="button"
          onClick={() => setSheetBenefits(true)}
          className="w-full bg-white rounded-[20px] px-4 py-3.5 border border-black/[0.06] shadow-[0_4px_16px_rgba(0,0,0,0.03)] flex items-center justify-between gap-3 text-left hover:bg-black/[0.015] active:scale-[0.985] transition-transform cursor-pointer"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div
              className="w-10 h-10 rounded-full flex items-center justify-center shrink-0"
              style={{
                backgroundColor: def.colors.badgeBg,
                color: def.colors.badgeText,
                border: `1px solid ${def.colors.badgeBorder}`,
              }}
            >
              <Award className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="text-[14px] font-bold text-[#111827] leading-tight">
                Niveau {def.name}
              </p>
              <p className="text-[12px] text-[#6B7280] mt-0.5 truncate">
                {def.benefits.length} avantages actifs sur votre carte
              </p>
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-[#9CA3AF] shrink-0" />
        </button>

        {/* Google Reviews Card — Exact shape preserved from CustomerAppView.tsx */}
        <section
          aria-label="Avis Google IZEM MOTORS"
          className="bg-white rounded-[20px] p-4 border border-black/[0.06] shadow-[0_4px_16px_rgba(0,0,0,0.03)] flex items-center justify-between gap-3"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-11 h-11 rounded-[14px] bg-white border border-black/[0.06] shadow-2xs flex items-center justify-center shrink-0">
              <GoogleLogoSvg />
            </div>
            <div className="min-w-0">
              <p className="text-[13px] font-bold text-[#111827] leading-snug">
                Avis Google · IZEM MOTORS
              </p>
              <div className="flex items-center gap-1.5 mt-1 flex-wrap">
                <span className="text-[13px] font-bold text-[#111827] tnum">
                  {PRIVILEGE_GOOGLE_REVIEWS.rating}
                </span>
                <div className="flex items-center gap-0.5" aria-hidden="true">
                  {[0, 1, 2, 3, 4].map((i) => (
                    <Star
                      key={i}
                      className="w-3.5 h-3.5 fill-[#F59E0B] text-[#F59E0B]"
                    />
                  ))}
                </div>
                <span className="text-[11.5px] text-[#6B7280] tnum">
                  ({PRIVILEGE_GOOGLE_REVIEWS.verifiedCount} avis vérifiés)
                </span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              setReviewSubmitted(false)
              setSelectedStar(0)
              setReviewComment('')
              setSheetReview(true)
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#EBF8FB] hover:bg-[#DCF1F6] text-[#0B7584] text-[12px] font-semibold shrink-0 cursor-pointer active:scale-[0.96] transition-transform"
          >
            <Pencil className="w-3 h-3" />
            Noter
          </button>
        </section>

        {/* Assistance 24/7 Card — Exact shape preserved from CustomerAppView.tsx */}
        <section
          aria-label="Assistance 24/7 IZEM MOTORS"
          className="bg-white rounded-[20px] p-4 border border-black/[0.06] shadow-[0_4px_16px_rgba(0,0,0,0.03)] flex items-center justify-between gap-3"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-11 h-11 rounded-[14px] bg-[#E8F8F5] text-[#0B7584] flex items-center justify-center shrink-0">
              <Phone className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="text-[13px] font-bold text-[#111827] leading-snug">
                Assistance 24/7 IZEM MOTORS
              </p>
              <p className="text-[11.5px] text-[#6B7280] mt-0.5 leading-snug">
                {activeProfile.level === 'platinum'
                  ? 'Ligne prioritaire · Aéroport d’Alger'
                  : 'Agent dédié à l’Aéroport d’Alger'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setSheetAssistance(true)}
            className="px-3 py-1.5 rounded-full bg-[#EBF8FB] hover:bg-[#DCF1F6] text-[#0B7584] text-[12px] font-semibold shrink-0 cursor-pointer active:scale-[0.96] transition-transform"
          >
            Appeler
          </button>
        </section>
      </div>

      {/* SHEET 1: Tier Benefits Sheet */}
      <IosSheetWrapper
        open={sheetBenefits}
        onClose={() => setSheetBenefits(false)}
        title={`Avantages Niveau ${def.name}`}
        contained={isMockup}
      >
        <div className="space-y-3">
          <div
            className="rounded-2xl p-3.5 border border-black/[0.06]"
            style={{ backgroundImage: def.colors.bannerGradient }}
          >
            <p className="text-[12px] font-semibold text-[#111827]">
              {def.threshold === 0
                ? 'Carte Silver · Active dès la première location'
                : `Carte ${def.name} · Débloquée à ${def.threshold} points`}
            </p>
          </div>
          <ul className="space-y-2">
            {def.benefits.map((b) => (
              <li
                key={b}
                className="flex items-start gap-2.5 p-2.5 rounded-xl bg-[#F8FAFC] border border-black/[0.04]"
              >
                <span
                  className="w-5 h-5 rounded-full flex items-center justify-center shrink-0 mt-0.5"
                  style={{
                    backgroundColor: def.colors.badgeBg,
                    color: def.colors.badgeText,
                  }}
                >
                  <Check className="w-3 h-3" strokeWidth={2.5} />
                </span>
                <span className="text-[13px] font-medium text-[#111827]">{b}</span>
              </li>
            ))}
          </ul>
          {nextDef && activeProfile.pointsToNext > 0 && (
            <div className="rounded-2xl p-3.5 bg-[#F3F4F6] text-[12px] text-[#374151]">
              Il vous reste{' '}
              <strong className="tnum">{activeProfile.pointsToNext} points</strong> avant
              d&apos;accéder au niveau <strong>{nextDef.name}</strong>.
            </div>
          )}
        </div>
      </IosSheetWrapper>

      {/* SHEET 2: All Rentals Sheet */}
      <IosSheetWrapper
        open={sheetRentals}
        onClose={() => setSheetRentals(false)}
        title={`Historique complet (${activeProfile.rentals.length})`}
        contained={isMockup}
      >
        <div className="space-y-2.5">
          {activeProfile.rentals.map((r) => (
            <div
              key={r.id}
              className="flex items-center gap-3 p-3 rounded-2xl bg-[#F8FAFC] border border-black/[0.05]"
            >
              <div className="w-9 h-9 rounded-xl bg-white border border-black/[0.06] flex items-center justify-center text-[#0B7584] shrink-0">
                <Car className="w-4 h-4" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-[13.5px] font-bold text-[#111827] truncate">
                  {r.carName}
                </p>
                <p className="text-[11.5px] text-[#6B7280] mt-0.5">
                  {formatRentalDateRangeFr(r.startDate, r.endDate)}
                </p>
              </div>
              <span className="px-2.5 py-1 rounded-full bg-[#E6F7F4] text-[#0B7584] text-[12px] font-bold shrink-0 tnum">
                {r.pointsEarned !== null ? `+${r.pointsEarned} pts` : 'Validée'}
              </span>
            </div>
          ))}
        </div>
      </IosSheetWrapper>

      {/* SHEET 3: Google Review Sheet (same UX as CustomerAppView.tsx) */}
      <IosSheetWrapper
        open={sheetReview}
        onClose={() => setSheetReview(false)}
        title="Votre avis compte"
        contained={isMockup}
      >
        {reviewSubmitted ? (
          <div className="text-center py-4 space-y-2.5">
            <div className="w-12 h-12 rounded-full bg-emerald-50 text-emerald-700 flex items-center justify-center mx-auto">
              <Check className="w-6 h-6" />
            </div>
            <p className="text-[15px] font-bold text-[#111827]">
              Merci pour votre retour
            </p>
            <p className="text-[12.5px] text-[#6B7280]">
              Notre équipe à l&apos;Aéroport d&apos;Alger prend en compte chaque message.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            <p className="text-[13px] text-[#4B5563]">
              Comment évaluez-vous votre expérience avec IZEM MOTORS ?
            </p>
            <div className="flex items-center justify-center gap-2 py-2">
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  aria-label={`Noter ${n} sur 5`}
                  onClick={() => setSelectedStar(n)}
                  className="p-1.5 rounded-xl hover:bg-amber-50 active:scale-[0.9] transition-transform cursor-pointer"
                >
                  <Star
                    className={`w-8 h-8 ${
                      n <= selectedStar
                        ? 'fill-[#F59E0B] text-[#F59E0B]'
                        : 'text-[#D1D5DB]'
                    }`}
                  />
                </button>
              ))}
            </div>

            {selectedStar >= 5 && (
              <div className="space-y-3 text-center">
                <p className="text-[13px] font-medium text-[#111827]">
                  Merci pour ces 5 étoiles ! Vous pouvez publier votre avis directement sur Google.
                </p>
                <a
                  href="https://g.page/r/CfIZEMMotors/review"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full h-11 rounded-xl bg-[#0B7584] text-white text-[13.5px] font-semibold flex items-center justify-center gap-2 hover:bg-[#09626F]"
                >
                  Publier sur Google Avis
                </a>
              </div>
            )}

            {selectedStar >= 1 && selectedStar <= 4 && (
              <div className="space-y-3">
                <textarea
                  rows={3}
                  placeholder="Dites-nous comment améliorer votre expérience…"
                  value={reviewComment}
                  onChange={(e) => setReviewComment(e.target.value)}
                  className="w-full rounded-xl bg-[#F5F5F7] p-3 text-[13px] text-[#111827] border border-black/10 outline-none focus:border-[#0B7584]"
                />
                <button
                  type="button"
                  onClick={() => setReviewSubmitted(true)}
                  className="w-full h-10 rounded-xl bg-[#111827] text-white text-[13px] font-semibold cursor-pointer"
                >
                  Envoyer mon message à l&apos;agence
                </button>
              </div>
            )}
          </div>
        )}
      </IosSheetWrapper>

      {/* SHEET 4: Assistance 24/7 — All 3 Official Numbers (Appeler / WhatsApp) */}
      <IosSheetWrapper
        open={sheetAssistance}
        onClose={() => setSheetAssistance(false)}
        title="Assistance 24/7 · Aéroport d'Alger"
        contained={isMockup}
      >
        <div className="space-y-2.5">
          <p className="text-[12.5px] text-[#6B7280] mb-2">
            Choisissez une ligne directe pour joindre notre équipe à tout moment :
          </p>
          {PRIVILEGE_CONTACT_NUMBERS.map((num, idx) => (
            <div
              key={num}
              className="flex items-center justify-between gap-2 p-3 rounded-2xl bg-[#F8FAFC] border border-black/[0.05]"
            >
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#6B7280]">
                  Ligne {idx + 1}
                </p>
                <p className="text-[14.5px] font-bold text-[#111827] tnum">
                  {num}
                </p>
              </div>
              <div className="flex items-center gap-1.5">
                <a
                  href={formatPhoneTel(num)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#111827] text-white text-[12px] font-semibold hover:bg-[#1F2937]"
                >
                  <Phone className="w-3.5 h-3.5" />
                  Appeler
                </a>
                <a
                  href={`https://wa.me/${formatPhoneWhatsApp(num)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#E8F8F5] text-[#047857] text-[12px] font-semibold hover:bg-[#D1F2EB]"
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                  WhatsApp
                </a>
              </div>
            </div>
          ))}
        </div>
      </IosSheetWrapper>

      {/* 3D Card Intro & Automatic Level-Up Overlay */}
      {!isMockup && introMode !== null && (
        <PrivilegeCardIntro
          profile={activeProfile}
          mode={introMode}
          reducedMotion={reducedMotion}
          onAcknowledgeLevel={handleAcknowledgeLevel}
          onFinish={handleIntroFinish}
        />
      )}
    </div>
  )
}
