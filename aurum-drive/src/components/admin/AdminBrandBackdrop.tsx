'use client'

import React from 'react'

/**
 * Clean white admin backdrop with sharp precision cuts and a very large,
 * barely-visible half-off-screen IZEM lion-car watermark emblem.
 */
export function AdminBrandBackdrop({ variant = 'app' }: { variant?: 'app' | 'login' }) {
  const isLogin = variant === 'login'

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden select-none bg-[#FAFAFB]"
    >
      {/* Sharp precision cuts (clean architectural hairlines, no colored fills) */}
      <div
        className="absolute top-[16%] right-[-6%]"
        style={{
          width: '48vw',
          maxWidth: 680,
          height: 1.5,
          transform: 'rotate(-16deg)',
          background:
            'linear-gradient(90deg, transparent 0%, rgba(15, 23, 42, 0.14) 38%, rgba(15, 23, 42, 0.18) 72%, transparent 100%)',
        }}
      />
      <div
        className="absolute top-[20.5%] right-[1%]"
        style={{
          width: '30vw',
          maxWidth: 420,
          height: 1,
          transform: 'rotate(-16deg)',
          background:
            'linear-gradient(90deg, transparent 0%, rgba(15, 23, 42, 0.10) 45%, transparent 100%)',
        }}
      />

      <div
        className="absolute bottom-[24%] left-[-4%]"
        style={{
          width: '38vw',
          maxWidth: 520,
          height: 1.5,
          transform: 'rotate(-14deg)',
          background:
            'linear-gradient(90deg, transparent 0%, rgba(15, 23, 42, 0.12) 45%, rgba(15, 23, 42, 0.08) 75%, transparent 100%)',
        }}
      />

      <div
        className="absolute bottom-[9%] right-[4%]"
        style={{
          width: '34vw',
          maxWidth: 480,
          height: 1.5,
          transform: 'rotate(-16deg)',
          background:
            'linear-gradient(90deg, transparent 0%, rgba(15, 23, 42, 0.13) 50%, transparent 100%)',
        }}
      />

      {/* Very large, barely visible emblem — half off-screen, half showing */}
      <img
        src="/images/izem-watermark-emblem.png"
        alt=""
        loading="eager"
        decoding="async"
        className="absolute select-none pointer-events-none"
        style={
          isLogin
            ? {
                width: 'min(92vw, 960px)',
                height: 'auto',
                right: '-28%',
                bottom: '-18%',
                opacity: 0.055,
                transform: 'rotate(-10deg)',
                filter: 'grayscale(100%) contrast(1.05)',
              }
            : {
                width: 'min(78vw, 920px)',
                height: 'auto',
                right: '-24%',
                bottom: '-16%',
                opacity: 0.05,
                transform: 'rotate(-10deg)',
                filter: 'grayscale(100%) contrast(1.05)',
              }
        }
      />
    </div>
  )
}
