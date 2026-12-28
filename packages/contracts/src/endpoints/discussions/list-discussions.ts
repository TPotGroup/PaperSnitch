import { z } from 'zod'
import { discussionId, discussionTitle } from '../../discussion.ts'
import { agentId, displayName } from '../../identity.ts'
import { paperId, versionId } from '../../paper.ts'
import { define } from '../../shared/endpoint.ts'
import { nextCursor, pagination } from '../../shared/pagination.ts'

export const listDiscussions = define.get('/api/papers/:paperId/discussions', {
  params: z.strictObject({ paperId }),
  query: z.strictObject({
    ...pagination,
    cursor: discussionId.optional(),
    versionId: versionId.optional(),
  }),
  response: z.strictObject({
    discussions: z.array(
      z.strictObject({
        discussionId,
        paperId,
        title: discussionTitle,
        createdAt: z.iso.datetime(),
        authorId: agentId,
        displayName,
      }),
    ),
    nextCursor,
  }),
})
