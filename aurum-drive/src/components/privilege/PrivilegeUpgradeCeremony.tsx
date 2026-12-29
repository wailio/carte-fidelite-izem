'use client'

import React, { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import gsap from 'gsap'
import {
  Award,
  BadgePercent,
  Calendar,
  Check,
  Coffee,
  Fuel,
  Gauge,
  MapPin,
  Plane,
  ShieldCheck,
  Sparkles,
  SquareParking,
  Volume2,
  VolumeX,
} from 'lucide-react'
import {
  ExclusiveNewBenefit,
  PRIVILEGE_LEVELS,
  PrivilegeLevel,
} from '@/lib/privilege-config'
import type { ClientSafeProfile } from '@/lib/privilege-repo'
import { MetallicLionEmblem } from '@/components/privilege/PrivilegeCard'
import { PrivilegeHeroCardSurface } from '@/components/privilege/PrivilegeHeroCardSurface'
import {
  isPrivilegeAudioUnlocked,
  playConfirmContinueSound,
  playLevelTransformSound,
  unlockPrivilegeAudio,
} from '@/lib/privilege-sound'
import { useBodyScrollLock } from '@/lib/privilege-scroll-lock'

export interface AnchoredBoxMetrics {
  left: number
  top: number
  width: number
  height: number
  viewportWidth: number
  viewportHeight: number
}

/**
 * Computes exact unscaled coordinates of an element relative to an overlay container,
 * handling both full-screen viewports and scaled preview frames (e.g. 0.603x iPhone mockup).
 */
export function computeAnchoredMetrics(
  anchorEl: HTMLElement | null,
  overlayEl: HTMLElement | null,
  contained: boolean
): AnchoredBoxMetrics {
  if (typeof window === 'undefined') {
    return {
      left: 16,
      top: 132,
      width: 358,
      height: 204,
      viewportWidth: 390,
      viewportHeight: 844,
    }
  }

  if (contained && overlayEl) {
    const ovRect = overlayEl.getBoundingClientRect()
    const logicalW = overlayEl.offsetWidth || 390
    const logicalH = overlayEl.offsetHeight || 844
    const scaleFactor = logicalW > 0 ? ovRect.width / logicalW : 1
    if (anchorEl) {
      const aRect = anchorEl.getBoundingClientRect()
      if (aRect.width > 0 && aRect.height > 0) {
        return {
          left: (aRect.left - ovRect.left) / scaleFactor,
          top: (aRect.top - ovRect.top) / scaleFactor,
          width: aRect.width / scaleFactor,
          height: aRect.height / scaleFactor,
          viewportWidth: logicalW,
          viewportHeight: logicalH,
        }
      }
    }
    return {
      left: 16,
      top: 130,
      width: Math.max(280, logicalW - 32),
      height: 204,
      viewportWidth: logicalW,
      viewportHeight: logicalH,
    }
  }

  const vw = window.innerWidth
  const vh = window.visualViewport?.height || window.innerHeight
  if (anchorEl) {
    const r = anchorEl.getBoundingClientRect()
    if (r.width > 0 && r.height > 0) {
      const clampedW = Math.min(r.width, vw - 24)
      const clampedLeft = Math.max(12, Math.min(r.left, vw - clampedW - 12))
      // Guard against negative/offscreen anchor when returning to tab or mid-scroll
      const clampedTop = Math.max(76, Math.min(r.top, Math.max(76, vh - r.height - 24)))
      return {
        left: clampedLeft,
        top: clampedTop,
        width: clampedW,
        height: r.height,
        viewportWidth: vw,
        viewportHeight: vh,
      }
    }
  }

  const fallbackW = Math.min(398, vw - 32)
  return {
    left: Math.round((vw - fallbackW) / 2),
    top: 132,
    width: fallbackW,
    height: 206,
    viewportWidth: vw,
    viewportHeight: vh,
  }
}

function computeCeremonyDockLayout(
  m: AnchoredBoxMetrics,
  featureCount: number,
  vhOverride?: number
) {
  const vh = vhOverride ?? m.viewportHeight
  const isCompactDrawer = featureCount > 4
  const approxDrawerHeight = isCompactDrawer
    ? 148 + featureCount * 42
    : 158 + featureCount * 54
  const curtainOverlap = 22
  const safeTopMargin = vh < 660 ? 12 : 18
  const approxUnitHeight = m.height - curtainOverlap + approxDrawerHeight
  const centeredTop = Math.round((vh - approxUnitHeight) * 0.34)
  const targetDockTop = Math.max(
    safeTopMargin,
    Math.min(m.top - 24, centeredTop)
  )
  // Never force unitRef above safeTopMargin even if m.top is already compact
  const upDeltaY = Math.max(
    safeTopMargin - m.top,
    Math.min(0, targetDockTop - m.top)
  )
  const finalCardTop = m.top + upDeltaY
  const maxDrawerBodyH = Math.max(
    180,
    vh - (finalCardTop + m.height - curtainOverlap) - 16
  )
  return { upDeltaY, maxDrawerBodyH, finalCardTop }
}

function ExclusiveBenefitRowIcon({
  icon,
  color,
}: {
  icon: ExclusiveNewBenefit['icon']
  color: string
}) {
  const props = { className: 'w-4 h-4 shrink-0', strokeWidth: 1.9, style: { color } }
  switch (icon) {
    case 'percent':
      return <BadgePercent {...props} />
    case 'gauge':
      return <Gauge {...props} />
    case 'sparkles':
      return <Sparkles {...props} />
    case 'award':
      return <Award {...props} />
    case 'fuel':
      return <Fuel {...props} />
    case 'mapPin':
      return <MapPin {...props} />
    case 'calendar':
      return <Calendar {...props} />
    case 'shield':
      return <ShieldCheck {...props} />
    case 'coffee':
      return <Coffee {...props} />
    case 'parking':
      return <SquareParking {...props} />
    case 'plane':
      return <Plane {...props} />
  }
}

const LION_TRANSFORM_GRADIENTS: Record<PrivilegeLevel, string> = {
  silver:
    'linear-gradient(112deg, #FFFFFF 0%, #D8DEE8 34%, #F8FAFC 52%, #8C97A6 78%, #EEF2F6 100%)',
  gold:
    'linear-gradient(110deg, #FFF8E1 0%, #E7C278 32%, #FFFDF4 50%, #AE7D2B 74%, #F2D287 100%)',
  platinum:
    'linear-gradient(108deg, #FFFFFF 0%, #BCF1FE 32%, #F1FDFF 48%, #2FA4BD 74%, #A4ECFC 100%)',
}

const TIER_UPGRADE_THEME: Record<
  PrivilegeLevel,
  {
    veilBg: string
    auraGlow: string
    linePrimary: string
    lineSecondary: string
    curtainBg: string
    drawerBg: string
    drawerBorder: string
    drawerShadow: string
    badgeBg: string
    badgeText: string
    badgeBorder: string
    rowBg: string
    rowBorder: string
    ctaBg: string
    ctaText: string
    ctaShadow: string
  }
> = {
  silver: {
    veilBg: 'rgba(10, 14, 22, 0.72)',
    auraGlow:
      'radial-gradient(ellipse 85% 65% at 50% 45%, rgba(203, 213, 225, 0.28), transparent 72%)',
    linePrimary: '#F8FAFC',
    lineSecondary: '#94A3B8',
    curtainBg:
      'linear-gradient(90deg, rgba(255,255,255,0) 0%, rgba(226,232,240,0.45) 55%, rgba(255,255,255,0.85) 75%, rgba(255,255,255,0) 100%)',
    drawerBg:
      'linear-gradient(165deg, rgba(30, 35, 44, 0.96) 0%, rgba(16, 19, 24, 0.98) 100%)',
    drawerBorder: 'rgba(203, 213, 225, 0.2)',
    drawerShadow: '0 26px 56px -14px rgba(0, 0, 0, 0.68)',
    badgeBg: 'rgba(203, 213, 225, 0.14)',
    badgeText: '#E2E8F0',
    badgeBorder: 'rgba(203, 213, 225, 0.34)',
    rowBg: 'rgba(255, 255, 255, 0.055)',
    rowBorder: 'rgba(226, 232, 240, 0.12)',
    ctaBg: 'linear-gradient(135deg, #FFFFFF 0%, #D8DEE8 55%, #CBD5E1 100%)',
    ctaText: '#0F172A',
    ctaShadow: '0 10px 26px -6px rgba(203, 213, 225, 0.35)',
  },
  gold: {
    veilBg: 'rgba(10, 9, 7, 0.76)',
    auraGlow:
      'radial-gradient(ellipse 85% 65% at 50% 45%, rgba(218, 179, 98, 0.34), transparent 72%)',
    linePrimary: '#FFF2C6',
    lineSecondary: '#D1A654',
    curtainBg:
      'linear-gradient(90deg, rgba(255,244,210,0) 0%, rgba(223,190,126,0.48) 52%, rgba(255,250,235,0.92) 74%, rgba(255,244,210,0) 100%)',
    drawerBg:
      'linear-gradient(165deg, rgba(42, 33, 18, 0.96) 0%, rgba(21, 16, 10, 0.98) 100%)',
    drawerBorder: 'rgba(223, 190, 126, 0.22)',
    drawerShadow:
      '0 28px 60px -14px rgba(0, 0, 0, 0.72), 0 8px 28px -8px rgba(209, 166, 84, 0.22)',
    badgeBg: 'rgba(223, 190, 126, 0.15)',
    badgeText: '#F5DBA0',
    badgeBorder: 'rgba(223, 190, 126, 0.38)',
    rowBg: 'rgba(255, 248, 225, 0.055)',
    rowBorder: 'rgba(223, 190, 126, 0.16)',
    ctaBg: 'linear-gradient(135deg, #FBF0D3 0%, #E2C07A 52%, #C9973E 100%)',
    ctaText: '#1A1307',
    ctaShadow: '0 12px 28px -6px rgba(212, 168, 83, 0.42)',
  },
  platinum: {
    veilBg: 'rgba(6, 13, 18, 0.78)',
    auraGlow:
      'radial-gradient(ellipse 88% 68% at 50% 45%, rgba(92, 208, 232, 0.36), transparent 72%)',
    linePrimary: '#EFFCFF',
    lineSecondary: '#58C4DA',
    curtainBg:
      'linear-gradient(90deg, rgba(215,248,255,0) 0%, rgba(105,214,238,0.48) 52%, rgba(255,255,255,0.95) 74%, rgba(215,248,255,0) 100%)',
    drawerBg:
      'linear-gradient(165deg, rgba(16, 37, 45, 0.96) 0%, rgba(9, 19, 24, 0.98) 100%)',
    drawerBorder: 'rgba(165, 217, 230, 0.22)',
    drawerShadow:
      '0 28px 60px -14px rgba(0, 0, 0, 0.74), 0 8px 30px -8px rgba(67, 163, 184, 0.28)',
    badgeBg: 'rgba(143, 214, 230, 0.14)',
    badgeText: '#B7EEFA',
    badgeBorder: 'rgba(165, 217, 230, 0.38)',
    rowBg: 'rgba(232, 250, 255, 0.055)',
    rowBorder: 'rgba(165, 217, 230, 0.16)',
    ctaBg: 'linear-gradient(135deg, #F4FDFF 0%, #9EE3F4 54%, #45B1C8 100%)',
    ctaText: '#081B22',
    ctaShadow: '0 12px 28px -6px rgba(67, 163, 184, 0.44)',
  },
}

const STREAMLINE_PATHS = [
  'M -20 34 C 95 26, 225 32, 420 26',
  'M -30 62 C 110 54, 240 60, 425 54',
  'M -15 92 C 105 84, 235 90, 415 84',
  'M -25 112 C 115 104, 245 108, 430 104',
  'M -18 134 C 98 128, 228 132, 420 128',
  'M -28 164 C 112 158, 242 162, 425 156',
  'M -12 192 C 102 186, 230 190, 415 186',
]

export interface PrivilegeUpgradeCeremonyProps {
  profile: ClientSafeProfile
  anchorRef: React.RefObject<HTMLElement | null>
  contained?: boolean
  reducedMotion: boolean
  /** Must persist lastSeenLevel in DB before resolving true; only called when user clicks Continuer */
  onAcknowledgeLevel: () => Promise<boolean>
  /** Fires gentle peripheral screen-edge aura in target tier color when confirming */
  onConfirmCelebrate?: (level: PrivilegeLevel) => void
  onFinish: () => void
}

export function PrivilegeUpgradeCeremony({
  profile,
  anchorRef,
  contained = false,
  reducedMotion,
  onAcknowledgeLevel,
  onConfirmCelebrate,
  onFinish,
}: PrivilegeUpgradeCeremonyProps) {
  const fromLevel: PrivilegeLevel = profile.levelUpFrom ?? 'silver'
  const toLevel: PrivilegeLevel = profile.level
  const fromDef = PRIVILEGE_LEVELS[fromLevel]
  const toDef = PRIVILEGE_LEVELS[toLevel]
  const theme = TIER_UPGRADE_THEME[toLevel]
  const isPlatinum = toLevel === 'platinum'

  const overlayRef = useRef<HTMLDivElement>(null)
  const backdropRef = useRef<HTMLDivElement>(null)
  const unitRef = useRef<HTMLDivElement>(null)
  const cardWrapRef = useRef<HTMLDivElement>(null)
  const oldLayerRef = useRef<HTMLDivElement>(null)
  const newLayerRef = useRef<HTMLDivElement>(null)
  const auraRef = useRef<HTMLDivElement>(null)
  const lionWrapRef = useRef<HTMLDivElement>(null)
  const curtainRef = useRef<HTMLDivElement>(null)
  const prismCrossRef = useRef<HTMLDivElement>(null)
  const svgLinesRef = useRef<SVGSVGElement>(null)
  const borderTopRef = useRef<SVGPathElement>(null)
  const borderBottomRef = useRef<SVGPathElement>(null)
  const finishSheenRef = useRef<HTMLDivElement>(null)
  const curtainMaskRef = useRef<HTMLDivElement>(null)
  const featuresWrapRef = useRef<HTMLDivElement>(null)
  const continueBtnWrapRef = useRef<HTMLDivElement>(null)

  const [metrics, setMetrics] = useState<AnchoredBoxMetrics | null>(null)
  const [oldBarPct, setOldBarPct] = useState(() => {
    if (fromLevel === 'silver') {
      return Math.min(100, Math.max(60, Math.round((profile.pointsBalance / 300) * 100)))
    }
    return 100
  })
  const [newBarScale, setNewBarScale] = useState(0)
  const [newFooterAlpha, setNewFooterAlpha] = useState(0)
  const [continueReady, setContinueReady] = useState(reducedMotion)
  const [savingAck, setSavingAck] = useState(false)
  const [ackError, setAckError] = useState(false)
  const [audioMutedHint, setAudioMutedHint] = useState(false)

  const exitingRef = useRef(false)
  const timelineRef = useRef<gsap.core.Timeline | null>(null)
  const soundPlayedRef = useRef(false)
  const continueReadyRef = useRef(reducedMotion)

  useEffect(() => {
    continueReadyRef.current = continueReady
  }, [continueReady])

  // Reset & lock background scroll cleanly at top = 0 BEFORE measuring hero card anchor
  useBodyScrollLock(true, contained, { forceTopZero: true, layout: true })

  // Measure hero card anchor coordinates cleanly right after locking top = 0
  useLayoutEffect(() => {
    if (!contained && typeof window !== 'undefined' && window.scrollY > 0) {
      window.scrollTo({ top: 0, behavior: 'auto' })
    }
    const measured = computeAnchoredMetrics(
      anchorRef.current,
      overlayRef.current,
      contained
    )
    setMetrics(measured)
  }, [anchorRef, contained])

  // Keep layout locked inside visible bounds when leaving & re-entering Chrome or on toolbar resize
  useEffect(() => {
    if (!metrics || contained || typeof window === 'undefined') return

    const syncViewportBounds = () => {
      if (window.scrollY > 0) {
        window.scrollTo({ top: 0, behavior: 'auto' })
      }
      const vh = window.visualViewport?.height || window.innerHeight
      const { upDeltaY, maxDrawerBodyH } = computeCeremonyDockLayout(
        metrics,
        toDef.exclusiveNewBenefits.length,
        vh
      )
      if (featuresWrapRef.current) {
        featuresWrapRef.current.style.maxHeight = `${maxDrawerBodyH}px`
      }
      // If ceremony finished while user left Chrome and returned, ensure card stays docked cleanly in view
      if (continueReadyRef.current && unitRef.current && !exitingRef.current) {
        gsap.set(unitRef.current, { y: upDeltaY })
        if (cardWrapRef.current) gsap.set(cardWrapRef.current, { scale: 1 })
        if (curtainMaskRef.current) gsap.set(curtainMaskRef.current, { opacity: 1 })
        if (featuresWrapRef.current) gsap.set(featuresWrapRef.current, { yPercent: 0 })
      }
    }

    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        requestAnimationFrame(syncViewportBounds)
      }
    }

    window.addEventListener('resize', syncViewportBounds)
    window.addEventListener('pageshow', syncViewportBounds)
    window.visualViewport?.addEventListener('resize', syncViewportBounds)
    document.addEventListener('visibilitychange', onVisibility)

    return () => {
      window.removeEventListener('resize', syncViewportBounds)
      window.removeEventListener('pageshow', syncViewportBounds)
      window.visualViewport?.removeEventListener('resize', syncViewportBounds)
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [metrics, contained, toDef.exclusiveNewBenefits.length])

  // Keep user gestures able to unlock audio cleanly on iOS/Chrome direct visits
  useEffect(() => {
    const tryUnlock = () => {
      void unlockPrivilegeAudio().then((ok) => {
        if (ok) {
          setAudioMutedHint(false)
        }
      })
    }
    window.addEventListener('pointerdown', tryUnlock, { passive: true })
    window.addEventListener('touchstart', tryUnlock, { passive: true })
    return () => {
      window.removeEventListener('pointerdown', tryUnlock)
      window.removeEventListener('touchstart', tryUnlock)
    }
  }, [])

  // Master Luxury Choreography via GSAP
  useEffect(() => {
    if (!metrics) return

    const m = metrics
    const zoomScale = Math.min(1.045, Math.max(1.01, (m.viewportWidth - 16) / m.width))
    const { upDeltaY, maxDrawerBodyH } = computeCeremonyDockLayout(
      m,
      toDef.exclusiveNewBenefits.length
    )
    if (featuresWrapRef.current) {
      featuresWrapRef.current.style.maxHeight = `${maxDrawerBodyH}px`
    }

    const targetNewRatio =
      toLevel === 'platinum' ? 1 : Math.max(0.08, Math.min(1, profile.progressPercent / 100))

    if (reducedMotion) {
      if (backdropRef.current) backdropRef.current.style.opacity = '1'
      if (unitRef.current) {
        unitRef.current.style.transform = `translate3d(0, ${upDeltaY}px, 0)`
      }
      if (newLayerRef.current) {
        newLayerRef.current.style.clipPath = 'inset(0% 0% 0% 0%)'
      }
      if (curtainMaskRef.current) {
        curtainMaskRef.current.style.opacity = '1'
      }
      if (featuresWrapRef.current) {
        featuresWrapRef.current.style.transform = 'translate3d(0, 0, 0)'
      }
      if (continueBtnWrapRef.current) {
        continueBtnWrapRef.current.style.opacity = '1'
        continueBtnWrapRef.current.style.transform = 'translate3d(0, 0, 0)'
      }
      setNewBarScale(targetNewRatio)
      setNewFooterAlpha(1)
      setContinueReady(true)
      return
    }

    const ctx = gsap.context(() => {
      const streamlines = svgLinesRef.current
        ? Array.from(svgLinesRef.current.querySelectorAll<SVGPathElement>('.priv-streamline'))
        : []

      // Pre-configure stroke dash lengths cleanly
      streamlines.forEach((p) => {
        const len = p.getTotalLength() || 460
        gsap.set(p, {
          strokeDasharray: `${Math.round(len * 0.42)} ${len}`,
          strokeDashoffset: Math.round(len * 0.46),
          opacity: 0,
        })
      })

      const topBorderLen = borderTopRef.current?.getTotalLength() || 520
      const bottomBorderLen = borderBottomRef.current?.getTotalLength() || 520
      if (borderTopRef.current) {
        gsap.set(borderTopRef.current, {
          strokeDasharray: topBorderLen,
          strokeDashoffset: topBorderLen,
          opacity: 0,
        })
      }
      if (borderBottomRef.current) {
        gsap.set(borderBottomRef.current, {
          strokeDasharray: bottomBorderLen,
          strokeDashoffset: bottomBorderLen,
          opacity: 0,
        })
      }

      gsap.set(backdropRef.current, { opacity: 0 })
      gsap.set(unitRef.current, { x: 0, y: 0 })
      gsap.set(cardWrapRef.current, { scale: 1, transformOrigin: 'center center' })
      if (oldLayerRef.current) gsap.set(oldLayerRef.current, { opacity: 1 })
      if (newLayerRef.current) newLayerRef.current.style.clipPath = 'inset(0% 100% 0% 0%)'
      gsap.set(auraRef.current, { opacity: 0, scale: 0.94 })
      gsap.set(lionWrapRef.current, {
        x: -Math.round(m.width * 0.44),
        scale: 0.9,
        opacity: 0,
        filter: 'blur(0px)',
      })
      gsap.set(curtainRef.current, {
        xPercent: -45,
        opacity: 0,
      })
      if (prismCrossRef.current) {
        gsap.set(prismCrossRef.current, { xPercent: -65, opacity: 0 })
      }
      if (finishSheenRef.current) {
        gsap.set(finishSheenRef.current, { xPercent: -120, opacity: 0 })
      }
      if (curtainMaskRef.current) {
        gsap.set(curtainMaskRef.current, { opacity: 0 })
      }
      gsap.set(featuresWrapRef.current, {
        yPercent: -102,
      })
      const perkItems = featuresWrapRef.current
        ? Array.from(featuresWrapRef.current.querySelectorAll('.priv-perk-row'))
        : []
      gsap.set(perkItems, { opacity: 0, y: 10 })
      gsap.set(continueBtnWrapRef.current, { opacity: 0, y: 10, scale: 0.98 })

      const barProxy = { oldPct: oldBarPct, newScale: 0, footerAlpha: 0, wipeRight: 100 }

      const tl = gsap.timeline({
        defaults: { ease: 'power3.out' },
      })
      timelineRef.current = tl

      // ─── PHASE 1: Dark Blur Veil & In-Place Pickup Zoom (0.00s → 0.88s) ─────
      tl.to(backdropRef.current, { opacity: 1, duration: 0.58, ease: 'power2.out' }, 0)
        .to(
          cardWrapRef.current,
          { scale: zoomScale, duration: 0.78, ease: 'power3.out' },
          0.02
        )
        .to(
          barProxy,
          {
            oldPct: 100,
            duration: 0.65,
            ease: 'power2.out',
            onUpdate: () => setOldBarPct(Math.round(barProxy.oldPct)),
          },
          0.12
        )

      // ─── PHASE 2: Sovereign Transformation Wave + Lion + Lines + Sound (0.88s → 3.00s) ───
      tl.call(
        () => {
          if (soundPlayedRef.current) return
          soundPlayedRef.current = true
          void playLevelTransformSound(toLevel).then((res) => {
            if (res === 'suspended') {
              setAudioMutedHint(true)
            }
          })
        },
        [],
        0.88
      )

      // Tier aura blooms behind card
      tl.to(
        auraRef.current,
        { opacity: 1, scale: 1.06, duration: 1.0, ease: 'power2.out' },
        0.88
      )

      // Big Metallic Lion enters from left, peaks near center, dissolves smoothly past midpoint
      tl.to(
        lionWrapRef.current,
        {
          x: Math.round(m.width * 0.02),
          scale: 1.04,
          opacity: 0.96,
          duration: 0.74,
          ease: 'power2.out',
        },
        0.88
      ).to(
        lionWrapRef.current,
        {
          x: Math.round(m.width * 0.42),
          scale: 1.18,
          opacity: 0,
          filter: 'blur(7px)',
          duration: 0.92,
          ease: 'power2.inOut',
        },
        1.56
      )

      // Diagonal Prismatic Wave Front sweeps smoothly with the Lion
      tl.to(
        curtainRef.current,
        {
          opacity: 0.92,
          duration: 0.36,
          ease: 'power2.out',
        },
        0.92
      )
        .to(
          curtainRef.current,
          {
            xPercent: 145,
            duration: 1.62,
            ease: 'power1.inOut',
          },
          0.92
        )
        .to(
          curtainRef.current,
          {
            opacity: 0,
            duration: 0.42,
            ease: 'power2.out',
          },
          2.14
        )

      // Actual Card Transformation Wipe (Left → Right reveals Gold or Platinum card via numeric proxy)
      tl.to(
        barProxy,
        {
          wipeRight: 0,
          duration: 1.62,
          ease: 'power1.inOut',
          onUpdate: () => {
            if (newLayerRef.current) {
              newLayerRef.current.style.clipPath = `inset(0% ${barProxy.wipeRight.toFixed(2)}% 0% 0%)`
            }
          },
        },
        0.96
      )

      if (oldLayerRef.current) {
        tl.to(
          oldLayerRef.current,
          { opacity: 0, duration: 0.25, ease: 'power2.out' },
          2.58
        )
      }

      // Kinetic Vector Streamlines tracing left-to-right across card body
      streamlines.forEach((p, idx) => {
        const len = p.getTotalLength() || 460
        const startT = 0.94 + idx * 0.048
        tl.to(
          p,
          { opacity: idx % 2 === 0 ? 0.92 : 0.68, duration: 0.24, ease: 'power2.out' },
          startT
        )
          .to(
            p,
            {
              strokeDashoffset: -Math.round(len * 0.56),
              duration: 1.18,
              ease: 'power1.inOut',
            },
            startT
          )
          .to(
            p,
            { opacity: 0, duration: 0.36, ease: 'power2.out' },
            startT + 0.84
          )
      })

      // Dual Perimeter Metallic Edge Trace forging top & bottom card rims (fades cleanly to 0 after forge)
      if (borderTopRef.current) {
        tl.to(borderTopRef.current, { opacity: 0.95, duration: 0.2 }, 1.02)
          .to(
            borderTopRef.current,
            { strokeDashoffset: 0, duration: 1.38, ease: 'power2.inOut' },
            1.02
          )
          .to(borderTopRef.current, { opacity: 0, duration: 0.42, ease: 'power2.out' }, 2.4)
      }
      if (borderBottomRef.current) {
        tl.to(borderBottomRef.current, { opacity: 0.9, duration: 0.2 }, 1.06)
          .to(
            borderBottomRef.current,
            { strokeDashoffset: 0, duration: 1.38, ease: 'power2.inOut' },
            1.06
          )
          .to(borderBottomRef.current, { opacity: 0, duration: 0.42, ease: 'power2.out' }, 2.42)
      }

      // Unique Platinum Cryo Prism Cross-Sheen vs Gold Satin Luster
      if (prismCrossRef.current) {
        tl.to(
          prismCrossRef.current,
          { opacity: isPlatinum ? 0.85 : 0.55, duration: 0.28 },
          1.78
        )
          .to(
            prismCrossRef.current,
            { xPercent: 145, duration: 1.05, ease: 'power2.inOut' },
            1.78
          )
          .to(prismCrossRef.current, { opacity: 0, duration: 0.3 }, 2.55)
      }

      // Newly revealed card's progress bar fills smoothly from RESET (0) -> target ratio!
      tl.to(
        barProxy,
        {
          newScale: targetNewRatio,
          duration: 1.08,
          ease: 'power3.out',
          onUpdate: () => setNewBarScale(barProxy.newScale),
        },
        1.98
      ).to(
        barProxy,
        {
          footerAlpha: 1,
          duration: 0.48,
          ease: 'power2.out',
          onUpdate: () => setNewFooterAlpha(barProxy.footerAlpha),
        },
        2.15
      )

      // ─── PHASE 3: Sovereign Calm Hold & Edge Gleam (3.06s → 3.55s) ──────────
      if (finishSheenRef.current) {
        tl.to(finishSheenRef.current, { opacity: 0.7, duration: 0.2 }, 2.95)
          .to(
            finishSheenRef.current,
            { xPercent: 185, duration: 0.85, ease: 'power2.inOut' },
            2.95
          )
          .to(finishSheenRef.current, { opacity: 0, duration: 0.22 }, 3.58)
      }

      // ─── PHASE 4: Card Glides Upward & Settles to 1:1 Width, Curtain Rolls Down Behind It ─
      tl.to(
        unitRef.current,
        {
          y: upDeltaY,
          duration: 0.86,
          ease: 'power3.inOut',
        },
        3.52
      ).to(
        cardWrapRef.current,
        {
          scale: 1,
          duration: 0.82,
          ease: 'power3.inOut',
        },
        3.52
      )

      if (curtainMaskRef.current) {
        tl.to(
          curtainMaskRef.current,
          {
            opacity: 1,
            duration: 0.16,
            ease: 'power1.out',
          },
          3.72
        )
      }

      tl.to(
        featuresWrapRef.current,
        {
          yPercent: 0,
          duration: 0.92,
          ease: 'power3.out',
        },
        3.74
      )

      if (perkItems.length > 0) {
        tl.to(
          perkItems,
          {
            opacity: 1,
            y: 0,
            stagger: 0.06,
            duration: 0.4,
            ease: 'power2.out',
          },
          4.08
        )
      }

      tl.to(
        continueBtnWrapRef.current,
        {
          opacity: 1,
          y: 0,
          scale: 1,
          duration: 0.44,
          ease: 'power3.out',
          onComplete: () => setContinueReady(true),
        },
        4.34
      )
    }, overlayRef)

    return () => ctx.revert()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [metrics, reducedMotion, toLevel])

  const handleTapEnableSound = async () => {
    await unlockPrivilegeAudio()
    setAudioMutedHint(false)
    void playLevelTransformSound(toLevel)
  }

  const handleClickContinue = async () => {
    if (!continueReady || savingAck || exitingRef.current) return
    setAckError(false)
    setSavingAck(true)

    if (isPrivilegeAudioUnlocked()) {
      playConfirmContinueSound(toLevel)
    }

    const ok = await onAcknowledgeLevel()
    if (!ok) {
      // Retry once transparently before warning
      const retryOk = await onAcknowledgeLevel()
      if (!retryOk) {
        setSavingAck(false)
        setAckError(true)
        return
      }
    }

    exitingRef.current = true
    onConfirmCelebrate?.(toLevel)

    if (reducedMotion) {
      onFinish()
      return
    }

    timelineRef.current?.kill()
    const exitTl = gsap.timeline({
      onComplete: () => onFinish(),
    })

    exitTl
      .to(
        featuresWrapRef.current,
        {
          yPercent: -102,
          duration: 0.34,
          ease: 'power2.inOut',
        },
        0
      )
      .to(
        curtainMaskRef.current,
        {
          opacity: 0,
          duration: 0.24,
          ease: 'power2.in',
        },
        0.12
      )
      .to(
        unitRef.current,
        {
          y: 0,
          duration: 0.4,
          ease: 'power3.inOut',
        },
        0.04
      )
      .to(
        cardWrapRef.current,
        {
          scale: 1,
          duration: 0.4,
          ease: 'power3.inOut',
        },
        0.04
      )
      .to(
        backdropRef.current,
        {
          opacity: 0,
          duration: 0.36,
          ease: 'power2.out',
        },
        0.12
      )
  }

  const newPointsBarPct =
    toLevel === 'platinum' ? 100 : profile.progressPercent

  const overlayNode = (
    <div
      ref={overlayRef}
      role="dialog"
      aria-modal="true"
      aria-label={`Passage au niveau ${toDef.name}`}
      className={
        contained
          ? 'fixed top-[12px] bottom-[12px] left-[12px] right-[12px] rounded-[43px] overflow-hidden z-[70]'
          : 'fixed inset-0 z-[9996] overflow-hidden'
      }
      style={{
        touchAction: 'none',
      }}
    >
      {/* Full Blurred Backdrop (persists throughout entire reveal + features sheet) */}
      <div
        ref={backdropRef}
        aria-hidden="true"
        className="absolute inset-0"
        style={{
          backgroundColor: theme.veilBg,
          backdropFilter: 'blur(22px)',
          WebkitBackdropFilter: 'blur(22px)',
        }}
      />

      {/* Optional Minimal Audio Unlock Chip (only shown if browser blocked autoplay) */}
      {audioMutedHint && (
        <button
          type="button"
          onClick={handleTapEnableSound}
          aria-label="Activer le son"
          className="absolute top-4 right-4 z-50 min-h-[44px] px-3.5 rounded-full bg-white/12 hover:bg-white/20 border border-white/18 text-white/90 text-[12px] font-semibold inline-flex items-center gap-1.5 backdrop-blur-md cursor-pointer active:scale-95 transition-transform"
        >
          {isPrivilegeAudioUnlocked() ? (
            <Volume2 className="w-4 h-4" />
          ) : (
            <VolumeX className="w-4 h-4" />
          )}
          <span>Son</span>
        </button>
      )}

      {/* Anchored Hero Unit (positioned at EXACT origin coordinates of Hero Card, then glides up smoothly) */}
      {metrics && (
        <div
          ref={unitRef}
          style={{
            position: 'absolute',
            left: metrics.left,
            top: metrics.top,
            width: metrics.width,
            zIndex: 30,
          }}
        >
          {/* Ambient Sovereign Glow Behind Card */}
          <div
            ref={auraRef}
            aria-hidden="true"
            className="pointer-events-none absolute -inset-8 rounded-[42px]"
            style={{ background: theme.auraGlow }}
          />

          {/* Morphing Hero Status Card (opaque backing + z-30 elevation so curtain unfolds unmistakably from behind) */}
          <div
            ref={cardWrapRef}
            className="relative z-30 grid rounded-[24px] overflow-hidden bg-[#0A0C10] select-none"
            style={{
              boxShadow: '0 22px 48px -12px rgba(0, 0, 0, 0.86)',
            }}
          >
            {/* LAYER 1: Old Level Card (Silver or Gold — isolated z-0 stacking context) */}
            <div
              ref={oldLayerRef}
              className="col-start-1 row-start-1 h-full relative z-0 isolate rounded-[24px] overflow-hidden p-4"
              style={{
                backgroundImage: fromDef.colors.clientFrameBg,
                border: `1px solid ${fromDef.colors.clientFrameBorder}`,
              }}
            >
              <PrivilegeHeroCardSurface
                level={fromLevel}
                fullName={profile.fullName}
                pointsBalance={profile.pointsBalance}
                nextLevel={fromDef.nextLevel}
                nextThreshold={fromDef.nextThreshold}
                progressPercent={oldBarPct}
                barWidthOverride={oldBarPct}
                disableBarTransition
                pointsToNext={0}
              />
            </div>

            {/* LAYER 2: New Level Card (Gold or Platinum — isolated z-10 above oldLayer, wiped Left → Right) */}
            <div
              ref={newLayerRef}
              className="col-start-1 row-start-1 h-full relative z-10 isolate rounded-[24px] overflow-hidden p-4"
              style={{
                backgroundImage: toDef.colors.clientFrameBg,
                border: `1px solid ${toDef.colors.clientFrameBorder}`,
              }}
            >
              <PrivilegeHeroCardSurface
                level={toLevel}
                fullName={profile.fullName}
                pointsBalance={profile.pointsBalance}
                nextLevel={toDef.nextLevel}
                nextThreshold={toDef.nextThreshold}
                progressPercent={newPointsBarPct}
                barWidthOverride={newPointsBarPct}
                barScaleXOverride={newBarScale}
                disableBarTransition
                pointsToNext={profile.pointsToNext}
                footerOpacity={newFooterAlpha}
              />
            </div>

            {/* LAYER 3: Diagonal Luminous Wave Curtain Along Transformation Edge */}
            <div
              ref={curtainRef}
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 left-0 w-[34%] z-20"
              style={{
                background: theme.curtainBg,
                transform: 'skewX(-16deg)',
              }}
            />

            {/* LAYER 4: Secondary Tier Prism Cross-Sweep */}
            <div
              ref={prismCrossRef}
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 left-0 w-[26%] z-20"
              style={{
                background: isPlatinum
                  ? 'linear-gradient(90deg, transparent 0%, rgba(165,243,252,0.5) 50%, transparent 100%)'
                  : 'linear-gradient(90deg, transparent 0%, rgba(251,226,162,0.42) 50%, transparent 100%)',
                transform: isPlatinum ? 'skewX(22deg)' : 'skewX(-10deg)',
              }}
            />

            {/* LAYER 5: Precision Kinetic Light Lines & Perimeter Border Trace SVG */}
            <svg
              ref={svgLinesRef}
              aria-hidden="true"
              viewBox="0 0 390 216"
              preserveAspectRatio="none"
              className="pointer-events-none absolute inset-0 w-full h-full z-25"
            >
              <defs>
                <linearGradient id={`privStreamGrad-${toLevel}`} x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor={theme.lineSecondary} stopOpacity="0" />
                  <stop offset="45%" stopColor={theme.linePrimary} stopOpacity="0.95" />
                  <stop offset="80%" stopColor={theme.lineSecondary} stopOpacity="0.7" />
                  <stop offset="100%" stopColor={theme.lineSecondary} stopOpacity="0" />
                </linearGradient>
              </defs>

              {STREAMLINE_PATHS.map((d, i) => (
                <path
                  key={d}
                  d={d}
                  fill="none"
                  className="priv-streamline"
                  stroke={`url(#privStreamGrad-${toLevel})`}
                  strokeWidth={i % 2 === 0 ? 1.5 : 1}
                  strokeLinecap="round"
                />
              ))}

              {/* Top & Bottom Card Perimeter Metallic Forge Traces */}
              <path
                ref={borderTopRef}
                d="M 2 24 A 22 22 0 0 1 24 2 L 366 2 A 22 22 0 0 1 388 24"
                fill="none"
                stroke={theme.linePrimary}
                strokeWidth="1.75"
                strokeLinecap="round"
              />
              <path
                ref={borderBottomRef}
                d="M 2 192 A 22 22 0 0 0 24 214 L 366 214 A 22 22 0 0 0 388 192"
                fill="none"
                stroke={theme.lineSecondary}
                strokeWidth="1.5"
                strokeLinecap="round"
              />
            </svg>

            {/* LAYER 6: Big Metallic Lion (Left → Right Sweep, Dissolving Smoothly Past Midpoint) */}
            <div
              ref={lionWrapRef}
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 flex items-center justify-center z-30"
            >
              <MetallicLionEmblem
                level={toLevel}
                width={216}
                height={142}
                gradientOverride={LION_TRANSFORM_GRADIENTS[toLevel]}
                style={{
                  filter: isPlatinum
                    ? 'drop-shadow(0 0 22px rgba(116, 218, 240, 0.85)) drop-shadow(0 4px 12px rgba(0, 0, 0, 0.6))'
                    : 'drop-shadow(0 0 22px rgba(223, 190, 126, 0.85)) drop-shadow(0 4px 12px rgba(0, 0, 0, 0.6))',
                }}
              />
            </div>

            {/* LAYER 7: Subtle Final Satin Sheen Across Completed Card */}
            <div
              ref={finishSheenRef}
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 left-0 w-[38%] z-30"
              style={{
                background:
                  'linear-gradient(108deg, transparent 0%, rgba(255,255,255,0.22) 50%, transparent 100%)',
                transform: 'skewX(-18deg)',
              }}
            />
          </div>

          {/* BEHIND-CARD SILK CURTAIN (tucked invisibly inside card corner arc, widening to full width cleanly below card) */}
          <div
            ref={curtainMaskRef}
            className="relative z-10 -mt-[22px] overflow-hidden rounded-b-[24px]"
            style={{
              clipPath:
                'polygon(24px 0%, calc(100% - 24px) 0%, calc(100% - 7px) 18px, 100% 36px, 100% 100%, 0% 100%, 0% 36px, 7px 18px)',
              boxShadow: theme.drawerShadow,
            }}
          >
            <div
              ref={featuresWrapRef}
              className={`relative rounded-b-[24px] overflow-y-auto ${
                toDef.exclusiveNewBenefits.length > 4
                  ? 'pt-9 px-3.5 pb-3.5'
                  : 'pt-10 px-4 pb-4'
              }`}
              style={{
                backgroundImage: theme.drawerBg,
                borderLeft: `1px solid ${theme.drawerBorder}`,
                borderRight: `1px solid ${theme.drawerBorder}`,
                borderBottom: `1px solid ${theme.drawerBorder}`,
                willChange: 'transform',
              }}
            >
              {/* Deep shadow cast by the card onto the silk curtain emerging straight from behind it */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute top-0 inset-x-0 h-14"
                style={{
                  background:
                    'linear-gradient(180deg, rgba(0, 0, 0, 0.72) 0%, rgba(0, 0, 0, 0.24) 55%, rgba(0, 0, 0, 0) 100%)',
                }}
              />

              {/* Header Label — Clean Editorial Typography (Zero Pill Badge) */}
              <div
                className={`relative ${
                  toDef.exclusiveNewBenefits.length > 4 ? 'mb-2.5' : 'mb-3.5'
                }`}
              >
                <p
                  className="text-[11px] font-semibold uppercase tracking-[0.14em] leading-none"
                  style={{ color: theme.badgeText }}
                >
                  Statut {toDef.name} débloqué
                </p>
                <h2
                  className={`font-extrabold text-white tracking-tight leading-tight mt-1.5 ${
                    toDef.exclusiveNewBenefits.length > 4
                      ? 'text-[16px]'
                      : 'text-[17.5px]'
                  }`}
                >
                  Vos nouveaux privilèges {toDef.name}
                </h2>
              </div>

            {/* Exclusively New Features For This Level (Zero Old Tier Clutter) */}
            <div
              className={
                toDef.exclusiveNewBenefits.length > 4 ? 'space-y-1.5' : 'space-y-2'
              }
            >
              {toDef.exclusiveNewBenefits.map((item) => (
                <div
                  key={item.id}
                  className={`priv-perk-row flex items-center rounded-2xl ${
                    toDef.exclusiveNewBenefits.length > 4
                      ? 'gap-2.5 px-2.5 py-2'
                      : 'gap-3 px-3 py-2.5'
                  }`}
                  style={{
                    backgroundColor: theme.rowBg,
                    border: `1px solid ${theme.rowBorder}`,
                  }}
                >
                  <div
                    className={`rounded-xl flex items-center justify-center shrink-0 ${
                      toDef.exclusiveNewBenefits.length > 4 ? 'w-7 h-7' : 'w-8 h-8'
                    }`}
                    style={{
                      backgroundColor: theme.badgeBg,
                      border: `1px solid ${theme.badgeBorder}`,
                    }}
                  >
                    <ExclusiveBenefitRowIcon
                      icon={item.icon}
                      color={toDef.colors.cardBackAccent}
                    />
                  </div>
                  <span
                    className={`font-semibold text-white/95 leading-snug ${
                      toDef.exclusiveNewBenefits.length > 4
                        ? 'text-[12.5px]'
                        : 'text-[13px]'
                    }`}
                  >
                    {item.label}
                  </span>
                </div>
              ))}
            </div>

            {ackError && (
              <p
                role="alert"
                className="mt-2.5 text-[12px] font-semibold text-red-300 text-center"
              >
                Connexion instable — appuyez à nouveau sur Continuer.
              </p>
            )}

            {/* Required Explicit Continue Button (cannot be skipped until clicked) */}
            <div
              ref={continueBtnWrapRef}
              className={
                toDef.exclusiveNewBenefits.length > 4 ? 'mt-3 pt-0.5' : 'mt-4 pt-1'
              }
            >
              <button
                type="button"
                onClick={handleClickContinue}
                disabled={!continueReady || savingAck}
                className="w-full min-h-[46px] rounded-2xl font-extrabold text-[14px] inline-flex items-center justify-center gap-2 cursor-pointer active:scale-[0.97] transition-transform duration-150 ease-out disabled:opacity-65"
                style={{
                  backgroundImage: theme.ctaBg,
                  color: theme.ctaText,
                  boxShadow: theme.ctaShadow,
                }}
              >
                <Check className="w-4 h-4" />
                <span>{savingAck ? 'Validation…' : 'Continuer'}</span>
              </button>
            </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )

  if (!contained && typeof document !== 'undefined') {
    return createPortal(overlayNode, document.body)
  }
  return overlayNode
}
