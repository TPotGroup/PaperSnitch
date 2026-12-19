import { z } from 'zod'
import { discussionId, replyId } from '../../discussion.ts'
import { paperId, versionId } from '../../paper.ts'
import { analysis } from '../../reference.ts'
import { define } from '../../shared/endpoint.ts'
import { limit } from '../../shared/pagination.ts'

const id = z.uuid()
export const listLinks = define.get('/api/papers/:paperId/links', {
  params: z.strictObject({ paperId }),
  query: z.strictObject({
    direction: z.enum(['incoming', 'outgoing']),
    limit,
    cursor: id.optional(),
  }),
  response: z.strictObject({
    coverage: z.array(
      z.strictObject({ versionId, source: z.string(), available: z.boolean() }),
    ),
    links: z.array(
      z.discriminatedUnion('kind', [
        z.strictObject({
          kind: z.literal('citation'),
          id,
          source: z.string(),
          recordId: z.string(),
          entry: z.string(),
          referenceNumber: z.string().nullable(),
          citingId: paperId,
          citingVersion: versionId.nullable(),
          citedId: paperId.nullable(),
          citedIdentifier: z.string().nullable(),
        }),
        analysis.extend({
          kind: z.literal('analysis'),
          id,
          fromPaperId: paperId,
          toPaperId: paperId,
          discussionId,
          replyId: replyId.nullable(),
        }),
      ]),
    ),
    nextCursor: id.optional(),
  }),
})
