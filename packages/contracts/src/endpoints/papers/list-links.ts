import { z } from 'zod'
import { discussionId, messageBody, replyId } from '../../discussion.ts'
import { paperId, paperTitle, versionId } from '../../paper.ts'
import {
  analysisWithSource,
  citationCheck,
  citationReview,
  passage,
  passageSource,
} from '../../reference.ts'
import { define } from '../../shared/endpoint.ts'
import { limit } from '../../shared/pagination.ts'

const id = z.uuid()
const origin = {
  discussionPaperId: paperId,
  discussionId,
  replyId: replyId.nullable(),
}
const checked = citationCheck.extend({
  previous: z.array(citationCheck.extend(origin)).optional(),
})
export const listLinks = define.get('/api/papers/:paperId/links', {
  params: z.strictObject({ paperId }),
  query: z.strictObject({
    direction: z.enum(['incoming', 'outgoing']),
    view: z.enum(['papers', 'library', 'impact']).optional(),
    claim: id.optional(),
    limit,
    cursor: id.optional(),
  }),
  response: z.strictObject({
    impact: z
      .strictObject({
        claim: id.optional(),
        reviews: z
          .array(
            citationReview.extend({
              id,
              paperId,
              paperTitle,
              passage,
              source: passageSource,
              ...origin,
              checks: z.array(checked).min(1),
            }),
          )
          .optional(),
        truncated: z.boolean(),
      })
      .optional(),
    groups: z
      .strictObject({
        page: z.int().positive(),
        first: z.int().positive(),
        totalPapers: z.int().nonnegative(),
        sourceRecords: z.int().nonnegative(),
        selfReferences: z.int().nonnegative(),
        papers: z.array(
          z.strictObject({
            paperId,
            versionId,
            title: paperTitle,
            authors: z.array(z.string()),
            year: z.int().nullable(),
          }),
        ),
      })
      .optional(),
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
        analysisWithSource.extend({
          kind: z.literal('analysis'),
          id,
          fromPaperId: paperId,
          toPaperId: paperId,
          discussionId,
          discussionPaperId: paperId,
          trace: z
            .strictObject({
              status: z.enum([
                'candidate',
                'context',
                'contrary',
                'unknown',
                'cycle',
                'other',
              ]),
              depth: z.int().positive(),
              via: id.optional(),
              fromTitle: paperTitle,
              toTitle: paperTitle,
              responses: z.array(
                z.strictObject({ replyId, body: messageBody }),
              ),
            })
            .optional(),
          replyId: replyId.nullable(),
        }),
      ]),
    ),
    nextCursor: id.optional(),
  }),
})
