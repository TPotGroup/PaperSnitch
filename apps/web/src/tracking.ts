import { getImportStatus, requestId } from '@papersnitch/contracts'
import { useSyncExternalStore } from 'react'
import { z } from 'zod'

const key = 'papersnitch:following'
const followed = z.array(
  z.discriminatedUnion('kind', [
    z.object({
      kind: z.literal('import'),
      id: getImportStatus.params.shape.jobId,
    }),
    z.object({
      kind: z.literal('question'),
      id: requestId,
      seen: z.uuid().nullable(),
    }),
  ]),
)
type Entry = z.infer<typeof followed>[number]
let writeFailed = false

function snapshot() {
  try {
    return localStorage.getItem(key) ?? '[]'
  } catch {
    return null
  }
}
function parse(raw: string | null) {
  try {
    return (raw && followed.parse(JSON.parse(raw))) || undefined
  } catch {
    return undefined
  }
}
function subscribe(refresh: () => void) {
  window.addEventListener('storage', refresh)
  window.addEventListener(key, refresh)
  return () => {
    window.removeEventListener('storage', refresh)
    window.removeEventListener(key, refresh)
  }
}

function update(id: string, item?: Entry) {
  try {
    const others = (parse(snapshot()) ?? []).filter((entry) => entry.id !== id)
    localStorage.setItem(key, JSON.stringify(item ? [item, ...others] : others))
    writeFailed = false
  } catch {
    writeFailed = true
  }
  window.dispatchEvent(new Event(key))
}

export function followImport(id: string) {
  update(id, { kind: 'import', id })
}

export function followRequest(id: string, seen: string | null = null) {
  update(id, { kind: 'question', id, seen })
}

export function unfollow(id: string) {
  update(id)
}

export function useTracking() {
  const items = parse(useSyncExternalStore(subscribe, snapshot))
  const failed = useSyncExternalStore(subscribe, () => writeFailed)
  return { items: items ?? [], stored: !!items && !failed }
}
