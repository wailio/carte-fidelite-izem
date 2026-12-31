'use client'

import { useEffect, useRef, useState } from 'react'

export function useAdminReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false)

  useEffect(() => {
    if (typeof window === 'undefined') return
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    setReduced(mq.matches)
    const onChange = () => setReduced(mq.matches)
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])

  return reduced
}

/**
 * Smooth easeOutExpo count-up from 0 (or previous settled value) to `target`.
 * Synchronizes cleanly with card entrance delays and honours prefers-reduced-motion.
 */
export function useCountUp(
  target: number,
  options?: {
    duration?: number
    delay?: number
    triggerKey?: number | string
    enabled?: boolean
  }
): number {
  const duration = options?.duration ?? 780
  const delay = options?.delay ?? 160
  const triggerKey = options?.triggerKey ?? 0
  const enabled = options?.enabled ?? true
  const reducedMotion = useAdminReducedMotion()

  const [display, setDisplay] = useState<number>(() => (reducedMotion ? target : 0))
  const rafRef = useRef<number | null>(null)
  const timeoutRef = useRef<number | null>(null)

  useEffect(() => {
    if (!enabled) return
    if (reducedMotion) {
      setDisplay(target)
      return
    }

    if (rafRef.current !== null) cancelAnimationFrame(rafRef.current)
    if (timeoutRef.current !== null) window.clearTimeout(timeoutRef.current)

    setDisplay(0)

    if (target === 0) {
      setDisplay(0)
      return
    }

    const startAnimation = () => {
      const startTime = performance.now()
      const step = (now: number) => {
        const elapsed = Math.max(0, now - startTime)
        const t = Math.max(0, Math.min(1, elapsed / duration))
        // Exponential ease-out: snappy initial burst, velvet deceleration near the end
        const eased = t === 1 ? 1 : 1 - Math.pow(2, -10 * t)
        const nextVal = Math.round(target * eased)
        setDisplay(nextVal)
        if (t < 1) {
          rafRef.current = requestAnimationFrame(step)
        } else {
          setDisplay(target)
        }
      }
      rafRef.current = requestAnimationFrame(step)
    }

    timeoutRef.current = window.setTimeout(startAnimation, delay)

    return () => {
      if (timeoutRef.current !== null) window.clearTimeout(timeoutRef.current)
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current)
    }
  }, [target, duration, delay, triggerKey, enabled, reducedMotion])

  return display
}

export function AnimatedNumber({
  value,
  prefix = '',
  suffix = '',
  formatLocale = false,
  duration = 780,
  delay = 160,
  triggerKey = 0,
}: {
  value: number
  prefix?: string
  suffix?: string
  formatLocale?: boolean
  duration?: number
  delay?: number
  triggerKey?: number | string
}) {
  const shown = useCountUp(value, { duration, delay, triggerKey })
  const absFormatted = formatLocale
    ? Math.abs(shown).toLocaleString('fr-FR')
    : String(Math.abs(shown))
  const sign = shown < 0 ? '−' : value >= 0 && prefix === '+' && shown > 0 ? '+' : ''
  const customPrefix = prefix === '+' ? sign : prefix
  return (
    <>
      {customPrefix}
      {shown < 0 && prefix !== '+' ? `−${absFormatted}` : absFormatted}
      {suffix}
    </>
  )
}

/**
 * Helper to inject CSS delay custom properties cleanly in JSX without inline boilerplate.
 */
export function animDelay(ms: number): React.CSSProperties {
  return { '--adm-delay': `${ms}ms` } as React.CSSProperties
}

export function rowStagger(index: number, baseDelayMs = 120): React.CSSProperties {
  return {
    '--adm-i': index,
    '--adm-base-delay': `${baseDelayMs}ms`,
  } as React.CSSProperties
}

/**
 * Prevents "skeleton flash" on fast connections (< delayMs) by returning false
 * until loading has genuinely lasted longer than `delayMs`.
 */
export function useDelayedLoading(loading: boolean, delayMs = 240): boolean {
  const [showSkeleton, setShowSkeleton] = useState(false)

  useEffect(() => {
    if (!loading) {
      setShowSkeleton(false)
      return
    }
    const timer = window.setTimeout(() => setShowSkeleton(true), delayMs)
    return () => window.clearTimeout(timer)
  }, [loading, delayMs])

  return loading && showSkeleton
}
