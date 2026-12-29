'use client'

import { useEffect, useLayoutEffect } from 'react'

let activeLocks = 0
let savedScrollY = 0
let prevStyles: {
  htmlOverflow: string
  htmlOverscroll: string
  bodyOverflow: string
  bodyOverscroll: string
  bodyPosition: string
  bodyTop: string
  bodyLeft: string
  bodyRight: string
  bodyWidth: string
} | null = null

function lockDocumentScroll(forceTopZero = false) {
  if (typeof window === 'undefined' || typeof document === 'undefined') return
  const htmlEl = document.documentElement
  const bodyEl = document.body

  if (activeLocks === 0) {
    savedScrollY = forceTopZero ? 0 : window.scrollY || window.pageYOffset || 0
    if (forceTopZero && (window.scrollY || 0) > 0) {
      window.scrollTo({ top: 0, behavior: 'auto' })
    }
    prevStyles = {
      htmlOverflow: htmlEl.style.overflow,
      htmlOverscroll: htmlEl.style.overscrollBehavior,
      bodyOverflow: bodyEl.style.overflow,
      bodyOverscroll: bodyEl.style.overscrollBehavior,
      bodyPosition: bodyEl.style.position,
      bodyTop: bodyEl.style.top,
      bodyLeft: bodyEl.style.left,
      bodyRight: bodyEl.style.right,
      bodyWidth: bodyEl.style.width,
    }
    htmlEl.style.overflow = 'hidden'
    htmlEl.style.overscrollBehavior = 'none'
    bodyEl.style.overflow = 'hidden'
    bodyEl.style.overscrollBehavior = 'none'
    bodyEl.style.position = 'fixed'
    bodyEl.style.top = `-${savedScrollY}px`
    bodyEl.style.left = '0px'
    bodyEl.style.right = '0px'
    bodyEl.style.width = '100%'
  } else if (forceTopZero && savedScrollY !== 0) {
    savedScrollY = 0
    bodyEl.style.top = '0px'
  }

  activeLocks += 1
}

function unlockDocumentScroll() {
  if (typeof window === 'undefined' || typeof document === 'undefined') return
  activeLocks = Math.max(0, activeLocks - 1)
  if (activeLocks > 0 || !prevStyles) return

  const htmlEl = document.documentElement
  const bodyEl = document.body
  const restoreY = savedScrollY
  const s = prevStyles
  prevStyles = null

  htmlEl.style.overflow = s.htmlOverflow
  htmlEl.style.overscrollBehavior = s.htmlOverscroll
  bodyEl.style.overflow = s.bodyOverflow
  bodyEl.style.overscrollBehavior = s.bodyOverscroll
  bodyEl.style.position = s.bodyPosition
  bodyEl.style.top = s.bodyTop
  bodyEl.style.left = s.bodyLeft
  bodyEl.style.right = s.bodyRight
  bodyEl.style.width = s.bodyWidth

  if (restoreY > 0) {
    window.scrollTo({ top: restoreY, behavior: 'auto' })
  }
}

export function useBodyScrollLock(
  active: boolean,
  disabled = false,
  options?: { forceTopZero?: boolean; layout?: boolean }
) {
  const forceTopZero = options?.forceTopZero ?? false
  const useHook = options?.layout ? useLayoutEffect : useEffect

  useHook(() => {
    if (!active || disabled) return
    lockDocumentScroll(forceTopZero)
    return () => unlockDocumentScroll()
  }, [active, disabled, forceTopZero])
}
