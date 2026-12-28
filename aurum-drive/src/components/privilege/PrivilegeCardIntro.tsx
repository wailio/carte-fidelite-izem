'use client'

import React, { useEffect, useRef, useState } from 'react'
import {
  ArrowRight,
  BadgePercent,
  Check,
  Coffee,
  Fuel,
  Gauge,
  Plane,
  RotateCw,
  Sparkles,
  SquareParking,
  X,
} from 'lucide-react'
import {
  LevelHighlight,
  PRIVILEGE_LEVELS,
  PrivilegeLevel,
} from '@/lib/privilege-config'
import type { ClientSafeProfile } from '@/lib/privilege-repo'
import { PrivilegeCard } from '@/components/privilege/PrivilegeCard'

function IntroHighlightIcon({
  icon,
  color,
}: {
  icon: LevelHighlight['icon']
  color: string
}) {
  const props = { className: 'w-4 h-4', strokeWidth: 1.85, style: { color } }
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

export interface PrivilegeCardIntroProps {
  profile: ClientSafeProfile
  /** 'intro' auto-plays <= 2.4s once per session; 'replay' stays interactive; 'level-up' shows automatic promotion */
  mode: 'intro' | 'replay' | 'level-up'
  reducedMotion: boolean
  onFinish: () => void
  onAcknowledgeLevel?: () => void
}

export function PrivilegeCardIntro({
  profile,
  mode,
  reducedMotion,
  onFinish,
  onAcknowledgeLevel,
}: PrivilegeCardIntroProps) {
  // Freeze transition source level across parent re-renders once ack-level completes
  const [capturedFromLevel] = useState<PrivilegeLevel | null>(
    () => profile.levelUpFrom
  )
  const isLevelUp = mode === 'level-up' && Boolean(capturedFromLevel)
  const fromLevel: PrivilegeLevel = capturedFromLevel ?? profile.level
  const toLevel: PrivilegeLevel = profile.level
  const toDef = PRIVILEGE_LEVELS[toLevel]
  const fromDef = PRIVILEGE_LEVELS[fromLevel]

  // Animation stages
  // For 'intro' / 'replay': start facing Verso (rotateY: 180deg) -> flip to Recto (rotateY: 0deg)
  // For 'level-up': start facing fromLevel Recto -> spin 360deg -> swap mid-spin to toLevel Recto
  const [entered, setEntered] = useState(reducedMotion)
  const [exiting, setExiting] = useState(false)
  const [rotateY, setRotateY] = useState(() => {
    if (reducedMotion) return 0
    return isLevelUp ? 0 : 180
  })
  const [displayedLevel, setDisplayedLevel] = useState<PrivilegeLevel>(() => {
    if (reducedMotion) return toLevel
    return isLevelUp ? fromLevel : toLevel
  })
  const [showSheen, setShowSheen] = useState(false)
  const [haloBurst, setHaloBurst] = useState(false)
  const [perksVisible, setPerksVisible] = useState(reducedMotion && isLevelUp)
  const [canTilt, setCanTilt] = useState(false)

  // Interactive pointer/touch tilt
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, sx: 48, sy: 28 })
  const stageRef = useRef<HTMLDivElement>(null)
  const ackFiredRef = useRef(false)

  const triggerAcknowledge = () => {
    if (isLevelUp && !ackFiredRef.current) {
      ackFiredRef.current = true
      onAcknowledgeLevel?.()
    }
  }

  const dismiss = () => {
    if (exiting) return
    triggerAcknowledge()
    if (reducedMotion) {
      onFinish()
      return
    }
    setExiting(true)
    setTimeout(() => {
      onFinish()
    }, 240)
  }

  useEffect(() => {
    if (reducedMotion) {
      if (isLevelUp) {
        triggerAcknowledge()
      } else if (mode === 'intro') {
        const t = setTimeout(() => onFinish(), 750)
        return () => clearTimeout(t)
      }
      return
    }

    const timers: ReturnType<typeof setTimeout>[] = []

    // 1. Entrance rise from scale(0.95)
    const raf = requestAnimationFrame(() => setEntered(true))

    if (isLevelUp) {
      // 0..480ms: old card settles
      // 480ms: begin 360deg spin + mid-spin upgrade metamorphosis
      timers.push(
        setTimeout(() => {
          setRotateY(360)
        }, 460)
      )
      timers.push(
        setTimeout(() => {
          setDisplayedLevel(toLevel)
          setHaloBurst(true)
          setShowSheen(true)
          triggerAcknowledge()
        }, 860)
      )
      timers.push(
        setTimeout(() => {
          setPerksVisible(true)
          setCanTilt(true)
        }, 1260)
      )
    } else {
      // 'intro' or 'replay'
      // 320ms: flip 180deg (Verso -> Recto)
      timers.push(
        setTimeout(() => {
          setRotateY(0)
        }, 300)
      )
      timers.push(
        setTimeout(() => {
          setShowSheen(true)
        }, 780)
      )
      timers.push(
        setTimeout(() => {
          setCanTilt(true)
        }, 1050)
      )
      if (mode === 'intro') {
        // Auto-exit under 2.5s budget (start fade at 2120ms, done at 2380ms)
        timers.push(
          setTimeout(() => {
            setExiting(true)
          }, 2120)
        )
        timers.push(
          setTimeout(() => {
            onFinish()
          }, 2380)
        )
      }
    }

    return () => {
      cancelAnimationFrame(raf)
      timers.forEach(clearTimeout)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, reducedMotion])

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!canTilt || reducedMotion || !stageRef.current) return
    if (e.pointerType === 'touch' && e.buttons === 0) return
    const rect = stageRef.current.getBoundingClientRect()
    const nx = (e.clientX - rect.left) / rect.width - 0.5
    const ny = (e.clientY - rect.top) / rect.height - 0.5
    setTilt({
      rx: Math.max(-9, Math.min(9, -ny * 18)),
      ry: Math.max(-9, Math.min(9, nx * 18)),
      sx: Math.round(((e.clientX - rect.left) / rect.width) * 100),
      sy: Math.round(((e.clientY - rect.top) / rect.height) * 100),
    })
  }

  const resetTilt = () => {
    setTilt({ rx: 0, ry: 0, sx: 48, sy: 28 })
  }

  const handleToggleSide = () => {
    if (reducedMotion || isLevelUp) return
    setRotateY((prev) => (prev % 360 === 0 ? 180 : 0))
  }

  const activeDef = PRIVILEGE_LEVELS[displayedLevel]
  const isShowingFront = rotateY % 360 === 0

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={
        isLevelUp
          ? `Félicitations ! Passage au niveau ${toDef.name}`
          : `Votre carte Privilège ${toDef.name}`
      }
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center px-5 py-6 overflow-hidden transition-opacity ${
        exiting
          ? 'opacity-0 duration-200 ease-in'
          : entered
            ? 'opacity-100 duration-300 ease-out'
            : 'opacity-0'
      }`}
      style={{
        backgroundColor: '#0A0D12',
        backgroundImage: `radial-gradient(circle at 50% 36%, ${activeDef.colors.haloRgba}, rgba(10, 13, 18, 0.96) 66%)`,
      }}
    >
      <style>{`
        @keyframes privLightSweep {
          0% {
            transform: translateX(-135%) skewX(-18deg);
            opacity: 0;
          }
          28% {
            opacity: 0.72;
          }
          100% {
            transform: translateX(210%) skewX(-18deg);
            opacity: 0;
          }
        }
        @keyframes privHaloRing {
          0% {
            transform: scale(0.95);
            opacity: 0.78;
          }
          100% {
            transform: scale(1.24);
            opacity: 0;
          }
        }
      `}</style>

      {/* Top Skip / Close Action (>= 44x44px hit target) */}
      <div className="absolute top-4 right-4 sm:top-6 sm:right-6 z-20 flex items-center gap-2">
        <button
          type="button"
          onClick={dismiss}
          className="min-h-[44px] min-w-[44px] px-4 rounded-full bg-white/10 hover:bg-white/18 border border-white/15 text-[13px] font-semibold text-white inline-flex items-center gap-1.5 cursor-pointer active:scale-[0.96] transition-[transform,background-color] duration-150 ease-out"
        >
          <span>{mode === 'replay' ? 'Fermer' : 'Passer'}</span>
          {mode === 'replay' && <X className="w-4 h-4" />}
        </button>
      </div>

      {/* Main Content Stack */}
      <div
        className={`relative w-full max-w-[380px] flex flex-col items-center text-center transition-[transform,opacity] ${
          exiting
            ? 'scale-[0.96] opacity-0 duration-200 ease-in'
            : entered
              ? 'scale-100 opacity-100 duration-300 ease-out'
              : 'scale-[0.95] opacity-0'
        }`}
      >
        {/* Top Eyebrow */}
        <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-white/60 mb-5">
          {isLevelUp ? 'ÉVOLUTION PRIVILÈGE' : 'IZEM MOTORS PRIVILÈGE'}
        </p>

        {/* 3D Card Stage */}
        <div
          ref={stageRef}
          onPointerMove={handlePointerMove}
          onPointerLeave={resetTilt}
          onPointerUp={resetTilt}
          className="relative w-[248px] sm:w-[272px] mb-6 touch-none"
          style={{ perspective: 1200 }}
        >
          {/* Celebration Burst Halo on Level-Up */}
          {haloBurst && !reducedMotion && (
            <span
              aria-hidden="true"
              className="pointer-events-none absolute -inset-3 rounded-[34px] border-2"
              style={{
                borderColor: toDef.colors.cardBackAccent,
                animation: 'privHaloRing 820ms cubic-bezier(0.22, 1, 0.36, 1) forwards',
              }}
            />
          )}

          {/* 3D Rotator */}
          <div
            className="relative w-full aspect-[1.06/1]"
            style={{
              transformStyle: 'preserve-3d',
              transform: reducedMotion
                ? 'none'
                : `rotateX(${tilt.rx}deg) rotateY(${rotateY + tilt.ry}deg)`,
              transition: reducedMotion
                ? 'none'
                : 'transform 760ms cubic-bezier(0.22, 1, 0.36, 1)',
            }}
          >
            {/* FRONT FACE (Recto) */}
            <div
              className="absolute inset-0 rounded-[26px] overflow-hidden"
              style={{
                backfaceVisibility: 'hidden',
                WebkitBackfaceVisibility: 'hidden',
              }}
            >
              <PrivilegeCard
                level={displayedLevel}
                variant="large"
                side="front"
                sheenX={tilt.sx}
                sheenY={tilt.sy}
              />

              {/* Diagonal Light Sweep Overlay (GPU transform + opacity only) */}
              {showSheen && !reducedMotion && (
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-0 left-0 w-1/2"
                  style={{
                    background:
                      'linear-gradient(90deg, rgba(255,255,255,0) 0%, rgba(255,255,255,0.26) 50%, rgba(255,255,255,0) 100%)',
                    animation:
                      'privLightSweep 900ms cubic-bezier(0.22, 1, 0.36, 1) forwards',
                  }}
                />
              )}
            </div>

            {/* BACK FACE (Verso — QR + Official Numbers) */}
            {!reducedMotion && (
              <div
                className="absolute inset-0 rounded-[26px] overflow-hidden"
                style={{
                  backfaceVisibility: 'hidden',
                  WebkitBackfaceVisibility: 'hidden',
                  transform: 'rotateY(180deg)',
                }}
              >
                <PrivilegeCard
                  level={displayedLevel}
                  variant="large"
                  side="back"
                />
              </div>
            )}
          </div>
        </div>

        {/* Status Copy Below Card */}
        {isLevelUp ? (
          <div className="space-y-4 w-full">
            <div>
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-[11.5px] font-semibold text-white/90 mb-2">
                <span style={{ color: fromDef.colors.cardBackAccent }}>
                  {fromDef.name}
                </span>
                <ArrowRight className="w-3.5 h-3.5 text-white/50" />
                <span
                  className="font-bold"
                  style={{ color: toDef.colors.cardBackAccent }}
                >
                  {toDef.name}
                </span>
              </div>

              <h2 className="text-[24px] font-extrabold text-white tracking-tight leading-tight">
                Félicitations, {profile.firstName} !
              </h2>
              <p className="text-[14px] text-white/75 mt-1">
                Vous passez au niveau{' '}
                <strong style={{ color: toDef.colors.cardBackAccent }}>
                  {toDef.name}
                </strong>{' '}
                avec <span className="tnum font-semibold text-white">{profile.pointsBalance} pts</span>
              </p>
            </div>

            {/* Unlocked Perks Staggered Grid */}
            <div className="grid grid-cols-3 gap-2 pt-1">
              {toDef.highlights.map((h, i) => (
                <div
                  key={h.id}
                  className={`rounded-2xl p-2.5 bg-white/[0.08] border border-white/12 flex flex-col items-center gap-1.5 text-center transition-[transform,opacity] ${
                    perksVisible
                      ? 'translate-y-0 scale-100 opacity-100 duration-300 ease-out'
                      : 'translate-y-2 scale-[0.95] opacity-0'
                  }`}
                  style={{
                    transitionDelay: perksVisible && !reducedMotion ? `${i * 55}ms` : '0ms',
                  }}
                >
                  <IntroHighlightIcon
                    icon={h.icon}
                    color={toDef.colors.cardBackAccent}
                  />
                  <span className="text-[11px] font-semibold text-white/90 leading-tight">
                    {h.label}
                  </span>
                </div>
              ))}
            </div>

            <button
              type="button"
              onClick={dismiss}
              className="w-full h-12 rounded-2xl bg-white text-[#111827] hover:bg-white/92 font-bold text-[14px] inline-flex items-center justify-center gap-2 cursor-pointer active:scale-[0.97] transition-transform duration-150 ease-out shadow-lg"
            >
              <Check className="w-4 h-4" />
              Découvrir mon nouvel espace
            </button>
          </div>
        ) : (
          <div className="space-y-2.5 w-full">
            <h2 className="text-[21px] font-bold text-white tracking-tight">
              {profile.fullName}
            </h2>
            <div className="flex items-center justify-center gap-2">
              <span
                className="inline-flex items-center px-3 py-0.5 rounded-full text-[11px] font-extrabold tracking-wider"
                style={{
                  backgroundImage: toDef.colors.metallicGradient,
                  color: '#111827',
                }}
              >
                CARTE {toDef.upperName}
              </span>
              <span className="text-[12.5px] font-semibold text-white/70 tnum">
                {profile.pointsBalance} points
              </span>
            </div>

            {mode === 'replay' && (
              <div className="pt-3 flex items-center justify-center gap-2.5">
                {!reducedMotion && (
                  <button
                    type="button"
                    onClick={handleToggleSide}
                    className="min-h-[44px] px-4 rounded-xl bg-white/10 hover:bg-white/18 border border-white/15 text-[13px] font-semibold text-white inline-flex items-center gap-2 cursor-pointer active:scale-[0.97] transition-transform"
                  >
                    <RotateCw className="w-4 h-4" />
                    {isShowingFront ? 'Voir le verso' : 'Voir le recto'}
                  </button>
                )}
                <button
                  type="button"
                  onClick={dismiss}
                  className="min-h-[44px] px-5 rounded-xl bg-white text-[#111827] text-[13px] font-bold inline-flex items-center justify-center cursor-pointer active:scale-[0.97] transition-transform"
                >
                  Revenir à l&apos;accueil
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
