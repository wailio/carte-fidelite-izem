'use client'

import React from 'react'

/**
 * Architectural mineral-cyan brand backdrop shared across /admin/* pages.
 * Palette derived directly from the IZEM MOTORS logo (#03838C, #097480, #0B7584, #063B47).
 * Combines thick architectural bands, medium angled ribbons, thin precision speedlines,
 * and subtle diffused edge washes beneath the floating admin cards.
 * Pure CSS, pointer-events-none, GPU-composited, honours prefers-reduced-motion.
 */
export function AdminBrandBackdrop({ variant = 'app' }: { variant?: 'app' | 'login' }) {
  const isLogin = variant === 'login'

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden select-none"
      style={{
        background:
          'linear-gradient(155deg, #EDF4F6 0%, #E3EEF1 45%, #D9E8EC 100%)',
      }}
    >
      {/* Subtle architectural edge washes (mineral cyan light, calm and disciplined) */}
      <div
        className="absolute -top-36 -right-32 rounded-full admin-backdrop-drift-slow"
        style={{
          width: isLogin ? '62vw' : '54vw',
          height: isLogin ? '62vw' : '54vw',
          maxWidth: 780,
          maxHeight: 780,
          background:
            'radial-gradient(circle, rgba(3, 131, 140, 0.20) 0%, rgba(9, 116, 128, 0.08) 42%, transparent 72%)',
        }}
      />
      <div
        className="absolute -bottom-40 -left-24 rounded-full admin-backdrop-drift-reverse"
        style={{
          width: isLogin ? '58vw' : '48vw',
          height: isLogin ? '58vw' : '48vw',
          maxWidth: 700,
          maxHeight: 700,
          background:
            'radial-gradient(circle, rgba(6, 59, 71, 0.19) 0%, rgba(11, 117, 132, 0.07) 44%, transparent 72%)',
        }}
      />

      {/* Fine precision micro-grid faded at the center for tactile surface craft */}
      <div
        className="absolute inset-0 opacity-[0.38]"
        style={{
          backgroundImage:
            'radial-gradient(rgba(9, 116, 128, 0.22) 1px, transparent 1px)',
          backgroundSize: '28px 28px',
          maskImage:
            'radial-gradient(ellipse 90% 80% at 50% 45%, transparent 32%, black 100%)',
          WebkitMaskImage:
            'radial-gradient(ellipse 90% 80% at 50% 45%, transparent 32%, black 100%)',
        }}
      />

      {/* ── Thick architectural cyan/petrol shapes ── */}
      {/* Top-right sweeping thick wedge (deep petrol -> mineral cyan) */}
      <div
        className="absolute -top-24 -right-28 origin-top-right"
        style={{
          width: isLogin ? '58vw' : '48vw',
          maxWidth: 680,
          height: isLogin ? 220 : 190,
          transform: 'rotate(-16deg)',
          borderRadius: 48,
          background:
            'linear-gradient(125deg, rgba(4, 42, 51, 0.20) 0%, rgba(9, 116, 128, 0.16) 52%, rgba(3, 131, 140, 0.08) 100%)',
          border: '1px solid rgba(9, 116, 128, 0.16)',
        }}
      />

      {/* Bottom-left thick angled architectural slab */}
      <div
        className="absolute -bottom-28 -left-24 origin-bottom-left"
        style={{
          width: isLogin ? '54vw' : '42vw',
          maxWidth: 620,
          height: isLogin ? 210 : 180,
          transform: 'rotate(-14deg)',
          borderRadius: 44,
          background:
            'linear-gradient(110deg, rgba(4, 36, 45, 0.19) 0%, rgba(9, 116, 128, 0.13) 60%, rgba(15, 133, 146, 0.05) 100%)',
          border: '1px solid rgba(9, 116, 128, 0.14)',
        }}
      />

      {/* Right-side medium structural pillar peeking beside floating cards */}
      <div
        className="absolute top-[36%] -right-14"
        style={{
          width: 112,
          height: 290,
          transform: 'rotate(-16deg)',
          borderRadius: 28,
          background:
            'linear-gradient(180deg, rgba(9, 116, 128, 0.14) 0%, rgba(4, 42, 51, 0.07) 100%)',
          border: '1px solid rgba(9, 116, 128, 0.13)',
        }}
      />

      {/* Upper-left secondary geometric accent block (subtle behind header/sidebar) */}
      <div
        className="absolute -top-12 left-[22%]"
        style={{
          width: 240,
          height: 76,
          transform: 'rotate(-16deg)',
          borderRadius: 22,
          background:
            'linear-gradient(90deg, rgba(11, 117, 132, 0.10) 0%, rgba(3, 131, 140, 0.04) 100%)',
          border: '1px solid rgba(9, 116, 128, 0.10)',
        }}
      />

      {/* ── Thin precision needle/speedline bars (echoing the tapered logo underline) ── */}
      {/* Top-right long hairline */}
      <div
        className="absolute top-[18%] right-[-4%]"
        style={{
          width: '44vw',
          maxWidth: 620,
          height: 2,
          transform: 'rotate(-16deg)',
          background:
            'linear-gradient(90deg, transparent 0%, rgba(3, 131, 140, 0.36) 35%, rgba(4, 42, 51, 0.42) 72%, transparent 100%)',
        }}
      />
      {/* Top-right crisp companion medium bar */}
      <div
        className="absolute top-[22%] right-[2%]"
        style={{
          width: '28vw',
          maxWidth: 400,
          height: 5,
          borderRadius: 999,
          transform: 'rotate(-16deg)',
          background:
            'linear-gradient(90deg, transparent 0%, rgba(9, 116, 128, 0.24) 45%, rgba(3, 131, 140, 0.10) 100%)',
        }}
      />

      {/* Mid-left thin vertical/angled cyan tick */}
      <div
        className="absolute bottom-[28%] left-[12%]"
        style={{
          width: '32vw',
          maxWidth: 440,
          height: 1.5,
          transform: 'rotate(-14deg)',
          background:
            'linear-gradient(90deg, transparent 0%, rgba(4, 42, 51, 0.28) 40%, rgba(3, 131, 140, 0.34) 70%, transparent 100%)',
        }}
      />

      {/* Bottom-right tapered cyan spear line */}
      <div
        className="absolute bottom-[11%] right-[4%]"
        style={{
          width: '34vw',
          maxWidth: 480,
          height: 3,
          borderRadius: 999,
          transform: 'rotate(-16deg)',
          background:
            'linear-gradient(90deg, transparent 0%, rgba(3, 131, 140, 0.34) 50%, rgba(6, 59, 71, 0.22) 82%, transparent 100%)',
        }}
      />
      <div
        className="absolute bottom-[7%] right-[11%]"
        style={{
          width: '20vw',
          maxWidth: 280,
          height: 1,
          transform: 'rotate(-16deg)',
          background:
            'linear-gradient(90deg, transparent 0%, rgba(9, 116, 128, 0.30) 50%, transparent 100%)',
        }}
      />

      {/* Crisp small geometric frame outline (bottom-right) */}
      <div
        className="absolute bottom-[16%] right-[18%] hidden sm:block"
        style={{
          width: 96,
          height: 96,
          borderRadius: 24,
          transform: 'rotate(-16deg)',
          border: '1.5px solid rgba(9, 116, 128, 0.14)',
        }}
      />
    </div>
  )
}
