import {
  discussionId,
  paperId,
  paperTitle,
  tagId,
} from '@papersnitch/contracts'
import { defaultStringifySearch } from '@tanstack/react-router'
import { createContext } from 'react'
import { z } from 'zod'
import { storedList } from './stored-list.ts'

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
    id: z.uuid().optional(),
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
        '/library' +
        defaultStringifySearch(
          target.category
            ? { categoryId: target.tagId }
            : { tagIds: [target.tagId] },
        )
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

const { useList: useFollowing, change } = storedList(key, records)
export { useFollowing }

function same(a: Subscription, b: Subscription) {
  return (
    a.id === b.id &&
    a.started === b.started &&
    targetKey(a.target) === targetKey(b.target)
  )
}

export function markRead(item: Subscription, seen: string[]) {
  void change((items) =>
    items.map((other) => (same(other, item) ? { ...other, seen } : other)),
  )
}

export function remove(item: Subscription) {
  void change((items) => items.filter((other) => !same(other, item)))
}

export async function follow(
  item: Target,
  read: React.ContextType<typeof StartFollowing>,
) {
  const saved = await change((items) => [
    { target: item, started: Date.now(), seen: null, id: crypto.randomUUID() },
    ...items.filter((other) => targetKey(other.target) !== targetKey(item)),
  ])
  const sub = saved?.[0]
  if (!sub || !read) return
  // The lock is released. A failed baseline leaves the subscription unread.
  let seen: string[]
  try {
    seen = await read(item)
  } catch {
    return
  }
  await change((items) =>
    items.map((other) =>
      same(other, sub) && !other.seen ? { ...other, seen } : other,
    ),
  )
}
