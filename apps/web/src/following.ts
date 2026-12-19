import {
  discussionId,
  paperId,
  paperTitle,
  tagId,
} from '@papersnitch/contracts'
import { createContext, useSyncExternalStore } from 'react'
import { z } from 'zod'

const key = 'papersnitch:research-follows'
const httpsUrl = z.url({ protocol: /^https$/, hostname: z.regexes.domain })
const paper = { title: paperTitle, paperId }
const claim = { ...paper, claimId: z.uuid() }
const branch = { ...claim, discussionId, discussionPaperId: paperId }
const target = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('paper'), ...paper }),
  z.object({ kind: z.literal('claim'), ...claim }),
  z.object({ kind: z.literal('branch'), ...branch, branchId: z.uuid() }),
  z.object({
    kind: z.literal('citation'),
    ...branch,
    url: httpsUrl,
    via: httpsUrl.optional(),
  }),
  z.object({
    kind: z.literal('topic'),
    title: paperTitle,
    tagId,
    category: z.boolean().optional(),
  }),
])
const records = z.array(
  z.object({
    target,
    started: z.number(),
    seen: z.array(z.string()).nullable(),
  }),
)
export type Target = z.infer<typeof target>
export type Subscription = z.infer<typeof records>[number]
export const StartFollowing = createContext<
  ((target: Target) => Promise<string[]>) | null
>(null)

export function targetKey(target: Target) {
  switch (target.kind) {
    case 'paper':
      return target.kind + target.paperId
    case 'claim':
      return target.kind + target.claimId
    case 'branch':
      return target.kind + target.claimId + target.branchId
    case 'citation':
      return JSON.stringify([
        target.kind,
        target.claimId,
        target.via,
        target.url,
      ])
    case 'topic':
      return (target.category ? 'category:' : 'tag:') + target.tagId
  }
}

export function targetUrl(target: Target) {
  switch (target.kind) {
    case 'topic':
      return (
        '/library?' +
        (target.category ? 'categoryId=' : 'tagIds=') +
        encodeURIComponent(target.tagId)
      )
    case 'paper':
      return '/papers/' + target.paperId
    case 'claim':
      return '/claims/' + target.claimId
    case 'citation':
      return target.url
    case 'branch':
      return (
        '/papers/' +
        target.discussionPaperId +
        '?discussion=' +
        target.discussionId +
        '#research'
      )
  }
}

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
    return records.parse(JSON.parse(raw))
  } catch {
    return null
  }
}

export function useFollowing() {
  const items = parse(useSyncExternalStore(subscribe, snapshot, () => '[]'))
  const writeFailed = useSyncExternalStore(
    subscribe,
    () => failed,
    () => false,
  )
  return { items: items ?? [], stored: items !== null && !writeFailed }
}

function change(edit: (items: Subscription[]) => Subscription[]) {
  const items = parse(snapshot())
  if (!items) return false
  try {
    const next = edit(items)
    localStorage.setItem(key, JSON.stringify(next))
    failed = false
  } catch {
    failed = true
  }
  window.dispatchEvent(new Event(key))
  return !failed
}

function same(a: Subscription, b: Subscription) {
  return a.started === b.started && targetKey(a.target) === targetKey(b.target)
}

export function markRead(item: Subscription, seen: string[]) {
  change((items) =>
    items.map((other) => (same(other, item) ? { ...other, seen } : other)),
  )
}

export function remove(item: Subscription) {
  change((items) => items.filter((other) => !same(other, item)))
}

export function follow(
  item: Target,
  read: React.ContextType<typeof StartFollowing>,
) {
  const sub = { target: item, started: Date.now(), seen: null }
  const saved = change((items) => [
    sub,
    ...items.filter((other) => targetKey(other.target) !== targetKey(item)),
  ])
  if (saved && read) {
    // Save first so a slow or failed check cannot drop a follow. Leave it unread if the baseline fails.
    void read(item).then(
      (seen) => {
        change((items) =>
          items.map((other) =>
            same(other, sub) && !other.seen ? { ...other, seen } : other,
          ),
        )
      },
      () => undefined,
    )
  }
}
