'use client'

import React, { useEffect, useMemo, useRef, useState } from 'react'
import { Star } from 'lucide-react'
import {
  PRIVILEGE_GOOGLE_REVIEW_ITEMS,
  PrivilegeGoogleReviewItem,
} from '@/lib/privilege-reviews'

/**
 * Continuous auto-scrolling Google Review cards with native touch-swipe override,
 * styled after the reference card (subtle dark gradient, swept lion watermark,
 * generous quote typography), and tap-to-open full reviews sheet.
 */
export function PrivilegeGoogleReviewsMarquee({
  reducedMotion = false,
  isDark = false,
  onOpenAllReviews,
}: {
  reducedMotion?: boolean
  isDark?: boolean
  embedded?: boolean
  onOpenAllReviews?: () => void
}) {
  const [startOffset, setStartOffset] = useState(0)
  const scrollerRef = useRef<HTMLDivElement>(null)
  const pausedUntilRef = useRef(0)
  const pointerDownPosRef = useRef<{ x: number; y: number } | null>(null)
  const draggedRef = useRef(false)

  // Start at a fresh random review index on load/refresh so reviews stay varied
  useEffect(() => {
    const total = PRIVILEGE_GOOGLE_REVIEW_ITEMS.length
    if (total > 1) {
      setStartOffset(Math.floor(Math.random() * total))
    }
  }, [])

  const orderedReviews = useMemo<PrivilegeGoogleReviewItem[]>(() => {
    const list = PRIVILEGE_GOOGLE_REVIEW_ITEMS
    const rotated =
      startOffset > 0 && startOffset < list.length
        ? [...list.slice(startOffset), ...list.slice(0, startOffset)]
        : list
    return rotated.slice(0, 14)
  }, [startOffset])

  // Duplicate list once so horizontal scroll loops seamlessly
  const loopReviews = useMemo(
    () => [...orderedReviews, ...orderedReviews],
    [orderedReviews]
  )

  // Smooth continuous auto-scroll to the left (paused briefly on touch/pointer/hover)
  useEffect(() => {
    if (reducedMotion) return
    const el = scrollerRef.current
    if (!el) return

    let rafId = 0
    let lastTs = performance.now()
    let subPixelCarry = 0

    const step = (now: number) => {
      const dt = Math.min(64, Math.max(0, now - lastTs))
      lastTs = now

      if (now >= pausedUntilRef.current) {
        const halfWidth = el.scrollWidth / 2
        if (halfWidth > el.clientWidth) {
          subPixelCarry += (dt / 1000) * 24 // 24 px/sec calm glide
          if (subPixelCarry >= 1) {
            const whole = Math.floor(subPixelCarry)
            subPixelCarry -= whole
            let next = el.scrollLeft + whole
            if (next >= halfWidth) {
              next -= halfWidth
            }
            el.scrollLeft = next
          }
        }
      }
      rafId = requestAnimationFrame(step)
    }

    rafId = requestAnimationFrame(step)
    return () => cancelAnimationFrame(rafId)
  }, [reducedMotion, loopReviews])

  const pauseAutoScroll = (ms = 2200) => {
    pausedUntilRef.current = performance.now() + ms
  }

  return (
    <div
      role="region"
      aria-label="Avis clients Google vérifiés"
      data-scroll-x="true"
      className="relative -mx-5"
    >
      <style>{`.priv-reviews-swipe::-webkit-scrollbar{display:none;}`}</style>
      <div
        ref={scrollerRef}
        onPointerDown={(e) => {
          pointerDownPosRef.current = { x: e.clientX, y: e.clientY }
          draggedRef.current = false
          pauseAutoScroll(3000)
        }}
        onPointerMove={(e) => {
          if (!pointerDownPosRef.current) return
          const dx = Math.abs(e.clientX - pointerDownPosRef.current.x)
          const dy = Math.abs(e.clientY - pointerDownPosRef.current.y)
          if (dx > 8 || dy > 8) {
            draggedRef.current = true
          }
        }}
        onPointerUp={() => {
          pointerDownPosRef.current = null
          pauseAutoScroll(1800)
        }}
        onTouchStart={() => pauseAutoScroll(3000)}
        onTouchEnd={() => pauseAutoScroll(1800)}
        onMouseEnter={() => pauseAutoScroll(4000)}
        onMouseLeave={() => pauseAutoScroll(600)}
        className="priv-reviews-swipe flex items-stretch gap-3 overflow-x-auto px-5 py-1 select-none"
        style={{
          scrollbarWidth: 'none',
          msOverflowStyle: 'none',
          touchAction: 'pan-x pan-y',
          WebkitOverflowScrolling: 'touch',
        }}
      >
        {loopReviews.map((item, idx) => (
          <article
            key={`${item.id}-${idx}`}
            role={onOpenAllReviews ? 'button' : undefined}
            tabIndex={onOpenAllReviews && idx < orderedReviews.length ? 0 : -1}
            aria-label={
              onOpenAllReviews
                ? `Lire tous les avis Google, avis de ${item.author}`
                : undefined
            }
            onClick={() => {
              if (draggedRef.current) {
                draggedRef.current = false
                return
              }
              onOpenAllReviews?.()
            }}
            onKeyDown={(e) => {
              if ((e.key === 'Enter' || e.key === ' ') && onOpenAllReviews) {
                e.preventDefault()
                onOpenAllReviews()
              }
            }}
            className={`relative w-[78%] sm:w-[290px] min-h-[172px] shrink-0 rounded-[20px] border p-4 overflow-hidden flex flex-col justify-between gap-3.5 transition-colors ${
              onOpenAllReviews ? 'cursor-pointer active:scale-[0.985]' : ''
            } ${
              isDark
                ? 'border-white/[0.11]'
                : 'bg-white border-black/[0.08] shadow-[0_6px_18px_rgba(15,23,42,0.04)]'
            }`}
            style={
              isDark
                ? {
                    background:
                      'linear-gradient(155deg, rgba(255,255,255,0.042) 0%, rgba(255,255,255,0.012) 100%), #141619',
                  }
                : undefined
            }
          >
            {/* Swept IZEM lion-car watermark accent in right corner matching reference */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/images/izem-emblem.png"
              alt=""
              aria-hidden="true"
              className="pointer-events-none select-none absolute -right-7 -bottom-3 w-44 h-auto"
              style={{
                opacity: isDark ? 0.14 : 0.055,
                filter: isDark
                  ? 'grayscale(100%) brightness(1.35) contrast(1.15)'
                  : 'grayscale(100%) brightness(0.35)',
              }}
            />

            <div className="relative z-10 space-y-2.5">
              {/* 5 Gold Stars */}
              <div className="flex items-center gap-1" aria-label="5 étoiles sur 5">
                {[0, 1, 2, 3, 4].map((s) => (
                  <Star
                    key={s}
                    className="w-[17px] h-[17px] fill-[#F59E0B] text-[#F59E0B]"
                  />
                ))}
              </div>

              {/* Clean Readable Quote */}
              <p
                className={`text-[15px] leading-[1.42] font-normal line-clamp-3 break-words ${
                  isDark ? 'text-[#F3F4F6]' : 'text-[#1F2937]'
                }`}
              >
                «&nbsp;{item.text}&nbsp;»
              </p>
            </div>

            {/* Footer: Avatar Initial + Author + Hairline Divider + Avis Google */}
            <div className="relative z-10 flex items-center gap-2.5 pt-0.5 min-w-0">
              <span
                aria-hidden="true"
                className={`w-7 h-7 rounded-full text-[11.5px] font-bold flex items-center justify-center shrink-0 border ${
                  isDark
                    ? 'bg-[#202227] border-white/[0.16] text-[#F3F4F6]'
                    : 'bg-[#F3F4F6] border-black/[0.08] text-[#111827]'
                }`}
              >
                {item.initial}
              </span>
              <div className="flex items-center gap-2 min-w-0 text-[12.5px]">
                <span
                  className={`font-semibold truncate ${
                    isDark ? 'text-[#F3F4F6]' : 'text-[#111827]'
                  }`}
                >
                  {item.author}
                </span>
                <span
                  aria-hidden="true"
                  className={`w-px h-3.5 shrink-0 ${
                    isDark ? 'bg-white/[0.18]' : 'bg-black/[0.14]'
                  }`}
                />
                <span
                  className={`shrink-0 ${
                    isDark ? 'text-[#8E929B]' : 'text-[#6B7280]'
                  }`}
                >
                  Avis Google
                </span>
              </div>
            </div>
          </article>
        ))}
      </div>
    </div>
  )
}
