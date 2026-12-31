'use client'

import React, { useEffect, useMemo, useRef, useState } from 'react'
import { Star } from 'lucide-react'
import {
  PRIVILEGE_GOOGLE_REVIEW_ITEMS,
  PrivilegeGoogleReviewItem,
} from '@/lib/privilege-reviews'

function MiniGoogleGIcon() {
  return (
    <svg width="12" height="12" viewBox="0 0 24 24" aria-hidden="true" className="shrink-0">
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

export function PrivilegeGoogleReviewsMarquee({
  reducedMotion = false,
  isDark = false,
}: {
  reducedMotion?: boolean
  isDark?: boolean
}) {
  const scrollerRef = useRef<HTMLDivElement>(null)
  const floatPosRef = useRef(0)
  const pausedUntilRef = useRef(0)
  const userTouchingRef = useRef(false)
  const [startOffset, setStartOffset] = useState(0)

  // Pick a fresh random starting review on every visit / login / refresh
  useEffect(() => {
    const total = PRIVILEGE_GOOGLE_REVIEW_ITEMS.length
    if (total > 1) {
      setStartOffset(Math.floor(Math.random() * total))
    }
  }, [])

  const orderedReviews = useMemo<PrivilegeGoogleReviewItem[]>(() => {
    const list = PRIVILEGE_GOOGLE_REVIEW_ITEMS
    if (startOffset <= 0 || startOffset >= list.length) return list
    return [...list.slice(startOffset), ...list.slice(0, startOffset)]
  }, [startOffset])

  // Duplicate list once so the horizontal track wraps seamlessly across all 81 reviews
  const loopReviews = useMemo(
    () => [...orderedReviews, ...orderedReviews],
    [orderedReviews]
  )

  // Reset track to start of the newly rotated sequence
  useEffect(() => {
    const el = scrollerRef.current
    if (!el) return
    el.scrollLeft = 0
    floatPosRef.current = 0
  }, [startOffset])

  // Slow continuous leftward drift + seamless wrap when swiping manually
  useEffect(() => {
    const el = scrollerRef.current
    if (!el || reducedMotion) return

    let rafId = 0
    let lastTs = performance.now()
    const SPEED_PX_PER_SEC = 18

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0, (now - lastTs) / 1000))
      lastTs = now

      const halfWidth = el.scrollWidth / 2
      if (halfWidth > 0) {
        if (!userTouchingRef.current && now >= pausedUntilRef.current) {
          // Keep floatPos synced if user just finished swiping
          if (Math.abs(el.scrollLeft - floatPosRef.current) > 2) {
            floatPosRef.current = el.scrollLeft
          }
          floatPosRef.current += SPEED_PX_PER_SEC * dt
          if (floatPosRef.current >= halfWidth) {
            floatPosRef.current -= halfWidth
          }
          const nextInt = Math.floor(floatPosRef.current)
          if (nextInt !== el.scrollLeft) {
            el.scrollLeft = nextInt
          }
        } else {
          // Keep circular wrap active while user manually swipes
          if (el.scrollLeft >= halfWidth) {
            el.scrollLeft -= halfWidth
          }
          floatPosRef.current = el.scrollLeft
        }
      }

      rafId = requestAnimationFrame(tick)
    }

    rafId = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(rafId)
  }, [reducedMotion, startOffset])

  const handlePauseInteraction = () => {
    userTouchingRef.current = true
    pausedUntilRef.current = performance.now() + 1200
  }

  const handleResumeInteraction = () => {
    userTouchingRef.current = false
    pausedUntilRef.current = performance.now() + 1200
    if (scrollerRef.current) {
      floatPosRef.current = scrollerRef.current.scrollLeft
    }
  }

  return (
    <section
      aria-label="Avis clients Google vérifiés"
      className="-mx-4 relative"
    >
      <style>{`.priv-reviews-rail::-webkit-scrollbar{display:none;}`}</style>
      <div
        ref={scrollerRef}
        data-scroll-x="true"
        onTouchStart={handlePauseInteraction}
        onTouchEnd={handleResumeInteraction}
        onTouchCancel={handleResumeInteraction}
        onPointerDown={handlePauseInteraction}
        onPointerUp={handleResumeInteraction}
        onWheel={() => {
          pausedUntilRef.current = performance.now() + 1400
          if (scrollerRef.current) {
            floatPosRef.current = scrollerRef.current.scrollLeft
          }
        }}
        onScroll={() => {
          const el = scrollerRef.current
          if (!el) return
          const halfWidth = el.scrollWidth / 2
          if (halfWidth > 0 && el.scrollLeft >= halfWidth) {
            el.scrollLeft -= halfWidth
            floatPosRef.current = el.scrollLeft
          }
        }}
        className="priv-reviews-rail flex items-stretch gap-2 overflow-x-auto px-4 py-1 select-none"
        style={{
          scrollbarWidth: 'none',
          msOverflowStyle: 'none',
          touchAction: 'pan-x pan-y',
          WebkitOverflowScrolling: 'touch',
          maskImage:
            'linear-gradient(90deg, transparent 0%, #000 3.5%, #000 96.5%, transparent 100%)',
          WebkitMaskImage:
            'linear-gradient(90deg, transparent 0%, #000 3.5%, #000 96.5%, transparent 100%)',
        }}
      >
        {loopReviews.map((item, idx) => (
          <article
            key={`${item.id}-${idx}`}
            className={`w-[132px] shrink-0 rounded-[14px] border p-2.5 flex flex-col transition-colors ${
              isDark
                ? 'bg-[#1B1D21]/95 border-white/[0.085] shadow-[0_6px_18px_rgba(0,0,0,0.42)]'
                : 'bg-white border-black/[0.06] shadow-[0_2px_10px_rgba(15,23,42,0.035)]'
            }`}
          >
            {/* Header: Initial Circle + Small Name + Google G */}
            <div className="flex items-center justify-between gap-1.5">
              <div className="flex items-center gap-1.5 min-w-0">
                <span
                  aria-hidden="true"
                  className="w-5 h-5 rounded-full text-[9px] font-bold text-white flex items-center justify-center shrink-0"
                  style={{ backgroundColor: item.avatarBg }}
                >
                  {item.initial}
                </span>
                <p
                  className={`text-[9.5px] font-bold leading-tight truncate ${
                    isDark ? 'text-[#F3F4F6]' : 'text-[#111827]'
                  }`}
                >
                  {item.author}
                </p>
              </div>
              <MiniGoogleGIcon />
            </div>

            {/* 5 Small Stars */}
            <div className="flex items-center gap-[1.5px] mt-1.5" aria-label="5 étoiles sur 5">
              {[0, 1, 2, 3, 4].map((s) => (
                <Star
                  key={s}
                  className="w-[9px] h-[9px] fill-[#F59E0B] text-[#F59E0B]"
                />
              ))}
            </div>

            {/* Compact Review Quote in Brackets */}
            <p
              className={`mt-1.5 text-[9.2px] leading-[1.34] line-clamp-5 break-words ${
                isDark ? 'text-[#B8C0CC]' : 'text-[#4B5563]'
              }`}
            >
              «&nbsp;{item.text}&nbsp;»
            </p>
          </article>
        ))}
      </div>
    </section>
  )
}
