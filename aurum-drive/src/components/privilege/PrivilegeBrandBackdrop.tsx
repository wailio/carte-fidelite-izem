'use client'

import React from 'react'

/**
 * Calm, understated brand backdrop for the Client Privilège interface.
 * - Dark mode: true deep matte obsidian (#0D0E10), whisper-subtle cyan studio edge lighting
 *   without exaggerated neon/glow, clean hairlines, and a giant barely-visible IZEM emblem.
 * - Light mode: warm ivory (#F7F6F2) with delicate precision hairlines and subtle emblem.
 */
export function PrivilegeBrandBackdrop({
  isDark,
  contained = false,
  autoCssTheme = false,
}: {
  isDark: boolean
  contained?: boolean
  autoCssTheme?: boolean
}) {
  const positionClass = contained ? 'absolute inset-0' : 'fixed inset-0'

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none ${positionClass} z-0 overflow-hidden select-none transition-colors duration-300`}
      style={{
        backgroundColor: autoCssTheme
          ? 'var(--priv-bg)'
          : isDark
            ? '#0D0E10'
            : '#F7F6F2',
      }}
    >
      {/* Restrained Ambient Lighting (whisper-subtle studio depth, zero neon exaggeration) */}
      {isDark ? (
        <div
          className="absolute inset-0"
          style={{
            backgroundImage: [
              'radial-gradient(ellipse 80% 42% at 15% -6%, rgba(16, 128, 142, 0.065) 0%, transparent 65%)',
              'radial-gradient(ellipse 68% 40% at 92% 94%, rgba(16, 128, 142, 0.045) 0%, transparent 62%)',
            ].join(', '),
          }}
        />
      ) : (
        <div
          className="absolute inset-0"
          style={{
            backgroundImage:
              'radial-gradient(ellipse 85% 42% at 12% 0%, rgba(11, 117, 132, 0.04) 0%, transparent 68%)',
          }}
        />
      )}

      {/* Precision Architectural Hairlines */}
      <div
        className="absolute top-[14%] right-[-14%]"
        style={{
          width: contained ? 340 : '74vw',
          maxWidth: 520,
          height: 1,
          transform: 'rotate(-16deg)',
          background: isDark
            ? 'linear-gradient(90deg, transparent 0%, rgba(255, 255, 255, 0.065) 45%, rgba(38, 169, 184, 0.09) 78%, transparent 100%)'
            : 'linear-gradient(90deg, transparent 0%, rgba(15, 23, 42, 0.075) 45%, rgba(15, 23, 42, 0.045) 78%, transparent 100%)',
        }}
      />
      <div
        className="absolute bottom-[20%] left-[-12%]"
        style={{
          width: contained ? 260 : '56vw',
          maxWidth: 420,
          height: 1,
          transform: 'rotate(-15deg)',
          background: isDark
            ? 'linear-gradient(90deg, transparent 0%, rgba(255, 255, 255, 0.05) 52%, transparent 100%)'
            : 'linear-gradient(90deg, transparent 0%, rgba(15, 23, 42, 0.055) 52%, transparent 100%)',
        }}
      />

      {/* Barely Visible Giant IZEM Lion-Car Watermark Emblem in the Background */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/images/izem-watermark-emblem.png"
        alt=""
        loading="eager"
        decoding="async"
        className="absolute select-none pointer-events-none"
        style={{
          width: contained ? 410 : 'min(118vw, 540px)',
          height: 'auto',
          right: contained ? '-28%' : '-26%',
          bottom: contained ? '2%' : '-3%',
          opacity: isDark ? 0.042 : 0.03,
          transform: 'rotate(-10deg)',
          filter: isDark
            ? 'grayscale(100%) brightness(1.1) contrast(1.04)'
            : 'grayscale(100%) contrast(1.04)',
        }}
      />
    </div>
  )
}
