'use client'

import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import dynamic from 'next/dynamic'
import {
  Award,
  BadgePercent,
  Calendar,
  Car,
  Check,
  ChevronLeft,
  ChevronRight,
  Coffee,
  Copy,
  ExternalLink,
  Eye,
  EyeOff,
  Fuel,
  Lock,
  LogOut,
  MessageCircle,
  Pencil,
  Phone,
  Plane,
  ShieldCheck,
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
import { PrivilegeHeroCardSurface } from '@/components/privilege/PrivilegeHeroCardSurface'
import { PrivilegeGoogleReviewsMarquee } from '@/components/privilege/PrivilegeGoogleReviewsMarquee'
import { PrivilegeBrandBackdrop } from '@/components/privilege/PrivilegeBrandBackdrop'
import { PrivilegeFleetContent } from '@/components/privilege/PrivilegeFleetSheet'
import type { Vehicle } from '@/content/fleet'
import {
  AnchoredBoxMetrics,
  computeAnchoredMetrics,
} from '@/components/privilege/PrivilegeUpgradeCeremony'
import { unlockPrivilegeAudio } from '@/lib/privilege-sound'
import { useBodyScrollLock } from '@/lib/privilege-scroll-lock'
import { usePrivilegeLevels } from '@/hooks/usePrivilegeLevels'

const PrivilegeCardIntro = dynamic(
  () => import('@/components/privilege/PrivilegeCardIntro').then((m) => m.PrivilegeCardIntro),
  { ssr: false }
)

const PrivilegeUpgradeCeremony = dynamic(
  () =>
    import('@/components/privilege/PrivilegeUpgradeCeremony').then(
      (m) => m.PrivilegeUpgradeCeremony
    ),
  { ssr: false }
)

const MOCKUP_PROFILES: Record<PrivilegeLevel, ClientSafeProfile> = {
  silver: {
    id: 'demo-silver',
    firstName: 'Nassim',
    lastName: 'Kaci',
    fullName: 'Nassim Kaci',
    initials: 'NK',
    phone: '0551 12 34 56',
    username: 'nassim.kaci',
    level: 'silver',
    lastSeenLevel: 'silver',
    levelUpPending: false,
    levelUpFrom: null,
    pointsBalance: 120,
    rentalsCount: 2,
    nextLevel: 'gold',
    nextThreshold: 300,
    pointsToNext: 180,
    progressPercent: 40,
    headlineStatus: 'Plus que 180 points avant Gold',
    googleReviewStatus: 'none',
    googleReviewRating: null,
    googleReviewComment: null,
    googleReviewUpdatedAt: null,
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
    firstName: 'Karim',
    lastName: 'Benali',
    fullName: 'Karim Benali',
    initials: 'KB',
    phone: '0550 84 19 20',
    username: 'karim.benali',
    level: 'gold',
    lastSeenLevel: 'gold',
    levelUpPending: false,
    levelUpFrom: null,
    pointsBalance: 385,
    rentalsCount: 4,
    nextLevel: 'platinum',
    nextThreshold: 500,
    pointsToNext: 115,
    progressPercent: 77,
    headlineStatus: 'Plus que 115 points avant Platinum',
    googleReviewStatus: 'clicked',
    googleReviewRating: 5,
    googleReviewComment: 'Service impeccable dès l’arrivée à Alger.',
    googleReviewUpdatedAt: '2026-12-20T14:00:00Z',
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
    firstName: 'Amina',
    lastName: 'Dahmani',
    fullName: 'Amina Dahmani',
    initials: 'AD',
    phone: '0770 31 44 10',
    username: 'amina.dahmani',
    level: 'platinum',
    lastSeenLevel: 'platinum',
    levelUpPending: false,
    levelUpFrom: null,
    pointsBalance: 620,
    rentalsCount: 7,
    nextLevel: null,
    nextThreshold: null,
    pointsToNext: 0,
    progressPercent: 100,
    headlineStatus: 'Niveau maximum · Cumul illimité',
    googleReviewStatus: 'declared_published',
    googleReviewRating: 5,
    googleReviewComment: 'Toujours ponctuels à l’aéroport Houari Boumediene.',
    googleReviewUpdatedAt: '2026-12-18T11:30:00Z',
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

function AppleMileageDialIcon({ color }: { color: string }) {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      style={{ color }}
      className="w-5 h-5 shrink-0"
    >
      <path
        d="M4.8 16.8A8.5 8.5 0 1 1 19.2 16.8"
        stroke="currentColor"
        strokeWidth="1.65"
        strokeLinecap="round"
      />
      <path
        d="M12 4.9V6.5M6.2 7.8L7.35 8.95M17.8 7.8L16.65 8.95"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        opacity="0.7"
      />
      <path
        d="M12 13.4L15.65 9.45"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
      />
      <circle
        cx="12"
        cy="13.4"
        r="1.45"
        fill="currentColor"
      />
      <path
        d="M8.8 18.2H15.2"
        stroke="currentColor"
        strokeWidth="1.55"
        strokeLinecap="round"
        opacity="0.78"
      />
    </svg>
  )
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
      return <AppleMileageDialIcon color={color} />
    case 'sparkles':
      return <Sparkles {...props} />
    case 'fuel':
      return <Fuel {...props} />
  }
}

const TIER_SHELL_STYLES: Record<
  PrivilegeLevel,
  {
    surfaceBg: string
    wallGradient: string
    cornerFlare: string
    topCatchlight: string
    outerShadow: string
    subCardBg: string
    subCardBorder: string
  }
> = {
  silver: {
    surfaceBg:
      'linear-gradient(162deg, #FFFFFF 0%, #EEF1F6 46%, #E5E9F0 100%)',
    wallGradient:
      'linear-gradient(142deg, rgba(255, 255, 255, 1) 0%, rgba(156, 167, 182, 0.92) 20%, rgba(100, 114, 134, 0.56) 46%, rgba(226, 232, 240, 0.92) 72%, rgba(115, 128, 148, 0.28) 100%)',
    cornerFlare:
      'radial-gradient(circle at top left, rgba(255, 255, 255, 0.98) 0%, rgba(214, 222, 233, 0.48) 42%, transparent 72%)',
    topCatchlight:
      'linear-gradient(90deg, rgba(255,255,255,0.98) 0%, rgba(188,199,214,0.88) 38%, rgba(255,255,255,0.22) 78%, transparent 100%)',
    outerShadow:
      '0 14px 30px -12px rgba(71, 85, 105, 0.26), 0 3px 10px -2px rgba(15, 23, 42, 0.06)',
    subCardBg: 'rgba(255, 255, 255, 0.92)',
    subCardBorder: 'rgba(148, 163, 184, 0.30)',
  },
  gold: {
    surfaceBg:
      'linear-gradient(162deg, #FFFEFA 0%, #F9F0DB 48%, #F2E3C2 100%)',
    wallGradient:
      'linear-gradient(142deg, rgba(255, 252, 238, 1) 0%, rgba(212, 170, 88, 0.95) 20%, rgba(164, 120, 44, 0.52) 48%, rgba(235, 205, 142, 0.9) 74%, rgba(183, 136, 46, 0.26) 100%)',
    cornerFlare:
      'radial-gradient(circle at top left, rgba(255, 251, 235, 0.96) 0%, rgba(235, 208, 146, 0.42) 42%, transparent 72%)',
    topCatchlight:
      'linear-gradient(90deg, rgba(255,252,238,0.98) 0%, rgba(223,190,126,0.85) 40%, rgba(255,255,255,0.2) 80%, transparent 100%)',
    outerShadow:
      '0 14px 30px -12px rgba(183, 136, 46, 0.26), 0 3px 10px -2px rgba(15, 23, 42, 0.06)',
    subCardBg: 'rgba(255, 255, 255, 0.92)',
    subCardBorder: 'rgba(209, 166, 84, 0.32)',
  },
  platinum: {
    surfaceBg:
      'linear-gradient(162deg, #FAFEFF 0%, #ECF7FA 48%, #DFF1F6 100%)',
    wallGradient:
      'linear-gradient(142deg, rgba(244, 253, 255, 1) 0%, rgba(92, 192, 214, 0.95) 20%, rgba(30, 126, 148, 0.5) 48%, rgba(150, 224, 240, 0.9) 74%, rgba(14, 138, 159, 0.26) 100%)',
    cornerFlare:
      'radial-gradient(circle at top left, rgba(242, 252, 255, 0.96) 0%, rgba(165, 226, 240, 0.42) 42%, transparent 72%)',
    topCatchlight:
      'linear-gradient(90deg, rgba(245,253,255,0.98) 0%, rgba(116,218,240,0.85) 40%, rgba(255,255,255,0.2) 80%, transparent 100%)',
    outerShadow:
      '0 14px 30px -12px rgba(11, 117, 132, 0.26), 0 3px 10px -2px rgba(15, 23, 42, 0.06)',
    subCardBg: 'rgba(255, 255, 255, 0.92)',
    subCardBorder: 'rgba(67, 163, 184, 0.32)',
  },
}

const TIER_SHELL_DARK_STYLES: Record<
  PrivilegeLevel,
  {
    surfaceBg: string
    wallGradient: string
    cornerFlare: string
    topCatchlight: string
    outerShadow: string
    subCardBg: string
    subCardBorder: string
    accentText: string
    badgeBg: string
    badgeText: string
    badgeBorder: string
    bannerGradient: string
  }
> = {
  silver: {
    surfaceBg:
      'linear-gradient(162deg, #1A1B1F 0%, #16171B 52%, #131417 100%)',
    wallGradient:
      'linear-gradient(142deg, rgba(226, 232, 240, 0.28) 0%, rgba(148, 163, 184, 0.16) 24%, rgba(71, 85, 105, 0.10) 50%, rgba(203, 213, 225, 0.18) 76%, rgba(100, 116, 139, 0.06) 100%)',
    cornerFlare:
      'radial-gradient(circle at top left, rgba(226, 232, 240, 0.08) 0%, rgba(148, 163, 184, 0.02) 44%, transparent 72%)',
    topCatchlight:
      'linear-gradient(90deg, rgba(241,245,249,0.22) 0%, rgba(148,163,184,0.10) 42%, transparent 80%)',
    outerShadow:
      '0 10px 28px -12px rgba(0, 0, 0, 0.55), 0 2px 8px -2px rgba(0, 0, 0, 0.3)',
    subCardBg: '#222428',
    subCardBorder: 'rgba(255, 255, 255, 0.065)',
    accentText: '#D5DDE8',
    badgeBg: 'rgba(148, 163, 184, 0.14)',
    badgeText: '#E2E8F0',
    badgeBorder: 'rgba(203, 213, 225, 0.20)',
    bannerGradient: 'linear-gradient(135deg, #222428 0%, #191A1E 100%)',
  },
  gold: {
    surfaceBg:
      'linear-gradient(162deg, #1E1B16 0%, #191713 52%, #14120F 100%)',
    wallGradient:
      'linear-gradient(142deg, rgba(244, 213, 141, 0.32) 0%, rgba(212, 168, 83, 0.18) 24%, rgba(146, 103, 23, 0.10) 50%, rgba(235, 205, 142, 0.20) 76%, rgba(183, 136, 46, 0.06) 100%)',
    cornerFlare:
      'radial-gradient(circle at top left, rgba(244, 213, 141, 0.08) 0%, rgba(212, 168, 83, 0.025) 44%, transparent 72%)',
    topCatchlight:
      'linear-gradient(90deg, rgba(251,240,211,0.24) 0%, rgba(212,168,83,0.10) 42%, transparent 80%)',
    outerShadow:
      '0 10px 28px -12px rgba(0, 0, 0, 0.58), 0 4px 12px -4px rgba(0, 0, 0, 0.32)',
    subCardBg: '#25211A',
    subCardBorder: 'rgba(212, 168, 83, 0.14)',
    accentText: '#E2BE72',
    badgeBg: 'rgba(212, 168, 83, 0.14)',
    badgeText: '#EED08B',
    badgeBorder: 'rgba(226, 192, 122, 0.22)',
    bannerGradient: 'linear-gradient(135deg, #272219 0%, #1C1913 100%)',
  },
  platinum: {
    surfaceBg:
      'linear-gradient(162deg, #141C1F 0%, #12181B 52%, #101417 100%)',
    wallGradient:
      'linear-gradient(142deg, rgba(165, 226, 240, 0.30) 0%, rgba(56, 189, 208, 0.18) 24%, rgba(16, 122, 133, 0.10) 50%, rgba(116, 218, 240, 0.18) 76%, rgba(14, 138, 159, 0.06) 100%)',
    cornerFlare:
      'radial-gradient(circle at top left, rgba(116, 218, 240, 0.08) 0%, rgba(38, 169, 184, 0.025) 44%, transparent 72%)',
    topCatchlight:
      'linear-gradient(90deg, rgba(224,250,255,0.22) 0%, rgba(56,189,208,0.10) 42%, transparent 80%)',
    outerShadow:
      '0 10px 28px -12px rgba(0, 0, 0, 0.6), 0 4px 12px -4px rgba(0, 0, 0, 0.32)',
    subCardBg: '#192226',
    subCardBorder: 'rgba(56, 189, 208, 0.14)',
    accentText: '#72CBD9',
    badgeBg: 'rgba(24, 152, 168, 0.14)',
    badgeText: '#8AD9E6',
    badgeBorder: 'rgba(94, 211, 230, 0.22)',
    bannerGradient: 'linear-gradient(135deg, #192429 0%, #131B1E 100%)',
  },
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
  reducedMotion = false,
  isDark = false,
  size = 'uniform',
  children,
}: {
  open: boolean
  onClose: () => void
  title: string
  contained?: boolean
  reducedMotion?: boolean
  isDark?: boolean
  size?: 'uniform' | 'auto'
  children: React.ReactNode
}) {
  const [mounted, setMounted] = useState(open)
  const [shown, setShown] = useState(false)
  const [dragOffset, setDragOffset] = useState(0)
  const [isDragging, setIsDragging] = useState(false)

  const sheetRef = useRef<HTMLDivElement>(null)
  const scrollRef = useRef<HTMLDivElement>(null)
  const dragStateRef = useRef<{
    active: boolean
    source: 'handle' | 'scroll' | null
    pointerId: number | null
    startX: number
    startY: number
    lastY: number
    lastTime: number
    velocityY: number
    currentOffset: number
  }>({
    active: false,
    source: null,
    pointerId: null,
    startX: 0,
    startY: 0,
    lastY: 0,
    lastTime: 0,
    velocityY: 0,
    currentOffset: 0,
  })

  useBodyScrollLock(mounted, contained)

  useEffect(() => {
    if (open) {
      setDragOffset(0)
      setIsDragging(false)
      dragStateRef.current.active = false
      dragStateRef.current.pointerId = null
      dragStateRef.current.currentOffset = 0
      setMounted(true)
      if (scrollRef.current) {
        scrollRef.current.scrollTop = 0
      }
      if (reducedMotion) {
        setShown(true)
        return
      }
      let raf2 = 0
      const raf1 = requestAnimationFrame(() => {
        raf2 = requestAnimationFrame(() => setShown(true))
      })
      return () => {
        cancelAnimationFrame(raf1)
        cancelAnimationFrame(raf2)
      }
    } else {
      setShown(false)
      setIsDragging(false)
      setDragOffset(0)
      if (reducedMotion) {
        setMounted(false)
        return
      }
      const timer = setTimeout(() => setMounted(false), 260)
      return () => clearTimeout(timer)
    }
  }, [open, reducedMotion])

  useEffect(() => {
    if (!open || contained) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, contained, onClose])

  const applyRubberband = (rawDelta: number) => {
    if (rawDelta >= 0) return rawDelta
    const damp = 0.22
    const abs = Math.abs(rawDelta)
    return -((abs * 220 * damp) / (220 + damp * abs))
  }

  // Native non-passive touch handling across the ENTIRE sheet (handle + scrollable body):
  // Immediately captures downward swipe at scrollTop <= 0 (or upward/downward rubberband when content fits)
  // AND smoothly hands off when an upward scroll comes back down to top === 0, matching native iOS sheets.
  useEffect(() => {
    if (!mounted) return
    const sheetEl = sheetRef.current
    if (!sheetEl) return

    const touchState = {
      tracking: false,
      mode: 'undecided' as 'undecided' | 'drag' | 'scroll' | 'horizontal',
      startX: 0,
      startY: 0,
      dragAnchorY: 0,
      lastY: 0,
      lastTime: 0,
      velocityY: 0,
      currentOffset: 0,
      startedInInput: false,
    }

    const handleTouchStart = (e: TouchEvent) => {
      if (e.touches.length !== 1) return
      const touch = e.touches[0]
      const target = e.target as HTMLElement | null
      const inScroll = Boolean(target && scrollRef.current?.contains(target))
      const inInput = Boolean(target?.closest('input, textarea, select'))
      const now = performance.now()

      touchState.tracking = true
      touchState.mode = !inScroll ? 'drag' : 'undecided'
      touchState.startX = touch.clientX
      touchState.startY = touch.clientY
      touchState.dragAnchorY = touch.clientY
      touchState.lastY = touch.clientY
      touchState.lastTime = now
      touchState.velocityY = 0
      touchState.currentOffset = 0
      touchState.startedInInput = inInput

      if (!inScroll && !inInput) {
        setIsDragging(true)
      }
    }

    const handleTouchMove = (e: TouchEvent) => {
      if (!touchState.tracking || e.touches.length !== 1) return
      const touch = e.touches[0]
      const dx = touch.clientX - touchState.startX
      const dy = touch.clientY - touchState.startY
      const scrollEl = scrollRef.current

      if (touchState.startedInInput && touchState.mode !== 'drag') {
        return
      }

      if (touchState.mode === 'undecided') {
        if (Math.abs(dx) < 4 && Math.abs(dy) < 4) return
        if (Math.abs(dx) > Math.abs(dy) * 1.15) {
          touchState.mode = 'horizontal'
          return
        }

        const atTop = !scrollEl || scrollEl.scrollTop <= 1
        const hasScrollableOverflow = Boolean(
          scrollEl && scrollEl.scrollHeight > scrollEl.clientHeight + 2
        )

        if (dy > 0 && atTop) {
          touchState.mode = 'drag'
          touchState.dragAnchorY = touch.clientY
          setIsDragging(true)
        } else if (dy < 0 && hasScrollableOverflow) {
          touchState.mode = 'scroll'
          touchState.lastY = touch.clientY
          return
        } else {
          // Content fits cleanly without scrollbars: allow gentle Apple upward rubberband & downward dismiss
          touchState.mode = 'drag'
          touchState.dragAnchorY = touch.clientY
          setIsDragging(true)
        }
      }

      if (touchState.mode === 'horizontal') return

      if (touchState.mode === 'scroll') {
        // Scroll-to-dismiss seamless handoff when scrolling back to the very top without lifting finger
        const movingDown = touch.clientY > touchState.lastY + 1
        if (scrollEl && scrollEl.scrollTop <= 0 && movingDown) {
          touchState.mode = 'drag'
          touchState.dragAnchorY = touch.clientY
          touchState.lastTime = performance.now()
          setIsDragging(true)
        } else {
          touchState.lastY = touch.clientY
          return
        }
      }

      if (touchState.mode === 'drag') {
        if (e.cancelable) {
          e.preventDefault()
        }
        const now = performance.now()
        const dt = Math.max(4, now - touchState.lastTime)
        const instantVel = (touch.clientY - touchState.lastY) / dt
        touchState.velocityY = touchState.velocityY * 0.35 + instantVel * 0.65
        touchState.lastY = touch.clientY
        touchState.lastTime = now

        const nextOffset = applyRubberband(touch.clientY - touchState.dragAnchorY)
        touchState.currentOffset = nextOffset
        dragStateRef.current.currentOffset = nextOffset
        setDragOffset(nextOffset)
      }
    }

    const handleTouchEnd = () => {
      if (!touchState.tracking) return
      const wasDragging = touchState.mode === 'drag'
      const offset = touchState.currentOffset
      const velocityY = touchState.velocityY

      touchState.tracking = false
      touchState.mode = 'undecided'
      touchState.currentOffset = 0

      if (!wasDragging) return
      setIsDragging(false)

      const sheetH = sheetEl.offsetHeight || 560
      const distanceThreshold = Math.min(120, sheetH * 0.22)
      const shouldDismiss =
        offset > distanceThreshold || (offset > 22 && velocityY > 0.36)

      if (shouldDismiss) {
        setDragOffset(0)
        onClose()
      } else {
        setDragOffset(0)
      }
    }

    sheetEl.addEventListener('touchstart', handleTouchStart, { passive: true })
    sheetEl.addEventListener('touchmove', handleTouchMove, { passive: false })
    sheetEl.addEventListener('touchend', handleTouchEnd, { passive: true })
    sheetEl.addEventListener('touchcancel', handleTouchEnd, { passive: true })

    return () => {
      sheetEl.removeEventListener('touchstart', handleTouchStart)
      sheetEl.removeEventListener('touchmove', handleTouchMove)
      sheetEl.removeEventListener('touchend', handleTouchEnd)
      sheetEl.removeEventListener('touchcancel', handleTouchEnd)
    }
  }, [mounted, onClose])

  const startDrag = (
    e: React.PointerEvent<HTMLDivElement>,
    source: 'handle' | 'scroll'
  ) => {
    // Touch devices use our dedicated native non-passive touch pipeline above
    if (e.pointerType === 'touch') return
    const target = e.target as HTMLElement
    if (target.closest('button, a, input, textarea, select, label')) return
    if (source === 'handle') {
      try {
        e.currentTarget.setPointerCapture(e.pointerId)
      } catch {
        // ignore if unsupported
      }
    }
    const now = performance.now()
    dragStateRef.current = {
      active: source === 'handle',
      source,
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      lastY: e.clientY,
      lastTime: now,
      velocityY: 0,
      currentOffset: 0,
    }
    if (source === 'handle') {
      setIsDragging(true)
    }
  }

  const moveDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'touch') return
    const st = dragStateRef.current
    if (st.pointerId !== e.pointerId) return

    const dx = e.clientX - st.startX
    const dy = e.clientY - st.startY

    if (!st.active && st.source === 'scroll') {
      const scrollTop = scrollRef.current?.scrollTop ?? 0
      if (scrollTop <= 1 && dy > 6 && Math.abs(dy) >= Math.abs(dx)) {
        st.active = true
        st.startY = e.clientY
        st.lastY = e.clientY
        st.lastTime = performance.now()
        setIsDragging(true)
      } else if (dy < -6 || Math.abs(dx) > 14) {
        st.pointerId = null
        return
      } else {
        return
      }
    }

    if (!st.active) return

    const now = performance.now()
    const dt = Math.max(4, now - st.lastTime)
    const instantVelocity = (e.clientY - st.lastY) / dt
    st.velocityY = st.velocityY * 0.35 + instantVelocity * 0.65
    st.lastY = e.clientY
    st.lastTime = now

    const nextOffset = applyRubberband(e.clientY - st.startY)
    st.currentOffset = nextOffset
    setDragOffset(nextOffset)
  }

  const endDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'touch') return
    const st = dragStateRef.current
    if (st.pointerId !== e.pointerId) return
    st.pointerId = null

    if (st.source === 'handle') {
      try {
        if (e.currentTarget.hasPointerCapture(e.pointerId)) {
          e.currentTarget.releasePointerCapture(e.pointerId)
        }
      } catch {
        // ignore
      }
    }

    if (!st.active) return
    st.active = false
    setIsDragging(false)

    const sheetH = sheetRef.current?.offsetHeight || 560
    const distanceThreshold = Math.min(120, sheetH * 0.22)
    const shouldDismiss =
      st.currentOffset > distanceThreshold ||
      (st.currentOffset > 22 && st.velocityY > 0.36)

    if (shouldDismiss) {
      setDragOffset(0)
      onClose()
    } else {
      st.currentOffset = 0
      setDragOffset(0)
    }
  }

  if (!mounted) return null

  const dragFade =
    isDragging && dragOffset > 0
      ? Math.max(0.08, 1 - dragOffset / 340)
      : shown
        ? 1
        : 0

  const sheetTransform = !shown
    ? 'translate3d(0, 100%, 0)'
    : `translate3d(0, ${dragOffset}px, 0)`

  const sheetTransition =
    reducedMotion || isDragging
      ? 'none'
      : shown
        ? 'transform 360ms cubic-bezier(0.22, 1, 0.36, 1)'
        : 'transform 240ms cubic-bezier(0.32, 0.72, 0, 1)'

  const sheetNode = (
    <div
      className={
        contained
          ? 'fixed top-[12px] bottom-[12px] left-[12px] right-[12px] rounded-[43px] overflow-hidden z-50 flex items-end justify-center'
          : 'fixed inset-0 z-[9990] flex items-end justify-center overflow-hidden'
      }
      style={{
        backgroundColor: isDark
          ? `rgba(0, 0, 0, ${0.62 * dragFade})`
          : `rgba(15, 23, 42, ${0.38 * dragFade})`,
        backdropFilter: `blur(${12 * dragFade}px)`,
        WebkitBackdropFilter: `blur(${12 * dragFade}px)`,
        overscrollBehavior: 'none',
        touchAction: 'none',
        transition:
          reducedMotion || isDragging
            ? 'none'
            : 'background-color 280ms cubic-bezier(0.32, 0.72, 0, 1), backdrop-filter 280ms cubic-bezier(0.32, 0.72, 0, 1)',
      }}
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={onClose}
    >
      <div
        ref={sheetRef}
        className={`w-full max-w-[430px] rounded-t-[28px] overflow-hidden flex flex-col ${
          isDark
            ? 'bg-[#181A1E] border-t border-white/[0.11] shadow-[0_-18px_52px_rgba(0,0,0,0.7)]'
            : 'bg-white border-t border-black/[0.06] shadow-[0_-16px_48px_rgba(15,23,42,0.22)]'
        }`}
        style={{
          height:
            size === 'uniform'
              ? contained
                ? '79%'
                : 'min(78dvh, 660px)'
              : undefined,
          maxHeight: contained ? '86%' : '88dvh',
          transform: sheetTransform,
          transition: sheetTransition,
          willChange: 'transform',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Swipe-to-dismiss top grabber + header area */}
        <div
          data-sheet-drag-handle="true"
          onPointerDown={(e) => startDrag(e, 'handle')}
          onPointerMove={moveDrag}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
          style={{ touchAction: 'none' }}
          className="cursor-grab active:cursor-grabbing select-none shrink-0"
        >
          <div className="pt-2.5 pb-1 flex justify-center">
            <span className={`w-10 h-1 rounded-full ${isDark ? 'bg-white/25' : 'bg-black/15'}`} />
          </div>
          <div
            className={`px-5 py-2.5 flex items-center justify-between border-b ${
              isDark ? 'border-white/[0.08]' : 'border-black/[0.06]'
            }`}
          >
            <h3
              className={`text-[16px] font-bold tracking-tight ${
                isDark ? 'text-[#F3F4F6]' : 'text-[#111827]'
              }`}
            >
              {title}
            </h3>
            <button
              type="button"
              onClick={onClose}
              aria-label="Fermer"
              className={`w-8 h-8 rounded-full flex items-center justify-center cursor-pointer active:scale-[0.94] transition-[transform,background-color] duration-150 ${
                isDark
                  ? 'bg-[#252930] hover:bg-[#2F343D] text-[#E5E7EB]'
                  : 'bg-[#F3F4F6] hover:bg-[#E5E7EB] text-[#111827]'
              }`}
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Scrollable sheet body — smooth Apple scrolling + pull-down from anywhere */}
        <div
          ref={scrollRef}
          onPointerDown={(e) => startDrag(e, 'scroll')}
          onPointerMove={moveDrag}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
          className="flex-1 min-h-0 overflow-y-auto px-5 pt-4 pb-7"
          style={{
            paddingBottom: 'calc(28px + env(safe-area-inset-bottom))',
            overscrollBehaviorY: 'contain',
            WebkitOverflowScrolling: 'touch',
          }}
        >
          {children}
        </div>
      </div>
    </div>
  )

  if (!contained && typeof document !== 'undefined') {
    return createPortal(sheetNode, document.body)
  }
  return sheetNode
}

function ZoomedPrivilegeCardModal({
  open,
  onClose,
  onActiveChange,
  profile,
  anchorRef,
  contained = false,
  reducedMotion = false,
}: {
  open: boolean
  onClose: () => void
  onActiveChange?: (active: boolean) => void
  profile: ClientSafeProfile
  anchorRef: React.RefObject<HTMLElement | null>
  contained?: boolean
  reducedMotion?: boolean
}) {
  const [mounted, setMounted] = useState(open)
  const [shown, setShown] = useState(false)
  const [inspectedLevel, setInspectedLevel] = useState<PrivilegeLevel | null>(null)
  const [metrics, setMetrics] = useState<AnchoredBoxMetrics | null>(null)
  const [animatedPoints, setAnimatedPoints] = useState(profile.pointsBalance)
  const [barWidthPct, setBarWidthPct] = useState(0)
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, sx: 48, sy: 28, active: false })
  const [dragY, setDragY] = useState(0)
  const overlayRef = useRef<HTMLDivElement>(null)
  const dragStartYRef = useRef<number | null>(null)

  // Synchronously mount on the very first render when `open` becomes true so there is zero 1-frame gap
  if (open && !mounted) {
    setMounted(true)
  }

  const upcomingLevels: PrivilegeLevel[] =
    profile.level === 'silver'
      ? ['gold', 'platinum']
      : profile.level === 'gold'
        ? ['platinum']
        : []

  const { levels: overlayLevels } = usePrivilegeLevels(profile.programLevels ?? null)
  const displayLevel: PrivilegeLevel = inspectedLevel ?? profile.level
  const isInspectingNext = inspectedLevel !== null
  const def = overlayLevels[displayLevel]
  const nextDef = profile.nextLevel ? overlayLevels[profile.nextLevel] : null
  const targetPct = isInspectingNext
    ? Math.min(100, Math.round((profile.pointsBalance / Math.max(1, def.threshold)) * 100))
    : nextDef
      ? profile.progressPercent
      : 100

  useBodyScrollLock(mounted, contained)

  useLayoutEffect(() => {
    if (!open) return
    onActiveChange?.(true)
    setMetrics(computeAnchoredMetrics(anchorRef.current, overlayRef.current, contained))
  }, [open, anchorRef, contained, onActiveChange])

  useEffect(() => {
    if (open) {
      setDragY(0)
      setTilt({ rx: 0, ry: 0, sx: 48, sy: 28, active: false })
      setInspectedLevel(null)
      setMounted(true)
      onActiveChange?.(true)
      if (reducedMotion) {
        setShown(true)
        setAnimatedPoints(profile.pointsBalance)
        setBarWidthPct(nextDef ? profile.progressPercent : 100)
        return
      }
      setBarWidthPct(0)
      const startFrom = Math.max(0, Math.round(profile.pointsBalance * 0.68))
      setAnimatedPoints(startFrom)

      let raf2 = 0
      const raf1 = requestAnimationFrame(() => {
        setMetrics(computeAnchoredMetrics(anchorRef.current, overlayRef.current, contained))
        raf2 = requestAnimationFrame(() => {
          setShown(true)
          setBarWidthPct(nextDef ? profile.progressPercent : 100)
        })
      })

      // Smooth count-up animation for points inside zoomed card
      const startTime = performance.now()
      const duration = 560
      let countRaf = 0
      const tick = (now: number) => {
        const t = Math.min(1, (now - startTime) / duration)
        const eased = 1 - Math.pow(1 - t, 3)
        setAnimatedPoints(
          Math.round(startFrom + (profile.pointsBalance - startFrom) * eased)
        )
        if (t < 1) {
          countRaf = requestAnimationFrame(tick)
        }
      }
      countRaf = requestAnimationFrame(tick)

      return () => {
        cancelAnimationFrame(raf1)
        cancelAnimationFrame(raf2)
        cancelAnimationFrame(countRaf)
      }
    } else {
      setShown(false)
      setDragY(0)
      setTilt({ rx: 0, ry: 0, sx: 48, sy: 28, active: false })
      if (reducedMotion) {
        setMounted(false)
        onActiveChange?.(false)
        setInspectedLevel(null)
        return
      }
      const timer = setTimeout(() => {
        // Batch unmounting modal + revealing heroCardRef in the exact same commit (zero blink)
        setMounted(false)
        onActiveChange?.(false)
        setInspectedLevel(null)
      }, 470)
      return () => clearTimeout(timer)
    }
  }, [open, reducedMotion, profile.pointsBalance, profile.progressPercent, nextDef, anchorRef, contained, onActiveChange])

  useEffect(() => {
    if (!open || contained) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (inspectedLevel) {
          setInspectedLevel(null)
        } else {
          onClose()
        }
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, contained, onClose, inspectedLevel])

  if (!mounted) return null

  const handleCardPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (reducedMotion) return
    const rect = e.currentTarget.getBoundingClientRect()
    const px = ((e.clientX - rect.left) / rect.width) * 100
    const py = ((e.clientY - rect.top) / rect.height) * 100
    const nx = (px - 50) / 50
    const ny = (py - 50) / 50
    setTilt({
      rx: -ny * 6.5,
      ry: nx * 7.5,
      sx: Math.round(px),
      sy: Math.round(py),
      active: true,
    })

    if (dragStartYRef.current !== null && e.pointerType === 'touch') {
      const dy = e.clientY - dragStartYRef.current
      setDragY(dy * 0.55)
    }
  }

  const handleCardPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'touch') {
      dragStartYRef.current = e.clientY
    }
  }

  const handleCardPointerEnd = () => {
    if (Math.abs(dragY) > 62) {
      dragStartYRef.current = null
      setDragY(0)
      if (isInspectingNext) {
        setInspectedLevel(null)
      } else {
        onClose()
      }
      return
    }
    dragStartYRef.current = null
    setDragY(0)
    setTilt({ rx: 0, ry: 0, sx: 48, sy: 28, active: false })
  }

  // Keep the card anchored right at its exact screen coordinates; reserve clean room below for next cards
  const anchorLeft = metrics?.left ?? 16
  const anchorTop = metrics?.top ?? 132
  const anchorWidth = metrics?.width ?? 358
  const anchorHeight = metrics?.height ?? 206
  const vw = metrics?.viewportWidth ?? 390
  const vh = metrics?.viewportHeight ?? 844

  const bottomReserved = upcomingLevels.length > 0 ? 186 : 44
  const ownCardTop = Math.max(16, Math.min(vh - anchorHeight - bottomReserved, anchorTop))
  const inspectDockTop = vh < 660 ? 14 : 24
  const currentY = !shown ? anchorTop : isInspectingNext ? inspectDockTop : ownCardTop
  const inPlaceZoomScale = isInspectingNext
    ? 1
    : Math.min(1.045, Math.max(1.015, (vw - 16) / anchorWidth))
  const inspectPanelMaxH = Math.max(220, vh - (inspectDockTop + anchorHeight + 14) - 18)

  const selectInspectedLevel = (lvl: PrivilegeLevel | null) => {
    dragStartYRef.current = null
    setDragY(0)
    setTilt({ rx: 0, ry: 0, sx: 48, sy: 28, active: false })
    setInspectedLevel(lvl)
  }

  const inspectWallGradient =
    displayLevel === 'platinum'
      ? 'linear-gradient(180deg, rgba(143, 214, 230, 0) 0%, rgba(143, 214, 230, 0.06) 24%, rgba(143, 214, 230, 0.28) 64%, rgba(143, 214, 230, 0.6) 92%, rgba(224, 250, 255, 0.68) 100%)'
      : 'linear-gradient(180deg, rgba(223, 190, 126, 0) 0%, rgba(223, 190, 126, 0.06) 24%, rgba(223, 190, 126, 0.26) 64%, rgba(223, 190, 126, 0.56) 92%, rgba(251, 240, 211, 0.64) 100%)'
  const inspectWashGradient =
    displayLevel === 'platinum'
      ? 'linear-gradient(0deg, rgba(116, 218, 240, 0.12) 0%, rgba(67, 163, 184, 0.045) 40%, rgba(67, 163, 184, 0) 84%)'
      : 'linear-gradient(0deg, rgba(223, 190, 126, 0.11) 0%, rgba(209, 166, 84, 0.04) 40%, rgba(209, 166, 84, 0) 84%)'

  const modalNode = (
    <div
      ref={overlayRef}
      className={
        contained
          ? 'fixed top-[12px] bottom-[12px] left-[12px] right-[12px] rounded-[43px] overflow-hidden z-[60]'
          : 'fixed inset-0 z-[9995] overflow-hidden'
      }
      style={{
        touchAction: 'none',
        overscrollBehavior: 'none',
      }}
      role="dialog"
      aria-modal="true"
      aria-label={
        isInspectingNext
          ? `Aperçu des privilèges ${def.name}`
          : 'Inspection détaillée de votre carte Privilège'
      }
      onClick={onClose}
    >
      {/* Pre-blurred backdrop animated strictly by GPU opacity (zero backdrop-filter transition jank) */}
      <div
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none"
        style={{
          backgroundColor: 'rgba(8, 12, 20, 0.64)',
          backdropFilter: 'blur(20px)',
          WebkitBackdropFilter: 'blur(20px)',
          opacity: shown ? 1 : 0,
          transition: reducedMotion
            ? 'none'
            : shown
              ? 'opacity 320ms cubic-bezier(0.22, 1, 0.36, 1)'
              : 'opacity 400ms cubic-bezier(0.22, 1, 0.36, 1)',
          willChange: 'opacity',
        }}
      />

      <style>{`
        @keyframes privZoomSubReveal {
          from {
            opacity: 0;
            transform: translate3d(0, 12px, 0) scale(0.985);
          }
          to {
            opacity: 1;
            transform: translate3d(0, 0, 0) scale(1);
          }
        }
      `}</style>

      {/* Pure GPU translate3d positioning wrapper (zero layout 'top' animation) */}
      <div
        style={{
          position: 'absolute',
          left: anchorLeft,
          top: 0,
          width: anchorWidth,
          perspective: 1100,
          transform: `translate3d(0, ${currentY}px, 0)`,
          transition: reducedMotion
            ? 'none'
            : shown
              ? 'transform 420ms cubic-bezier(0.22, 1, 0.36, 1)'
              : 'transform 460ms cubic-bezier(0.22, 1, 0.36, 1)',
          willChange: 'transform',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Main Hero Card Slot (user's own card OR promoted preview card) */}
        <div
          onPointerDown={handleCardPointerDown}
          onPointerMove={handleCardPointerMove}
          onPointerUp={handleCardPointerEnd}
          onPointerCancel={handleCardPointerEnd}
          onPointerLeave={handleCardPointerEnd}
          className="relative rounded-[24px] overflow-hidden p-4 shadow-[0_32px_70px_-14px_rgba(0,0,0,0.68)] select-none"
          style={{
            backgroundImage: def.colors.clientFrameBg,
            border: `1.5px solid ${def.colors.clientFrameBorder}`,
            touchAction: 'none',
            transformOrigin: 'center center',
            opacity: shown ? 1 : isInspectingNext ? 0 : 1,
            transform: shown
              ? `translate3d(0, ${dragY}px, 0) scale(${inPlaceZoomScale}) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`
              : 'translate3d(0, 0, 0) scale(1)',
            transition: reducedMotion
              ? 'none'
              : tilt.active
                ? 'transform 120ms cubic-bezier(0.22, 1, 0.36, 1), opacity 200ms ease-out'
                : shown
                  ? 'transform 420ms cubic-bezier(0.22, 1, 0.36, 1), opacity 220ms ease-out'
                  : 'transform 460ms cubic-bezier(0.22, 1, 0.36, 1), opacity 320ms ease-out',
            willChange: 'transform, opacity',
          }}
        >
          {/* Interactive Specular Sheen Ribbon */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -inset-x-1/4 inset-y-0 z-20"
            style={{
              background:
                'linear-gradient(118deg, rgba(255,255,255,0) 36%, rgba(255,255,255,0.09) 48%, rgba(255,255,255,0.18) 50%, rgba(255,255,255,0.06) 54%, rgba(255,255,255,0) 64%)',
              transform: `translate3d(${(tilt.sx - 50) * 0.75}%, 0, 0)`,
              transition: tilt.active
                ? 'transform 140ms ease-out'
                : 'transform 450ms ease-out',
            }}
          />

          <PrivilegeHeroCardSurface
            level={displayLevel}
            fullName={profile.fullName}
            pointsBalance={profile.pointsBalance}
            nextLevel={isInspectingNext ? null : profile.nextLevel}
            nextThreshold={isInspectingNext ? null : profile.nextThreshold}
            progressPercent={isInspectingNext ? targetPct : profile.progressPercent}
            pointsToNext={profile.pointsToNext}
            displayedPointsOverride={animatedPoints}
            barWidthOverride={isInspectingNext ? targetPct : barWidthPct}
            previewTargetThreshold={isInspectingNext ? def.threshold : undefined}
            ambientCardsOpacity={0.45}
            rightAction={
              <button
                type="button"
                onClick={onClose}
                aria-label="Fermer l'aperçu"
                className="w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 border border-white/15 text-white flex items-center justify-center shrink-0 cursor-pointer active:scale-[0.92] transition-transform"
              >
                <X className="w-4 h-4" />
              </button>
            }
          />
        </div>

        {/* STATE A: Next Tier Cards Underneath User's Zoomed Card */}
        {!isInspectingNext && upcomingLevels.length > 0 && (
          <div
            key="zoom-state-a"
            className="mt-4 space-y-2.5"
            style={{
              opacity: shown ? 1 : 0,
              transform: shown ? 'translate3d(0, 0, 0)' : 'translate3d(0, 10px, 0)',
              transition: reducedMotion
                ? 'none'
                : shown
                  ? 'opacity 300ms cubic-bezier(0.22, 1, 0.36, 1) 80ms, transform 340ms cubic-bezier(0.22, 1, 0.36, 1) 80ms'
                  : 'opacity 180ms ease-out, transform 200ms ease-out',
            }}
          >
            <p className="text-[10.5px] font-semibold uppercase tracking-[0.14em] text-white/55 px-1">
              {upcomingLevels.length > 1 ? 'Prochains niveaux' : 'Niveau supérieur'}
            </p>

            <div
              className={
                upcomingLevels.length > 1 ? 'grid grid-cols-2 gap-2.5' : 'grid grid-cols-1'
              }
            >
              {upcomingLevels.map((lvl) => {
                const tDef = overlayLevels[lvl]
                const remaining = Math.max(0, tDef.threshold - profile.pointsBalance)
                const teaseText =
                  lvl === 'gold'
                    ? '−5 % · Lavage offert'
                    : '−7 % · Plein offert'

                return (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => selectInspectedLevel(lvl)}
                    className={`group relative overflow-hidden rounded-[20px] text-left cursor-pointer active:scale-[0.97] transition-transform duration-150 ease-out ${
                      upcomingLevels.length === 1
                        ? 'p-3.5 flex items-center justify-between gap-3'
                        : 'p-3 space-y-2'
                    }`}
                    style={{
                      backgroundImage: tDef.colors.clientFrameBg,
                      border: `1px solid ${tDef.colors.clientFrameBorder}`,
                      boxShadow: '0 14px 32px -10px rgba(0, 0, 0, 0.5)',
                    }}
                  >
                    <div
                      className={
                        upcomingLevels.length === 1
                          ? 'flex items-center gap-3 min-w-0'
                          : 'flex items-center justify-between gap-2'
                      }
                    >
                      <MetallicLionEmblem
                        level={lvl}
                        width={upcomingLevels.length === 1 ? 42 : 34}
                        height={upcomingLevels.length === 1 ? 28 : 22}
                      />
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span
                            className="inline-flex items-center px-1.5 py-0.5 rounded text-[9.5px] font-extrabold tracking-wider"
                            style={{
                              backgroundImage: tDef.colors.metallicGradient,
                              color: '#111827',
                            }}
                          >
                            {tDef.upperName}
                          </span>
                          <span className="text-[11px] font-semibold text-white/60 tnum">
                            {tDef.threshold} pts
                          </span>
                        </div>
                        {upcomingLevels.length === 1 && (
                          <p className="text-[12px] font-medium text-white/80 mt-1 truncate">
                            {teaseText}
                          </p>
                        )}
                      </div>
                    </div>

                    {upcomingLevels.length > 1 ? (
                      <div>
                        <p className="text-[11px] font-medium text-white/75 leading-snug truncate">
                          {teaseText}
                        </p>
                        <div className="mt-1.5 flex items-center justify-between gap-1">
                          <span
                            className="text-[11px] font-bold tnum"
                            style={{ color: tDef.colors.cardBackAccent }}
                          >
                            Encore {remaining} pts
                          </span>
                          <ChevronRight className="w-3.5 h-3.5 text-white/55 group-hover:translate-x-0.5 transition-transform" />
                        </div>
                      </div>
                    ) : (
                      <div className="flex items-center gap-2 shrink-0">
                        <span
                          className="text-[11.5px] font-bold tnum"
                          style={{ color: tDef.colors.cardBackAccent }}
                        >
                          Encore {remaining} pts
                        </span>
                        <span className="w-7 h-7 rounded-full bg-white/10 border border-white/15 flex items-center justify-center text-white/85">
                          <ChevronRight className="w-4 h-4" />
                        </span>
                      </div>
                    )}
                  </button>
                )
              })}
            </div>
          </div>
        )}

        {/* STATE B: Promoted Next Card Features + Leave / Return Button */}
        {isInspectingNext && (
          <div
            key={`zoom-state-b-${displayLevel}`}
            className="relative mt-3.5 rounded-b-[24px] overflow-hidden"
            style={{
              backgroundImage: inspectWashGradient,
              opacity: shown ? 1 : 0,
              transform: shown ? 'translate3d(0, 0, 0)' : 'translate3d(0, 10px, 0)',
              transition: reducedMotion
                ? 'none'
                : shown
                  ? 'opacity 260ms cubic-bezier(0.22, 1, 0.36, 1), transform 300ms cubic-bezier(0.22, 1, 0.36, 1)'
                  : 'opacity 180ms ease-out, transform 200ms ease-out',
            }}
          >
            {/* Straight fading vertical walls */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 rounded-b-[24px]"
              style={{
                padding: '0 1px 1px 1px',
                background: inspectWallGradient,
                WebkitMask:
                  'linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)',
                WebkitMaskComposite: 'xor',
                maskComposite: 'exclude',
              }}
            />

            <div
              className="relative flex flex-col px-3.5 pt-3.5 pb-3.5"
              style={{ maxHeight: `${inspectPanelMaxH}px` }}
            >
              <div className="mb-2.5 shrink-0">
                <p
                  className="text-[10.5px] font-semibold uppercase tracking-[0.14em] leading-none"
                  style={{ color: def.colors.cardBackAccent }}
                >
                  Aperçu du rang · {def.threshold} pts
                </p>
                <h2 className="text-[16px] font-extrabold text-white tracking-tight leading-tight mt-1.5">
                  Tous les privilèges {def.name}
                </h2>
              </div>

              <div
                className="flex-1 min-h-0 overflow-y-auto space-y-1.5 pr-0.5 pb-4"
                style={{
                  touchAction: 'pan-y',
                  overscrollBehaviorY: 'contain',
                  WebkitOverflowScrolling: 'touch',
                  WebkitMaskImage:
                    'linear-gradient(180deg, #000 0%, #000 86%, transparent 100%)',
                  maskImage:
                    'linear-gradient(180deg, #000 0%, #000 86%, transparent 100%)',
                }}
              >
                {def.benefits.map((b) => (
                  <div
                    key={b}
                    className="flex items-center gap-2.5 px-2.5 py-2 rounded-2xl"
                    style={{
                      backgroundColor: 'rgba(255, 255, 255, 0.045)',
                      border: `1px solid ${
                        displayLevel === 'platinum'
                          ? 'rgba(165, 217, 230, 0.12)'
                          : 'rgba(223, 190, 126, 0.12)'
                      }`,
                    }}
                  >
                    <span
                      className="w-6 h-6 rounded-lg flex items-center justify-center shrink-0"
                      style={{
                        backgroundColor:
                          displayLevel === 'platinum'
                            ? 'rgba(143, 214, 230, 0.13)'
                            : 'rgba(223, 190, 126, 0.13)',
                        border: `1px solid ${
                          displayLevel === 'platinum'
                            ? 'rgba(165, 217, 230, 0.28)'
                            : 'rgba(223, 190, 126, 0.28)'
                        }`,
                        color: def.colors.cardBackAccent,
                      }}
                    >
                      <Check className="w-3.5 h-3.5" strokeWidth={2.5} />
                    </span>
                    <span className="text-[12.5px] font-semibold text-white/95 leading-snug">
                      {b}
                    </span>
                  </div>
                ))}
              </div>

              <div className="mt-3 pt-0.5 shrink-0">
                <button
                  type="button"
                  onClick={() => selectInspectedLevel(null)}
                  className="w-full min-h-[44px] rounded-2xl bg-white/12 hover:bg-white/18 border border-white/20 text-white font-bold text-[13.5px] inline-flex items-center justify-center gap-2 cursor-pointer active:scale-[0.97] transition-transform duration-150 ease-out"
                >
                  <ChevronLeft className="w-4 h-4" />
                  <span>Retour à ma carte</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {!isInspectingNext && (
          <p
            className="text-center text-[11.5px] font-medium text-white/70 mt-3.5 select-none"
            style={{
              opacity: shown ? 1 : 0,
              transition: reducedMotion
                ? 'none'
                : shown
                  ? 'opacity 240ms ease-out 100ms'
                  : 'opacity 120ms ease-out',
            }}
          >
            Touchez à l&apos;extérieur ou glissez pour refermer
          </p>
        )}
      </div>
    </div>
  )

  if (!contained && typeof document !== 'undefined') {
    return createPortal(modalNode, document.body)
  }
  return modalNode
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
  isDark = false,
  autoCssTheme = false,
  onMockupContinue,
  onLoginSuccess,
}: {
  isMockup?: boolean
  reducedMotion?: boolean
  isDark?: boolean
  autoCssTheme?: boolean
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

    // Unlock Web Audio synchronously inside user click so upgrade sound plays automatically after login
    void unlockPrivilegeAudio()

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
      className={`relative flex flex-col justify-center px-4 overflow-x-hidden ${
        isMockup ? 'min-h-full py-5' : 'min-h-[100dvh] py-10'
      }`}
      style={{
        backgroundColor: autoCssTheme
          ? 'var(--priv-login-bg)'
          : isDark
            ? '#0D0E10'
            : '#F5F5F7',
      }}
    >
      <PrivilegeBrandBackdrop
        isDark={isDark}
        contained={isMockup}
        autoCssTheme={autoCssTheme}
      />

      <div className="relative z-10 w-full max-w-[390px] mx-auto my-auto">
        {/* Blended Silver · Gold · Platinum Cards sliding smoothly from right */}
        <div className="flex flex-col items-center text-center mb-5">
          <BlendedCardsHero reducedMotion={reducedMotion} />
          <p
            className={`text-[11px] font-bold uppercase tracking-[0.2em] mt-1 ${
              isDark ? 'text-[#8C9098]' : 'text-[#6B7280]'
            }`}
          >
            IZEM MOTORS · Aéroport d&apos;Alger
          </p>
          <h1
            className={`text-[23px] font-extrabold tracking-tight mt-1 ${
              isDark ? 'text-[#F2F2F7]' : 'text-[#1D1D1F]'
            }`}
          >
            Espace Privilège
          </h1>
          <p
            className={`text-[12px] font-medium mt-1 ${
              isDark ? 'text-[#7E828A]' : 'text-[#6B7280]'
            }`}
          >
            Silver · Gold · Platinum
          </p>
        </div>

        {/* Apple / iOS Login Card matching calm elevated dark surface */}
        <form
          onSubmit={handleSubmit}
          className={`rounded-[24px] p-5 sm:p-6 space-y-4 transition-colors ${
            isDark
              ? 'bg-[#18191C] border border-white/[0.07] shadow-[0_14px_36px_rgba(0,0,0,0.48)]'
              : 'bg-white border border-black/[0.05] shadow-[0_8px_32px_rgba(0,0,0,0.06)]'
          }`}
        >
          <div>
            <label
              htmlFor="priv-username"
              className={`block text-[12px] font-semibold mb-1.5 ${
                isDark ? 'text-[#C6C9D0]' : 'text-[#374151]'
              }`}
            >
              Identifiant client
            </label>
            <div className="relative">
              <User
                className={`w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none ${
                  isDark ? 'text-[#6B7280]' : 'text-[#9CA3AF]'
                }`}
              />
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
                className={`w-full h-11 pl-10 pr-3.5 rounded-[12px] border text-[14px] outline-none transition-colors ${
                  isDark
                    ? 'bg-[#222428] border-white/[0.05] focus:border-[#1898A8] focus:bg-[#26292E] text-[#F2F2F7] placeholder:text-[#6E727A]'
                    : 'bg-[#F5F5F7] border-transparent focus:border-[#0B7584] focus:bg-white text-[#111827] placeholder:text-[#9CA3AF]'
                }`}
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="priv-password"
              className={`block text-[12px] font-semibold mb-1.5 ${
                isDark ? 'text-[#C6C9D0]' : 'text-[#374151]'
              }`}
            >
              Mot de passe
            </label>
            <div className="relative">
              <Lock
                className={`w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none ${
                  isDark ? 'text-[#6B7280]' : 'text-[#9CA3AF]'
                }`}
              />
              <input
                id="priv-password"
                name="password"
                type={showPass ? 'text' : 'password'}
                autoComplete="current-password"
                placeholder="Votre mot de passe"
                value={isMockup ? '••••••••' : password}
                readOnly={isMockup}
                onChange={(e) => setPassword(e.target.value)}
                className={`w-full h-11 pl-10 pr-10 rounded-[12px] border text-[14px] outline-none transition-colors ${
                  isDark
                    ? 'bg-[#222428] border-white/[0.05] focus:border-[#1898A8] focus:bg-[#26292E] text-[#F2F2F7] placeholder:text-[#6E727A]'
                    : 'bg-[#F5F5F7] border-transparent focus:border-[#0B7584] focus:bg-white text-[#111827] placeholder:text-[#9CA3AF]'
                }`}
              />
              <button
                type="button"
                onClick={() => setShowPass((v) => !v)}
                aria-label={showPass ? 'Masquer' : 'Afficher'}
                className={`absolute right-2.5 top-1/2 -translate-y-1/2 w-7 h-7 rounded-lg flex items-center justify-center cursor-pointer ${
                  isDark
                    ? 'text-[#7E828A] hover:text-white'
                    : 'text-[#6B7280] hover:text-[#111827]'
                }`}
              >
                {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {errorMsg && (
            <div
              role="alert"
              className={`rounded-xl border px-3.5 py-2.5 text-[12.5px] font-medium ${
                isDark
                  ? 'bg-red-950/60 border-red-500/30 text-red-300'
                  : 'bg-red-50 border-red-200 text-red-700'
              }`}
            >
              {errorMsg}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className={`w-full h-11 rounded-[12px] text-[14px] font-semibold tracking-tight flex items-center justify-center gap-2 cursor-pointer active:scale-[0.98] transition-[transform,background-color] disabled:opacity-60 ${
              isDark
                ? 'bg-[#0B7584] hover:bg-[#0D8494] text-white'
                : 'bg-[#111827] hover:bg-[#1F2937] text-white'
            }`}
          >
            {submitting ? 'Connexion…' : isMockup ? 'Accéder à l’aperçu' : 'Accéder à ma carte'}
          </button>
        </form>

        <p
          className={`text-center text-[11.5px] mt-5 leading-relaxed px-4 ${
            isDark ? 'text-[#7E828A]' : 'text-[#6B7280]'
          }`}
        >
          Connexion mémorisée automatiquement · Tout nouveau membre démarre en Silver.
        </p>
      </div>
    </div>
  )
}

const EDGE_PULSE_STYLES: Record<
  PrivilegeLevel,
  { rim: string; glow: string; wash: string }
> = {
  silver: {
    rim: 'rgba(226, 232, 240, 0.58)',
    glow: 'rgba(203, 213, 225, 0.36)',
    wash: 'rgba(148, 163, 184, 0.14)',
  },
  gold: {
    rim: 'rgba(255, 241, 198, 0.68)',
    glow: 'rgba(226, 192, 122, 0.44)',
    wash: 'rgba(212, 168, 83, 0.18)',
  },
  platinum: {
    rim: 'rgba(224, 250, 255, 0.72)',
    glow: 'rgba(116, 220, 240, 0.46)',
    wash: 'rgba(67, 163, 184, 0.19)',
  },
}

function buildProfileSignature(p: ClientSafeProfile): string {
  return `${p.id}|${p.level}|${p.lastSeenLevel}|${p.levelUpPending}|${p.levelUpFrom}|${p.pointsBalance}|${p.rentalsCount}|${p.username}|${p.fullName}|${p.googleReviewStatus}`
}

function PrivilegeEdgeLightPulse({
  pulse,
  contained,
  reducedMotion,
  onDone,
}: {
  pulse: { key: number; level: PrivilegeLevel } | null
  contained: boolean
  reducedMotion: boolean
  onDone: () => void
}) {
  useEffect(() => {
    if (!pulse) return
    const timer = setTimeout(onDone, reducedMotion ? 420 : 1280)
    return () => clearTimeout(timer)
  }, [pulse, reducedMotion, onDone])

  if (!pulse) return null
  const palette = EDGE_PULSE_STYLES[pulse.level]

  const node = (
    <div
      key={pulse.key}
      aria-hidden="true"
      className={
        contained
          ? 'pointer-events-none fixed top-[12px] bottom-[12px] left-[12px] right-[12px] rounded-[43px] overflow-hidden z-[75]'
          : 'pointer-events-none fixed inset-0 overflow-hidden z-[9998]'
      }
    >
      <style>{`@keyframes privEdgePulse{0%{opacity:0;transform:scale(1.018)}20%{opacity:1;transform:scale(1)}46%{opacity:0.82;transform:scale(1)}100%{opacity:0;transform:scale(1)}}`}</style>
      <div
        className="w-full h-full rounded-[inherit]"
        style={{
          boxShadow: `inset 0 0 0 1.5px ${palette.rim}, inset 0 0 28px 2px ${palette.glow}, inset 0 0 72px 8px ${palette.wash}`,
          animation: reducedMotion
            ? 'privEdgePulse 400ms ease-out both'
            : 'privEdgePulse 1250ms cubic-bezier(0.22, 1, 0.36, 1) both',
        }}
      />
    </div>
  )

  if (!contained && typeof document !== 'undefined') {
    return createPortal(node, document.body)
  }
  return node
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
  /** Theme override for admin mockup preview; defaults to 'auto' (reads device dark/light mode) */
  forceTheme?: 'auto' | 'light' | 'dark'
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
  forceTheme = 'auto',
}: PrivilegeClientViewProps) {
  const [liveProfile, setLiveProfile] = useState<ClientSafeProfile | null>(initialProfile)
  const [checkingAuth, setCheckingAuth] = useState(
    !isMockup && externalProfile === undefined && !initialChecked
  )
  const [introMode, setIntroMode] = useState<'intro' | 'replay' | 'level-up' | null>(null)
  const [reducedMotion, setReducedMotion] = useState(false)
  const [systemDark, setSystemDark] = useState(false)
  const [themePref, setThemePref] = useState<'auto' | 'light' | 'dark'>('auto')

  useEffect(() => {
    if (typeof window === 'undefined') return
    setReducedMotion(window.matchMedia('(prefers-reduced-motion: reduce)').matches)

    if (!isMockup) {
      try {
        const saved = window.localStorage.getItem('izem-priv-theme')
        if (saved === 'auto' || saved === 'light' || saved === 'dark') {
          setThemePref(saved)
          document.querySelector('main.priv-shell')?.setAttribute('data-priv-theme', saved)
        }
      } catch {
        // ignore storage restrictions
      }
    }

    const themeMq = window.matchMedia('(prefers-color-scheme: dark)')
    setSystemDark(themeMq.matches)
    const onThemeChange = (e: MediaQueryListEvent) => setSystemDark(e.matches)
    if (typeof themeMq.addEventListener === 'function') {
      themeMq.addEventListener('change', onThemeChange)
      return () => themeMq.removeEventListener('change', onThemeChange)
    }
    themeMq.addListener(onThemeChange)
    return () => themeMq.removeListener(onThemeChange)
  }, [isMockup])

  const updateThemePreference = useCallback(
    (next: 'auto' | 'light' | 'dark') => {
      setThemePref(next)
      if (!isMockup && typeof window !== 'undefined') {
        try {
          window.localStorage.setItem('izem-priv-theme', next)
        } catch {
          // ignore
        }
        document.querySelector('main.priv-shell')?.setAttribute('data-priv-theme', next)
      }
    },
    [isMockup]
  )

  const resolvedPref = forceTheme !== 'auto' ? forceTheme : themePref
  const isDark = resolvedPref === 'dark' ? true : resolvedPref === 'light' ? false : systemDark

  // Bottom sheets, anchored hero card ref, & zoomed / upgrade overlay state
  const heroCardRef = useRef<HTMLElement>(null)
  const [zoomedCardOpen, setZoomedCardOpen] = useState(false)
  const [zoomModalMounted, setZoomModalMounted] = useState(false)
  const [upgradeCeremonyOpen, setUpgradeCeremonyOpen] = useState(false)
  const [edgePulse, setEdgePulse] = useState<{ key: number; level: PrivilegeLevel } | null>(null)
  const [sheetBenefits, setSheetBenefits] = useState(false)
  const [sheetRentals, setSheetRentals] = useState(false)
  const [sheetReview, setSheetReview] = useState(false)
  const [sheetAssistance, setSheetAssistance] = useState(false)
  const [sheetFleet, setSheetFleet] = useState(false)
  const [selectedFleetVehicle, setSelectedFleetVehicle] = useState<Vehicle | null>(null)
  const [liveFleetStatus, setLiveFleetStatus] = useState<Record<number, 'available' | 'rented'>>({})
  const [sheetProfile, setSheetProfile] = useState(false)
  const [profileSubView, setProfileSubView] = useState<'main' | 'username' | 'password'>('main')
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false)
  useBodyScrollLock(showLogoutConfirm, isMockup)

  // Review flow state (compose empty -> 2s copy notice -> Google Maps -> confirm)
  const [selectedStar, setSelectedStar] = useState<number>(5)
  const [reviewComment, setReviewComment] = useState('')
  const [reviewStep, setReviewStep] = useState<'compose' | 'redirecting' | 'confirm' | 'done'>('compose')
  const [reviewCopied, setReviewCopied] = useState(false)
  const [reviewSaving, setReviewSaving] = useState(false)
  const reviewRedirectTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    return () => {
      if (reviewRedirectTimerRef.current) {
        clearTimeout(reviewRedirectTimerRef.current)
      }
    }
  }, [])

  // Profile self-service account edit state
  const [editUsername, setEditUsername] = useState('')
  const [usernameSaving, setUsernameSaving] = useState(false)
  const [usernameMsg, setUsernameMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null)
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassFields, setShowPassFields] = useState(false)
  const [passwordSaving, setPasswordSaving] = useState(false)
  const [passwordMsg, setPasswordMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null)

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

  const hasLiveProfile = Boolean(liveProfile)
  const lastProfileSigRef = useRef<string>(
    initialProfile ? buildProfileSignature(initialProfile) : ''
  )
  useEffect(() => {
    lastProfileSigRef.current = liveProfile ? buildProfileSignature(liveProfile) : ''
  }, [liveProfile])

  // Real-time live sync: polls /api/privilege/me while foregrounded + syncs on focus/visibility/pageshow,
  // so clients receive admin point additions & level-up ceremonies immediately WITHOUT manual refresh.
  useEffect(() => {
    if (isMockup || externalProfile !== undefined || typeof window === 'undefined') return
    if (!hasLiveProfile) return

    let disposed = false
    let inFlight = false

    const syncFreshProfile = async () => {
      if (disposed || inFlight || upgradeCeremonyOpen) return
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return
      inFlight = true
      try {
        const res = await fetch('/api/privilege/me', { cache: 'no-store' })
        if (!res.ok) return
        const data = await res.json().catch(() => ({}))
        const nextProfile = data?.profile as ClientSafeProfile | undefined
        if (!nextProfile || disposed) return
        const nextSig = buildProfileSignature(nextProfile)
        if (nextSig !== lastProfileSigRef.current) {
          lastProfileSigRef.current = nextSig
          setLiveProfile(nextProfile)
        }
      } catch {
        // ignore transient network check
      } finally {
        inFlight = false
      }
    }

    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        void syncFreshProfile()
      }
    }
    const onFocusOrPageShow = () => {
      void syncFreshProfile()
    }

    // Unlock Web Audio cleanly on first client gesture anywhere on dashboard
    const onFirstGesture = () => {
      void unlockPrivilegeAudio()
    }

    const intervalId = setInterval(() => {
      void syncFreshProfile()
    }, 3000)

    document.addEventListener('visibilitychange', onVisibility)
    window.addEventListener('focus', onFocusOrPageShow)
    window.addEventListener('pageshow', onFocusOrPageShow)
    window.addEventListener('online', onFocusOrPageShow)
    window.addEventListener('pointerdown', onFirstGesture, { passive: true, once: true })
    window.addEventListener('touchstart', onFirstGesture, { passive: true, once: true })

    return () => {
      disposed = true
      clearInterval(intervalId)
      document.removeEventListener('visibilitychange', onVisibility)
      window.removeEventListener('focus', onFocusOrPageShow)
      window.removeEventListener('pageshow', onFocusOrPageShow)
      window.removeEventListener('online', onFocusOrPageShow)
      window.removeEventListener('pointerdown', onFirstGesture)
      window.removeEventListener('touchstart', onFirstGesture)
    }
  }, [isMockup, externalProfile, hasLiveProfile, upgradeCeremonyOpen])

  const activeProfile: ClientSafeProfile | null = isMockup
    ? mockupScreen === 'login'
      ? null
      : MOCKUP_PROFILES[initialThemeLevel]
    : externalProfile !== undefined
      ? externalProfile
      : liveProfile

  const { levels: liveLevels } = usePrivilegeLevels(activeProfile?.programLevels ?? null)

  // Launch Luxury Level-Up Ceremony automatically whenever unacknowledged promotion is pending.
  // Never auto-dismissed or skipped; stays open until the user taps "Continuer".
  useEffect(() => {
    if (isMockup || !activeProfile || typeof window === 'undefined') return

    if (activeProfile.levelUpPending && activeProfile.levelUpFrom) {
      setIntroMode(null)
      setZoomedCardOpen(false)
      setSheetProfile(false)
      setSheetBenefits(false)
      setSheetRentals(false)
      setSheetReview(false)
      setSheetAssistance(false)
      setShowLogoutConfirm(false)
      const raf = requestAnimationFrame(() => {
        setUpgradeCeremonyOpen(true)
      })
      return () => cancelAnimationFrame(raf)
    }
  }, [isMockup, activeProfile?.id, activeProfile?.level, activeProfile?.levelUpPending, activeProfile?.levelUpFrom])

  const handleAcknowledgeLevel = useCallback(async (): Promise<boolean> => {
    try {
      const res = await fetch('/api/privilege/ack-level', {
        method: 'POST',
        cache: 'no-store',
      })
      return res.ok
    } catch {
      return false
    }
  }, [])

  const handleUpgradeCeremonyFinish = useCallback(() => {
    setUpgradeCeremonyOpen(false)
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
  }, [])

  const handleIntroFinish = useCallback(() => {
    setIntroMode(null)
  }, [])

  const handleLogout = async () => {
    setShowLogoutConfirm(false)
    setSheetProfile(false)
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

  const openProfileSheet = () => {
    if (!activeProfile) return
    setEditUsername(activeProfile.username)
    setUsernameMsg(null)
    setCurrentPassword('')
    setNewPassword('')
    setConfirmPassword('')
    setShowPassFields(false)
    setPasswordMsg(null)
    setShowLogoutConfirm(false)
    setProfileSubView('main')
    setSheetProfile(true)
  }

  const handleSaveUsername = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!activeProfile) return
    if (isMockup) {
      setUsernameMsg({ type: 'ok', text: 'Aperçu démo : identifiant prêt à être modifié.' })
      return
    }
    const clean = editUsername.trim().toLowerCase()
    if (!/^[a-z0-9._-]{3,32}$/.test(clean)) {
      setUsernameMsg({
        type: 'err',
        text: '3 à 32 caractères autorisés (lettres, chiffres, point, tiret).',
      })
      return
    }
    if (clean === activeProfile.username) {
      setUsernameMsg({ type: 'err', text: 'Saisissez un nouvel identifiant.' })
      return
    }
    setUsernameSaving(true)
    setUsernameMsg(null)
    try {
      const res = await fetch('/api/privilege/account', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: clean }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        setUsernameMsg({ type: 'err', text: data.error || 'Modification impossible.' })
        return
      }
      if (data.profile) setLiveProfile(data.profile as ClientSafeProfile)
      setEditUsername(clean)
      setUsernameMsg({ type: 'ok', text: 'Identifiant mis à jour et synchronisé.' })
    } catch {
      setUsernameMsg({ type: 'err', text: 'Erreur réseau. Réessayez.' })
    } finally {
      setUsernameSaving(false)
    }
  }

  const handleSavePassword = async (e: React.FormEvent) => {
    e.preventDefault()
    if (isMockup) {
      setPasswordMsg({ type: 'ok', text: 'Aperçu démo : mot de passe prêt à être modifié.' })
      return
    }
    if (!currentPassword || !newPassword) {
      setPasswordMsg({ type: 'err', text: 'Remplissez votre mot de passe actuel et le nouveau.' })
      return
    }
    if (newPassword.length < 6) {
      setPasswordMsg({ type: 'err', text: 'Le nouveau mot de passe doit contenir au moins 6 caractères.' })
      return
    }
    if (newPassword !== confirmPassword) {
      setPasswordMsg({ type: 'err', text: 'Les deux mots de passe ne correspondent pas.' })
      return
    }
    setPasswordSaving(true)
    setPasswordMsg(null)
    try {
      const res = await fetch('/api/privilege/account', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ currentPassword, newPassword }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        setPasswordMsg({ type: 'err', text: data.error || 'Modification impossible.' })
        return
      }
      if (data.profile) setLiveProfile(data.profile as ClientSafeProfile)
      setCurrentPassword('')
      setNewPassword('')
      setConfirmPassword('')
      setPasswordMsg({ type: 'ok', text: 'Mot de passe mis à jour avec succès.' })
    } catch {
      setPasswordMsg({ type: 'err', text: 'Erreur réseau. Réessayez.' })
    } finally {
      setPasswordSaving(false)
    }
  }

  const copyReviewText = async (text: string) => {
    const clean = text.trim()
    if (!clean || typeof document === 'undefined') return false

    // Try modern Clipboard API first (HTTPS / localhost)
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(clean)
        setReviewCopied(true)
        return true
      } catch {
        // Fall through to execCommand fallback
      }
    }

    // Fallback for HTTP LAN testing (e.g. http://192.168.100.7:3000) & older mobile webviews
    try {
      const ta = document.createElement('textarea')
      ta.value = clean
      ta.setAttribute('readonly', '')
      ta.style.position = 'fixed'
      ta.style.left = '-9999px'
      ta.style.top = '0'
      document.body.appendChild(ta)
      ta.focus()
      ta.select()
      const ok = document.execCommand('copy')
      document.body.removeChild(ta)
      if (ok) {
        setReviewCopied(true)
        return true
      }
    } catch {
      // Ignore if clipboard blocked
    }
    return false
  }

  const submitGoogleReviewEvent = async (
    status: 'clicked' | 'declared_published' | 'private_feedback'
  ) => {
    if (isMockup) return
    setReviewSaving(true)
    try {
      const res = await fetch('/api/privilege/review', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        keepalive: true,
        body: JSON.stringify({
          status,
          rating: selectedStar || 5,
          comment: reviewComment.trim(),
        }),
      })
      const data = await res.json().catch(() => ({}))
      if (res.ok && data.profile) {
        setLiveProfile(data.profile as ClientSafeProfile)
      }
    } catch {
      // keep non-blocking for external Google Maps navigation
    } finally {
      setReviewSaving(false)
    }
  }

  const openGoogleUrlNow = () => {
    if (reviewRedirectTimerRef.current) {
      clearTimeout(reviewRedirectTimerRef.current)
      reviewRedirectTimerRef.current = null
    }
    if (typeof window !== 'undefined') {
      window.open(PRIVILEGE_GOOGLE_REVIEWS.reviewUrl, '_blank', 'noopener,noreferrer')
    }
    setReviewStep('confirm')
  }

  const handleOpenGoogleReview = async () => {
    const typed = reviewComment.trim()
    if (typed) {
      await copyReviewText(typed)
    } else {
      setReviewCopied(false)
    }
    void submitGoogleReviewEvent('clicked')
    setReviewStep('redirecting')

    if (reviewRedirectTimerRef.current) {
      clearTimeout(reviewRedirectTimerRef.current)
    }
    reviewRedirectTimerRef.current = setTimeout(() => {
      openGoogleUrlNow()
    }, 2000)
  }

  const handleConfirmGooglePublished = async () => {
    await submitGoogleReviewEvent('declared_published')
    setReviewStep('done')
  }

  const handleSendPrivateFeedback = async () => {
    await submitGoogleReviewEvent('private_feedback')
    setReviewStep('done')
  }

  if (checkingAuth) {
    return (
      <div
        className="relative min-h-[100dvh] flex flex-col items-center justify-center px-6"
        style={{
          backgroundColor:
            forceTheme === 'auto'
              ? 'var(--priv-bg)'
              : isDark
                ? '#0D0E10'
                : '#F7F6F2',
        }}
      >
        <PrivilegeBrandBackdrop
          isDark={isDark}
          contained={isMockup}
          autoCssTheme={forceTheme === 'auto'}
        />
        <div className="relative z-10 w-[78px] mb-4 animate-pulse">
          <PrivilegeCard level={initialThemeLevel} variant="medium" tilt={-6} />
        </div>
        <p
          className={`relative z-10 text-[13px] font-medium ${
            isDark ? 'text-[#7E828A]' : 'text-[#6B7280]'
          }`}
        >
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
        isDark={isDark}
        autoCssTheme={forceTheme === 'auto'}
        onMockupContinue={() => onMockupScreenChange?.('home')}
        onLoginSuccess={(prof) => setLiveProfile(prof)}
      />
    )
  }

  const def = liveLevels[activeProfile.level]
  const nextDef = activeProfile.nextLevel ? liveLevels[activeProfile.nextLevel] : null
  const recentRentals = activeProfile.rentals.slice(0, 3)
  const lightShell = TIER_SHELL_STYLES[activeProfile.level]
  const darkShell = TIER_SHELL_DARK_STYLES[activeProfile.level]
  const shellStyle = isDark ? darkShell : lightShell
  const tierAccentColor = isDark ? darkShell.accentText : def.colors.accentText
  const tierBadgeBg = isDark ? darkShell.badgeBg : def.colors.badgeBg
  const tierBadgeText = isDark ? darkShell.badgeText : def.colors.badgeText
  const tierBadgeBorder = isDark ? darkShell.badgeBorder : def.colors.badgeBorder
  const tierBannerGradient = isDark ? darkShell.bannerGradient : def.colors.bannerGradient

  return (
    <div
      data-priv-mode={isDark ? 'dark' : 'light'}
      className={`relative overflow-hidden ${
        isMockup ? 'min-h-full pb-6' : 'min-h-[100dvh] pb-8'
      }`}
      style={{
        backgroundColor:
          forceTheme === 'auto'
            ? 'var(--priv-bg)'
            : isDark
              ? '#0D0E10'
              : '#F7F6F2',
        color:
          forceTheme === 'auto'
            ? 'var(--priv-text)'
            : isDark
              ? '#F2F2F7'
              : '#111827',
      }}
    >
      <PrivilegeBrandBackdrop
        isDark={isDark}
        contained={isMockup}
        autoCssTheme={forceTheme === 'auto'}
      />

      <div className="relative z-10 w-full max-w-[430px] mx-auto px-4 pt-3.5 space-y-4">
        {/* Top App Bar with whisper-thin hairline separator */}
        <header
          className={`flex items-center justify-between gap-2.5 pb-3 border-b ${
            isDark ? 'border-white/[0.07]' : 'border-black/[0.055]'
          }`}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <div
              className="w-10 h-10 rounded-full flex items-center justify-center shrink-0"
              style={{
                background: isDark
                  ? 'linear-gradient(145deg, #106F7C 0%, #09454E 100%)'
                  : 'linear-gradient(145deg, #0D8191 0%, #095863 100%)',
                boxShadow: isDark
                  ? '0 0 0 1px rgba(255, 255, 255, 0.08)'
                  : '0 1px 3px rgba(0, 0, 0, 0.12)',
              }}
            >
              <MetallicLionEmblem
                level={activeProfile.level}
                width={26}
                height={18}
              />
            </div>
            <div className="min-w-0">
              <p
                className={`text-[13px] font-extrabold tracking-wide leading-tight truncate ${
                  isDark ? 'text-[#F2F2F7]' : 'text-[#0F172A]'
                }`}
              >
                IZEM{' '}
                <span className={isDark ? 'text-[#4FAFC0]' : 'text-[#0B7584]'}>
                  MOTORS
                </span>
              </p>
              <p
                className={`text-[11px] font-medium leading-tight truncate ${
                  isDark ? 'text-[#7E828A]' : 'text-[#6B7280]'
                }`}
              >
                Aéroport d&apos;Alger
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                setSelectedFleetVehicle(null)
                setSheetFleet(true)
                if (!isMockup) {
                  fetch('/api/fleet', { cache: 'no-store' })
                    .then((r) => (r.ok ? r.json() : null))
                    .then((rows) => {
                      if (Array.isArray(rows)) {
                        const map: Record<number, 'available' | 'rented'> = {}
                        for (const item of rows) {
                          if (typeof item?.id === 'number' && (item.status === 'available' || item.status === 'rented')) {
                            map[item.id] = item.status
                          }
                        }
                        setLiveFleetStatus(map)
                      }
                    })
                    .catch(() => {})
                }
              }}
              title="Découvrir les véhicules disponibles"
              aria-label="Voir la flotte disponible"
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full border cursor-pointer active:scale-[0.96] transition-transform shrink-0 ${
                isDark
                  ? 'bg-[#18191C] border-white/[0.08] hover:bg-[#222428] text-[#F2F2F7]'
                  : 'bg-white border-black/[0.06] shadow-2xs hover:bg-black/[0.02] text-[#111827]'
              }`}
            >
              <Car className={`w-3.5 h-3.5 ${isDark ? 'text-[#7AD0DD]' : 'text-[#0B7584]'}`} />
              <span className="text-[12px] font-semibold">Flotte</span>
            </button>

            <button
              type="button"
              onClick={openProfileSheet}
              title="Mon compte Privilège"
              aria-label="Ouvrir mon profil"
              className={`inline-flex items-center gap-2 pl-1 pr-2.5 py-1 rounded-full border cursor-pointer active:scale-[0.96] transition-transform shrink-0 ${
                isDark
                  ? 'bg-[#18191C] border-white/[0.08] hover:bg-[#222428]'
                  : 'bg-white border-black/[0.06] shadow-2xs hover:bg-black/[0.02]'
              }`}
            >
              <span
                className={`w-7 h-7 rounded-full text-white text-[11px] font-bold flex items-center justify-center ${
                  isDark ? 'bg-[#2A2D34]' : 'bg-[#0F172A]'
                }`}
              >
                {activeProfile.initials}
              </span>
              <span
                className={`text-[12px] font-semibold ${
                  isDark ? 'text-[#F2F2F7]' : 'text-[#111827]'
                }`}
              >
                Profil
              </span>
            </button>
          </div>
        </header>

        {/* Greeting */}
        <section className="pt-0.5">
          <p
            className={`text-[13.5px] font-medium ${
              isDark ? 'text-[#8E98A6]' : 'text-[#6B7280]'
            }`}
          >
            Bonjour, {activeProfile.firstName}
          </p>
          <h1
            className={`text-[24px] font-bold tracking-tight leading-[1.15] mt-0.5 ${
              isDark ? 'text-[#F9FAFB]' : 'text-[#111827]'
            }`}
          >
            Votre niveau est{' '}
            <span style={{ color: tierAccentColor }}>{def.name}</span>
          </h1>
        </section>

        {/* Blurred Metallic Card Backdrop Hero Container — Clickable for smooth in-place zoom inspect */}
        <div className="relative">
          {/* Very subtle soft white studio lift underneath the hero card in dark mode */}
          {isDark && (
            <div
              aria-hidden="true"
              className={`pointer-events-none absolute -inset-x-2 -top-1 -bottom-3 rounded-[30px] transition-opacity duration-200 ${
                zoomedCardOpen || zoomModalMounted || upgradeCeremonyOpen
                  ? 'opacity-0'
                  : 'opacity-100'
              }`}
              style={{
                background:
                  'radial-gradient(ellipse 84% 62% at 50% 64%, rgba(255, 255, 255, 0.085) 0%, rgba(255, 255, 255, 0.03) 48%, transparent 76%)',
                filter: 'blur(14px)',
              }}
            />
          )}

          <section
            ref={heroCardRef}
            aria-label="Ma carte Privilège"
            role="button"
            tabIndex={0}
            onClick={() => setZoomedCardOpen(true)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault()
                setZoomedCardOpen(true)
              }
            }}
            className={`relative rounded-[24px] overflow-hidden p-4 cursor-pointer active:scale-[0.985] transition-transform duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0B7584] ${
              zoomedCardOpen || zoomModalMounted || upgradeCeremonyOpen
                ? 'opacity-0 pointer-events-none'
                : 'opacity-100'
            }`}
            style={{
              backgroundImage: def.colors.clientFrameBg,
              border: isDark
                ? '1px solid rgba(255, 255, 255, 0.13)'
                : `1px solid ${def.colors.clientFrameBorder}`,
              boxShadow: isDark
                ? '0 16px 36px -14px rgba(0, 0, 0, 0.8), 0 8px 24px -10px rgba(255, 255, 255, 0.075)'
                : '0 14px 34px -12px rgba(15, 23, 42, 0.36)',
            }}
          >
            <PrivilegeHeroCardSurface
              level={activeProfile.level}
              fullName={activeProfile.fullName}
              pointsBalance={activeProfile.pointsBalance}
              nextLevel={activeProfile.nextLevel}
              nextThreshold={activeProfile.nextThreshold}
              progressPercent={activeProfile.progressPercent}
              pointsToNext={activeProfile.pointsToNext}
              rightAction={
                !isMockup ? (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation()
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
                ) : undefined
              }
            />
          </section>
        </div>

        {/* Unified Tier & 3 Features Sculpted Metallic Container (Niveau [Level] above 3 nested sub-cards) */}
        <section
          aria-label={`Niveau ${def.name} et aperçu de vos avantages`}
          className="relative isolate rounded-[24px] overflow-hidden"
          style={{
            backgroundImage: shellStyle.surfaceBg,
            boxShadow: shellStyle.outerShadow,
          }}
        >
          {/* Directional Apple metallic perimeter bevel (mask-composite exclude: sharp specular top/corner, soft grey falloff) */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 rounded-[inherit] p-[1.5px] z-20"
            style={{
              background: shellStyle.wallGradient,
              WebkitMask:
                'linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)',
              WebkitMaskComposite: 'xor',
              maskComposite: 'exclude',
            }}
          />

          {/* Top-left Apple studio specular corner glint */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-0 left-0 w-24 h-24 rounded-tl-[24px] z-10"
            style={{ background: shellStyle.cornerFlare }}
          />

          {/* Subtle upper catchlight hairline */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-0 left-6 right-10 h-px z-20"
            style={{ background: shellStyle.topCatchlight }}
          />

          {/* Top Half: Niveau [Silver/Gold/Platinum] Summary Trigger (shares upper & side metallic walls seamlessly) */}
          <button
            type="button"
            onClick={() => setSheetBenefits(true)}
            className={`relative z-10 w-full px-4 py-3.5 flex items-center justify-between gap-3 text-left active:opacity-80 transition-[background-color,opacity] duration-150 cursor-pointer ${
              isDark ? 'hover:bg-white/[0.04]' : 'hover:bg-white/40'
            }`}
          >
            <div className="flex items-center gap-3 min-w-0">
              <div
                className="w-10 h-10 rounded-full flex items-center justify-center shrink-0 shadow-2xs"
                style={{
                  backgroundColor: tierBadgeBg,
                  color: tierBadgeText,
                  border: `1px solid ${tierBadgeBorder}`,
                }}
              >
                <Award className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <p
                  className={`text-[14px] font-bold leading-tight ${
                    isDark ? 'text-[#F3F4F6]' : 'text-[#111827]'
                  }`}
                >
                  Niveau {def.name}
                </p>
                <p
                  className={`text-[12px] mt-0.5 truncate ${
                    isDark ? 'text-[#9CA3AF]' : 'text-[#6B7280]'
                  }`}
                >
                  {def.benefits.length} avantages actifs sur votre carte
                </p>
              </div>
            </div>
            <ChevronRight
              className={`w-4 h-4 shrink-0 ${
                isDark ? 'text-[#6B7280]' : 'text-[#9CA3AF]'
              }`}
            />
          </button>

          {/* Whisper-thin barely visible divider between Niveau header and the feature sub-shapes */}
          {def.highlights.length > 0 && (
            <>
              <div
                aria-hidden="true"
                className="relative z-10 mx-3.5 h-px"
                style={{
                  background: isDark
                    ? 'linear-gradient(90deg, transparent 0%, rgba(255, 255, 255, 0.085) 18%, rgba(255, 255, 255, 0.085) 82%, transparent 100%)'
                    : 'linear-gradient(90deg, transparent 0%, rgba(15, 23, 42, 0.065) 18%, rgba(15, 23, 42, 0.065) 82%, transparent 100%)',
                }}
              />

              {/* Bottom Half: Nested Feature Sub-Shapes Inside the Main Container */}
              <div
                className={`relative z-10 grid gap-2 p-2.5 ${
                  def.highlights.length === 1
                    ? 'grid-cols-1'
                    : def.highlights.length === 2
                      ? 'grid-cols-2'
                      : 'grid-cols-3'
                }`}
              >
                {def.highlights.map((h) => (
                  <button
                    key={h.id}
                    type="button"
                    onClick={() => setSheetBenefits(true)}
                    style={{
                      backgroundColor: shellStyle.subCardBg,
                      border: `1px solid ${shellStyle.subCardBorder}`,
                      boxShadow: isDark
                        ? '0 4px 12px -2px rgba(0, 0, 0, 0.45), 0 1px 0 rgba(255, 255, 255, 0.06) inset'
                        : '0 2px 8px -2px rgba(15, 23, 42, 0.05), 0 1px 0 rgba(255, 255, 255, 0.9) inset',
                    }}
                    className={`rounded-[16px] px-2 py-3 flex flex-col items-center justify-center text-center gap-1.5 min-h-[80px] active:scale-[0.96] transition-[transform,filter,background-color] duration-150 ease-out cursor-pointer ${
                      isDark ? 'hover:brightness-115' : 'hover:bg-white'
                    }`}
                  >
                    <HighlightTileIcon icon={h.icon} color={tierAccentColor} />
                    <span
                      className={`text-[11.5px] font-semibold leading-[1.2] break-words ${
                        isDark ? 'text-[#F3F4F6]' : 'text-[#111827]'
                      }`}
                    >
                      {h.label}
                    </span>
                  </button>
                ))}
              </div>
            </>
          )}
        </section>

        {/* Historique de locations — Open editorial list directly on canvas (no outer box) */}
        <button
          type="button"
          aria-label="Historique de locations"
          onClick={() => setSheetRentals(true)}
          className="w-full text-left px-1 py-1 active:opacity-75 transition-opacity duration-150 cursor-pointer group"
        >
          <div className="flex items-center justify-between gap-2 mb-2">
            <h2
              className={`text-[14.5px] font-bold tracking-tight ${
                isDark ? 'text-[#F2F2F7]' : 'text-[#111827]'
              }`}
            >
              Historique de locations
            </h2>
            {activeProfile.rentals.length > 0 ? (
              <span
                className={`inline-flex items-center gap-1 text-[11.5px] font-semibold shrink-0 ${
                  isDark
                    ? 'text-[#7AD0DD] group-hover:text-[#98DCE6]'
                    : 'text-[#0B7584] group-hover:text-[#085B67]'
                }`}
              >
                Voir tout ({activeProfile.rentals.length})
                <ChevronRight className="w-3.5 h-3.5" />
              </span>
            ) : (
              <ChevronRight
                className={`w-4 h-4 shrink-0 ${
                  isDark ? 'text-[#6E727A]' : 'text-[#9CA3AF]'
                }`}
              />
            )}
          </div>

          {recentRentals.length === 0 ? (
            <div
              className={`py-4 text-center rounded-xl border border-dashed ${
                isDark
                  ? 'border-white/[0.09]'
                  : 'border-black/10'
              }`}
            >
              <p
                className={`text-[12.5px] font-medium ${
                  isDark ? 'text-[#7E828A]' : 'text-[#6B7280]'
                }`}
              >
                Aucune location enregistrée pour le moment.
              </p>
            </div>
          ) : (
            <div
              className={`divide-y ${
                isDark ? 'divide-white/[0.065]' : 'divide-black/[0.055]'
              }`}
            >
              {recentRentals.map((r) => (
                <div
                  key={r.id}
                  className="w-full text-left flex items-center gap-3 py-2.5"
                >
                  <div
                    className={`w-9 h-9 rounded-xl border flex items-center justify-center shrink-0 ${
                      isDark
                        ? 'bg-[#18191C] border-white/[0.08] text-[#6CC1CE]'
                        : 'bg-white border-black/[0.06] text-[#0B7584] shadow-2xs'
                    }`}
                  >
                    <Car className="w-4 h-4" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p
                      className={`text-[13.5px] font-semibold truncate ${
                        isDark ? 'text-[#F2F2F7]' : 'text-[#111827]'
                      }`}
                    >
                      {r.carName}
                    </p>
                    <p
                      className={`text-[11px] flex items-center gap-1 mt-0.5 truncate ${
                        isDark ? 'text-[#8E929B]' : 'text-[#6B7280]'
                      }`}
                    >
                      <Calendar className="w-3 h-3 shrink-0" />
                      <span className="truncate">
                        {formatRentalDateRangeFr(r.startDate, r.endDate)}
                      </span>
                    </p>
                  </div>
                  <span
                    className={`px-2.5 py-1 rounded-full text-[11.5px] font-bold shrink-0 tnum ${
                      isDark
                        ? 'bg-[#0B7584]/16 text-[#7AD0DD]'
                        : 'bg-[#E6F7F4] text-[#0B7584]'
                    }`}
                  >
                    {r.pointsEarned !== null ? `+${r.pointsEarned} pts` : 'Validée'}
                  </span>
                </div>
              ))}
            </div>
          )}
        </button>

        {/* Unified Google Reviews Card: Top Interactive Header + Embedded Inner-Fading Marquee */}
        <section
          aria-label="Avis Google IZEM MOTORS"
          className={`w-full rounded-[20px] border overflow-hidden ${
            isDark
              ? 'bg-[#18191C] border-white/[0.07]'
              : 'bg-white border-black/[0.06] shadow-[0_4px_16px_rgba(0,0,0,0.03)]'
          }`}
        >
          <button
            type="button"
            aria-label="Avis Google IZEM MOTORS"
            onClick={() => {
              if (reviewRedirectTimerRef.current) {
                clearTimeout(reviewRedirectTimerRef.current)
                reviewRedirectTimerRef.current = null
              }
              setSelectedStar(activeProfile.googleReviewRating || 5)
              setReviewComment('')
              setReviewStep('compose')
              setReviewCopied(false)
              setSheetReview(true)
            }}
            className={`w-full text-left p-4 flex items-center justify-between gap-2.5 active:opacity-80 transition-[background-color,opacity] cursor-pointer ${
              isDark ? 'hover:bg-white/[0.025]' : 'hover:bg-black/[0.015]'
            }`}
          >
            <div className="flex items-center gap-3 flex-1 min-w-0">
              <div
                className={`w-11 h-11 rounded-[14px] border flex items-center justify-center shrink-0 ${
                  isDark
                    ? 'bg-[#222428] border-white/[0.06]'
                    : 'bg-white border-black/[0.06] shadow-2xs'
                }`}
              >
                <GoogleLogoSvg />
              </div>
              <div className="flex-1 min-w-0">
                <p
                  className={`text-[13px] font-bold leading-snug ${
                    isDark ? 'text-[#F2F2F7]' : 'text-[#111827]'
                  }`}
                >
                  Avis Google · IZEM MOTORS
                </p>
                <div className="flex items-center gap-1.5 mt-1 flex-wrap">
                  <span
                    className={`text-[13px] font-bold tnum ${
                      isDark ? 'text-[#F2F2F7]' : 'text-[#111827]'
                    }`}
                  >
                    {PRIVILEGE_GOOGLE_REVIEWS.rating}
                  </span>
                  <div className="flex items-center gap-0.5 shrink-0" aria-hidden="true">
                    {[0, 1, 2, 3, 4].map((i) => (
                      <Star
                        key={i}
                        className="w-3.5 h-3.5 fill-[#F59E0B] text-[#F59E0B]"
                      />
                    ))}
                  </div>
                  <span
                    className={`text-[11px] tnum whitespace-nowrap ${
                      isDark ? 'text-[#7E828A]' : 'text-[#6B7280]'
                    }`}
                  >
                    ({PRIVILEGE_GOOGLE_REVIEWS.verifiedCount} avis vérifiés)
                  </span>
                </div>
              </div>
            </div>

            <span
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[12px] font-semibold shrink-0 ${
                isDark
                  ? 'bg-[#0B7584]/18 text-[#7AD0DD]'
                  : 'bg-[#EBF8FB] text-[#0B7584]'
              }`}
            >
              {activeProfile.googleReviewStatus === 'declared_published' ? (
                <>
                  <Check className="w-3.5 h-3.5" />
                  Publié
                </>
              ) : (
                <>
                  <Pencil className="w-3 h-3" />
                  Noter
                </>
              )}
            </span>
          </button>

          {/* Hairline divider inside the unified Avis Google shape */}
          <div
            aria-hidden="true"
            className="mx-3.5 h-px"
            style={{
              background: isDark
                ? 'linear-gradient(90deg, transparent 0%, rgba(255, 255, 255, 0.07) 18%, rgba(255, 255, 255, 0.07) 82%, transparent 100%)'
                : 'linear-gradient(90deg, transparent 0%, rgba(15, 23, 42, 0.06) 18%, rgba(15, 23, 42, 0.06) 82%, transparent 100%)',
            }}
          />

          {/* Embedded Reviews Marquee fading cleanly at the card's own left/right borders */}
          <div className="px-2.5 pt-2.5 pb-3">
            <PrivilegeGoogleReviewsMarquee
              embedded
              reducedMotion={reducedMotion}
              isDark={isDark}
            />
          </div>
        </section>

        {/* Assistance 24/7 — Minimal understated text link bar (no card shape, no square icon box) */}
        <section
          aria-label="Assistance 24/7 IZEM MOTORS"
          className="px-2 pt-1.5 pb-1 flex items-center justify-between gap-3"
        >
          <div className="flex items-center gap-2 min-w-0">
            <Phone
              className={`w-3.5 h-3.5 shrink-0 ${
                isDark ? 'text-[#38BDD0]' : 'text-[#0B7584]'
              }`}
              strokeWidth={2}
            />
            <div className="min-w-0">
              <p
                className={`text-[11.5px] font-semibold leading-tight truncate ${
                  isDark ? 'text-[#D1D5DB]' : 'text-[#4B5563]'
                }`}
              >
                Assistance 24/7 IZEM MOTORS
              </p>
              <p
                className={`text-[10.5px] leading-tight truncate mt-0.5 ${
                  isDark ? 'text-[#8E98A6]' : 'text-[#6B7280]'
                }`}
              >
                {activeProfile.level === 'platinum'
                  ? 'Ligne prioritaire · Aéroport d’Alger'
                  : 'Agent dédié à l’Aéroport d’Alger'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setSheetAssistance(true)}
            className={`text-[12px] font-semibold underline underline-offset-4 shrink-0 cursor-pointer active:opacity-70 transition-opacity py-1 ${
              isDark
                ? 'text-[#5ED3E6] decoration-[#38BDD0]/70 hover:decoration-[#5ED3E6]'
                : 'text-[#0B7584] decoration-[#0B7584]/75 hover:decoration-[#0B7584]'
            }`}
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
        reducedMotion={reducedMotion}
        isDark={isDark}
      >
        <div className="space-y-3">
          <div
            className={`rounded-2xl p-3.5 border ${
              isDark ? 'border-white/[0.08]' : 'border-black/[0.06]'
            }`}
            style={{ backgroundImage: tierBannerGradient }}
          >
            <p
              className={`text-[12px] font-semibold ${
                isDark ? 'text-[#F3F4F6]' : 'text-[#111827]'
              }`}
            >
              {def.threshold === 0
                ? 'Carte Silver · Active dès la deuxième location'
                : `Carte ${def.name} · Débloquée à ${def.threshold} points`}
            </p>
          </div>
          <ul className="space-y-2">
            {def.benefits.map((b) => (
              <li
                key={b}
                className={`flex items-start gap-2.5 p-2.5 rounded-xl border ${
                  isDark
                    ? 'bg-[#22252B] border-white/[0.06]'
                    : 'bg-[#F8FAFC] border-black/[0.04]'
                }`}
              >
                <span
                  className="w-5 h-5 rounded-full flex items-center justify-center shrink-0 mt-0.5"
                  style={{
                    backgroundColor: tierBadgeBg,
                    color: tierBadgeText,
                  }}
                >
                  <Check className="w-3 h-3" strokeWidth={2.5} />
                </span>
                <span
                  className={`text-[13px] font-medium ${
                    isDark ? 'text-[#F3F4F6]' : 'text-[#111827]'
                  }`}
                >
                  {b}
                </span>
              </li>
            ))}
          </ul>
          {nextDef && activeProfile.pointsToNext > 0 && (
            <div
              className={`rounded-2xl p-3.5 text-[12px] ${
                isDark
                  ? 'bg-[#22252B] border border-white/[0.06] text-[#D1D5DB]'
                  : 'bg-[#F3F4F6] text-[#374151]'
              }`}
            >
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
        reducedMotion={reducedMotion}
        isDark={isDark}
      >
        {activeProfile.rentals.length === 0 ? (
          <div className="min-h-full flex flex-col items-center justify-center text-center py-8 px-4">
            <div
              className={`w-12 h-12 rounded-2xl border flex items-center justify-center mb-3 ${
                isDark
                  ? 'bg-[#22252B] border-white/[0.08] text-[#38BDD0]'
                  : 'bg-[#F3F4F6] border-black/[0.06] text-[#0B7584]'
              }`}
            >
              <Car className="w-5 h-5" />
            </div>
            <p
              className={`text-[14.5px] font-bold ${
                isDark ? 'text-[#F3F4F6]' : 'text-[#111827]'
              }`}
            >
              Aucune location enregistrée
            </p>
            <p
              className={`text-[12.5px] mt-1 max-w-[260px] leading-relaxed ${
                isDark ? 'text-[#8E98A6]' : 'text-[#6B7280]'
              }`}
            >
              Vos prochaines locations et vos points gagnés s&apos;afficheront automatiquement ici.
            </p>
          </div>
        ) : (
          <div className="space-y-2.5">
            {activeProfile.rentals.map((r) => (
              <div
                key={r.id}
                className={`flex items-center gap-3 p-3 rounded-2xl border ${
                  isDark
                    ? 'bg-[#22252B] border-white/[0.06]'
                    : 'bg-[#F8FAFC] border-black/[0.05]'
                }`}
              >
                <div
                  className={`w-9 h-9 rounded-xl border flex items-center justify-center shrink-0 ${
                    isDark
                      ? 'bg-[#16181C] border-white/[0.08] text-[#38BDD0]'
                      : 'bg-white border-black/[0.06] text-[#0B7584]'
                  }`}
                >
                  <Car className="w-4 h-4" />
                </div>
                <div className="flex-1 min-w-0">
                  <p
                    className={`text-[13.5px] font-bold truncate ${
                      isDark ? 'text-[#F3F4F6]' : 'text-[#111827]'
                    }`}
                  >
                    {r.carName}
                  </p>
                  <p
                    className={`text-[11.5px] mt-0.5 ${
                      isDark ? 'text-[#9CA3AF]' : 'text-[#6B7280]'
                    }`}
                  >
                    {formatRentalDateRangeFr(r.startDate, r.endDate)}
                  </p>
                </div>
                <span
                  className={`px-2.5 py-1 rounded-full text-[12px] font-bold shrink-0 tnum ${
                    isDark
                      ? 'bg-[#1898A8]/18 text-[#5ED3E6] border border-[#26A9B8]/20'
                      : 'bg-[#E6F7F4] text-[#0B7584]'
                  }`}
                >
                  {r.pointsEarned !== null ? `+${r.pointsEarned} pts` : 'Validée'}
                </span>
              </div>
            ))}
            {activeProfile.rentalsCount > activeProfile.rentals.length && (
              <p
                className={`text-[11.5px] text-center pt-1 ${
                  isDark ? 'text-[#8E98A6]' : 'text-[#6B7280]'
                }`}
              >
                + {activeProfile.rentalsCount - activeProfile.rentals.length} location(s) antérieure(s) comptabilisée(s) sur votre dossier
              </p>
            )}
          </div>
        )}
      </IosSheetWrapper>

      {/* SHEET 3: Google Review Sheet — Empty Compose -> 2s Paste Notice -> Google Maps -> Publish Confirmation */}
      <IosSheetWrapper
        open={sheetReview}
        onClose={() => {
          if (reviewRedirectTimerRef.current) {
            clearTimeout(reviewRedirectTimerRef.current)
            reviewRedirectTimerRef.current = null
          }
          setSheetReview(false)
        }}
        title="Votre avis compte"
        contained={isMockup}
        reducedMotion={reducedMotion}
        isDark={isDark}
        size="auto"
      >
        {reviewStep === 'done' ? (
          <div className="text-center py-5 space-y-2.5">
            <div
              className={`w-12 h-12 rounded-full flex items-center justify-center mx-auto ${
                isDark
                  ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/25'
                  : 'bg-emerald-50 text-emerald-700'
              }`}
            >
              <Check className="w-6 h-6" />
            </div>
            <p
              className={`text-[15px] font-bold ${
                isDark ? 'text-[#F3F4F6]' : 'text-[#111827]'
              }`}
            >
              Merci pour votre avis !
            </p>
            <p className={`text-[12.5px] ${isDark ? 'text-[#9CA3AF]' : 'text-[#6B7280]'}`}>
              Votre retour est enregistré.
            </p>
            <button
              type="button"
              onClick={() => setSheetReview(false)}
              className={`mt-2 inline-flex items-center justify-center px-5 h-10 rounded-xl text-[13px] font-semibold cursor-pointer ${
                isDark
                  ? 'bg-[#0D8191] text-white hover:bg-[#1093A5]'
                  : 'bg-[#111827] text-white'
              }`}
            >
              Fermer
            </button>
          </div>
        ) : reviewStep === 'redirecting' ? (
          <div className="py-4 text-center space-y-3.5">
            <div
              className={`w-12 h-12 rounded-full border flex items-center justify-center mx-auto ${
                isDark
                  ? 'bg-emerald-500/15 border-emerald-500/25 text-emerald-400'
                  : 'bg-emerald-50 border-emerald-200 text-emerald-700'
              }`}
            >
              <Check className="w-6 h-6" />
            </div>
            <div className="space-y-1">
              <p
                className={`text-[16px] font-bold ${
                  isDark ? 'text-[#F3F4F6]' : 'text-[#111827]'
                }`}
              >
                {reviewCopied ? 'Texte copié !' : 'C’est prêt !'}
              </p>
              <p
                className={`text-[13.5px] font-medium ${
                  isDark ? 'text-[#D1D5DB]' : 'text-[#374151]'
                }`}
              >
                {reviewCopied
                  ? 'Collez votre avis sur Google et appuyez sur Publier.'
                  : 'Choisissez vos étoiles sur Google et appuyez sur Publier.'}
              </p>
            </div>
            <div
              className={`w-full h-1.5 rounded-full overflow-hidden ${
                isDark ? 'bg-white/10' : 'bg-[#E5E7EB]'
              }`}
            >
              <div
                className={`h-full rounded-full ${
                  isDark ? 'bg-[#26A9B8]' : 'bg-[#0B7584]'
                }`}
                style={{
                  animation: 'privReviewProgress 2s linear forwards',
                }}
              />
            </div>
            <style>{`
              @keyframes privReviewProgress {
                from { width: 0%; }
                to { width: 100%; }
              }
            `}</style>
            <button
              type="button"
              onClick={openGoogleUrlNow}
              className={`text-[12px] font-semibold underline underline-offset-4 cursor-pointer ${
                isDark ? 'text-[#5ED3E6]' : 'text-[#0B7584]'
              }`}
            >
              Ouvrir Google maintenant
            </button>
          </div>
        ) : reviewStep === 'confirm' ? (
          <div className="space-y-4">
            <div
              className={`rounded-2xl p-3.5 border flex items-center justify-between gap-2.5 ${
                isDark
                  ? 'bg-emerald-950/50 border-emerald-500/25'
                  : 'bg-emerald-50 border-emerald-200/80'
              }`}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <Check
                  className={`w-4 h-4 shrink-0 ${
                    isDark ? 'text-emerald-400' : 'text-emerald-700'
                  }`}
                />
                <p
                  className={`text-[12.5px] font-semibold ${
                    isDark ? 'text-emerald-200' : 'text-emerald-900'
                  }`}
                >
                  {reviewCopied
                    ? 'Texte copié — collez-le sur Google.'
                    : 'Sélectionnez vos étoiles sur Google.'}
                </p>
              </div>
              {reviewComment.trim() && (
                <button
                  type="button"
                  onClick={() => copyReviewText(reviewComment)}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border text-[11px] font-semibold shrink-0 cursor-pointer ${
                    isDark
                      ? 'bg-[#22252B] border-emerald-500/30 text-emerald-300'
                      : 'bg-white border-emerald-200 text-emerald-800'
                  }`}
                >
                  <Copy className="w-3 h-3" />
                  Copier
                </button>
              )}
            </div>

            <div
              className={`rounded-2xl p-4 border space-y-2.5 text-center ${
                isDark
                  ? 'bg-[#22252B] border-white/[0.07]'
                  : 'bg-[#F8FAFC] border-black/[0.06]'
              }`}
            >
              <p
                className={`text-[13.5px] font-bold ${
                  isDark ? 'text-[#F3F4F6]' : 'text-[#111827]'
                }`}
              >
                Avez-vous appuyé sur « Publier » ?
              </p>
              <button
                type="button"
                disabled={reviewSaving}
                onClick={handleConfirmGooglePublished}
                className="w-full h-11 rounded-xl bg-[#0D8191] hover:bg-[#1093A5] text-white text-[13.5px] font-semibold flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
              >
                <Check className="w-4 h-4" />
                Oui, j&apos;ai publié
              </button>
              <div className="flex items-center justify-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={openGoogleUrlNow}
                  className={`text-[12px] font-semibold hover:underline cursor-pointer ${
                    isDark ? 'text-[#5ED3E6]' : 'text-[#0B7584]'
                  }`}
                >
                  Ouvrir Google Maps
                </button>
                <span className={isDark ? 'text-white/20' : 'text-[#D1D5DB]'}>·</span>
                <button
                  type="button"
                  onClick={() => setReviewStep('compose')}
                  className={`text-[12px] font-semibold cursor-pointer ${
                    isDark
                      ? 'text-[#9CA3AF] hover:text-white'
                      : 'text-[#6B7280] hover:text-[#111827]'
                  }`}
                >
                  Modifier
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex items-center justify-center gap-2 py-1">
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  aria-label={`Noter ${n} sur 5`}
                  onClick={() => setSelectedStar(n)}
                  className={`p-1.5 rounded-xl active:scale-[0.9] transition-transform cursor-pointer ${
                    isDark ? 'hover:bg-amber-500/15' : 'hover:bg-amber-50'
                  }`}
                >
                  <Star
                    className={`w-8 h-8 ${
                      n <= selectedStar
                        ? 'fill-[#F59E0B] text-[#F59E0B]'
                        : isDark
                          ? 'text-[#4B5563]'
                          : 'text-[#D1D5DB]'
                    }`}
                  />
                </button>
              ))}
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="priv-google-review-text"
                className={`text-[12px] font-semibold ${
                  isDark ? 'text-[#D1D5DB]' : 'text-[#374151]'
                }`}
              >
                Votre avis ({selectedStar}/5★)
              </label>
              <textarea
                id="priv-google-review-text"
                rows={3}
                placeholder="Écrivez votre avis ici…"
                value={reviewComment}
                onChange={(e) => setReviewComment(e.target.value)}
                className={`w-full rounded-2xl p-3.5 text-[13px] border outline-none transition-colors ${
                  isDark
                    ? 'bg-[#22252B] text-[#F3F4F6] border-white/[0.08] placeholder:text-[#6B7280] focus:border-[#26A9B8] focus:bg-[#272B33]'
                    : 'bg-[#F5F5F7] text-[#111827] border-black/10 focus:border-[#0B7584] focus:bg-white'
                }`}
              />
            </div>

            <button
              type="button"
              disabled={reviewSaving}
              onClick={handleOpenGoogleReview}
              className="w-full h-11 rounded-xl bg-[#0D8191] hover:bg-[#1093A5] text-white text-[13.5px] font-semibold flex items-center justify-center gap-2 cursor-pointer active:scale-[0.985] transition-transform disabled:opacity-60"
            >
              <ExternalLink className="w-4 h-4" />
              Terminé · Publier sur Google
            </button>

            {selectedStar >= 1 && selectedStar <= 4 && (
              <button
                type="button"
                disabled={reviewSaving}
                onClick={handleSendPrivateFeedback}
                className={`w-full h-10 rounded-xl text-[12.5px] font-semibold cursor-pointer ${
                  isDark
                    ? 'bg-[#252930] hover:bg-[#2F343D] text-[#E5E7EB]'
                    : 'bg-[#F3F4F6] hover:bg-[#E5E7EB] text-[#111827]'
                }`}
              >
                Envoyer en privé à l&apos;agence
              </button>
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
        reducedMotion={reducedMotion}
        isDark={isDark}
      >
        <div className="space-y-2.5">
          <p className={`text-[12.5px] mb-2 ${isDark ? 'text-[#9CA3AF]' : 'text-[#6B7280]'}`}>
            Choisissez une ligne directe pour joindre notre équipe à tout moment :
          </p>
          {PRIVILEGE_CONTACT_NUMBERS.map((num, idx) => (
            <div
              key={num}
              className={`flex items-center justify-between gap-2 p-3 rounded-2xl border ${
                isDark
                  ? 'bg-[#22252B] border-white/[0.06]'
                  : 'bg-[#F8FAFC] border-black/[0.05]'
              }`}
            >
              <div>
                <p
                  className={`text-[11px] font-semibold uppercase tracking-wider ${
                    isDark ? 'text-[#8E98A6]' : 'text-[#6B7280]'
                  }`}
                >
                  Ligne {idx + 1}
                </p>
                <p
                  className={`text-[14.5px] font-bold tnum ${
                    isDark ? 'text-[#F3F4F6]' : 'text-[#111827]'
                  }`}
                >
                  {num}
                </p>
              </div>
              <div className="flex items-center gap-1.5">
                <a
                  href={formatPhoneTel(num)}
                  className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-[12px] font-semibold ${
                    isDark
                      ? 'bg-[#0D8191] text-white hover:bg-[#1093A5]'
                      : 'bg-[#111827] text-white hover:bg-[#1F2937]'
                  }`}
                >
                  <Phone className="w-3.5 h-3.5" />
                  Appeler
                </a>
                <a
                  href={`https://wa.me/${formatPhoneWhatsApp(num)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-[12px] font-semibold ${
                    isDark
                      ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/25 hover:bg-emerald-500/25'
                      : 'bg-[#E8F8F5] text-[#047857] hover:bg-[#D1F2EB]'
                  }`}
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                  WhatsApp
                </a>
              </div>
            </div>
          ))}
        </div>
      </IosSheetWrapper>

      {/* SHEET 4B: Flotte IZEM — Available Cars & Full Specs Showcase (Read-only, No Booking) */}
      <IosSheetWrapper
        open={sheetFleet}
        onClose={() => {
          setSheetFleet(false)
          setSelectedFleetVehicle(null)
        }}
        title={selectedFleetVehicle ? selectedFleetVehicle.name : 'Flotte IZEM MOTORS'}
        contained={isMockup}
        reducedMotion={reducedMotion}
        isDark={isDark}
      >
        <PrivilegeFleetContent
          isDark={isDark}
          liveAvailability={liveFleetStatus}
          selectedVehicle={selectedFleetVehicle}
          onSelectVehicle={setSelectedFleetVehicle}
          onOpenAssistance={() => {
            setSheetFleet(false)
            setSelectedFleetVehicle(null)
            setSheetAssistance(true)
          }}
        />
      </IosSheetWrapper>

      {/* SHEET 5: Client Account / Profile Space (Info + 2-choice inline row + Sub-views + Bottom Logout) */}
      <IosSheetWrapper
        open={sheetProfile}
        onClose={() => {
          setShowLogoutConfirm(false)
          setSheetProfile(false)
          setProfileSubView('main')
        }}
        title={
          profileSubView === 'username'
            ? "Modifier l'identifiant"
            : profileSubView === 'password'
              ? 'Mot de passe'
              : 'Mon compte Privilège'
        }
        contained={isMockup}
        reducedMotion={reducedMotion}
        isDark={isDark}
      >
        <style>{`@keyframes privSubViewIn { from { opacity: 0; transform: translateX(10px); } to { opacity: 1; transform: translateX(0); } }`}</style>
        {profileSubView === 'main' && (
          <div
            className="min-h-full flex flex-col justify-between gap-4"
            style={
              reducedMotion
                ? undefined
                : { animation: 'privSubViewIn 220ms cubic-bezier(0.32, 0.72, 0, 1) both' }
            }
          >
            <div className="space-y-4">
              {/* Identity Summary Header (zero client number shown) */}
              <div
                className={`flex items-center gap-3.5 p-3.5 rounded-2xl border ${
                  isDark
                    ? 'bg-[#22252B] border-white/[0.07]'
                    : 'bg-[#F8FAFC] border-black/[0.06]'
                }`}
              >
                <div
                  className="w-12 h-12 rounded-full flex items-center justify-center text-[15px] font-extrabold text-white shrink-0 shadow-xs"
                  style={{
                    background: 'linear-gradient(145deg, #0D8191 0%, #094E58 100%)',
                    boxShadow: `0 0 0 2px ${tierBadgeBorder}`,
                  }}
                >
                  {activeProfile.initials}
                </div>
                <div className="min-w-0 flex-1">
                  <p
                    className={`text-[15.5px] font-bold truncate ${
                      isDark ? 'text-[#F3F4F6]' : 'text-[#111827]'
                    }`}
                  >
                    {activeProfile.fullName}
                  </p>
                  <div className="flex items-center gap-2 mt-1 flex-wrap">
                    <span
                      className="px-2 py-0.5 rounded-full text-[10.5px] font-bold border"
                      style={{
                        backgroundColor: tierBadgeBg,
                        color: tierBadgeText,
                        borderColor: tierBadgeBorder,
                      }}
                    >
                      Niveau {def.name}
                    </span>
                    <span
                      className={`text-[11.5px] font-medium tnum ${
                        isDark ? 'text-[#9CA3AF]' : 'text-[#6B7280]'
                      }`}
                    >
                      {activeProfile.pointsBalance} pts · {activeProfile.rentalsCount} location(s)
                    </span>
                  </div>
                </div>
              </div>

              {/* Client Personal Information */}
              <div
                className={`rounded-2xl border divide-y ${
                  isDark
                    ? 'bg-[#22252B] border-white/[0.07] divide-white/[0.06]'
                    : 'bg-[#F8FAFC] border-black/[0.06] divide-black/[0.05]'
                }`}
              >
                <div className="px-3.5 py-2.5 flex items-center justify-between gap-3">
                  <span
                    className={`text-[12px] font-medium ${
                      isDark ? 'text-[#9CA3AF]' : 'text-[#6B7280]'
                    }`}
                  >
                    Nom complet
                  </span>
                  <span
                    className={`text-[13px] font-semibold ${
                      isDark ? 'text-[#F3F4F6]' : 'text-[#111827]'
                    }`}
                  >
                    {activeProfile.fullName}
                  </span>
                </div>
                <div className="px-3.5 py-2.5 flex items-center justify-between gap-3">
                  <span
                    className={`text-[12px] font-medium ${
                      isDark ? 'text-[#9CA3AF]' : 'text-[#6B7280]'
                    }`}
                  >
                    Téléphone
                  </span>
                  <span
                    className={`text-[13px] font-semibold tnum ${
                      isDark ? 'text-[#F3F4F6]' : 'text-[#111827]'
                    }`}
                  >
                    {activeProfile.phone || '—'}
                  </span>
                </div>
                <div className="px-3.5 py-2.5 flex items-center justify-between gap-3">
                  <span
                    className={`text-[12px] font-medium ${
                      isDark ? 'text-[#9CA3AF]' : 'text-[#6B7280]'
                    }`}
                  >
                    Identifiant actuel
                  </span>
                  <span
                    className={`text-[12.5px] font-mono font-semibold ${
                      isDark ? 'text-[#5ED3E6]' : 'text-[#0F172A]'
                    }`}
                  >
                    @{activeProfile.username}
                  </span>
                </div>
              </div>

              {/* Compact 50/50 Sub-choice Row (Username | Password) */}
              <div
                className={`rounded-2xl border grid grid-cols-2 divide-x overflow-hidden ${
                  isDark
                    ? 'bg-[#22252B] border-white/[0.07] divide-white/[0.07]'
                    : 'bg-[#F8FAFC] border-black/[0.06] divide-black/[0.06]'
                }`}
              >
                <button
                  type="button"
                  onClick={() => {
                    setEditUsername(activeProfile.username)
                    setUsernameMsg(null)
                    setProfileSubView('username')
                  }}
                  className={`flex items-center justify-between gap-1.5 px-3 py-2.5 text-left transition-colors cursor-pointer ${
                    isDark
                      ? 'hover:bg-white/[0.05] active:bg-white/[0.09]'
                      : 'hover:bg-black/[0.03] active:bg-black/[0.06]'
                  }`}
                >
                  <span className="flex items-center gap-2 min-w-0">
                    <User
                      className={`w-3.5 h-3.5 shrink-0 ${
                        isDark ? 'text-[#38BDD0]' : 'text-[#0B7584]'
                      }`}
                    />
                    <span
                      className={`text-[12.5px] font-semibold truncate ${
                        isDark ? 'text-[#F3F4F6]' : 'text-[#111827]'
                      }`}
                    >
                      Identifiant
                    </span>
                  </span>
                  <ChevronRight
                    className={`w-3.5 h-3.5 shrink-0 ${
                      isDark ? 'text-[#6B7280]' : 'text-[#9CA3AF]'
                    }`}
                  />
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setCurrentPassword('')
                    setNewPassword('')
                    setConfirmPassword('')
                    setShowPassFields(false)
                    setPasswordMsg(null)
                    setProfileSubView('password')
                  }}
                  className={`flex items-center justify-between gap-1.5 px-3 py-2.5 text-left transition-colors cursor-pointer ${
                    isDark
                      ? 'hover:bg-white/[0.05] active:bg-white/[0.09]'
                      : 'hover:bg-black/[0.03] active:bg-black/[0.06]'
                  }`}
                >
                  <span className="flex items-center gap-2 min-w-0">
                    <Lock
                      className={`w-3.5 h-3.5 shrink-0 ${
                        isDark ? 'text-[#38BDD0]' : 'text-[#0B7584]'
                      }`}
                    />
                    <span
                      className={`text-[12.5px] font-semibold truncate ${
                        isDark ? 'text-[#F3F4F6]' : 'text-[#111827]'
                      }`}
                    >
                      Mot de passe
                    </span>
                  </span>
                  <ChevronRight
                    className={`w-3.5 h-3.5 shrink-0 ${
                      isDark ? 'text-[#6B7280]' : 'text-[#9CA3AF]'
                    }`}
                  />
                </button>
              </div>

              {/* Compact Apparence Selector (Auto / Clair / Sombre) */}
              {forceTheme === 'auto' && (
                <div
                  className={`rounded-2xl border px-3.5 py-2.5 flex items-center justify-between gap-2 ${
                    isDark
                      ? 'bg-[#222428] border-white/[0.06]'
                      : 'bg-[#F8FAFC] border-black/[0.06]'
                  }`}
                >
                  <span
                    className={`text-[12.5px] font-semibold ${
                      isDark ? 'text-[#F2F2F7]' : 'text-[#111827]'
                    }`}
                  >
                    Apparence
                  </span>
                  <div
                    role="radiogroup"
                    aria-label="Apparence de l'interface"
                    className={`inline-flex items-center p-0.5 rounded-xl border ${
                      isDark
                        ? 'bg-[#151619] border-white/[0.06]'
                        : 'bg-[#E8EAED] border-black/[0.04]'
                    }`}
                  >
                    {(
                      [
                        { id: 'auto', label: 'Auto' },
                        { id: 'light', label: 'Clair' },
                        { id: 'dark', label: 'Sombre' },
                      ] as const
                    ).map((opt) => {
                      const active = themePref === opt.id
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          role="radio"
                          aria-checked={active}
                          onClick={() => updateThemePreference(opt.id)}
                          className={`px-2.5 py-1 rounded-[9px] text-[11.5px] font-semibold transition-all cursor-pointer ${
                            active
                              ? isDark
                                ? 'bg-[#2B2E35] text-white shadow-xs'
                                : 'bg-white text-[#111827] shadow-xs'
                              : isDark
                                ? 'text-[#8E929B] hover:text-[#D1D5DB]'
                                : 'text-[#6B7280] hover:text-[#111827]'
                          }`}
                        >
                          {opt.label}
                        </button>
                      )
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Bottom-most Sign-out Row (calm space above when sheet is uniform Apple height) */}
            <div className="pt-2">
              <button
                type="button"
                onClick={() => setShowLogoutConfirm(true)}
                className={`w-full h-11 rounded-2xl border text-[13.5px] font-bold flex items-center justify-center gap-2 cursor-pointer active:scale-[0.985] transition-transform ${
                  isDark
                    ? 'bg-red-500/12 hover:bg-red-500/20 border-red-500/25 text-red-400'
                    : 'bg-[#FEF2F2] hover:bg-[#FEE2E2] border-red-200/80 text-[#DC2626]'
                }`}
              >
                <LogOut className="w-4 h-4" />
                Se déconnecter
              </button>
            </div>
          </div>
        )}

        {profileSubView === 'username' && (
          <div
            className="space-y-4"
            style={
              reducedMotion
                ? undefined
                : { animation: 'privSubViewIn 220ms cubic-bezier(0.32, 0.72, 0, 1) both' }
            }
          >
            <button
              type="button"
              onClick={() => setProfileSubView('main')}
              className={`inline-flex items-center gap-1 text-[13px] font-semibold -ml-1 py-1 px-1 rounded-lg active:opacity-70 transition-opacity cursor-pointer ${
                isDark
                  ? 'text-[#5ED3E6] hover:text-[#7CE3F3]'
                  : 'text-[#0B7584] hover:text-[#09626F]'
              }`}
            >
              <ChevronLeft className="w-4 h-4" />
              <span>Retour</span>
            </button>

            <form onSubmit={handleSaveUsername} className="space-y-3">
              <div className="space-y-1">
                <label
                  className={`block text-[12px] font-semibold ${
                    isDark ? 'text-[#9CA3AF]' : 'text-[#6B7280]'
                  }`}
                >
                  Identifiant actuel :{' '}
                  <span
                    className={`font-mono ${
                      isDark ? 'text-[#F3F4F6]' : 'text-[#111827]'
                    }`}
                  >
                    @{activeProfile.username}
                  </span>
                </label>
                <input
                  type="text"
                  autoCapitalize="none"
                  autoCorrect="off"
                  autoFocus
                  value={editUsername}
                  onChange={(e) => setEditUsername(e.target.value)}
                  placeholder="Nouvel identifiant"
                  className={`w-full h-11 px-3.5 rounded-xl border text-[14px] outline-none transition-colors ${
                    isDark
                      ? 'bg-[#22252B] border-white/[0.08] text-[#F3F4F6] placeholder:text-[#6B7280] focus:border-[#26A9B8] focus:bg-[#272B33]'
                      : 'bg-[#F5F5F7] border-black/[0.06] text-[#111827] focus:border-[#0B7584] focus:bg-white'
                  }`}
                />
              </div>
              {usernameMsg && (
                <p
                  className={`text-[12.5px] font-medium ${
                    usernameMsg.type === 'ok'
                      ? isDark
                        ? 'text-emerald-400'
                        : 'text-emerald-700'
                      : isDark
                        ? 'text-red-400'
                        : 'text-red-600'
                  }`}
                >
                  {usernameMsg.text}
                </p>
              )}
              <button
                type="submit"
                disabled={usernameSaving}
                className={`w-full h-11 rounded-xl text-white text-[13px] font-semibold cursor-pointer active:scale-[0.985] transition-transform disabled:opacity-60 ${
                  isDark
                    ? 'bg-[#0D8191] hover:bg-[#1093A5]'
                    : 'bg-[#0F172A] hover:bg-[#1E293B]'
                }`}
              >
                {usernameSaving ? 'Enregistrement…' : "Enregistrer l'identifiant"}
              </button>
            </form>
          </div>
        )}

        {profileSubView === 'password' && (
          <div
            className="space-y-4"
            style={
              reducedMotion
                ? undefined
                : { animation: 'privSubViewIn 220ms cubic-bezier(0.32, 0.72, 0, 1) both' }
            }
          >
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setProfileSubView('main')}
                className={`inline-flex items-center gap-1 text-[13px] font-semibold -ml-1 py-1 px-1 rounded-lg active:opacity-70 transition-opacity cursor-pointer ${
                  isDark
                    ? 'text-[#5ED3E6] hover:text-[#7CE3F3]'
                    : 'text-[#0B7584] hover:text-[#09626F]'
                }`}
              >
                <ChevronLeft className="w-4 h-4" />
                <span>Retour</span>
              </button>
              <button
                type="button"
                onClick={() => setShowPassFields((v) => !v)}
                className={`text-[12px] font-semibold flex items-center gap-1 cursor-pointer ${
                  isDark
                    ? 'text-[#9CA3AF] hover:text-white'
                    : 'text-[#6B7280] hover:text-[#111827]'
                }`}
              >
                {showPassFields ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                {showPassFields ? 'Masquer' : 'Afficher'}
              </button>
            </div>

            <form onSubmit={handleSavePassword} className="space-y-2.5">
              <input
                type={showPassFields ? 'text' : 'password'}
                autoComplete="current-password"
                autoFocus
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                placeholder="Mot de passe actuel"
                className={`w-full h-11 px-3.5 rounded-xl border text-[14px] outline-none transition-colors ${
                  isDark
                    ? 'bg-[#22252B] border-white/[0.08] text-[#F3F4F6] placeholder:text-[#6B7280] focus:border-[#26A9B8] focus:bg-[#272B33]'
                    : 'bg-[#F5F5F7] border-black/[0.06] text-[#111827] focus:border-[#0B7584] focus:bg-white'
                }`}
              />
              <input
                type={showPassFields ? 'text' : 'password'}
                autoComplete="new-password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Nouveau mot de passe (min. 6 caractères)"
                className={`w-full h-11 px-3.5 rounded-xl border text-[14px] outline-none transition-colors ${
                  isDark
                    ? 'bg-[#22252B] border-white/[0.08] text-[#F3F4F6] placeholder:text-[#6B7280] focus:border-[#26A9B8] focus:bg-[#272B33]'
                    : 'bg-[#F5F5F7] border-black/[0.06] text-[#111827] focus:border-[#0B7584] focus:bg-white'
                }`}
              />
              <input
                type={showPassFields ? 'text' : 'password'}
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Confirmer le nouveau mot de passe"
                className={`w-full h-11 px-3.5 rounded-xl border text-[14px] outline-none transition-colors ${
                  isDark
                    ? 'bg-[#22252B] border-white/[0.08] text-[#F3F4F6] placeholder:text-[#6B7280] focus:border-[#26A9B8] focus:bg-[#272B33]'
                    : 'bg-[#F5F5F7] border-black/[0.06] text-[#111827] focus:border-[#0B7584] focus:bg-white'
                }`}
              />
              {passwordMsg && (
                <p
                  className={`text-[12.5px] font-medium ${
                    passwordMsg.type === 'ok'
                      ? isDark
                        ? 'text-emerald-400'
                        : 'text-emerald-700'
                      : isDark
                        ? 'text-red-400'
                        : 'text-red-600'
                  }`}
                >
                  {passwordMsg.text}
                </p>
              )}
              <button
                type="submit"
                disabled={passwordSaving}
                className="w-full h-11 rounded-xl bg-[#0D8191] hover:bg-[#1093A5] text-white text-[13px] font-semibold cursor-pointer active:scale-[0.985] transition-transform disabled:opacity-60"
              >
                {passwordSaving ? 'Mise à jour…' : 'Mettre à jour le mot de passe'}
              </button>
            </form>
          </div>
        )}
      </IosSheetWrapper>

      {/* Apple / iOS Logout Confirmation Action Sheet */}
      {showLogoutConfirm &&
        (() => {
          const confirmNode = (
            <div
              className={
                isMockup
                  ? 'fixed top-[12px] bottom-[12px] left-[12px] right-[12px] rounded-[43px] overflow-hidden z-[60] flex items-end justify-center p-3'
                  : 'fixed inset-0 z-[9998] flex items-end sm:items-center justify-center p-3.5'
              }
              style={{
                backgroundColor: isDark
                  ? 'rgba(0, 0, 0, 0.65)'
                  : 'rgba(15, 23, 42, 0.42)',
                backdropFilter: 'blur(12px)',
                WebkitBackdropFilter: 'blur(12px)',
                touchAction: 'none',
                overscrollBehavior: 'none',
              }}
              role="alertdialog"
              aria-modal="true"
              aria-label="Confirmation de déconnexion"
              onClick={() => setShowLogoutConfirm(false)}
            >
              <div
                className="w-full max-w-[390px] space-y-2"
                onClick={(e) => e.stopPropagation()}
              >
                <div
                  className={`rounded-[20px] backdrop-blur-xl shadow-2xl border overflow-hidden divide-y text-center ${
                    isDark
                      ? 'bg-[#1E2025]/95 border-white/[0.1] divide-white/[0.08]'
                      : 'bg-white/95 border-black/[0.06] divide-black/[0.08]'
                  }`}
                >
                  <div className="px-4 py-3.5">
                    <p
                      className={`text-[14px] font-bold ${
                        isDark ? 'text-[#F3F4F6]' : 'text-[#111827]'
                      }`}
                    >
                      Se déconnecter de votre compte ?
                    </p>
                    <p
                      className={`text-[12px] mt-1 leading-snug ${
                        isDark ? 'text-[#9CA3AF]' : 'text-[#6B7280]'
                      }`}
                    >
                      Vous devrez ressaisir votre identifiant et mot de passe lors de votre prochaine visite.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className={`w-full py-3.5 text-[15px] font-bold transition-colors cursor-pointer ${
                      isDark
                        ? 'text-red-400 hover:bg-red-500/12 active:bg-red-500/20'
                        : 'text-[#DC2626] hover:bg-red-50/70 active:bg-red-100/70'
                    }`}
                  >
                    Se déconnecter
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => setShowLogoutConfirm(false)}
                  className={`w-full py-3.5 rounded-[20px] text-[15px] font-bold shadow-xl border active:scale-[0.985] transition-transform cursor-pointer ${
                    isDark
                      ? 'bg-[#1E2025] text-[#38BDF8] border-white/[0.1] hover:bg-[#252830]'
                      : 'bg-white text-[#007AFF] border-black/[0.06] hover:bg-[#F9FAFB]'
                  }`}
                >
                  Annuler
                </button>
              </div>
            </div>
          )
          if (!isMockup && typeof document !== 'undefined') {
            return createPortal(confirmNode, document.body)
          }
          return confirmNode
        })()}

      {/* Interactive Anchored In-Place Zoomed Hero Card Inspection Spotlight */}
      <ZoomedPrivilegeCardModal
        open={zoomedCardOpen}
        onClose={() => setZoomedCardOpen(false)}
        onActiveChange={setZoomModalMounted}
        profile={activeProfile}
        anchorRef={heroCardRef}
        contained={isMockup}
        reducedMotion={reducedMotion}
      />

      {/* Sovereign Automatic Level-Up Transformation Ceremony (unskippable until Continuer clicked) */}
      {!isMockup && upgradeCeremonyOpen && activeProfile.levelUpPending && activeProfile.levelUpFrom && (
        <PrivilegeUpgradeCeremony
          profile={activeProfile}
          anchorRef={heroCardRef}
          contained={isMockup}
          reducedMotion={reducedMotion}
          onAcknowledgeLevel={handleAcknowledgeLevel}
          onConfirmCelebrate={(level) =>
            setEdgePulse({ key: Date.now(), level })
          }
          onFinish={handleUpgradeCeremonyFinish}
        />
      )}

      {/* Subtle 4-Sided Screen-Edge Light Aura upon Clicking Continuer */}
      <PrivilegeEdgeLightPulse
        pulse={edgePulse}
        contained={isMockup}
        reducedMotion={reducedMotion}
        onDone={() => setEdgePulse(null)}
      />

      {/* 3D Card Replay Overlay ('Carte 3D' button) */}
      {!isMockup && introMode !== null && (
        <PrivilegeCardIntro
          profile={activeProfile}
          mode={introMode}
          reducedMotion={reducedMotion}
          onAcknowledgeLevel={() => void handleAcknowledgeLevel()}
          onFinish={handleIntroFinish}
        />
      )}
    </div>
  )
}
