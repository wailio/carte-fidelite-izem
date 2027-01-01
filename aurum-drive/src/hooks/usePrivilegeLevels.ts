'use client'

import { useEffect, useMemo, useState } from 'react'
import {
  LevelDefinition,
  PrivilegeLevel,
  PrivilegeLevelsSnapshot,
  getDefaultPrivilegeSnapshot,
  normalizePrivilegeSnapshot,
  resolvePrivilegeLevels,
} from '@/lib/privilege-config'

const SETTINGS_EVENT = 'izem:privilege-settings-updated'
const SETTINGS_STORAGE_KEY = 'izem:privilege-settings-snapshot'
const POLL_INTERVAL_MS = 30000

let cachedSnapshot: PrivilegeLevelsSnapshot | null = null

export function publishPrivilegeSettingsClient(snapshot: PrivilegeLevelsSnapshot) {
  const normalized = normalizePrivilegeSnapshot(snapshot)
  cachedSnapshot = normalized
  if (typeof window !== 'undefined') {
    window.dispatchEvent(
      new CustomEvent<PrivilegeLevelsSnapshot>(SETTINGS_EVENT, { detail: normalized })
    )
    try {
      window.localStorage.setItem(
        SETTINGS_STORAGE_KEY,
        JSON.stringify({ ts: Date.now(), levels: normalized })
      )
    } catch {
      // ignore storage quota errors
    }
  }
}

export function usePrivilegeLevels(overrideSnapshot?: PrivilegeLevelsSnapshot | null): {
  levels: Record<PrivilegeLevel, LevelDefinition>
  snapshot: PrivilegeLevelsSnapshot
} {
  const [liveSnapshot, setLiveSnapshot] = useState<PrivilegeLevelsSnapshot | null>(() => {
    if (cachedSnapshot) return cachedSnapshot
    if (overrideSnapshot) return normalizePrivilegeSnapshot(overrideSnapshot)
    return null
  })

  // Seed state from server-provided snapshot on first arrival without blocking later live updates
  useEffect(() => {
    if (!overrideSnapshot) return
    const normalized = normalizePrivilegeSnapshot(overrideSnapshot)
    setLiveSnapshot((prev) => {
      if (prev) return prev
      cachedSnapshot = normalized
      return normalized
    })
  }, [overrideSnapshot])

  useEffect(() => {
    if (typeof window === 'undefined') return
    let cancelled = false

    const applyIfChanged = (next: PrivilegeLevelsSnapshot) => {
      const normalized = normalizePrivilegeSnapshot(next)
      const nextJson = JSON.stringify(normalized)
      cachedSnapshot = normalized
      setLiveSnapshot((prev) => {
        if (prev && JSON.stringify(prev) === nextJson) return prev
        return normalized
      })
    }

    const fetchLatest = () => {
      if (document.visibilityState === 'hidden') return
      fetch('/api/privilege/settings', { cache: 'no-store' })
        .then((res) => (res.ok ? res.json() : null))
        .then((data) => {
          if (!cancelled && data?.levels) {
            applyIfChanged(data.levels as PrivilegeLevelsSnapshot)
          }
        })
        .catch(() => {
          // keep current snapshot silently on transient network error
        })
    }

    const onUpdated = (e: Event) => {
      const detail = (e as CustomEvent<PrivilegeLevelsSnapshot>).detail
      if (detail) applyIfChanged(detail)
    }

    const onStorage = (e: StorageEvent) => {
      if (e.key !== SETTINGS_STORAGE_KEY || !e.newValue) return
      try {
        const parsed = JSON.parse(e.newValue)
        if (parsed?.levels) {
          applyIfChanged(parsed.levels as PrivilegeLevelsSnapshot)
        } else {
          fetchLatest()
        }
      } catch {
        fetchLatest()
      }
    }

    const onVisibility = () => {
      if (document.visibilityState === 'visible') fetchLatest()
    }

    window.addEventListener(SETTINGS_EVENT, onUpdated)
    window.addEventListener('storage', onStorage)
    window.addEventListener('focus', fetchLatest)
    document.addEventListener('visibilitychange', onVisibility)

    // Always pull the latest published settings on mount and gently poll while visible
    fetchLatest()
    const timer = window.setInterval(fetchLatest, POLL_INTERVAL_MS)

    return () => {
      cancelled = true
      window.clearInterval(timer)
      window.removeEventListener(SETTINGS_EVENT, onUpdated)
      window.removeEventListener('storage', onStorage)
      window.removeEventListener('focus', fetchLatest)
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [])

  const activeSnapshot = useMemo(
    () => liveSnapshot ?? (overrideSnapshot ? normalizePrivilegeSnapshot(overrideSnapshot) : getDefaultPrivilegeSnapshot()),
    [liveSnapshot, overrideSnapshot]
  )
  const levels = useMemo(() => resolvePrivilegeLevels(activeSnapshot), [activeSnapshot])

  return { levels, snapshot: activeSnapshot }
}
