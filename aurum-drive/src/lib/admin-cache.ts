'use client'

/**
 * Lightweight Stale-While-Revalidate (SWR) cache for Admin CRM pages.
 * Eliminates skeleton flashes during sidebar navigation by returning cached
 * memory/sessionStorage data synchronously on mount while revalidating silently.
 */

const memoryCache = new Map<string, { data: unknown; ts: number }>()
const STORAGE_PREFIX = 'izem:admin-swr:v1:'

export function readAdminCache<T>(key: string): T | null {
  const mem = memoryCache.get(key)
  if (mem) return mem.data as T

  if (typeof window !== 'undefined') {
    try {
      const raw = window.sessionStorage.getItem(STORAGE_PREFIX + key)
      if (raw) {
        const parsed = JSON.parse(raw) as { data: T; ts: number }
        if (parsed && 'data' in parsed) {
          memoryCache.set(key, parsed)
          return parsed.data
        }
      }
    } catch {
      // ignore malformed storage entry
    }
  }
  return null
}

export function writeAdminCache<T>(key: string, data: T): void {
  const entry = { data, ts: Date.now() }
  memoryCache.set(key, entry)
  if (typeof window !== 'undefined') {
    try {
      window.sessionStorage.setItem(STORAGE_PREFIX + key, JSON.stringify(entry))
    } catch {
      // ignore storage quota errors
    }
  }
}

export function invalidateAdminCache(keys?: string[]): void {
  if (!keys || keys.length === 0) {
    memoryCache.clear()
    if (typeof window !== 'undefined') {
      try {
        const toRemove: string[] = []
        for (let i = 0; i < window.sessionStorage.length; i++) {
          const k = window.sessionStorage.key(i)
          if (k && k.startsWith(STORAGE_PREFIX)) toRemove.push(k)
        }
        toRemove.forEach((k) => window.sessionStorage.removeItem(k))
      } catch {
        // ignore
      }
    }
    return
  }

  for (const k of keys) {
    memoryCache.delete(k)
    if (typeof window !== 'undefined') {
      try {
        window.sessionStorage.removeItem(STORAGE_PREFIX + k)
      } catch {
        // ignore
      }
    }
  }
}
