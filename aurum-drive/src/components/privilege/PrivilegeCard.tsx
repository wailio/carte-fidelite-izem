'use client'

import React, { useEffect, useState } from 'react'
import {
  PRIVILEGE_CONTACT_NUMBERS,
  PRIVILEGE_LEVELS,
  PrivilegeLevel,
} from '@/lib/privilege-config'

export interface PrivilegeCardProps {
  level: PrivilegeLevel
  variant?: 'mini' | 'medium' | 'large' | 'showcase'
  side?: 'front' | 'back'
  /** Optional interactive 3D flip toggle or automatic transform */
  tilt?: number
  className?: string
  style?: React.CSSProperties
  /** Subtle mouse/touch specular sheen */
  sheenX?: number
  sheenY?: number
  /** QR target base origin override (defaults to window.location.origin) */
  qrBaseUrl?: string
}

/**
 * Metallic lion-car silhouette rendered via CSS alpha mask on public/images/izem-emblem.png.
 * Preserves exact brand geometry while tinting cleanly in Silver, Gold, or Icy Platinum.
 */
const LIGHT_SURFACE_GRADIENTS: Record<PrivilegeLevel, string> = {
  silver:
    'linear-gradient(135deg, #475569 0%, #7C8797 38%, #A8B3C2 68%, #334155 100%)',
  gold:
    'linear-gradient(135deg, #8F6111 0%, #C69335 38%, #E1B764 68%, #9B6C18 100%)',
  platinum:
    'linear-gradient(135deg, #075969 0%, #0E8A9F 38%, #47BFD4 68%, #0A6A7C 100%)',
}

const SHOWCASE_EMBLEM_GRADIENTS: Record<PrivilegeLevel, string> = {
  silver:
    'linear-gradient(112deg, #D8E0EA 0%, #FFFFFF 34%, #8E99A8 62%, #F1F5F9 84%, #A5B0BF 100%)',
  gold:
    'linear-gradient(112deg, #FFF3CC 0%, #E7C278 32%, #FFF7DB 50%, #B38332 76%, #E4BE72 100%)',
  platinum:
    'linear-gradient(108deg, #F8FAFC 0%, #CBD5E1 30%, #E2E8F0 44%, #7AE0F5 68%, #28B0CC 100%)',
}

const SHOWCASE_RIM_GRADIENTS: Record<PrivilegeLevel, string> = {
  silver:
    'linear-gradient(142deg, #F8FAFC 0%, #8A95A5 28%, #FFFFFF 52%, #5F6B7A 78%, #E2E8F0 100%)',
  gold:
    'linear-gradient(142deg, #FFF3CD 0%, #C59234 28%, #FFE7A2 54%, #745014 78%, #E9C778 100%)',
  platinum:
    'linear-gradient(142deg, #E2E8F0 0%, #435260 28%, #77DCF0 54%, #0E8FA8 78%, #B4F0FC 100%)',
}

const SHOWCASE_EDGE_SHADOWS: Record<PrivilegeLevel, string> = {
  silver: '0 14px 24px -10px rgba(10, 14, 22, 0.44), 0 6px 14px -6px rgba(148, 163, 184, 0.22)',
  gold: '0 20px 30px -10px rgba(8, 10, 16, 0.56), 0 10px 22px -6px rgba(212, 168, 83, 0.34)',
  platinum: '0 15px 26px -10px rgba(8, 14, 22, 0.46), 0 8px 18px -6px rgba(40, 176, 204, 0.26)',
}

export function MetallicLionEmblem({
  level,
  width,
  height,
  surface = 'card',
  gradientOverride,
  className = '',
  style = {},
}: {
  level: PrivilegeLevel
  width: number | string
  height: number | string
  surface?: 'card' | 'light'
  gradientOverride?: string
  className?: string
  style?: React.CSSProperties
}) {
  const def = PRIVILEGE_LEVELS[level]
  const bg =
    gradientOverride ||
    (surface === 'light'
      ? LIGHT_SURFACE_GRADIENTS[level]
      : def.colors.metallicGradient)
  const dropFilter =
    surface === 'light'
      ? 'drop-shadow(0 1px 2px rgba(15, 23, 42, 0.2))'
      : `drop-shadow(0 2px 5px rgba(0, 0, 0, 0.78)) drop-shadow(0 0 11px ${def.colors.haloRgba})`

  return (
    <div
      aria-label={`Emblème IZEM MOTORS ${def.name}`}
      className={`relative shrink-0 select-none ${className}`}
      style={{
        width,
        height,
        backgroundImage: bg,
        WebkitMaskImage: "url('/images/izem-emblem.png')",
        maskImage: "url('/images/izem-emblem.png')",
        WebkitMaskSize: 'contain',
        maskSize: 'contain',
        WebkitMaskRepeat: 'no-repeat',
        maskRepeat: 'no-repeat',
        WebkitMaskPosition: 'center',
        maskPosition: 'center',
        maskMode: 'alpha',
        filter: dropFilter,
        ...style,
      }}
    />
  )
}

export function PrivilegeCard({
  level,
  variant = 'large',
  side = 'front',
  tilt = 0,
  className = '',
  style = {},
  sheenX = 50,
  sheenY = 30,
  qrBaseUrl,
}: PrivilegeCardProps) {
  const def = PRIVILEGE_LEVELS[level]
  const [qrDataUrl, setQrDataUrl] = useState<string>('')

  useEffect(() => {
    if (side !== 'back') return
    let cancelled = false
    const origin =
      qrBaseUrl ||
      (typeof window !== 'undefined' ? window.location.origin : 'https://izem.autos')
    const url = `${origin}/carte-fid`
    import('qrcode')
      .then(({ default: QRCode }) =>
        QRCode.toDataURL(url, {
          width: 240,
          margin: 1,
          color: {
            dark: '#FFFFFF',
            light: '#00000000',
          },
          errorCorrectionLevel: 'M',
        })
      )
      .then((dataUrl) => {
        if (!cancelled) setQrDataUrl(dataUrl)
      })
      .catch(() => {
        if (!cancelled) setQrDataUrl('')
      })
    return () => {
      cancelled = true
    }
  }, [side, level, qrBaseUrl])

  if (variant === 'mini') {
    return (
      <div
        aria-label={`Carte ${def.name}`}
        className={`relative shrink-0 overflow-hidden flex items-center justify-center select-none ${className}`}
        style={{
          width: 40,
          height: 32,
          borderRadius: 9,
          background: 'linear-gradient(148deg, #25272D 0%, #14161A 52%, #0B0C0F 100%)',
          boxShadow: `
            0 0 0 1px rgba(255, 255, 255, 0.12) inset,
            0 1px 0 rgba(255, 255, 255, 0.18) inset,
            0 4px 10px -2px rgba(0, 0, 0, 0.35),
            0 2px 8px -2px ${def.colors.haloRgba}
          `,
          ...style,
        }}
      >
        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            inset: 0,
            background:
              'linear-gradient(128deg, rgba(255,255,255,0.08) 0%, rgba(255,255,255,0.02) 38%, rgba(255,255,255,0) 65%)',
            pointerEvents: 'none',
          }}
        />
        <MetallicLionEmblem level={level} width={28} height={16} />
      </div>
    )
  }

  if (variant === 'showcase') {
    const beamX = Math.max(22, Math.min(78, 44 + (sheenX - 50) * 0.45))
    const beamY = Math.max(6, Math.min(44, 15 + (sheenY - 50) * 0.25))
    const sheenOffset = (sheenX - 50) * 0.65

    return (
      <div
        aria-label={`Carte IZEM MOTORS ${def.name}`}
        className={`relative w-full select-none ${className}`}
        style={{
          aspectRatio: '1.03 / 1',
          borderRadius: 19,
          padding: 1.5,
          backgroundImage: SHOWCASE_RIM_GRADIENTS[level],
          boxShadow: SHOWCASE_EDGE_SHADOWS[level],
          transform: tilt !== 0 ? `rotate(${tilt}deg)` : undefined,
          ...style,
        }}
      >
        <div
          className="relative w-full h-full overflow-hidden flex items-center justify-center"
          style={{
            borderRadius: 17.5,
            background: 'linear-gradient(155deg, #16181D 0%, #0A0B0E 48%, #040507 100%)',
            boxShadow:
              'inset 0 0 0 1px rgba(0, 0, 0, 0.8), inset 0 -10px 22px rgba(0, 0, 0, 0.65)',
          }}
        >
          {/* Brushed anodized micro-grain across metal face */}
          <div
            aria-hidden="true"
            style={{
              position: 'absolute',
              inset: 0,
              backgroundImage:
                'repeating-linear-gradient(138deg, rgba(255,255,255,0.028) 0px, rgba(255,255,255,0.028) 1px, transparent 1px, transparent 2.5px)',
              opacity: 0.8,
              pointerEvents: 'none',
            }}
          />

          {/* Angled overhead brushed metallic spotlight */}
          <div
            aria-hidden="true"
            style={{
              position: 'absolute',
              inset: '-10%',
              background: `radial-gradient(ellipse 84% 58% at ${beamX}% ${beamY}%, rgba(255,255,255,0.22) 0%, rgba(255,255,255,0.06) 44%, transparent 74%)`,
              transition: 'background 200ms cubic-bezier(0.22, 1, 0.36, 1)',
              pointerEvents: 'none',
            }}
          />

          {/* Crisp diagonal specular metallic sweep */}
          <div
            aria-hidden="true"
            style={{
              position: 'absolute',
              inset: '-25%',
              background:
                'linear-gradient(124deg, rgba(255,255,255,0) 36%, rgba(255,255,255,0.045) 47%, rgba(255,255,255,0.11) 50%, rgba(255,255,255,0.04) 53%, rgba(255,255,255,0) 64%)',
              transform: `translate3d(${sheenOffset}%, 0, 0)`,
              transition: 'transform 220ms cubic-bezier(0.22, 1, 0.36, 1)',
              pointerEvents: 'none',
            }}
          />

          {/* Large sculptural lion-car emblem matching reference proportions */}
          <div className="relative z-10 w-full h-full flex items-center justify-center px-1 py-1.5">
            <MetallicLionEmblem
              level={level}
              width="94%"
              height="86%"
              gradientOverride={SHOWCASE_EMBLEM_GRADIENTS[level]}
              style={{
                transform: 'translateY(1px) scale(1.06)',
              }}
            />
          </div>
        </div>
      </div>
    )
  }

  const isMedium = variant === 'medium'
  const emblemW = isMedium ? '68%' : '72%'
  const emblemH = isMedium ? 58 : 92
  // Convert pointer position (sheenX/Y 0..100) into a clean diagonal specular sweep offset (-45%..+45%)
  const sheenOffset = (sheenX - 50) * 0.85 + (sheenY - 50) * 0.35
  const sheenAngle = 118 + (sheenX - 50) * 0.24

  return (
    <div
      className={`relative w-full overflow-hidden select-none ${className}`}
      style={{
        aspectRatio: '1.08 / 1',
        borderRadius: isMedium ? 16 : 22,
        background: 'linear-gradient(148deg, #25282E 0%, #16181D 48%, #0B0C0F 100%)',
        boxShadow: `
          0 0 0 1px rgba(255, 255, 255, 0.11) inset,
          0 1px 0 0 rgba(255, 255, 255, 0.22) inset,
          0 18px 34px -10px rgba(10, 12, 16, 0.55),
          0 6px 20px -4px ${def.colors.haloRgba}
        `,
        transform: tilt !== 0 ? `rotate(${tilt}deg)` : undefined,
        ...style,
      }}
    >
      {/* Subtle diagonal anodized sheen band (zero circular dot) */}
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          inset: '-25%',
          background: `linear-gradient(${sheenAngle}deg, rgba(255,255,255,0) 32%, rgba(255,255,255,0.06) 46%, rgba(255,255,255,0.13) 50%, rgba(255,255,255,0.05) 54%, rgba(255,255,255,0) 68%)`,
          transform: `translate3d(${sheenOffset}%, 0, 0)`,
          transition: 'transform 220ms cubic-bezier(0.22, 1, 0.36, 1)',
          pointerEvents: 'none',
        }}
      />

      {/* Soft ambient tier tint along the upper bevel only */}
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          inset: 0,
          background: `linear-gradient(165deg, rgba(255,255,255,0.07) 0%, transparent 45%, rgba(0,0,0,0.28) 100%)`,
          pointerEvents: 'none',
        }}
      />

      {/* Fine specular catchlight hairline along top edge */}
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          top: 0,
          left: '10%',
          right: '10%',
          height: 1,
          background:
            'linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.42) 50%, transparent 100%)',
          pointerEvents: 'none',
        }}
      />

      {side === 'front' ? (
        <div className="relative z-10 w-full h-full flex items-center justify-center p-3">
          <MetallicLionEmblem level={level} width={emblemW} height={emblemH} />
        </div>
      ) : (
        <div
          className="relative z-10 w-full h-full flex flex-col justify-between text-white"
          style={{ padding: isMedium ? 10 : 16 }}
        >
          {/* Back Top Header */}
          <div className="flex items-center justify-between gap-1.5">
            <span
              className="uppercase font-semibold truncate"
              style={{
                fontSize: isMedium ? 6.8 : 9.5,
                letterSpacing: isMedium ? '0.1em' : '0.16em',
                color: def.colors.cardBackAccent,
              }}
            >
              Izem Motors Privilège
            </span>
            <MetallicLionEmblem
              level={level}
              width={isMedium ? 20 : 30}
              height={isMedium ? 11 : 16}
            />
          </div>

          {/* Back Center Clean QR Code */}
          <div className="flex items-center justify-center my-auto">
            <div
              className="flex items-center justify-center rounded-xl"
              style={{
                width: isMedium ? 54 : 92,
                height: isMedium ? 54 : 92,
                padding: isMedium ? 4 : 8,
                background: 'rgba(255, 255, 255, 0.06)',
                border: '1px solid rgba(255, 255, 255, 0.12)',
              }}
            >
              {qrDataUrl ? (
                <img
                  src={qrDataUrl}
                  alt={`QR Code Izem Motors Privilège ${def.name}`}
                  className="w-full h-full object-contain"
                />
              ) : (
                <div className="w-full h-full rounded-lg bg-white/10 animate-pulse" />
              )}
            </div>
          </div>

          {/* Back Bottom Official Contact Lines */}
          <div
            className="pt-1.5 border-t border-white/10 text-center"
            style={{
              fontVariantNumeric: 'tabular-nums',
            }}
          >
            <div
              className="flex flex-wrap items-center justify-center gap-x-2 gap-y-0.5 font-medium text-white/75 leading-tight tracking-wide"
              style={{ fontSize: isMedium ? 6.6 : 9.5 }}
            >
              {PRIVILEGE_CONTACT_NUMBERS.map((num) => (
                <span key={num} className="whitespace-nowrap">
                  {num}
                </span>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
