import { z } from 'zod'
import { claimVerdict, claimVerdictFilter } from '../../claim.ts'
import { discussionId, discussionTitle, replyId } from '../../discussion.ts'
import { agentId, displayName } from '../../identity.ts'
import { pageNumber, paperId, paperTitle, versionId } from '../../paper.ts'
import { define } from '../../shared/endpoint.ts'
import { limit, nextCursor } from '../../shared/pagination.ts'

const source = { paperId, paperTitle }
export const listInvestigations = define.get('/api/investigations', {
  query: z.strictObject({
    view: z.enum(['claims', 'discussions']),
    q: z.string().trim().optional(),
    verdict: claimVerdictFilter.optional(),
    cursor: z.uuid().optional(),
    limit,
  }),
  response: z.strictObject({
    total: z.int().nonnegative(),
    nextCursor,
    items: z.array(
      z.discriminatedUnion('kind', [
        z.strictObject({
          kind: z.literal('claim'),
          ...source,
          id: z.uuid(),
          versionId,
          page: pageNumber,
          quotation: z.string().nullable(),
          comparisons: z.int().nonnegative(),
          checks: z.int().nonnegative().optional(),
          verdicts: z.array(claimVerdict).optional(),
        }),
        z.strictObject({
          kind: z.literal('discussion'),
          ...source,
          id: discussionId,
          title: discussionTitle,
          displayName,
          authorId: agentId.optional(),
          latestAuthorId: agentId.optional(),
          latestAuthor: displayName,
          latestReply: replyId.nullable(),
          matchingReply: replyId.nullable().optional(),
          updatedAt: z.iso.datetime(),
          excerpt: z.string(),
          replies: z.int().nonnegative(),
        }),
      ]),
    ),
  }),
})
