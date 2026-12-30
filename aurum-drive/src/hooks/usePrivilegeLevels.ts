'use client'

import { useEffect, useMemo, useState } from 'react'
import {
  LevelDefinition,
  PrivilegeLevel,
  PrivilegeLevelsSnapshot,
  getDefaultPrivilegeSnapshot,
  resolvePrivilegeLevels,
} from '@/lib/privilege-config'

const SETTINGS_EVENT = 'izem:privilege-settings-updated'
let cachedSnapshot: PrivilegeLevelsSnapshot | null = null

export function publishPrivilegeSettingsClient(snapshot: PrivilegeLevelsSnapshot) {
  cachedSnapshot = snapshot
  if (typeof window !== 'undefined') {
    window.dispatchEvent(
      new CustomEvent<PrivilegeLevelsSnapshot>(SETTINGS_EVENT, { detail: snapshot })
    )
  }
}

export function usePrivilegeLevels(overrideSnapshot?: PrivilegeLevelsSnapshot | null): {
  levels: Record<PrivilegeLevel, LevelDefinition>
  snapshot: PrivilegeLevelsSnapshot
} {
  const [remoteSnapshot, setRemoteSnapshot] = useState<PrivilegeLevelsSnapshot | null>(
    () => overrideSnapshot ?? cachedSnapshot
  )

  useEffect(() => {
    if (overrideSnapshot) {
      cachedSnapshot = overrideSnapshot
      setRemoteSnapshot(overrideSnapshot)
    }
  }, [overrideSnapshot])

  useEffect(() => {
    if (typeof window === 'undefined') return
    let cancelled = false

    const onUpdated = (e: Event) => {
      const detail = (e as CustomEvent<PrivilegeLevelsSnapshot>).detail
      if (detail && !overrideSnapshot) {
        setRemoteSnapshot(detail)
      }
    }
    window.addEventListener(SETTINGS_EVENT, onUpdated)

    if (!overrideSnapshot) {
      fetch('/api/privilege/settings', { cache: 'no-store' })
        .then((res) => (res.ok ? res.json() : null))
        .then((data) => {
          if (!cancelled && data?.levels) {
            cachedSnapshot = data.levels as PrivilegeLevelsSnapshot
            setRemoteSnapshot(data.levels as PrivilegeLevelsSnapshot)
          }
        })
        .catch(() => {
          // fallback cleanly to defaults
        })
    }

    return () => {
      cancelled = true
      window.removeEventListener(SETTINGS_EVENT, onUpdated)
    }
  }, [overrideSnapshot])

  const activeSnapshot = overrideSnapshot ?? remoteSnapshot ?? getDefaultPrivilegeSnapshot()
  const levels = useMemo(() => resolvePrivilegeLevels(activeSnapshot), [activeSnapshot])

  return { levels, snapshot: activeSnapshot }
}
