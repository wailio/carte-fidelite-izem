'use client'

import React, { useEffect, useMemo, useRef, useState } from 'react'
import { Star } from 'lucide-react'
import {
  PRIVILEGE_GOOGLE_REVIEW_ITEMS,
  PrivilegeGoogleReviewItem,
} from '@/lib/privilege-reviews'

function MiniGoogleGIcon() {
  return (
    <svg width="11" height="11" viewBox="0 0 24 24" aria-hidden="true" className="shrink-0">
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
  embedded = true,
}: {
  reducedMotion?: boolean
  isDark?: boolean
  embedded?: boolean
}) {
  const viewportRef = useRef<HTMLDivElement>(null)
  const trackRef = useRef<HTMLDivElement>(null)
  const setRef = useRef<HTMLDivElement>(null)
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

  // Subpixel GPU-accelerated 60/120fps translate3d loop with smooth touch/drag momentum
  useEffect(() => {
    const viewport = viewportRef.current
    const track = trackRef.current
    const firstSet = setRef.current
    if (!viewport || !track || !firstSet) return

    let singleWidth = firstSet.getBoundingClientRect().width
    let currentX = 0
    let targetX = 0
    let rafId = 0
    let lastTs = performance.now()
    let pausedUntil = 0

    // Pointer / touch swipe state
    let pointerActive = false
    let axisLocked: 'none' | 'x' | 'y' = 'none'
    let startX = 0
    let startY = 0
    let startTargetX = 0
    let lastX = 0
    let lastMoveTs = 0
    let velocityPxPerMs = 0

    const SPEED_PX_PER_SEC = 21

    const updateWidth = () => {
      if (firstSet) {
        singleWidth = firstSet.getBoundingClientRect().width
      }
    }

    const ro =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(updateWidth)
        : null
    if (ro) ro.observe(firstSet)

    const wrapOffsets = () => {
      if (singleWidth <= 0) return
      while (currentX <= -singleWidth) {
        currentX += singleWidth
        targetX += singleWidth
      }
      while (currentX > 0) {
        currentX -= singleWidth
        targetX -= singleWidth
      }
    }

    const renderFrame = (now: number) => {
      const dt = Math.min(0.05, Math.max(0, (now - lastTs) / 1000))
      lastTs = now

      if (!reducedMotion && axisLocked !== 'x' && now >= pausedUntil) {
        targetX -= SPEED_PX_PER_SEC * dt
      }

      const lerpFactor = axisLocked === 'x' ? 0.35 : 0.12
      currentX += (targetX - currentX) * lerpFactor
      wrapOffsets()

      track.style.transform = `translate3d(${currentX.toFixed(3)}px, 0, 0)`
      rafId = requestAnimationFrame(renderFrame)
    }

    const onPointerDown = (e: PointerEvent) => {
      if (e.button !== 0 && e.pointerType === 'mouse') return
      pointerActive = true
      axisLocked = 'none'
      startX = e.clientX
      startY = e.clientY
      startTargetX = targetX
      lastX = e.clientX
      lastMoveTs = performance.now()
      velocityPxPerMs = 0
    }

    const onPointerMove = (e: PointerEvent) => {
      if (!pointerActive) return
      const dx = e.clientX - startX
      const dy = e.clientY - startY

      if (axisLocked === 'none') {
        if (Math.abs(dx) > 5 && Math.abs(dx) > Math.abs(dy)) {
          axisLocked = 'x'
          pausedUntil = performance.now() + 1800
        } else if (Math.abs(dy) > 6) {
          axisLocked = 'y'
          pointerActive = false
          return
        } else {
          return
        }
      }

      if (axisLocked === 'x') {
        const now = performance.now()
        const deltaT = now - lastMoveTs
        if (deltaT > 0) {
          velocityPxPerMs = (e.clientX - lastX) / deltaT
        }
        lastX = e.clientX
        lastMoveTs = now
        targetX = startTargetX + dx
        pausedUntil = now + 1400
      }
    }

    const onPointerEnd = () => {
      if (!pointerActive && axisLocked !== 'x') return
      if (axisLocked === 'x') {
        const clampedVel = Math.max(-2.2, Math.min(2.2, velocityPxPerMs))
        targetX += clampedVel * 180
        pausedUntil = performance.now() + 1200
      }
      pointerActive = false
      axisLocked = 'none'
    }

    const onWheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) {
        targetX -= e.deltaX
        pausedUntil = performance.now() + 1400
      }
    }

    viewport.addEventListener('pointerdown', onPointerDown)
    window.addEventListener('pointermove', onPointerMove, { passive: true })
    window.addEventListener('pointerup', onPointerEnd, { passive: true })
    window.addEventListener('pointercancel', onPointerEnd, { passive: true })
    viewport.addEventListener('wheel', onWheel, { passive: true })

    rafId = requestAnimationFrame(renderFrame)

    return () => {
      cancelAnimationFrame(rafId)
      ro?.disconnect()
      viewport.removeEventListener('pointerdown', onPointerDown)
      window.removeEventListener('pointermove', onPointerMove)
      window.removeEventListener('pointerup', onPointerEnd)
      window.removeEventListener('pointercancel', onPointerEnd)
      viewport.removeEventListener('wheel', onWheel)
    }
  }, [reducedMotion, startOffset])

  const renderCard = (item: PrivilegeGoogleReviewItem, keyPrefix: string, idx: number) => (
    <article
      key={`${keyPrefix}-${item.id}-${idx}`}
      className={`w-[126px] shrink-0 rounded-[14px] border p-2.5 flex flex-col ${
        embedded
          ? isDark
            ? 'bg-[#222428]/95 border-white/[0.06]'
            : 'bg-[#F8FAFC] border-black/[0.045]'
          : isDark
            ? 'bg-[#18191C] border-white/[0.07]'
            : 'bg-white border-black/[0.06]'
      }`}
    >
      {/* Header: Initial Circle + Small Name + Google G */}
      <div className="flex items-center justify-between gap-1.5">
        <div className="flex items-center gap-1.5 min-w-0">
          <span
            aria-hidden="true"
            className="w-4.5 h-4.5 rounded-full text-[8.5px] font-bold text-white flex items-center justify-center shrink-0"
            style={{ backgroundColor: item.avatarBg }}
          >
            {item.initial}
          </span>
          <p
            className={`text-[9.5px] font-bold leading-tight truncate ${
              isDark ? 'text-[#F2F2F7]' : 'text-[#111827]'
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
            className="w-[8.5px] h-[8.5px] fill-[#F59E0B] text-[#F59E0B]"
          />
        ))}
      </div>

      {/* Compact Review Quote in Brackets */}
      <p
        className={`mt-1.5 text-[9px] leading-[1.35] line-clamp-5 break-words ${
          isDark ? 'text-[#B0B3BA]' : 'text-[#4B5563]'
        }`}
      >
        «&nbsp;{item.text}&nbsp;»
      </p>
    </article>
  )

  return (
    <div
      ref={viewportRef}
      role="region"
      aria-label="Avis clients Google vérifiés"
      data-scroll-x="true"
      className="relative w-full overflow-hidden select-none cursor-grab active:cursor-grabbing"
      style={{
        touchAction: 'pan-y',
        maskImage:
          'linear-gradient(90deg, transparent 0%, #000 7%, #000 93%, transparent 100%)',
        WebkitMaskImage:
          'linear-gradient(90deg, transparent 0%, #000 7%, #000 93%, transparent 100%)',
      }}
    >
      <div
        ref={trackRef}
        className="inline-flex items-stretch will-change-transform py-0.5"
      >
        <div ref={setRef} className="inline-flex items-stretch gap-2 pr-2 shrink-0">
          {orderedReviews.map((item, idx) => renderCard(item, 'a', idx))}
        </div>
        <div aria-hidden="true" className="inline-flex items-stretch gap-2 pr-2 shrink-0">
          {orderedReviews.map((item, idx) => renderCard(item, 'b', idx))}
        </div>
      </div>
    </div>
  )
}
