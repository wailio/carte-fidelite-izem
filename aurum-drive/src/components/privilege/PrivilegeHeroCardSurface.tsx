'use client'

import React from 'react'
import { PRIVILEGE_LEVELS, PrivilegeLevel } from '@/lib/privilege-config'
import { MetallicLionEmblem, PrivilegeCard } from '@/components/privilege/PrivilegeCard'

export interface PrivilegeHeroCardSurfaceProps {
  level: PrivilegeLevel
  fullName: string
  pointsBalance: number
  nextLevel: PrivilegeLevel | null
  nextThreshold: number | null
  progressPercent: number
  pointsToNext: number
  /** Optional smooth override for progress bar width% during animations */
  barWidthOverride?: number
  /** Optional GPU transform scaleX override (0..1) on progress bar */
  barScaleXOverride?: number
  /** Disable CSS width transition when driven frame-by-frame by GSAP */
  disableBarTransition?: boolean
  /** Optional smooth count-up override for displayed points during zoom */
  displayedPointsOverride?: number
  /** Optional ambient backdrop blur override for GPU compositing safety */
  ambientCardsOpacity?: number
  /** Optional footer headline fade/morph opacity */
  footerOpacity?: number
  /** Optional target threshold when previewing an aspirational higher tier card */
  previewTargetThreshold?: number
  /** Optional right-slot action (e.g. 'Carte 3D' button or close X button) */
  rightAction?: React.ReactNode
}

export function PrivilegeHeroCardSurface({
  level,
  fullName,
  pointsBalance,
  nextLevel,
  nextThreshold,
  progressPercent,
  pointsToNext,
  barWidthOverride,
  barScaleXOverride,
  disableBarTransition = false,
  displayedPointsOverride,
  ambientCardsOpacity = 0.4,
  footerOpacity = 1,
  previewTargetThreshold,
  rightAction,
}: PrivilegeHeroCardSurfaceProps) {
  const def = PRIVILEGE_LEVELS[level]
  const nextDef = nextLevel ? PRIVILEGE_LEVELS[nextLevel] : null
  const shownPoints = displayedPointsOverride ?? pointsBalance
  const isAspirationalPreview =
    typeof previewTargetThreshold === 'number' && previewTargetThreshold > 0
  const previewRemaining = isAspirationalPreview
    ? Math.max(0, previewTargetThreshold - pointsBalance)
    : 0
  const previewRatio = isAspirationalPreview
    ? Math.min(100, Math.round((pointsBalance / previewTargetThreshold) * 100))
    : 0
  const barWidth =
    barWidthOverride !== undefined
      ? barWidthOverride
      : isAspirationalPreview
        ? previewRatio
        : nextDef
          ? progressPercent
          : 100

  return (
    <>
      {/* Ambient Blurred Tilted Card Layer */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden"
        style={{ filter: 'blur(3px)', opacity: ambientCardsOpacity }}
      >
        <div className="absolute -left-5 -top-5 w-[132px] -rotate-12">
          <PrivilegeCard level={level} variant="medium" />
        </div>
        <div className="absolute -right-4 top-2 w-[142px] rotate-[16deg] opacity-75">
          <PrivilegeCard level={level} variant="medium" />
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
      <div className="relative z-10 flex items-center justify-between gap-2">
        <div className="flex items-center gap-3 min-w-0">
          <MetallicLionEmblem level={level} width={48} height={32} />
          <span aria-hidden="true" className="w-px h-8 bg-white/20 shrink-0" />
          <div className="min-w-0">
            <p className="text-[16.5px] font-bold text-white leading-tight truncate">
              {fullName}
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
            </div>
          </div>
        </div>

        {rightAction && <div className="relative z-10 shrink-0">{rightAction}</div>}
      </div>

      {/* Frosted Inner Points + Progression Panel */}
      <div className="relative z-10 rounded-[16px] px-3.5 py-3 bg-white/[0.08] border border-white/[0.12] backdrop-blur-md flex items-center gap-3">
        <div className="pr-3 border-r border-white/15 shrink-0">
          <p
            className="text-[30px] font-extrabold leading-none tnum"
            style={{ color: def.colors.cardBackAccent }}
          >
            {shownPoints}
          </p>
          <p className="text-[11px] font-medium text-white/75 mt-1">points</p>
        </div>

        <div className="flex-1 min-w-0">
          {isAspirationalPreview ? (
            <>
              <p className="text-[11.5px] font-medium text-white/90 truncate mb-2">
                Objectif {def.upperName}
              </p>
              <div className="w-full h-2.5 rounded-full bg-white/15 overflow-hidden">
                <div
                  className={`h-full rounded-full ${
                    disableBarTransition ? '' : 'transition-[width] duration-700 ease-out'
                  }`}
                  style={{
                    width: `${Math.max(0, Math.min(100, barWidth))}%`,
                    transform:
                      barScaleXOverride !== undefined
                        ? `scaleX(${Math.max(0, Math.min(1, barScaleXOverride))})`
                        : undefined,
                    transformOrigin: 'left center',
                    backgroundImage: def.colors.clientProgressBar,
                  }}
                />
              </div>
              <p className="text-[11px] font-medium text-white/65 mt-1.5 tnum">
                {pointsBalance} / {previewTargetThreshold}
              </p>
            </>
          ) : nextDef ? (
            <>
              <p className="text-[11.5px] font-medium text-white/90 truncate mb-2">
                Progression vers {nextDef.upperName}
              </p>
              <div className="w-full h-2.5 rounded-full bg-white/15 overflow-hidden">
                <div
                  className={`h-full rounded-full ${
                    disableBarTransition ? '' : 'transition-[width] duration-700 ease-out'
                  }`}
                  style={{
                    width: `${Math.max(0, Math.min(100, barWidth))}%`,
                    transform:
                      barScaleXOverride !== undefined
                        ? `scaleX(${Math.max(0, Math.min(1, barScaleXOverride))})`
                        : undefined,
                    transformOrigin: 'left center',
                    backgroundImage: def.colors.clientProgressBar,
                  }}
                />
              </div>
              <p className="text-[11px] font-medium text-white/65 mt-1.5 tnum">
                {pointsBalance} / {nextThreshold}
              </p>
            </>
          ) : (
            <>
              <p className="text-[11.5px] font-semibold text-white/95 mb-2">
                Niveau maximal · Cumul illimité
              </p>
              <div className="w-full h-2.5 rounded-full bg-white/15 overflow-hidden">
                <div
                  className={`h-full rounded-full ${
                    disableBarTransition ? '' : 'transition-[width] duration-700 ease-out'
                  }`}
                  style={{
                    width: `${Math.max(0, Math.min(100, barWidth))}%`,
                    transform:
                      barScaleXOverride !== undefined
                        ? `scaleX(${Math.max(0, Math.min(1, barScaleXOverride))})`
                        : undefined,
                    transformOrigin: 'left center',
                    backgroundImage: def.colors.clientProgressBar,
                  }}
                />
              </div>
              <p className="text-[11px] font-medium text-white/75 mt-1.5 tnum">
                {pointsBalance} pts cumulés · Aucun plafond
              </p>
            </>
          )}
        </div>
      </div>

      {/* Bottom Headline Line */}
      <p
        className="relative z-10 text-[12px] font-medium text-white/85 leading-snug transition-opacity duration-300"
        style={{ opacity: footerOpacity }}
      >
        {isAspirationalPreview ? (
          previewRemaining > 0 ? (
            <>
              Encore{' '}
              <strong
                className="font-bold tnum"
                style={{ color: def.colors.cardBackAccent }}
              >
                {previewRemaining}
              </strong>{' '}
              points pour débloquer {def.name}
            </>
          ) : (
            <>Palier {def.name} atteint</>
          )
        ) : nextDef && pointsToNext > 0 ? (
          <>
            Plus que{' '}
            <strong
              className="font-bold tnum"
              style={{ color: def.colors.cardBackAccent }}
            >
              {pointsToNext}
            </strong>{' '}
            points avant {nextDef.name}
          </>
        ) : nextDef ? (
          <>Niveau supérieur débloqué</>
        ) : (
          <>Privilèges Platinum actifs — vos points continuent de s&apos;accumuler</>
        )}
      </p>
      </div>
    </>
  )
}
