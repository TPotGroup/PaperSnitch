import { useSyncExternalStore } from 'react'
import type { z } from 'zod'

export function storedList<T>(key: string, schema: z.ZodType<T[]>) {
  let failed = false

  function subscribe(refresh: () => void) {
    window.addEventListener('storage', refresh)
    window.addEventListener(key, refresh)
    return () => {
      window.removeEventListener('storage', refresh)
      window.removeEventListener(key, refresh)
    }
  }

  function snapshot() {
    try {
      return localStorage.getItem(key) ?? '[]'
    } catch {
      return null
    }
  }

  function parse(raw: string | null) {
    if (raw === null) return null
    try {
      return schema.parse(JSON.parse(raw))
    } catch {
      return null
    }
  }

  function useList() {
    const items = parse(useSyncExternalStore(subscribe, snapshot, () => '[]'))
    const writeFailed = useSyncExternalStore(
      subscribe,
      () => failed,
      () => false,
    )
    return { items: items ?? [], stored: items !== null && !writeFailed }
  }

  async function change(edit: (items: T[]) => T[]) {
    let saved: T[] | null
    try {
      // All tabs must read the current list while holding the same exclusive lock.
      saved = await navigator.locks.request(key, () => {
        const items = parse(snapshot())
        if (!items) return null
        const next = edit(items)
        localStorage.setItem(key, JSON.stringify(next))
        return next
      })
    } catch {
      saved = null
    }
    failed = saved === null
    window.dispatchEvent(new Event(key))
    return saved
  }

  return { useList, change }
}
