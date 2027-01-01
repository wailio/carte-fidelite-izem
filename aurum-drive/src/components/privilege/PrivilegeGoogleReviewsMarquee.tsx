'use client'

import React, { useEffect, useMemo, useState } from 'react'
import { Star } from 'lucide-react'
import {
  PRIVILEGE_GOOGLE_REVIEW_ITEMS,
  PrivilegeGoogleReviewItem,
} from '@/lib/privilege-reviews'

/**
 * Manual finger-swipeable Google Review cards (no auto-scroll),
 * styled after Avis_clients_IZEM_MOTORS.png with subtle lion watermark,
 * generous internal spacing (12px), and full light/dark parity.
 */
export function PrivilegeGoogleReviewsMarquee({
  isDark = false,
}: {
  reducedMotion?: boolean
  isDark?: boolean
  embedded?: boolean
}) {
  const [startOffset, setStartOffset] = useState(0)

  // Start at a fresh random review index on load/refresh so reviews stay varied
  useEffect(() => {
    const total = PRIVILEGE_GOOGLE_REVIEW_ITEMS.length
    if (total > 1) {
      setStartOffset(Math.floor(Math.random() * total))
    }
  }, [])

  // Show a crisp swipeable deck of 12 real verified reviews (user can also tap "Voir tous les avis" for all 89)
  const orderedReviews = useMemo<PrivilegeGoogleReviewItem[]>(() => {
    const list = PRIVILEGE_GOOGLE_REVIEW_ITEMS
    const rotated =
      startOffset > 0 && startOffset < list.length
        ? [...list.slice(startOffset), ...list.slice(0, startOffset)]
        : list
    return rotated.slice(0, 12)
  }, [startOffset])

  return (
    <div
      role="region"
      aria-label="Avis clients Google vérifiés"
      data-scroll-x="true"
      className="relative -mx-5"
    >
      <style>{`.priv-reviews-swipe::-webkit-scrollbar{display:none;}`}</style>
      <div
        className="priv-reviews-swipe flex items-stretch gap-3 overflow-x-auto snap-x snap-mandatory px-5 scroll-px-5 py-1 select-none"
        style={{
          scrollbarWidth: 'none',
          msOverflowStyle: 'none',
          scrollPaddingLeft: '20px',
          scrollPaddingRight: '20px',
          touchAction: 'pan-x pan-y',
          WebkitOverflowScrolling: 'touch',
        }}
      >
        {orderedReviews.map((item) => (
          <article
            key={item.id}
            className={`relative w-[78%] sm:w-[274px] min-h-[156px] shrink-0 snap-start rounded-[18px] border p-4 overflow-hidden flex flex-col justify-between gap-3 transition-colors ${
              isDark
                ? 'bg-[#17181C] border-white/[0.08]'
                : 'bg-white border-black/[0.06] shadow-[0_4px_16px_rgba(15,23,42,0.035)]'
            }`}
          >
            {/* Subtle IZEM lion-car watermark corner accent inside card */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/images/izem-emblem.png"
              alt=""
              aria-hidden="true"
              className="pointer-events-none select-none absolute -right-4 bottom-2 w-32 h-auto"
              style={{
                opacity: isDark ? 0.065 : 0.045,
                filter: isDark
                  ? 'grayscale(100%) brightness(1.4)'
                  : 'grayscale(100%) brightness(0.35)',
              }}
            />

            <div className="relative z-10 space-y-2.5">
              {/* 5 Gold Stars */}
              <div className="flex items-center gap-1" aria-label="5 étoiles sur 5">
                {[0, 1, 2, 3, 4].map((s) => (
                  <Star
                    key={s}
                    className="w-4 h-4 fill-[#F59E0B] text-[#F59E0B]"
                  />
                ))}
              </div>

              {/* Clean Readable Quote */}
              <p
                className={`text-[13.5px] leading-[1.45] line-clamp-4 break-words ${
                  isDark ? 'text-[#F2F2F7]' : 'text-[#1F2937]'
                }`}
              >
                «&nbsp;{item.text}&nbsp;»
              </p>
            </div>

            {/* Footer: Avatar Initial + Author + Hairline Divider + Verified Label */}
            <div className="relative z-10 flex items-center gap-2.5 pt-0.5 min-w-0">
              <span
                aria-hidden="true"
                className={`w-7 h-7 rounded-full text-[11px] font-bold flex items-center justify-center shrink-0 border ${
                  isDark
                    ? 'bg-[#23252B] border-white/[0.12] text-[#E5E7EB]'
                    : 'bg-[#F3F4F6] border-black/[0.06] text-[#111827]'
                }`}
              >
                {item.initial}
              </span>
              <div className="flex items-center gap-2 min-w-0 text-[12px]">
                <span
                  className={`font-semibold truncate ${
                    isDark ? 'text-[#E5E7EB]' : 'text-[#111827]'
                  }`}
                >
                  {item.author}
                </span>
                <span
                  aria-hidden="true"
                  className={`w-px h-3 shrink-0 ${
                    isDark ? 'bg-white/15' : 'bg-black/15'
                  }`}
                />
                <span
                  className={`shrink-0 ${
                    isDark ? 'text-[#7E828A]' : 'text-[#6B7280]'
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
