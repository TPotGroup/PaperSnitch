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
const source = z.object({
  paperId,
  version: versionId.optional(),
  page: pageNumber.optional(),
  excerpt: excerptRange.optional(),
})
const linkState = {
  links: listLinks.query.shape.direction.optional(),
  impact: z.boolean().optional(),
  claim: listLinks.query.shape.claim,
  cursor: listLinks.query.shape.cursor,
  library: z.boolean().optional(),
  row: z.object({ id: z.uuid(), top: z.int() }).optional(),
}
const step = source.extend(linkState)
export const maxSteps = 12
export const readerSearch = z.object({
  version: versionId.optional(),
  page: pageNumber.optional(),
  excerpt: excerptRange.optional(),
  source: source.optional(),
  discussion: discussionId.optional(),
  reply: replyId.optional(),
  ...linkState,
  trail: z.array(step).max(maxSteps).optional(),
})

export type ReaderLocation = z.infer<typeof readerSearch> & { paperId: string }
export type Navigate = (location: ReaderLocation, focus?: string) => void
export function focusEvidence(target: HTMLElement, top?: number) {
  const match = target.id === 'reader' && target.querySelector('mark')
  if (!match || !document.activeElement?.closest('form[role="search"]'))
    target.focus({ preventScroll: true })
  if (top !== undefined) {
    const bounds = target.getBoundingClientRect()
    const offset = Math.max(
      0,
      Math.min(top, window.innerHeight - Math.min(bounds.height, 100)),
    )
    window.scrollBy({ top: bounds.top - offset, behavior: 'instant' })
    return
  }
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
