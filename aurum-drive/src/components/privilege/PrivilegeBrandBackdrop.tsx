'use client'

import React from 'react'

/**
 * Luxury background layer for the Client Privilège interface.
 * - Dark mode: deep matte automotive obsidian (#131416) inspired by the embossed IZEM MOTORS plaque,
 *   whisper-subtle teal-cyan edge glow (#1898A8), razor diagonal cuts, and a giant barely-visible
 *   brushed-silver lion-car watermark emblem anchored in the canvas.
 * - Light mode: warm ivory (#F7F6F2) with delicate precision cuts and a near-imperceptible watermark.
 */
export function PrivilegeBrandBackdrop({
  isDark,
  contained = false,
}: {
  isDark: boolean
  contained?: boolean
}) {
  const positionClass = contained ? 'absolute inset-0' : 'fixed inset-0'

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none ${positionClass} z-0 overflow-hidden select-none transition-colors duration-300`}
      style={{
        backgroundColor: isDark ? '#131416' : '#F7F6F2',
      }}
    >
      {/* Subtle Matte Surface Ambient Lighting (obsidian studio cyan in dark mode) */}
      {isDark ? (
        <>
          <div
            className="absolute inset-0"
            style={{
              backgroundImage: [
                'radial-gradient(ellipse 92% 48% at 14% -4%, rgba(24, 152, 168, 0.14) 0%, rgba(16, 122, 133, 0.04) 44%, transparent 72%)',
                'radial-gradient(ellipse 78% 45% at 96% 92%, rgba(24, 152, 168, 0.10) 0%, transparent 66%)',
                'radial-gradient(ellipse 60% 40% at 50% 45%, rgba(255, 255, 255, 0.024) 0%, transparent 70%)',
              ].join(', '),
            }}
          />
          {/* Ultra-subtle fine matte surface grain simulation (pure CSS micro-dot matrix, 0 external requests) */}
          <div
            className="absolute inset-0 opacity-[0.18]"
            style={{
              backgroundImage:
                'radial-gradient(rgba(255,255,255,0.065) 0.6px, transparent 0.6px)',
              backgroundSize: '4px 4px',
            }}
          />
        </>
      ) : (
        <div
          className="absolute inset-0"
          style={{
            backgroundImage:
              'radial-gradient(ellipse 85% 42% at 12% 0%, rgba(11, 117, 132, 0.045) 0%, transparent 68%)',
          }}
        />
      )}

      {/* Precision Architectural Cuts */}
      <div
        className="absolute top-[14%] right-[-14%]"
        style={{
          width: contained ? 340 : '74vw',
          maxWidth: 520,
          height: 1,
          transform: 'rotate(-16deg)',
          background: isDark
            ? 'linear-gradient(90deg, transparent 0%, rgba(38, 169, 184, 0.22) 45%, rgba(255, 255, 255, 0.12) 78%, transparent 100%)'
            : 'linear-gradient(90deg, transparent 0%, rgba(15, 23, 42, 0.08) 45%, rgba(15, 23, 42, 0.05) 78%, transparent 100%)',
        }}
      />
      <div
        className="absolute top-[17.5%] right-[-6%]"
        style={{
          width: contained ? 220 : '48vw',
          maxWidth: 340,
          height: 1,
          transform: 'rotate(-16deg)',
          background: isDark
            ? 'linear-gradient(90deg, transparent 0%, rgba(255, 255, 255, 0.07) 50%, transparent 100%)'
            : 'linear-gradient(90deg, transparent 0%, rgba(15, 23, 42, 0.045) 50%, transparent 100%)',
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
            ? 'linear-gradient(90deg, transparent 0%, rgba(38, 169, 184, 0.16) 52%, transparent 100%)'
            : 'linear-gradient(90deg, transparent 0%, rgba(15, 23, 42, 0.06) 52%, transparent 100%)',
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
          width: contained ? 420 : 'min(122vw, 560px)',
          height: 'auto',
          right: contained ? '-30%' : '-28%',
          bottom: contained ? '2%' : '-4%',
          opacity: isDark ? 0.065 : 0.032,
          transform: 'rotate(-10deg)',
          filter: isDark
            ? 'grayscale(100%) brightness(1.18) contrast(1.08)'
            : 'grayscale(100%) contrast(1.04)',
        }}
      />
    </div>
  )
}
