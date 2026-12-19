import type { getReactions, listDiscussions } from '@papersnitch/contracts'
import {
  discussionId,
  listLinks,
  pageNumber,
  paperId,
  replyId,
  versionId,
} from '@papersnitch/contracts'
import { z } from 'zod'
import type { Thread } from './data.ts'

const excerptRange = z
  .tuple([z.int().nonnegative(), z.int().positive()])
  .refine(([start, end]) => start < end)
const step = z.object({
  paperId,
  version: versionId.optional(),
  page: pageNumber.optional(),
})
export const maxSteps = 12
export const readerSearch = z.object({
  version: versionId.optional(),
  page: pageNumber.optional(),
  excerpt: excerptRange.optional(),
  source: step.extend({ excerpt: excerptRange.optional() }).optional(),
  discussion: discussionId.optional(),
  reply: replyId.optional(),
  links: listLinks.query.shape.direction.optional(),
  trail: z.array(step).max(maxSteps).optional(),
  cursor: listLinks.query.shape.cursor,
})

export type ReaderLocation = z.infer<typeof readerSearch> & { paperId: string }
export type Navigate = (location: ReaderLocation, focus?: string) => void
export function focusEvidence(target: HTMLElement) {
  target.focus({ preventScroll: true })
  const match = target.id === 'reader' && target.querySelector('mark')
  if (match) match.scrollIntoView({ block: 'center' })
  else {
    if (target.id === 'reader') target.scrollTop = 0
    target.scrollIntoView({ block: 'start' })
  }
}
export type Reactions = ReturnType<typeof getReactions.response.parse>['items']
export type Board = ReturnType<typeof listDiscussions.response.parse>
export type Relationships = ReturnType<typeof listLinks.response.parse>
export type Panel =
  | { kind: 'discussion'; thread: Thread }
  | { kind: 'board'; board: Board }
  | { kind: 'links'; relationships: Relationships }
  | { kind: 'loading' }
  | { kind: 'error'; onRetry: () => void }

export function pageUrl(
  location: Pick<ReaderLocation, 'paperId' | 'version' | 'page' | 'excerpt'>,
) {
  const query = new URLSearchParams()
  if (location.version) query.set('version', location.version)
  if (location.page) query.set('page', String(location.page))
  if (location.excerpt) query.set('excerpt', JSON.stringify(location.excerpt))
  return '/papers/' + location.paperId + '?' + query.toString() + '#reader'
}
