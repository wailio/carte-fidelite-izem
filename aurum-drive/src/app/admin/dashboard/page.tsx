'use client'

import React, { useCallback, useEffect, useMemo, useState } from 'react'
import { createPortal } from 'react-dom'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  ArrowUpRight,
  Award,
  BadgePercent,
  Check,
  ChevronRight,
  Clock,
  Coffee,
  Fuel,
  Gauge,
  Plane,
  RefreshCw,
  Sparkles,
  SquareParking,
  TrendingUp,
  Users,
  Wallet,
  X,
} from 'lucide-react'
import {
  LevelHighlight,
  PRIVILEGE_LEVEL_ORDER,
  PRIVILEGE_LEVELS,
  PrivilegeLevel,
} from '@/lib/privilege-config'
import type { DashboardSummary, PrivilegeActivityRecord } from '@/lib/privilege-repo'
import { PrivilegeCard } from '@/components/privilege/PrivilegeCard'
import { showIosToast } from '@/components/ui/ios-dialog'
import { usePrivilegeLevels } from '@/hooks/usePrivilegeLevels'
import { readAdminCache, writeAdminCache } from '@/lib/admin-cache'
import {
  AnimatedNumber,
  animDelay,
  rowStagger,
  useCountUp,
  useDelayedLoading,
} from '@/components/admin/AdminMotion'

function HighlightIcon({
  icon,
  className = 'w-3.5 h-3.5',
}: {
  icon: LevelHighlight['icon']
  className?: string
}) {
  switch (icon) {
    case 'coffee':
      return <Coffee className={className} strokeWidth={1.85} />
    case 'parking':
      return <SquareParking className={className} strokeWidth={1.85} />
    case 'plane':
      return <Plane className={className} strokeWidth={1.85} />
    case 'percent':
      return <BadgePercent className={className} strokeWidth={1.85} />
    case 'gauge':
      return <Gauge className={className} strokeWidth={1.85} />
    case 'sparkles':
      return <Sparkles className={className} strokeWidth={1.85} />
    case 'fuel':
      return <Fuel className={className} strokeWidth={1.85} />
  }
}

function formatRelativeTimeFr(iso: string): string {
  const ts = new Date(iso).getTime()
  if (!Number.isFinite(ts)) return ''
  const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000))
  if (diffSec < 60) return 'À l’instant'
  const diffMin = Math.floor(diffSec / 60)
  if (diffMin < 60) return `Il y a ${diffMin} min`
  const diffHour = Math.floor(diffMin / 60)
  if (diffHour < 24) return `Il y a ${diffHour} h`
  const diffDay = Math.floor(diffHour / 24)
  if (diffDay === 1) return 'Hier'
  if (diffDay < 7) return `Il y a ${diffDay} j`
  return new Date(iso).toLocaleDateString('fr-FR', {
    day: 'numeric',
    month: 'short',
  })
}

function getActivityBadge(entry: PrivilegeActivityRecord): {
  label: string
  bg: string
  text: string
} {
  if (entry.actionType === 'level_upgraded_auto' || entry.actionType === 'level_changed_manual') {
    const def = PRIVILEGE_LEVELS[entry.level]
    return {
      label: `a atteint ${def.name}`,
      bg: def.colors.badgeBg,
      text: def.colors.badgeText,
    }
  }
  if (entry.actionType === 'client_created') {
    return {
      label: 'Nouveau',
      bg: '#ECFDF5',
      text: '#047857',
    }
  }
  if (entry.actionType === 'client_deleted') {
    return {
      label: 'Supprimé',
      bg: '#FEF2F2',
      text: '#B91C1C',
    }
  }
  if (entry.actionType === 'password_reset') {
    return {
      label: 'Accès',
      bg: '#F1F5F9',
      text: '#475569',
    }
  }
  if (entry.pointsDelta !== null && entry.pointsDelta !== 0) {
    const pos = entry.pointsDelta > 0
    return {
      label: `${pos ? '+' : ''}${entry.pointsDelta} pts`,
      bg: pos ? '#EBF8FB' : '#FEF2F2',
      text: pos ? '#0B7584' : '#B91C1C',
    }
  }
  return {
    label: 'Mise à jour',
    bg: '#F3F4F6',
    text: '#374151',
  }
}

interface TierBannerProps {
  level: PrivilegeLevel
  index: number
  motionKey: number
  count: number
  percent: number
  canHover: boolean
  onSelect: (level: PrivilegeLevel) => void
}

function TierBannerCard({
  level,
  index,
  motionKey,
  count,
  percent,
  canHover,
  onSelect,
}: TierBannerProps) {
  const { levels } = usePrivilegeLevels()
  const def = levels[level]
  const [motion, setMotion] = useState({
    hovering: false,
    rx: 0,
    ry: 0,
    rz: -13,
    sx: 50,
    sy: 50,
  })

  // All 3 outer tier shapes glide smoothly from Left -> Right;
  // inside each shape, the metallic 3D card glides the OTHER way (Right -> Left).
  const entranceClass = 'adm-in-left'

  const handleMouseMove = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (!canHover) return
    const rect = e.currentTarget.getBoundingClientRect()
    const px = ((e.clientX - rect.left) / rect.width) * 100
    const py = ((e.clientY - rect.top) / rect.height) * 100
    const nx = (px - 50) / 50
    const ny = (py - 50) / 50
    setMotion({
      hovering: true,
      rx: Math.max(-8, Math.min(8, -ny * 8)),
      ry: Math.max(-10, Math.min(10, nx * 10)),
      rz: -13 + nx * 2.5,
      sx: Math.round(px),
      sy: Math.round(py),
    })
  }

  const handleMouseLeave = () => {
    setMotion({
      hovering: false,
      rx: 0,
      ry: 0,
      rz: -13,
      sx: 50,
      sy: 50,
    })
  }

  const sweepTranslateX = (motion.sx - 50) * 0.7

  return (
    <div className={entranceClass} style={animDelay(60 + index * 85)}>
      <button
        type="button"
        onClick={() => onSelect(level)}
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        aria-label={`Consulter les avantages de la carte ${def.name} (${count} membres)`}
        className="group relative w-full text-left rounded-[22px] overflow-hidden cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0B7584] transition-transform duration-200 ease-out hover:-translate-y-0.5 active:scale-[0.98]"
        style={{
          backgroundImage: def.colors.bannerGradient,
          border: `1px solid ${def.colors.bannerBorder}`,
          boxShadow:
            '0 10px 26px -14px rgba(15, 23, 42, 0.2), inset 0 1px 0 rgba(255, 255, 255, 0.72)',
          minHeight: 132,
        }}
      >
      {/* Faceted diagonal light curves */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -top-10 -left-8 w-[64%] h-[155%] rounded-[48%]"
        style={{
          background: def.colors.bannerFacet,
          transform: 'rotate(-16deg)',
        }}
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-12 left-[22%] w-[52%] h-[125%] rounded-[52%]"
        style={{
          background:
            'linear-gradient(180deg, rgba(255,255,255,0.42) 0%, rgba(255,255,255,0) 78%)',
          transform: 'rotate(12deg)',
        }}
      />

      {/* Crisp Diagonal Specular Light Ribbon */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 -inset-x-1/4"
        style={{
          opacity: motion.hovering ? 1 : 0,
          background:
            'linear-gradient(114deg, rgba(255,255,255,0) 34%, rgba(255,255,255,0.28) 49%, rgba(255,255,255,0.08) 54%, rgba(255,255,255,0) 66%)',
          transform: `translate3d(${sweepTranslateX}%, 0, 0)`,
          transition:
            'opacity 240ms ease-out, transform 240ms cubic-bezier(0.22, 1, 0.36, 1)',
        }}
      />

      <div className="relative z-10 flex items-center gap-3 sm:gap-4 px-3.5 sm:px-4 py-3.5 h-full">
        {/* Left Physical 3D Tilting Metallic Emblem Card — enters from the OTHER way (Right -> Left) */}
        <div
          className="w-[74px] sm:w-[82px] xl:w-[88px] shrink-0 py-0.5 pl-0.5"
          style={{ perspective: 720 }}
        >
          <div className="adm-in-right-card" style={animDelay(115 + index * 85)}>
            <div
              style={{
                transform: `rotateX(${motion.rx}deg) rotateY(${motion.ry}deg) rotate(${motion.rz}deg) scale(${
                  motion.hovering ? 1.04 : 1
                })`,
                transition: motion.hovering
                  ? 'transform 160ms cubic-bezier(0.22, 1, 0.36, 1)'
                  : 'transform 420ms cubic-bezier(0.22, 1, 0.36, 1)',
                willChange: 'transform',
              }}
            >
              <PrivilegeCard
                level={level}
                variant="medium"
                tilt={0}
                sheenX={motion.sx}
                sheenY={motion.sy}
              />
            </div>
          </div>
        </div>

        {/* Right Title + Highlights */}
        <div className="flex-1 min-w-0 flex flex-col justify-between gap-2.5">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h2
                className="adm-text-unveil text-[19px] sm:text-[21px] font-extrabold tracking-[0.04em] text-[#14171C] leading-none"
                style={animDelay(140 + index * 70)}
              >
                {def.upperName}
              </h2>
              <p
                className="adm-sub-unveil text-[10.5px] font-semibold text-[#14171C]/55 mt-1 tnum"
                style={animDelay(200 + index * 70)}
              >
                {def.threshold === 0 ? 'Dès l’inscription' : `Dès ${def.threshold} pts`}
              </p>
            </div>
            <span
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold tnum shrink-0 backdrop-blur-sm"
              style={{
                background: 'rgba(255, 255, 255, 0.72)',
                color: '#14171C',
                border: '1px solid rgba(255, 255, 255, 0.85)',
              }}
            >
              <AnimatedNumber value={count} duration={650} delay={160 + index * 70} triggerKey={motionKey} />
              <span className="text-[#14171C]/50 font-medium">
                · <AnimatedNumber value={percent} duration={650} delay={160 + index * 70} triggerKey={motionKey} suffix="%" />
              </span>
            </span>
          </div>

          <div className="grid grid-cols-3 divide-x divide-black/[0.08] pt-0.5">
            {def.highlights.map((h, idx) => (
              <div
                key={h.id}
                className={`flex items-start gap-1.5 min-w-0 ${
                  idx === 0 ? 'pr-1.5' : idx === 2 ? 'pl-1.5' : 'px-1.5'
                }`}
              >
                <span className="text-[#14171C]/80 shrink-0 mt-[1px]">
                  <HighlightIcon icon={h.icon} className="w-3.5 h-3.5" />
                </span>
                <span className="text-[10.5px] xl:text-[11px] font-semibold leading-[1.2] text-[#14171C]/90 break-words">
                  {h.label}
                </span>
              </div>
            ))}
          </div>
        </div>
        </div>
      </button>
    </div>
  )
}

interface DonutSegment {
  level: PrivilegeLevel
  count: number
  percent: number
  start: number
  length: number
  offset: number
  color: string
  name: string
}

function TierDonutChart({
  loading,
  totalMembers,
  levelCounts,
  levelPercentages,
  reducedMotion,
  motionKey,
  onSelectLevel,
}: {
  loading: boolean
  totalMembers: number
  levelCounts: Record<PrivilegeLevel, number>
  levelPercentages: Record<PrivilegeLevel, number>
  reducedMotion: boolean
  motionKey: number
  onSelectLevel: (level: PrivilegeLevel) => void
}) {
  const [hoveredLevel, setHoveredLevel] = useState<PrivilegeLevel | null>(null)
  const maskId = `izem-donut-mask-${motionKey}`

  const radius = 76
  const strokeWidth = 24
  const circumference = 2 * Math.PI * radius

  const segments = useMemo<DonutSegment[]>(() => {
    if (totalMembers <= 0) return []
    const active = PRIVILEGE_LEVEL_ORDER.filter((lvl) => levelCounts[lvl] > 0)
    const gap = active.length > 1 ? 6 : 0
    const usable = circumference - active.length * gap

    let cursor = 0
    return active.map((lvl) => {
      const count = levelCounts[lvl]
      const rawLength = (count / totalMembers) * usable
      const length = Math.max(4, rawLength)
      const seg: DonutSegment = {
        level: lvl,
        count,
        percent: levelPercentages[lvl],
        start: cursor,
        length,
        offset: -cursor,
        color: PRIVILEGE_LEVELS[lvl].colors.donutHex,
        name: PRIVILEGE_LEVELS[lvl].name,
      }
      cursor += rawLength + gap
      return seg
    })
  }, [totalMembers, levelCounts, levelPercentages, circumference])

  const animatedTotal = useCountUp(totalMembers, {
    duration: 840,
    delay: 220,
    triggerKey: motionKey,
    enabled: !loading && totalMembers > 0,
  })

  const activeLevel = hoveredLevel
  const activeDef = activeLevel ? PRIVILEGE_LEVELS[activeLevel] : null

  return (
    <div className="flex flex-col justify-between h-full">
      <div className="flex items-start justify-between gap-3 mb-3">
        <div>
          <h3 className="adm-text-unveil text-[15px] font-bold text-[#1D1D1F] tracking-tight" style={animDelay(260)}>
            Répartition des cartes
          </h3>
          <p className="adm-sub-unveil text-[12px] text-[#6B7280] mt-0.5" style={animDelay(310)}>
            Cliquez sur un niveau pour filtrer les membres
          </p>
        </div>
        {totalMembers > 0 && (
          <Link
            href="/admin/clients-fideles"
            className="text-[12px] font-semibold text-[#0B7584] hover:underline shrink-0 inline-flex items-center gap-0.5"
          >
            Liste
            <ChevronRight className="w-3.5 h-3.5" />
          </Link>
        )}
      </div>

      {loading ? (
        <div className="flex-1 flex flex-col items-center justify-center gap-5 py-1">
          <div className="relative w-[196px] h-[196px] flex items-center justify-center">
            <svg viewBox="0 0 200 200" className="w-full h-full -rotate-90" aria-hidden="true">
              <circle
                cx="100"
                cy="100"
                r={radius}
                fill="none"
                stroke="#F1F5F9"
                strokeWidth={strokeWidth}
              />
            </svg>
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center px-6">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[#94A3B8]">
                Total cartes
              </span>
              <span className="text-[28px] font-bold text-[#CBD5E1] leading-none mt-1 tnum">
                —
              </span>
            </div>
          </div>
          <div className="w-full space-y-2 opacity-60">
            {PRIVILEGE_LEVEL_ORDER.map((lvl) => (
              <div
                key={lvl}
                className="w-full h-[38px] rounded-xl border border-black/[0.04] bg-[#F8FAFC]"
              />
            ))}
          </div>
        </div>
      ) : totalMembers === 0 ? (
        <div className="flex-1 flex flex-col items-center justify-center py-8 text-center">
          <svg
            width="164"
            height="164"
            viewBox="0 0 200 200"
            className="mb-3"
            aria-hidden="true"
          >
            <circle
              cx="100"
              cy="100"
              r={radius}
              fill="none"
              stroke="#E5E7EB"
              strokeWidth={strokeWidth}
              strokeDasharray="6 6"
            />
            <text
              x="100"
              y="98"
              textAnchor="middle"
              className="fill-[#1D1D1F] text-[26px] font-bold"
            >
              0
            </text>
            <text
              x="100"
              y="118"
              textAnchor="middle"
              className="fill-[#6B7280] text-[11px] font-medium"
            >
              membres
            </text>
          </svg>
          <p className="text-[13px] font-semibold text-[#374151]">
            Aucun membre Privilège enregistré
          </p>
          <p className="text-[12px] text-[#6B7280] mt-0.5 mb-3">
            Créez la première carte depuis Clients Fidèles.
          </p>
          <Link
            href="/admin/clients-fideles"
            className="px-3.5 py-1.5 rounded-full bg-[#111827] text-white text-[12px] font-semibold hover:bg-[#1F2937] transition-colors"
          >
            Ajouter un membre
          </Link>
        </div>
      ) : (
        <div className="flex-1 flex flex-col items-center justify-center gap-5 py-1">
          <div className="relative w-[196px] h-[196px] flex items-center justify-center">
            <svg
              key={`donut-svg-${motionKey}`}
              viewBox="0 0 200 200"
              className="w-full h-full -rotate-90 overflow-visible"
              role="img"
              aria-label={`Répartition des membres : Silver ${levelPercentages.silver}%, Gold ${levelPercentages.gold}%, Platinum ${levelPercentages.platinum}%`}
            >
              <defs>
                {/* Single clockwise sweep mask from 12 o'clock (userSpaceOnUse prevents any edge/hover clipping) */}
                <mask id={maskId} maskUnits="userSpaceOnUse" x="-24" y="-24" width="248" height="248">
                  <circle
                    cx="100"
                    cy="100"
                    r={radius}
                    fill="none"
                    stroke="#FFFFFF"
                    strokeWidth={strokeWidth + 18}
                    strokeDasharray={circumference}
                    className={reducedMotion ? '' : 'adm-donut-sweep'}
                    style={
                      {
                        '--donut-circ': `${circumference}px`,
                        '--adm-delay': '90ms',
                        strokeDashoffset: reducedMotion ? 0 : undefined,
                      } as React.CSSProperties
                    }
                  />
                </mask>
              </defs>

              <circle
                cx="100"
                cy="100"
                r={radius}
                fill="none"
                stroke="#F1F5F9"
                strokeWidth={strokeWidth}
              />

              <g mask={`url(#${maskId})`}>
                {segments.map((seg) => {
                  const isHovered = hoveredLevel === seg.level
                  const isDimmed = hoveredLevel !== null && !isHovered
                  return (
                    <circle
                      key={seg.level}
                      cx="100"
                      cy="100"
                      r={radius}
                      fill="none"
                      stroke={seg.color}
                      strokeWidth={strokeWidth}
                      strokeLinecap="butt"
                      strokeDasharray={`${seg.length} ${circumference}`}
                      strokeDashoffset={seg.offset}
                      tabIndex={0}
                      role="button"
                      aria-label={`${seg.name} : ${seg.count} membres (${seg.percent}%)`}
                      onMouseEnter={() => setHoveredLevel(seg.level)}
                      onMouseLeave={() => setHoveredLevel(null)}
                      onFocus={() => setHoveredLevel(seg.level)}
                      onBlur={() => setHoveredLevel(null)}
                      onClick={() => onSelectLevel(seg.level)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault()
                          onSelectLevel(seg.level)
                        }
                      }}
                      className="cursor-pointer focus:outline-none origin-center"
                      style={{
                        opacity: isDimmed ? 0.34 : 1,
                        transform: isHovered ? 'scale(1.035)' : 'scale(1)',
                        transition: reducedMotion
                          ? 'none'
                          : 'opacity 180ms ease-out, transform 180ms cubic-bezier(0.22, 1, 0.36, 1)',
                      }}
                    />
                  )
                })}
              </g>
            </svg>

            {/* Center Readout */}
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center px-6">
              {activeLevel && activeDef ? (
                <>
                  <span
                    className="text-[11px] font-bold uppercase tracking-wider"
                    style={{ color: activeDef.colors.accentText }}
                  >
                    {activeDef.name}
                  </span>
                  <span className="text-[28px] font-bold text-[#1D1D1F] leading-none mt-1 tnum">
                    {levelCounts[activeLevel]}
                  </span>
                  <span className="text-[12px] font-semibold text-[#6B7280] mt-1 tnum">
                    {levelPercentages[activeLevel]}% des cartes
                  </span>
                </>
              ) : (
                <>
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-[#6B7280]">
                    Total cartes
                  </span>
                  <span className="text-[30px] font-bold text-[#1D1D1F] leading-none mt-1 tnum">
                    {animatedTotal}
                  </span>
                  <span className="text-[11.5px] text-[#6B7280] mt-1">
                    {totalMembers > 1 ? 'membres actifs' : 'membre actif'}
                  </span>
                </>
              )}
            </div>
          </div>

          {/* Interactive Tier Legend with staggered left-to-right progress sweeps */}
          <div className="w-full space-y-2">
            {PRIVILEGE_LEVEL_ORDER.map((lvl, lvlIdx) => {
              const def = PRIVILEGE_LEVELS[lvl]
              const count = levelCounts[lvl]
              const pct = levelPercentages[lvl]
              const isHighlighted = hoveredLevel === lvl
              return (
                <button
                  key={`${lvl}-${motionKey}`}
                  type="button"
                  onMouseEnter={() => setHoveredLevel(lvl)}
                  onMouseLeave={() => setHoveredLevel(null)}
                  onClick={() => onSelectLevel(lvl)}
                  style={rowStagger(lvlIdx, 300)}
                  className={`adm-row-in w-full flex items-center gap-3 px-3 py-2 rounded-xl border text-left transition-colors duration-150 ease-out cursor-pointer active:scale-[0.985] ${
                    isHighlighted
                      ? 'bg-black/[0.035] border-black/10'
                      : 'bg-white border-black/[0.05] hover:bg-black/[0.02]'
                  }`}
                >
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: def.colors.donutHex }}
                  />
                  <span className="text-[13px] font-semibold text-[#1D1D1F] w-20 shrink-0">
                    {def.name}
                  </span>
                  <div className="flex-1 h-1.5 rounded-full bg-[#F1F5F9] overflow-hidden">
                    <div
                      className="h-full rounded-full overflow-hidden"
                      style={{
                        width: `${pct}%`,
                      }}
                    >
                      <div
                        className="w-full h-full rounded-full adm-bar-sweep"
                        style={{
                          ...animDelay(380 + lvlIdx * 90),
                          backgroundColor: def.colors.donutHex,
                        }}
                      />
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0 tnum text-[12.5px]">
                    <span className="font-bold text-[#1D1D1F]">{count}</span>
                    <span className="text-[#6B7280] w-9 text-right">{pct}%</span>
                  </div>
                </button>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}

function TierBenefitsModal({
  level,
  memberCount,
  percent,
  reducedMotion,
  onClose,
}: {
  level: PrivilegeLevel | null
  memberCount: number
  percent: number
  reducedMotion: boolean
  onClose: () => void
}) {
  const { levels } = usePrivilegeLevels()
  const [renderedLevel, setRenderedLevel] = useState<PrivilegeLevel | null>(level)
  const [isMounted, setIsMounted] = useState(Boolean(level))
  const [isActive, setIsActive] = useState(false)
  const closeTimerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null)

  const handleClose = useCallback(() => {
    setIsActive(false)
    if (closeTimerRef.current) clearTimeout(closeTimerRef.current)
    closeTimerRef.current = setTimeout(() => {
      setIsMounted(false)
      setRenderedLevel(null)
      onClose()
    }, reducedMotion ? 0 : 190)
  }, [onClose, reducedMotion])

  useEffect(() => {
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current)
      closeTimerRef.current = null
    }
    if (!level) {
      setIsActive(false)
      const t = setTimeout(() => {
        setIsMounted(false)
        setRenderedLevel(null)
      }, reducedMotion ? 0 : 190)
      return () => clearTimeout(t)
    }
    setRenderedLevel(level)
    setIsMounted(true)
    if (reducedMotion) {
      setIsActive(true)
      return
    }
    setIsActive(false)
    let raf2 = 0
    const raf1 = requestAnimationFrame(() => {
      raf2 = requestAnimationFrame(() => setIsActive(true))
    })
    return () => {
      cancelAnimationFrame(raf1)
      cancelAnimationFrame(raf2)
    }
  }, [level, reducedMotion])

  useEffect(() => {
    if (!isMounted) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') handleClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [isMounted, handleClose])

  if (!isMounted || !renderedLevel || typeof document === 'undefined') return null
  const def = levels[renderedLevel]

  return createPortal(
    <div
      className={`fixed inset-0 z-[9990] flex items-end sm:items-center justify-center sm:p-4 transition-opacity ${
        isActive ? 'duration-260 ease-out opacity-100' : 'duration-180 ease-out opacity-0'
      }`}
      style={{
        backgroundColor: 'rgba(15, 23, 42, 0.48)',
        backdropFilter: 'blur(12px)',
        WebkitBackdropFilter: 'blur(12px)',
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="tier-modal-title"
      onClick={handleClose}
    >
      <div
        className={`w-full sm:max-w-[520px] bg-white rounded-t-[26px] sm:rounded-[26px] shadow-2xl border border-black/[0.06] overflow-hidden transition-[transform,opacity] ease-[cubic-bezier(0.32,0.72,0,1)] ${
          isActive
            ? 'duration-280 translate-y-0 scale-100 opacity-100'
            : 'duration-180 translate-y-3 sm:translate-y-2 scale-[0.95] opacity-0'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className="relative px-5 pt-5 pb-4 border-b border-black/[0.06]"
          style={{ backgroundImage: def.colors.bannerGradient }}
        >
          <button
            type="button"
            onClick={handleClose}
            aria-label="Fermer"
            className="absolute top-4 right-4 w-8 h-8 rounded-full bg-white/80 hover:bg-white flex items-center justify-center text-[#111827] transition-colors cursor-pointer active:scale-95"
          >
            <X className="w-4 h-4" />
          </button>

          <div className="flex items-center gap-4 pr-10">
            <div className="w-[82px] shrink-0">
              <PrivilegeCard level={renderedLevel} variant="medium" tilt={-8} />
            </div>
            <div>
              <span
                className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold"
                style={{
                  backgroundColor: def.colors.badgeBg,
                  color: def.colors.badgeText,
                  border: `1px solid ${def.colors.badgeBorder}`,
                }}
              >
                {memberCount} membre{memberCount > 1 ? 's' : ''} · {percent}%
              </span>
              <h3
                id="tier-modal-title"
                className="text-[22px] font-extrabold tracking-wide text-[#111827] mt-1.5"
              >
                CARTE {def.upperName}
              </h3>
              <p className="text-[12.5px] font-medium text-[#374151]">
                {def.threshold === 0
                  ? 'Attribuée dès l’ouverture du compte'
                  : `Passage automatique à ${def.threshold} points`}
              </p>
            </div>
          </div>
        </div>

        <div className="p-5 max-h-[60vh] overflow-y-auto">
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#6B7280] mb-3">
            Tous les avantages inclus ({def.benefits.length})
          </p>
          <ul className="space-y-2">
            {def.benefits.map((benefit, idx) => (
              <li
                key={benefit}
                style={rowStagger(idx, 60)}
                className="adm-row-in flex items-start gap-2.5 px-3 py-2 rounded-xl bg-[#F8FAFC] border border-black/[0.04]"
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
                <span className="text-[13.5px] font-medium text-[#1D1D1F]">
                  {benefit}
                </span>
              </li>
            ))}
          </ul>
        </div>

        <div className="px-5 py-4 bg-[#F8FAFC] border-t border-black/[0.06] flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={handleClose}
            className="px-4 py-2 rounded-xl text-[13px] font-semibold text-[#4B5563] hover:bg-black/5 transition-colors cursor-pointer"
          >
            Fermer
          </button>
          <div className="flex items-center gap-2">
            <Link
              href={`/admin/interface-client?niveau=${renderedLevel}`}
              className="px-3.5 py-2 rounded-xl bg-white border border-black/10 text-[13px] font-semibold text-[#111827] hover:bg-black/[0.03] transition-colors"
            >
              Aperçu QR
            </Link>
            <Link
              href={`/admin/clients-fideles?niveau=${renderedLevel}`}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#111827] text-white text-[13px] font-semibold hover:bg-[#1F2937] transition-colors"
            >
              Voir les membres {def.name}
              <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </div>
    </div>,
    document.body
  )
}

export default function AdminDashboardPage() {
  const router = useRouter()
  const [summary, setSummary] = useState<DashboardSummary | null>(() =>
    readAdminCache<DashboardSummary>('dashboard')
  )
  const [loading, setLoading] = useState(() => !readAdminCache<DashboardSummary>('dashboard'))
  const [refreshing, setRefreshing] = useState(false)
  const [motionKey, setMotionKey] = useState(0)
  const [selectedTier, setSelectedTier] = useState<PrivilegeLevel | null>(null)
  const [canHover, setCanHover] = useState(false)
  const [reducedMotion, setReducedMotion] = useState(false)
  const showDelayedSkeleton = useDelayedLoading(loading && !summary, 260)

  useEffect(() => {
    if (typeof window === 'undefined') return
    const hoverMq = window.matchMedia('(hover: hover) and (pointer: fine)')
    const motionMq = window.matchMedia('(prefers-reduced-motion: reduce)')
    setCanHover(hoverMq.matches && !motionMq.matches)
    setReducedMotion(motionMq.matches)
  }, [])

  const loadSummary = useCallback(async (manual = false) => {
    if (manual) setRefreshing(true)
    try {
      const res = await fetch('/api/admin/privilege/dashboard', {
        cache: 'no-store',
      })
      if (!res.ok) throw new Error('Erreur')
      const data = (await res.json()) as DashboardSummary
      writeAdminCache('dashboard', data)
      setSummary(data)
      if (manual) {
        setMotionKey((k) => k + 1)
        showIosToast('Tableau de bord actualisé', 'success')
      }
    } catch {
      if (manual) showIosToast('Impossible de charger le tableau de bord', 'error')
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }, [])

  useEffect(() => {
    loadSummary(false)
  }, [loadSummary])

  const counts = summary?.levelCounts ?? { silver: 0, gold: 0, platinum: 0 }
  const percents = summary?.levelPercentages ?? { silver: 0, gold: 0, platinum: 0 }
  const totalMembers = summary?.totalMembers ?? 0

  return (
    <div className="min-h-screen pb-14">
      {/* Sticky Frosted Header */}
      <header className="sticky top-0 z-20 px-4 sm:px-8 h-16 flex items-center justify-between gap-3 bg-white/80 backdrop-blur-md border-b border-black/[0.05]">
        <div className="min-w-0">
          <h1 className="adm-text-unveil text-[17px] sm:text-[18px] font-bold text-[#1D1D1F] tracking-tight truncate">
            Tableau de bord
            <span className="hidden sm:inline text-[#8E8E93] font-medium"> · Programme Privilège</span>
          </h1>
        </div>

        <div className="adm-in-right flex items-center gap-2.5 shrink-0" style={animDelay(40)}>
          <Link
            href="/admin/avis-google"
            className="text-[12px] font-medium text-[#6B7280] hover:text-[#111827] underline underline-offset-4 decoration-[#6B7280]/60 hover:decoration-[#111827] transition-colors whitespace-nowrap px-1 py-1"
          >
            Clics Avis Google
          </Link>
          <button
            type="button"
            onClick={() => loadSummary(true)}
            disabled={refreshing}
            title="Actualiser"
            aria-label="Actualiser le tableau de bord"
            className="w-9 h-9 rounded-full bg-white border border-black/[0.06] shadow-xs flex items-center justify-center text-[#1D1D1F] hover:bg-black/[0.03] active:scale-[0.95] transition-transform cursor-pointer disabled:opacity-60"
          >
            <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
          </button>
          <Link
            href="/admin/clients-fideles"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#111827] text-white text-[12.5px] font-semibold hover:bg-[#1F2937] active:scale-[0.97] transition-transform whitespace-nowrap"
          >
            Clients Fidèles
            <ArrowUpRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </header>

      <div className="px-4 sm:px-8 pt-6 max-w-[1440px] mx-auto space-y-5">
        {/* TOP ROW: 3 Card Offers always rendered smoothly (Left->Right banners, Right->Left cards inside) */}
        <section aria-label="Niveaux de cartes Privilège">
          <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
            {PRIVILEGE_LEVEL_ORDER.map((lvl, idx) => (
              <TierBannerCard
                key={lvl}
                level={lvl}
                index={idx}
                motionKey={motionKey}
                count={counts[lvl]}
                percent={percents[lvl]}
                canHover={canHover}
                onSelect={setSelectedTier}
              />
            ))}
          </div>
        </section>

        {/* MIDDLE SLIM KPI STRIP (rises softly with synced count-up metrics) */}
        <section aria-label="Indicateurs clés du mois">
          <div className="admin-card adm-in-up overflow-hidden" style={animDelay(150)}>
            <div className="grid grid-cols-2 xl:grid-cols-4 gap-px bg-black/[0.055]">
              <Link
                href="/admin/clients-fideles"
                className="group bg-white p-4 sm:px-5 flex items-center justify-between gap-2.5 hover:bg-[#FAFAFC] transition-colors"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 text-[10.5px] sm:text-[11px] font-semibold uppercase tracking-wider text-[#6B7280] leading-tight">
                    <Users className="w-3.5 h-3.5 text-[#0B7584] shrink-0" />
                    <span>Membres</span>
                  </div>
                  <div className="flex items-baseline gap-2 mt-1.5 flex-wrap">
                    <span className="text-[21px] sm:text-[22px] font-bold text-[#1D1D1F] leading-none tnum">
                      {summary ? (
                        <AnimatedNumber value={summary.totalMembers} delay={210} triggerKey={motionKey} />
                      ) : (
                        '—'
                      )}
                    </span>
                    {summary && (
                      <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full whitespace-nowrap tnum">
                        +<AnimatedNumber value={summary.newMembersThisMonth} delay={260} triggerKey={motionKey} /> ce mois
                      </span>
                    )}
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-[#9CA3AF] group-hover:translate-x-0.5 transition-transform shrink-0" />
              </Link>

              <Link
                href="/admin/clients-fideles"
                className="group bg-white p-4 sm:px-5 flex items-center justify-between gap-2.5 hover:bg-[#FAFAFC] transition-colors"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 text-[10.5px] sm:text-[11px] font-semibold uppercase tracking-wider text-[#6B7280] leading-tight">
                    <Wallet className="w-3.5 h-3.5 text-[#0B7584] shrink-0" />
                    <span>Dépenses mois</span>
                  </div>
                  <div className="flex items-baseline gap-1.5 mt-1.5 flex-wrap">
                    <span className="text-[18px] sm:text-[20px] xl:text-[21px] font-bold text-[#1D1D1F] leading-none tnum">
                      {summary ? (
                        <AnimatedNumber
                          value={summary.monthlySpending}
                          formatLocale
                          suffix=" DA"
                          delay={250}
                          duration={860}
                          triggerKey={motionKey}
                        />
                      ) : (
                        '—'
                      )}
                    </span>
                    {summary && (
                      <span className="text-[11px] text-[#6B7280] font-medium whitespace-nowrap">
                        · {summary.monthlyRentalsCount} loc.
                      </span>
                    )}
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-[#9CA3AF] group-hover:translate-x-0.5 transition-transform shrink-0" />
              </Link>

              <Link
                href="/admin/activite"
                className="group bg-white p-4 sm:px-5 flex items-center justify-between gap-2.5 hover:bg-[#FAFAFC] transition-colors"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 text-[10.5px] sm:text-[11px] font-semibold uppercase tracking-wider text-[#6B7280] leading-tight">
                    <TrendingUp className="w-3.5 h-3.5 text-[#0B7584] shrink-0" />
                    <span>Activité mois</span>
                  </div>
                  <div className="flex items-baseline gap-2 mt-1.5 flex-wrap">
                    <span className="text-[20px] sm:text-[22px] font-bold text-[#1D1D1F] leading-none tnum">
                      {summary ? (
                        <AnimatedNumber
                          value={summary.monthlyPointsAdded}
                          prefix="+"
                          suffix=" pts"
                          delay={290}
                          duration={840}
                          triggerKey={motionKey}
                        />
                      ) : (
                        '—'
                      )}
                    </span>
                    {summary && (
                      <span className="text-[11px] font-semibold text-[#B7882E] bg-[#FEF7E6] px-2 py-0.5 rounded-full whitespace-nowrap tnum">
                        {summary.monthlyUpgradesCount} évolution{summary.monthlyUpgradesCount > 1 ? 's' : ''}
                      </span>
                    )}
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-[#9CA3AF] group-hover:translate-x-0.5 transition-transform shrink-0" />
              </Link>

              <Link
                href="/admin/clients-fideles?filtre=proches"
                className="group bg-white p-4 sm:px-5 flex items-center justify-between gap-2.5 hover:bg-[#FAFAFC] transition-colors"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 text-[10.5px] sm:text-[11px] font-semibold uppercase tracking-wider text-[#6B7280] leading-tight">
                    <Award className="w-3.5 h-3.5 text-[#B7882E] shrink-0" />
                    <span>Proches (&lt; 50 pts)</span>
                  </div>
                  <div className="flex items-baseline gap-2 mt-1.5">
                    <span className="text-[21px] sm:text-[22px] font-bold text-[#1D1D1F] leading-none tnum">
                      {summary ? (
                        <AnimatedNumber value={summary.nearUpgradeCount} delay={330} triggerKey={motionKey} />
                      ) : (
                        '—'
                      )}
                    </span>
                    <span className="text-[11px] text-[#6B7280] font-medium whitespace-nowrap">
                      à suivre
                    </span>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-[#9CA3AF] group-hover:translate-x-0.5 transition-transform shrink-0" />
              </Link>
            </div>
          </div>
        </section>

        {/* BOTTOM ASYMMETRIC ROW: Left Recent Activity (slides in from Left) / Right Donut Chart (slides in from Right) */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
          {/* Left: Activité récente */}
          <div className="lg:col-span-7 adm-in-left flex" style={animDelay(200)}>
            <Link
              href="/admin/activite"
              className="flex-1 admin-card admin-card-interactive p-5 flex flex-col cursor-pointer group focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0B7584]"
            >
            <div className="flex items-start justify-between gap-3 mb-4">
              <div>
                <h2 className="adm-text-unveil text-[15px] font-bold text-[#1D1D1F] tracking-tight group-hover:text-[#0B7584] transition-colors" style={animDelay(240)}>
                  Activité récente
                </h2>
                <p className="adm-sub-unveil text-[12px] text-[#6B7280] mt-0.5" style={animDelay(290)}>
                  Points ajoutés et passages au niveau supérieur
                </p>
              </div>
              <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#F5F5F7] group-hover:bg-[#111827] group-hover:text-white text-[12px] font-semibold text-[#1D1D1F] transition-colors shrink-0 whitespace-nowrap">
                Voir tout
                <ArrowUpRight className="w-3.5 h-3.5" />
              </span>
            </div>

            {!summary ? (
              <div className="space-y-2.5 flex-1 min-h-[260px]">
                {showDelayedSkeleton &&
                  [0, 1, 2, 3, 4].map((i) => (
                    <div
                      key={i}
                      className="h-14 rounded-2xl bg-[#F8FAFC] border border-black/[0.03]"
                    />
                  ))}
              </div>
            ) : summary.recentActivity.length === 0 ? (
              <div className="flex-1 flex flex-col items-center justify-center py-12 text-center">
                <div className="w-11 h-11 rounded-2xl bg-[#F5F5F7] flex items-center justify-center text-[#6B7280] mb-3">
                  <Clock className="w-5 h-5" />
                </div>
                <p className="text-[13.5px] font-semibold text-[#1D1D1F]">
                  Aucune activité récente
                </p>
                <p className="text-[12px] text-[#6B7280] mt-1 max-w-[280px]">
                  Les ajouts de clients, locations et ajustements de points apparaîtront ici automatiquement.
                </p>
                <span className="mt-4 px-4 py-2 rounded-full bg-[#111827] text-white text-[12px] font-semibold">
                  Ouvrir le journal complet
                </span>
              </div>
            ) : (
              <div className="divide-y divide-black/[0.05] -mx-2">
                {summary.recentActivity.slice(0, 7).map((entry, idx) => {
                  const badge = getActivityBadge(entry)
                  return (
                    <div
                      key={entry.id}
                      style={rowStagger(idx, 240)}
                      className="adm-row-in flex items-center gap-3.5 px-2.5 py-2.5 rounded-xl group-hover:bg-black/[0.012] transition-colors"
                    >
                      <PrivilegeCard level={entry.level} variant="mini" />

                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-[13.5px] font-semibold text-[#1D1D1F] truncate">
                            {entry.clientName}
                          </span>
                          <span className="text-[11px] font-mono text-[#6B7280] bg-[#F3F4F6] px-1.5 py-0.5 rounded-md shrink-0">
                            {entry.memberNumber}
                          </span>
                        </div>
                        <p className="text-[12px] text-[#6B7280] truncate mt-0.5">
                          {entry.summary}
                          {entry.oldBalance !== null && entry.newBalance !== null && (
                            <span className="text-[#4B5563] font-medium tnum">
                              {' '}· {entry.oldBalance} → {entry.newBalance} pts
                            </span>
                          )}
                        </p>
                      </div>

                      <div className="flex flex-col items-end gap-1 shrink-0">
                        <span
                          className="px-2 py-0.5 rounded-full text-[11px] font-semibold tnum whitespace-nowrap"
                          style={{
                            backgroundColor: badge.bg,
                            color: badge.text,
                          }}
                        >
                          {badge.label}
                        </span>
                        <span className="text-[11px] text-[#8E8E93] whitespace-nowrap">
                          {formatRelativeTimeFr(entry.createdAt)}
                        </span>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
            </Link>
          </div>

          {/* Right: Donut Chart Répartition des cartes */}
          <div className="lg:col-span-5 adm-in-right flex" style={animDelay(230)}>
            <div className="flex-1 admin-card p-5 flex flex-col">
              <TierDonutChart
                loading={loading && !summary}
                totalMembers={totalMembers}
                levelCounts={counts}
                levelPercentages={percents}
                reducedMotion={reducedMotion}
                motionKey={motionKey}
                onSelectLevel={(lvl) =>
                  router.push(`/admin/clients-fideles?niveau=${lvl}`)
                }
              />
            </div>
          </div>
        </section>
      </div>

      {/* Interactive Tier Benefits Modal with smooth Pop-In & faster Pop-Out */}
      <TierBenefitsModal
        level={selectedTier}
        memberCount={selectedTier ? counts[selectedTier] : 0}
        percent={selectedTier ? percents[selectedTier] : 0}
        reducedMotion={reducedMotion}
        onClose={() => setSelectedTier(null)}
      />
    </div>
  )
}
